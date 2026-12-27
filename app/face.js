// Eyes, brows and mouth, drawn live. Coordinates: pixels of the picture of the standing pose, so everything lies exactly where it was painted.
(() => {
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, pts = s => { const v = s.split(/[ ,]+/).map(Number), o = []; for (let i = 0; i < v.length; i += 2) o.push([v[i], v[i + 1]]); return o; };
// Upper lashes as one outline, three times with the same points: open as in the picture, closed, and closed with a smile. cut: where the outline has corners. lid: the lower lid
const EYE = [{
  open: pts('498.5,171 506,168.3 511,165.5 517,163.8 524,162.3 531,161.6 538,162 544,164 549,167.2 552.5,169.8 546.8,167.6 540,166.4 533,166.4 525,167.5 519,168.7 514,171.3 512.7,173.5 515,176.3 518.5,179.4 513,176.6 508,173.5 504.5,172.2'),
  shut: pts('499,177 505,177.8 510.5,178.7 517,179.8 524,180.4 531,180.3 538,179.4 544,177.7 549,175.3 552.5,172.8 547,178.4 540,181.3 533,182.9 525,183.4 519,182.8 514,181.7 512.4,181.6 511,182.4 508.6,184.6 508.5,181.3 506,180.3 503,179.2'),
  glad: pts('499.5,178.5 505.5,172.9 511,169.4 517,167 524,165.4 531,165 538,166 544,168.4 549,171.9 552.5,175.4 547,174 540.5,170.8 533,169.2 525,169.6 519,171.1 514,173.7 511.5,175.6 509.3,177.8 506.5,181 506,178.6 504,178.4 502,179'),
  cut: [9, 18], lid: pts('518.5,179.4 521.5,181.7 526,182.9 531,182.3 540,180.5 545.4,178.8 547.2,176 548.6,172 549.5,168'), ladl: pts('509,177.6 514,174 519,171.4 525,169.9 533,169.5 540.5,171.1 545,173 547.5,174.3 549.5,173.6'),
  cilia: [[3, 2.5, -.2, -4.6, -2.6], [2, 2, -.4, -3.6, -.8]], fold: pts('519,160 530,157.7 540,157.1 546,158.1 551,160.2'), fold2: pts('544,161.6 549,162.4 553,164.6'), dash: [520.6, 182.4, 523, 182.9],
  iris: [534.6, 171.6, 12.8, 16.6], brow: pts('505,145 512,141 520,137.3 530,134.8 540,133.6 551,135'), out: -1,
}, {
  open: pts('592,167.2 596,163.5 600,159.5 606,157 613,155.3 620,154.6 628,155.3 634,157 640,158.3 648,159.3 640,162.2 637.5,164 634,167 630,170 632,167 633.8,163.5 633,162 630,161 625,160.3 620,159.8 613,160 606,160.6 600.5,161.8 598,163.6'),
  shut: pts('592.5,169 596.5,171.3 601,172.9 606,173.8 613,173.8 620,173 628,170.7 634,168.2 640,165.5 647.5,162.6 642.5,166.8 641,168.8 641.5,171.6 638.5,170.2 636,170.8 633.5,172 631,173 628.5,174 625,175.1 620,176.2 613,176.9 606,176.5 601,175.1 597,172.7'),
  glad: pts('592.5,172.5 596.5,167.3 601,163.6 606,160.8 613,159 620,158.6 628,160.2 634,163 640,167.2 646.5,172.8 641.5,171.6 639.6,171.5 638.5,174.6 636.5,170.7 634.5,169 632.5,167.6 630.5,166.4 628,165.1 625,164 620,163 613,163.1 606.5,164.9 602,167.5 597.5,171.4'),
  cut: [9, 13], lid: pts('599.4,162.5 600.3,168 602,172.5 604.4,175.2 613,175.7 622,175.3 628,173.2 631,169.5'), ladl: pts('597.5,171.7 602,167.9 606.5,165.2 613,163.4 620,163.3 625,164.3 630.5,166.7 636,170.6'),
  cilia: [[5, -2, .1, 2.5, -3.6], [6, 0, 0, 4.2, -2.5]], fold: pts('591,157 597,153.6 606,151.8 614,151.4 620,151.8'), fold2: pts('592,162.2 595,160 599,158.7'), dash: [627.6, 173.3, 630, 172],
  iris: [612.4, 163.8, 12, 15.2], brow: pts('588,131 596,128.8 605,128 612,128.8 620,130.5 630,133.5 638,139.5'), out: 1,
}];
const blend = (a, b, k) => a.map((q, i) => [mix(q[0], b[i][0], k), mix(q[1], b[i][1], k)]);
const run = (c, q, first) => { if (first) c.moveTo(...q[0]); else c.lineTo(...q[0]); for (let i = 1; i < q.length - 1; i++) { const e = i === q.length - 2 ? q[i + 1] : [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2]; c.quadraticCurveTo(...q[i], ...e); } };
const line = (c, q, color, w, a = 1) => { if (a < .02) return; c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); run(c, q, true); c.stroke(); c.globalAlpha = 1; };
const heart = c => { c.beginPath(); c.moveTo(0, 27); c.bezierCurveTo(-46, -6, -27, -36, 0, -15); c.bezierCurveTo(27, -36, 46, -6, 0, 27); };

function iris(c, x, y, rx, ry, small, p, t) {
  c.save(); c.translate(x, y); c.scale(rx * small, ry * small); // from here on the iris is a circle with radius 1
  let g = c.createLinearGradient(0, -1, 0, .75); g.addColorStop(0, '#5b2852'); g.addColorStop(.45, '#8f3d7a'); g.addColorStop(.62, '#c9559b'); g.addColorStop(.8, '#f272b6'); g.addColorStop(1, '#f98ac4'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
  c.save(); c.clip(); g = c.createRadialGradient(0, .55, 0, 0, .55, .8); g.addColorStop(0, 'rgba(255,190,226,.75)'); g.addColorStop(1, 'rgba(255,150,208,0)'); c.fillStyle = g; c.fillRect(-1, -.3, 2, 1.4); c.restore();
  c.lineWidth = .1; c.strokeStyle = '#4a1d42'; c.beginPath(); c.arc(0, 0, .96, 0, 7); c.stroke();
  const k = p.eyes ? p.eyesA ?? 1 : 0;
  if (k < 1) { c.globalAlpha = 1 - k; c.fillStyle = '#35152f'; c.beginPath(); c.ellipse(0, -.02, .25, .3, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (k > 0) {
    c.globalAlpha = k;
    if (p.eyes === 'heart') { const s = 1 + .08 * Math.sin(t * 9); c.save(); c.scale(1 / rx * s, 1 / ry * s); c.scale(.27, .27); c.translate(0, 2); heart(c); c.fillStyle = '#ff3f7f'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff0f6'; c.stroke(); c.restore(); }
    else { c.save(); c.rotate(t * 5); c.strokeStyle = '#fff'; c.lineWidth = .15; c.beginPath(); for (let a = 0; a < 15; a += .3) c.lineTo(Math.cos(a) * a * .052, Math.sin(a) * a * .052); c.stroke(); c.restore(); } c.globalAlpha = 1;
  }
  c.restore(); if (k < .5) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + .1 - rx * .02, y - ry * .24, 2.1, 2.6, .1, 0, 7); c.fill(); c.globalAlpha = .75; c.beginPath(); c.arc(x + rx * .42, y + ry * .34, 1.15, 0, 7); c.fill(); c.globalAlpha = 1; }
}
/** open: 0 shut, 1 as painted, up to 1.6 wide open; glad: 0 to 1, closed with a smile */
function eye(c, s, p, t) {
  const E = EYE[s], h = clamp(Math.max(p.happy, s ? p.winkR : p.winkL), 0, 1), o = p.open > 1 ? 1 + (p.open - 1) * .5 : Math.max(0, p.open), wide = Math.max(0, o - 1);
  let q = blend(E.shut, E.open, o), lid = E.lid.map((v, i) => [v[0], v[1] + wide * 5 - p.sly * 2.4 * Math.sin(Math.PI * i / (E.lid.length - 1))]); if (h) { q = blend(q, E.glad, h); lid = blend(lid, E.ladl, h); } const [a, b] = E.cut;
  if (o > .05 && h < .97) {
    c.save(); c.beginPath(); const top = q.slice(0, a + 1); run(c, s ? top.slice(1) : top.slice(2), true); run(c, s ? [...lid].reverse() : [...lid].reverse()); c.closePath(); c.clip();
    const y0 = Math.min(...top.map(v => v[1])), g = c.createLinearGradient(0, y0 + 4, 0, y0 + 17); g.addColorStop(0, '#cbbccd'); g.addColorStop(.5, '#f6eff6'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.fillRect(490, 140, 170, 60);
    const [x, y, rx, ry] = E.iris; iris(c, x + p.lookX * 3.6, y + p.lookY * 2.3 - wide * 3, rx, ry, 1 - wide * .22, p, t); c.globalAlpha = .4 + .25 * p.sly; c.fillStyle = '#43193c'; c.fillRect(490, y0, 170, 6.8 + p.sly * 1.6); c.restore(); // shadow of the lashes
    line(c, lid.slice(1, -2), '#7c3a55', 1, .85 * (1 - h) * Math.min(1, o * 1.6));
  }
  c.beginPath(); run(c, q.slice(0, a + 1), true); run(c, q.slice(a, b + 1)); run(c, [...q.slice(b), q[0]]); c.closePath();
  const g = c.createLinearGradient(q[0][0], 0, q[a][0], 0), m = ['#6a2a3a', '#35202c', '#231620', '#2b1a25', '#55242f'], w = s ? [...m].reverse() : m; [0, .22, .5, .8, 1].forEach((k, i) => g.addColorStop(k, w[i])); c.fillStyle = g; c.fill();
  const lift = clamp(mix(o * 2 - 1, .9, h), -1, 1); for (const [i, dx, dy, vx, vy] of E.cilia) line(c, [[q[i][0] + dx, q[i][1] + dy + .6], [q[i][0] + dx + vx * .5, q[i][1] + dy + vy * .7 * lift], [q[i][0] + dx + vx, q[i][1] + dy + vy * lift]], '#3a2430', 1.1);
  const up = Math.min(1, o) * (1 - h * .4); for (const f of ['fold', 'fold2']) line(c, E[f].map(v => [v[0], v[1] + (1 - up) * 5 - wide * 5]), '#c06a66', 1, .8 * mix(.35, 1, up)); // crease of the lid
  line(c, [[E.dash[0], E.dash[1] + h * -3], [E.dash[2], E.dash[3] + h * -3], [E.dash[2], E.dash[3] + h * -3]], '#8e4a55', 1, .7 * (1 - h));
  { // brow: brow lifts it, frown pulls the inner end down, sad pulls it up
    const B = E.brow, n = B.length - 1, frown = p.frown + p.sly * (s ? 1.15 : 1.45), brow = p.brow + p.sly * (s ? .95 : -.2), r = B.map((v, i) => { const inner = s ? 1 - i / n : i / n, bow = Math.sin(Math.PI * i / n); return [v[0] - E.out * frown * inner * 2.5, v[1] - brow * 5 - wide * 9 - h * 2 + frown * (inner * 15 - 5 + bow * 2.5) - p.sad * (inner * 13 - 7 - bow * 2) + (1 - Math.min(1, o)) * 1.2]; });
    line(c, r, '#6b2c45', 1.35 + .5 * frown, .8);
  }
}
/** the line of her mouth from corner to corner; o: how far it is open */
function lips(p, o) {
  const r = clamp(p.mouthO, 0, 1), g = p.grin, yell = p.yell || 0, sad = Math.min(1.15, Math.max(p.frown, p.sad * .8)) * (1 - o * .6), s = 1 + .5 * g + p.happy * .35 - 1.9 * sad, w = (13.2 + 2.2 * g + p.happy * 1 - 4.2 * sad) * (1 - o * (.12 + .5 * r)) * (1 + .22 * yell * o), sly = p.sly * (1 - sad);
  return { r, g, yell, sad, s, w, sly, L: [-w, -1.6 * s * (1 - o * r) + sly * 1.4], R: [w + sly * 1.6, -1.6 * s * (1 - o * r) - g * 1.7 - sly * 3], mid: mix(4.6 * s, 2 * s - 2.5, o) }; // mid: control point of the upper lip
}
function mouth(c, p) {
  const o = clamp(p.mouth, 0, 1), { r, g, yell, sad, s, w, sly, L, R, mid } = lips(p, o), ink = '#5c1f2d';
  c.save(); c.translate(576, 213.4); c.rotate(-.055);
  if (p.tongue > .03) { c.save(); c.beginPath(); c.moveTo(-20, 30); c.lineTo(...L); c.quadraticCurveTo(0, mid, ...R); c.lineTo(20, 30); c.closePath(); c.clip(); c.beginPath(); c.ellipse(3.6, .6, 3.9, 6.2 * p.tongue + .4, -.08, 0, 7); c.fillStyle = '#f7848f'; c.fill(); c.lineWidth = 1.05; c.strokeStyle = ink; c.stroke(); line(c, [[3.4, 1], [3.5, 2.4], [3.7, 1 + 3.4 * p.tongue]], '#d95f70', .8); c.restore(); }
  if (o > .05) {
    const d = o * (14.5 + 4.5 * r) * (1 + .3 * yell), path = () => { c.beginPath(); c.moveTo(...L); c.quadraticCurveTo(0, mid, ...R); c.bezierCurveTo(w * (.95 + .2 * r), d * 1.22 + 1, -w * (.95 + .2 * r), d * 1.22 + 1, ...L); c.closePath(); };
    c.save(); path(); c.fillStyle = '#7f2a3b'; c.fill(); c.clip(); c.fillStyle = '#f0808b'; c.beginPath(); c.ellipse(0, d * .98 + 1.4, w * .78, Math.max(1.5, d * .42), 0, 0, 7); c.fill();
    if (o > .25 && r < .7) { c.globalAlpha = clamp((o - .25) * 5, 0, 1) * clamp((.7 - r) * 4, 0, 1); c.fillStyle = '#fffafa'; c.beginPath(); c.moveTo(-w * .8, -4); c.lineTo(w * .8, -4); c.quadraticCurveTo(w * .7, mid * .5 + 2.6, 0, mid * .5 + 2.9); c.quadraticCurveTo(-w * .7, mid * .5 + 2.6, -w * .8, -4); c.fill(); } c.restore();
    path(); c.lineWidth = 1.15; c.strokeStyle = ink; c.stroke();
  } else if (sly * g > .12) { // a mean grin: one corner high up, teeth clenched
    const k = clamp(sly * g * 1.25, 0, 1), low = mid + 9.5 * k, edge = () => { c.beginPath(); c.moveTo(...L); c.quadraticCurveTo(1, mid, ...R); c.quadraticCurveTo(4, low, ...L); c.closePath(); }, at = (t, m) => [(1 - t) ** 2 * L[0] + 2 * t * (1 - t) * (m === mid ? 1 : 4) + t * t * R[0], (1 - t) ** 2 * L[1] + 2 * t * (1 - t) * m + t * t * R[1]];
    edge(); c.fillStyle = '#fffafa'; c.fill(); c.save(); c.clip(); c.strokeStyle = '#b98a94'; c.lineWidth = .7; c.beginPath(); for (let i = 0; i <= 10; i++) { const a = at(i / 10, mid), b = at(i / 10, low); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.stroke(); for (const t of [.3, .42, .54, .66, .78]) { c.beginPath(); c.moveTo(...at(t, mid)); c.lineTo(...at(t, low)); c.stroke(); } c.restore(); edge(); c.lineWidth = 1.3; c.strokeStyle = ink; c.stroke();
    c.beginPath(); c.moveTo(R[0] - 1.2, R[1] - 2.2); c.quadraticCurveTo(R[0] + 1.4, R[1] - .6, R[0] + .6, R[1] + 1.8); c.stroke();
  } else {
    c.lineWidth = 1.25; c.strokeStyle = '#c4696c'; c.beginPath(); c.moveTo(...L); c.quadraticCurveTo(0, mid, ...R); c.stroke();
    const at = t => [(1 - t) ** 2 * L[0] + t * t * R[0], (1 - t) ** 2 * L[1] + 2 * t * (1 - t) * mid + t * t * R[1]], part = (a, b) => { c.beginPath(); c.moveTo(...at(a)); for (let i = 1; i < 6; i++) c.lineTo(...at(mix(a, b, i / 5))); c.stroke(); }, k = Math.max(g, sad, p.happy * .6) * .32; c.strokeStyle = ink; c.lineWidth = 1.35; part(0, .17 + k); part(.83 - k, 1);
    if (g > .3) { const [x, y] = at(.73); c.globalAlpha = clamp((g - .3) * 3, 0, 1); c.fillStyle = '#fff'; c.strokeStyle = ink; c.lineWidth = .8; c.beginPath(); c.moveTo(x - 1.9, y + .5); c.lineTo(x + .2, y + 3.4); c.lineTo(x + 1.8, y - .4); c.fill(); c.stroke(); c.globalAlpha = 1; } // a cheeky little fang
  }
  c.restore();
}
function blush(c, k) {
  for (const [x, y, m] of [[529, 192, -1], [619, 187, 1]]) {
    c.save(); c.translate(x, y); c.save(); c.scale(1, .6); const g = c.createRadialGradient(0, 0, 0, 0, 0, 18); g.addColorStop(0, `rgba(255,96,124,${.5 * k})`); g.addColorStop(1, 'rgba(255,96,124,0)'); c.fillStyle = g; c.fillRect(-18, -18, 36, 36); c.restore();
    for (const d of [-6, -2, 2, 6]) line(c, [[d + 1.4, -2.4 + d * .06 * m], [d, 0], [d - 1.4, 2.6 + d * .06 * m]], '#e2566f', .9, .55 * k); c.restore();
  }
}
/** a torn strip of black tape around 0,0: w wide, h high, bend: how far its middle hangs down */
const TEAR = [0, -.09, .05, -.04, .1, .02, .09, -.06, .04];
function strip(c, w, h, bend = 0) {
  const n = TEAR.length - 1, side = m => TEAR.map((v, i) => [m * (w / 2 + v * h * .62 * (m > 0 ? 1 : TEAR[n - i] < 0 ? 1.2 : .8)), h * (i / n - .5)]), R = side(1), L = side(-1).reverse(), y = x => bend * (1 - (2 * x / w) ** 2);
  const path = () => { c.beginPath(); c.moveTo(L[n][0], L[n][1]); c.quadraticCurveTo(0, -h / 2 + bend * 2, ...R[0]); for (const q of R.slice(1)) c.lineTo(...q); c.quadraticCurveTo(0, h / 2 + bend * 2, ...L[0]); for (const q of L.slice(1)) c.lineTo(...q); c.closePath(); };
  path(); c.lineJoin = 'round'; c.lineWidth = h * .11; c.strokeStyle = '#130b12'; c.stroke(); let g = c.createLinearGradient(0, -h / 2 + bend * .5, 0, h / 2 + bend); g.addColorStop(0, '#4d434f'); g.addColorStop(.3, '#352c38'); g.addColorStop(1, '#201922'); c.fillStyle = g; c.fill(); c.save(); path(); c.clip();
  for (const [x, up, len, wide, a] of [[-.21, 1, .62, .05, .62], [.13, 1, .5, .042, .55], [.33, -1, .44, .035, .42], [-.03, -1, .4, .03, .4], [-.37, -1, .36, .03, .34]]) { // folds: light on one side, a shadow on the other
    const X = x * w, y0 = y(X) - up * h * .52, y1 = y0 + up * h * len, d = wide * w; for (const [s, color] of [[1, '#0d070d'], [-1, '#a598a8']]) { c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.moveTo(X, y0); c.lineTo(X + s * d, y0); c.quadraticCurveTo(X + s * d * .4, (y0 + y1) / 2, X + d * .3, y1); c.quadraticCurveTo(X, (y0 + y1) / 2, X, y0); c.fill(); }
  }
  c.restore();
}
/** the strip over her mouth; k: 0 to 1, how firmly it sticks. It lies close to her face: narrower towards the cheeks, shorter on the side she turns away, and the shape of her mouth shows through, so she can still smile or pout */
function tape(c, k, p) {
  const m = lips(p, 0), W = 29.5, turn = clamp(p.yaw * .13, -.16, .16), curl = clamp((m.s - 1) * 1.5, -3.4, 2) + 1, mid = m.mid * .62 + .6, X = u => u * W * (1 - u * turn), Y = u => -curl * u * u + 1.4 * u * u * u * u; // u: -1 the left end, 0 the middle, 1 the right end
  const high = u => -9.4 + 1.3 * u * u - .55 * Math.cos(u * 9) * Math.exp(-u * u * 9), low = u => 10.2 - 2 * u * u, N = 14, row = f => Array.from({ length: N + 1 }, (_, i) => { const u = i / N * 2 - 1; return [X(u), Y(u) + f(u)]; }), top = row(high), under = row(low);
  const end = (u, dir) => TEAR.slice(1, -1).map((v, i) => { const t = (i + 1) / (TEAR.length - 1); return [X(u) + dir * v * 13, Y(u) + high(u) + (low(u) - high(u)) * t]; }), path = () => { c.beginPath(); [...top, ...end(1, 1), ...[...under].reverse(), ...end(-1, -1).reverse()].forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); };
  c.save(); c.globalAlpha = Math.min(1, k * 2); c.translate(576, 213.2); c.rotate(-.055); c.scale(1.2 - .2 * k, 1.2 - .2 * k); c.lineJoin = c.lineCap = 'round';
  c.save(); c.translate(.3, 1.9); path(); c.fillStyle = 'rgba(206,104,112,.5)'; c.fill(); c.restore(); // its shadow on the skin
  path(); c.lineWidth = 2; c.strokeStyle = '#170d15'; c.stroke(); let g = c.createLinearGradient(-W, 0, W, 0); [[0, '#231b26'], [.2, '#3a313d'], [.5, '#443a47'], [.8, '#393039'], [1, '#221a24']].forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.fill(); c.save(); path(); c.clip();
  const soft = (x, y, rx, ry, color, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, color); q.addColorStop(1, color.slice(0, 7) + '00'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); }; soft(0, mid - 4.6, 17, 3.6, '#8d7e90', .4); soft(.4, mid + 5, 14, 3.4, '#8d7e90', .42); // it bulges a little above and below her mouth
  const crease = (q, w, color, a) => { c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...q[0]); c.quadraticCurveTo(...q[1], ...q[2]); c.stroke(); }, L = [m.L[0] * 1.02, m.L[1] + .4], R = [m.R[0] * 1.02, m.R[1] + .4], M = [0, m.mid + .4];
  crease([L, M, R].map(q => [q[0], q[1] + 1.15]), .9, '#8d7e90', .75); crease([L, M, R], 1.5, '#0b050a', .95); // the line of her mouth
  for (const [q, d] of [[L, -1], [R, 1]]) for (const [dx, dy, l] of [[4.6, -4.2, .8], [6.6, -.6, 1], [4.8, 3.6, .7]]) { crease([q, [q[0] + d * dx * .6, q[1] + dy * .45 + .7], [q[0] + d * dx * 1.35, q[1] + dy * 1.25 + .7]], .8, '#8d7e90', .5 * l); crease([q, [q[0] + d * dx * .6, q[1] + dy * .45], [q[0] + d * dx * 1.35, q[1] + dy * 1.25]], 1, '#0d060c', .75 * l); } // small folds run from its corners to the ends
  for (const [u, len, up] of [[-.62, 7, 1], [-.26, 4.6, 1], [.46, 6.4, 1], [.74, 5, -1], [-.44, 4.4, -1]]) { const x = X(u), y = Y(u) + (up > 0 ? high(u) : low(u)); crease([[x + .9, y], [x + .5, y + up * len * .5], [x - .3, y + up * len * .85]], .9, '#a596a8', .6); crease([[x, y], [x - .3, y + up * len * .5], [x - .6, y + up * len]], 1.1, '#0d060c', .8); } // folds of the cloth, as on a real strip
  c.restore(); c.restore();
}
/** the red mark it leaves behind */
function mark(c, k) { c.save(); c.globalAlpha = .34 * k; c.translate(576, 213); c.rotate(-.075); c.fillStyle = '#ff5f7c'; c.beginPath(); c.roundRect(-29, -9.5, 58, 19.5, 5); c.fill(); c.restore(); }
window.Face = { eye, mouth, blush, heart, strip, tape, mark };
})();
