# Chooses the liveliest good take of every line, finishes it and packs app/stimme.js
# python choose.py <takes> [more takes ...]. Do not like a take? Delete the file and run this again.
# <takes>.again.json lists the lines without a good take: record them with speak.py and another seed into a new folder, listen, choose with both folders.
import sys, os, json, glob, base64, subprocess, warnings; from collections import defaultdict; from multiprocessing import Pool
import numpy as np, soundfile as sf, parselmouth; from scipy.signal import lfilter; from scipy.ndimage import minimum_filter1d, gaussian_filter1d
warnings.filterwarnings('ignore')
LOUD = dict(whisper=-22, sleepy=-21, calm=-19.5, shy=-19.5, sad=-19.5, warm=-19, yawn=-19, touched=-18.5, wonder=-18.5, dizzy=-18.5, bored=-18.5, flirt=-18.5, copFlirt=-18, crushed=-16.5, thrill=-16, tsun=-15.5, scold=-15.5, shriek=-15.5, cheer=-15.5, cop=-15.5, scream=-15)  # everything else -17.5
HIGH = set('tsun scold shriek scream thrill cheer wow giggle happy proud ouch crushed love cat curious fact confused joke nervous'.split()); SOFT = set('whisper sleepy calm shy sad warm touched wonder flirt copFlirt spooky yawn bored relief'.split()); WILD = {'shriek', 'scream', 'whisper', 'giggle', 'yawn', 'cat', 'thrill'}

def pitch(f):  # middle, range and movement of the pitch in semitones
    s = parselmouth.Sound(f); o = dict(f=os.path.basename(f), dur=s.duration, med=0, rng=0, mov=0, voiced=0); h = s.to_pitch_ac(time_step=.01, pitch_floor=110, pitch_ceiling=1100, voicing_threshold=.5).selected_array['frequency']; v = h > 0
    if v.sum() < 6: return o
    st = 12 * np.log2(h[v] / 100); st = st[abs(st - np.median(st)) < 18]; q = np.diff(np.where(v, 12 * np.log2(np.where(v, h, 100) / 100), np.nan)); q = q[abs(q) < 4]
    return {**o, 'med': float(100 * 2 ** (np.median(st) / 12)), 'rng': float(np.percentile(st, 95) - np.percentile(st, 5)), 'mov': float(np.abs(q).mean() * 100) if len(q) else 0, 'voiced': float(v.mean())}

def load(d, pool):
    file = d + '.pitch.json'; old = {p['f']: p for p in json.load(open(file))} if os.path.exists(file) else {}; F = sorted(glob.glob(d + '/*_*.wav')); new = pool.map(pitch, [f for f in F if os.path.basename(f) not in old], 8)
    old.update({p['f']: p for p in new}); json.dump(list(old.values()), open(file, 'w')); J = json.load(open(d + '/jobs.json')); have = {os.path.basename(f) for f in F}; endless = set(open(d + '/endless.txt').read().split()) if os.path.exists(d + '/endless.txt') else set()
    R = {r['f']: r for f in glob.glob(d + '.[0-9]*.jsonl') for r in map(json.loads, open(f))}; return [{**r, **old[f], **J[int(f[:4])], 'path': d + '/' + f, 'endless': f in endless} for f, r in sorted(R.items()) if f in have]

def choose(R):
    C = np.array([r['voice'] for r in R]); C /= np.linalg.norm(C, axis=1, keepdims=True); mid = C[[r['mood'] not in WILD for r in R]].mean(0); mid /= np.linalg.norm(mid); size = lambda r: 6 + sum(c.isalpha() for c in r['say']) + 4 * r['say'].count('！') + 1.5 * sum(c in '.!?' for c in r['say'])
    pace = defaultdict(list); G = defaultdict(list); out = {}
    for r, c in zip(R, C): r['near'] = float(c @ mid); pace[r['mood']].append(r['dur'] / size(r))
    for r in R:
        r['slow'] = r['dur'] / size(r) / np.median(pace[r['mood']]); short = size(r) < 20; need = .84 if short else .9
        r['bad'] = {k: c for k, on, c in (('Worte', r['score'] < need, 1 + 4 * (need - r['score'])), ('kein Ende', r['endless'], 3), ('zu lang', r['slow'] > (2.1 if short else 1.65), r['slow'] - .6), ('zu kurz', r['slow'] < .5, 1), ('andere Stimme', r['near'] < (.3 if r['mood'] in WILD else .42), 1.5), ('Roboter', r['synth'] > .2, 1 + r['synth']), ('Musik', r['music'] > .35 and r['mood'] not in ('sing', 'hum'), 1.2)) if on}; G[r['text']].append(r)
    for t, g in G.items():
        f = lambda k: np.array([x[k] for x in g], float); z = lambda k, unit: (f(k) - f(k).mean()) / unit; m = g[0]['mood']  # compares the takes of one line
        live = z('rng', 5) + z('mov', 14) * .8 - f('synth') * 12 + z('near', .15) * .5 - np.abs(np.log(f('slow'))) * 1.2 + np.minimum(1, f('score')) * 8
        if m in HIGH: live += z('med', 80) * .6
        if m in SOFT: live -= z('med', 60) * .5
        for moods, k, w in (('giggle joke happy proud spooky', 'laugh', 6), ('shriek scream tsun thrill cheer', 'scream', 5), ('yawn calm relief whisper sleepy', 'sigh', 1), ('whisper', 'whisper', 3), ('sad crushed ouch', 'cry', 2)):
            if m in moods.split(): live += f(k) * w
        if m == 'whisper': live -= z('voiced', .15) * .6
        for x, l in zip(g, live): x['live'] = float(l)
        out[t] = sorted(g, key=lambda x: (sum(x['bad'].values()), -x['live']))
    return out

def weights(sr):  # the two filters of BS.1770
    for kind, gain, Q, fc in (('shelf', 4, 2 ** -.5, 1500), ('high', 0, .5, 38)):
        A = 10 ** (gain / 40); w = 2 * np.pi * fc / sr; al = np.sin(w) / (2 * Q); c = np.cos(w); r = 2 * np.sqrt(A) * al
        if kind == 'shelf': b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]; a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
        else: b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]
        yield np.array(b) / a[0], np.array(a) / a[0]
def loudness(x, sr):  # LUFS with short blocks, because the lines are short
    for b, a in weights(sr): x = lfilter(b, a, x)
    n = sr // 5; x = np.pad(x, (0, max(0, n - len(x)))); P = np.array([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n + 1, n // 4)]); P = P[P > 1e-6]
    return -.691 + 10 * np.log10(P[P > P.mean() / 10].mean()) if len(P) else -60
def finish(x, sr, mood, gap=.5):  # silence off, long pauses shorter, loudness by feeling, no peaks
    x = x - x.mean(); n = sr // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); loud = e > np.percentile(e, 99) * 10 ** (-42 / 20); i = np.flatnonzero(loud); a, b = max(0, i[0] - int(.03 * sr)), min(len(x), i[-1] + int(.1 * sr)); x, loud = x[a:b], loud[a:b]
    keep = np.ones(len(x), bool); m = int(gap * sr); q = np.flatnonzero(np.diff(np.r_[0, ~loud, 0].astype(int))); f = int(.012 * sr); w = np.ones(len(x))
    for s, t in zip(q[::2], q[1::2]):
        if s and t < len(x) and t - s > m: c, d = (s + t) // 2, (t - s - m) // 2; keep[c - d:c + d] = False; w[c - d - f:c - d] = np.linspace(1, 0, f); w[c + d:c + d + f] = np.linspace(0, 1, f)
    x = (x * w)[keep]; r = min(len(x) // 2, int(.06 * sr)); x[:f] *= np.linspace(0, 1, f); x[-r:] *= np.linspace(1, 0, r) ** 1.5; x *= 10 ** ((LOUD.get(mood, -17.5) - loudness(x, sr)) / 20); top = 10 ** (-1.5 / 20)
    if np.abs(x).max() > top: k = sr // 250; x = np.clip(x * gaussian_filter1d(minimum_filter1d(np.minimum(1, top / np.maximum(np.abs(x), 1e-9)), 2 * k + 1), k / 2), -top, top)
    return x
def pack(r):
    x, sr = sf.read(r['path']); x = finish(x, sr, r['mood']); m = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-b:a', '96k', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout; return r['text'], base64.b64encode(m).decode(), len(x) / sr

if __name__ == '__main__':
    folders = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__)); lines, often = json.loads(subprocess.run(['node', '-p', 'const { ALL_LINES, OFTEN } = require(process.argv[1]); JSON.stringify([ALL_LINES, OFTEN])', here + '/directions.js'], capture_output=True, check=True, text=True).stdout)
    with Pool() as pool:
        R = [r for d in folders for r in load(d.rstrip('/'), pool)]; O = choose(R); again = [t for t in lines if t not in O or O[t][0]['bad']]
        for t in again: b = O[t][0] if t in O else None; print(' fehlt  ' + t if not b else f" {', '.join(b['bad'])}  {b['mood']}: {t} → {b['heard']} / {b.get('heard2', '')} ({b['path']}, {b['dur']:.1f} s, Stimme {b['near']:.2f}, Tempo {b['slow']:.2f})")
        J = {j['text']: j for d in folders for j in json.load(open(d.rstrip('/') + '/jobs.json'))}; json.dump([J[t] for t in again if t in J], open(folders[0].rstrip('/') + '.again.json', 'w'), ensure_ascii=False); json.dump({t: o[0]['path'] for t, o in O.items()}, open(folders[0].rstrip('/') + '.chosen.json', 'w'), ensure_ascii=False)
        P = pool.map(pack, [x for t in lines if t in O for i, x in enumerate(O[t][:2 if t in often else 1]) if i == 0 or not x['bad'] and x['score'] >= .95], 8); out = f'{here}/../../app/stimme.js'; found = defaultdict(list)
        for t, m, _ in P: found[t].append(m)  # lines that are heard often get two recordings
    open(out, 'w').write(f'window.STIMME = {json.dumps({t: m if len(m) > 1 else m[0] for t, m in found.items()}, ensure_ascii=False)};\n'); print(f"{len(R)} Aufnahmen ({np.mean([not r['bad'] for r in R]):.0%} gut), {len(found)} Sprüche, {len(P) - len(found)} davon doppelt, {sum(d for *_, d in P):.0f} s, {os.path.getsize(out) / 1e6:.1f} MB, nochmal: {len(again)}")
