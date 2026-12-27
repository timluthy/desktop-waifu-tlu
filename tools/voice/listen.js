// Listens to every take: are the words right, is it the same voice, does it laugh, breathe or sound like a robot? Writes <takes>.<part>.jsonl
// node listen.js <folder with parakeet, whisper, ced and speaker> <takes> [part] [parts]
const o = require('sherpa-onnx-node'), fs = require('fs'), path = require('path'), [, , ears, dir, part = 0, parts = 1] = process.argv, E = f => path.join(ears, f), out = `${dir}.${part}.jsonl`, jobs = JSON.parse(fs.readFileSync(path.join(dir, 'jobs.json')));
// Sounds are written down in many ways by a listener, they may be anything. Everything else has to be understood
const CRY = /^(kyaa+|ehehe+|hihi(hi)*|hehe(he)*|waa+h?|uaa+h?|huaa+|huiii+|nya+|iii+h|uff|hach|och|hatschi|boing|autsch|aua|woah|uh|oh|ah|eh|hä|hm|mmh|ehm|puh|pah|psst|schnurr|miau|wuff|yatta|ganbatte|kuckuck|buh|boop|bu+b|la|lalala|ha|yeah|huch|tadaa|hey|nö)$/i, BAKA = /\b(ba|pa)(c|k|g)+(a|er)\b/gi;
const norm = s => s.toLowerCase().replace(BAKA, 'baka').replace(/juchu|yuhu|juhuu/g, 'juhu').replace(/\btapp?\b/g, 'tap').replace(/\bb(edd?|ett|ädd)(y|i|ie)\b/g, 'baddie').replace(/ß/g, 'ss').replace(/\bich habe\b/g, 'ich hab').replace(/\bgibt es\b/g, 'gibts').replace(/\bgeht es\b/g, 'gehts').replace(/[^\p{L}\p{N}*]/gu, ''), open = t => t.replace(/\p{L}+/gu, w => CRY.test(w) ? '*' : w);
/** 1 = every letter understood; a star in the wanted text stands for up to ten letters */
function near(want, heard) {
  const a = norm(want), b = norm(heard).replace(/\*/g, ''), n = a.replace(/\*/g, '').length; let r = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const q = []; for (let j = 0; j <= b.length; j++) q[j] = a[i - 1] === '*' ? Math.min(...r.slice(Math.max(0, j - 10), j + 1)) : j ? Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])) : r[0] + 1; r = q; }
  return Math.max(0, 1 - r[b.length] / Math.max(n, 1));
}
const score = (text, heard) => +Math.max(near(open(text), heard), near(text, heard)).toFixed(2), feat = { sampleRate: 16000, featureDim: 80 };
const hear = (r, w) => { const s = r.createStream(); s.acceptWaveform(w); r.decode(s); return r.getResult(s).text.trim(); };
const first = new o.OfflineRecognizer({ featConfig: feat, modelConfig: { transducer: { encoder: E('parakeet/encoder.int8.onnx'), decoder: E('parakeet/decoder.int8.onnx'), joiner: E('parakeet/joiner.int8.onnx') }, tokens: E('parakeet/tokens.txt'), numThreads: 1, modelType: 'nemo_transducer' } });
let whisper; const second = () => whisper ??= new o.OfflineRecognizer({ featConfig: feat, modelConfig: { whisper: { encoder: E('whisper/small-encoder.int8.onnx'), decoder: E('whisper/small-decoder.int8.onnx'), language: 'de', task: 'transcribe' }, tokens: E('whisper/small-tokens.txt'), numThreads: 1 } }); // only asked when the first one is in doubt
const tagger = new o.AudioTagging({ model: { ced: E('ced/model.int8.onnx'), numThreads: 1, debug: 0 }, labels: E('ced/class_labels_indices.csv'), topK: 527 }), who = new o.SpeakerEmbeddingExtractor({ model: E('speaker/campplus.onnx'), numThreads: 1 });
const TAGS = { synth: ['Speech synthesizer'], laugh: ['Laughter', 'Giggle', 'Chuckle, chortle', 'Snicker'], scream: ['Screaming', 'Shout', 'Yell', 'Children shouting'], sigh: ['Sigh', 'Gasp', 'Breathing'], cry: ['Crying, sobbing', 'Whimper', 'Wail, moan'], whisper: ['Whispering'], music: ['Music'], cat: ['Cat', 'Meow', 'Purr', 'Caterwaul'] };
const rate = (r, text) => { r.score = Math.max(score(text, r.heard), r.heard2 ? score(text, r.heard2) : 0); return r; }, textOf = f => jobs[+f.split('_')[0]].text;
// what was heard before counts again, with the rules of today
const old = (fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []).map(r => rate(r, textOf(r.f))).filter(r => r.score >= .93 || r.heard2 !== undefined), done = new Set(old.map(r => r.f)); fs.writeFileSync(out, old.map(r => JSON.stringify(r) + '\n').join(''));
for (const f of fs.readdirSync(dir).filter(f => /^\d+_\d+\.wav$/.test(f)).sort().filter((f, i) => i % parts == part)) {
  if (done.has(f)) continue; const w = o.readWave(path.join(dir, f), false), r = rate({ f, heard: hear(first, w) }, textOf(f)); if (r.score < .93) { r.heard2 = hear(second(), w); rate(r, textOf(f)); }
  let s = tagger.createStream(); s.acceptWaveform(w); const p = {}; for (const e of tagger.compute(s, 527)) p[e.name] = e.prob; for (const [k, names] of Object.entries(TAGS)) r[k] = +Math.max(...names.map(n => p[n] || 0)).toFixed(3);
  s = who.createStream(); s.acceptWaveform(w); s.inputFinished(); r.voice = [...who.compute(s, false)].map(x => +x.toFixed(4)); fs.appendFileSync(out, JSON.stringify(r) + '\n');
}
