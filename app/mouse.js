// Paints the pink handcuffs that hang on the mouse pointer or fly through the air. In the app they have a small window of their own that lets every click through, in the preview a canvas on the page.
(() => {
const ROOM = 245; // free space around the place they hang on, in units of the figure
class Dangle {
  constructor(canvas) { this.canvas = canvas; this.H = new Cuffs(); }
  /** width and height in pixels of the desktop; k: pixels per unit */
  static size(k) { return Math.ceil(ROOM * k) * 2; }
  /** s: what Tie.look says, plus k, dpr (pixels of the screen) and once the state they had in her hand */
  frame(dt, s) {
    const H = this.H, c = this.canvas, w = Math.round(Dangle.size(s.k) * s.dpr), at = s.at.map(v => v / s.k), x = c.getContext('2d'), clear = () => { if (c.width !== w) c.width = c.height = w; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, w); }; if (s.mode === 'off') { H.q = null; if (this.seen) clear(); this.seen = null; return; }
    if (s.state) H.go(s.state, at); else if (!H.q) H.rest(at); if (s.mode === 'on') H.step(dt, at); else H.fly(dt, s.u, at, at, 0, s.turns);
    const z = s.k * s.dpr, O = [H.at[0] - at[0], H.at[1] - at[1]], lit = s.mode === 'on' && s.since < .34, now = [z, s.a * 99, ...O, ...H.q.flatMap(q => [q[0] - H.at[0], q[1] - H.at[1], q[2]]), ...H.t.flat().map(v => v * 30)];
    if (!lit && !this.lit && this.seen && now.every((v, i) => Math.abs(v - this.seen[i]) < .25)) return; this.seen = now; this.lit = lit; clear(); // painted again only when they have moved
    x.setTransform(z, 0, 0, z, w / 2, w / 2); for (const front of [false, true]) H.draw(x, z, s.a, front, O); if (lit) this.flash(x, s.since / .34);
  }
  flash(x, t) { // the moment they snap shut
    x.save(); x.lineCap = 'round'; x.globalAlpha = 1 - t * t; for (const [w, color] of [[12, '#ffffff'], [6, '#f0a020']]) { x.strokeStyle = color; x.lineWidth = w * (1 - t * .5); x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, r = 62 + 70 * (1 - (1 - t) ** 3), l = 26 * (1 - t); x.moveTo(Math.cos(a) * r, 20 + Math.sin(a) * r); x.lineTo(Math.cos(a) * (r + l), 20 + Math.sin(a) * (r + l)); } x.stroke(); } x.restore();
  }
}
window.Dangle = Dangle;
})();
