# Records many lines at the same time with Qwen3-TTS on the processor: one prompt per line, several takes each, free places are refilled at once.
# python speak.py <source of Qwen3-TTS> <model folder> <jobs.json> <output folder> [takes] [places] [seed]
# jobs.json comes from: node directions.js <speaker>. Results: <line>_<take>.wav. Lines that are already there are skipped, so it can be started again at any time.
import sys, os, json, time, gc, ctypes, logging, contextlib, io
src, folder, jobs, out = sys.argv[1:5]; takes, places, seed = [int(a) for a in sys.argv[5:8]] + [3, 44, 1][len(sys.argv) - 5:]
sys.path.insert(0, src); logging.disable(logging.WARNING)
import torch, torch.nn.functional as F, soundfile as sf
with contextlib.redirect_stdout(io.StringIO()): from qwen_tts import Qwen3TTSModel
BF = torch.bfloat16; THREADS, TMAX = int(os.environ.get('THREADS', os.cpu_count())), 360  # TMAX: longest prompt and line together. The threads wait for each other: whatever runs at the same time needs a core of its own

class Lin:  # matrix product with weights already sorted for the processor
    def __init__(self, m, n): self.w = torch.ops.mkldnn._reorder_linear_weight(m.weight.data.to(BF), n); self.b = None if m.bias is None else m.bias.data.to(BF); m.weight.data = torch.empty(0, dtype=BF)
    def __call__(self, x): s = x.shape; return torch.ops.mkldnn._linear_pointwise(x.reshape(-1, s[-1]), self.w, self.b, 'none', [], '').view(*s[:-1], -1)
def norm(x, w, eps=1e-6): f = x.float(); return (f * torch.rsqrt(f.pow(2).mean(-1, keepdim=True) + eps)).to(BF) * w
def turn(x, c, s): a, b = x.chunk(2, -1); return x * c + torch.cat((-b, a), -1) * s

class Net:  # a stack of layers with its own memory; the places can be at different lengths
    def __init__(self, layers, end, inv, places, tmax):
        self.L = [dict(q=Lin(l.self_attn.q_proj, places), k=Lin(l.self_attn.k_proj, places), v=Lin(l.self_attn.v_proj, places), o=Lin(l.self_attn.o_proj, places), g=Lin(l.mlp.gate_proj, places), u=Lin(l.mlp.up_proj, places), d=Lin(l.mlp.down_proj, places),
            qn=l.self_attn.q_norm.weight.data.to(BF), kn=l.self_attn.k_norm.weight.data.to(BF), n1=l.input_layernorm.weight.data.to(BF), n2=l.post_attention_layernorm.weight.data.to(BF)) for l in layers]
        self.end = end.weight.data.to(BF); p = torch.arange(tmax).float()[:, None] * inv.float()[None]; e = torch.cat((p, p), -1); self.c, self.s = e.cos().to(BF), e.sin().to(BF)
        self.K = torch.zeros(len(layers), places, 8, tmax, 128, dtype=BF); self.V = torch.zeros_like(self.K)
    def layer(self, l, x, c, s, put, mask):
        B, T, _ = x.shape; h = norm(x, l['n1']); q = turn(norm(l['q'](h).view(B, T, 16, 128), l['qn']), c, s).transpose(1, 2); k = turn(norm(l['k'](h).view(B, T, 8, 128), l['kn']), c, s).transpose(1, 2); v = l['v'](h).view(B, T, 8, 128).transpose(1, 2)
        K, V = put(k, v); a = F.scaled_dot_product_attention(q.reshape(B, 8, 2 * T, 128), K, V, attn_mask=mask)  # two question heads share one memory head
        x = x + l['o'](a.reshape(B, 16, T, 128).transpose(1, 2).reshape(B, T, 2048)); h = norm(x, l['n2']); return x + l['d'](F.silu(l['g'](h)) * l['u'](h))
    def prompt(self, x):  # one line without memory: returns the memory and the last state
        T = x.shape[1]; m = torch.ones(T, T, dtype=torch.bool).tril().repeat(2, 1)[None, None]; c, s = self.c[None, :T, None], self.s[None, :T, None]; mem = []
        for l in self.L:
            def put(k, v): mem.append((k, v)); return k, v
            x = self.layer(l, x, c, s, put, m)
        return mem, norm(x[:, -1], self.end)
    def step(self, x, at, rows):  # one more step for all places; at: length of every place
        T = int(at.max()) + 1; m = (torch.arange(T)[None] <= at[:, None])[:, None, None]; c, s = self.c[at][:, None, None], self.s[at][:, None, None]
        for i, l in enumerate(self.L):
            def put(k, v): self.K[i, rows, :, at] = k[:, :, 0]; self.V[i, rows, :, at] = v[:, :, 0]; return self.K[i, :len(at), :, :T], self.V[i, :len(at), :, :T]
            x = self.layer(l, x, c, s, put, m)
        return norm(x[:, 0], self.end)

def draw(lo, temp, topk, gen): v, i = lo.float().div_(temp).topk(topk, -1); return i.gather(1, torch.multinomial(v.softmax(-1), 1, generator=gen))[:, 0]
def tidy(): gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0)  # give memory back

class Voice:
    def __init__(self, folder, places):
        torch.set_num_threads(THREADS); self.m = Qwen3TTSModel.from_pretrained(folder, device_map='cpu', dtype=BF, attn_implementation='sdpa'); M = self.m.model; t = M.talker; cp = t.code_predictor; self.places = places
        self.big = Net(t.model.layers, t.model.norm, t.model.rotary_emb.inv_freq, places, TMAX); self.small = Net(cp.model.layers, cp.model.norm, cp.model.rotary_emb.inv_freq, places, 18)
        self.head = Lin(t.codec_head, places); self.heads = [Lin(h, places) for h in cp.lm_head]; self.proj = Lin(cp.small_to_mtp_projection, places); self.e0 = t.model.codec_embedding.weight.data.to(BF); self.e = [e.weight.data.to(BF) for e in cp.model.codec_embedding]
        self.eos = M.config.talker_config.codec_eos_token_id; self.ban = torch.zeros(3072, dtype=torch.bool); self.ban[2048:] = True; self.ban[self.eos] = False; tidy()
        def catch(**k): self.got = k; raise StopIteration
        t.generate = catch  # the model only prepares the prompt, the loop below does the rest
    def embed(self, job):
        try: self.m.generate_custom_voice(speaker=job['speaker'], text=job['say'], language='German', instruct=job['how'], non_streaming_mode=True)
        except (StopIteration, RuntimeError):
            if self.got is None: raise
        g, self.got = self.got, None; self.pad = g['tts_pad_embed'].to(BF); return g['inputs_embeds'].to(BF)
    @torch.inference_mode()
    def speak(self, jobs, takes, seed, temp=.9, topk=50):
        """yields (number of the job, take, codes, came to an end by itself) as soon as a take is finished"""
        gen = torch.Generator().manual_seed(seed); N = self.places; big, small = self.big, self.small; rows = torch.arange(N); at = torch.zeros(N, dtype=torch.long); who = [None] * N; codes = [[] for _ in range(N)]; cap = [0] * N
        state = torch.zeros(N, 2048, dtype=BF); logit = torch.zeros(N, 3072); seen = torch.zeros(N, 3072, dtype=torch.bool); nxt = steps = frames = 0; t0 = time.time()
        while nxt < len(jobs) or any(who):
            free = [i for i in range(N) if who[i] is None]
            while nxt < len(jobs) and len(free) >= takes:
                x = self.embed(jobs[nxt]); mem, h = big.prompt(x); T = x.shape[1]; lo = self.head(h).float()
                for k in range(takes):
                    r = free.pop(0); who[r] = (nxt, k); codes[r] = []; at[r] = T; state[r] = h[0]; logit[r] = lo[0]; seen[r] = False; cap[r] = min(TMAX - T - 1, int(25 + len(jobs[nxt]['say']) * 2.2))
                    for i, (K, V) in enumerate(mem): big.K[i, r, :, :T] = K[0]; big.V[i, r, :, :T] = V[0]
                nxt += 1
            use = max(i for i in range(N) if who[i]) + 1; R = rows[:use]; lo = logit[:use].clone(); se = seen[:use]
            lo = torch.where(se, torch.where(lo < 0, lo * 1.05, lo / 1.05), lo).masked_fill(self.ban, -1e9); lo[[i for i in range(use) if len(codes[i]) < 2], self.eos] = -1e9
            c0 = draw(lo, temp, topk, gen); seen[R, c0] = True
            for i in range(use):
                if who[i] and (int(c0[i]) == self.eos or len(codes[i]) >= cap[i]): w = who[i]; who[i] = None; at[i] = 0; yield (*w, torch.stack(codes[i]), int(c0[i]) == self.eos)
            if not any(who): continue
            z0 = torch.full((use,), 0); small.step(self.proj(state[:use, None]), z0, R); x = self.e0[c0]; total = x.clone(); row = [c0]
            for j in range(15): c = draw(self.heads[j](small.step(self.proj(x[:, None]), z0 + 1 + j, R)), temp, topk, gen); row.append(c); x = self.e[j][c]; total += x
            row = torch.stack(row, 1)
            for i in range(use):
                if who[i]: codes[i].append(row[i]); frames += 1
            h = big.step((total + self.pad.view(1, -1))[:, None], at[:use], R); state[:use] = h; logit[:use] = self.head(h).float(); at[:use] += torch.tensor([bool(w) for w in who[:use]]).long(); steps += 1
            if steps % 50 == 0: print(f'{nxt}/{len(jobs)} begonnen, {frames * .08:.0f} s Ton in {time.time() - t0:.0f} s', flush=True)
    @torch.inference_mode()
    def sound(self, codes): return self.m.model.speech_tokenizer.decode([{'audio_codes': c} for c in codes])

os.makedirs(out, exist_ok=True); J = json.load(open(jobs)); json.dump(J, open(out + '/jobs.json', 'w'), ensure_ascii=False); todo = [i for i in range(len(J)) if not os.path.exists(f'{out}/{i:04d}_{takes - 1}.wav')]; v = Voice(folder, places); wait = []
def flush():
    global wait
    wait.sort(key=lambda x: len(x[2]))
    while wait:  # about 25 s at once, that keeps the memory small
        n = 1
        while n < len(wait) and (n + 1) * len(wait[n][2]) <= 320: n += 1
        part, wait = wait[:n], wait[n:]; w, sr = v.sound([x[2] for x in part])
        for (j, k, *_), x in zip(part, w): sf.write(f'{out}/{todo[j]:04d}_{k}.wav', x, sr)
    tidy()
for x in v.speak([J[i] for i in todo], takes, seed):
    if not x[3]: open(out + '/endless.txt', 'a').write(f'{todo[x[0]]:04d}_{x[1]}.wav\n')
    wait.append(x)
    if len(wait) >= 8: flush()
flush(); print('fertig', flush=True)
