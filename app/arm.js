// Draws one arm for gestures: elbow, forearm and a hand whose fingers glide from one shape to the next. Same colours, widths and line as the painted arms.
// Units are those of the figure. Hands: wrist at 0,0, fingers towards +y, thumb on the +x side.
(() => {
const SK = '#fedfdb', SH = '#f3bdb8', SH2 = '#e6a5a3', LN = '#42121e', BIG = 1.15;
// palm: closed outline. f: thumb, index, middle, ring, little finger as [x,y, x,y, x,y, width at the base, at the tip, where its outline begins]. side: 1 back of the hand, -1 palm. curl: fingers lie on the palm
const HANDS = {
  relax: { side: 1, curl: 0, palm: [-14,-12, 14,-12, 18,10, 22,28, 19,46, 1,51, -17,46, -18,20], f: [[12,6, 25,28, 23,54, 14,8.5,.35], [14,41, 18,66, 9,92, 12.5,8,.3], [4,44, 6,74, -4,101, 13,8,.3], [-6,43, -7,72, -17,95, 12.5,8,.3], [-13,39, -18,61, -27,78, 11,7,.3]] },
  flat: { side: 1, curl: 0, palm: [-14,-12, 14,-12, 19,10, 23,29, 20,48, 1,54, -19,47, -20,20], f: [[13,6, 29,27, 31,54, 14,8.5,.35], [14,43, 18,72, 14,101, 12.5,8,.3], [5,47, 6,79, 3,111, 13,8,.3], [-5,46, -7,76, -8,104, 12.5,8,.3], [-14,41, -18,63, -20,86, 11,7,.3]] },
  open: { side: -1, curl: 0, palm: [-14,-12, 14,-12, 21,10, 26,31, 23,49, 1,55, -21,48, -22,20], f: [[13,8, 36,27, 52,50, 15.5,8.8,.4], [16,43, 25,72, 33,101, 12.8,8.2,.3], [6,47, 8,81, 10,114, 13.4,8.2,.3], [-6,46, -10,78, -16,107, 12.8,8.2,.3], [-16,40, -26,62, -37,84, 11.2,7,.3]] },
  paw: { side: -1, curl: 1, palm: [-14,-12, 14,-12, 22,10, 28,31, 26,51, 0,59, -25,51, -27,24], f: [[18,7, 29,25, 15,36, 14.5,11.5,.3], [18,56, 19,51, 17,40, 14.6,13.6,0], [5,61, 6,56, 5,43, 15,13.6,0], [-8,60, -8,55, -7,43, 14.6,13.6,0], [-20,53, -20,48, -18,40, 13,12.2,0]] },
  fist: { side: 1, curl: 0, palm: [-14,-12, 14,-12, 21,10, 26,30, 24,48, 0,54, -23,47, -24,22], f: [[15,7, 30,25, 26,47, 14.5,11.5,.3], [17,44, 18,54, 16,62, 14.6,12.6,.42], [5,48, 6,58, 5,67, 15,13,.42], [-7,48, -7,57, -7,66, 14.6,12.6,.42], [-18,42, -19,51, -18,58, 12.6,11.6,.42]] },
  finger: { side: -1, curl: 1, palm: [-14,-12, 14,-12, 21,10, 26,32, 24,50, 0,57, -23,49, -24,22], f: [[19,7, 21,31, -3,41, 14.5,11,.25], [15,46, 18,79, 19,113, 12.8,8.4,.3], [4,58, 5,53, 4,41, 15,13.6,0], [-8,58, -9,52, -8,41, 14.4,13.2,0], [-19,51, -19,47, -17,38, 12.6,11.8,0]] },
  call: { side: 1, curl: 0, palm: [-14,-12, 14,-12, 21,10, 26,30, 24,48, 0,54, -23,47, -24,22], f: [[15,7, 30,25, 26,47, 14.5,11.5,.3], [16,43, 20,76, 19,108, 13,8.6,.3], [5,48, 6,58, 5,67, 15,13,.42], [-7,48, -7,57, -7,66, 14.6,12.6,.42], [-18,42, -19,51, -18,58, 12.6,11.6,.42]] },
  hook: { side: 1, curl: 0, palm: [-14,-12, 14,-12, 21,10, 26,30, 24,48, 0,54, -23,47, -24,22], f: [[15,7, 30,25, 26,47, 14.5,11.5,.3], [16,43, 20,66, 17,80, 13.6,12,.3], [5,48, 6,58, 5,67, 15,13,.42], [-7,48, -7,57, -7,66, 14.6,12.6,.42], [-18,42, -19,51, -18,58, 12.6,11.6,.42]] },
  three: { side: -1, curl: 1, palm: [-14,-12, 14,-12, 21,10, 26,32, 25,50, 0,57, -24,49, -24,22], f: [[19,7, 21,31, -3,41, 14.5,11,.25], [15,46, 25,77, 35,108, 12.8,8.4,.3], [4,50, 5,84, 6,118, 13.4,8.4,.3], [-8,49, -15,80, -23,111, 12.8,8.4,.3], [-19,51, -19,47, -17,38, 12.6,11.8,0]] },
  peace: { side: -1, curl: 1, palm: [-14,-12, 14,-12, 21,10, 26,32, 24,50, 0,57, -23,49, -24,22], f: [[19,7, 21,31, -3,41, 14.5,11,.25], [15,46, 26,77, 37,109, 12.8,8.4,.3], [4,50, 0,83, -6,116, 13.4,8.4,.3], [-8,58, -9,52, -8,41, 14.4,13.2,0], [-19,51, -19,47, -17,38, 12.6,11.8,0]] },
  half: { side: -1, curl: 1, palm: [-14,-12, 14,-12, 21,10, 26,32, 24,50, 0,57, -23,49, -24,22], f: [[19,7, 21,31, -3,41, 14.5,11,.25], [15,46, 26,77, 37,109, 12.8,8.4,.3], [4,50, 4,76, -2,86, 13.8,12,.3], [-8,58, -9,52, -8,41, 14.4,13.2,0], [-19,51, -19,47, -17,38, 12.6,11.8,0]] },
};
const flat = h => [...h.palm, ...h.f.flat()]; for (const k in HANDS) HANDS[k].all = flat(HANDS[k]);

/** the hand of one arm, on its way to the shape that is wanted */
class Hand {
  constructor() { this.v = [...HANDS.relax.all]; this.side = 1; this.curl = 0; this.kind = 'relax'; }
  step(kind, dt) { const h = HANDS[kind], k = 1 - Math.exp(-13 * dt); this.kind = kind; for (let i = 0; i < this.v.length; i++) this.v[i] += (h.all[i] - this.v[i]) * k; this.side += (h.side - this.side) * k; this.curl += (h.curl - this.curl) * k; }
}
const smooth = (c, q) => { const n = q.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...mid(q[n - 1], q[0])); for (let i = 0; i < n; i++) c.quadraticCurveTo(...q[i], ...mid(q[i], q[(i + 1) % n])); c.closePath(); };
function finger(v, from) { // outline of a finger, open at its base; slim towards the tip, with a soft joint in the middle
  const [ax, ay, bx, by, cx, cy, w0, w1] = v, L = [], R = [], N = 10; let d;
  for (let i = 0; i <= N; i++) { const t = from + (1 - from) * i / N, u = 1 - t, mx = 2 * bx - (ax + cx) / 2, my = 2 * by - (ay + cy) / 2, x = u * u * ax + 2 * u * t * mx + t * t * cx, y = u * u * ay + 2 * u * t * my + t * t * cy; let dx = 2 * u * (mx - ax) + 2 * t * (cx - mx), dy = 2 * u * (my - ay) + 2 * t * (cy - my); const l = Math.hypot(dx, dy) || 1, r = (w0 + (w1 - w0) * t) / 2 + .45 * Math.sin(Math.PI * Math.min(1, t * 1.9)) * (w0 - w1) / 5; d = [dx / l, dy / l]; L.push([x - d[1] * r, y + d[0] * r]); R.unshift([x + d[1] * r, y - d[0] * r]); }
  const r = w1 / 2, tip = []; for (let a = 1; a < 7; a++) { const q = Math.PI * a / 7, n = Math.cos(q), f = Math.sin(q) * 1.25; tip.push([cx - d[1] * r * n + d[0] * r * f, cy + d[0] * r * n + d[1] * r * f]); }
  return [...L, ...tip, ...R];
}
const poly = (c, q) => { c.moveTo(...q[0]); for (let i = 1; i < q.length; i++) c.lineTo(...q[i]); };

function drawHand(c, H, lw, outline) {
  const v = H.v, palm = []; for (let i = 0; i < 16; i += 2) palm.push([v[i], v[i + 1]]); const F = [0, 1, 2, 3, 4].map(i => v.slice(16 + i * 9, 25 + i * 9)), whole = F.map(f => finger(f, 0)), path = q => { c.beginPath(); poly(c, q); };
  c.save(); c.scale((Math.abs(H.side) < .3 ? .3 * (H.side < 0 ? -1 : 1) : H.side) * BIG, BIG); lw /= BIG; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = LN;
  if (outline) { c.lineWidth = lw * 2; for (const q of whole) { path(q); c.closePath(); c.stroke(); } c.beginPath(); smooth(c, palm); c.stroke(); c.restore(); return; }
  const one = i => { // a finger: skin, a rosy tip, a soft shadow along one side
    path(whole[i]); c.closePath(); c.fillStyle = SK; c.fill(); c.save(); c.clip(); const f = F[i], g = c.createRadialGradient(f[4], f[5], 0, f[4], f[5], 17); g.addColorStop(0, 'rgba(247,160,160,.6)'); g.addColorStop(1, 'rgba(247,160,160,0)'); c.fillStyle = g; c.fillRect(f[4] - 18, f[5] - 18, 36, 36);
    c.strokeStyle = SH; c.globalAlpha = .6; c.lineWidth = f[6] * .5; path(finger(f, Math.max(.25, f[8])).slice(-11)); c.stroke(); c.restore(); path(finger(f, f[8])); c.strokeStyle = LN; c.lineWidth = lw; c.stroke();
  };
  const back = H.side > 0; if (back) one(0); c.beginPath(); smooth(c, palm); c.fillStyle = SK; c.fill();
  if (!back) { c.save(); c.clip(); c.globalAlpha = .45 * Math.min(1, -H.side); c.fillStyle = SH; c.beginPath(); c.ellipse(14, 26, 8, 17, -.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(-2, 47, 19, 5, 0, 0, 7); c.fill(); c.restore(); }
  for (const i of [4, 3, 2, 1]) one(i); if (!back) one(0); c.restore();
}

/** S, E: shoulder and elbow; a: direction of the forearm (0 down, outwards positive); m: -1 left, 1 right side of the picture; sleeve: function that paints the cuff of the sleeve; long: the wide sleeve of the hoodie, down to the wrist (stripe: with a pink one outside); bare: without a sleeve, half the width of the painted upper arm where the drawn one goes on [towards the body, outside] */
function drawArm(c, o, sleeve) {
  if (o.long) return drawSleeve(c, o); const { S, E, a, bend, len, wrist, m, hand, lw, bare } = o;
  const ul = Math.hypot(E[0] - S[0], E[1] - S[1]), z = Math.min(1, ul / 256), U = [(E[0] - S[0]) / ul, (E[1] - S[1]) / ul], D = [m * Math.sin(a), Math.cos(a)], W = [E[0] + D[0] * len, E[1] + D[1] * len];
  const side = (o, d, s, x) => [o[0] + d[0] * s + d[1] * x * -m, o[1] + d[1] * s + d[0] * x * m]; // x > 0: towards the body while the arm hangs
  const row = (o, d, prof, sg) => prof.map(([s, i, u]) => side(o, d, s, sg > 0 ? i : -u));
  const fp = [[0, 28.5, 28.5], [.1, 30, 30], [.22, 29.5, 30], [.38, 26, 27.5], [.55, 21.5, 23.5], [.72, 17.5, 19.5], [.87, 15.4, 16.6], [1, 15, 15.4], [1.04, 15.2, 15.4]].map(q => [q[0] * len, q[1], q[2]]), b = bare || [26, 25], up = [[ul - 56 * z, ...b], [ul - 30 * z, (b[0] + 30) / 2, (b[1] + 30) / 2], [ul, 28.5, 28.5]];
  const fi = row(E, D, fp, 1), fo = row(E, D, fp, -1), ui = row(S, U, up, 1), uo = row(S, U, up, -1), B = [U[0] - D[0], U[1] - D[1]], bl = Math.hypot(...B), flex = Math.min(1, Math.max(0, (Math.abs(bend) - 35) / 60)), tip = bl > .05 ? [E[0] + B[0] / bl * 14 * flex, E[1] + B[1] / bl * 14 * flex] : E;
  const area = (a, b) => { c.beginPath(); poly(c, [...a, ...[...b].reverse()]); c.closePath(); }, dot = (o, r) => { c.beginPath(); c.arc(...o, r, 0, 7); }, open = q => { c.beginPath(); poly(c, q); c.stroke(); };
  const at = (prof, o, d, s, sg) => { const j = Math.max(1, prof.findIndex(q => q[0] >= s)), p = prof[j - 1], q = prof[j], t = (s - p[0]) / (q[0] - p[0]); return side(o, d, s, sg > 0 ? p[1] + (q[1] - p[1]) * t : -(p[2] + (q[2] - p[2]) * t)); };
  const shade = (o, d, edge, prof, l, w) => { c.fillStyle = SH; c.globalAlpha = .34; for (const k of [1, .72, .45]) { c.beginPath(); poly(c, [...edge, ...[...prof].reverse().map(([s, i]) => side(o, d, s, i - w * k * Math.sin(Math.PI * Math.min(1, Math.max(0, s / l)) ** .8)))]); c.fill(); } c.globalAlpha = 1; };
  const place = outline => { c.save(); c.translate(...W); c.rotate(-m * (a + wrist)); c.scale(-m, 1); drawHand(c, hand, lw, outline); c.restore(); };
  const forearm = () => { area(fi, fo); c.fillStyle = SK; c.fill(); shade(E, D, fi, fp, len * 1.04, 19); }, ink = () => { c.strokeStyle = LN; c.lineWidth = lw * 2; c.lineJoin = 'round'; };
  // everything is outlined first and filled afterwards, so only the outer contour stays
  ink(); c.lineCap = 'butt'; open(ui); open(uo); dot(E, 28.5); c.stroke(); dot(tip, 17.5); c.stroke(); open(fi); open(fo); place(true);
  area(ui, uo); c.fillStyle = SK; c.fill(); dot(E, 28.5); c.fill(); dot(tip, 17.5); c.fill(); forearm();
  if (!bare) { c.save(); c.beginPath(); poly(c, [...ui, ...[...uo].reverse()]); c.closePath(); c.moveTo(E[0] + 28.5, E[1]); c.arc(...E, 28.5, 0, 7); c.clip(); c.strokeStyle = SH2; c.lineWidth = 24; c.globalAlpha = .7; open([side(S, U, ul - 30 * z, 44), side(S, U, ul - 26 * z, 0), side(S, U, ul - 30 * z, -44)]); c.restore(); } // shadow of the cuff
  sleeve(c);
  if (Math.abs(bend) > 48) { // the forearm folds over the upper arm and its cuff
    const sg = bend < 0 ? 1 : -1, s0 = Math.max(6, Math.min(len * .5, 28 / Math.tan(Math.max(.35, (Math.PI - Math.abs(bend) * Math.PI / 180) / 2))) - 14);
    ink(); c.lineCap = 'round'; open(sg > 0 ? fo : fi); open([at(fp, E, D, s0, sg), ...(sg > 0 ? fi : fo).filter((_, i) => fp[i][0] > s0)]); place(true); forearm();
  }
  place(false); return { W, D };
}
// ---- the sleeve of the hoodie: the shapes and colours of tools/art/hoodie.py
const CL = { ink: '#160a11', dark: '#1e141c', shade: '#2b2029', base: '#40323d', hi: '#544451', rose: '#e47494', rosed: '#b04c6c' };
const WIDE = [[0, 43, 43], [.2, 41.6, 43.3], [.45, 39.4, 40.5], [.66, 39.4, 39.4], [.78, 38.3, 38.3], [.85, 30.4, 30.4]];
function drawSleeve(c, { S, E, a, bend, len, wrist, m, hand, lw, long }) {
  const ul = Math.hypot(E[0] - S[0], E[1] - S[1]), z = Math.min(1, ul / 256), U = [(E[0] - S[0]) / ul, (E[1] - S[1]) / ul], D = [m * Math.sin(a), Math.cos(a)], W = [E[0] + D[0] * len, E[1] + D[1] * len], LW = Math.max(2.7, lw * 1.5);
  const side = (o, d, s, x) => [o[0] + d[0] * s + d[1] * x * -m, o[1] + d[1] * s + d[0] * x * m], at = (t, x) => side(E, D, t * len, x); // x > 0: towards the body while the arm hangs
  const line = q => { c.beginPath(); c.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); c.lineTo(...q.at(-1)); }, area = (p, q) => { c.beginPath(); poly(c, [...p, ...[...q].reverse()]); c.closePath(); }, dot = (o, r) => { c.beginPath(); c.arc(...o, r, 0, 7); };
  const up = [[ul - 62 * z, 42, 42], [ul - 26 * z, 42.5, 42.5], [ul, 43, 43]], ui = up.map(([s, i]) => side(S, U, s, i)), uo = up.map(([s, , o]) => side(S, U, s, -o)), fine = []; for (let t = 0; t <= .8501; t += .05) { const j = Math.max(1, WIDE.findIndex(q => q[0] >= t - 1e-6)), p = WIDE[j - 1], q = WIDE[j], k = (t - p[0]) / (q[0] - p[0]), e = k * k * (3 - 2 * k); fine.push([t, p[1] + (q[1] - p[1]) * e, p[2] + (q[2] - p[2]) * e]); }
  const fi = fine.map(([t, i]) => at(t, i)), fo = fine.map(([t, , o]) => at(t, -o)), B = [U[0] - D[0], U[1] - D[1]], bl = Math.hypot(...B), flex = Math.min(1, Math.max(0, (Math.abs(bend) - 35) / 60)), tip = bl > .05 ? [E[0] + B[0] / bl * 14 * flex, E[1] + B[1] / bl * 14 * flex] : E;
  const stroke = (color, w, k = 1) => { c.strokeStyle = color; c.lineWidth = w; c.globalAlpha = k; c.stroke(); c.globalAlpha = 1; }, place = outline => { c.save(); c.translate(...W); c.rotate(-m * (a + wrist)); c.scale(-m, 1); drawHand(c, hand, lw, outline); c.restore(); };
  c.lineJoin = 'round'; c.lineCap = 'butt'; line(ui); stroke(CL.ink, LW * 2); line(uo); stroke(CL.ink, LW * 2); dot(E, 43); stroke(CL.ink, LW * 2); dot(tip, 32); stroke(CL.ink, LW * 2); line(fi); stroke(CL.ink, LW * 2); line(fo); stroke(CL.ink, LW * 2);
  area(ui, uo); c.fillStyle = CL.base; c.fill(); dot(E, 43); c.fill(); dot(tip, 32); c.fill();
  c.save(); area(ui, uo); c.clip(); line(ui); stroke(CL.shade, 44, .85); if (long.stripe) { const q = up.map(([s, , o]) => side(S, U, s, -o * .72)); line(q); stroke(CL.ink, 16); stroke(CL.rose, 10.5); } c.restore();
  if (Math.abs(bend) > 48) { c.lineCap = 'round'; const sg = bend < 0 ? 1 : -1, near = (sg > 0 ? fo : fi).slice(1), other = (sg > 0 ? fi : fo).filter((_, i) => fine[i][0] * len > 34); line(near); stroke(CL.ink, LW * 2); line(other); stroke(CL.ink, LW * 2); }
  place(true); place(false);
  area(fi, fo); c.fillStyle = CL.base; c.fill(); c.save(); c.clip(); line(fi); stroke(CL.shade, 30, .6); stroke(CL.shade, 46, .5); line(fine.map(([t, , o]) => at(t, -o * .55)).slice(1)); stroke(CL.hi, 5.5, .55);
  if (long.stripe) { line(fine.map(([t, , o]) => at(t, -o * .76))); stroke(CL.ink, 16); stroke(CL.rose, 10.5); }
  c.lineCap = 'round'; for (const q of [[[.16, 40], [.2, 24], [.27, 9]], [[.42, -40], [.46, -24], [.44, -8]], [[.62, 38], [.67, 19], [.66, 0]], [[.74, -36], [.77, -18], [.75, -3]]]) { const f = q.map(([t, x]) => at(t, x)); line(f.map(([x, y]) => [x + D[0] * 4, y + D[1] * 4])); stroke(CL.shade, 9, .9); line(f); stroke(CL.ink, 2.6, .85); }
  c.restore();
  const T = [[.83, 28], [.93, 28], [1.03, 25]], ci = T.map(([t, x]) => at(t, x)), co = T.map(([t, x]) => at(t, -x)), end = [at(1.03, 25), at(1.055, 0), at(1.03, -25)], top = [at(.83, 28), at(.858, 0), at(.83, -28)]; c.beginPath(); poly(c, [...ci, end[1], ...[...co].reverse(), top[1]]); c.closePath(); stroke(CL.ink, LW * 2); c.fillStyle = CL.shade; c.fill();
  c.save(); c.clip(); line(ci); stroke(CL.dark, 20, .75); for (let x = -.72; x < .8; x += .24) { c.beginPath(); c.moveTo(...at(.85, 28 * x)); c.lineTo(...at(1.03, 25 * x)); stroke(CL.dark, 1.8, .9); } c.restore(); line(top); stroke(CL.ink, LW * .9);
  return { W, D };
}
window.Arm = { HANDS, Hand, draw: drawArm };
})();
