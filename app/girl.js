// Behaviour: what she does and when. rig.js only knows how to move.
(async () => {
const $ = s => document.querySelector(s), D = window.desktop || makePreview(), APP = !!window.desktop, me = $('#me'), rig = new Rig($('#c')), p = rig.p, stage = $('#stage'), bubble = $('#bubble'), menu = $('#menu');
if (!APP) { document.querySelectorAll('.app').forEach(e => e.remove()); }
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const V = RIG_VIEW, U = y => (y - V.y) / V.h; // picture coordinate -> share of the canvas
const S0 = () => { if (S) S.scale = null; };
let S = null;
const layout = () => { const [w, h] = D.box(), H = h - World.HEAD; me.style.width = w + 'px'; me.style.height = h + 'px'; stage.style.width = w + 'px'; stage.style.height = H + 'px'; me.style.setProperty('--seat', World.HEAD + U(V.seat) * H + 'px'); S0(); stage.style.transformOrigin = `${World.VIEW.cx / World.VIEW.w * 100}% ${U(V.seat) * 100}%`; const d = devicePixelRatio || 1; rig.resize(Math.round(w * d), Math.round(H * d)); };
layout(); await rig.load(ASSETS); layout(); addEventListener('resize', layout);

// ---- state
S = { roamAt: rnd(14, 24), mode: 'fall', cur: null, lastActive: 0, movedAt: 0, sleep: false, held: false, talk: 0, blinkAt: 2, blink: -1, happyT: 0, blushT: 0, wowT: 0, sadT: 0, dizzyT: 0, sulkT: 0, yawn: -1, nod: -1, glance: [0, 0], glanceAt: 3, pose: { roll: 0, lean: 0 }, poseAt: 5, kick: 1, kickAt: 0, nextAt: rnd(50, 80), vx: 0, vy: 0, pokes: [], pet: 0, saidAt: -99 };
const store = { get: (k, d) => { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch { /* private window */ } } };
let T = 0, sound = store.get('ton', true), often = store.get('oft', 1), bubbleT, unlocked = APP, roam = store.get('laufen', true), gravity = store.get('schwerkraft', true), listens = store.get('musik', true);
const VOICES = 3, OFTEN = [['selten', 900, 1800], ['normal', 240, 540], ['viel', 75, 180]], today = () => new Date().toDateString();
let volume = sound ? store.get('laut', 100) : 0, minutes = store.get('timer', 25), auto = false; const run = { end: 0, id: 0 };
const RANGE = { volume: [() => volume, v => v ? v + ' %' : 'aus'], often: [() => often, v => ['selten', 'normal', 'viel'][v]], size: [() => Math.round(D.pct() / 5) * 5, v => v + ' %'], timer: [() => minutes, v => v + ' Min.'] };
const show = e => { const v = +e.value; e.style.setProperty('--v', `calc(9px + (100% - 18px) * ${(v - e.min) / (e.max - e.min)})`); const l = RANGE[e.dataset.r][1](v); e.previousElementSibling.textContent = l; e.setAttribute('aria-valuetext', l); };
const label = () => {
  const on = (q, v) => menu.querySelectorAll(q).forEach(b => { const o = v(b); b.classList.toggle('on', o); b.setAttribute(b.dataset.t ? 'aria-selected' : 'aria-pressed', o); });
  menu.querySelectorAll('input').forEach(e => { e.value = RANGE[e.dataset.r][0](); show(e); });
  for (const [a, v] of Object.entries({ roam, gravity, media: listens, auto, knob: store.get('claudeKnopf', true) })) $(`#menu [data-a=${a}]`)?.setAttribute('aria-checked', !!v);
  on('[data-a=normal]', () => !S?.mute && !S?.cop); on('[data-a=mute]', () => !!S?.mute); on('[data-a=cop]', () => !!S?.cop); on('[data-o]', b => b.dataset.o === (S?.wears || '')); menu.classList.toggle('duty', !!S?.cop); menu.classList.toggle('mute', !!S?.mute);
  const left = Math.ceil((run.end - Date.now()) / 60000); $('#menu .go').textContent = run.id ? 'Stopp' : 'Start'; if (run.id) $('#menu [data-r=timer]').previousElementSibling.textContent = `noch ${left} Min.`;
};
const tab = t => { for (const [q, k] of [['[data-t]', 't'], ['[data-p]', 'p']]) menu.querySelectorAll(q).forEach(e => { e.classList.toggle('on', e.dataset[k] === t); if (k === 't') e.setAttribute('aria-selected', e.dataset.t === t); }); }; tab('do'); label(); D.gravity(gravity);

// ---- speech: finished recordings, one per line
const player = { ctx: null, end: 0, src: null, letters: [], round: 0 }, recent = [];
let turn = 0;
const fresh = a => { const f = a.filter(x => !recent.includes(x)), x = pick(f.length ? f : a); recent.push(x); if (recent.length > 40) recent.shift(); return x; };
const sounding = () => !!player.src && player.ctx.currentTime < player.end;
const busy = () => sounding() || T < S.talk || T < S.still || !!S.tp || bubble.classList.contains('ask');
function hush() { turn++; if (player.src) { try { player.src.stop(); } catch { /* already over */ } player.src = null; } player.letters = []; S.talk = S.still = 0; S.face = null; stage.querySelectorAll('.sign').forEach(e => e.remove()); clearTimeout(bubbleT); bubble.classList.remove('on', 'ask'); }
function speaker() {
  if (!player.ctx) { player.ctx = new AudioContext(); player.an = player.ctx.createAnalyser(); player.an.fftSize = 1024; player.vol = player.ctx.createGain(); player.vol.gain.value = volume / 100; player.an.connect(player.vol); player.vol.connect(player.ctx.destination); player.buf = new Float32Array(1024); }
  return player.ctx;
}
// the noises of the handcuffs, made on the spot. A tone: [when, from, to (Hz), length, loudness, shape]; a hiss: [when, from, to, length, loudness]
const NOISE = {
  click: () => ({ hiss: [[0, 3400, 2600, .03, .5], [.085, 4200, 3000, .035, .6]], tone: [[0, 2900, 2850, .05, .09], [.085, 3700, 3650, .09, .1], [.087, 5300, 5250, .12, .05]] }), jingle: () => ({ tone: Array.from({ length: 6 }, (_, i) => { const f = rnd(3300, 6400); return [i * rnd(.028, .05), f, f * .997, rnd(.07, .16), rnd(.02, .045)]; }) }),
  whoosh: () => ({ hiss: [[0, 420, 1900, .16, .22], [.14, 1900, 500, .24, .22]] }), bling: () => ({ tone: [[0, 1318, 1318, .5, .1], [.09, 1760, 1760, .6, .1], [.18, 2637, 2637, .7, .07]] }), rip: () => ({ hiss: [[0, 1300, 5200, .15, .75], [.04, 3000, 7000, .14, .5], [.13, 2200, 1200, .05, .3]] }), thud: () => ({ tone: [[0, 170, 58, .2, .7], [0, 420, 120, .06, .25, 'triangle']], hiss: [[0, 1100, 300, .06, .5]] }), whistle: () => ({ tone: [[0, 2300, 2420, .12, .07], [0, 2440, 2560, .12, .06], [.15, 2360, 2300, .34, .08], [.15, 2500, 2430, .34, .07]] }), pop: () => ({ tone: [[0, 620, 170, .1, .3]], hiss: [[0, 1800, 900, .03, .2]] }), bonk: () => ({ tone: [[0, 250, 95, .17, .5], [0, 900, 420, .05, .16, 'triangle']], hiss: [[0, 1500, 700, .03, .3]] }),
};
function sfx(k) {
  if (!sound || !unlocked || S.mute) return; const c = speaker(); if (c.state !== 'running') { c.resume(); if (!APP) return; } const { tone = [], hiss = [] } = NOISE[k](), t0 = c.currentTime + .01, fade = (t, l, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, l * .2)); g.gain.exponentialRampToValueAtTime(.0004, t + l); g.connect(player.vol); return g; }; S.noise = k;
  for (const [d, f, to, l, v, shape = 'sine'] of tone) { const o = c.createOscillator(); o.type = shape; o.frequency.setValueAtTime(f, t0 + d); o.frequency.exponentialRampToValueAtTime(to, t0 + d + l); o.connect(fade(t0 + d, l, v)); o.start(t0 + d); o.stop(t0 + d + l + .02); }
  if (hiss.length && !player.rush) { const b = player.rush = c.createBuffer(1, c.sampleRate * .5 | 0, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  for (const [d, f, to, l, v] of hiss) { const n = c.createBufferSource(), q = c.createBiquadFilter(); n.buffer = player.rush; q.type = 'bandpass'; q.Q.value = 1.4; q.frequency.setValueAtTime(f, t0 + d); q.frequency.exponentialRampToValueAtTime(to, t0 + d + l); n.connect(q); q.connect(fade(t0 + d, l, v)); n.start(t0 + d); n.stop(t0 + d + l + .02); }
}
/** has she come to this word already? null: she does not say it (any more) */
const spoken = re => { const i = sounding() && player.said ? player.said.text.search(re) : -1; return i < 0 ? null : player.ctx.currentTime >= player.said.at[i] - .03; };
async function play(text) {
  const takes = window.STIMME?.[text], data = Array.isArray(takes) ? pick(takes) : takes; if (!sound || !unlocked || !data) return 0; const mine = turn; // lines that are heard often were recorded twice
  const c = speaker(); if (c.state !== 'running') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 400))]); if (c.state !== 'running') return 0;
  const b = await c.decodeAudioData(Uint8Array.from(atob(data), x => x.charCodeAt(0)).buffer); if (mine !== turn) return -1;
  const s = player.src = c.createBufferSource(), at = c.currentTime + .03; s.buffer = b; s.connect(player.an); s.start(at); player.end = at + b.duration;
  const x = b.getChannelData(0), n = b.sampleRate / 50 | 0, e = []; for (let i = 0; i < x.length; i += n) { let q = 0; for (let j = i; j < i + n && j < x.length; j += 3) q += x[j] * x[j]; e.push(q); } // loudness every 20 ms: the letters skip pauses and breaths
  const lim = Math.max(...e) * .004, on = e.flatMap((q, i) => q > lim ? [i] : []); player.letters = [...text].map((l, i) => ({ at: at + (on[i / text.length * on.length | 0] || 0) * .02, l: l.toLowerCase() })); player.said = { text, at: player.letters.map(q => q.at) }; return b.duration;
}
/** more: feel, before (text only shown), buttons [[label, fn]], late (nobody clicked), note (a message that is shown even while she is silent) */
async function say(text, { feel, before = '', buttons, late, note } = {}) {
  hush(); const mine = turn; S.saidAt = T; feeling(feel); active(); if (S.mute && !note) { S.still = T + 1.8; return mimic(MOOD[text], 1.8); } // with tape on her mouth only her face and her hands answer
  bubble.textContent = before + text; bubble.classList.add('on');
  if (buttons) {
    const box = document.createElement('div'); box.className = 'q'; for (const [l, fn] of buttons) { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { hush(); active(); fn?.(); }; box.append(b); } bubble.append(box); bubble.classList.add('ask');
  }
  keepInside(); let d = 0; if (S.mute) d = 7; else try { d = await play(text); } catch { /* sound broken: she still moves her mouth */ } if (d < 0 || mine !== turn) return; if (!d) { d = clamp(text.length * .065, .7, 8); S.talk = T + d; } mimic(MOOD[text], d);
  bubbleT = setTimeout(() => { if (mine !== turn) return; hush(); if (buttons) late?.(); }, buttons ? 28000 : d * 1000 + 1500);
}
const suits = t => !S.wears || !(S.wears === 'boss' ? /vom Rock|Kleid|Schleife/ : /Kleid|Schleife/).test(t);
const line = (k, o) => { const t = LINES[k][o?.only] || fresh(LINES[k].filter(suits)), a = WORDS[t] || ACT[k], g = a && pick(a); if (a) act(S.mute && g === 'kiss' ? 'shy' : g); return say(t, o); };
function feeling(f) {
  if (!busyArms() && FEEL[f] && Math.random() < .7) act(pick(FEEL[f]));
  if (f === 'happy' || f === 'love') { S.happyT = T + (f === 'love' ? 3.4 : 2.2); S.blushT = T + 4; } if (f === 'love') hearts(6);
  if (f === 'wow') S.wowT = T + 1; if (f === 'nod') S.nod = T; if (f === 'sad') S.sadT = T + 4.5;
}
// Her face goes with the feeling in her voice (moods.js) while she speaks. Pairs: from and to, as a share of the line
const FACE = {
  happy: { glad: [.5, 1], blush: .5 }, giggle: { glad: [0, 1.1], blush: 1, shake: .7 }, love: { glad: [.3, 1], blush: 1, sad: .2 }, touched: { glad: [.35, 1], blush: 1, sad: .45 }, warm: { glad: [.6, 1], blush: .5 }, calm: { glad: [.1, .85] }, relief: { sad: .3, glad: [.3, 1] }, sing: { glad: [0, 1] }, hum: { glad: [0, 1] }, cat: { glad: [.1, .9], blush: .5 },
  thrill: { open: 1.3, brow: .4, glad: [.6, 1.1], blush: .5, shake: .5 }, proud: { glad: [.15, .8], brow: .25, grin: 1 }, joke: { glad: [.6, 1.2], brow: .25 }, fact: { open: 1.25, brow: .35, glad: [.85, 1.1] }, cheer: { frown: .4, open: 1.15, glad: [.7, 1.1], shake: .8 },
  tsun: { frown: 1.5, blush: 1, open: .9, look: [-.8, .05], from: .45, shake: 1 }, scold: { frown: 1.4, shake: .9 }, cop: { frown: 1, shake: .5 }, pout: { frown: .6, sad: .2, open: .75, look: [-.6, .35], from: .3, blush: .4 },
  shriek: { wide: .6, sad: .35, blush: .6, shake: .8 }, scream: { wide: 1, sad: .5, shake: 1 }, wow: { wide: .6 }, confused: { wide: .35, open: 1.25, sad: .3, brow: .35 }, curious: { open: 1.2, brow: .35 }, nervous: { sad: .8, open: 1.15, dart: 1, shake: .3 }, ouch: { shut: .5, sad: .9 }, dizzy: { sad: .6 },
  sad: { sad: 1, open: .75, look: [-.15, .7] }, crushed: { sad: 1, shake: .4 }, bored: { sad: .25, open: .6, look: [.5, .35], to: .6 }, sleepy: { open: .5, sad: .15 }, yawn: { open: .7, sad: .15 }, wonder: { look: [.35, -.7], brow: .2 },
  shy: { sad: .45, open: .85, look: [-.5, .55], blush: 1 }, tease: { open: .85, brow: .2, grin: 1 }, flirt: { open: .8, blush: .4, grin: 1 }, copFlirt: { open: .9, blush: .3, grin: 1, sly: .55 }, whisper: { open: .95, look: [.6, 0], to: .3, brow: .2 }, boss: { sly: .8, open: .9, brow: .15, grin: 1 }, spooky: { frown: .3, open: 1.3, grin: 1 }, mean: { sly: 1, brow: .1, grin: 1 },
}, CALM = {};
// little signs next to her head, as in a manga: [drawing, colour, left, top, movement]
const SIGNS = {
  anger: ['<path d="M9 2Q10 9 3 9M15 2Q14 9 21 9M3 15Q10 15 9 22M21 15Q14 15 15 22"/>', '#e8304f', 62, 5], drop: ['<path fill="currentColor" d="M12 4C15 10 17.5 12.5 17.5 16A5.5 5.5 0 0 1 6.5 16C6.5 12.5 9 10 12 4Z"/>', '#6cb8ee', 60, 7, 'drip'],
  oh: ['<path d="M8 3V13M8 19.5V19.7M16 3V13M16 19.5V19.7"/>', '#f0a020', 62, 4], what: ['<path d="M7 8Q7 3 12 3T17 8C17 12 12 11.5 12 15M12 20.5V20.7"/>', '#8a6fd6', 62, 4], note: ['<path d="M9 18V6L18 4V16"/><path fill="currentColor" d="M9 18A2.5 2 0 1 1 8.9 17.8ZM18 16A2.5 2 0 1 1 17.9 15.8Z"/>', '#d9527f', 62, 4, 'drip up'],
  glint: ['<path fill="currentColor" stroke-width="1" d="M12 1C12.8 8 16 11.2 23 12C16 12.8 12.8 16 12 23C11.2 16 8 12.8 1 12C8 11.2 11.2 8 12 1Z"/>', '#f5bf3a', 83, 11],
}, SIGN = { tsun: 'anger', scold: 'anger', shriek: 'oh', scream: 'oh', fact: 'oh', wow: 'oh', confused: 'what', curious: 'what', nervous: 'drop', relief: 'drop', crushed: 'drop', ouch: 'drop', sing: 'note', hum: 'note' };
// ---- changing clothes: a ring of light runs up her body, and where it has been she wears something else
// Normal and Mommy mode each remember what she wears; you choose it in the menu
const CLOSET = { normal: store.get('outfit', ''), mommy: store.get('outfitMommy', 'boss') };
const RING = [0, 1].map(i => { const e = document.createElement('div'); e.className = 'ring ' + ['back', 'front'][i]; stage[i ? 'append' : 'prepend'](e); return e; });
function dress(name = dev.wears() ? 'claude' : S.mute ? '' : CLOSET[S.cop ? 'mommy' : 'normal']) { // at the Claude panel the hoodie, with the tape otherwise always the dress
  if ((S.wears || '') === name) return; if (rig.wipe) rig.wear(rig.wipe.to); S.wears = name; S.dressT = undefined;
  rig.ready(name).catch(() => {}).then(() => { if (S.wears === name) { S.dressT = T; S.spark = 0; sfx('bling'); } });
}
function choose(name) { dev.C.own = true; CLOSET[S.cop ? 'mommy' : 'normal'] = name; store.set(S.cop ? 'outfitMommy' : 'outfit', name); if ((S.wears || '') === name) return; S.showOff = true; hush(); dress(); label(); }
function dressStep() { // every picture
  if (S.dressT === undefined) return; const x = (T - S.dressT) / 1.05, k = ss(-.06, 1.02, x), on = ss(0, .1, x) * ss(1, .86, x); for (const e of RING) { e.style.top = (1 - k) * 100 + '%'; e.style.opacity = on; e.style.width = 64 + 16 * Math.sin(Math.PI * k) + '%'; }
  if (x < 1) { rig.change(S.wears, k); if (x > S.spark) { S.spark += .1; fx('\u2726', 'star', 2, .16, .84, 1 - k); } } else { rig.wear(S.wears); S.dressT = undefined; if (S.showOff && !busy() && !S.held && !(S.cop && cop.C.game)) line(S.cop ? 'copLook' : S.wears ? 'look' : 'lookBack'); S.showOff = false; }
}
function sign(k) { const [draw, color, x, y, how = ''] = SIGNS[k], e = document.createElement('div'); e.className = 'sign ' + how; e.style.cssText = `left:${x}%;top:${y}%;color:${color}`; e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#fff" stroke-width="6.5">${draw}</g><g stroke="currentColor" stroke-width="3">${draw}</g></svg>`; stage.append(e); setTimeout(() => e.remove(), 1700); }
function mimic(k, d) { if (!FACE[k]) return; S.face = { k, d, t0: T }; if (FACE[k].grin) S.grinT = Math.max(S.grinT || 0, T + d + 1.5); if (SIGN[k]) sign(SIGN[k]); if (/thrill|proud|cheer/.test(k)) stars(3); if (k === 'yawn' && !(T - S.yawn < 2.6 && S.yawn > 0)) S.yawn = T; }
function fx(char, cls, n, x0 = .3, x1 = .7, y = .115) { for (let i = 0; i < n; i++) setTimeout(() => { const e = document.createElement('span'); e.className = 'fx ' + cls; e.textContent = char; e.style.left = rnd(x0, x1) * 100 + '%'; e.style.top = (y + rnd(-.04, .04)) * 100 + '%'; e.style.setProperty('--x', rnd(-24, 24) + 'px'); stage.append(e); setTimeout(() => e.remove(), 1800); }, i * 130); }
const hearts = n => fx('\u2665\uFE0E', '', n), stars = n => fx('\u2726', 'star', n, .32, .68, .05);

// ---- things she starts herself
const active = () => { S.lastActive = T; };
function ask(x) {
  if (!x) { const seen = store.get('gefragt', []), all = ASK.filter(q => suits(q.q)), left = all.filter(q => !seen.includes(q.q)); x = pick(left.length ? left : all); store.set('gefragt', [...(left.length ? seen : []), x.q]); }
  say(x.q, { feel: 'nod', late: () => line('ignored', { feel: 'sad' }), buttons: x.a.map(([l, reply, feel]) => [l, () => {
    if (x.key) store.set('weiss', { ...store.get('weiss', {}), [x.key]: { a: l, day: today() } });
    if (reply === '@game') game(); else if (reply[0] === '@') line(reply.slice(1), { feel }); else say(reply, { feel });
  }]) });
}
const HANDS = ['Schere', 'Stein', 'Papier'];
function game() {
  line('game', { feel: 'happy', late: () => line('ignored'), buttons: HANDS.map((h, i) => [h, () => {
    const mine = Math.random() * 3 | 0, r = (mine - i + 3) % 3, k = r === 0 ? 'draw' : r === 1 ? 'win' : 'lose'; // each hand beats the one before it
    line(k, { before: `Ich hab ${HANDS[mine]}! `, feel: k === 'lose' ? 'sad' : 'happy', buttons: [['Nochmal', game], ['Genug', null]] });
  }]) });
}
function special() {
  const d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(), w = d.getDay(), h = d.getHours();
  if (k >= 1224 && k <= 1226) return 'xmas'; if (k >= 1210 && k < 1224) return 'advent'; if (k === 1231) return 'silvester'; if (k <= 102) return 'newyear'; if (k === 1031) return 'halloween'; if (k === 214) return 'valentine';
  return w === 1 && h < 12 ? 'monday' : w === 5 && h > 12 ? 'friday' : w === 0 || w === 6 ? 'weekend' : null;
}
function wander() { // a stroll, a jump onto a window, or back down
  if (S.cop && cop.C.throne) return cop.rise(true); const r = Math.random(); if (S.mode === 'sit') { if (r < .15) D.hopOff(); return; }
  if (S.mode !== 'stand') return; if (S.cop && last && r < .7) return cop.chase(true); if (r < .22 && D.jump()) return; D.walk((Math.random() < .5 ? -1 : 1) * rnd(160, 640)); if (r > .8) line('walk');
}
function remember() { const w = store.get('weiss', {}), k = pick(Object.keys(w).filter(k => w[k].day !== today() && MEMORY[k]?.[w[k].a])); if (!k) return false; store.set('weiss', { ...w, [k]: { ...w[k], day: today() } }); say(MEMORY[k][w[k].a], { feel: 'happy' }); return true; }
// ---- music and videos: Windows says what is playing, she dances along or watches with you
const media = { now: null, video: false, heard: null, at: 0, since: 0, off: -99, todo: null, said: -99 };
const TOPICS = {
  song: [['songTrick', /never gonna give you up|rick ?roll/], ['songXmas', /weihnacht|christmas|x-?mas|jingle|santa|silent night|stille nacht|let it snow|rudolph/], ['songAnime', /\banime\b|nightcore|vocaloid|miku|[\u3040-\u30ff]/], ['songCalm', /lo-?fi|\bchill|relax|ambient|\bpiano\b|klavier|chopin|beethoven|mozart/], ['songSad', /\bsad\b|traurig|\bcry|tears|lonely|heartbr|weinen|einsam/], ['songLoud', /metal|\brock\b|punk|hardstyle|dubstep|phonk|techno|hardcore|rammstein|slipknot|linkin park/]],
  clip: [['clipCat', /\bcats?\b|katze|kitten|\bkater\b/], ['clipAnime', /\banime|naruto|one piece|demon slayer|crunchyroll/], ['clipGame', /gameplay|let'?s play|minecraft|fortnite|\bgta\b|zelda|speedrun|roblox|valorant|pok[eé]mon|elden ring|mario/], ['clipScary', /horror|grusel|scary|creepy/], ['clipFood', /rezept|kochen|cooking|recipe|mukbang|\bbacken\b/], ['clipLearn', /tutorial|how to|erklärt|lernen|\bdoku\b|anleitung|dokumentation/]],
};
function isVideo(m) { // browsers call everything music, so the title has to help there
  if (m.type === 2) return true; if (!/chrome|edge|firefox|opera|brave|vivaldi|browser|mozilla|308046B0AF4A39CB|vlc|zunevideo|netflix|disney|prime/i.test(m.app)) return false; if (m.album) return false;
  const t = m.title.toLowerCase(), a = (m.artist || '').toLowerCase().replace(/ ?(- topic|vevo|official|musik|music)$/, '');
  return !(/ - topic$|vevo$/i.test(m.artist || '') || /spotify|soundcloud|deezer|music|\blyrics?\b|songtext|official (audio|video)|offizielles (musik)?video|\bfeat\.?|\bft\.|remix|lo-?fi|nightcore|playlist|\bsong\b|\blied\b|soundtrack/.test(t) || a.length > 2 && t.startsWith(a + ' -'));
}
function onMedia(m) { media.heard = m; media.at = T; }
D.onMedia?.(onMedia);
const hears = () => listens && media.now;
function followMedia() {
  const m = listens ? media.heard : null, k = m ? m.title + '|' + m.artist : '', old = media.now ? media.now.title + '|' + media.now.artist : '';
  if (k !== old && T - media.at > (m ? .8 : 2.5)) { // players flicker for a moment between two songs
    if (m) {
      const fresh = !media.now && T - media.off > 25, video = isVideo(m), kind = video ? 'clip' : 'song', all = (m.title + ' ' + m.artist).toLowerCase(), topic = TOPICS[kind].find(([, r]) => r.test(all))?.[0], changed = media.now && video !== media.video;
      if (S.sleep && S.auto) { S.sleep = false; D.rest(false); S.wowT = T + .6; } if (!media.now) media.since = T; media.now = m; media.video = video; active();
      if (!S.sleep && (fresh || changed || T - media.said > 40 && Math.random() < (topic ? [.5, .9, 1] : [.2, .5, .8])[often])) { const t = m.title.length > 42 ? m.title.slice(0, 40).trim() + '…' : m.title; media.todo = { k: topic || (video ? 'video' : 'music') + (fresh || changed ? 'On' : 'Next'), before: `${video ? '▶' : '♪'} ${t}: `, until: T + 12 }; } else media.todo = null;
    } else { media.todo = listens && !S.sleep && T - media.since > 10 && (often || Math.random() < .4) ? { k: (media.video ? 'video' : 'music') + 'Off', until: T + 5 } : null; media.now = null; media.off = T; S.stanceAt = 0; if (S.act && /dance|bop|hum/.test(S.act.k)) S.act = null; }
  }
  const q = media.todo; if (q && T > q.until) media.todo = null; else if (q && !busy() && !S.held && T > S.sulkT && T > S.dizzyT && !/fall|jump/.test(S.mode)) { media.todo = null; media.said = T; line(q.k, { before: q.before || '', feel: /Off$/.test(q.k) ? '' : /Sad|Calm/.test(q.k) ? 'nod' : /Trick|Scary/.test(q.k) ? 'wow' : 'happy' }); }
}
// ---- flirting: winks, air kisses, a cheeky grin
const LOOK = { wink: 1.5, kiss: 2.3, ouch: 1.6 };
function flirt(k, text) { if (S.mute) k = 'wink'; S.fk = { k, t0: T, len: LOOK[k] }; S.grinT = T + 7; if (k === 'kiss') act('kiss'); if (text) line(text, { feel: '' }); if (k === 'kiss') act('kiss'); }
function flirtStep(quiet) { // runs every frame
  if (T > (S.flirtAt ??= T + 40)) { const ok = quiet && !busy() && !S.act && /sit|stand|float/.test(S.mode); S.flirtAt = T + (ok ? rnd(45, 110) * [2, 1, .7][often] * (S.cop ? .6 : 1) * (hears() && media.video ? 3 : 1) : 3); if (ok) flirt(Math.random() < .7 ? 'wink' : 'kiss', S.cop && Math.random() < .65 ? 'copFun' : ''); }
  const f = S.fk && T - S.fk.t0 < S.fk.len && !S.held && !S.sleep ? S.fk : null; if (S.fk && !f) S.fk = null; if (!f) return null; const x = (T - f.t0) / f.len;
  if (f.k === 'kiss' && x > .45 && !f.done) { f.done = 1; hearts(6); } return { ...f, x };
}
// ---- Silent-Modus: a joke, she sticks a strip of black tape over her own mouth and does not say a word until she pulls it off again
function silent(on) {
  if (on ? S.mute && S.tp?.k !== 'rip' : !S.mute || S.tp?.k === 'rip') return; S.fk = null; S.madT = 0; if (!on && p.tape < .1) { S.mute = false; S.tp = S.act = null; dressLater(); return label(); } if (!on) { S.tp = { k: 'rip', t0: T }; act('rip'); return label(); }
  if (S.cop) cop.police(false); hush(); S.mute = true; const change = !!S.wears; dress(); S.tp = { k: 'stick', t0: T + (change ? 1.3 : 0) }; if (!change) act('stick'); label();
}
function tapeStep(dt) { // every picture
  const q = S.tp, x = q ? T - q.t0 : 0; p.mark = Math.max(0, p.mark - dt / 6); if (!q) p.strip = 0; if (q && x >= 0 && !q.on) { q.on = true; act(q.k); }
  const alone = !q || x >= 0 && (S.act?.k !== q.k || S.held || S.sleep || /fall|jump/.test(S.mode)), len = q && ACTS[q.k].len; // something came in between: then it goes quickly
  if (q?.k === 'stick') { p.strip = !alone && x > .42 && x < 1.52 ? 1 : 0; if (alone || x > 1.52) q.done = true; if (alone || x > len - .1) { S.tp = null; if (!alone) flirt('wink'); } }
  if (q?.k === 'rip') {
    if ((alone || x > 1.05) && !q.done) { q.done = true; S.mute = false; p.tape = 0; p.mark = 1; sfx('rip'); stars(3); S.blushT = T + 5; line('muteOff', { feel: '' }); dressLater(); label(); }
    p.strip = q.done && !alone ? x < 2.15 ? 2 : 3 : 0; if (q.done && (alone || x > len - .1)) S.tp = null;
  }
  const on = S.mute && (!S.tp || S.tp.k === 'rip' || S.tp.done); p.tape = on ? clamp(Math.max(.5, p.tape) + dt / .2, 0, 1) : Math.max(0, p.tape - dt / .25);
}
const dressLater = () => { if (CLOSET.normal) setTimeout(() => { if (!S.mute) dress(); }, 2600); }; // back into what you chose
function chatter() {
  if (S.mute) return Math.random() < .35 ? flirt('wink') : line(pick(['wave', 'stretch', 'dance', 'cat', 'shy', 'tsun', 'nice']));
  if (S.cop && !(hears() && media.video)) return cop.chat();
  if (hears() && media.video) { if (Math.random() < .6) line('videoMid', { feel: pick(['happy', 'nod', '']) }); return; } // she does not talk over a film all the time
  if (hears() && Math.random() < .55) return line('musicMid', { feel: 'happy' });
  if (Math.random() < .22) return Math.random() < .75 ? flirt('wink', 'flirt') : flirt('kiss', 'kiss');
  const h = new Date().getHours(), r = Math.random(), day = special(); if ((h >= 23 || h < 5) && r < .12) return line('late', { feel: 'nod' });
  if (day && store.get('tag', '') !== day + today()) { store.set('tag', day + today()); return line(day, { feel: day === 'halloween' ? 'wow' : 'love' }); }
  if (h === 12 && Math.random() < .15) return line('lunch', { feel: 'happy' });
  if (Math.random() < .42) { const k = pick(['wave', 'stretch', 'sneeze', 'hum', 'dance', 'cat', 'shy', 'tsun', S.mode === 'sit' ? 'sit' : 'hum']); return line(k, { feel: { cat: 'happy', shy: 'love', wave: 'happy', sneeze: 'wow' }[k] }); }
  if (r < .5) return ask(); if (r < .65 && remember()) return; if (r < .72) { S.yawn = T; return; } line(r < .8 ? 'nice' : 'idle', { feel: r < .8 ? 'love' : pick(['happy', 'nod', '']) });
}
function hello() {
  if (!store.get('kennt', false)) { store.set('kennt', true); return line('first', { feel: 'love' }); }
  const h = new Date().getHours(); line(h >= 5 && h < 11 ? 'morning' : h < 18 && h >= 11 ? 'day' : h >= 18 && h < 23 ? 'evening' : 'night', { feel: 'happy' });
}
function timer(m) { line('timerSet', { feel: 'nod' }); run.end = Date.now() + m * 60000; run.id = setTimeout(() => { run.id = 0; label(); S.sleep = false; S.kickAt = T + 6; if (S.mute) { act('waveBoth'); say('Die Zeit ist um!', { note: true }); } else line('timerDone', { feel: 'happy' }); stars(6); }, m * 60000); label(); }
function wake(quiet) { if (!S.sleep) return false; S.sleep = false; active(); if (!quiet) line('wake', { feel: 'wow' }); return true; }

// ---- input
const norm = (x, y) => { const r = stage.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; };
const hit = (x, y) => rig.hitTest(...norm(x, y));
let last = null, down = null, passing = null;
function cursor(x, y) {
  const [nx, ny] = norm(x, y), dx = last ? x - last[0] : 0, dy = last ? y - last[1] : 0;
  if (!last || Math.hypot(dx, dy) > 2 && !down) {
    const away = T - S.movedAt; S.movedAt = T;
    if (last && away > 600) { S.sleep = false; line('back', { feel: 'love' }); } else if (S.sleep && S.auto) { wake(true); D.rest(false); S.wowT = T + .6; }
    if (last && ny > -.02 && ny < U(256) && (hit(x, y) || hit((x + last[0]) / 2, (y + last[1]) / 2))) { S.pet += Math.abs(dx) / stage.offsetWidth; if (S.pet > 1) { S.pet = .45; pat(); } }
  }
  if (S.cop && last && !down) cop.brush(x, y, dx, dy, T - (S.brushT || 0)); S.brushT = T; last = [x, y]; S.cur = [clamp((nx - .505) * 1.6, -1, 1), clamp((ny - U(170)) * 1.6, -1, 1)];
  if (!down) { const inMenu = !!document.elementFromPoint(x, y)?.closest('#menu'); if (inMenu || S.sliding) S.menuAt = T; const over = S.sliding || inMenu || hit(x, y) || !!document.elementFromPoint(x, y)?.closest('#bubble.ask') || dev.over(document.elementFromPoint(x, y)); if (over !== passing) { passing = over; D.interactive(over); } }
}
function pat() {
  if (down) return; if (S.sleep) { wake(true); D.rest(false); } active(); if (S.cop && cop.pat()) return; S.happyT = S.petT = T + 1.6; S.blushT = T + 2.6; hearts(2);
  if (T < S.sulkT) { S.sulkT = 0; S.pokes = []; line('forgive', { feel: 'love' }); } else if (!busy() && T - S.saidAt > 7) line(S.cop ? 'copPat' : 'pat', { feel: 'happy' });
}
// ---- clicks: it matters where. More than 0: she likes it, less: she does not
const TOUCH = { head: 1.5, hair: .5, cheek: 1, nose: .5, eye: -.6, mouth: 0, hand: 1.5, arm: .3, bow: -1, belly: 0, skirt: -1.5, legs: -1, shoes: 0 };
function poke(n, part = rig.partAt(...n)) {
  if (S.sleep) { D.rest(false); wake(); return; } if (part === 'throne') { if (S.cop && !cop.C.game && !busy()) line('copReign'); return; } if (part === 'cuffs' && !S.cop) part = 'belly'; const v = TOUCH[part], key = 'on' + part[0].toUpperCase() + part.slice(1); S.touched = part;
  if (S.cop && cop.C.game && !(v < -.6 && cop.C.game === 'cuffed') && cop.poke(part, n)) return;
  if (T < S.sulkT) { if (part !== 'head') return line('sulking'); S.sulkT = 0; S.pokes = []; S.no = S.madT = 0; hearts(3); return line('forgive', { feel: 'love' }); }
  if (S.mute && part === 'mouth') { line('onMouth'); return act('wag'); } // hands off the tape
  if (S.cop && !cop.C.game && cop.poke(part, n)) return; if (S.cop && v >= -.6) { if (part === 'shoes') return line('onShoes'); if (part !== 'head') return line('copPoke'); hearts(4); S.blushT = T + 4; return line('copPat', { feel: 'happy' }); }
  S.mood = clamp((S.mood || 0) + v, -4, 6); S.pokes = [...S.pokes.filter(t => T - t < 9), ...(v < .5 ? [T] : [])]; const c = S.pokes.length;
  if (v < 0) { S.no = (S.no || 0) - v; if (S.no >= 5) { S.no = 0; S.sulkT = T + 45; S.pokes = []; return line('sulk'); } }
  if (c >= 7) { S.sulkT = T + 45; S.pokes = []; return line('sulk'); }
  if (part === 'eye') { S.fk = { k: 'ouch', side: n[0] * V.w + V.x < 507 ? 'L' : 'R', t0: T, len: LOOK.ouch }; return line(key); }
  if (v < 0) { S.grinT = S.happyT = 0; S.madT = T + 5; S.wowT = T + .35; if (part === 'bow' || part === 'skirt') S.blushT = T + 4; return line(S.no >= 3 ? 'onAgain' : S.cop && part === 'bow' ? 'copPoke' : key); }
  if (v >= .5 && S.mood >= 5) { S.mood = 1; S.blushT = T + 6; return flirt('kiss', 'onLove'); }
  if (v >= .5) { S.madT = 0; hearts(v > 1 ? 4 : 2); S.blushT = T + 4; if (part !== 'nose' && part !== 'hair') S.petT = T + 1.2; if (part === 'nose') S.wowT = T + .5; return line(part === 'head' && Math.random() < .5 ? 'pat' : key, { feel: part === 'nose' || part === 'hair' ? '' : 'happy' }); }
  if (c >= 4) { S.wowT = T + .5; return line('poke2'); }
  if (part === 'shoes') S.kickAt = T + 4; if (part === 'belly') S.happyT = T + 2; S.nod = T; line(Math.random() < .25 ? 'poke' : key, { feel: part === 'mouth' ? 'wow' : '' });
}
D.onCursor(cursor);
const canvas = $('#c');
canvas.addEventListener('pointerdown', e => {
  unlocked = true; closeMenu(); if (e.button !== 0 || !hit(e.clientX, e.clientY)) return D.pass?.(e);
  down = { x: e.screenX, y: e.screenY, lx: e.screenX, ly: e.screenY, n: norm(e.clientX, e.clientY), dir: 0, turns: [], t: T, path: [], cuffs: !!S.cop && !S.sleep && rig.partAt(...norm(e.clientX, e.clientY)) === 'cuffs' }; if (down.cuffs) return; canvas.setPointerCapture(e.pointerId); D.dragStart(e);
});
canvas.addEventListener('pointermove', e => {
  if (!down) return; const dx = e.screenX - down.lx, dy = e.screenY - down.ly; if (down.cuffs) { if (Math.hypot(e.screenX - down.x, e.screenY - down.y) > 9) { down = null; cop.steal(); } return; } // the handcuffs can be taken from her
  if (!S.held && Math.hypot(e.screenX - down.x, e.screenY - down.y) > 6) { S.held = true; S.sleep = false; S.wowT = T + 1.2; down.t = T; if (T - (S.liftAt ?? -9) > 3) { S.liftAt = T; line(S.cop ? 'copLift' : 'lift'); } }
  if (S.held) {
    S.vx += dx * .05; S.vy += dy * .05;
    down.path = [...down.path.filter(q => T - q[0] < .5), [T, Math.hypot(dx, dy)]]; const way = down.path.reduce((a, q) => a + q[1], 0);
    down.far = (Math.sign(dx) === down.dir ? down.far || 0 : 0) + Math.abs(dx); if (dx && Math.sign(dx) !== down.dir && down.far >= 0) { down.dir = Math.sign(dx); down.turns = [...down.turns.filter(t => T - t < 1.6), T]; }
    if (down.turns.length >= 6 && way > 260 && T > S.dizzyT) { S.dizzyT = T + 4.5; down.turns = []; stars(5); line('dizzy'); }
    else if (way > 900 && T > S.dizzyT && T - S.saidAt > 4) line('fast', { feel: 'wow' });
  }
  down.lx = e.screenX; down.ly = e.screenY;
});
const up = async () => {
  if (!down) return; const d = down; down = null; active(); if (d.cuffs) return cop.click(); if (!S.held) { D.dragEnd(); return poke(d.n); }
  S.held = false; S.thrown = await D.dragEnd(); if (S.thrown) S.wowT = T + 1;
};
// ---- what the desktop reports
function happened(e) {
  const quietFor = T - S.saidAt, dz = T < S.dizzyT; active();
  if (e === 'sit' || e === 'stand') { S.landT = T; S.happyT = dz ? 0 : T + 1.2; act(e === 'sit' ? null : pick(['cheer', null, null])); if (!dz && (S.thrown || quietFor > 2.5)) line(Math.random() < .25 ? 'drop' : e); S.thrown = false; }
  if (e === 'tight') { S.landT = T; line('tight', { feel: 'wow' }); } if (e === 'bump') { S.landT = T; stars(3); if (quietFor > 1.5) line('bump', { feel: 'wow' }); }
  if (e === 'gone') { S.sleep = false; S.thrown = true; line('gone', { feel: 'wow' }); } if (e === 'ride' && quietFor > 5 && T > (S.rideAt || 0)) { S.rideAt = T + 20; S.sleep = false; line('ride', { feel: 'happy' }); }
  if (e === 'peek') line('peek', { feel: 'happy' }); if (e === 'found') { S.liftAt = T; line('found', { feel: 'wow' }); } if (e === 'hop') { S.wowT = T + .5; S.thrown = false; } if (e === 'crouch') act(null);
}
function keepInside() { const q = S.place; if (!q || !bubble.classList.contains('on')) return; const c = me.offsetWidth * .503, h = bubble.offsetWidth / 2 + 6, x = clamp(0, q.left + h - c, Math.max(q.left + h - c, q.right - h - c)); bubble.style.setProperty('--shift', x.toFixed(0) + 'px'); } // the bubble stays on the screen
D.onPlace((q, events) => { S.place = q; S.mode = q.mode; if (q.mode !== 'fall' && q.mode !== 'jump') bubble.classList.toggle('low', q.low); keepInside(); if (APP) placeMenu(); const k = q.s.toFixed(3); if (k !== S.scale) { S.scale = k; stage.style.transform = k === '1.000' ? '' : `scale(${k})`; const H = stage.offsetHeight, y = U(V.seat); me.style.setProperty('--head', World.HEAD + H * (y - (y - U(V.head - 26)) * q.s) + 'px'); } for (const e of events) happened(e); });
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
// the menu stays where it was opened, also when she moves or changes her size, and never leaves the screen
function placeMenu() {
  if (menu.style.display !== 'block') return; const q = S.place, o = APP ? [q.left, q.top] : [0, 0], b = APP ? [Math.max(0, q.left), Math.max(0, q.top), Math.min(innerWidth, q.right), Math.min(innerHeight, q.bottom)] : [0, 0, innerWidth, innerHeight];
  const z = Math.min(1, (b[2] - b[0] - 8) / 276).toFixed(2); if (menu.style.zoom !== z) menu.style.zoom = z; // only if there is still no room
  menu.style.maxHeight = (b[3] - b[1] - 8) / z + 'px'; const put = (k, at, lo, hi) => { const v = Math.max(lo, Math.min(at, hi)) / z + 'px'; if (menu.style[k] !== v) menu.style[k] = v; }; put('left', S.menu[0] + o[0], b[0] + 4, b[2] - 276 * z - 4); put('top', S.menu[1] + o[1], b[1] + 4, b[3] - menu.getBoundingClientRect().height - 4);
}
addEventListener('contextmenu', e => { e.preventDefault(); if (e.target.closest?.('#menu,#dev,#claude') || S.held || !hit(e.clientX, e.clientY)) return; if (down) { down = null; D.dragEnd(); } const o = APP ? [S.place.left, S.place.top] : [0, 0]; S.menu = [e.clientX - o[0], e.clientY - o[1]]; S.menuAt = T; label(); menu.style.display = 'block'; D.room?.(286); placeMenu(); });
addEventListener('resize', placeMenu); // her window may change after the last word from the desktop
function closeMenu() { menu.style.display = 'none'; S.sliding = false; }
addEventListener('blur', closeMenu); addEventListener('keydown', e => { S.menuAt = T; if (e.key === 'Escape') { closeMenu(); hush(); } });
const step2 = (k, v) => { store.set(k, v); label(); return v; };
menu.addEventListener('pointerdown', e => { unlocked = true; S.sliding = e.target.matches('input'); });
addEventListener('pointerup', () => { S.sliding = false; });
menu.addEventListener('input', e => { show(e.target); if (e.target.dataset.r === 'volume' && player.vol) player.vol.gain.value = e.target.value / 100; });
menu.addEventListener('change', e => { // a slider was let go
  const k = e.target.dataset.r, v = +e.target.value; active(); if (S.sleep) { S.sleep = false; D.rest(false); }
  if (k === 'volume') { volume = v; sound = v > 0; store.set('ton', sound); if (v) store.set('laut', v); if (!v && player.src) hush(); label(); say(LINES[v ? 'loud' : 'quiet'][0], { feel: 'nod' }); }
  if (k === 'often') { often = v; store.set('oft', v); label(); plan(); say(LINES[v ? 'loud' : 'quiet'][0], { feel: 'nod' }); }
  if (k === 'size') { D.size(v); D.room?.(286); } if (k === 'timer') { minutes = v; store.set('timer', v); label(); }
});
menu.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const { a, t } = b.dataset; unlocked = true; active(); if (b.dataset.x !== undefined) return closeMenu(); if (t) { tab(t); return placeMenu(); }
  if (S.sleep && a !== 'sleep') { S.sleep = false; D.rest(false); }
  // switches: the menu stays open
  if (a === 'roam') { roam = !roam; return step2('laufen', roam); } if (a === 'media') { listens = !listens; return step2('musik', listens); } if (a === 'knob') { dev.toggleKnob(); return label(); } if (a === 'gravity') { gravity = !gravity; D.gravity(gravity); return step2('schwerkraft', gravity); }
  if (a === 'auto') { auto = await D.autostart(true); return label(); }
  if (a === 'timer' && run.id) { clearTimeout(run.id); run.id = 0; return label(); }
  // things to do: she starts at once
  closeMenu(); if (a === 'claude') dev.open(); if (a === 'timer') timer(minutes); if (a === 'chat') line('chat', { feel: 'happy' }); if (a === 'ask') ask(); if (a === 'game') game(); if (a === 'joke') line('joke', { feel: 'happy' }); if (a === 'dance') line('dance', { feel: 'happy' });
  if (a === 'flirt') S.cop ? flirt('wink', 'copFun') : Math.random() < .7 ? flirt('wink', 'flirt') : flirt('kiss', 'kiss');
  if (a === 'mute' || a === 'normal' && S.mute) silent(a === 'mute' && !S.mute); else if (a === 'cop' || a === 'normal' && S.cop) cop.toggle(!S.cop); if (b.dataset.c) cop.play(b.dataset.c); if (b.dataset.o !== undefined) choose(b.dataset.o);
  if (a === 'jump' && !(S.mode === 'sit' ? D.jump() || D.hopOff() : D.jump())) say('Ich sehe gerade kein Fenster, auf dem ich sitzen kann!', { feel: 'sad' });
  if (a === 'sleep') { await line('sleep'); D.rest(true); S.sleep = true; S.auto = false; S.yawn = T; }
  if (a === 'quit') { line('bye', { feel: 'love' }); setTimeout(() => D.quit(), 2600); }
});
const plan = () => { S.nextAt = T + rnd(OFTEN[often][1], OFTEN[often][2]) * (S.cop ? .75 : 1); };

// ---- animation
function mouth() {
  if (!sounding()) { if (player.src) { player.src = null; } return -1; }
  const c = player.ctx; let l; while (player.letters.length && player.letters[0].at <= c.currentTime) l = player.letters.shift().l; if (l && /\p{L}/u.test(l)) player.letter = l;
  player.an.getFloatTimeDomainData(player.buf); let q = 0; for (const x of player.buf) q += x * x; const level = clamp((Math.sqrt(q / 1024) - .012) * 6.5, 0, 1), k = player.letter || 'a';
  player.round = /[ouöüw]/.test(k) ? .9 : /[eis]/.test(k) ? .05 : .3; return level * (/[mbp]/.test(k) ? .12 : /[aäo]/.test(k) ? 1 : .72);
}
// Everything glides: a value starts softly, arrives softly and never overshoots. The speed of each value is kept in SPEED.
const SPEED = new Map(), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function glide(o, k, target, w, dt, id = k) { const v = SPEED.get(id) || 0, d = o[k] - target, e = Math.exp(-w * dt), c = v + w * d; o[k] = target + (d + c * dt) * e; SPEED.set(id, (v - w * c * dt) * e); return o[k]; }
const ease = (k, target, speed, dt) => glide(p, k, target, speed * 1.6, dt), toward = (k, on, dt, up, down = up) => { p[k] = clamp(p[k] + (on ? dt / up : -dt / down), 0, 1); };
let hang = 0, hangV = 0, trail = 0, trailV = 0, sq = 0, sqV = 0, knee = 0, kneeV = 0;
Object.assign(p, { pivot: V.feet, slip: 0, yell: 0 }); Object.assign(S, { tiltMax: .2, plant: [0, 0], stepAt: -9, air: 0, dip: 0, side: 0, go: 0, both: 0, ph: 0, amp: .5, openE: 1, tiltE: 0, groove: 0, hopY: 0, shut: 0 });
const occupied = () => menu.style.display === 'block' || dev.engaged();
function update(t, dt) {
  T = t; followMedia(); dressStep(); cop.step(t, dt); dev.step(t, dt); tapeStep(dt); if (menu.style.display === 'block' && !S.sliding && T - S.menuAt > 12) closeMenu(); const heard = mouth(); if (busy() || dev.engaged()) active(); const awake = !S.sleep, dizzy = t < S.dizzyT, sulk = t < S.sulkT, sad = t < S.sadT, fk = flirtStep(awake && !S.held && !sulk && !dizzy && !sad && !occupied() && !S.tp && !cop.C.game); S.pet *= Math.exp(-.7 * dt); S.mood = (S.mood || 0) * Math.exp(-dt / 40); S.no = Math.max(0, (S.no || 0) - dt / 12);
  if (S.held && down && t - down.t > 9 && t - S.saidAt > 9) line(S.cop ? 'copLift' : 'hold');
  if (S.sleep && t > (S.zAt || 0)) { S.zAt = t + 2.6; fx('z', 'z', 1, .6, .7, .06); }
  if (awake && !S.held && t - S.lastActive > (hears() ? 2700 : 150) && t - (S.movedAt || 0) > 90) { S.sleep = S.auto = true; S.yawn = t; hush(); D.rest(true); }
  if (t > S.nextAt) { plan(); if (awake && !busy() && !S.held && !sulk && !occupied() && !cop.C.game) chatter(); }
  if (t > S.roamAt) { const free = roam && !cop.C.game && awake && !busy() && !S.held && !sulk && !dizzy && !occupied(); S.roamAt = t + (free ? rnd(18, 50) : 4); if (free && !(hears() && media.video && Math.random() < .7)) wander(); }
  if (t > S.glanceAt) { S.glanceAt = t + rnd(1.5, 5); S.glance = Math.random() < .5 ? [0, 0] : [rnd(-.8, .8), rnd(-.4, .4)]; }
  if (t > (S.flickAt || 0)) { S.flickAt = t + rnd(.5, 1.8); S.flick = [rnd(-.07, .07), rnd(-.05, .05)]; } // eyes are never quite still
  if (t > S.poseAt) { S.poseAt = t + rnd(4.5, 10); S.pose = { roll: rnd(-.06, .06), lean: rnd(-.5, .5) }; S.kick = rnd(.35, 1); S.legs = pick([0, 0, 1, 2]); S.side = pick([-1, 1, S.side ? 0 : 1]) * rnd(.7, 1); } // shifts her weight to the other leg
  const mx = S.face ? (t - S.face.t0) / S.face.d : 9, M = mx < 1.15 && awake && !sulk ? FACE[S.face.k] : CALM, during = r => !!r && mx > r[0] && mx < r[1], loud = Math.max(0, heard) * (M.shake || 0); // her face while she speaks
  const follow = awake && S.cur && t - (S.movedAt || -99) < 4, look = dizzy ? [Math.cos(t * 9) * .9, Math.sin(t * 9) * .7] : awake && cop.look(t) ? cop.look(t) : sulk ? [-.9, -.1] : M.dart ? [Math.sin(t * 4.3) > 0 ? .5 : -.5, .1] : M.look && during([M.from || 0, M.to || 9]) ? M.look : t < (S.madT || 0) && t > S.wowT + 1.2 ? [-.75, .05] : sad ? [-.15, .7] : follow ? S.cur : hears() && media.video && S.place ? [clamp(((S.place.left + S.place.right) / 2 - me.offsetWidth * .5) / 500, -.8, .8), -.05] : S.glance; // videos are usually in the middle of the screen
  // envelopes
  const q = S.place || {}, sit = S.mode === 'sit' || cop.seated(), walk = S.mode === 'walk', fly = S.mode === 'fall' || S.mode === 'jump', air = S.held || fly || S.mode === 'hold', floats = S.mode === 'float', calm = !air && !walk && !dizzy && awake && S.mode !== 'peek';
  const env = (t0, len) => { const x = (t - t0) / len; return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0; };
  const yawn = S.yawn >= 0 ? env(S.yawn, 2.6) : 0, nod = S.nod >= 0 ? env(S.nod, .55) : 0, wow = t < S.wowT || fly && !dizzy || mx < M.wide, talk = t < S.talk || heard >= 0;
  const g = S.act && ACTS[S.act.k], ga = g ? (t - S.act.t0) / g.len : 2; if (g && ga >= 1) S.act = null; const on = g && ga < 1 ? ss(0, .3 / g.len, ga) * ss(1, 1 - .4 / g.len, ga) : 0, B = on && g.body ? g.body(t, ga) : {}, b = k => (B[k] || 0) * on; // the whole body joins in when she makes a gesture
  const groove = hears() && !media.video && !S.sleep && !S.held && !sulk && !dizzy && !walk && /sit|stand|float/.test(S.mode); S.groove += ((groove ? 1 : 0) - S.groove) * (1 - Math.exp(-2.5 * dt));
  const dance = Math.max(g && g.dance ? on * g.dance : 0, S.groove * .42), beat = t * 6.2, swing = Math.sin(beat / 2), bounce = Math.abs(Math.sin(beat / 2 + .5));
  // ---- head: the eyes go first, the head follows
  p.breath = Math.sin(t * (S.sleep ? 1.15 : 1.75)) * (S.sleep ? 1.3 : 1); const fl = awake ? S.flick : [0, 0];
  ease('lookX', S.sleep ? 0 : look[0] + fl[0], 17, dt); ease('lookY', S.sleep ? .4 : look[1] + fl[1], 17, dt);
  ease('yaw', S.sleep ? .25 : walk ? Math.sign(q.vx) * .85 + look[0] * .1 : S.mode === 'peek' ? -q.side * .5 : look[0] * .85 + b('yaw'), 4.4, dt);
  ease('pitch', S.sleep ? 1.15 : look[1] * .6 - yawn + nod * 1.1 + b('pitch') + S.dip * .5 + (talk ? Math.sin(t * 5.3) * .14 : 0) + loud * .3 + S.groove * Math.sin(beat) * .22 - (S.cop && calm && !p.worn ? .16 : 0), S.sleep ? 1.5 : 6.5, dt);
  ease('roll', S.sleep ? .1 + Math.sin(t * .57) * .015 : S.pose.roll + look[0] * .035 - S.side * .018 + b('roll') + (t < S.happyT ? Math.sin(t * 6) * .035 : 0) + (talk ? Math.sin(t * 2.6) * .02 : 0) + (dizzy ? Math.sin(t * 4.2) * .07 : 0) - dance * swing * .07, 4, dt); p.roll = clamp(p.roll, -.12, .12);
  p.wind = Math.sin(t * .31) * Math.sin(t * .73) * .25 - clamp(S.vx * .25, -1.3, 1.3) - p.walk * p.dir * (.3 + .5 * p.run);
  // ---- face
  if (t > S.blinkAt) { S.blink = t; S.blinkAt = t + (Math.random() < .15 ? .32 : rnd(2, 5.5)); }
  const bl = (t - S.blink) / .24, blink = bl >= 0 && bl < 1 ? 1 - ss(0, .3, bl) * ss(1, .42, bl) : 1, mad = t < (S.madT || 0);
  ease('happy', (M === CALM ? t < S.happyT : during(M.glad) || t < S.petT && !M.frown) && !dizzy && !sulk && !fk ? 1 : 0, 15, dt); const wink = fk?.k === 'wink' && fk.x > .12 && fk.x < .85 || fk?.k === 'kiss' && fk.x > .5 ? 'R' : fk?.k === 'ouch' ? fk.side : ''; p.wink = wink; ease('winkL', wink === 'L' ? 1 : 0, 20, dt); ease('winkR', wink === 'R' ? 1 : 0, 20, dt);
  const eyes = dizzy ? 'swirl' : fk?.k === 'kiss' ? 'heart' : ''; if (eyes) p.eyes = eyes; p.eyesA = clamp((p.eyesA || 0) + (eyes ? dt : -dt) / .14, 0, 1); if (!p.eyesA) p.eyes = '';
  ease('sly', awake && !sulk && !dizzy ? M.sly ?? cop.sly() ?? (S.cop && M === CALM && t > S.happyT && !fk && !sad && !wow && !p.worn ? .5 : 0) : 0, 7, dt);
  ease('grin', (t < (S.grinT || 0) || cop.sly() && p.sly > .5) && awake && !talk && !sulk && !sad && !dizzy && !wow ? 1 : 0, 8, dt); ease('frown', awake && (mad || sulk) ? 1 : M.frown || 0, 9, dt); ease('sad', awake && sad ? 1 : M.sad || 0, 7, dt); ease('brow', !awake ? 0 : wow ? .8 : (talk ? .15 + .25 * Math.sin(t * 2.3) : 0) + (M.brow || 0) + b('brow') + p.grin * .3, 9, dt);
  ease('tongue', wink && fk.k === 'wink' && !talk ? 1 : 0, 14, dt); ease('blush', t < S.blushT || t < S.happyT ? 1 : sulk ? .7 : M.blush || 0, 4, dt);
  const base = S.sleep || mx < M.shut ? 0 : wow ? 1.6 : sulk ? .6 : mad ? .72 : sad || dizzy ? .78 : (M.open || 1.06) * (1 - .27 * p.sly); glide(S, 'openE', base, S.sleep ? 3 : 24, dt, 'open'); p.open = S.openE * blink * (1 - Math.min(1, yawn * 1.6)) * (1 - glide(S, 'shut', b('shut'), 30, dt, 'shut'));
  const syl = heard >= 0 ? heard : talk ? Math.max(0, .5 + .5 * Math.sin(t * 19) * (.6 + .4 * Math.sin(t * 7.3)) + .22 * Math.sin(t * 31)) * (Math.sin(t * 2.9) > -.93 ? 1 : 0) : 0;
  ease('yell', M.shake || 0, 9, dt); ease('mouth', Math.max(syl * (.78 + .2 * p.yell), yawn, wow && !talk ? .34 : 0, b('smile')), 24, dt); ease('mouthO', yawn > .1 ? .75 : heard >= 0 ? player.round : talk ? .3 + .35 * Math.sin(t * 8.1) : wow ? .9 : 0, 13, dt);
  // ---- which painted pose shows: sitting, walking, arms crossed
  p.stand = sit ? 0 : 1; toward('sit', sit, dt, .24, .22); const dir = walk ? q.dir || 1 : p.dir, turned = dir !== p.dir && p.walk > .02; if (!turned) p.dir = dir; toward('walk', walk && !turned, dt, .2, .22);
  if (walk) { p.phase = .42 + (q.gait || 0); glide(p, 'step', q.step || 1, 20, dt); } glide(p, 'run', walk && q.run ? 1 : 0, 8, dt); const go = ss(0, 1, p.walk); S.go = go;
  // ---- pushed by the mouse while held, by the window while sitting; the legs hang behind
  S.vx *= Math.exp(-7 * dt); S.vy *= Math.exp(-7 * dt); const push = S.held ? clamp(S.vx, -4, 4) * 3.2 : sit ? clamp(-(q.vx || 0) / 260, -4, 4) : fly ? clamp((q.vx || 0) / 500, -3, 3) : 0;
  for (let i = 0, n = Math.ceil(dt / .01), h = dt / n; i < n; i++) { hangV += (-hang * 55 - hangV * 4.2 + push) * h; hang += hangV * h; trailV += ((hang * 1.5 - trail) * 70 - trailV * 5) * h; trail += trailV * h; }
  glide(S, 'air', air ? 1 : floats ? .75 : 0, air ? 11 : 16, dt, 'air'); const a = S.air, dip = q.prep ? 1 : 0; S.dip = clamp(S.dip + (dip ? dt / .16 : -dt / .13), 0, 1);
  // landing: knees and hips catch her, faster falls go deeper
  if (S.landT) { const v = clamp((q.impact || 900) / 1500, .35, 1.3); kneeV += (sit ? 5 : 17) * v; sqV -= (sit ? .8 : .35) * v; S.landT = 0; } if (g?.jolt && !S.act?.done && ga > g.jolt && S.act) { S.act.done = 1; sqV -= .4; kneeV += 3; SPEED.set('pitch', (SPEED.get('pitch') || 0) + 9); }
  for (let i = 0, n = Math.ceil(dt / .01), h = dt / n; i < n; i++) { kneeV += (-knee * 150 - kneeV * 17) * h; knee += kneeV * h; } const deep = clamp(knee, -.12, 1) + ss(0, 1, S.dip) * .75 + b('dip');
  const still = (1 - go) * (1 - a), rock = Math.sin(t * .8) * .5 + Math.sin(t * .47 + 1) * .5; // standing she is never quite still
  glide(p, 'hipX', still * (S.sleep ? 0 : S.side * 15 * (1 - p.sit * .6) + rock * 2.5) + b('hip') + dance * swing * (sit ? 9 : 24), dance ? 14 : 4.2, dt); glide(p, 'hipR', still * (1 - p.sit) * S.side * .02 + b('hip') * .0014 + dance * swing * .04, dance ? 14 : 4.2, dt);
  p.hipY = deep * 62 * (1 - p.sit * .8) + Math.abs(p.hipX) * .1 - b('up') * 14 + dance * bounce * (sit ? 4 : 16);
  glide(p, 'lean', S.held ? 0 : S.sleep ? .35 : still * (S.pose.lean + Math.sin(t * .4) * .15 - S.side * .35) + b('lean') - dance * swing * .8 + (dip ? Math.sign(q.vx || 0) * .4 : 0), dance ? 12 : 3.4, dt); glide(p, 'shrug', b('shrug') + (S.held ? .55 : fly ? .8 : 0) + S.dip * .5 - (sad ? .25 : 0) + Math.max(0, yawn) * .8 + loud * .5, 9, dt);
  const tilt = S.mode === 'peek' ? -q.side * .2 + Math.sin(t * 1.4) * .02 : dance * swing * .02 + b('tilt') + (dizzy && !sit && !S.held ? Math.sin(t * 3.4) * .03 : 0); glide(S, 'tiltE', tilt, 11, dt, 'tilt'); glide(S, 'tiltMax', sit ? .1 : .2, 14, dt, 'limit'); p.tilt = S.tiltMax * Math.tanh(hang / S.tiltMax) + S.tiltE;
  // touching down at an angle: her feet stay where they landed, she straightens up and catches up with two quick steps
  const hold = air ? 260 : sit ? V.seat : V.feet, ground = !air && /stand|walk|sit/.test(S.mode); if (ground && !S.ground) { p.slip -= Math.sin(p.tilt) * (hold - p.pivot); p.pivot = hold; for (const k of ['pivot', 'slip', 'fx0', 'fx1']) SPEED.delete(k); S.plant = p.feet.map(f => sit ? 0 : p.slip + f.x); for (const f of p.feet) f.x = 0; S.stepAt = t; }
  S.ground = ground; glide(p, 'pivot', hold, 16, dt); glide(p, 'slip', 0, 7, dt);
  p.bodyY = (floats ? Math.sin(t * 1.6) * 7 : 0) - (g?.hop ? Math.max(0, Math.sin(clamp((ga * g.len - .1) / .34, 0, 1) * Math.PI)) * g.hop + Math.max(0, Math.sin(clamp((ga * g.len - .56) / .3, 0, 1) * Math.PI)) * g.hop * .6 : 0) * (sit ? .3 : 1);
  if (S.hopY > 3 && p.bodyY > -3) kneeV += 6; S.hopY = floats ? 0 : -p.bodyY; // comes down after a little hop
  const pull = S.held ? .014 + clamp(-S.vy * .01, -.03, .03) : fly ? clamp((q.vy || 0) / 60000, -.02, .035) : 0; for (let i = 0, n = Math.ceil(dt / .01), h = dt / n; i < n; i++) { sqV += ((pull - sq) * 260 - sqV * 17) * h; sq += sqV * h; } p.squash = clamp(sq, -.07, .06);
  // ---- legs: seated they dangle, standing one knee gives way, in the air the toes point down
  const amp = S.sleep ? .12 : S.held ? .5 : S.kick * (t < S.kickAt || t < S.happyT ? 1.9 : 1), f = t < S.happyT ? 5 : 1.9; S.ph += f * dt; S.amp += (amp - S.amp) * (1 - Math.exp(-2 * dt)); glide(S, 'both', S.legs === 1 ? 1 : 0, 2, dt, 'both'); const shift = mix(2.6, .5, S.both);
  p.kickL = Math.sin(S.ph) * S.amp; p.kickR = Math.sin(S.ph + shift) * S.amp; p.legL = Math.sin(S.ph - .5) * mix(.022, .045, S.both) * S.amp + trail * .7; p.legR = Math.sin(S.ph + shift - .5) * mix(.022, .045, S.both) * S.amp + trail * .7;
  for (const i of [0, 1]) {
    const F = p.feet[i], m = i ? 1 : -1, rest = Math.max(0, -m * S.side) * still, hop = p.bodyY < -2 ? 1 : 0, up = dance * Math.max(0, m * swing) * 15 + b('toe') * 16 + (hop ? 10 : 0), paddle = Math.sin(t * (fly ? 9 : 3.1) + i * 2.4);
    glide(F, 'x', (ground ? 0 : a) * (-m * 9 - trail * 190 + paddle * (fly ? 12 : 6)), 16, dt, 'fx' + i); glide(F, 'y', -up - a * (i ? 34 + paddle * 12 : 12 - paddle * 9), 17, dt, 'fy' + i); glide(F, 'r', a * m * .13 - up * m * .004 + rest * m * .05, 12, dt, 'fr' + i);
    const D = S.plant[i], z = clamp((t - S.stepAt - (m * D < 0 ? .02 : .12)) / .2, 0, 1); F.sx = D * (1 - z * z * (3 - 2 * z)) - p.slip; F.sy = -Math.sin(Math.PI * z) * Math.min(46, Math.abs(D) * .3);
    glide(F, 'k', -m * (rest * 13 + b('knees') * 12 + a * (i ? 20 : 9)) + m * Math.max(0, deep) * 13, 14, dt, 'fk' + i);
  }
  ease('flare', fly ? clamp((q.vy || 0) / 2200, 0, .55) : dance * .3, 7, dt);
  arms(t, dt, { g: g && ga < 1 ? g : null, ga, sit, walk, air, fly, floats, talk, sulk, sad, dizzy, groove, calm });
}

// ---- arms: [shoulder, elbow, wrist, hand, layer, resting on the seat, length of the forearm, of the upper arm], degrees outwards; shorter = pointing at the viewer. null = whatever the stance says
const HANG = [1.6, 12.3, -19.9, 'relax', 1], SEAT = [0, 22, 60, 'relax', 0, 1], LAP = [3, -27, 8, 'relax', 1], HIP = [33, -98, 66, 'flat', 1, 0, .8], FRONT = [4, -42, 22, 'relax', 1, 0, .92], BACK = [6, -30, 0, 'relax', 0, 0, .62], OUT = [7, 27, -14, 'relax', 1], LOOSE = [12, 14, -16, 'relax', 1], AIR = [50, 92, 0, 'open', 1], CROSS = [[2, -104, 4, 'flat', 1], [1, -116, 2, 'flat', 1]];
const w = (a, n) => Math.sin(a) * n, only = f => (t, x, i) => i ? f(t, x) : null, MOUTH = [12, -167, 14, 'flat', 2, 0, 1, .74];
const ACTS = {
  wave: { len: 2.6, arm: only(t => [34, 121 + w(t * 10, 15), w(t * 10 - .7, 11), 'open', 1]), body: t => ({ hip: 12, lean: -.7, roll: -.06, brow: .4, tilt: w(t * 10, .004) }) },
  waveBoth: { len: 2.4, arm: t => [54, 100 + w(t * 11, 13), w(t * 11 - .7, 9), 'open', 1], body: t => ({ up: Math.abs(w(t * 5.5, 1)), hip: w(t * 5.5, 9), brow: .5, smile: .4, toe: .4 }) },
  cheer: { len: 1.5, hop: 30, arm: t => [60 + w(t * 13, 4), 100, 0, 'open', 1], body: () => ({ shrug: .4, brow: .6, smile: .55 }) },
  hips: { len: 3.6, arm: () => HIP, body: t => ({ hip: 13, lean: .35 + w(t * 1.4, .2), roll: .05, shrug: .15 }) }, hip: { len: 5, arm: (t, x, i) => i ? null : HIP, body: t => ({ hip: -17, lean: .6 + w(t * 1.1, .2), roll: -.05 }) },
  shy: { len: 3.4, arm: (t, x, i) => [12 + w(t * 5 + i, 1), -164, -12 + w(t * 6 + i * 2, 3), 'fist', 2, 0, 1, .7], body: t => ({ shrug: .9, dip: .14, pitch: .5, roll: .05 + w(t * 2.1, .025), knees: 1, tilt: w(t * 2.6, .008) }) },
  cat: { len: 2.8, arm: (t, x, i) => [15, -176 + w(t * 7 + i * Math.PI, 4), -8 + w(t * 7 + i * Math.PI, 16), 'paw', 2, 0, 1, .64], body: t => ({ hip: w(t * 3.5, 14), roll: w(t * 3.5, .07), dip: .1, smile: .3, lean: w(t * 3.5 - .6, .3) }) },
  peace: { len: 2.4, arm: only(t => [16, 152, 6 + w(t * 3, 5), 'peace', 2, 0, 1, .82]), body: () => ({ hip: 15, lean: -.6, roll: .06, brow: .4, smile: .3 }) }, giggle: { len: 1.9, arm: only(t => [12, -170 + w(t * 15, 1.2), 14, 'flat', 2, 0, 1, .74]), body: t => ({ shrug: .5 + w(t * 15, .22), pitch: .3, dip: .07 + w(t * 15, .02), roll: .05, knees: .5 }) },
  think: { len: 3.6, arm: (t, x, i) => i ? [10, -161, 10 + w(t * 3, 4), 'fist', 2, 0, 1, .72] : [6, -92, -4, 'flat', 1, 0, 1.04, .82], body: () => ({ hip: -11, lean: .4, pitch: -.35, roll: .07, brow: .3 }) },
  stretch: { len: 3, arm: (t, x, i) => [70, 119 + w(t * 3 + i, 4), 0, 'fist', 1], body: t => ({ up: 1, toe: 1, lean: w(t * 1.9, .9), pitch: -.5, shrug: .9 }) }, sneeze: { len: 1.9, jolt: .42, arm: only((t, x) => x > .25 ? MOUTH : null), body: (t, x) => x < .42 ? { pitch: -1.1 * x / .42, shrug: .9, brow: .8, smile: .3 } : { pitch: .9, dip: .2, knees: .8, shut: x < .62 ? 1 : 0 } },
  dance: { len: 5.2, dance: 1, arm: (t, x, i) => [40 + w(t * 6.2 / 2 + i * Math.PI, 18), 74 + w(t * 6.2 / 2 + i * Math.PI - .35, 40), w(t * 6.2 - .7, 11), 'open', 1], body: () => ({ smile: .35 }) },
  stick: { len: 2.7, arm: (_, x, i, t = x * 2.7) => t < .5 ? [18, -145, 6, 'fist', 2, 0, .75, .86] : t < .98 ? [37, -152, -5, 'fist', 2, 0, .75, .86] : t < 1.6 ? [15, -169, 9, 'fist', 2, 0, 1.04, .62] : t < 2.05 ? [13, -169, 14, 'flat', 2, 0, .95, .7] : null, body: (_, x, t = x * 2.7) => t < .98 ? { pitch: .35, lean: .15 } : t < 2.05 ? { shrug: .6, dip: t > 1.6 ? .12 : 0, pitch: t > 1.6 ? .2 : 0, shut: t > 1.5 && t < 1.95 ? 1 : 0, knees: .5 } : { hip: 13, lean: -.4, brow: .4 } }, // takes a strip of tape, pulls it tight, sticks it over her mouth and presses it on
  rip: { len: 2.7, arm: (_, x, i, t = x * 2.7) => i ? t < .5 ? [14, -168, 10, 'open', 2, 0, 1, .64] : t < 1.05 ? [15 + w((t - .5) * 26, 1.6), -167 + w((t - .5) * 26, 2), 10, 'fist', 2, 0, 1, .62] : t < 2.15 ? [36, 108, -52, 'fist', 1, 0, .95] : [36, 70, 0, 'open', 1] : t > 1.08 && t < 2.2 ? [14, -166, 14, 'flat', 2, 0, 1, .68] : null, body: (_, x, t = x * 2.7) => t < 1.05 ? { pitch: .15, shrug: .4, brow: t > .5 ? .7 : .2, shut: t > .85 ? 1 : 0 } : { shut: t < 1.6 ? 1 : 0, lean: -.7, hip: 9, shrug: .7, dip: .1, knees: .7 } },
  kiss: { len: 2.2, arm: only((t, x) => x < .45 ? MOUTH : [28, -230 + w(t * 6, 4), -8, 'flat', 2, 0, 1, .84]), body: (t, x) => ({ hip: 14, lean: x < .45 ? -.4 : .5, roll: x < .45 ? .05 : -.05, pitch: x < .45 ? .3 : -.15 }) },
  bop: { len: 5.6, dance: .7, arm: (t, x, i) => [24 + w(t * 3.1 + i * Math.PI, 7), -172 + w(t * 3.1 + i * Math.PI, 9), 4 + w(t * 6.2 + i, 7), 'fist', 2, 0, 1, .74], body: () => ({ smile: .3 }) },
  hum: { len: 3.6, dance: .5, arm: (t, x, i) => i ? [16, 128 + w(t * 6.2, 8), w(t * 6.2 - .6, 10), 'finger', 1, 0, 1, .9] : null }, startled: { len: 1.1, hop: 14, arm: () => MOUTH, body: () => ({ shrug: 1, pitch: -.2, knees: 1 }) }, point: { len: 2, arm: only(t => [20, 66 + w(t * 5, 3), 8, 'open', 1, 0, .85]), body: () => ({ hip: -12, lean: .8, roll: .04, brow: .4 }) },
  cross: { len: 5.5, cross: 1, arm: (t, x, i) => CROSS[i], body: t => ({ hip: 11, lean: -.2 + w(t * 1.2, .2) }) }, back: { len: 4.6, arm: () => BACK, body: t => ({ hip: w(t * 1.7, 11), lean: w(t * 1.7 - .5, .7), roll: .06 + w(t * 1.7, .03), pitch: .15, shrug: .15 }) },
  type: { len: 1e6, arm: (t, x, i) => { const on = Math.sin(t * 1.3) + Math.sin(t * .47) > -.9 ? 1 : 0; return [19 + w(t * 13 + i * 2.1, .5) * on, -113 + w(t * 15 + i * 2.6, 2.4) * on, 12 + w(t * 17 + i * 1.7, 5) * on, 'flat', 1, 0, .78, .93]; }, body: t => ({ pitch: .42 + w(t * .9, .08), roll: w(t * .7, .02), shrug: .12, brow: .1 + Math.max(0, w(t * .37, .3)) }) }, // on her laptop
  hair: { len: 2.7, arm: only((t, x) => { const d = ss(.34, .74, x); return [38 - 14 * d, -205 + 22 * d, 26 - 16 * d, 'flat', 2, 0, 1, .74 + .2 * d]; }), body: () => ({ hip: 14, lean: -.4, roll: .07, pitch: .12 }) },
};
const cop = makeCop({ S, p, rig, D, V, ACTS, HIP, BACK, me, stage, line, act: k => act(k), busy: () => busy(), spoken, hearts, stars, sign, flirt, dress, sfx, label, store, pick, rnd, clamp, ss, w, now: () => T, mouse: () => last });
const dev = makeDev({ S, p, D, V, HEAD: World.HEAD, me, stage, line, act: k => act(k), busy: () => busy(), sfx, stars, dress, label, store, cop, wake, clamp, pick, rnd, now: () => T });
const ACT = { look: ['hip', 'cheer'], lookBack: ['peace', 'cat'], copLook: ['hip', 'hair'], copOn: ['twirl'], copOff: ['wave'], copReign: ['hair', 'point', 'hip'], copFun: ['hip', 'peace', 'point', null], copGood: ['peace', 'cheer', 'hip'], copCatch: ['peace', 'cheer'], copUp: ['wag', 'hips'], copLost: ['hips'], copLift: ['hips', null], copPat: ['shy', 'giggle'], copPoke: ['wag', 'hips', 'cross'], copNice: ['think', 'hip'], copSilent: ['cross'], copYou: ['shy'], copNone: ['hips', 'cross'], copBoss: ['hips', 'cross'], copBossYes: ['cheer', 'peace'], copBossNo: ['wag'], copMiss1: ['hair', 'hip'], copMissYes: ['shy'], copMissNo: ['wag', 'hips'], musicOn: ['dance', 'cheer', 'bop'], musicNext: ['dance', 'bop', 'peace'], musicMid: ['dance', 'bop'], musicOff: ['hips', 'shy', null], videoOn: ['cheer', 'point', 'think'], videoNext: ['peace', null], videoOff: ['hips', null], videoMid: ['giggle', 'think', null], songAnime: ['cheer', 'dance'], songSad: ['shy'], songXmas: ['cheer', 'hum'], songCalm: ['hum'], songLoud: ['dance', 'cheer'], songTrick: ['cross'], clipCat: ['cat'], clipGame: ['point', 'cheer'], clipScary: ['startled'], clipLearn: ['think'], clipFood: ['think'], clipAnime: ['cheer'], first: ['waveBoth'], morning: ['stretch', 'wave'], day: ['wave', 'waveBoth'], evening: ['wave'], back: ['waveBoth', 'cheer'], bye: ['waveBoth'], sulk: ['cross'], sulking: ['cross'], forgive: ['shy', 'peace', 'back'], poke2: ['hips', 'cross'], onHead: ['shy', null], onHair: ['shy', 'hair', 'hair'], onCheek: ['shy'], onNose: ['giggle', null], onEye: [null], onMouth: ['hips'], onHand: ['wave', 'peace', 'waveBoth'], onArm: ['hip', 'cheer'], onBow: ['cross'], onBelly: ['giggle'], onSkirt: ['cross', 'hips'], onLegs: ['hips', 'cross'], onShoes: ['point', null], onAgain: ['cross'], onLove: ['kiss'], flirt: ['hip', 'back', 'hair', 'peace'], dizzy: [null], wake: ['stretch'], joke: ['giggle', 'hip'], nice: ['shy', 'peace', 'back'], game: ['peace', 'cheer'], win: ['cheer', 'peace'], lose: ['shy', 'hips'], draw: ['giggle'], timerDone: ['waveBoth'], peek: ['giggle', null], wave: ['wave', 'waveBoth'], stretch: ['stretch'], sneeze: ['sneeze'], hum: ['hum'], dance: ['dance'], cat: ['cat'], shy: ['shy'], tsun: ['cross'], monday: ['cheer'], friday: ['dance'], weekend: ['dance', 'cheer'], xmas: ['cheer', 'waveBoth'], advent: ['cheer'], newyear: ['cheer'], silvester: ['cheer'], halloween: ['cat'], valentine: ['shy'], lunch: ['think'], late: ['stretch'], walk: [null], chat: ['think', 'point', 'hip', 'peace', 'hair', 'back'], idle: ['think', 'hip', 'peace', 'hair', 'back', null], gone: [null], ride: ['cheer', 'waveBoth'] };
const WORDS = { // gestures that belong to exactly these words
  'Augen zu mir, wenn ich mit dir rede!': ['eyes'], 'Ich gebe hier den Ton an! Und du guckst süß!': ['hips'], 'Na, wirst du etwa rot? Süß!': ['giggle'], 'Wer ist hier die Chefin? Genau! Ich!': ['hair'], 'Nicht so frech! Sonst hole ich die Handschellen!': ['wag'], 'Guck nicht so lieb! Da werde ich ja ganz weich!': ['shy'],
  'Ich entscheide, wann du Pause machst! Also jetzt!': ['wag', 'hips'], 'Hände auf die Tastatur! Und schön lächeln!': ['point'], 'Heute bestimme ich! Keine Widerrede!': ['cross'], 'Sag mal, hast du mich gerade angestarrt? Darfst du!': ['hair', 'hip'], 'Komm mal her! Ja, genau du!': ['beckon'], 'Na, na, na! So frech heute?': ['wag'],
  'Ich sage das nur einmal. Also hör gut zu.': ['wag'], 'Ich frage nicht. Ich entscheide.': ['cross'], 'Schön brav bleiben. Ich sehe alles.': ['eyes'], 'Widerspruch? Niedlich. Abgelehnt!': ['wag', 'hips'], 'Du wartest, bis ich fertig bin. Gut so.': ['cross', 'hair'], 'Heute gehörst du mir. Steht so im Kalender!': ['beckon', 'point'],
};
const FEEL = { happy: ['peace', 'giggle', 'cheer', 'cat', 'back', null], love: ['shy', 'giggle', 'cat', 'back'], wow: ['startled', null], sad: ['shy', null], nod: ['think', 'hip', 'hair', null] };
function act(k) { S.act = k ? { k, t0: T } : null; }
function busyArms() { return !!S.act; }
const A = p.arms.map(a => ({ v: [0, 0, 0], q: [a.u, a.e, a.h], sw: 0 })), MOVE = [[24, 135, 19.5], [15, 120, 18], [11, 150, 19]]; // how fast shoulder, elbow and wrist follow: the hand is always a little late
function arms(t, dt, c) {
  if (c.groove && !S.act && !busy() && t > (S.bopAt || 0)) { S.bopAt = t + rnd(8, 15); act(pick(['bop', 'bop', 'hum', 'dance', 'dance'])); }
  if (t > (S.stanceAt || 0)) { S.stanceAt = t + rnd(9, 24); S.stance = pick(S.cop ? c.sit ? [SEAT, SEAT, 'cross', 'cross', LAP] : ['hip', 'hip', 'cross', 'cross', HANG, BACK] : c.sit ? [SEAT, SEAT, SEAT, LAP, 'cross'] : [HANG, HANG, HANG, FRONT, BACK, 'hip', 'cross']); S.stanceSit = c.sit; if (S.act === null && c.calm && !busy() && !c.groove && Math.random() < .35) act(pick(S.cop ? cop.C.game ? [null] : ['twirl', 'twirl', 'hip', 'hum', 'think', 'back'] : ['hip', 'stretch', 'hum', 'think', 'shy', 'hair', 'back', 'hair'])); }
  if (S.stanceSit !== c.sit) { S.stance = c.sit ? SEAT : HANG; S.stanceSit = c.sit; }
  const crossed = c.calm && !S.held && (c.g ? !!c.g.cross : c.sulk || S.stance === 'cross' && !c.sad && !c.groove && !c.talk), near = [0, 1].every(i => Math.abs(p.arms[i].u - CROSS[i][0]) < 9 && Math.abs(p.arms[i].e - CROSS[i][1]) < 13); toward('cross', crossed && near, dt, .17, .15);
  const go = S.go, ph = p.phase * Math.PI * 2, sw = Math.min(1, p.step) * mix(1, 1.35, p.run);
  for (const i of [0, 1]) {
    const a = p.arms[i], s = A[i], m = i ? 1 : -1; let q = null, own = false;
    if (p.worn) q = cop.WORN(t, i); else if (S.held) q = t < S.wowT ? [AIR[0] + w(t * 8 + i * 2, 9), AIR[1] + w(t * 9 + i * 2.4, 16), w(t * 9 + i, 12), 'open', 1] : [LOOSE[0] - m * trail * 40 + w(t * 1.9 + i, 2), LOOSE[1] - m * trail * 60 + w(t * 1.9 + i - .5, 3), LOOSE[2], 'relax', 1];
    else if (c.fly) q = [AIR[0] + w(t * 8 + i * 2, 7), AIR[1] + w(t * 9 + i * 2.4, 12), w(t * 9 + i, 12), 'open', 1]; else if (c.dizzy) q = [28 + w(t * 4 + i * 2, 7), 40 + w(t * 4 + i * 2, 14), 0, 'open', 1];
    else if (S.dip) q = [20, 6, -22, 'relax', 1]; else if (S.sleep) q = c.sit ? LAP : HANG; else if (c.g) q = c.g.arm(t, c.ga, i); if (!q && crossed) q = CROSS[i]; if (!q && c.sad) q = c.sit ? LAP : FRONT; if (!q && c.floats) q = [16 + w(t * 1.6 + i, 4), 22 + w(t * 1.6 + i - .6, 6), -14, 'relax', 1];
    if (q) own = true; else if (c.walk) q = HANG;
    if (!q && S.mode === 'peek') q = [HANG[0] + w(t * 1.4, 1), HANG[1] + w(t * 1.4 - .6, 2), ...HANG.slice(2)];
    if (!q) { q = S.stance === 'hip' ? (i ? HANG : HIP) : S.stance === 'cross' ? (c.sit ? SEAT : HANG) : S.stance; if (c.talk && !q[5]) q = [q[0] + 2 + w(t * 3.1 + i, 2), q[1] + w(t * 4.3 + i * 2, 5), q[2] + w(t * 5 + i, 6), q[3], q[4]]; else if (!q[5]) q = [q[0] + w(t * 1.75 + .6, .7) - m * p.hipX * .06, q[1] + w(t * 1.1 + i, 1.4) + m * p.hipX * .05, q[2] + w(t * .9 + i * 2, 2), ...q.slice(3)]; }
    if (p.cross > .45 && !crossed) q = CROSS[i]; // first the arms come apart
    if (go > .01 && !own) { // walking: arms swing against the legs, the forearm a little later
      const n = p.dir > 0 ? i : 1 - i, c1 = Math.cos(ph), c2 = Math.cos(ph - .4), u = n ? -3.5 + 6.6 * c1 * sw : -4 + 10 * c1 * sw, f = n ? 6 + 14 * c2 * sw : 4 + 20 * c2 * sw, h = n ? -2.6 + (f - 20) * .7 : 1 + (f - 24) * .7, z = p.run * 24; q = [mix(q[0], u - 3 + p.run * 5, go), mix(q[1], f - u + 3 + z * (n ? 1 : -1) * p.dir * m * .5, go), mix(q[2], h - f, go), 'relax', 1];
    }
    if (!a.z !== !q[4] && a.e < 18 && !q[5]) q = OUT.with(4, q[4]); // behind her back and out again: always around the outside
    const full = q[1] - a.e > 215 ? 360 : a.e - q[1] > 215 ? -360 : 0; a.e += full; s.q[1] += full; // the shorter way round
    const far = Math.abs(a.u - q[0]) + Math.abs(a.e - q[1]), n = Math.max(1, Math.ceil(dt / .01)), h = dt / n, z = 1 - Math.exp(-9 * dt), k = s.k = (s.k ?? 1) + ((c.walk && !own ? 2 : 1) - (s.k ?? 1)) * (1 - Math.exp(-4 * dt)); // walking the arms follow more closely, but they get there gently
    for (let j = 0; j < n; j++) ['u', 'e', 'h'].forEach((key, x) => { const [r, K, d] = MOVE[x]; s.q[x] += (q[x] - s.q[x]) * (1 - Math.exp(-r * k * h)); s.v[x] += ((s.q[x] - a[key]) * K * k * k - s.v[x] * d * k) * h; a[key] += s.v[x] * h; });
    a.len = (a.len ?? 1) + ((q[6] || 1) - (a.len ?? 1)) * z; a.up = (a.up ?? 1) + ((q[7] || 1) - (a.up ?? 1)) * z; a.dip = (a.dip || 0) + (clamp(Math.abs(s.v[1]) / 1300, 0, .34) - (a.dip || 0)) * (1 - Math.exp(-18 * dt)); a.kind = q[3]; // a swinging forearm comes towards the viewer, so it looks shorter; the fingers glide along by themselves
    if (a.z && q[4]) { if (a.z < q[4]) a.z = q[4]; else if (a.z > q[4] && ((s.sw += dt) > .3 || far < 25)) a.z = q[4]; } else if (a.z !== q[4] && a.e > 18) a.z = q[4]; if (a.z === q[4]) s.sw = 0; // in front of the face at once, away from it only when the hand has left
    const painted = q[3] === 'relax' && Math.abs(a.u - 1.6) < 24 && Math.abs(a.e - 12.3) < 24 && a.len > .97 && a.up > .97 && q[4] === 1; a.art = clamp(a.art + (painted ? dt : -dt) / .13, 0, 1);
    const rest = q[5] && c.sit && p.sit > .4 && far < 14 ? 1 : 0; a.rest = clamp(a.rest + (rest ? 1 : -1) * dt / (rest ? .2 : .12), 0, 1); if (!c.sit && p.sit < .3) a.rest = 0;
  }
}
window.girl = { S, player, say, mimic, busy, ask, game, pat, poke, chatter, wander, media, onMedia, isVideo, flirt, silent, cop, dev, sfx, act, line, happened, D, p, rig, update, step: (t, dt) => { const n = Math.max(1, Math.ceil(dt / .04)); for (let i = 1; i <= n; i++) update(t - dt + dt * i / n, dt / n); rig.frame(t, dt); } }; // used by the tests
let prev = performance.now(), clock = 0;
if (!location.hash.includes('manual')) (function loop(now) { requestAnimationFrame(loop); if (now - prev < (S.sleep ? 45 : 11)) return; const dt = Math.min(.15, (now - prev) / 1000); prev = now; clock += dt; D.frame(now); girl.step(clock, dt); })(prev); // D.frame: the desktop side moves her by one step for every picture
if (APP) { auto = await D.autostart(false); label(); }
if (CLOSET.normal) { await rig.ready(CLOSET.normal); rig.wear(S.wears = CLOSET.normal); label(); } // she still wears what you chose last time
document.body.dataset.ready = 1; if (!location.hash.includes('manual')) setTimeout(hello, 1300);
})();
