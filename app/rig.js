// 2D figure: every layer is a grid mesh that gets bent each frame. Four painted poses (standing, walking, sitting, arms crossed) share one head and melt into each other.
// Coordinates: figure units. A point of the painted pictures lands at X = 1.125 x - 137.5, Y = 1.125 y - 4.85; the standing figure reaches down to y = FEET.
(() => {
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, bell = x => Math.exp(-x * x), TAU = Math.PI * 2, RAD = Math.PI / 180;
const px = (x, y) => [1.125 * x - 137.5, 1.125 * y - 4.85], wx = (x, y) => px(x - 17, y); // wx: picture of the walking pose
const VIEW = { x: -40, y: -60, w: 1104, h: 1760, seat: 838, feet: 1668, head: 18 }, MID = 515, NECK = [515, 283], UP = 22; // UP: how much higher the upper body is on the seat
const FACE = [402.5, 132.4, 614, 271.9], BELT = [-215, -130, 215, 265], CROWN = [404, -64, 604, 66], HOOK = [590, 617]; // BELT: room for the handcuffs around the place they hang on; HOOK: their place on her waist
const turn = (x, y, cx, cy, a) => { const c = Math.cos(a), n = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * n, cy + dx * n + dy * c]; };
const flip = p => [2 * MID - p[0], p[1]];
// painted arms: shoulder, elbow, wrist and the directions (degrees outwards) of upper arm, forearm and hand
const arm = (S, E, W, H) => { const m = E[0] < MID ? -1 : 1, d = (a, b) => Math.atan2((b[0] - a[0]) * m, b[1] - a[1]) / RAD; return { S, E, W, ua: d(S, E), fa: d(E, W), ha: d(W, H), len: Math.hypot(W[0] - E[0], W[1] - E[1]), ax: [(W[0] - E[0]), (W[1] - E[1])].map((v, i, q) => v / Math.hypot(...q)) }; };
const STAND = [arm(px(462, 305), px(443.4, 537.3), px(399.2, 715.9), px(412, 838)), arm(px(696, 306), px(711.6, 533.3), px(755.8, 711.9), px(743, 834))];
const STRIDE = [arm(wx(452, 292), wx(425, 548), wx(352, 712), wx(350, 826)), arm(wx(722, 306), wx(735, 548), wx(790, 700), wx(785, 812))];
const BARE = [[26, 25], [26, 25], [31, 27.5], [33, 25.5]]; // half the width of the painted upper arms without sleeves where the drawn arm goes on: standing left and right, walking near and far
const TIGHT = { boss: 1 }; // clothes without a skirt
const HIP = [px(500, 700), px(657, 697)], KNEE = [px(496, 985), px(659, 985)], ANKLE = [px(474, 1265), px(681, 1261)];
// legs of the walking pose: near and far leg, brought to the same length
const leg = (H, K, A, z) => { const s = p => [H[0] + (p[0] - H[0]) * z, H[1] + (p[1] - H[1]) * z], k = s(K), a = s(A); return { H, K: k, A: a, z, l1: Math.hypot(k[0] - H[0], k[1] - H[1]), l2: Math.hypot(a[0] - k[0], a[1] - k[1]), t1: Math.atan2(H[0] - k[0], k[1] - H[1]), t2: Math.atan2(k[0] - a[0], a[1] - k[1]) }; };
const LEG = [leg(wx(540, 690), wx(625, 960), wx(690, 1270), .966), leg(wx(660, 700), wx(595, 930), wx(515, 1195), 1.1625)];
const FAR = 56, STEP = 218 + FAR, FRONT = LEG[0].A[0]; // length of a step; where the front foot lands. The far foot walks on its own line, a little further to the front

/** thin plate spline: a smooth map that takes every first point to its second one; returns the shift */
function warp(pairs) {
  const n = pairs.length, N = n + 3, U = d => d < 1e-9 ? 0 : d * Math.log(d), M = Array.from({ length: N }, () => new Float64Array(N + 2)), f = p => [p[0] / 500, p[1] / 500], P = pairs.map(q => f(q[0]));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = U((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2) + (i === j ? 2e-4 : 0); [1, ...P[i]].forEach((v, k) => { M[i][n + k] = M[n + k][i] = v; }); M[i][N] = pairs[i][1][0] - pairs[i][0][0]; M[i][N + 1] = pairs[i][1][1] - pairs[i][0][1]; }
  for (let c = 0; c < N; c++) { let b = c; for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[b][c])) b = r; [M[c], M[b]] = [M[b], M[c]]; for (let r = 0; r < N; r++) if (r !== c) { const k = M[r][c] / M[c][c]; if (k) for (let j = c; j < N + 2; j++) M[r][j] -= k * M[c][j]; } }
  return (x, y) => { const q = f([x, y]), o = [0, 0]; for (const k of [0, 1]) { let v = M[n][N + k] / M[n][n] + q[0] * M[n + 1][N + k] / M[n + 1][n + 1] + q[1] * M[n + 2][N + k] / M[n + 2][n + 2]; for (let i = 0; i < n; i++) v += M[i][N + k] / M[i][i] * U((q[0] - P[i][0]) ** 2 + (q[1] - P[i][1]) ** 2); o[k] = v; } return o; };
}
const both = pairs => [warp(pairs), warp(pairs.map(([a, b]) => [b, a]))];
const list = (map, q) => q.map(([a, b, c, d]) => [px(a, b), map(c, d)]);
const id = (x, y) => [x, y], cross = (x, y) => px(x - 18.5 - (y - 268) * .0081, y - 4 - (y - 268) * .0684); // picture with the crossed arms
const [toWalk, fromWalk] = both(list(wx, [[580, 264, 599, 262], [552, 250, 561, 250], [606, 250, 628, 250], [440, 292, 447, 281], [718, 293, 728, 306], [424, 362, 434, 362], [734, 362, 740, 370], [580, 398, 635, 393], [459, 425, 498, 428], [699, 425, 735, 425], [492, 530, 520, 512], [664, 530, 684, 535], [489, 547, 512, 531], [668, 547, 690, 556], [580, 552, 622, 547], [405, 660, 377, 640], [744, 662, 757, 672], [580, 757, 612, 705], [421, 740, 372, 692], [737, 738, 760, 752], [353, 722, 366, 700], [349, 763, 390, 745], [805, 720, 762, 756], [580, 805, 580, 805]]));
const [toCross, fromCross] = both(list(cross, [[580, 264, 598.5, 268], [552, 250, 569, 252], [606, 250, 625, 252], [440, 292, 449, 284], [718, 293, 737, 312], [424, 362, 444, 338], [734, 362, 745, 378], [580, 398, 605, 388], [459, 425, 490, 400], [699, 425, 713, 425], [388, 440, 405, 411], [768, 440, 778, 446], [489, 547, 495.5, 567.5], [668, 547, 680, 563.5], [580, 552, 595, 577], [492, 530, 503, 553], [664, 530, 675, 555]]).concat(list(px, [[430, 620, 430, 620], [722, 622, 722, 622], [405, 660, 405, 660], [744, 662, 744, 662], [580, 660, 580, 660], [421, 740, 421, 740], [737, 738, 737, 738], [580, 757, 580, 757]])));
const SKIRT = list(id, [[489, 547, 410, 592], [668, 547, 623, 592], [580, 552, 517, 594], [405, 660, 252, 722], [744, 662, 779, 731], [421, 740, 240, 775], [737, 738, 800, 773], [500, 740, 440, 712], [655, 741, 610, 722], [580, 757, 530, 743]]), lift = (q, k) => [q[0], q[1] + UP * k * ss(700, 600, q[1])]; // the waist itself is moved by trunk()
const toSeat = warp(SKIRT.map(([a, b]) => [a, lift(b, 1)])), fromSeat = warp(SKIRT.map(([a, b]) => [b, lift(a, -1)]));
const [backToSeat, backFromSeat] = both(list(id, [[353, 722, 245, 770], [349, 763, 262, 812], [580, 806, 520, 835], [807, 718, 800, 770], [809, 760, 775, 812], [488, 666, 412, 720], [669, 666, 620, 720]]));
const legSeat = [[[500, 689, 430, 740], [500, 812, 462, 790], [495, 990, 465, 880], [470, 1130, 420, 1080], [474, 1265, 395, 1250], [492, 1480, 425, 1474], [450, 1440, 365, 1440]], [[657, 689, 600, 745], [658, 812, 590, 805], [660, 990, 585, 895], [686, 1130, 615, 1110], [681, 1261, 635, 1292], [664, 1480, 597, 1520], [706, 1440, 650, 1480]]].map(q => both(list(id, q)));
const toLine = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y); };
class Spring {
  constructor(k, d) { this.k = k; this.d = d; this.x = 0; this.v = 0; }
  step(target, dt) { this.v += ((target - this.x) * this.k - this.v * this.d) * dt; this.x += this.v * dt; return this.x; }
}
/** one leg in the cycle of a step: q 0 = this foot has just landed in front. [ankle x, ankle height, pitch of the foot] */
function gait(q, len, lift) {
  q = ((q % 1) + 1) % 1; const ST = .6, x = -2 * len * q; if (q < ST) return [x, 24 * lift * ss(.36, .62, q), mix(-7 * RAD * (1 - ss(0, .09, q)), 20 * RAD * lift, ss(.36, .62, q))];
  const u = (q - ST) / (1 - ST), a = -2 * len * ST, m = -2 * len * (1 - ST), u2 = u * u, u3 = u2 * u; // the foot leaves and meets the ground with the speed of the ground
  return [(2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (u3 - u2) * m, lift * (24 * (1 - ss(0, .7, u)) + 60 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 1.3), mix(24 * RAD * lift, -7 * RAD, ss(.12, .85, u))];
}

class Rig {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error('WebGL ist nicht verfügbar');
    // Pose, written by the behaviour code. stand: 1 her feet carry her, 0 the seat. sit, walk, cross: how much of the painted pose shows, 0 to 1
    this.p = { yaw: 0, pitch: 0, roll: 0, lean: 0, lookX: 0, lookY: 0, open: 1, happy: 0, mouth: 0, mouthO: 0, blush: 0, winkL: 0, winkR: 0, grin: 0, laptop: 0, throne: 0, crown: 0, shades: 0, peer: 0, held: ['', ''], tape: 0, strip: 0, mark: 0, cuffs: 0, cuffA: 0, whirl: 0, swing: 0, take: 0, hug: 0, worn: 0, key: -1, win: [0, 0], sly: 0, frown: 0, sad: 0, brow: 0, tongue: 0, eyes: '', legL: 0, legR: 0, kickL: 0, kickR: 0, tilt: 0, squash: 0, breath: 0, wind: 0, bodyY: 0, stand: 0, flare: 0,
      sit: 0, walk: 0, cross: 0, dir: 1, phase: 0, step: 1, run: 0, hipX: 0, hipY: 0, hipR: 0, shrug: 0, slip: 0, feet: [0, 1].map(() => ({ x: 0, y: 0, r: 0, k: 0, sx: 0, sy: 0 })), // feet: shift of the ankle, turn of the foot, sideways bend of the knee, catching up after a landing
      arms: [0, 1].map(() => ({ u: 1.6, e: 12.3, h: -19.9, kind: 'relax', z: 1, rest: 0, art: 1 })) }; // u, e, h: degrees outwards at shoulder, elbow, wrist; z: 0 behind the dress, 1 in front, 2 in front of the face; rest: hands on the seat; art: painted forearm
    this.hair1 = new Spring(62, 7); this.hair2 = new Spring(40, 5); this.hairY = new Spring(95, 8); this.cloth = new Spring(70, 7.5); this.hem = new Spring(110, 9); this.g = { x: 0, y: 0, r: 0, l: 0 }; this.wl = []; this.cuffs = new Cuffs(); this.where = 'belt'; this.gap = [0, 0]; this.late = 0; this.drawn = null; this.outfit = ''; this.had = [0, 0]; this.done = new Set(); this.sets = {}; this.old = []; this.warm = []; this.due = []; this.wipe = null; this.tight = 0; // tight: 1 leggings, 0 skirt
  }
  async load(assets) {
    const img = {};
    await Promise.all(Object.entries(assets).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); img[k] = i; }));
    this.img = img;
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p,uv;attribute float k;uniform vec4 v;uniform vec2 a;varying vec2 t;varying float o;void main(){t=uv;o=mix(a.x,a.y,k);gl_Position=vec4((p.x-v.x)/v.z*2.-1.,1.-(p.y-v.y)/v.w*2.,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 t;varying float o;uniform sampler2D s;uniform float b;uniform vec2 g;void main(){vec4 c=texture2D(s,t,b)*o;float d=(gl_FragCoord.y-g.x)*g.y;gl_FragColor=vec4(mix(c.rgb,vec3(1.,.95,.99)*c.a,g.y>0.?exp(-d*d):0.),c.a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    for (const [k, n] of [['aP', 'p'], ['aUV', 'uv'], ['aK', 'k']]) gl.enableVertexAttribArray(this[k] = gl.getAttribLocation(pr, n));
    this.uV = gl.getUniformLocation(pr, 'v'); this.uA = gl.getUniformLocation(pr, 'a'); this.uB = gl.getUniformLocation(pr, 'b'); this.uG = gl.getUniformLocation(pr, 'g'); gl.uniform1f(this.uB, -.6); gl.uniform4f(this.uV, VIEW.x, VIEW.y, VIEW.w, VIEW.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.fc = document.createElement('canvas'); this.fx = this.fc.getContext('2d'); this.bc = document.createElement('canvas'); this.tc = document.createElement('canvas'); this.kc = document.createElement('canvas');
    const part = (n, nx, ny, fn, o) => Object.assign(this.mesh(img[n], PARTS[n], nx, ny, fn, o), { name: n }), two = f => [0, 1].map(i => f(i, 'LR'[i]));
    const walk = [[toWalk, 'w'], [(x, y) => { const d = toWalk(2 * MID - x, y); return [-d[0], d[1]]; }, 'v']], W = { map: (x, y) => [x - 17 * 1.125, y] }, wleg = i => ({ map: (x, y) => { x -= 17 * 1.125; const l = LEG[i]; return [l.H[0] + (x - l.H[0]) * l.z, l.H[1] + (y - l.H[1]) * l.z]; } }), back = [[fromWalk, 'W']];
    const cb = [px(0, 268)[1], px(0, 575)[1]], C = { map: (x, y) => cross((x + 137.5) / 1.125, (y + 4.85) / 1.125), to: [[fromCross, 'C']] };
    const L = this.L = {
      hairB: part('hairB', 30, 26, (x, y) => this.head(x, y, -.6, .6)),
      back: part('back', 30, 14, (x, y) => this.skirt(x, y), { to: [...walk, [backToSeat, 'o']] }),
      leg: two((i, s) => part('leg' + s, 10, 60, (x, y) => this.standLeg(i, x, y), { to: [[legSeat[i][0], 'o']] })),
      up: two((i, s) => part('up' + s, 8, 16, (x, y) => this.standArm(i, x, y, 0))), cuff: two((i, s) => part('cuff' + s, 8, 5, (x, y) => this.standArm(i, x, y, 0))), low: two((i, s) => part('low' + s, 8, 34, (x, y) => this.standArm(i, x, y, 1))),
      dress: part('dress', 40, 60, (x, y) => this.skirt(x, y), { to: [...walk, [toCross, 'c'], [toSeat, 'o', y => ss(560, 640, y)]], k: y => ss(609, 617, y) }),
      oFore: two((i, s) => part('oFore' + s, 10, 14, (x, y) => this.seat(x, y))), oBack: part('oBack', 36, 14, (x, y) => this.seat(x, y), { to: [[backFromSeat, 'O']] }), oSkirt: part('oSkirt', 40, 22, (x, y) => this.seat(x, y), { to: [[fromSeat, 'O']] }),
      oLegs: part('oLegs', 40, 56, (x, y) => this.seat(x, y), { to: [[(x, y) => { const k = ss(505, 535, x + (y > 900 ? -(y - 900) * .02 : 0)), a = legSeat[0][1](x, y), b = legSeat[1][1](x, y); return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }, 'O']], skip: (x, y) => y >= 960 && Math.abs(x - 520) < 6 }), // the empty gap between the legs would smear when they swing
      cTop: part('cTop', 36, 36, (x, y) => this.skirt(x, y), C),
      wBack: part('wBack', 28, 14, (x, y) => this.walkSkirt(x, y), { ...W, to: back }), wLeg: two((i, s) => part('wLeg' + 'AB'[i], 10, 60, (x, y) => this.walkLeg(i, x, y), wleg(i))), wDress: part('wDress', 36, 48, (x, y) => this.walkSkirt(x, y), { ...W, to: back }),
      wUp: two((i, s) => part('wUp' + s, 8, 16, (x, y) => this.walkArm(i, x, y, 0), W)), wLow: two((i, s) => part('wLow' + s, 10, 34, (x, y) => this.walkArm(i, x, y, 1), W)), wCuff: part('wCuffR', 8, 6, (x, y) => this.walkArm(1, x, y, 0), W),
      arm: two(i => { const c = document.createElement('canvas'), b = i ? [330, 0, 1064, 930] : [-40, 0, 700, 930]; return Object.assign(this.mesh(c, b, 1, 1, (x, y) => this.whole(x, y)), { box: b }); }),
      face: part('face', 18, 20, (x, y) => this.head(x, y, 1, 0)), hair: part('hairF', 44, 40, (x, y) => this.head(x, y, 1.12, 1)),
      throne: this.mesh(this.tc, Props.THRONE, 2, 2, (x, y) => { const k = this.p.throne, z = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; return [MID + (x - MID) * mix(.55, 1, Math.min(1, k * 1.6)), VIEW.feet - (VIEW.feet - y) * z]; }), // it pops up out of the floor
      crown: this.mesh(this.kc, CROWN, 4, 4, (x, y) => { const k = 1 - this.p.crown; return this.head(x, y - 130 * k * k, 1.25, 0); }),
      laptop: this.mesh(this.pc = document.createElement('canvas'), Props.LAPTOP, 6, 4, (x, y) => { const k = this.p.laptop, z = k < 1 ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : 1, q = this.trunk(MID + (x - MID) * z, 628 + (y - 610) * z + (1 - k) * 26); return this.whole(...q); }), // she holds it in front of her
      belt: this.mesh(this.bc, BELT, 1, 1, (x, y) => [x + this.hang[0], y + this.hang[1]]),
      features: this.features = this.mesh(this.fc, FACE, 14, 10, (x, y) => this.head(x, y, 1.05, 0)),
    };
    this.quad = this.mesh(null, [VIEW.x, VIEW.y, VIEW.x + VIEW.w, VIEW.y + VIEW.h], 1, 1, id); this.fbo = gl.createFramebuffer();
    this.layers = Object.values(L).flat(); this.hands = [new Arm.Hand(), new Arm.Hand()]; this.line = []; this.shrink(); this.stage(); this.hits = { '': this.buildHit() }; this.hit = this.hits['']; this.prepare('boss').then(() => this.prepare('claude'));
  }
  /** map: where a point of the picture belongs; to: shifts towards other poses; k: 0 to 1, which of two opacities counts at this height */
  mesh(src, box, nx, ny, fn, { map = id, to = [], k = () => 0, skip } = {}) {
    const gl = this.gl, rest = [], uv = [], idx = [], ka = [], at = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = box[0] + (box[2] - box[0]) * i / nx, y = box[1] + (box[3] - box[1]) * j / ny, q = map(x, y); rest.push(...q); uv.push(i / nx, j / ny); ka.push(k(q[1])); at.push([x, y]); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (skip?.((at[a][0] + at[a + 1][0]) / 2, at[a][1])) continue; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    const tex = this.texture(src);
    const shifts = to.map(([f, key, part]) => { const d = new Float32Array(rest.length); for (let i = 0; i < rest.length; i += 2) { const q = f(rest[i], rest[i + 1]), w = part ? part(rest[i + 1]) : 1; d[i] = q[0] * w; d[i + 1] = q[1] * w; } return [d, key]; });
    const m = { rest, fn, tex, src, shifts, n: idx.length, pos: new Float32Array(rest.length), pb: gl.createBuffer(), ub: buf(gl.ARRAY_BUFFER, new Float32Array(uv)), kb: buf(gl.ARRAY_BUFFER, new Float32Array(ka)), ib: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx)) };
    m.live = !src || src instanceof HTMLCanvasElement; if (!m.live) this.upload(m);
    return m;
  }
  texture(src) {
    const gl = this.gl, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [n, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, src && !(src instanceof HTMLCanvasElement) ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    return tex;
  }
  // ---- clothes: every layer can have further pictures, exactly as big as the first one. It is made ready in the background, so changing takes no time
  prepare(name) {
    const all = window.WEAR?.[name]; if (!all) return Promise.resolve(); return this.sets[name] ??= (async () => {
      for (const l of this.layers) if (all[l.name]) { const i = new Image(); i.src = all[l.name]; await i.decode(); l.wear ??= { '': { src: l.src, tex: l.tex } }; l.wear[name] = { src: i, tex: this.texture(i) }; this.old.push(l.wear[name]); if (all[l.name + 'M']) { const j = new Image(); j.src = all[l.name + 'M']; await j.decode(); this.old.push(l.wear[name].alt = { src: j, tex: this.texture(j) }); } } // alt: the same with mirror writing, so words can be read when she walks to the other side
      this.due.push(name);
    })();
  }
  async ready(name) { await this.prepare(name); for (const q of this.old.splice(0)) this.upload(q); this.hits[name] ??= this.buildHit(name); }
  /** a little work for every picture, so nothing is left to do at the moment she changes or walks for the first time */
  ahead() { if (this.old.length) this.upload(this.old.pop()); else if (this.due.length && !this.warm.length) { const n = this.due.pop(); this.hits[n] ??= this.buildHit(n); } }
  /** the graphics card fetches a picture only when it is drawn: one triangle behind a scissor of one pixel, fully transparent */
  touch() { const gl = this.gl, m = this.warm.pop(); if (!m) return; gl.uniform2f(this.uA, 0, 0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); gl.disable(gl.SCISSOR_TEST); }
  /** while she changes: k 0 (below her feet) to 1 (above her head) says how far the line of light has come. Below it she already wears the other set */
  change(name, k) { if (this.wipe?.to !== name) this.wipe = { to: name, small: this.sleeves(name) }; this.wipe.k = k; const z = ss(.4, .6, k); this.tight = mix(TIGHT[this.outfit] || 0, TIGHT[name] || 0, z); }
  wear(name) { this.wipe = null; this.outfit = name; this.tight = TIGHT[name] || 0; for (const l of this.layers) if (l.wear) { const q = l.wear[name] || l.wear['']; l.src = q.src; l.tex = q.tex; l.alt = q.alt; } this.small = this.sleeves(name); this.hit = this.hits[name] || this.hits['']; }
  // textures are scaled to the display size first, so thin lines don't shimmer
  upload(m) {
    const gl = this.gl; let s = m.src;
    if (!m.live) {
      const k = clamp(this.canvas.height / VIEW.h / 1.78 * 1.4, .25, 1);
      if (k < 1) { let z = 1; while (z * .5 > k) z *= .5; for (const q of z < 1 ? [z, k] : [k]) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(m.src.width * q)); c.height = Math.max(1, Math.round(m.src.height * q)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); s = c; } }
    }
    gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); if (!m.live) { gl.generateMipmap(gl.TEXTURE_2D); this.warm.push(m); }
  }
  stage() { const gl = this.gl; if (!this.quad) return; gl.bindTexture(gl.TEXTURE_2D, this.quad.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.quad.tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  resize(w, h) {
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w; this.canvas.height = h; this.gl.viewport(0, 0, w, h);
    if (this.layers) { this.old = []; for (const l of this.layers) if (!l.live) { this.upload(l); for (const k in l.wear) { if (l.wear[k].tex !== l.tex) this.old.push(l.wear[k]); if (l.wear[k].alt) this.old.push(l.wear[k].alt); } } } // old: textures that still have the wrong size
    this.stage(); this.shrink();
  }
  shrink() { // everything that is drawn live, in display size
    if (!this.img) return; const z = this.fz = clamp(this.canvas.height / VIEW.h * 2, .5, 4); this.fc.width = Math.round((FACE[2] - FACE[0]) * z); this.fc.height = Math.round((FACE[3] - FACE[1]) * z);
    this.small = this.sleeves(this.outfit);
    const once = (c, b, f) => { const k = clamp(this.canvas.height / VIEW.h * 1.25, .3, 2); c.width = Math.ceil((b[2] - b[0]) * k); c.height = Math.ceil((b[3] - b[1]) * k); const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k); f(x); this.done.add(c); }; // the throne and the crown are painted once, when they are needed
    this.done = new Set(); this.make = { laptop: () => once(this.pc, Props.LAPTOP, Props.laptop), throne: () => once(this.tc, Props.THRONE, Props.throne), crown: () => once(this.kc, CROWN, x => { x.translate(500, 42); x.rotate(-.1); x.scale(.86, .86); Props.crown(x); }) };
  }
  /** paints the laptop, the throne or the crown, if that has not been done in this size */
  need(k) { const l = this.L[k]; if (!this.done.has(l.src)) { this.make[k](); this.upload(l); } return l; }
  sleeves(name) { // the ends of both sleeves, small, for the arms that are drawn live
    const k = clamp(this.canvas.height / VIEW.h * 1.25 / 1.78 * 1.2, .2, 1); return ['cuffL', 'cuffR'].map((n, i) => { const l = this.L?.cuff[i], s = l?.wear?.[name]?.src || l?.src || this.img[n], d = document.createElement('canvas'); d.width = Math.round(s.width * k); d.height = Math.round(s.height * k); const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, d.width, d.height); return d; });
  }

  // ---- deformers -----------------------------------------------------------
  whole(x, y) { // squash and tilt of the complete figure; she hangs from the hand that holds her, or stands on her feet
    const p = this.p, s = 1 + p.squash, cy = mix(VIEW.feet, 840, this.m.o), py = p.pivot ?? cy;
    x = MID + (x - MID) / Math.sqrt(s); y = cy + (y - cy) * s;
    if (p.tilt) [x, y] = turn(x, y, MID, py, p.tilt);
    return [x + p.slip, y + p.bodyY];
  }
  trunk(x, y) { // breathing, the bend above the waist, the hips
    const p = this.p, g = this.g, up = ss(700, 330, y);
    x += (x - MID) * bell((y - 440) / 105) * p.breath * .007; y -= p.breath * 3 * ss(640, 420, y) + p.shrug * 13 * ss(470, 330, y) * ss(20, 110, Math.abs(x - MID));
    [x, y] = turn(x, y, MID, 640, (p.lean * .06 + g.l - (p.hipR + g.r) * 1.25) * up); [x, y] = turn(x, y, MID, 700, p.hipR + g.r);
    return [x + p.hipX + g.x, y + p.hipY + g.y - UP * this.m.o * ss(690, 610, y)];
  }
  skirt(x, y) { // standing: dress, bow and the back of the skirt. In leggings nothing swings, the hips go with the legs
    const p = this.p, t = this.t, c = this.cloth.x, v = this.hem.x, n = this.tight, d = ss(625, 840, y) * (1 - n), dx = x - MID, a = n && y > 690 ? ss(690, 782, y) * n : 0, l = a && this.standLeg(0, x, y), r = a && this.standLeg(1, x, y);
    x += ss(480, 575, y) * ss(612, 585, y) * bell(dx / 60) * (c * 8 + Math.sin(t * 1.7) * 1.5) + ss(300, 352, y) * ss(374, 356, y) * bell(dx / 30) * (c * 5 + Math.sin(t * 2.1) * .8);
    x += d * (c * 17 + Math.sin(t * 1.3 + y * .012) * 1.4 + dx * p.flare * .13); y += d * (Math.sin(t * 1.5 + x * .02) * 1.2 + v * 9 * (.4 + Math.abs(dx) / 260) - p.flare * Math.abs(dx) * .1);
    const q = this.whole(...this.trunk(x, y)); if (!a) return q; const k = ss(-40, 40, dx); return [mix(q[0], mix(l[0], r[0], k), a), mix(q[1], mix(l[1], r[1], k), a)];
  }
  standLeg(i, x, y) { // hip, knee and ankle are moved, the leg follows in between
    const p = this.p, f = p.feet[i], w = this.m.w, H = HIP[i], A = ANKLE[i], K = KNEE[i], v = clamp((y - H[1]) / (A[1] - H[1]), 0, 1), h = this.trunk(...H), t = this.foot[i], fx = mix(f.x + f.sx, t[0] - A[0], w), fy = mix(f.y + f.sy, t[1] - A[1], w), low = ss(A[1] - 26, A[1] + 40, y), o = 1 - this.m.o; // sitting: only the painted legs move
    if (f.r && low) [x, y] = turn(x, y, A[0], A[1], f.r * low * (1 - w)); const hx = h[0] - H[0], hy = h[1] - H[1]; let X = hx * (1 - v) + fx * v + f.k * Math.sin(Math.PI * v ** .92) * (1 - w), Y = hy * (1 - v) + fy * v;
    if (w) { // walking begins or ends: the same knee as in the walking pose
      const q = this.wl[this.p.dir > 0 ? i : 1 - i].at, k = ss(0, .3, w), c = (K[1] - H[1]) / (A[1] - H[1]), r = .1, z = v < c - r ? 0 : v > c + r ? v - c : (v - c + r) ** 2 / (4 * r), m = (a, b, e) => a + (b - a) / c * v + ((e - b) / (1 - c) - (b - a) / c) * z; X = mix(X, m(hx, q[0] - K[0], fx), k); Y = mix(Y, m(hy, q[1] - K[1], fy), k);
    }
    return this.whole(x + X * o, y + Y * o);
  }
  seat(x, y) { // sitting on an edge
    const p = this.p, t = this.t, c = this.cloth.x, fr = ss(690, 760, y) * ss(850, 800, y) * (bell((x - 320) / 45) + bell((x - 725) / 45)) * (1 - this.tight); let X = x, Y = y;
    Y += fr * (Math.sin(t * 1.5 + x * .01) * 1.8 - Math.abs(c) * 4 + this.hem.x * 6); X += fr * c * 4;
    if (y > 870) { // lower legs: swing sideways (leg) and towards the viewer (kick)
      const L = x < 520, a = (L ? p.legL : p.legR) * ss(870, 1080, y), k = L ? p.kickL : p.kickR, dy = y - 880, dx = x - (L ? 455 : 585), foot = ss(1200, 1330, y), s = 1 - k * .09 * ss(870, 1000, y);
      X += -Math.sin(a) * dy + dx * k * .05 * ss(900, 1300, y); Y += dy * (s * Math.cos(a) - 1) + dx * Math.sin(a) * .8 + foot * k * (y - 1330) * .1;
    }
    const w = ss(700, 600, y), q = w ? this.trunk(X, Y + UP * w) : [X, Y]; return this.whole(mix(X, q[0], w), mix(Y, q[1], w));
  }
  // ---- arms: A.u, A.e, A.h are directions, so every painted arm knows how far it has to turn
  limb(d, i, x, y, low, m, up = 1) {
    const A = this.p.arms[i], u = A.u + 3 - d.ua, f = A.u + A.e - d.fa, h = f + d.fa + A.h - d.ha, s = -m * RAD;
    if (low) { const a = (x - d.W[0]) * d.ax[0] + (y - d.W[1]) * d.ax[1], b = (x - d.E[0]) * d.ax[0] + (y - d.E[1]) * d.ax[1]; if (a > -20) [x, y] = turn(x, y, ...d.W, (h - f) * s * ss(-20, 26, a)); if (b > -34) [x, y] = turn(x, y, ...d.E, (f - u) * s * ss(-34, 34, b)); }
    const q = ss(15, 95, A.u) * up, [X, Y] = turn(x, d.S[1] + (y - d.S[1]) * (A.up ?? 1), ...d.S, u * s); return [X - m * q * 10, Y - q * 14];
  }
  shoulder(i) { const m = this.m, S = STAND[i].S, q = this.trunk(...S), dir = this.p.dir, W = STRIDE[dir > 0 ? i : 1 - i].S, z = this.trunk(...(dir > 0 ? W : flip(W))), c = m.c ? toCross(...S) : [0, 0]; return [mix(q[0] + c[0] * m.c, z[0], m.w) - S[0], mix(q[1] + c[1] * m.c, z[1], m.w) - S[1]]; }
  joint(i, x, y, low = 0) { const q = this.limb(STAND[i], i, x, y, low, i ? 1 : -1), d = this.sh[i]; return [q[0] + d[0], q[1] + d[1]]; }
  standArm(i, x, y, low) { return this.whole(...this.joint(i, x, y, low)); }
  walkArm(n, x, y, low) { // n: 0 the near arm, 1 the far one
    const dir = this.p.dir, i = dir > 0 ? n : 1 - n, S = STRIDE[n].S, q = this.limb(STRIDE[n], i, x, y, low, n ? 1 : -1), r = dir > 0 ? q : flip(q), T = STAND[i].S, s = dir > 0 ? S : flip(S), d = this.sh[i]; return this.whole(r[0] - s[0] + T[0] + d[0], r[1] - s[1] + T[1] + d[1]);
  }
  /** shoulder, elbow and wrist of an arm, directions of forearm and hand */
  reach(i) {
    const A = this.p.arms[i], d = STAND[i], m = i ? 1 : -1, S = this.joint(i, ...d.S), E = this.joint(i, ...d.E), al = (A.u + A.e) * RAD, hd = al + A.h * RAD;
    const dir = m * Math.sin(al), room = (dir > 0 ? VIEW.x + VIEW.w - 8 - E[0] : E[0] - VIEW.x - 8) / Math.max(.2, Math.abs(dir)) - 104; // never beyond the edge of her window
    const len = Math.min(d.len * (A.len ?? 1) * (1 - (A.dip || 0)), Math.max(90, room)); return { m, S, E, al, hd, len, W: [E[0] + m * Math.sin(al) * len, E[1] + Math.cos(al) * len] };
  }
  /** a point of the hand: x towards the thumb, y towards the fingers */
  palm({ m, W, hd }, i, x, y) { const X = -m * x * this.hands[i].side, g = -m * hd; return [W[0] + X * Math.cos(g) - y * Math.sin(g), W[1] + X * Math.sin(g) + y * Math.cos(g)]; }
  // ---- the handcuffs: on her belt, in her hand, on her head (cap), around her own wrists. In the air and on the mouse they belong to tie.js. They swing in the space of the desktop (win: where her window is), so they feel when she walks, jumps or is carried
  cuffStep(dt) {
    const p = this.p, H = this.cuffs; if (p.cuffs < .02) { H.q = null; this.where = 'belt'; this.gap = [0, 0]; return; }
    const r = this.reach(1), finger = this.palm(r, 1, 18, 80), belt = this.trunk(HOOK[0] + 8 * this.m.w * p.dir, HOOK[1]), out = q => { const w = this.whole(...q); return [w[0] + p.win[0], w[1] + p.win[1]]; }, far = Math.hypot(finger[0] - belt[0], finger[1] - belt[1]), was = this.where;
    if (p.hug > .02) { const f = this.palm(r, 1, 4, 46); finger[0] = mix(finger[0], f[0], p.hug); finger[1] = mix(finger[1], f[1] - 56, p.hug); }
    const shift = q => { const w = this.whole(...q); return [w[0] - q[0], w[1] - q[1]]; };
    if (p.worn) { // oh no: around her own wrists
      const w = [0, 1].map(i => { const q = i ? r : this.reach(0), x = q.m * Math.sin(q.al), y = Math.cos(q.al), l = Math.hypot(x, y, .42); return { at: out([q.W[0] - x * 8, q.W[1] - y * 8]), n: [x / l, y / l, .42 / l] }; });
      if (was !== 'wrists') { if (!H.q) H.rest(w[0].at); this.where = 'wrists'; this.shut = 0; this.gap = [H.at[0] - w[0].at[0], H.at[1] - w[0].at[1]]; } const e = Math.exp(-24 * dt); this.gap = this.gap.map(v => v * e); w[0].at = [w[0].at[0] + this.gap[0], w[0].at[1] + this.gap[1]];
      this.shut = clamp(this.shut + (p.worn > 1 ? dt : -dt) / .12, 0, 1); H.wear(dt, w[0], w[1], this.shut); const z = shift(r.W); this.spot = [H.at[0] - p.win[0] - z[0], H.at[1] - p.win[1] - z[1]]; return;
    }
    if (was === 'wrists') { const to = out(p.take ? finger : belt); this.where = p.take ? 'hand' : 'belt'; this.gap = [H.at[0] - to[0], H.at[1] - to[1]]; }
    this.late = was === 'cap' || !!p.take === (this.where !== 'belt') ? 0 : this.late + dt; if (this.late && (far < 34 || this.late > .34)) { this.where = p.take ? 'hand' : 'belt'; this.late = 0; if (H.q) { const to = out(p.take ? finger : belt); this.gap = [H.at[0] - to[0], H.at[1] - to[1]]; } } // she takes them when her finger is there
    if (was === 'cap' && p.take) { const to = out(finger); this.where = 'hand'; this.gap = [H.at[0] - to[0], H.at[1] - to[1]]; }
    const e = Math.exp(-(/cap|wrists/.test(was) ? 9 : 17) * dt); this.gap = this.gap.map(v => Math.abs(v) < .3 ? 0 : v * e); const top = this.top();
    if (this.where === 'cap') { if (!H.q) H.plop([top[0] + p.win[0], top[1] + p.win[1]]); H.drape(dt, [top[0] + p.win[0], top[1] + p.win[1]], p.roll + this.nk[2] + p.tilt); this.hang = [H.at[0] - p.win[0], H.at[1] - p.win[1]]; }
    else {
      const hand = this.where === 'hand', q = hand ? finger : belt, O = [q[0] + this.gap[0], q[1] + this.gap[1]], w = this.whole(...O); if (hand) this.spot = O; this.hang = w;
      H.step(dt, [w[0] + p.win[0], w[1] + p.win[1]], hand ? { elbow: out(r.E), turn: p.whirl, swing: p.swing, hold: p.hug > .02 ? [.12, .99, 0] : null, walls: [VIEW.x + p.win[0], VIEW.x + VIEW.w + p.win[0]] } : {}); p.cuffA = H.angle;
    }
    if (this.where !== 'hand') this.paintBelt();
  }
  /** they are with her again: in her hand, on her head or around her wrists */
  give(to) { this.p.cuffs = 1; this.where = to === 'wrists' ? 'belt' : to; this.p.worn = to === 'wrists' ? 2 : 0; this.gap = [0, 0]; this.cuffs.q = null; this.late = 0; }
  // places on the picture: where they hang, the finger for them, her wrists, the top of her head
  anchor() { return this.where === 'hand' ? this.whole(...this.spot) : this.hang || this.finger(); }
  finger() { return this.whole(...this.palm(this.reach(1), 1, 18, 80)); }
  wrist(i) { return this.whole(...this.reach(i).W); }
  top() { return this.head(514, 21, 1.25, 0); }
  /** something brushes past with this speed: they swing. Returns whether it touched them */
  brush(X, Y, vx, vy) { const H = this.cuffs; if (!H.q || this.p.cuffs < .5) return false; if (this.where !== 'hand') return H.push(X, Y, vx, vy, this.hang); const w = this.whole(...this.spot); return H.push(X, Y, vx, vy, w); }
  paintBelt() { // painted again only when they have moved
    const H = this.cuffs, k = clamp(this.canvas.height / VIEW.h * 1.25, .3, 2), c = this.bc, w = Math.ceil((BELT[2] - BELT[0]) * k), h = Math.ceil((BELT[3] - BELT[1]) * k), now = [k, this.where === 'cap' ? 1 : 0, ...H.q.flatMap(q => [q[0] - H.at[0], q[1] - H.at[1], q[2]]), ...H.t.flat().map(v => v * 30)];
    if (this.drawn && now.every((v, i) => Math.abs(v - this.drawn[i]) < .4)) return; this.drawn = now; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, -BELT[0] * k, -BELT[1] * k); H.draw(x, k, 1, false, [0, 0]); if (this.where === 'belt') Cuffs.hook(x); H.draw(x, k, 1, true, [0, 0]); this.upload(this.L.belt);
  }
  /** the middle of both cuffs on the picture, if she has them */
  cuffSpots() { const H = this.cuffs; if (this.p.cuffs < .5 || !H.q) return []; return /hand|wrists/.test(this.where) ? H.spots(this.spot).map(q => this.whole(...q)) : H.spots(this.hang); }
  /** paints an arm into its own small picture, in display resolution */
  paintArm(i, paint = true) {
    const A = this.p.arms[i], l = this.L.arm[i], c = l.src, k = this.armK = clamp(this.canvas.height / VIEW.h * 1.25, .3, 2), b = l.box, x = c.getContext('2d'), d = STAND[i], r = this.reach(i), { m, S, E, al, hd, len } = r; let { W } = r;
    if (paint) {
      const w = Math.ceil((b[2] - b[0]) * k), h = Math.ceil((b[3] - b[1]) * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k); x.imageSmoothingQuality = 'high'; const z = this.wipe, next = z && this.whole(...E)[1] > VIEW.y + VIEW.h * (1 - z.k), sleeve = (next ? z.small : this.small)[i], g = BARE[2 + (this.p.dir > 0 ? i : 1 - i)], has = next ? z.to : this.outfit, bare = has === 'boss' ? BARE[i].map((v, n) => mix(v, g[n], this.m.w)) : null, q = PARTS['cuff' + 'LR'[i]], cuffs = i && this.p.cuffs > .02 && this.where === 'hand', H = this.cuffs, hug = this.p.hug > .5, worn = this.where === 'wrists' && this.p.cuffs > .02, two = i && worn && this.shut > .5;
      if (worn && !i) H.draw(x, k, this.p.cuffs, false, this.spot, 'one'); if (two) H.draw(x, k, this.p.cuffs, false, this.spot, 'two');
      if (this.p.strip) this.paintStrip(x, r, i); if (this.p.held[i]) this.paintHeld(x, r, i); else this.had[i] = 0; if (cuffs) { H.draw(x, k, this.p.cuffs, false, this.spot); if (hug) H.draw(x, k, this.p.cuffs, true, this.spot, 'ring'); }
      ({ W } = Arm.draw(x, { S, E, m, a: al, bend: A.u + A.e - A.u - 3, len, wrist: A.h * RAD, hand: this.hands[i], lw: Math.max(1.45, .85 / k), bare, long: has === 'claude' ? { stripe: (this.m.w > .5 && this.p.dir < 0 ? 1 - i : i) === 1 } : null }, c => { c.save(); c.translate(...S); c.rotate(-m * (A.u + 3 - d.ua) * RAD); c.scale(1, A.up ?? 1); c.translate(-d.S[0], -d.S[1]); c.drawImage(sleeve, q[0], q[1], q[2] - q[0], q[3] - q[1]); c.restore(); }));
      if (cuffs) H.draw(x, k, this.p.cuffs, true, this.spot, hug ? 'rest' : '');
      if (worn && !i) H.draw(x, k, this.p.cuffs, true, this.spot, 'one'); if (two) H.draw(x, k, this.p.cuffs, true, this.spot, 'two'); else if (i && worn) for (const f of [false, true]) H.draw(x, k, this.p.cuffs, f, this.spot, 'rest');
      if (this.p.key === i && this.hands[i].side < -.3) this.paintKey(x, r, i);
      this.upload(l);
    }
    this.line[i] = [[(S[0] + E[0]) / 2, (S[1] + E[1]) / 2], E, [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2], W, [W[0] + m * Math.sin(hd) * 60, W[1] + Math.cos(hd) * 60]].map(q => this.whole(...q));
  }
  paintStrip(c, r, i) { // the tape in her hands: 1 pulled tight between both of them, 2 hanging from the hand that has torn it off, 3 falling down
    const p = this.p; c.save();
    if (p.strip === 1 && !i) { const a = this.palm(r, 0, 2, 58), b = this.palm(this.reach(1), 1, 2, 58), d = [b[0] - a[0], b[1] - a[1]]; c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.rotate(Math.atan2(d[1], d[0])); Face.strip(c, Math.max(20, Math.hypot(...d) + 30), 30); }
    if (p.strip > 1 && i) { const last = this.flap, a = p.strip > 2 && last?.a || this.palm(r, 1, 2, 74), v = p.arms[1], s = this.flap ??= { x: 0, v: 0, e: v.e, y: 0, fall: 0 }; s.a = a; if (p.strip > 2) { s.fall += 5200 * this.dt; s.y += s.fall * this.dt; } for (let n = 0, h = Math.min(this.dt, .1) / 4; n < 4; n++) { s.v += (-s.x * 70 - s.v * 7 - (v.e - s.e) / Math.max(this.dt, .008) * .02) * h; s.x += s.v * h; } s.e = v.e; c.translate(a[0], a[1] + s.y); c.rotate(Math.PI / 2 + clamp(s.x, -1.1, 1.1) + s.y * .0035); c.translate(33, 0); Face.strip(c, 74, 28, Math.sin(this.t * 9) * 3); } else if (i) this.flap = null;
    c.restore();
  }
  paintHeld(c, r, i) { // a card, the stamp, the clipboard or the pen: behind her fingers
    const k = this.had[i] = Math.min(1, this.had[i] + this.dt / .16), name = this.p.held[i], [x, y] = this.palm(r, i, 3, name === 'board' ? 62 : 44); c.save(); c.translate(x, y); c.rotate(name === 'pen' ? -r.m * .1 : name === 'stamp' ? r.m * (.5 - .5 * Math.min(1, Math.max(0, Math.cos(r.al) + .4))) : r.m * clamp(Math.PI - r.hd, -.5, .5) * (name === 'board' ? 0 : .8)); const z = k * (1 + .5 * (1 - k)); c.scale(z, z); Props.HAND[name](c); c.restore();
  }
  paintKey(c, r, i) { // a little golden key with a heart, lying in her palm
    const [x, y] = this.palm(r, i, 1, 40), k = this.keyed = Math.min(1, (this.keyT === i ? this.keyed || 0 : 0) + this.dt / .18); this.keyT = i; c.save(); c.translate(x, y); c.rotate(-r.m * r.hd + .55); c.scale(k * 1.25, k * 1.25); c.lineCap = c.lineJoin = 'round';
    const heart = () => { c.beginPath(); c.moveTo(0, 13); c.bezierCurveTo(-22, -1, -15, -20, 0, -9); c.bezierCurveTo(15, -20, 22, -1, 0, 13); c.closePath(); }, shaft = () => { c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 46); c.moveTo(0, 36); c.lineTo(10, 36); c.moveTo(0, 45); c.lineTo(12, 45); };
    c.translate(0, -16); for (const [w, color] of [[10.5, '#6b4310'], [5.6, '#ffcf4d']]) { c.strokeStyle = color; c.lineWidth = w; shaft(); c.stroke(); heart(); c.stroke(); } c.strokeStyle = '#fff3c4'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9, -5); c.quadraticCurveTo(-9, -11, -4, -10); c.moveTo(-1.2, 18); c.lineTo(-1.2, 32); c.stroke(); c.restore();
  }
  // ---- walking
  stride() { // where hips and feet are in this moment of the step
    const p = this.p, w = this.m.w, dir = p.dir, q = p.phase * TAU, len = STEP * p.step, g = this.g, r = p.run, k = Math.min(1, p.step);
    g.x = w * dir * (Math.sin(q + .5) * 5 * k + 4); g.y = w * (mix(1, 12, r) - (1 - Math.cos(q * 2 - .3)) * mix(6, 12, r) * k); g.r = w * dir * Math.cos(q + .35) * .018 * k; g.l = w * dir * (mix(.012, .085, r) + Math.sin(q * 2) * .006);
    this.foot = [0, 1].map(i => { const n = dir > 0 ? i : 1 - i, l = LEG[n], a = dir > 0 ? ANKLE[i] : flip(ANKLE[i]), [x, y] = gait(p.phase + n * .5, len, mix(.85, 1.5, r) * (.35 + .65 * k)), f = [mix(a[0], mix(505, FRONT + n * FAR, k) + x, w), mix(a[1], l.A[1] - y, w)]; return dir > 0 ? f : flip(f); });
    this.wl = LEG.map((l, n) => { // two bones from the hip to the foot
      const i = dir > 0 ? n : 1 - n, s = p2 => dir > 0 ? p2 : flip(p2), H0 = s(this.trunk(...s(l.H))), Hs = s(this.trunk(...HIP[i])), H = [mix(Hs[0], H0[0], w), mix(Hs[1], H0[1], w)], [x, y, pitch] = gait(p.phase + n * .5, len, mix(.85, 1.5, r) * (.35 + .65 * k)), a = s(ANKLE[i]);
      const T = [mix(a[0], mix(505, FRONT + n * FAR, k) + x, w), mix(a[1] + l.A[1] - s(ANKLE[i])[1], l.A[1] - y, w)], dx = T[0] - H[0], dy = T[1] - H[1], z = mix(clamp((Math.hypot(s(ANKLE[i])[0] - Hs[0], ANKLE[i][1] - Hs[1]) + .5) / (l.l1 + l.l2), .9, 1.04), 1, w), l1 = l.l1 * z, l2 = l.l2 * z, full = l1 + l2, soft = mix(.5, 7, w); let d = Math.hypot(dx, dy); if (d > full - soft) d = full - soft * Math.exp(-(d - full + soft) / soft);
      const base = Math.atan2(-dx, dy), c1 = clamp((l1 ** 2 + d * d - l2 ** 2) / (2 * l1 * d), -1, 1), c2 = clamp((l2 ** 2 + d * d - l1 ** 2) / (2 * l2 * d), -1, 1), t1 = base - Math.acos(c1), t2 = base + Math.acos(c2); // the knee points where she goes
      return { H, z, at: s([H[0] - Math.sin(t1) * l1, H[1] + Math.cos(t1) * l1]), h: t1 - l.t1, k: t2 - l.t2 - (t1 - l.t1), f: pitch * w * (n ? .3 : 1) - (t2 - l.t2) };
    });
  }
  walkLeg(n, x, y) {
    const l = LEG[n], o = this.wl[n], ax = (P, Q) => { const d = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return (x - Q[0]) * (Q[0] - P[0]) / d + (y - Q[1]) * (Q[1] - P[1]) / d; };
    const a = ax(l.K, l.A), b = ax(l.H, l.K); if (a > -24) [x, y] = turn(x, y, ...l.A, o.f * ss(-24, 46, a)); if (b > -62) [x, y] = turn(x, y, ...l.K, o.k * ss(-62, 62, b));
    [x, y] = turn(x, y, ...l.H, o.h); x = o.H[0] + (x - l.H[0]) * o.z; y = o.H[1] + (y - l.H[1]) * o.z; return this.whole(...(this.p.dir > 0 ? [x, y] : flip([x, y])));
  }
  walkSkirt(x, y) {
    const p = this.p, q = p.phase * TAU, k = this.m.w * Math.min(1, p.step), c = this.cloth.x * p.dir, d = ss(620, 830, y) * (1 - this.tight), dx = x - MID;
    x += ss(480, 565, y) * ss(600, 575, y) * bell((x - 565) / 70) * (c * 8 + Math.sin(q - 1.1) * 5 * k) + ss(290, 340, y) * ss(364, 346, y) * bell((x - 520) / 34) * (c * 5 + Math.sin(q * 2 - .8) * 2 * k);
    x += d * (c * 15 + Math.sin(q - .9) * 9 * k + dx * (p.flare * .1 + p.run * .05)); y += d * (this.hem.x * 9 * (.4 + Math.abs(dx) / 260) + Math.sin(q * 2 - 1 + dx * .008) * 4 * k - (p.flare * .1 + p.run * .06) * Math.abs(dx));
    return this.whole(...this.trunk(...(p.dir > 0 ? [x, y] : flip([x, y]))));
  }
  head(x, y, depth, hair) {
    const p = this.p, t = this.t;
    if (hair) {
      const w = ss(110, 340, y) * ss(45, 135, Math.abs(x - MID)) * hair, tip = ss(210, 340, y), s = this.hair1.x * (1 - tip) + this.hair2.x * tip;
      x += w * (s * 16 + p.wind * 6 + Math.sin(t * 1.25 + x * .013 + y * .006) * 2.6); y += w * (Math.sin(t * .9 + x * .02) * 1.1 - Math.abs(s) * 2.5 + this.hairY.x * 10 * tip);
      x += ss(70, 180, y) * ss(95, 30, Math.abs(x - MID)) * hair * (s * 3.2 + Math.sin(t * 1.1 + x * .03) * .7);
    }
    const u = (x - 512) / 150, v = (y - 160) / 150, bulge = Math.max(0, 1 - .55 * (u * u + v * v));
    x += p.yaw * (3 + 9 * bulge * depth) - p.yaw * u * Math.abs(p.yaw) * 5; y += p.pitch * (2 + 8 * bulge * depth);
    const n = this.nk, a = p.roll + n[2]; [x, y] = turn(x, y, MID, 262, a); return this.whole(x + n[0] - NECK[0], y + n[1] - NECK[1]);
  }
  neck() { const p = this.p, m = this.m, q = this.trunk(...NECK), g = this.g, W = [wx(599, 262)[0] - px(580, 264)[0], -2.2], C = [cross(598.5, 268)[0] - px(580, 264)[0], 0]; this.nk = [q[0] + W[0] * m.w * p.dir + C[0] * m.c, q[1] + W[1] * m.w, (p.lean * .06 + g.l) * .55 - (p.hipR + g.r) * .3 + m.w * p.dir * .012]; }

  // ---- live drawn face (coordinates: the picture of the standing pose) ------
  drawFace() {
    const c = this.fx, p = this.p, z = this.fz * 1.125; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.fc.width, this.fc.height); c.setTransform(z, 0, 0, z, -480 * z, -122 * z); c.lineCap = c.lineJoin = 'round';
    if (p.blush > .02) Face.blush(c, p.blush);
    for (const s of [0, 1]) Face.eye(c, s, p, this.t); if (p.shades > .01) Props.shades(c, p.shades, p.peer, [[534.6, 171.6], [612.4, 163.8]]);
    if (p.mark > .01) Face.mark(c, p.mark); if (p.tape < .98) Face.mouth(c, p); if (p.tape > .02) Face.tape(c, p.tape, p);
  }

  // ---- frame ---------------------------------------------------------------
  pose() { const p = this.p; this.m = { w: ss(0, 1, p.walk), o: ss(0, 1, p.sit), c: ss(0, 1, p.cross) }; this.g = { x: 0, y: 0, r: 0, l: 0 }; this.stride(); this.sh = [0, 1].map(i => this.shoulder(i)); this.neck(); }
  frame(t, dt) {
    const p = this.p, gl = this.gl, L = this.L, moved = new Set(); this.t = t; this.dt = dt; this.pose(); const { w, o, c } = this.m;
    const lead = this.whole(this.nk[0], this.nk[1]), px0 = this.last || lead, vx = dt > 0 ? clamp((lead[0] - px0[0]) / dt, -900, 900) : 0, vy = dt > 0 ? clamp((lead[1] - px0[1]) / dt, -900, 900) : 0; this.last = lead; // hair and skirt feel how the body moves
    for (let i = 0, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; i < n; i++) {
      this.hair1.step(-p.roll * 5 - p.yaw * .35 - p.tilt * 2 + p.wind - vx * .0022, h); this.hair2.step(this.hair1.x * 1.25, h); this.hairY.step(clamp(-vy * .004, -1.4, 1.4), h);
      this.cloth.step(-p.lean * .5 - p.tilt * 3 - p.hipR * 6 + p.wind * .8 - vx * .0016, h); this.hem.step(clamp(-vy * .0035, -1.3, 1.3), h);
    }
    this.ahead(); for (const i of [0, 1]) this.hands[i].step(p.arms[i].kind, dt); this.cuffStep(dt);
    const art = [0, 1].map(i => { const a = p.arms[i], drawn = a.art < .999 && a.rest < .99 && c < .999; this.paintArm(i, drawn); return drawn; });
    this.drawFace(); this.upload(this.features); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const z = this.wipe, W = this.canvas.width, H = this.canvas.height, cut = z ? Math.round(H * z.k) : 0; // height of the line of light
    const amount = { w: p.dir > 0 ? w : 0, v: p.dir > 0 ? 0 : w, o, c, W: 1 - w, O: 1 - o, C: 1 - c };
    const draw = (l, a = 1, b = a) => {
      if (a < .004 && b < .004) return;
      if (!moved.has(l)) {
        moved.add(l); const R = l.rest, P = l.pos, sh = l.shifts.map(([d, k]) => [d, amount[k]]).filter(q => q[1] > .0005);
        for (let i = 0; i < R.length; i += 2) { let x = R[i], y = R[i + 1]; for (const [d, k] of sh) { x += d[i] * k; y += d[i + 1] * k; } const q = l.fn(x, y); P[i] = q[0]; P[i + 1] = q[1]; }
        gl.bindBuffer(gl.ARRAY_BUFFER, l.pb); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW);
      }
      gl.uniform2f(this.uA, a, b); gl.uniform2f(this.uG, cut, z && l !== this.quad ? 28 / H : 0); const side = q => p.dir < 0 && q.alt ? q.alt.tex : q.tex; gl.bindTexture(gl.TEXTURE_2D, side(l));
      for (const [b2, at, n] of [[l.pb, this.aP, 2], [l.ub, this.aUV, 2], [l.kb, this.aK, 1]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.ib); const go = () => gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_SHORT, 0), next = z && l.wear?.[z.to]; if (!next) return go();
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cut, W, H - cut); go(); gl.scissor(0, 0, W, cut); gl.bindTexture(gl.TEXTURE_2D, side(next)); go(); gl.disable(gl.SCISSOR_TEST);
    };
    const group = (a, f) => { // several layers fade as one picture
      if (a < .004) return; if (a > .996) return f(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.clear(gl.COLOR_BUFFER_BIT); f(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform1f(this.uB, 0); gl.uniform4f(this.uV, VIEW.x, VIEW.y + VIEW.h, VIEW.w, -VIEW.h); draw(this.quad, a); gl.uniform4f(this.uV, VIEW.x, VIEW.y, VIEW.w, VIEW.h); gl.uniform1f(this.uB, -.6);
    };
    const show = k => clamp(k * 4 - 1, 0, 1), hide = k => clamp(3 - k * 4, 0, 1), top = hide(w) * hide(c), low = hide(w) * hide(o), sit = show(o) * hide(w); // the new pose is complete before the old one goes
    const arms = z => { for (const i of [0, 1]) { const a = p.arms[i]; if (a.z !== z) continue; const v = hide(a.rest); if (art[i]) draw(L.arm[i], v * hide(c)); if (z < 2) { draw(L.low[i], a.art * v * top); if (a.art > 0 && z) draw(L.cuff[i], a.art * v * top); } } };
    const at = this.where, belt = () => { if (at === 'belt') draw(L.belt, p.cuffs); };
    if (p.throne > .01) draw(this.need('throne'), Math.min(1, p.throne * 4)); draw(L.hairB); arms(0); if (low) { draw(L.back, low); for (const i of p.feet[0].y < p.feet[1].y ? [1, 0] : [0, 1]) draw(L.leg[i], low); }
    if (sit) group(sit, () => { for (const i of [0, 1]) draw(L.oFore[i], show(p.arms[i].rest)); draw(L.oBack); draw(L.oLegs); });
    for (const i of [0, 1]) draw(L.up[i], top); draw(L.dress, top, low); if (sit) group(sit, () => draw(L.oSkirt)); if (w < .5) { if (c < .5) belt(); arms(1); } if (c) group(show(c) * hide(w), () => draw(L.cTop)); if (w < .5 && c >= .5) belt();
    if (w) group(show(w), () => { const [n, f] = p.dir > 0 ? [0, 1] : [1, 0]; draw(L.wBack); draw(L.wLow[1], p.arms[f].art); draw(L.wUp[1]); draw(L.wCuff); draw(L.wLeg[1]); draw(L.wLeg[0]); draw(L.wDress); if (w >= .5) belt(); draw(L.wLow[0], p.arms[n].art); draw(L.wUp[0]); });
    if (w >= .5) for (const i of [0, 1]) if (art[i] && p.arms[i].z < 2) draw(L.arm[i]);
    draw(L.face); draw(L.hair); draw(L.features); if (p.crown > .01) draw(this.need('crown'), Math.min(1, p.crown * 3)); if (p.laptop > .01) draw(this.need('laptop'), Math.min(1, p.laptop * 3)); if (at === 'cap') draw(L.belt, p.cuffs); arms(2); this.touch();
  }
  buildHit(name = '') { // one map per figure; the arms are tested as lines
    const pic = {}; for (const l of this.layers) if (l.name) pic[l.name] = l.wear?.[name]?.src || this.img[l.name];
    return [['oLegs', 'oForeL', 'oForeR', 'oBack', 'oSkirt'], ['legL', 'legR', 'back']].map((more, n) => {
      const c = document.createElement('canvas'); c.width = VIEW.w >> 3; c.height = VIEW.h >> 3; const x = c.getContext('2d', { willReadFrequently: true });
      x.scale(1 / 8, 1 / 8); x.translate(-VIEW.x, -VIEW.y); const put = (k, dy = 0) => { const b = PARTS[k]; x.drawImage(pic[k], b[0], b[1] + dy, b[2] - b[0], b[3] - b[1]); };
      for (const k of more) put(k); for (const k of ['dress', 'upL', 'upR', 'hairB', 'face', 'hairF']) put(k, n ? 0 : -UP);
      return { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
    });
  }
  /** picture coordinates of the resting pose for a point on the canvas */
  unpose(x, y) { const p = this.p, s = 1 + p.squash, cy = p.stand ? VIEW.feet : 840, py = p.pivot ?? cy; x -= p.slip; y -= p.bodyY; if (p.tilt) [x, y] = turn(x, y, MID, py, -p.tilt); return [MID + (x - MID) * Math.sqrt(s), cy + (y - cy) / s]; }
  /** which part of her is at this point (0..1 inside the canvas) */
  partAt(nx, ny) {
    const p = this.p, X0 = nx * VIEW.w + VIEW.x, Y0 = ny * VIEW.h + VIEW.y, near = (q, r) => q && Math.hypot(q[0] - X0, q[1] - Y0) < r, still = p.arms[0].rest >= .5; if (p.throne > .9 && !this.onHer(nx, ny)) return 'throne'; if (this.cuffSpots().some(q => near(q, 46))) return 'cuffs';
    for (const i of [1, 0]) if (p.arms[i].rest < .5 && p.arms[i].z > 0) { const l = this.line[i]; if (near(l?.[4], 48) || near(l?.[3], 36)) return 'hand'; if (l && (toLine(X0, Y0, l[1], l[3]) < 36 || p.arms[i].u > 25 && toLine(X0, Y0, l[0], l[1]) < 50)) return 'arm'; }
    let [X, Y] = this.unpose(X0, Y0); if (!p.stand && Y < 640) Y += UP;
    if (Y < 345) {
      const x = X - p.yaw * 10, y = Y - p.pitch * 8, d = (a, b) => Math.hypot(x - a, y - b);
      if (y < 268 && x > 428 && x < 590 && y > 158) { if (d(463, 190) < 25 || d(551, 179) < 25) return 'eye'; if (d(508, 210) < 15) return 'nose'; if (Math.abs(x - 510) < 25 && Math.abs(y - 236) < 13) return 'mouth'; return y > 172 ? 'cheek' : 'head'; }
      if (y < 150 || y < 172 && x > 428 && x < 590) return 'head'; if (Math.abs(x - 512) > 88 && y < 305) return 'hair'; return 'arm';
    }
    if (still && (X < 335 && Y > 770 || X > 700 && Y > 770) && Y < 850) return 'hand'; if (Y < 640 && (X < 395 || X > 640) || Y < 780 && still && (X < 340 || X > 690)) return 'arm';
    if (Y < 545) return 'bow'; if (Y < 650) return 'belly'; if (Y < 850) return 'skirt'; return Y > (p.stand ? 1375 : 1235) ? 'shoes' : 'legs';
  }
  /** is she at this point (0..1 inside the canvas)? */
  hitTest(nx, ny) { return this.onHer(nx, ny) || this.onThrone(nx * VIEW.w + VIEW.x, ny * VIEW.h + VIEW.y); }
  onThrone(X, Y) { return this.p.throne > .9 && (Y > 40 && Y < 900 && Math.abs(X - 515) < 280 || Y > 650 && Y < 1500 && Math.abs(X - 515) < 395 || Y >= 1500 && Y < 1668 && Math.abs(X - 515) < 407); }
  onHer(nx, ny) {
    const X = nx * VIEW.w + VIEW.x, Y = ny * VIEW.h + VIEW.y; if (this.cuffSpots().some(q => Math.hypot(q[0] - X, q[1] - Y) < 46)) return true; if ([0, 1].some(i => { const l = this.line[i]; return this.p.arms[i].rest < .5 && l && (toLine(X, Y, l[0], l[1]) < 58 || toLine(X, Y, l[1], l[3]) < 42 || Math.hypot(l[4][0] - X, l[4][1] - Y) < 54); })) return true;
    const [a, b] = this.unpose(X, Y), h = this.hit[this.p.stand ? 1 : 0], x = Math.floor((a - VIEW.x) / 8), y = Math.floor((b - VIEW.y) / 8); return x >= 0 && y >= 0 && x < h.w && y < h.h && h.d[(y * h.w + x) * 4 + 3] > 60;
  }
}
window.Rig = Rig; window.RIG_VIEW = VIEW; window.RIG = { ss, clamp, mix, STEP, STAND, STRIDE, UP };
})();
