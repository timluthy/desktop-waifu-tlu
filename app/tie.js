// The pink handcuffs and your mouse pointer: how they fly there, hang on it, are shaken off and come back to her. Only numbers, in pixels of the desktop; mouse.js paints them.
// Shared by the Windows app (main.js), the browser preview and the tests.
(root => {
const TAIL = [6, 11], G = 2600, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; // TAIL: they hang at the lower end of the arrow
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), curve = (P, u) => { const v = 1 - u; return [0, 1].map(j => v * v * v * P[0][j] + 3 * v * v * u * P[1][j] + 3 * v * u * u * P[2][j] + u * u * u * P[3][j]); };
class Tie {
  /** tell: hears what happens: on, miss, back, shake, broken, gone */
  constructor(tell) { this.tell = tell; this.mode = 'off'; this.at = [0, 0]; this.hand = [0, 0]; this.mouse = null; this.time = 0; this.reset(); }
  reset() { this.u = 0; this.turns = 0; this.a = 1; this.gap = [0, 0]; this.since = 9; this.seg = [0, 0]; this.back = []; this.way = []; this.warned = this.time - 3; }
  get spot() { const m = this.mouse || this.at; return [m[0] + TAIL[0], m[1] + TAIL[1]]; }
  /** throw: from her hand to the pointer. at, time, turns: somersaults, reach: how far the pointer may get away in the last moment
      toss: she throws them up, high: how far, and they come down where she wants them. hang: right away. home: back to her hand. drop: they fall off. off: they are gone */
  do(what, o = {}) {
    if (what === 'off') { this.mode = 'off'; return; } if (what === 'hand') { this.hand = o.at; return; }
    if (what === 'throw') { this.reset(); this.mode = 'fly'; this.from = this.at = o.at; this.hand = o.at; this.aim = [...this.spot]; const d = far(this.from, this.aim); this.T = o.time || clamp(d / 1500, .38, .75); this.turns = o.turns ?? 2; this.reach = o.reach ?? 70; this.high = Math.min(130, d * .2); }
    if (what === 'toss') { this.reset(); this.mode = 'toss'; this.from = this.at = o.at; this.hand = o.at; this.T = o.time; this.high = o.high; this.turns = o.turns; }
    if (what === 'hang') { const at = o.at || this.spot; this.reset(); this.mode = 'on'; this.at = at; this.gap = [at[0] - this.spot[0], at[1] - this.spot[1]]; }
    if (what === 'home' && this.mode !== 'off') this.fly([0, -90], .7, 1);
    if (what === 'drop' && this.mode !== 'off') { this.mode = 'drop'; this.u = 0; this.turns = 1.4; this.v = [clamp((this.v?.[0] || 0) * .4, -500, 500), -330]; }
  }
  /** back to her in a curve. ahead: where they still drift at first */
  fly(ahead, T, turns) { this.mode = 'back'; this.u = 0; this.a = 1; this.T = T; this.turns = turns; const p = [...this.at]; this.bend = [p, [p[0] + ahead[0], p[1] + ahead[1]]]; }
  step(dt, mouse) {
    const old = this.mouse; this.mouse = mouse; this.time += dt; this.since += dt; if (this.mode === 'off') return; const last = this.at;
    if (this.mode === 'fly') {
      if (this.u < .6) { const s = this.spot, k = 1 - Math.exp(-16 * dt); this.aim = this.aim.map((v, j) => v + (s[j] - v) * k); } this.u = Math.min(1, this.u + dt / this.T); const u = this.u;
      this.at = [0, 1].map(j => this.from[j] + (this.aim[j] - this.from[j]) * u - (j ? 4 * this.high * u * (1 - u) : 0));
      if (u >= 1) { if (far(this.aim, this.spot) <= this.reach) { this.mode = 'on'; this.since = 0; this.gap = [this.at[0] - this.spot[0], this.at[1] - this.spot[1]]; this.seg = [0, 0]; this.tell('on'); } else { const d = far(this.from, this.aim) || 1, k = clamp(d * .4, 110, 320) / d; this.fly([(this.aim[0] - this.from[0]) * k, (this.aim[1] - this.from[1]) * k - 70], 1, 3); this.tell('miss'); } }
    } else if (this.mode === 'toss') {
      this.u = Math.min(1, this.u + dt / this.T); const u = this.u; this.at = [this.from[0] + (this.hand[0] - this.from[0]) * u, this.from[1] + (this.hand[1] - this.from[1]) * u - 4 * this.high * u * (1 - u)]; if (u >= 1) { this.mode = 'off'; this.tell('back'); }
    } else if (this.mode === 'on') { const e = Math.exp(-26 * dt); this.gap = this.gap.map(v => v * e); this.at = [this.spot[0] + this.gap[0], this.spot[1] + this.gap[1]]; if (old) this.shaken([mouse[0] - old[0], mouse[1] - old[1]]); }
    else if (this.mode === 'back') {
      this.u = Math.min(1, this.u + dt / this.T); const h = this.hand, side = Math.sign(this.bend[0][0] - h[0]) || 1; this.at = curve([...this.bend, [h[0] + side * 70, h[1] - 150], h], ss(0, 1, this.u) * .5 + this.u * .5); if (this.u >= 1) { this.mode = 'off'; this.tell('back'); }
    } else if (this.mode === 'drop') { this.u += dt / .85; this.v[1] += G * dt; this.at = [this.at[0] + this.v[0] * dt, this.at[1] + this.v[1] * dt]; this.a = 1 - ss(.5, 1, this.u); if (this.u >= 1) { this.mode = 'off'; this.tell('gone'); } }
    if (this.mode !== 'drop' && dt > 0) this.v = [(this.at[0] - last[0]) / dt, (this.at[1] - last[1]) / dt];
  }
  /** back and forth, back and forth: a little is no use, a lot of it gets them off */
  shaken(d) {
    const l = Math.hypot(...d), s = this.seg, t = this.time, keep = q => t - q[0] < 2.2; if (l) { if (d[0] * s[0] + d[1] * s[1] < 0 && Math.hypot(...s) > 45) { this.back.push([t]); this.seg = d; } else this.seg = [s[0] + d[0], s[1] + d[1]]; this.way.push([t, l]); }
    this.back = this.back.filter(keep); this.way = this.way.filter(keep); const n = this.back.length, way = this.way.reduce((a, q) => a + q[1], 0);
    if (n >= 10 && way > 1700) { this.do('drop'); this.tell('broken'); } else if (n >= 4 && way > 500 && t - this.warned > 7) { this.warned = t; this.tell('shake'); }
  }
  /** what the painter needs */
  get look() { return { mode: this.mode, at: this.at, u: this.u, turns: this.turns, a: this.a, since: this.since }; }
}
if (typeof module !== 'undefined') module.exports = Tie; else root.Tie = Tie;
})(typeof window !== 'undefined' ? window : globalThis);
