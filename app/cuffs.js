// Pink plush handcuffs for the Mommy mode. They hang on her finger, swing and fly in space: x right, y down, z towards the viewer, seen a little from above. Units are those of the figure.
// Every cuff is a stack of flat slices, so the plush has its thickness from every side.
(() => {
const TAU = Math.PI * 2, BIG = 1.15, R = 25.5, T = 12.5, S = 56, EYE = 53, HOLE = 8, LINK = 41, L1 = HOLE + EYE * BIG, L2 = EYE * BIG, RISE = .42, FLAT = Math.sqrt(1 - RISE * RISE), GAP = .84, WEIGHT = 5200;
const LEVELS = [-.92, -.66, -.34, 0, .34, .66, .92], PLUSH = ['#b93a6c', '#cc4a7c', '#dd5c8c', '#ea6f9d', '#f583ae', '#fb98be', '#ffb0cf'], DARK = '#6d2342', STEEL = '#33293a';
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const size = v => Math.hypot(v[0], v[1], v[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = size(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, normal = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const flat = v => [v[0], v[1] * FLAT + v[2] * RISE], near = v => v[2] * FLAT - v[1] * RISE; // direction on the screen; how much it points at the viewer

/** a flat thing is never seen quite from its edge, that would be a mere line: the narrow side of its picture keeps a least width */
function widen([a, c], [b, d], least = .3) { const E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2, q = Math.hypot(E, H), r = Math.hypot(F, G), x = q + r, y = (q < r ? -1 : 1) * Math.max(least, Math.abs(q - r)), g = Math.atan2(G, F), h = Math.atan2(H, E), p = (h + g) / 2, t = (h - g) / 2, cp = Math.cos(p), sp = Math.sin(p), ct = Math.cos(t), st = Math.sin(t); return [[cp * x * ct - sp * y * st, sp * x * ct + cp * y * st], [-cp * x * st - sp * y * ct, -sp * x * st + cp * y * ct]]; }

// ---- the pictures of the slices: u points to the chain, v across
function sheet(z, paint) { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(2 * S * z); const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(z, 0, 0, z, S * z, S * z); x.lineCap = x.lineJoin = 'round'; paint(x); return c; }
function plush(x, half, color, light, line) {
  const r = dice(11), at = (a, k) => [Math.cos(a) * (R * .97 + k), Math.sin(a) * (R * 1.05 + k)], tuft = (p, dir) => { const l = 3 + r() ** 2 * 6.5, d = dir + (r() - .5) * 1.3, w = 1.5 + r() * 1.3; x.moveTo(p[0] - Math.sin(d) * w, p[1] + Math.cos(d) * w); x.lineTo(p[0] + Math.cos(d) * l, p[1] + Math.sin(d) * l); x.lineTo(p[0] + Math.sin(d) * w, p[1] - Math.cos(d) * w); };
  x.strokeStyle = x.fillStyle = color; x.lineWidth = half * 2 + (line ? 3.4 : 0); x.beginPath(); x.ellipse(0, 0, R * .97, R * 1.05, 0, GAP, TAU - GAP); x.stroke();
  x.beginPath(); for (let i = 0; i < 118; i++) { const a = GAP + (TAU - 2 * GAP) * r(); tuft(at(a, half - 1), a); if (i % 2) tuft(at(a, 1 - half), a + Math.PI); } for (const m of [-1, 1]) for (let i = 0; i < 11; i++) { const b = m * (GAP - Math.PI / 2) + (r() - .5) * 2.8, p = at(m * GAP, 0); tuft([p[0] + Math.cos(b) * (half - 1), p[1] + Math.sin(b) * (half - 1)], b); }
  if (line) { x.lineWidth = 3; x.stroke(); } x.fill(); if (line) return;
  x.lineWidth = 1.3; x.globalAlpha = .5; for (let i = 0; i < 80; i++) { const a = GAP + (TAU - 2 * GAP) * r(), k = (r() - .5) * 1.7 * half, p = at(a, k), q = at(a + (r() - .3) * .2, k + (r() - .3) * 7); x.strokeStyle = r() < .55 ? light : '#c9477c'; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); }
}
const outline = x => { x.beginPath(); x.moveTo(19, -8); x.quadraticCurveTo(28, -9, 31, -16.5); x.lineTo(45, -15.5); x.quadraticCurveTo(48, -15.5, 48, -12.5); x.lineTo(48, 12.5); x.quadraticCurveTo(48, 15.5, 45, 15.5); x.lineTo(31, 16.5); x.quadraticCurveTo(28, 9, 19, 8); x.closePath(); };
function lock(x, kind) { // the silver plate: 0 its outline, 1 its side, 2 its face
  if (!kind) { x.strokeStyle = x.fillStyle = STEEL; x.lineWidth = 3.2; outline(x); x.stroke(); x.fill(); x.lineWidth = 6.4; x.beginPath(); x.moveTo(47, 0); x.lineTo(EYE, 0); x.stroke(); return; }
  x.lineWidth = 3.4; x.strokeStyle = '#d3d9e6'; x.beginPath(); x.moveTo(47, 0); x.lineTo(EYE, 0); x.stroke(); if (kind === 1) { x.fillStyle = '#7f8799'; outline(x); x.fill(); return; }
  const g = x.createLinearGradient(20, -17, 48, 17); for (const [k, c] of [[0, '#98a0b2'], [.28, '#f7f9fd'], [.5, '#b7bfce'], [.72, '#eef1f7'], [1, '#8b93a6']]) g.addColorStop(k, c); x.fillStyle = g; outline(x); x.fill();
  x.strokeStyle = '#ffffffb0'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(45.8, -12); x.lineTo(45.8, 12); x.stroke(); x.fillStyle = x.strokeStyle = STEEL; x.beginPath(); x.arc(33.5, 5.5, 2.7, 0, 7); x.fill(); x.lineWidth = 2.1; x.beginPath(); x.moveTo(33.5, 5.5); x.lineTo(38.6, 5.5); x.stroke(); // keyhole
  x.lineWidth = 1.2; x.beginPath(); x.arc(39.5, 5.5, 4, -.9, .9); x.stroke(); x.beginPath(); x.moveTo(40.2, 9.6); x.lineTo(42.4, 8.2); x.lineTo(43, 10.8); x.stroke(); x.globalAlpha = .6; x.lineWidth = .9; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(35, -11 + i * 2.1); x.lineTo(38.4, -11 + i * 2.1); x.stroke(); }
  x.globalAlpha = 1; for (const [a, b] of [[43, -11.5], [43, 12], [25.5, 0]]) { x.fillStyle = '#6f778a'; x.beginPath(); x.arc(a, b, 1.7, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(a - .4, b - .5, .8, 0, 7); x.fill(); }
}

class Cuffs {
  constructor() { this.q = null; this.angle = 0; this.speed = 0; this.path = []; this.time = 0; this.grip = 0; }
  /** hanging still at this place */
  rest(at) { this.q = [[at[0] + 6, at[1] + L1 * .93, 22], [at[0] + 8, at[1] + L1 * .93 + LINK, 24], [at[0] + 6, at[1] + L1 * .93 + LINK + L2, 24]]; this.v = this.q.map(() => [0, 0, 0]); this.at = at; this.t = [[1, 0, 0], [1, 0, 0]]; this.dir = [[0, 1, 0], [0, 1, 0]]; this.path = []; this.lie = null; }
  /** at: where they hang (finger, belt, mouse pointer). elbow: where the forearm comes from. turn: whirling, radians per second. swing: like a pendulum, radians to each side. hold: direction of the first cuff while it is held tight. walls: left and right edge */
  step(dt, at, { elbow, turn = 0, swing = 0, hold, walls } = {}) {
    if (!this.q || dt > .5 || Math.hypot(at[0] - this.at[0], at[1] - this.at[1]) > 1500) this.rest(at); if (!(dt > 0)) return; // two pictures at the same time
    const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, q = this.q, from = this.at; this.at = at; this.lie = null; this.time += dt; this.grip = hold ? Math.min(1, this.grip + dt / .14) : 0;
    for (let k = 1; k <= n; k++) {
      const F = [from[0] + (at[0] - from[0]) * k / n, from[1] + (at[1] - from[1]) * k / n, 0], old = q.map(p => [...p]), lean = elbow ? clamp((elbow[0] - at[0]) / Math.max(40, elbow[1] - at[1]), -.6, .6) : 0;
      q.forEach((p, i) => {
        const v = this.v[i], x = p[0] - F[0], z = p[2], r = Math.hypot(x, z) || 1; v[1] += WEIGHT * h; const drag = Math.exp(-(turn || swing ? .5 : 1.9) * h); for (const j of [0, 1, 2]) v[j] *= drag;
        if (turn) { const along = [-z / r, x / r], now = v[0] * along[0] + v[2] * along[1], more = (turn * r - now) * (1 - Math.exp(-(i ? 5 : 13) * h)); v[0] += along[0] * more + x / r * 420 * h; v[2] += along[1] * more + z / r * 420 * h; } else v[2] += (z < 26 ? 1500 : -300) * h; // left alone they come to rest in front of her hand
        if (swing) v[0] += ((Math.sin(swing * Math.sin(this.time * 5.2)) * Math.hypot(x, p[1] - F[1]) - x) * 75 - v[0] * 1.5) * h;
        for (const j of [0, 1, 2]) p[j] += v[j] * h;
      });
      for (let m = 0; m < 7; m++) {
        let d = unit(add(q[0], F, -1)); if (hold) d = unit(add(add([0, 0, 0], d, 1 - this.grip), hold, this.grip)); q[0] = add(F, d, L1); const pull = (a, b, want, slack) => { const e = add(q[b], q[a], -1), s = size(e) || 1; if (slack && s < want && s > want * slack) return; const g = (s - (slack && s < want ? want * slack : want)) / s; q[a] = add(q[a], e, g * .42); q[b] = add(q[b], e, -g * .58); }; pull(1, 2, L2); pull(0, 1, LINK, .8);
        if (walls) q.forEach((p, i) => { const e = i > 1 ? 50 : 16; p[0] = clamp(p[0], walls[0] + e, walls[1] - e); }); for (const p of q) if (p[1] > F[1] + 14) { const ax = F[0] + (p[1] - F[1]) * lean, x = p[0] - ax, r = Math.hypot(x, p[2]), least = 21; if (r < least) { const g = r > 1 ? least / r : 0; if (g) { p[0] = ax + x * g; p[2] *= g; } else p[2] = least; } } // around her hand and forearm, not through them
      }
      q.forEach((p, i) => { for (const j of [0, 1, 2]) this.v[i][j] = clamp((p[j] - old[i][j]) / h, -5200, 5200); });
      const D = [unit(add(q[0], F, -1)), unit(add(q[2], q[1], -1))], P = [[(q[0][0] - F[0]), q[0][2]], [(q[2][0] - F[0]), q[2][2]]]; this.dir = D;
      this.t = this.t.map((t, i) => { const r = Math.hypot(...P[i]) || 1; let want = [-P[i][1] / r, 0, P[i][0] / r]; if (dot(want, t) < 0) want = add([0, 0, 0], want, -1); t = add(t, add(want, t, -1), 1 - Math.exp(-(i ? 9 : 16) * h)); return unit(add(t, D[i], -dot(t, D[i]))); });
      const a = Math.atan2(q[0][2], q[0][0] - F[0]), da = Math.atan2(Math.sin(a - this.angle), Math.cos(a - this.angle)); this.angle = a; this.speed += (da / h - this.speed) * (1 - Math.exp(-10 * h)); this.path.unshift([q[2][0] - F[0], q[2][1] - F[1], q[2][2]]); if (this.path.length > 34) this.path.pop();
    }
  }
  /** tossed up: x 0 to 1 is the way from a to b, high how far up, n how many somersaults. They turn around their middle, as thrown things do */
  fly(dt, x, a, b, high, n) {
    const old = this.q.map(p => [...p]), g = x * TAU * n, g2 = g - .5 * Math.sin(Math.PI * x), u = [Math.sin(g), Math.cos(g), 0], w = [Math.sin(g2), Math.cos(g2), 0], e = x * TAU, half = L1 + LINK / 2, c = [a[0] + (b[0] - a[0]) * x - u[0] * half, a[1] + (b[1] - a[1]) * x - 4 * high * x * (1 - x) + half - u[1] * half, 0], k = Math.min(1, x * 9), z = 24;
    this.time += dt; this.lie = null; this.path = []; this.speed = 0; this.at = [this.at[0] + (c[0] - this.at[0]) * k, this.at[1] + (c[1] - this.at[1]) * k]; const q0 = add(c, u, L1), q1 = add(q0, unit(add(u, w)), LINK), Q = [q0, q1, add(q1, w, L2)]; for (const p of Q) p[2] = z;
    this.q = old.map((p, i) => add(p, add(Q[i], p, -1), k)); this.v = this.q.map((p, i) => p.map((v, j) => clamp((v - old[i][j]) / Math.max(dt, .004), -2600, 2600))); this.dir = [unit(add(this.q[0], [...this.at, z], -1)), unit(add(this.q[2], this.q[1], -1))];
    this.t = this.dir.map((d, i) => { const f = e + i * .7 * Math.sin(Math.PI * x), side = [d[1], -d[0], 0]; return unit(add(add([0, 0, 0], side, Math.cos(f)), [0, 0, 1], Math.sin(f))); });
  }
  /** they fall onto her cap */
  plop(at) { this.rest(at); this.lie = { a: [1.5, 1.5], v: [-3, -3], k: 1, from: this.q.map(() => [0, 0, 0]), lean: 0 }; }
  /** lying over her cap like a garland, one cuff on each side. at: top of the cap, lean: how much the head is tilted */
  drape(dt, at, lean) {
    const L = this.lie ??= { a: [1.9, 1.9], v: [0, 0], k: 0, from: this.q.map(p => add(p, [...this.at, 0], -1)), lean }, push = (lean - L.lean) / Math.max(dt, .004); L.lean = lean; L.k = Math.min(1, L.k + dt / .12); this.time += dt; this.at0 = at;
    for (let i = 0, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; i < n; i++) for (const s of [0, 1]) { L.v[s] += ((.93 - L.a[s]) * 130 - L.v[s] * 7 + (s ? -1 : 1) * push * 60) * h; L.a[s] += L.v[s] * h; }
    const c = Math.cos(lean), s = Math.sin(lean), put = (x, y) => [at[0] + x * c - y * s, at[1] + x * s + y * c, 0], A = put(-LINK * .45, 2), B = put(LINK * .45, 2), one = [Math.sin(L.a[0] - lean), -Math.cos(L.a[0] - lean), 0], two = [Math.sin(L.a[1] + lean), Math.cos(L.a[1] + lean), 0], C1 = add(A, one, -L2), F = add(C1, one, -HOLE), Q = [A, B, add(B, two, L2)]; for (const p of Q) p[2] = 8;
    this.at = [F[0], F[1]]; this.q = Q.map((p, i) => add(add(L.from[i], [at[0], at[1], 0]), add(p, add(L.from[i], [at[0], at[1], 0]), -1), L.k)); this.v = this.q.map(() => [0, 0, 0]); this.dir = [one, two]; this.t = this.dir.map(d => [d[1], -d[0], .12]).map(unit); this.path = []; this.speed = 0;
  }
  /** closed around her own wrists. a, b: { at: middle of the wrist, n: direction of the forearm }, k: how far the second one is shut (0 it dangles from the first) */
  wear(dt, a, b, k) {
    const face = (me, you) => { const to = unit([you.at[0] - me.at[0], you.at[1] - me.at[1], 34]), d = unit(add(to, me.n, -dot(to, me.n))); return [d, normal(me.n, d)]; }, near = (x, y, k) => unit(add(add([0, 0, 0], dot(x, y) < 0 ? add([0, 0, 0], x, -1) : x, 1 - k), y, k)), [d, t] = face(a, b), [e, u] = face(b, a);
    this.step(dt, [a.at[0] - d[0] * HOLE, a.at[1] - d[1] * HOLE], { hold: d }); this.t[0] = near(this.t[0], t, this.grip); if (!k) return; const C = [...b.at, 0], Q = [null, add(C, e, L2), C];
    for (const i of [1, 2]) { this.q[i] = add(add([0, 0, 0], this.q[i], 1 - k), Q[i], k); this.v[i] = add([0, 0, 0], this.v[i], 1 - k); } this.dir[1] = unit(add(this.q[2], this.q[1], -1)); this.t[1] = near(this.t[1], u, k); this.path = [];
  }
  /** all of it, to go on somewhere else */
  get state() { return { q: this.q.map(p => [p[0] - this.at[0], p[1] - this.at[1], p[2]]), v: this.v, t: this.t, dir: this.dir, angle: this.angle, speed: this.speed, time: this.time }; }
  go(s, at) { this.at = at; Object.assign(this, { ...s, q: s.q.map(p => [p[0] + at[0], p[1] + at[1], p[2]]), path: [], lie: null, grip: 0 }); }
  /** the middle of both cuffs on the picture. O: where the place they hang on is painted */
  spots(O = this.at) { const to = p => { const s = 1 + p[2] / 1200, v = flat([p[0] - this.at[0], p[1] - this.at[1], p[2]]); return [O[0] + v[0] * s, O[1] + v[1] * s]; }; return [to(add([...this.at, 0], this.dir[0], HOLE)), to(this.q[2])]; }
  /** something brushes past at x, y on the picture with this speed (units per second); returns whether it touched them */
  push(x, y, vx, vy, O) { let hit = false; this.spots(O).forEach(([X, Y], i) => { const d = Math.hypot(X - x, Y - y); if (d > 52) return; hit = true; const k = .34 * (1 - d / 90), v = this.v[i ? 2 : 0]; v[0] += clamp(vx * k, -1500, 1500); v[1] += clamp(vy * k, -700, 700); }); return hit; }
  pictures(k) { // painted once for the size on the screen
    if (this.z === k) return; this.z = k; const z = Math.min(4, k * 1.6); this.s = LEVELS.map((l, i) => { const half = T * Math.sqrt(1 - l * l); return { l: l * T, edge: i === 2 || i === 4 ? null : sheet(z, x => plush(x, half, DARK, DARK, true)), fill: sheet(z, x => plush(x, half, PLUSH[i], PLUSH[Math.min(6, i + 2)])) }; }); this.p = [0, 1, 2].map(i => sheet(z, x => lock(x, i)));
  }
  /** paints what is behind her finger (front false) or in front of it (front true); k: size on the screen, a: how visible, O: where the place they hang on is painted */
  draw(c, k, a, front, O = this.at, only = '') {
    if (!this.q) return; this.pictures(k); const F = [this.at[0], this.at[1], 0], q = this.q, spot = p => { const s = 1 + p[2] / 1200, v = flat([p[0] - F[0], p[1] - F[1], p[2]]); return [O[0] + v[0] * s, O[1] + v[1] * s, s]; };
    c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; c.imageSmoothingQuality = 'medium'; this.trail(c, F, a, front, spot);
    const wob = this.lie || only === 'two' ? 0 : Math.sin(this.time * 3.4) * .3 * clamp(1 - Math.abs(this.speed) / 6, 0, 1), one = { m: add(F, this.dir[0], HOLE), d: this.dir[0], t: this.t[0] }, far = add([0, 0, 0], this.dir[1], -1), t2 = this.t[1], n2 = normal(far, t2), two = { m: q[2], d: far, t: add(add([0, 0, 0], t2, Math.cos(wob)), n2, Math.sin(wob)) };
    if (only === 'one') { this.ring(c, k, a, one, spot, front); return c.restore(); }
    const chain = () => { if ((q[0][2] + q[1][2] > 0) !== front && only !== 'two') return; const A = spot(q[0]), B = spot(q[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]), l = Math.hypot(B[0] - A[0], B[1] - A[1]), s = (A[2] + B[2]) / 2; c.save(); c.translate(A[0], A[1]); c.rotate(an); for (const [w, color] of [[5, STEEL], [2.3, '#e3e8f2']]) for (const i of [0, 1, 2]) { c.lineWidth = w * s; c.strokeStyle = color; const half = Math.max(6, l / 6 + 3.4) * s, b = 6 * s; c.beginPath(); c.roundRect(l * (i + .5) / 3 - half, -b, half * 2, b * 2, b); c.stroke(); } c.restore(); };
    if (only === 'two') { this.ring(c, k, a, two, spot, front); if (front) chain(); return c.restore(); }
    const parts = [[near(add(one.m, F, -1)), () => { if (only !== 'rest') this.ring(c, k, a, one, spot, front); }], [near(add(two.m, F, -1)), () => { if (only !== 'ring' && two.m[2] > 0 === front) this.cuff(c, two, spot); }], [near(add(add(q[0], q[1]), F, -2)) / 2 - 8, () => { if (only !== 'ring') chain(); }]]; parts.sort((x, y) => x[0] - y[0]).forEach(p => p[1]()); c.restore();
  }
  cuff(c, { m, d, t }, spot) {
    const [x, y, z] = spot(m), s = z * BIG, n = normal(d, t), up = near(n) < 0 ? -1 : 1, [D, V] = widen(flat(d), flat(t)), N = flat(n), B = c.getTransform(), P = this.p, put = (pic, h) => { c.setTransform(B); c.transform(D[0] * s, D[1] * s, V[0] * s, V[1] * s, x + N[0] * h * up * s, y + N[1] * h * up * s); c.drawImage(pic, -S, -S, 2 * S, 2 * S); };
    for (const h of [-5, 4]) put(P[0], h); for (const l of this.s) if (l.edge) put(l.edge, l.l); for (const h of [-5, -1, 3]) put(P[1], h); put(P[2], 5); for (const l of this.s) put(l.fill, l.l); c.setTransform(B); return { x, y, s, D, V };
  }
  /** the ring on her finger: one half of it lies behind the finger, the other half in front */
  ring(c, k, a, one, spot, front) {
    const B = c.getTransform(), pad = this.pad ??= document.createElement('canvas'), w = Math.ceil(S * 3.1 * k), p = pad.getContext('2d', { willReadFrequently: true }); let o = this.half;
    if (!front || !o) { pad.width = pad.height = w; const [x, y] = spot(one.m), X = Math.floor(B.a * x + B.c * y + B.e - w / 2), Y = Math.floor(B.b * x + B.d * y + B.f - w / 2); p.setTransform(B.a, B.b, B.c, B.d, B.e - X, B.f - Y); p.imageSmoothingQuality = 'medium'; o = this.half = { X, Y, ...this.cuff(p, one, spot) }; }
    const l = Math.hypot(one.d[2], one.t[2]) * (front ? 1 : -1); c.save();
    if (Math.abs(l) > .03) { const u = one.d[2] / l, v = one.t[2] / l, q = -one.m[2] / l - 1.3 / k, e = 300; c.transform(o.D[0] * o.s, o.D[1] * o.s, o.V[0] * o.s, o.V[1] * o.s, o.x, o.y); c.beginPath(); c.moveTo(u * q - v * e, v * q + u * e); c.lineTo(u * q + v * e, v * q - u * e); c.lineTo(u * (q + e) + v * e, v * (q + e) - u * e); c.lineTo(u * (q + e) - v * e, v * (q + e) + u * e); c.clip(); }
    if (Math.abs(l) > .03 || one.m[2] >= 0 === front) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(pad, o.X, o.Y); } c.restore(); if (front) this.half = null;
  }
  trail(c, F, a, front, spot) { // a soft sweep behind the cuff that flies
    const v = clamp((Math.abs(this.speed) - 7) / 6, 0, 1), P = this.path; if (!v || P.length < 8) return;
    for (let i = 2; i < P.length - 2; i += 2) { if ((P[i][2] > 0) !== front) continue; const A = spot(add(F, P[i])), B = spot(add(F, P[i + 2] || P[i + 1])), f = 1 - i / P.length; c.globalAlpha = a * v * .38 * f; c.strokeStyle = '#ffb3d1'; c.lineCap = 'butt'; c.lineWidth = 46 * f * A[2] * (.35 + .65 * Math.abs(RISE)); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); } c.globalAlpha = a; c.lineCap = 'round';
  }
}
/** the little silver hook on her belt */
Cuffs.hook = c => { c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, color] of [[7.6, STEEL], [4, '#dfe4ee']]) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(-1, -13); c.lineTo(-1, -5); c.bezierCurveTo(-9, 3, -5, 11, 1, 10); c.bezierCurveTo(7, 9, 8, 2, 4, -2); c.stroke(); } c.restore(); };
window.Cuffs = Cuffs;
})();
