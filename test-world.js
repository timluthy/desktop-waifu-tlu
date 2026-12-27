// node test-world.js: does she find her place on the desktop?
const A = require('assert'), World = require('./app/world.js'), K = 740 / 1640, SCREEN = [{ x: 0, y: 0, width: 1920, height: 1040 }];
const run = (w, s) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60); return w.take(); }, at = (w, c, seat) => { w.grab(); w.carry(c - w.cx, seat - w.seat); };
const make = (wins = [], areas = SCREEN) => { const w = new World(K, areas); w.wins = wins; return w; }, W = (id, x, y, width, height) => ({ id, x, y, width, height });
const T = {
  'fällt auf die Taskleiste und steht'() { const w = make(); at(w, 900, 300); w.release(); const e = run(w, 2); A.equal(w.mode, 'stand'); A.ok(Math.abs(w.y + w.feet - 1040) < 1); A.deepEqual(e, ['stand']); },
  'landet sitzend auf einem Fenster'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 300); w.release(); A.deepEqual(run(w, 2), ['sit']); A.equal(w.mode, 'sit'); A.ok(Math.abs(w.y + w.seat - 600) < 1); A.equal(w.s, 1); },
  'etwas zu tief abgesetzt: hüpft auf die Kante'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 700); w.release(); run(w, 2); A.equal(w.mode, 'sit'); A.ok(Math.abs(w.c - 900) < 2); },
  'viel zu tief: fällt vor dem Fenster zu Boden'() { const w = make([W(1, 500, 500, 800, 500)]); at(w, 900, 760); w.release(); run(w, 2); A.equal(w.mode, 'stand'); },
  'neben dem Fenster: steht'() { const w = make([W(1, 500, 600, 300, 300)]); at(w, 1200, 300); w.release(); run(w, 2); A.equal(w.mode, 'stand'); },
  'fährt mit dem Fenster mit'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 500); w.release(); run(w, 2); for (let i = 0; i < 30; i++) { w.wins = [W(1, 500 + i * 10, 600 - i * 2, 800, 400)]; w.step(1 / 60); } A.ok(Math.abs(w.c - 1190) < 2); A.ok(Math.abs(w.y + w.seat - 542) < 1); A.deepEqual(w.take(), ['ride']); },
  'Fenster geschlossen: fällt und steht'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 500); w.release(); run(w, 2); w.wins = []; A.deepEqual(run(w, 2), ['gone', 'stand']); },
  'Fenster maximiert: kein Platz, fällt'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 500); w.release(); run(w, 2); w.wins = [W(1, 0, 0, 1920, 1040)]; A.deepEqual(run(w, 3), ['gone', 'stand']); },
  'anderes Fenster legt sich darüber: fällt'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 500); w.release(); run(w, 2); w.wins = [W(2, 400, 200, 1000, 700), W(1, 500, 600, 800, 400)]; const e = run(w, 2); A.equal(e[0], 'gone'); A.notEqual(w.on?.id, 1); },
  'verdeckte Kante ist kein Sitzplatz'() { const w = make([W(2, 400, 550, 1000, 400), W(1, 500, 600, 800, 400)]); at(w, 900, 300); w.release(); run(w, 2); A.equal(w.on.id, 2); },
  'fällt auf das oberste von zwei Fenstern darunter'() { const w = make([W(1, 500, 800, 800, 200), W(2, 600, 500, 700, 250)]); at(w, 900, 300); w.release(); run(w, 2); A.equal(w.on.id, 2); w.wins = [W(1, 500, 800, 800, 200)]; run(w, 2); A.equal(w.on.id, 1); },
  'wenig Platz nach oben: macht sich klein'() { const w = make([W(1, 500, 220, 800, 600)]); at(w, 900, 200); w.release(); const e = run(w, 2); A.equal(w.mode, 'sit'); A.ok(w.s > .5 && w.s < .65, w.s); A.ok(e.includes('tight')); A.ok(w.place().low); },
  'Wurf prallt an der Wand ab und bleibt im Bild'() { const w = make(); at(w, 1500, 400); w.release(3000, -800); const e = run(w, 4); A.ok(e.includes('bump')); A.equal(w.mode, 'stand'); A.ok(w.c > 0 && w.c < 1920); },
  'am Rand losgelassen: guckt hervor'() { const w = make(); at(w, 4, 500); w.release(); A.deepEqual(run(w, 1), ['peek']); A.equal(w.mode, 'peek'); A.equal(w.side, -1); w.grab(); A.deepEqual(w.take(), ['found']); },
  'zwischen zwei Bildschirmen ist kein Rand'() { const w = make([], [...SCREEN, { x: 1920, y: 0, width: 1920, height: 1080 }]); at(w, 1918, 500); w.release(); run(w, 2); A.equal(w.mode, 'stand'); },
  'zweiter Bildschirm hat seinen eigenen Boden'() { const w = make([], [...SCREEN, { x: 1920, y: 200, width: 1920, height: 1040 }]); at(w, 2800, 500); w.release(); run(w, 2); A.ok(Math.abs(w.y + w.feet - 1240) < 1); },
  'läuft und bleibt am Bildschirm'() { const w = make(); at(w, 900, 600); w.release(); run(w, 2); A.ok(w.walk(400)); A.deepEqual(run(w, 6), ['arrived']); A.ok(Math.abs(w.c - 1300) < 2); w.walk(5000); run(w, 20); A.ok(w.c < 1920 - w.w * .27); },
  'macht nur ganze Doppelschritte, läuft weich an und hält weich'() {
    for (const dx of [45, 160, 246, 300, 500, 640, -380, -900]) for (const fast of [false, true]) {
      const w = make(); at(w, 960, 600); w.release(); run(w, 2); const from = w.c; A.ok(w.walk(dx, fast)); let last = 0, c = w.c, v = 0, jerk = 0, top = 0; const goal = w.trip.from + w.trip.d, n = w.trip.n;
      while (w.mode === 'walk') { const q = w.place(); A.ok(q.gait >= last && q.step > .1 && q.step <= 1.26, `${dx} ${q.step}`); last = q.gait; w.step(1 / 120); const nv = (w.c - c) * 120; jerk = Math.max(jerk, Math.abs(nv - v)); top = Math.max(top, Math.abs(nv)); v = nv; c = w.c; }
      A.ok(Math.abs(w.c - goal) < .01 && Math.sign(w.c - from) === Math.sign(dx)); A.ok(Number.isInteger(n)); A.ok(jerk < top * .12, `Ruck ${jerk} von ${top}`);
    }
  },
  'geht vor dem Sprung in die Hocke; ist das Fenster dann weg, bleibt sie stehen'() { const w = make([W(1, 500, 500, 700, 300)]); at(w, 1400, 800); w.release(); run(w, 2); A.ok(w.jump()); A.equal(w.mode, 'stand'); A.ok(w.place().prep); A.ok(!w.walk(200)); w.wins = []; run(w, 1); A.equal(w.mode, 'stand'); A.ok(!w.place().prep); },
  'springt auf jedes erreichbare Fenster'() { for (let n = 0; n < 60; n++) { const w = make([W(1, 200, 500 + n * 5, 500, 300), W(2, 1000, 420, 700, 300)]); at(w, 200 + n * 25, 990); w.release(); run(w, 2); if (w.mode !== 'stand') continue; A.ok(w.jump()); run(w, 3); A.equal(w.mode, 'sit', 'Start ' + n); } },
  'springt herunter, nicht zurück auf dasselbe Fenster'() { const w = make([W(1, 500, 600, 800, 400)]); at(w, 900, 500); w.release(); run(w, 2); A.ok(w.hopOff()); run(w, 2); A.equal(w.mode, 'stand'); },
  'ohne Schwerkraft bleibt sie, wo man sie hinstellt'() { const w = make(); w.gravity = false; at(w, 900, 600); const y = w.y; w.release(); run(w, 2); A.equal(w.mode, 'float'); A.ok(Math.abs(w.y - y) < 1); },
  'Nickerchen auf der Taskleiste und wieder hoch'() { const w = make(); at(w, 900, 600); w.release(); run(w, 2); A.ok(w.rest(true)); run(w, 1); A.ok(Math.abs(w.y + w.seat - 1040) < 2); w.rest(false); run(w, 1); A.ok(Math.abs(w.y + w.feet - 1040) < 1); },
  'im Fenster losgelassen: sitzt auf der Unterkante'() { const w = make([W(1, 500, 200, 800, 560)]); at(w, 900, 560); w.release(); A.deepEqual(run(w, 2), ['sit']); A.equal(w.on.e, 1); A.ok(Math.abs(w.y + w.seat - 760) < 1); A.equal(w.s, 1); w.wins = [W(1, 540, 180, 800, 600)]; run(w, .5); A.ok(Math.abs(w.y + w.seat - 780) < 1); A.ok(Math.abs(w.c - 940) < 2); w.wins = []; run(w, 2); A.equal(w.mode, 'stand'); },
  'über dem Fenster losgelassen: weiterhin Oberkante'() { const w = make([W(1, 500, 500, 800, 400)]); at(w, 900, 300); w.release(); run(w, 2); A.equal(w.on.e, 0); },
  'Unterkante verdeckt: kein Sitzplatz'() { const w = make([W(2, 600, 650, 700, 380), W(1, 500, 200, 800, 560)]); at(w, 900, 500); w.release(); run(w, 2); A.equal(w.on?.id, 2); },
  'maximiertes Fenster: ganz unten sitzt sie auf der Taskleiste, sonst steht sie'() { const w = make([W(1, 0, 0, 1920, 1040)]); at(w, 900, 1020); w.release(); A.deepEqual(run(w, 1), ['sit']); A.ok(w.on.floor); A.ok(Math.abs(w.y + w.seat - 1040) < 1); A.ok(w.hopOff()); run(w, 1); A.equal(w.mode, 'stand'); at(w, 900, 500); w.release(); run(w, 2); A.equal(w.mode, 'stand'); },
  'springt von der Oberkante herunter, nicht auf die eigene Unterkante'() { const w = make([W(1, 500, 400, 800, 300)]); at(w, 900, 300); w.release(); run(w, 2); A.equal(w.on.e, 0); w.hopOff(); run(w, 2); A.equal(w.mode, 'stand'); },
  'springt von selbst lieber auf Oberkanten'() { for (let i = 0; i < 20; i++) { const w = make([W(1, 200, 500, 600, 300)]); at(w, 1300, 990 - 200); w.release(); run(w, 2); A.ok(w.jump()); run(w, 3); A.equal(w.on?.e, 0); } },
  'alle Größen'() { for (const s of [560, 740, 920]) { const w = make([W(1, 500, 700, 800, 300)]); at(w, 900, 500); w.release(); w.resize(s / 1640); run(w, 2); A.equal(w.mode, 'sit'); } },
};
let bad = 0; for (const [n, f] of Object.entries(T)) try { f(); console.log('ok  ', n); } catch (e) { bad++; console.log('FEHLER', n, '|', e.message.split('\n')[0], e.stack.split('\n').find(l => l.includes('test-world'))?.trim()); } process.exit(bad ? 1 : 0);
