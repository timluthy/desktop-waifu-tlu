// Mommy-Modus (called cop in the code, it began as a police mode): she wears black lacquer and is in charge. She gives orders, counts down, praises, flirts and runs after the mouse. Her pink plush handcuffs hang on her belt;
// she snaps them onto your mouse pointer, throws them, does tricks with them, loses them on her own head and now and then locks herself up. tie.js knows what they do on the pointer, rig.js how they hang on her.
window.makeCop = ({ S, p, rig, D, V, ACTS, HIP, BACK, me, stage, line, act, busy, spoken, hearts, stars, sign, flirt, dress, sfx, label, store, pick, rnd, clamp, ss, w, now, mouse }) => {
const C = { game: '', todo: [], quiet: null, end: [0, null], away: false, kept: false, say: '', how: '', next: '', bag: [], tries: 0, hand: 0, open: -1, right: false, clicks: 0, clickAt: 0, brushAt: 0, n: 3, beat: -9, throne: null, cool: 0, order: null, cards: 0, stamps: store.get('stempel', 0), printAt: 0 }, OTHER = new Set(Object.keys(ACTS)), own = k => !!k && !OTHER.has(k);
const page = ([x, y]) => { const r = stage.getBoundingClientRect(); return [r.left + (x - V.x) / V.w * r.width, r.top + (y - V.y) / V.h * r.height]; }; // from the figure to the window
const after = (s, f) => { C.todo.push([now() + s, f]); }, quiet = (f, most = 9) => { C.quiet = { f, from: now() + .8, until: now() + most }; }; // as soon as she has finished speaking
function start(k, most, over = stop) { chase(false); C.todo = []; C.quiet = null; C.game = k; C.t0 = now(); C.end = [now() + most, over]; S.askAt = 0; }
function stop() { C.game = ''; C.todo = []; C.quiet = null; C.open = -1; p.worn = 0; S.roamAt = Math.max(S.roamAt, now() + rnd(16, 34)); const k = S.act?.k; if (own(k) && k !== 'stow' && !(S.chase && /brandish|reach/.test(k))) act(rig.where === 'hand' ? 'stow' : null); }

// ---- the mode, questions, running after the mouse
function police(on) { S.cop = on; if (on) { S.mute = false; S.tp = null; p.tape = p.strip = 0; } S.madT = 0; chase(false); stop(); C.away = C.kept = false; C.next = ''; D.tie(on ? 'ready' : 'end'); C.cards = C.cool = 0; C.fresh = on; if (!on) rise(); dress(); if (on) { S.roamAt = now() + 40; S.nextAt = Math.min(S.nextAt, now() + 10); } label(); stamps(); } // the first thing she wants is her throne
function toggle(on) { police(on); line(on ? 'copOn' : 'copOff', { feel: on ? '' : 'happy' }); }
function question() {
  const [q, a] = pick([['copBoss', [['Du!', 'copBossYes'], ['Ich', 'copBossNo']]], ['copMiss1', [['Ja', 'copMissYes'], ['Nö', 'copMissNo']]], ['copNice', [['Ja, dir', 'copYou'], ['Noch nicht', 'copNone']]]]);
  line(q, { feel: '', late: () => line('copSilent'), buttons: a.map(([l, k]) => [l, () => line(k, { feel: /Yes|You/.test(k) ? 'love' : '' })]) });
}
const praise = () => flirt(pick(['wink', 'kiss']), 'copGood');
// ---- the countdown: come to her in time and you are praised, else she comes to you
const here = () => { const m = mouse(), r = stage.getBoundingClientRect(); return !!m && rig.hitTest((m[0] - r.left) / r.width, (m[1] - r.top) / r.height); }, tick = n => { C.n = n; C.beat = now(); };
function count() { start('count', 40); tick(3); C.left = !here(); act('count'); line('copCount', { feel: '' }); quiet(() => { if (C.n > 2) tick(2); after(1.4, half); }); }
function half() { C.left = true; tick(1.5); line('copHalf', { feel: '' }); quiet(() => after(1.2, () => { tick(1); line('copOne', { feel: '' }); quiet(() => { stop(); if (S.mode === 'stand' && mouse() && !near()) chase(true, true); else throwThem(); }); })); }
function came() { start('came', 6); hearts(5); S.blushT = now() + 4; line('copCame', { feel: '' }); act(pick(['cheer', 'peace', 'giggle'])); quiet(stop); }
function chase(on, silent, sure) { if (!on && !S.chase) return; if (on) rise(); S.chase = on ? { n: 0, at: now() + .9, sure } : null; // sure: you asked for it in the menu, so she really does it
  S.askAt = 0; if (on && !silent) line('copChase', { feel: '' }); if (on) act(C.away ? 'reach' : 'brandish'); else if (/brandish|reach/.test(S.act?.k)) act(rig.where === 'hand' ? 'stow' : null); }
const middle = () => me.getBoundingClientRect().left + me.offsetWidth * .503, near = () => mouse() && Math.abs(mouse()[0] - middle()) < me.offsetWidth * .5 && mouse()[1] > stage.getBoundingClientRect().top - 60;
function run() { // every picture while she runs after the mouse
  const c = S.chase, t = now(), thief = C.game === 'thief'; if (!c || t < c.at || S.mode === 'walk') return; if (S.held || S.sleep || S.mode !== 'stand' || !mouse() || t < S.sulkT) return chase(false);
  const d = mouse()[0] - middle();
  if (Math.abs(d) < me.offsetWidth * .34) {
    const up = mouse()[1] < stage.getBoundingClientRect().top - 40; chase(false); if (thief) return up ? busy() || line('copUp', { feel: '' }) : retake(); if (up) return !c.sure && Math.random() < .5 ? line('copUp') : throwThem(); if (c.sure || Math.random() < .68) return arrest();
    hearts(3); S.grinT = t + 6; S.askAt = t + 6; return line('copCatch', { feel: 'happy' });
  }
  if (c.n++ > 2) { chase(false); return thief || line('copLost'); }
  c.at = t + .5; D.walk(d * .45 / (me.offsetWidth / V.w), true); // the mouse may have moved on: she tries three times
}

// ---- her throne: it pops up behind her and she sits on it, with a crown. She stays there until something calls her away
const seated = () => !!C.throne && now() > C.throne.t + .3;
function throne() { if (C.throne) return line('copReign', { feel: '' }); if (S.mode !== 'stand') return rules(); start('throne', 12); act('summon'); line('copThrone', { feel: '' }); after(.55, () => { C.throne = { t: now(), until: now() + rnd(80, 140) }; sfx('thud'); stars(6); after(.32, () => { S.landT = now(); S.stanceAt = now() + 6; }); after(.85, () => { sfx('bling'); }); }); after(2, () => quiet(() => { if (C.throne) hearts(2); stop(); })); }
function rise(say) { if (!C.throne) return; C.throne = null; sfx('pop'); if (C.game === 'throne') stop(); if (say) line('copRise', { feel: '' }); }
// ---- sunglasses
function shades() { if (p.shades > .5) { start('peer', 12); act('peer'); line('copShades', { feel: '', only: 1 }); } else { start('cool', 10); act('shadesOn'); line('copShades', { feel: '', only: 0 }); after(.62, () => { C.cool = now() + rnd(60, 110); sfx('click'); setTimeout(() => sign('glint'), 260); }); } after(p.shades > .5 ? 3.4 : 1.8, () => quiet(stop)); }
// ---- her rules, on a clipboard
function rules() { start('rules', 14); act('rules'); line('copRules', { feel: '' }); after(6, () => quiet(stop)); }
// ---- orders: she looks whether you obey. Done: a stamp, five of them make you her favourite. Not done: a yellow card, then a red one, and then it is the handcuffs
function order(k = pick(mouse() ? ['still', 'eyes', 'head', 'say'] : ['say'])) {
  start('order', 45); C.order = { k, from: 0, on: 0 }; act('wait');
  if (k === 'say') return line('copSay', { feel: '', late: () => C.game === 'order' && bad(), buttons: [['Jawohl, Chefin!', () => done('copSayYes')], ['Nö', bad]] });
  line({ still: 'copStill', eyes: 'copEyes', head: 'copHead' }[k], { feel: '' }); act({ still: 'halt', eyes: 'beckon', head: 'wait' }[k]); quiet(() => { const o = C.order, m = mouse(); if (!o) return; o.from = now() + (k === 'still' ? .7 : 0); o.at = null; o.until = now() + { still: 6.4, eyes: 15, head: 15 }[k]; act('wait'); if (!m) stop(); });
}
function watch(t, dt) { // every picture while an order counts
  const o = C.order, m = mouse(); if (!o?.from || t < o.from || !m) return;
  if (o.k === 'still') { o.at ??= [...m]; if (Math.hypot(m[0] - o.at[0], m[1] - o.at[1]) > 22) return bad(); if (!o.said && t > o.from + 1.6) { o.said = true; line('copWait', { feel: '' }); act('wait'); } if (t > o.until && !busy()) done(); return; }
  if (o.k === 'eyes') { o.on = here() ? o.on + dt : Math.max(0, o.on - dt); if (o.on > 1.8) return done(); } if (t > o.until) bad();
}
function done(k = 'copDone') { start('done', 12); C.order = null; C.cards = 0; line(k, { feel: '' }); act('stamp'); after(ACTS.stamp.len * ACTS.stamp.hit, () => { print('GOOD', 'BOY \u2665', '#e0246c'); hearts(4); C.stamps++; store.set('stempel', C.stamps % 5); stamps(); }); after(2.2, () => quiet(() => { if (C.stamps < 5) return stop(); C.stamps = 0; start('five', 9); hearts(9); stars(6); S.blushT = now() + 6; line('copFive', { feel: '' }); act('kiss'); quiet(() => { stop(); stamps(); }); })); }
function bad() { C.order = null; C.cards++; const red = C.cards > 1; start('card', 12); sfx('whistle'); C.color = red ? 'red' : 'yellow'; act('card'); line(red ? 'copRed' : 'copYellow', { feel: '' }); after(2.5, () => quiet(() => { stop(); if (!red) return; C.cards = 0; if (near() && !C.throne) arrest(); else throwThem(); })); }
function print(a, b, color) { if (C.throne) S.landT = now(); sfx('thud'); C.printAt = now(); stage.querySelectorAll('.print').forEach(e => e.remove()); const e = document.createElement('div'); e.className = 'print'; e.innerHTML = Props.print(a, b, color); stage.append(e); setTimeout(() => e.remove(), 6500); }
function stamps() { const e = document.querySelector('#stamps'); if (e) { e.textContent = '\u2665\uFE0E'.repeat(C.stamps) + '\u2661\uFE0E'.repeat(Math.max(0, 5 - C.stamps)); e.setAttribute('aria-label', C.stamps + ' von 5 Stempeln'); } }
/** every picture, also when she is no longer in charge: things come and go */
function things(t, dt) {
  if (C.throne && (S.held || S.sleep || !S.cop || S.mode !== 'stand' || S.place?.prep)) rise(); if (C.throne && t > C.throne.until && !C.game && !busy()) rise(true); const on = !!C.throne, to = (k, v, up, down) => { p[k] = clamp(p[k] + (v ? dt / up : -dt / down), 0, 1); }, a = S.act, g = a && ACTS[a.k], x = g ? (t - a.t0) / g.len : 2;
  to('throne', on || p.sit > .4 && p.throne > .5 && S.mode === 'stand', .34, .2); to('crown', on && t > C.throne.t + .78, .3, .16); if (C.cool && t > C.cool && !C.game || !S.cop) C.cool = 0; to('shades', !!C.cool, .22, .3); p.peer += ((a?.k === 'peer' && x > .2 && x < .86 ? 1 : 0) - p.peer) * (1 - Math.exp(-12 * dt));
  const lift = on ? 1 : 0; if (lift !== C.lift) { C.lift = lift; me.style.setProperty('--crown', lift ? ((V.head - 26 + 82) / V.h * stage.offsetHeight * (S.place?.s || 1)).toFixed(0) + 'px' : '0px'); } // what she says stays above the crown
  p.held = g?.held && S.cop ? g.held(x) : ['', ''];
}
// ---- onto your mouse and back
const off = () => { if (C.kept) { C.kept = false; D.tie('drop'); } }; // the pair you were allowed to keep
function launch(what, o) { if (C.away) return; C.away = true; C.end = [now() + 5, lost]; D.tie(what, { at: page(rig.anchor()), k: stage.getBoundingClientRect().width / V.w, state: rig.cuffs.q && rig.cuffs.state, ...o }); }
function fling(o = {}) { C.game = 'fly'; launch('throw', o); if (!o.quiet) sfx('whoosh'); }
function toss(to) { C.how = to; const k = stage.getBoundingClientRect().height / V.h; launch('toss', to === 'cap' ? { time: 1, high: 330 * k, turns: 1.25 } : { time: .94, high: 540 * k, turns: 2 }); sfx('whoosh'); }
function arrest() { start('arrest', 5); C.say = 'copSnap'; off(); act('snatch'); }
function throwThem() { start('throw', 6); C.say = 'copHit'; off(); act('throw'); line('copThrow', { feel: '' }); }
function cuffed() { // they snapped shut around your pointer
  const own = C.game === 'thief'; sfx('click'); if (own) return; C.game = 'cuffed'; C.tries = 0; C.todo = []; C.end = [now() + 52, mercy]; S.grinT = now() + 7; if (C.say === 'copHit') stars(4); else hearts(3); line(C.say, { feel: '' }); act(pick(['cheer', 'hips', 'giggle', 'peace'])); after(rnd(8, 12), keys);
}
function missed() { C.how = pick(['', '', 'wrists', 'bonk']); C.end = [now() + 5, lost]; if (C.how !== 'bonk') line('copMiss', { feel: '' }); act(C.how === 'wrists' ? 'both' : 'catch'); after(.35, () => sfx('whoosh')); }
function given() { // they are back with her
  const how = C.how; C.how = ''; C.away = false; if (how === 'wrists') { rig.give('wrists'); return ups(); }
  if (how === 'cap') { rig.give('cap'); return oops(); } if (how === 'caught') { rig.give('hand'); sfx('jingle'); stars(6); S.happyT = now() + 2.4; line('copTada', { feel: '' }); act('hold'); C.todo = []; return after(1.7, stop); }
  if (how === 'bonk') { start('bonk', 8); rig.give('cap'); sfx('bonk'); stars(5); S.blink = now(); line('copBonk', { feel: '' }); act('ouch'); return quiet(found2); }
  rig.give('hand'); sfx('jingle'); act('stow'); stop(); if (C.next) { const k = C.next; C.next = ''; after(1.1, () => play(k)); }
}
function home(k, o) { C.game = 'home'; C.todo = []; C.quiet = null; C.end = [now() + 5, lost]; C.how = ''; act('catch'); if (k) line(k, o); D.tie('home'); sfx('click'); } // she lets you go
function mercy() { home('copMercy', { feel: 'happy' }); }
function lost() { D.tie('off'); C.away = false; stop(); } // something went wrong: she simply has them again
function keys() { // in which hand is the key?
  if (C.game !== 'cuffed') return; if (busy() || S.held || S.mode === 'walk') return after(1.5, keys); C.game = 'key'; C.open = -1; C.hand = Math.random() * 2 | 0; C.end = [now() + 40, mercy]; act('shuffle'); after(.75, () => act('keys')); line('copKey', { feel: '', late: mercy, buttons: [['Links', () => open(0)], ['Rechts', () => open(1)]] });
}
function open(i) {
  if (C.game !== 'key') return; C.game = 'cuffed'; C.todo = []; C.open = i; C.right = C.hand === i; C.end = [now() + 30, mercy]; act('reveal'); sfx(C.right ? 'bling' : 'pop'); if (C.right) { hearts(3); line('copKeyYes', { feel: '' }); return quiet(() => home(), 6); }
  C.tries++; line('copKeyNo', { feel: '' }); quiet(C.tries > 2 ? mercy : keys, 6);
}

// ---- tricks and clumsiness
function bait() { start('bait', 12); C.say = 'copTrap'; off(); act('bait'); line('copBait', { feel: '' }); after(ACTS.bait.len * .93, () => { if (C.game === 'bait') { stop(); line('copSmart', { feel: '' }); } }); }
function trap() { fling({ time: .1, turns: 0, reach: 1e5, quiet: 1 }); }
function trick(to = Math.random() < .55 ? 'caught' : 'cap') { start('trick', 9); C.to = to; act('trick'); line('copTrick', { feel: '' }); }
function oops() { start('lost', 17, found); sfx('jingle'); S.wowT = now() + .7; after(.5, () => { act('search'); line('copOops', { feel: '' }); }); }
function found() { if (C.game === 'found') return; start('found', 6); hearts(3); S.wowT = now() + .6; line('copFound', { feel: '' }); act('uncap'); after(ACTS.uncap.len, stop); }
function found2() { start('found', 6); act('uncap'); after(ACTS.uncap.len, stop); }
function hypno() {
  start('hypno', 45); act('hypno'); line('copHypno', { feel: '' });
  quiet(() => { if (Math.random() < .45) { S.dizzyT = now() + 5; stars(4); line('copDizzy', { feel: '' }); act(null); return after(4, stop); }
    const done = (k, f) => () => { stop(); if (k === 'copWhoYes') { hearts(6); stars(4); } line(k, { feel: f }); act(k === 'copWhoYes' ? 'cheer' : 'hips'); }; line('copWho', { feel: '', late: stop, buttons: [['Du!', done('copWhoYes', '')], ['Klappt nicht', done('copWhoNo', '')]] }); act('hypno'); }, 12);
}
function cuddle() { start('cuddle', 7); act('cuddle'); line('copCuddle', { feel: '' }); after(1, () => hearts(5)); after(ACTS.cuddle.len, stop); }
function twirl(k = 'copTwirl') { start('twirl', 8); if (k) line(k, { feel: '' }); act('twirl'); C.slip = Math.random() < .16; after(ACTS.twirl.len, stop); }
function demo() { start('demo', 14); C.clicks = 0; act('demo'); line('copDemo', { feel: '' }); } // she shows you how it is done
function snap() { p.worn = ++C.clicks; C.clickAt = now(); sfx('click'); if (C.clicks < 2) return; C.game = 'proud'; S.happyT = now() + 1.3; quiet(ups, 5); }
function ups() { start('stuck', 60, slip); p.worn = 2; act('stuck'); S.happyT = 0; S.wowT = now() + 1.1; S.blushT = now() + 9; sign('oh'); sfx('click'); line('copUps', { feel: '' }); quiet(help); }
function help() { line('copHelp', { feel: '', late: slip, buttons: [['Befreien', freed], ['Hihi, nö', () => { S.sadT = now() + 2; after(2.6, slip); }]] }); }
function freed() { if (C.game !== 'stuck') return; start('free', 6); sfx('click'); p.worn = 0; act('stow'); hearts(5); line('copThanks', { feel: '' }); after(1.2, stop); }
function slip() { if (C.game !== 'stuck') return; start('free', 6); sfx('pop'); p.worn = 0; stars(4); line('copSlip', { feel: '' }); act('stow'); after(1.1, stop); }

// ---- you can take them, too
function click(where = rig.where) { // on the handcuffs
  if (where === 'wrists') return freed(); if (where === 'cap') return found(); if (C.game === 'bait') return trap(); if (C.away) return; start('arrest', 5); off(); C.say = 'copSelf'; act('snatch'); S.act.t0 -= .9; S.act.done = 1; fling({ time: .14, turns: 0, reach: 1e5, quiet: 1 });
}
function steal() { if (!S.cop || C.away || rig.where === 'wrists' || !rig.cuffs.q) return; start('thief', 42, () => { if (S.held) return void (C.end[0] = now() + 5); C.kept = true; C.away = false; stop(); line('copKeep', { feel: '' }); act('cross'); }); off(); C.away = true; D.tie('hang', { at: page(rig.anchor()), k: stage.getBoundingClientRect().width / V.w, state: rig.cuffs.state }); sfx('jingle'); S.wowT = now() + .8; line('copSteal', { feel: '' }); act('startled'); C.again = now() + 2.4; }
function retake() { home('copBack', { feel: '' }); hearts(2); }
function gift() { home('copGift', { feel: '' }); hearts(6); S.blushT = now() + 5; }
/** a click on her; true: it belonged to the handcuffs */
function poke(part, n) {
  if (/bow|skirt|legs/.test(part) && /^(order|)$/.test(C.game) && !p.worn && (C.game || Math.random() < .5)) { bad(); return true; } // that was not allowed
  if (C.game === 'order') { if (C.order?.k === 'head' && /head|hair|cheek/.test(part)) done(); return true; }
  if (C.game === 'count') { if (/bow|skirt|legs/.test(part)) { stop(); return false; } came(); return true; }
  if (part === 'cuffs') { click(); return true; } if (p.worn) { freed(); return true; } if (C.game === 'thief') { gift(); return true; }
  if (/cuffed|key/.test(C.game) && (part === 'head' || part === 'hair')) return pat(); if (C.game === 'key') { if (part === 'hand') { const q = [0, 1].map(i => rig.wrist(i)), x = n[0] * V.w + V.x, y = n[1] * V.h + V.y; open(Math.hypot(q[0][0] - x, q[0][1] - y) < Math.hypot(q[1][0] - x, q[1][1] - y) ? 0 : 1); } return true; }
  if (C.game === 'cuffed') { if (!busy()) { C.todo = []; keys(); } return true; }
  if (C.game === 'lost' && part === 'head') { found(); return true; } return !!C.game && C.game !== 'twirl';
}
const pat = () => { if (C.game === 'order' && C.order?.k === 'head') { done(); return true; } if (!/cuffed|key/.test(C.game)) return !!p.worn || /fly|home/.test(C.game); hearts(4); S.blushT = now() + 4; home('copPetFree', { feel: 'happy' }); return true; }; // being stroked makes her weak
/** the mouse moves: it may brush past the handcuffs */
function brush(x, y, dx, dy, dt) { if (p.cuffs < .5 || C.away || p.worn || !(dx || dy)) return; const r = stage.getBoundingClientRect(), k = V.w / r.width; if (!rig.brush((x - r.left) * k + V.x, (y - r.top) * k + V.y, dx * k / Math.max(dt, .008), dy * k / Math.max(dt, .008))) return; if (C.game === 'bait' && rig.where === 'hand') return trap(); if (now() > C.brushAt && Math.hypot(dx, dy) > 3) { C.brushAt = now() + .7; sfx('jingle'); } }
D.onTie(e => {
  if (e === 'on') cuffed(); if (e === 'miss') missed(); if (e === 'back') given(); if (e === 'shake' && C.game === 'cuffed' && !busy()) line('copShake', { feel: '' });
  if (e === 'broken' && !C.kept) { const thief = C.game === 'thief'; chase(false); start('gone', 6, lost); sfx('pop'); if (!thief) { S.wowT = now() + .8; line('copEscape', { feel: '' }); act('startled'); } }
  if (e === 'gone') { if (C.kept) { C.kept = false; return; } if (!C.away) return; C.away = false; stop(); }
});

// ---- what she does with them
const GAMES = { arrest: () => near() || S.mode === 'walk' ? arrest() : S.mode === 'stand' && mouse() ? chase(true, false, true) : throwThem(), throw: throwThem, bait, trick: () => trick(), hypno, cuddle, demo, count, praise, twirl: () => twirl(), throne, shades, rules, order: () => order() };
function play(k) { if (!S.cop) return; if (C.away && k !== 'praise') { C.next = k; if (/cuffed|key|thief/.test(C.game)) home(); return; } stop(); S.dizzyT = 0; GAMES[k](); }
const ready = () => !C.game && !S.held && /stand|sit|float/.test(S.mode);
const tease = () => flirt(Math.random() < .75 ? 'wink' : 'kiss', 'copFun');
function chat() { // now and then she has an idea
  if (!ready()) return; if (C.fresh && S.mode === 'stand') { C.fresh = false; return throne(); } const r = Math.random(); if (r < .08) return question(); if (r < .25) return order(); if (r < .32) return throne(); if (r < .37) return rules(); if (r < .42) return shades(); if (r < .5 && mouse()) return count(); if (r < .55) return twirl(); if (r > .95) return praise(); if (r > .73) return tease();
  if (!C.bag.length) C.bag = ['demo', 'trick', 'throw', 'hypno', 'cuddle', 'bait'].map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); play(C.bag.pop());
}
function step(t, dt) { // every picture, before she moves
  things(t, dt); if (C.game === 'order') watch(t, dt); const q = S.place, z = me.offsetWidth / V.w; if (q) p.win = [-q.left / z, -q.top / z]; if (!S.cop) { p.take = p.whirl = p.swing = p.hug = 0; p.cuffs = clamp(p.cuffs - dt / .2, 0, 1); return; }
  const due = C.todo.filter(e => t >= e[0]); if (due.length) { C.todo = C.todo.filter(e => t < e[0]); for (const e of due) e[1](); } if (C.quiet && t > C.quiet.from && (!busy() || t > C.quiet.until)) { const f = C.quiet.f; C.quiet = null; f(); }
  if (C.game && t > C.end[0]) { const f = C.end[1]; C.end = [t + 9, lost]; f(); } if (S.sleep && C.game) { if (C.away) lost(); else stop(); } if (S.held && !C.away && /arrest|throw|bait|trick|hypno|cuddle|demo|proud|twirl|count|throne|cool|peer|rules|order|done|five|card/.test(C.game)) stop();
  if (S.askAt && t > S.askAt && !busy()) { S.askAt = 0; question(); } run();
  if (C.game === 'thief' && !S.chase && t > C.again && !S.held) { C.again = t + 3; if (S.mode === 'sit') D.hopOff(); else if (S.mode === 'stand' && mouse()) chase(true, true); }
  if (C.game === 'count') { if (!here()) C.left = true; else if (C.left || C.n < 3 && t > C.beat + 1) return came(); if (C.n > 2 && (spoken(/Zwei!/) ?? t > C.t0 + 2.3)) tick(2); }
  if (C.game === 'demo' && t > C.t0 + 1.7) { const said = spoken(C.clicks ? /klick!/ : /Klick,/); if (said ?? (!busy() && t > C.t0 + 2.6 && t > C.clickAt + .7 || t > C.t0 + 9 + C.clicks)) snap(); }
  if (C.away && !/cuffed|key|thief|gone/.test(C.game)) { const h = rig.top(); D.tie('hand', { at: page(/bonk|cap/.test(C.how) ? [h[0], h[1] - 90] : C.how === 'wrists' ? rig.wrist(0) : rig.finger()) }); } // where they are supposed to land
  const a = S.act, g = a && ACTS[a.k], x = g ? (t - a.t0) / g.len : 2, has = !!g?.take && x > g.take[0] && x < g.take[1] && !C.away && C.game !== 'lost'; if (!a && !C.away && !S.held && !S.sleep && (rig.where === 'hand' || rig.where === 'cap' && !C.game)) act(rig.where === 'hand' ? 'stow' : 'uncap'); p.take = has ? 1 : 0; p.whirl = has && g.whirl ? g.whirl(x) : 0; p.swing = has && g.swing ? g.swing(x) : 0; if (has && g.at && x > g.at && !a.done) { a.done = 1; g.go(); }
  p.hug = clamp(p.hug + ((has && g.hug && x > g.hug[0] && x < g.hug[1] ? 1 : 0) - p.hug) * (1 - Math.exp(-11 * dt)), 0, 1); p.cuffs = clamp(p.cuffs + (C.away ? -dt / .03 : dt / .16), 0, 1); p.key = a?.k === 'reveal' && C.right && x > .08 ? C.open : -1;
}
/** where she looks while she is busy with them */
function look(t) {
  if (!S.cop) return null; if (C.away && /cap|caught/.test(C.how)) return [.25, -1]; if (/stuck|proud/.test(C.game)) { const x = (t - C.t0) % 5.2; return x < 2.1 ? [Math.sin(t * 3) * .25, .85] : null; } if (C.game === 'lost') return [Math.sin(t * 2.3) * .95, .35 + Math.sin(t * 1.1) * .4];
  if (C.game === 'demo' && t > C.t0 + .8) return [.1, .7]; if (S.act?.k === 'bait' && !mouse()) return [.7, .1]; return null;
}
const sly = () => ACTS[S.act?.k]?.sly && (now() - S.act.t0) / ACTS[S.act.k].len < .96 ? 1 : null;

// ---- gestures: arm 1 is the one that holds them. take: how long they are in her hand; the arm reaches for her belt before and after
const GRAB = [30, -101, 8, 'relax', 1, 0, .62], UP = [38, 118, 12, 'finger', 1, 0, .92], reachFor = (from, to, f) => (t, x, i) => i ? x < from || x > to ? GRAB : f(t, x) : null;
function aim(kind = 'open') { const m = mouse(), s = page([645, 339]); if (!m) return [40, 70, 0, kind, 1]; let a = Math.atan2(m[0] - s[0], m[1] - s[1]) * 180 / Math.PI; if (a < -75) a = a < -88 ? a + 360 : -75; a = Math.min(a, 215); const u = clamp(a * .5, 4, 74); return [u, a - u, 0, kind, 1, 0, 1]; } // towards the mouse
const tug = t => { const x = t % 3.3, b = m => Math.exp(-(((x - m) / .13) ** 2)); return Math.min(1, b(.5) + b(.95) + b(1.4) * .8); }; // three quick tugs, then she looks at them again
const WORN = (t, i) => { const pull = tug(t), m = i ? 1 : -1, wild = S.held ? 1 : 0; return [15 + pull * 3 + w(t * 9 + i, 3) * wild, -88 + pull * 25 + m * w(t * 1.7, 2.5) + w(t * 11 + i, 7) * wild, 14 - pull * 10, 'fist', 1, 0, .84]; };
const timed = a => ({ ...a, arm: (t, x, i) => a.arm(x * a.len, x, i), body: (t, x) => a.body(x * a.len, x) }); // t counts from the beginning of the gesture
Object.assign(ACTS, {
  count: { len: 60, sly: 1, arm: (t, x, i) => { const b = Math.exp(-(((now() - C.beat) / .16 - 1) ** 2)); return i ? [18 - b * 3, 150 - b * 9 + w(t * 3, 2), 6 + (C.n === 1.5 ? w(t * 9, 13) : 0), C.n > 2 ? 'three' : C.n > 1.5 ? 'peace' : C.n > 1 ? 'half' : 'finger', 2, 0, 1, .82] : HIP; }, body: t => { const b = Math.exp(-(((now() - C.beat) / .16 - 1) ** 2)); return { hip: 14, lean: .35, roll: .05, brow: .3, pitch: b * .5, dip: b * .05 }; } },
  summon: timed({ len: 2.2, sly: 1, arm: (t, x, i) => i ? t < .5 ? [26, 142, 4, 'fist', 2, 0, 1, .84] : t < 1.2 ? [30, 134, 14, 'open', 2, 0, 1, .86] : null : t < 1.1 ? HIP : null, body: t => t < .5 ? { hip: 12, lean: .3, brow: .3 } : t < .9 ? { dip: -.1, up: .5, pitch: -.25, brow: .4 } : { pitch: -.2 } }),
  halt: timed({ len: 6, sly: 1, arm: (t, x, i) => i ? [22, 134 + w(t * 2, 2), 2, 'open', 2, 0, .74, .92] : HIP, body: t => ({ hip: 12, lean: .5, pitch: -.1, brow: .2 }) }), wait: timed({ len: 60, sly: 1, cross: 1, arm: (t, x, i) => [[2, -104, 4, 'flat', 1], [1, -116, 2, 'flat', 1]][i], body: t => ({ hip: 14 + w(t * 1.1, 2), lean: .2, pitch: -.22, roll: .05, brow: .25, toe: Math.max(0, w(t * 7.5, .5)) }) }),
  shadesOn: timed({ len: 2.6, sly: 1, arm: (t, x, i) => i ? t < .3 ? [22, 120, 10, 'fist', 2, 0, 1, .84] : t < 1.15 ? [18, -196, 20, 'finger', 2, 0, 1, .74] : HIP : HIP, body: t => t < .6 ? { pitch: .45, lean: .1 } : { pitch: -.3, hip: 14, lean: -.4, roll: .05, brow: .3 } }),
  peer: timed({ len: 4.2, sly: 1, arm: (t, x, i) => i ? x < .84 ? [18, -194, 20, 'finger', 2, 0, 1, .73] : null : HIP, body: (t, x) => ({ pitch: x > .2 && x < .86 ? .5 : -.1, lean: .6, hip: 12, roll: .04, brow: x > .2 && x < .86 ? .7 : .1 }) }),
  rules: timed({ len: 8, sly: 1, held: x => x > .035 && x < .95 ? ['board', x > .06 && x < .93 ? 'pen' : ''] : ['', ''], arm: (t, x, i) => x > .95 ? null : i ? [20, -118 + w(t * 9, 2) * (Math.sin(t * 1.7) > -.2 ? 1 : 0), 22 + w(t * 9 + 1, 5) * (Math.sin(t * 1.7) > -.2 ? 1 : 0), 'fist', 1, 0, .86, .9] : [24, -112, 20, 'fist', 1, 0, .84, .94], body: t => ({ pitch: Math.sin(t * 1.15) > .1 ? .5 : -.1, hip: 13, lean: .1, brow: .25 }) }),
  card: timed({ len: 3.6, sly: 1, held: x => ['', x > .1 && x < .92 ? C.color : ''], arm: (t, x, i) => i ? x < .1 ? [14, -60, 0, 'fist', 1, 0, .8] : x < .9 ? [20, 146 + w(t * 9, 1.5) * Math.max(0, 1 - t), 6, 'fist', 2, 0, 1, .88] : null : HIP, body: (t, x) => ({ hip: 14, lean: .5, pitch: -.18, roll: .05, brow: .3, up: x > .1 && x < .3 ? .6 : 0 }) }),
  stamp: timed({ len: 3, hit: .4, held: x => ['', x > .05 && x < .9 ? 'stamp' : ''], arm: (t, x, i) => i ? x < .31 ? [44, 112, 0, 'fist', 2, 0, 1, .95] : x < .62 ? [40, 48, 0, 'fist', 2, 0, 1.02, .9] : x < .9 ? [42, 92, 0, 'fist', 2, 0, .95] : null : HIP, body: (t, x) => x < .36 ? { up: .8, pitch: -.2, lean: -.4, brow: .4 } : x < .6 ? { dip: .16, pitch: .35, lean: .8, hip: -8 } : { hip: 13, pitch: -.15, brow: .3, smile: .2 } }),
  wag: { len: 2.8, sly: 1, arm: (t, x, i) => i ? [18, 150 + w(t * 9.5, 3), 6 + w(t * 9.5 - .5, 17), 'finger', 2, 0, 1, .82] : HIP, body: t => ({ hip: 13, lean: .3, roll: .05 + w(t * 9.5, .012), brow: .3 }) },
  beckon: { len: 3.2, sly: 1, arm: (t, x, i) => i ? [20, 141 + w(t * 7.2, 2), 4 + w(t * 7.2, 5), Math.sin(t * 7.2) < .2 ? 'call' : 'hook', 2, 0, 1, .84] : HIP, body: t => ({ hip: -14, lean: .8, roll: .05, pitch: .1 + w(t * 7.2, .05), brow: .35 }) },
  eyes: { len: 3, sly: 1, arm: (t, x, i) => i ? x < .48 ? [16, -188, 16, 'peace', 2, 0, 1, .76] : [22, 72 + w(t * 6, 2), 6, 'finger', 1, 0, .84] : HIP, body: (t, x) => ({ hip: 12, lean: x < .48 ? .1 : .8, pitch: .12, roll: .04, brow: .35 }) },
  twirl: { len: 5.8, sly: 1, take: [.055, .94], whirl: x => x < .66 ? 14.5 * ss(.17, .32, x) : 0, at: .62, go: () => { if (C.game === 'twirl' && C.slip) toss('cap'); else setTimeout(() => sign('glint'), 500); },
    arm: (t, x, i) => { if (!i) return HIP; if (x < .075 || x > .91) return GRAB; const k = Math.min(1, p.whirl / 9); return [38 + Math.cos(p.cuffA + .6) * 1.2 * k, 122 + Math.cos(p.cuffA + .9) * 2.5 * k, 18 + Math.cos(p.cuffA + 1.2) * 7 * k, 'finger', 1, 0, .9]; }, body: () => ({ hip: -15, lean: .3 + p.whirl * .02, roll: .06, pitch: .3 }) },
  snatch: { len: 1.9, sly: 1, take: [.12, 1], at: .47, go: () => fling({ time: .22, turns: 1, reach: 150 }), arm: (t, x, i) => i ? x < .24 ? GRAB : aim(x < .5 ? 'finger' : 'open') : null, body: (t, x) => ({ lean: x < .3 ? -.4 : .8, hip: x < .3 ? 8 : -12, dip: x > .3 && x < .6 ? .12 : 0, brow: .3 }) },
  throw: { len: 2.9, sly: 1, take: [.09, 1], whirl: x => 17 * ss(.17, .34, x), at: .69, go: () => fling(), arm: (t, x, i) => i ? x < .13 ? GRAB : x < .6 ? [48 + Math.cos(p.cuffA) * 2, 122 + Math.cos(p.cuffA + .4) * 4, 16, 'finger', 1, 0, .95] : aim(x < .7 ? 'finger' : 'open') : x < .6 ? HIP : [24, 40, 0, 'open', 1], body: (t, x) => x < .58 ? { lean: -.6, hip: 13, roll: -.04 } : { lean: 1, hip: -16, dip: .14, roll: .05, brow: .4 } },
  catch: { len: 3.2, arm: (t, x, i) => i ? [40, 116 + w(t * 3, 3), 4, 'open', 1] : null, body: () => ({ up: .3, pitch: -.2, hip: 9, lean: -.3 }) }, both: { len: 3.2, arm: () => [17, -80, 6, 'open', 1, 0, .86], body: () => ({ dip: .1, pitch: .1, knees: .6 }) }, ouch: { len: 2.6, arm: (t, x, i) => i ? [54, 150, -40, 'flat', 2, 0, .9] : [20, 40, 0, 'open', 1], body: (t, x) => ({ shut: x < .5 ? 1 : 0, dip: .22, knees: 1, pitch: .5, roll: -.05, shrug: .7 }) },
  stow: { len: 1.4, take: [0, .56], arm: (t, x, i) => i ? x < .16 ? UP : x < .3 ? [36, 60, 4, 'finger', 1, 0, .8] : GRAB : null, body: () => ({ hip: 8 }) }, brandish: { len: 60, sly: 1, take: [.004, 1], arm: (t, x, i) => i ? x < .006 ? GRAB : [44, 112 + w(t * 8, 9), 12 + w(t * 8 - .7, 8), 'finger', 1, 0, .94] : null }, reach: { len: 60, arm: (t, x, i) => [34 + w(t * 6 + i * 2, 6), 62 + w(t * 6 + i * 2 - .5, 9), 0, 'open', 1] },
  bait: { len: 7.8, sly: 1, take: [.045, .955], swing: x => .24 * ss(.1, .2, x) * ss(.9, .84, x), arm: (t, x, i) => i ? x < .06 || x > .935 ? GRAB : [33 + w(t * 1.4, 2), 80 + w(t * 1.4 - .5, 3), 16, 'finger', 1, 0, .97] : HIP, body: t => ({ hip: -14, lean: .7 + w(t * 1.4, .15), roll: .06, brow: .3, tilt: .01 }) },
  trick: { len: 3.6, take: [.06, 1], at: .4, go: () => toss(C.to), arm: (t, x, i) => i ? x < .1 ? GRAB : x < .27 ? [32, 84, 12, 'finger', 1, 0, .95] : x < .37 ? [20, 40, 10, 'finger', 1] : x < .47 ? [40, 112, 4, 'open', 1, 0, .95] : [30, 88, 14, x > .58 ? 'finger' : 'open', 1, 0, .95] : HIP, body: (t, x) => x > .27 && x < .38 ? { dip: .3, knees: .7, pitch: .3 } : { up: x > .38 && x < .5 ? 1 : .2, pitch: C.away ? -.8 : 0, hip: 9, smile: C.away ? .25 : 0 } },
  hold: { len: 1.9, take: [0, 1], arm: (t, x, i) => i ? x < .12 ? [30, 80, 14, 'finger', 1, 0, .95] : UP : [40, 112, 0, 'open', 1], body: () => ({ up: .5, hip: -10, brow: .5, smile: .3 }) },
  search: { len: 18, arm: (t, x, i) => i ? [11, -161, 12 + w(t * 3, 4), 'fist', 2, 0, 1, .72] : HIP, body: t => ({ hip: w(t * 1.5, 13), lean: w(t * 1.5 - .5, .6), roll: w(t * 1.5, .06), brow: .3 }) },
  uncap: { len: 2.5, take: [.36, .8], arm: (t, x, i) => i ? x < .4 ? [70, 132, -46, 'flat', 2, 0, .98] : x < .7 ? UP : GRAB : null, body: (t, x) => ({ pitch: x < .4 ? .35 : 0, roll: x < .4 ? -.05 : .03, shrug: .3 }) },
  hypno: { len: 13, sly: 1, take: [.03, .97], swing: x => .6 * ss(.05, .11, x), arm: (t, x, i) => i ? x < .04 || x > .955 ? GRAB : [30, 125 + w(t * 1.3, 1.5), 8, 'finger', 1, 0, .95] : HIP, body: t => ({ hip: -12, lean: .4, roll: .04 + w(t * 1.3, .03), pitch: .12, brow: .3 }) },
  cuddle: { len: 5, take: [.05, .93], hug: [.13, .88], arm: (t, x, i) => i ? x < .08 || x > .9 ? GRAB : [12, -163 + w(t * 5, 2), 10, 'fist', 2, 0, 1, .74] : [8, -118, -6, 'flat', 1, 0, .98, .9], body: t => ({ roll: .09 + w(t * 2.6, .03), shrug: .7, hip: w(t * 1.9, 10), knees: .5, tilt: w(t * 1.9, .01), smile: .2 }) },
  demo: { len: 14, take: [.02, 1], arm: (t, x, i) => { const s = x * 14; return s < .62 ? i ? GRAB : null : s < 1.2 && i ? [34, 70, 10, 'finger', 1, 0, .92] : [15, -87 + w(t * 5 + i * 2, 2), 14, i ? 'fist' : 'flat', 1, 0, .84]; }, body: (t, x) => ({ brow: .4, hip: -10, lean: .35, roll: .04, smile: .1 }) },
  stuck: { len: 90, arm: WORN, body: t => { const pull = tug(t); return { shrug: .3 + pull * .7, dip: .05 + pull * .24, knees: .6, hip: w(t * 1.7, 9), roll: w(t * 1.7, .04) + pull * .035 * (Math.floor(t / 3.3) % 2 ? -1 : 1), pitch: pull * .25, shut: pull > .55 ? 1 : 0 }; } },
  shuffle: { len: 1, arm: () => BACK, body: t => ({ roll: w(t * 9, .04), hip: w(t * 9, 8), brow: .4 }) }, keys: { len: 60, sly: 1, arm: (t, x, i) => [22, 138 + w(t * 2.6 + i * Math.PI, 5), 2, 'fist', 2, 0, .62, .94], body: t => ({ roll: w(t * 2.6, .035), hip: w(t * 1.3, 8), brow: .4 }) }, reveal: { len: 3, arm: (t, x, i) => [22, 138, i === C.open ? 8 : 2, i === C.open ? 'open' : 'fist', 2, 0, .62, .94], body: () => C.right ? { shrug: .5, pitch: .2 } : { roll: .06, hip: 10, smile: .3 } },
});
return { C, stop, seated, rise, police, toggle, question, chase, step, look, sly, chat, play, poke, pat, brush, click, steal, ready, launch, arrest, freed, WORN, page, order, stamps };
};
