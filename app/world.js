// Where she is on the desktop: gravity, sitting on windows, standing on the taskbar, walking, jumping, peeking around the edge.
// Pure geometry in screen pixels, no Electron and no DOM, so the app, the browser preview and the tests share it.
(root => {
const VIEW = { w: 1104, h: 1760, cx: 555, seat: 898, feet: 1728, top: 78 }, HEAD = 124, G = 2700, MIN = .42, STRIDE = 548; // STRIDE: two steps, in figure units
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** how many double steps she has made after t seconds: starts and stops softly */
function strides({ n, v, soft }, t) { const T = n / v + soft, ramp = t => v * (t / 2 - soft / (2 * Math.PI) * Math.sin(Math.PI * t / soft)); return t <= 0 ? 0 : t >= T ? n : t < soft ? ramp(t) : t > T - soft ? n - ramp(T - t) : v * (t - soft / 2); }
class World {
  constructor(k, areas) { this.areas = areas; this.wins = []; this.x = 0; this.y = 0; this.vx = this.vy = 0; this.mode = 'fall'; this.s = 1; this.gravity = true; this.events = []; this.resize(k); }
  resize(k) { const c = this.x + (this.cx || 0), f = this.y + (this.feet || 0); this.k = k; this.w = Math.round(VIEW.w * k); this.h = Math.round(VIEW.h * k) + HEAD; this.cx = VIEW.cx * k; this.seat = HEAD + VIEW.seat * k; this.feet = HEAD + VIEW.feet * k; if (c || f) { this.x = c - this.cx; this.y = f - this.feet; } }
  get c() { return this.x + this.cx; }
  /** the screen she is on: the one below her middle, else the nearest */
  area(c = this.c, y = this.y + this.seat) { let best = this.areas[0], bd = Infinity; for (const a of this.areas) { const d = Math.max(a.x - c, 0, c - a.x - a.width) + Math.max(a.y - y, 0, y - a.y - a.height); if (d < bd) { bd = d; best = a; } } return best; }
  floor(c) { const a = this.area(c); return a.y + a.height; }
  /** both edges she can sit on: 0 the top of a window, 1 its lower border */
  edges(w) { const e = [{ id: w.id, e: 0, key: w.id + '.0', x: w.x, y: w.y, width: w.width }]; if (w.height > 150) e.push({ id: w.id, e: 1, key: w.id + '.1', x: w.x, y: w.y + w.height, width: w.width }); return e; }
  /** how large she can be on top of this window (0: she can't sit there) */
  fit(w, c = this.c) { const a = this.area(c, w.y); if (w.width < 180 || w.y > a.y + a.height - (w.e ? 60 : 30)) return 0; const s = clamp((w.y - a.y - 4) / ((VIEW.seat - VIEW.top) * this.k), 0, 1); return s < MIN ? 0 : s; }
  /** is the top edge of the window visible here, or does another window cover it? */
  open(w, c) { for (const o of this.wins) { if (o.id === w.id) return true; if (c > o.x && c < o.x + o.width && w.y >= o.y - 1 && w.y < o.y + o.height) return false; } return false; }
  under(w, c) { const pad = Math.min(50, w.width / 4); return c > w.x + pad && c < w.x + w.width - pad; }
  seats(c) { return this.wins.flatMap(w => this.edges(w)).filter(w => this.under(w, c) && this.fit(w, c) && this.open(w, c)); }
  event(e) { this.events.push(e); }
  take() { const e = this.events; this.events = []; return e; }

  grab() { if (this.mode === 'peek') this.event('found'); this.mode = 'hold'; this.on = this.prep = null; this.vx = this.vy = 0; }
  carry(x, y) { this.x = x; this.y = y; }
  release(vx = 0, vy = 0) {
    const v = Math.hypot(vx, vy), q = v > 3200 ? 3200 / v : 1, a = this.area(), c = this.c, seat = this.y + this.seat; this.vx = v > 500 ? vx * q : 0; this.vy = v > 500 ? vy * q : 0; this.only = this.skip = null;
    for (const side of [-1, 1]) { const edge = side < 0 ? a.x : a.x + a.width, open = !this.areas.some(b => b !== a && edge + side * 20 > b.x && edge + side * 20 < b.x + b.width && seat > b.y && seat < b.y + b.height); if (open && (c - edge) * side > -this.w * .1 && Math.abs(this.vx) < 900) { this.mode = 'peek'; this.side = side; this.vx = this.vy = 0; this.y = clamp(this.y, a.y - HEAD * .5, a.y + a.height - this.feet); this.event('peek'); return; } }
    if (v < 900 && this.gravity && seat > a.y + a.height - 130 * this.k) { this.mode = 'sit'; this.on = { floor: true }; this.event('sit'); return; } // held down to the taskbar: she sits on it
    const near = this.seats(c).filter(w => seat > w.y && seat - w.y < (w.e ? 130 : 330) * this.k).sort((p, q) => q.y - p.y)[0]; // put down a little too low: she hops up onto the edge
    if (near && v < 900) { this.vy = -Math.sqrt(2 * G * (seat - near.y + 26)); this.vx = 0; this.mode = 'jump'; this.only = near.key; return; }
    this.mode = this.gravity ? 'fall' : v > 900 ? 'fall' : 'float';
  }
  sitOn(w, dx) { this.mode = 'sit'; this.on = { id: w.id, e: w.e, dx, lost: 0 }; this.vx = this.vy = 0; this.s = this.fit(w); this.x = w.x + dx - this.cx; this.y = w.y - this.seat; this.only = this.skip = null; }
  stand(e = 'stand') { this.mode = 'stand'; this.on = this.prep = null; this.vx = this.vy = 0; this.only = this.skip = null; if (e) this.event(e); }
  /** a nap on the edge of the taskbar */
  rest(on) { if (on && (this.mode === 'stand' || this.mode === 'walk')) { this.mode = 'sit'; this.on = { floor: true }; return true; } if (!on && this.on?.floor) { this.stand(null); return true; } return false; }
  /** she makes whole double steps, so she ends as she began: with both feet side by side */
  walk(dx, fast) {
    if (this.mode !== 'stand' || this.prep) return false; const a = this.area(), t = clamp(this.c + dx, a.x + this.w * .28, a.x + a.width - this.w * .28), d = t - this.c, all = Math.abs(d) / (STRIDE * this.k); if (Math.abs(d) < 40) return false;
    const n = Math.max(1, Math.ceil(all - .25)), v = (fast ? 1.55 : .95) * (1 + .3 * Math.max(0, 1 - all / n)); this.trip = { from: this.c, d, n, v, soft: fast ? .25 : .36, t: 0, fast: !!fast }; this.mode = 'walk'; return true;
  }
  /** jumps onto a window that is in sight: first she crouches for a moment */
  jump(rand = Math.random) {
    if (!['stand', 'walk', 'float', 'sit'].includes(this.mode) || this.on?.floor || this.prep) return false; const a = this.area(), all = [];
    for (const w of this.wins.flatMap(w => this.edges(w))) { if (w.id === this.on?.id) continue; for (let i = 0; i < 6; i++) { const c = w.x + w.width * (.15 + .7 * rand()); if (c > a.x + this.w * .25 && c < a.x + a.width - this.w * .25 && this.under(w, c) && this.fit(w, c) && this.open(w, c)) { all.push([w, c]); break; } } }
    if (!all.length) return false; const tops = all.filter(q => !q[0].e), pool = tops.length ? tops : all, [w, c] = pool[Math.floor(rand() * pool.length)]; if (this.mode === 'walk') this.stand(null); this.prep = { t: .2, key: w.key, at: c - w.x }; this.event('crouch'); return true;
  }
  leap() { // the window may have moved or gone in the meantime
    const { key, at } = this.prep, w = this.wins.flatMap(w => this.edges(w)).find(w => w.key === key), c = w && w.x + at; this.prep = null; if (!w || !this.fit(w, c)) return;
    const seat = this.y + this.seat, h = Math.max(seat - w.y, 0) + 70, down = w.y - (seat - h); this.vy = -Math.sqrt(2 * G * h); this.vx = (c - this.c) / (Math.sqrt(2 * h / G) + Math.sqrt(2 * down / G)); this.mode = 'jump'; this.only = w.key; this.on = null; this.event('hop');
  }
  hopOff() { if (this.mode !== 'sit' || this.prep) return false; if (this.on.floor) { this.stand(); return true; } this.skip = this.on.id; this.on = null; this.vy = -520; this.vx = 0; this.mode = 'fall'; this.event('hop'); return true; }

  /** she scoots inwards until this many pixels of her window are on the screen, so the menu fits */
  room(px) { const a = this.area(), l = a.x - this.x, r = this.x + this.w - a.x - a.width; this.scoot = 0; if (this.w - Math.max(0, l) - Math.max(0, r) >= px || !/stand|float|sit/.test(this.mode)) return; this.scoot = l > 0 ? Math.min(l, px - this.w + l) : -Math.min(r, px - this.w + r); }
  step(dt) {
    if (this.scoot) { const d = Math.sign(this.scoot) * Math.min(Math.abs(this.scoot), 700 * dt); if (!/stand|float|sit/.test(this.mode)) this.scoot = 0; else { this.scoot -= d; if (this.mode === 'sit' && this.on && !this.on.floor) this.on.dx += d; else this.x += d; } }
    if (this.prep && (this.prep.t -= dt) <= 0) this.leap();
    const m = this.mode, a = this.area(); if (m !== 'sit') this.s += (1 - this.s) * (1 - Math.exp(-10 * dt));
    if (m === 'sit') return this.seated(dt, a);
    if (m === 'stand' || m === 'walk') {
      const f = a.y + a.height - this.feet; this.y += (f - this.y) * (1 - Math.exp(-22 * dt)); if (Math.abs(f - this.y) < .6) this.y = f;
      if (m === 'walk') { const q = this.trip; q.t += dt; const s = strides(q, q.t), d = q.from + q.d * s / q.n - this.c; this.x += d; this.vx = d / Math.max(dt, .001); if (s >= q.n) this.stand('arrived'); }
      else this.x = clamp(this.x, a.x - this.w * .2, a.x + a.width - this.w * .8);
    }
    if (m === 'peek') { const t = (this.side < 0 ? a.x : a.x + a.width) - this.side * this.w * .02 - this.cx; this.x += (t - this.x) * (1 - Math.exp(-9 * dt)); }
    if (m === 'float') { const lo = a.y - HEAD * .7, hi = a.y + a.height - this.feet; this.y = clamp(this.y, lo, Math.max(lo, hi)); this.x = clamp(this.x, a.x - this.w * .2, a.x + a.width - this.w * .8); }
    if (m === 'fall' || m === 'jump') this.fly(dt);
  }
  seated(dt, a) {
    const o = this.on; if (o.floor) { const f = a.y + a.height - this.seat; this.y += (f - this.y) * (1 - Math.exp(-14 * dt)); return; }
    const win = this.wins.find(w => w.id === o.id), w = win && this.edges(win).find(q => q.e === o.e), pad = w && Math.min(50, w.width / 4); if (w) o.dx = clamp(o.dx, pad, w.width - pad);
    const ok = w && this.fit(w, w.x + o.dx) && this.open(w, w.x + o.dx); o.lost = ok ? 0 : o.lost + dt;
    if (w && (ok || o.lost < .3 && this.fit(w, w.x + o.dx))) { const x = w.x + o.dx - this.cx, y = w.y - this.seat, v = Math.hypot(x - this.x, y - this.y) / Math.max(dt, .001); this.vx = clamp((x - this.x) / Math.max(dt, .001), -4000, 4000); this.x = x; this.y = y; if (v > 350 && !o.ride) { o.ride = 1; this.event('ride'); } else if (v < 5) { o.still = (o.still || 0) + dt; if (o.still > 1.5) o.ride = o.still = 0; } else o.still = 0; const s = this.fit(w, w.x + o.dx); if (s) this.s += (s - this.s) * (1 - Math.exp(-14 * dt)); }
    if (!w || o.lost >= .3) { this.event('gone'); this.only = this.skip = null; this.on = null; this.vx = 0; this.vy = w ? 0 : -160; this.mode = 'fall'; }
  }
  fly(dt) {
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const jump = this.mode === 'jump', before = this.y + this.seat; if (!jump) this.vx *= Math.exp(-.9 * h); this.vy = Math.min(this.vy + G * h, 2600); this.x += this.vx * h; this.y += this.vy * h;
      const a = this.area(), c = this.c;
      if (!jump) for (const side of [-1, 1]) { const edge = side < 0 ? a.x + this.w * .3 : a.x + a.width - this.w * .3; if ((c - edge) * side > 0 && this.vx * side > 0 && !this.areas.some(b => b !== a && c + side * this.w * .35 > b.x && c + side * this.w * .35 < b.x + b.width)) { this.x += edge - c; if (Math.abs(this.vx) > 260) this.event('bump'); this.vx *= -.55; } }
      if (this.y < a.y - HEAD * 1.5 && this.vy < 0 && !jump) { this.vy *= -.3; this.event('bump'); }
      if (this.vy > 0) { const seat = this.y + this.seat, w = this.seats(this.c).filter(w => before <= w.y + 3 && seat >= w.y && w.id !== this.skip && (!jump || w.key === this.only || !this.only)).sort((p, q) => p.y - q.y)[0]; if (w) { this.impact = this.vy; const tight = this.fit(w) < .75; this.sitOn(w, this.c - w.x); this.event(tight ? 'tight' : 'sit'); return; } }
      const f = this.floor(), low = this.vy > 0 && this.y + this.feet >= f && (jump ? this.wins.flatMap(w => this.edges(w)).some(w => w.key === this.only && w.y > this.y + this.seat) : this.seats(this.c).some(w => w.y > this.y + this.seat && w.id !== this.skip)); // a low window: her legs may dangle past the taskbar
      if (this.y + this.feet >= f && this.vy > 0 && !low) { this.impact = this.vy; this.y = f - this.feet; this.stand(); return; }
    }
  }
  /** what the drawing side needs */
  place() {
    const a = this.area(), head = this.y + this.seat - (VIEW.seat - VIEW.top) * this.k * this.s, q = this.mode === 'walk' && this.trip;
    return { mode: this.mode, prep: !!this.prep, impact: Math.round(this.impact || 0), ...(q && { gait: strides(q, q.t), step: Math.abs(q.d) / (q.n * STRIDE * this.k), dir: Math.sign(q.d), run: q.fast }), s: this.s, low: head - a.y < 95, vx: this.vx, vy: this.vy, side: this.side || 0, floor: !!this.on?.floor, left: Math.round(a.x - this.x), right: Math.round(a.x + a.width - this.x), top: Math.round(a.y - this.y), bottom: Math.round(a.y + a.height - this.y) };
  }
}
World.HEAD = HEAD; World.VIEW = VIEW; World.STRIDE = STRIDE;
if (typeof module !== 'undefined') module.exports = World; else root.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
