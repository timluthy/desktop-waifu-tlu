// What she needs to be in charge: a throne, a crown, sunglasses, a clipboard with her rules, a yellow and a red card and a stamp. Everything is drawn here, rig.js puts it into place.
(() => {
const INK = '#2b1322', GOLD = ['#fff0b8', '#f3c352', '#c07f26'], WINE = ['#d63f7c', '#a3265c', '#5f1238'], TAU = Math.PI * 2;
const ramp = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const shape = (c, fill, line = 7, path) => { if (path) path(); c.lineJoin = c.lineCap = 'round'; if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } c.fillStyle = fill; c.fill(); };
const heart = (c, x, y, s) => { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .15, x - s * .95, y - s * 1.25, x, y - s * .42); c.bezierCurveTo(x + s * .95, y - s * 1.25, x + s * 1.7, y - s * .15, x, y + s); c.closePath(); };
const both = f => { for (const m of [-1, 1]) f(m); };

// ---- the throne, in figure units: she sits at y 838, her soles reach down to about 1560, the floor is at 1668
const MID = 515, THRONE = [92, -56, 938, 1684];
function backrest(c, d) { // d: how far inside the outer edge
  const X = (m, x) => MID + m * (x - d); c.beginPath(); c.moveTo(X(-1, 236), 900); c.bezierCurveTo(X(-1, 262), 660, X(-1, 292), 420, X(-1, 286), 210);
  c.bezierCurveTo(X(-1, 284), 108 + d, X(-1, 232), 66 + d, X(-1, 158), 62 + d); c.bezierCurveTo(X(-1, 96), 58 + d, X(-1, 62), 10 + d, MID, -30 + d * 1.25); c.bezierCurveTo(X(1, 62), 10 + d, X(1, 96), 58 + d, X(1, 158), 62 + d); c.bezierCurveTo(X(1, 232), 66 + d, X(1, 284), 108 + d, X(1, 286), 210); c.bezierCurveTo(X(1, 292), 420, X(1, 262), 660, X(1, 236), 900); c.closePath();
}
function throne(c) {
  // the step under her feet, with a carpet
  shape(c, ramp(c, 0, 1604, 0, 1668, ['#7a4a1c', '#e2a93f', '#8d5a20']), 7, () => { c.beginPath(); c.roundRect(108, 1600, 814, 68, 16); }); shape(c, ramp(c, 0, 1500, 0, 1606, [WINE[2], WINE[1], WINE[0]]), 7, () => { c.beginPath(); c.moveTo(186, 1500); c.lineTo(844, 1500); c.quadraticCurveTo(918, 1552, 922, 1604); c.lineTo(108, 1604); c.quadraticCurveTo(112, 1552, 186, 1500); c.closePath(); });
  c.lineWidth = 5; c.strokeStyle = GOLD[1]; c.beginPath(); c.moveTo(136, 1588); c.lineTo(894, 1588); c.stroke(); for (let i = 0; i < 9; i++) { c.fillStyle = GOLD[0]; c.beginPath(); c.arc(160 + i * 88.7, 1636, 8, 0, TAU); c.fill(); }
  // the back, buttoned
  shape(c, ramp(c, 230, 0, 800, 300, [GOLD[1], GOLD[0], GOLD[1], GOLD[2], GOLD[1]]), 9, () => backrest(c, 0)); shape(c, ramp(c, 0, 20, 0, 900, [WINE[0], WINE[1], WINE[2]]), 5, () => backrest(c, 27));
  c.save(); backrest(c, 27); c.clip(); const P = (i, j) => [MID + (i + (j % 2) / 2) * 92, 116 + j * 74];
  for (let j = -1; j < 11; j++) for (let i = -4; i < 4; i++) for (const k of [0, 1]) { const a = P(i, j), b = P(i + (j % 2 ? k : k - 1), j + 1); c.lineWidth = 7; c.strokeStyle = 'rgba(60,8,34,.55)'; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2 + (k ? 6 : -6), (a[1] + b[1]) / 2 - 5, ...b); c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,160,200,.38)'; c.beginPath(); c.moveTo(a[0], a[1] + 7); c.quadraticCurveTo((a[0] + b[0]) / 2 + (k ? 6 : -6), (a[1] + b[1]) / 2 + 2, b[0], b[1] + 5); c.stroke(); }
  for (let j = 0; j < 11; j++) for (let i = -4; i < 5; i++) { const [x, y] = P(i, j); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 10.5, 0, TAU); c.fill(); c.fillStyle = GOLD[1]; c.beginPath(); c.arc(x, y - 1, 7, 0, TAU); c.fill(); c.fillStyle = GOLD[0]; c.beginPath(); c.arc(x - 2, y - 3, 2.6, 0, TAU); c.fill(); }
  c.fillStyle = ramp(c, 250, 0, 780, 0, ['rgba(40,4,24,.6)', 'rgba(40,4,24,0)', 'rgba(40,4,24,0)', 'rgba(40,4,24,.6)']); c.fillRect(200, -50, 640, 1000); c.restore();
  both(m => { shape(c, ramp(c, 0, 20, 0, 110, GOLD), 6, () => { c.beginPath(); c.arc(MID + m * 246, 78, 31, 0, TAU); }); c.fillStyle = '#fff8dc'; c.beginPath(); c.ellipse(MID + m * 246 - 9, 67, 9, 6, -.6, 0, TAU); c.fill(); });
  shape(c, ramp(c, 0, -30, 0, 60, ['#ffc2dc', '#ff5b9b', '#b91c5f']), 6, () => heart(c, MID, 16, 34)); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(MID - 14, -2, 8, 5, -.7, 0, TAU); c.fill();
  // the front below the seat: pleated velvet
  shape(c, ramp(c, 0, 900, 0, 1520, [WINE[1], WINE[2], '#3d0a25']), 7, () => { c.beginPath(); c.moveTo(212, 900); c.lineTo(818, 900); c.lineTo(806, 1520); c.lineTo(224, 1520); c.closePath(); }); for (let i = 0; i < 12; i++) { const x = 240 + i * 50; c.strokeStyle = i % 2 ? 'rgba(255,150,195,.2)' : 'rgba(20,0,12,.42)'; c.lineWidth = i % 2 ? 9 : 7; c.beginPath(); c.moveTo(x, 950); c.quadraticCurveTo(x + (i % 3 - 1) * 9, 1220, x + (MID - x) * .03, 1512); c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = 17; c.beginPath(); c.moveTo(226, 1482); c.lineTo(804, 1482); c.stroke(); c.strokeStyle = GOLD[1]; c.lineWidth = 9; c.stroke();
  // armrests: a post with a rolled cushion on top
  both(m => { const x = MID + m * 341; shape(c, ramp(c, x - 40, 0, x + 40, 0, [GOLD[2], GOLD[0], GOLD[1], GOLD[2]]), 7, () => { c.beginPath(); c.moveTo(x - 33, 730); c.bezierCurveTo(x - 20, 900, x - 26, 1100, x - 45, 1506); c.lineTo(x + 45, 1506); c.bezierCurveTo(x + 26, 1100, x + 20, 900, x + 33, 730); c.closePath(); });
    c.strokeStyle = 'rgba(120,66,14,.55)'; c.lineWidth = 6; for (const d of [-11, 11]) { c.beginPath(); c.moveTo(x + d, 800); c.quadraticCurveTo(x + d * .8, 1100, x + d * 1.7, 1490); c.stroke(); } shape(c, ramp(c, 0, 640, 0, 770, WINE), 8, () => { c.beginPath(); c.arc(x, 706, 61, 0, TAU); }); c.lineWidth = 7; c.strokeStyle = GOLD[1]; c.beginPath(); c.arc(x, 706, 45, 0, TAU); c.stroke(); shape(c, ramp(c, 0, 680, 0, 735, GOLD), 5, () => { c.beginPath(); c.arc(x, 706, 19, 0, TAU); }); c.fillStyle = 'rgba(255,205,226,.7)'; c.beginPath(); c.ellipse(x - 25, 673, 17, 7, -.7, 0, TAU); c.fill(); });
  // the seat
  shape(c, ramp(c, 0, 782, 0, 936, ['#ef6d9f', WINE[0], WINE[1], WINE[2]]), 8, () => { c.beginPath(); c.moveTo(226, 800); c.quadraticCurveTo(MID, 770, 804, 800); c.quadraticCurveTo(850, 822, 842, 872); c.quadraticCurveTo(840, 928, 790, 934); c.quadraticCurveTo(MID, 956, 240, 934); c.quadraticCurveTo(190, 928, 188, 872); c.quadraticCurveTo(180, 822, 226, 800); c.closePath(); });
  c.strokeStyle = GOLD[1]; c.lineWidth = 7; c.beginPath(); c.moveTo(196, 902); c.quadraticCurveTo(MID, 930, 834, 902); c.stroke(); c.strokeStyle = 'rgba(255,214,232,.6)'; c.lineWidth = 8; c.beginPath(); c.moveTo(232, 822); c.quadraticCurveTo(300, 800, 380, 796); c.stroke();
}

// ---- the crown, around 0,0 = the middle of its lower rim, about 150 wide
function crown(c) {
  const W = 72, pts = [[-W - 9, -64], [-39, -30], [0, -96], [39, -30], [W + 9, -64]];
  shape(c, ramp(c, -W, 0, W, 0, [GOLD[2], GOLD[1], GOLD[0], GOLD[1], GOLD[2]]), 7, () => { c.beginPath(); c.moveTo(-W, 4); pts.forEach(q => c.lineTo(...q)); c.lineTo(W, 4); c.quadraticCurveTo(0, 24, -W, 4); c.closePath(); });
  c.strokeStyle = 'rgba(130,74,16,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-W + 2, -14); c.quadraticCurveTo(0, 6, W - 2, -14); c.stroke(); for (const [x, y, r] of [[-W - 9, -68, 10], [0, -102, 13], [W + 9, -68, 10]]) { shape(c, ramp(c, x, y - r, x, y + r, ['#ffd9e9', '#ff5b9b']), 5, () => { c.beginPath(); c.arc(x, y, r, 0, TAU); }); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .28, 0, TAU); c.fill(); }
  shape(c, ramp(c, 0, -46, 0, -10, ['#ff9cc5', '#d3226c']), 4, () => heart(c, 0, -32, 15)); for (const x of [-42, 42]) shape(c, '#7fd8ff', 3.5, () => { c.beginPath(); c.arc(x, -4, 6, 0, TAU); }); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-W + 6, -26); c.lineTo(-W + 3, -46); c.stroke();
}

// ---- sunglasses (coordinates of the face). k: 0 to 1, how much they are on; down: 0 on her eyes, 1 low on her nose, so that she looks at you over the rim
function shades(c, k, down, eyes) {
  c.save(); c.globalAlpha = Math.min(1, k * 2.5); c.translate(0, -46 * (1 - k) * (1 - k) + 17 * down); const [a, b] = eyes;
  const lens = (e, m) => { c.beginPath(); c.moveTo(e[0] - m * 23, e[1] - 7); c.bezierCurveTo(e[0] - m * 10, e[1] - 14, e[0] + m * 14, e[1] - 16, e[0] + m * 32, e[1] - 21); c.bezierCurveTo(e[0] + m * 32, e[1] + 2, e[0] + m * 22, e[1] + 20, e[0] + m * 2, e[1] + 19); c.bezierCurveTo(e[0] - m * 15, e[1] + 18, e[0] - m * 24, e[1] + 6, e[0] - m * 23, e[1] - 7); c.closePath(); };
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#170a12'; c.lineWidth = 5; c.beginPath(); c.moveTo(a[0] + 20, a[1] - 5); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 13, b[0] - 20, b[1] - 5); c.stroke();
  for (const [e, m] of [[a, -1], [b, 1]]) { lens(e, m); c.fillStyle = ramp(c, 0, e[1] - 20, 0, e[1] + 20, ['rgba(22,8,18,.97)', 'rgba(58,14,42,.93)', 'rgba(196,52,112,.8)']); c.fill(); c.save(); lens(e, m); c.clip(); c.fillStyle = 'rgba(255,255,255,.34)'; for (const [x, w] of [[-15, 7], [-3, 3]]) { c.beginPath(); c.moveTo(e[0] + x + 9, e[1] - 24); c.lineTo(e[0] + x + 9 + w, e[1] - 24); c.lineTo(e[0] + x - 9 + w, e[1] + 24); c.lineTo(e[0] + x - 9, e[1] + 24); c.fill(); } c.restore(); lens(e, m); c.lineWidth = 3.6; c.strokeStyle = '#170a12'; c.stroke(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,190,218,.75)'; c.beginPath(); c.moveTo(e[0] - m * 16, e[1] - 10.5); c.quadraticCurveTo(e[0] + m * 10, e[1] - 16, e[0] + m * 28, e[1] - 19.5); c.stroke(); }
  c.fillStyle = GOLD[1]; for (const [e, m] of [[a, -1], [b, 1]]) { c.beginPath(); c.arc(e[0] + m * 28, e[1] - 16, 1.9, 0, TAU); c.fill(); } c.restore();
}

// ---- things in her hands, around 0,0 = where she holds them; up is -y
const HAND = {
  yellow: c => card(c, ['#fff27a', '#ffd21f', '#f0ac00']), red: c => card(c, ['#ff7d7d', '#ee2440', '#b80d2e']),
  board: c => { // the clipboard: her rules, all ticked off
    c.rotate(-.06); shape(c, ramp(c, -100, 0, 100, 0, ['#5a1b3d', '#8f2c60', '#5a1b3d']), 7, () => { c.beginPath(); c.roundRect(-102, -262, 204, 276, 16); }); shape(c, '#fffaf4', 3, () => { c.beginPath(); c.roundRect(-86, -236, 172, 236, 5); });
    c.fillStyle = '#c92a68'; c.font = '900 33px "Segoe UI Black","Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.fillText('REGELN', 0, -188, 146); c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 4; i++) { const y = -160 + i * 39; c.lineWidth = 6; c.strokeStyle = '#4a3340'; c.beginPath(); c.moveTo(-34, y + 5); for (let n = 1; n <= 6; n++) c.quadraticCurveTo(-34 + n * 17 - 9, y + 5 + (n % 2 ? -9 : 9), -34 + n * (17 - (i % 3) * 2.4), y + 5); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#8a6478'; c.strokeRect(-72, y - 9, 22, 22); c.lineWidth = 7; c.strokeStyle = '#e0246c'; c.beginPath(); c.moveTo(-69, y); c.lineTo(-61, y + 10); c.lineTo(-43, y - 17); c.stroke(); }
    shape(c, ramp(c, 0, -282, 0, -240, GOLD), 6, () => { c.beginPath(); c.roundRect(-44, -276, 88, 32, 9); }); shape(c, INK, 0, () => { c.beginPath(); c.arc(0, -261, 6, 0, TAU); });
  },
  pen: c => { c.rotate(.5); shape(c, ramp(c, -9, 0, 9, 0, ['#ff9cc5', '#e0246c', '#9b1650']), 5, () => { c.beginPath(); c.roundRect(-8, -78, 16, 104, 7); }); shape(c, GOLD[1], 4, () => { c.beginPath(); c.moveTo(-7, 26); c.lineTo(7, 26); c.lineTo(0, 48); c.closePath(); }); shape(c, '#ff5b9b', 4, () => heart(c, 0, -90, 12)); },
  stamp: c => { // held by its handle, the rubber at the far end
    shape(c, ramp(c, -20, 0, 20, 0, ['#ff9cc5', '#e0246c', '#8a1348']), 6, () => { c.beginPath(); c.arc(0, -30, 27, 0, TAU); }); shape(c, ramp(c, -20, 0, 20, 0, ['#ff9cc5', '#e0246c', '#8a1348']), 6, () => { c.beginPath(); c.moveTo(-13, -14); c.quadraticCurveTo(-9, 24, -24, 52); c.lineTo(24, 52); c.quadraticCurveTo(9, 24, 13, -14); c.closePath(); });
    shape(c, ramp(c, 0, 50, 0, 84, GOLD), 6, () => { c.beginPath(); c.roundRect(-58, 50, 116, 32, 9); }); shape(c, '#3d1226', 5, () => { c.beginPath(); c.roundRect(-52, 82, 104, 14, 4); }); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-9, -40, 8, 5, -.6, 0, TAU); c.fill();
  },
};
function card(c, colors) { c.rotate(.07); shape(c, ramp(c, -50, -170, 60, 10, colors), 7, () => { c.beginPath(); c.roundRect(-52, -158, 104, 160, 13); }); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, -138); c.lineTo(-36, -86); c.stroke(); c.fillStyle = 'rgba(90,20,30,.28)'; heart(c, 0, -82, 25); c.fill(); }

/** the print of her stamp as a picture for the page */
const SPECKS = Array.from({ length: 60 }, (_, i) => { const r = n => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1; return `<circle cx="${(Math.abs(r(1)) * 220).toFixed(1)}" cy="${(Math.abs(r(2)) * 120).toFixed(1)}" r="${(.6 + Math.abs(r(3)) * 2.1).toFixed(1)}"/>`; }).join('');
const print = (a, b, color) => `<svg viewBox="0 0 220 120"><defs><mask id="ink"><rect width="220" height="120" fill="#fff"/><g fill="#000">${SPECKS}</g></mask></defs><g opacity=".92"><rect x="5" y="5" width="210" height="110" rx="17" fill="#fff" opacity=".82"/><g mask="url(#ink)" fill="${color}" stroke="${color}"><rect x="7" y="7" width="206" height="106" rx="15" fill="none" stroke-width="7"/><rect x="17" y="17" width="186" height="86" rx="8" fill="none" stroke-width="2.6"/><g stroke="none" font-family="'Segoe UI Black','Arial Black',Impact,sans-serif" font-weight="900" text-anchor="middle"><text x="110" y="57" font-size="37" textLength="150" lengthAdjust="spacingAndGlyphs">${a}</text><text x="110" y="93" font-size="33" textLength="120" lengthAdjust="spacingAndGlyphs">${b}</text></g></g></g></svg>`;
/** her laptop, seen from behind: the lid leans towards the viewer */
const LAPTOP = [380, 446, 660, 646], RAYS = [30, 26];
function laptop(c) {
  shape(c, ramp(c, 0, 616, 0, 640, ['#6d5565', '#33232e']), 6, () => { c.beginPath(); c.roundRect(396, 616, 248, 20, 8); });
  shape(c, ramp(c, 0, 452, 0, 622, ['#4d3a48', '#35262f', '#2a1d26']), 7, () => { c.beginPath(); c.moveTo(402, 456); c.lineTo(638, 456); c.quadraticCurveTo(650, 456, 649, 468); c.lineTo(641, 612); c.quadraticCurveTo(640, 622, 630, 622); c.lineTo(410, 622); c.quadraticCurveTo(400, 622, 399, 612); c.lineTo(391, 468); c.quadraticCurveTo(390, 456, 402, 456); c.closePath(); });
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#e47494'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(402, 470); c.lineTo(410, 608); c.lineTo(630, 608); c.lineTo(638, 470); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 5; c.beginPath(); c.moveTo(418, 466); c.lineTo(560, 466); c.stroke();
  c.save(); c.translate(520, 538); c.strokeStyle = '#f0825f'; c.lineWidth = 7; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, -5); c.lineTo(0, -RAYS[i % 2]); c.stroke(); } c.restore();
  c.save(); c.translate(604, 584); c.rotate(.2); shape(c, '#ff8ab5', 4, () => heart(c, 0, 0, 14)); c.restore(); c.save(); c.translate(434, 498); c.rotate(-.16); shape(c, '#fff3f7', 4, () => { c.beginPath(); c.moveTo(-15, 12); c.quadraticCurveTo(-19, -4, -14, -16); c.lineTo(-6, -9); c.lineTo(6, -9); c.lineTo(14, -16); c.quadraticCurveTo(19, -4, 15, 12); c.quadraticCurveTo(0, 19, -15, 12); c.closePath(); }); c.fillStyle = '#4a3340'; for (const x of [-6, 6]) { c.beginPath(); c.arc(x, 1, 2.2, 0, TAU); c.fill(); } c.restore();
}
window.Props = { LAPTOP, laptop, THRONE, throne, crown, shades, HAND, print };
})();
