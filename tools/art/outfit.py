# python3 tools/art/outfit.py [part ...]: the black lacquer outfit of the Mommy mode. Repaints the clothes of teile/*.png -> teile/boss/*.png: same canvas, same place, so the figure moves as before; pack.py puts both sets into the app
# Everything is designed once for the standing picture (pixels of the canvas, twice the size of the drawing) and bent into the walking, crossed and sitting pictures with the same points the figure uses (rig.js).
import os, sys, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); A = HERE + '/teile/'; OUT = A + 'boss/'; os.makedirs(OUT, exist_ok=True)
LINE, DEEP, LAC, MID, GLOW, SHINE, WHITE = (17, 10, 16), (19, 13, 24), (35, 26, 43), (60, 47, 72), (124, 105, 142), (192, 176, 207), (250, 244, 253)  # ink and lacquer, dark to light
SIL, SILL = (178, 178, 194), (242, 242, 250)  # silver
TIGHT, BOOT = (39, 29, 47), (27, 19, 33)  # the leggings are a little lighter than the boots
SKIN, ROSY, HAND, LINEART = (254, 226, 222), (243, 189, 184), (236, 178, 190), (46, 10, 20)
ORG = [0, 0, 0, 0]; EDGE = 40  # where the piece that is worked on lies on the canvas; room around it
def rd(n):  # only the piece with the part itself; coordinates stay those of the canvas
    i = cv2.cvtColor(cv2.imread(A + n + '.png', -1), cv2.COLOR_BGRA2RGBA); x, y, w, h = cv2.boundingRect((i[..., 3] > 6).astype(np.uint8)); x0, y0 = max(0, x - EDGE), max(0, y - EDGE); i = i[y0:y + h + EDGE, x0:x + w + EDGE]; ORG[:] = x0, y0, x, y; return i.astype(np.float32)
def wr(n, i): o = np.zeros((3072, 2304, 4) if n[0] != 'O' else cv2.imread(A + n + '.png', -1).shape, np.uint8); o[ORG[1]:ORG[1] + i.shape[0], ORG[0]:ORG[0] + i.shape[1]] = i.clip(0, 255).round().astype(np.uint8); cv2.imwrite(OUT + n + '.png', cv2.cvtColor(o, cv2.COLOR_RGBA2BGRA))
def ROW(h): return np.arange(h)[:, None] + ORG[1]
def COL(w): return np.arange(w)[None] + ORG[0]
def P(*v): return np.array(v, np.float32).reshape(-1, 2)
def lum(i): return i[..., :3] @ np.array([.299, .587, .114], np.float32)
def soft(m, r): return cv2.GaussianBlur(m.astype(np.float32), (0, 0), r)
def same(q): return np.asarray(q, np.float32)
def mirror(q): return np.asarray(q, np.float32) * P(-1, 1) + P(2320, 0)
def curve(q, closed=False, n=14):  # smooth line through the points
    q = np.asarray(q, np.float32); m = len(q); g = (lambda i: q[i % m]) if closed else (lambda i: q[min(max(i, 0), m - 1)]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; o = []
    for i in range(m if closed else m - 1): a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o + ([] if closed else [q[-1:]]))
def warp(pairs):  # thin plate spline, as in rig.js
    p = np.array(pairs, np.float64); a, b = p[:, :2] / 500, p[:, 2:]; n = len(p); U = lambda d: np.where(d < 1e-9, 0, d * np.log(np.maximum(d, 1e-9))); M = np.zeros((n + 3, n + 3)); M[:n, :n] = U(((a[:, None] - a[None]) ** 2).sum(-1)) + np.eye(n) * 2e-4; M[:n, n] = M[n, :n] = 1; M[:n, n + 1:] = a; M[n + 1:, :n] = a.T
    R = np.zeros((n + 3, 2)); R[:n] = b - p[:, :2]; W = np.linalg.solve(M, R)
    return lambda q: (lambda q, u: (q + U(((u[:, None] - a[None]) ** 2).sum(-1)) @ W[:n] + W[n] + u @ W[n + 1:]).astype(np.float32))(np.asarray(q, np.float64).reshape(-1, 2), np.asarray(q, np.float64).reshape(-1, 2) / 500)
two = lambda L: [[2 * v for v in r] for r in L]
to_walk = warp(two([[580, 264, 599, 262], [552, 250, 561, 250], [606, 250, 628, 250], [440, 292, 447, 281], [718, 293, 728, 306], [424, 362, 434, 362], [734, 362, 740, 370], [580, 398, 635, 393], [459, 425, 498, 428], [699, 425, 735, 425], [492, 530, 520, 512], [664, 530, 684, 535], [489, 547, 512, 531], [668, 547, 690, 556], [580, 552, 622, 547], [405, 660, 377, 640], [744, 662, 757, 672], [580, 757, 612, 705], [421, 740, 372, 692], [737, 738, 760, 752], [353, 722, 366, 700], [349, 763, 390, 745], [805, 720, 762, 756]]))
to_cross = warp(two([[580, 264, 598.5, 268], [552, 250, 569, 252], [606, 250, 625, 252], [440, 292, 449, 284], [718, 293, 737, 312], [424, 362, 444, 338], [734, 362, 745, 378], [580, 398, 605, 388], [459, 425, 490, 400], [699, 425, 713, 425], [388, 440, 405, 411], [768, 440, 778, 446], [489, 547, 495.5, 567.5], [668, 547, 680, 563.5], [580, 552, 595, 577], [492, 530, 503, 553], [664, 530, 675, 555]]))

class Cloth:  # a picture that is painted over
    def __init__(s, i): s.i = i; s.h, s.w = i.shape[:2]
    def area(s, q):  # filled outline as a soft mask
        m = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(m, [np.round((np.asarray(q) - ORG[:2]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m.astype(np.float32) / 255
    def line(s, q, w, ends=(1, 1)):  # a stroke; ends: how thin it becomes there
        q = np.asarray(q, np.float32).reshape(-1, 2); d = np.gradient(q, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; k = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k /= max(k[-1], 1e-6); r = np.minimum(1, np.minimum(ends[0] + k * 4, ends[1] + (1 - k) * 4)) * w / 2; n = np.c_[-d[:, 1], d[:, 0]] * r[:, None]
        return s.area(np.vstack([q + n, (q - n)[::-1]]))
    def put(s, color, m, a=1.0):  # colour over what is there
        m = np.clip(m * a, 0, 1)[..., None]; A0 = s.i[..., 3:] / 255; A1 = m + A0 * (1 - m); s.i[..., :3] = np.where(A1 > 0, (np.array(color, np.float32) * m + s.i[..., :3] * A0 * (1 - m)) / np.maximum(A1, 1e-6), s.i[..., :3]); s.i[..., 3:] = A1 * 255
    def over(s, i, m): s.put(i[..., :3], i[..., 3] / 255 * m)  # another picture on top
    def swap(s, i, m): m = m[..., None]; a, b = s.i[..., 3:] * (1 - m), i[..., 3:] * m; s.i = np.dstack([(s.i[..., :3] * a + i[..., :3] * b) / np.maximum(a + b, 1e-3), a + b]).astype(np.float32)  # another picture instead
OVAL = P(1, 0, .7, .7, 0, 1, -.7, .7, -1, 0, -.7, -.7, 0, -1, .7, -.7)
def shine(c, q, w, inside, a=1.0, wide=2.8):  # light on lacquer: a wide glow, a lighter core, a white heart
    c.put(GLOW, soft(c.line(q, w * wide, (.1, .1)), w * .8) * inside, .72 * a); c.put(SHINE, soft(c.line(q, w, (.05, .05)), 2) * inside, .85 * a); n = len(q); c.put(WHITE, c.line(q[n // 6: n * 5 // 6], w * .36, (0, 0)) * inside, a)
def silver(c, q, w): c.put(LINE, c.line(q, w + 5)); c.put(SIL, c.line(q, w)); c.put(SILL, c.line(q + P(-w * .16, -w * .16), w * .34))
def ring(c, q, w): q = np.vstack([q, q[:2]]); c.put(LINE, c.line(q, w + 4.5)); c.put(SIL, c.line(q, w)); c.put(SILL, c.line(q + P(-.8, -1), w * .36))
def stud(c, p, r): p = np.asarray(p, np.float32).reshape(1, 2); [c.put(k, c.area(curve(p + d + z * OVAL, True))) for k, z, d in ((LINE, r + 2.6, 0), (SIL, r, 0), (DEEP, r * .46, 0), (SILL, r * .28, P(-r * .5, -r * .55)))]
def heart(x, y, r): t = np.linspace(0, 2 * np.pi, 48, endpoint=False); return np.c_[x + r * np.sin(t) ** 3, y - r * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16].astype(np.float32)
def gem(c, x, y, r):  # silver heart with a dark stone
    h = heart(x, y, r); c.put(LINE, np.clip(soft(c.area(heart(x, y, r + 7)), 1.2) * 1.4, 0, 1)); c.put(DEEP, c.area(h)); c.put((92, 34, 72), c.area(heart(x, y + r * .1, r * .72)), .85); ring(c, h, max(5, r * .27)); c.put(WHITE, soft(c.area(curve(P(x - r * .38, y - r * .36) + r * .15 * OVAL, True)), .8), .95)
def strap(c, q, w, m=1.0, buckle=None, r=None):  # a lacquer strap, buckle: where on it (0 to 1)
    n = len(q); c.put(LINE, c.line(q, w + 6.5) * m); c.put(DEEP, c.line(q, w) * m); c.put(MID, c.line(q + P(0, -w * .16), w * .46) * m, .95); c.put(SHINE, c.line(q[n // 12: n * 5 // 12] + P(0, -w * .27), max(2.2, w * .13), (0, 0)) * m, .95); c.put(GLOW, c.line(q[n * 7 // 12: n * 11 // 12] + P(0, -w * .27), max(1.8, w * .1), (0, 0)) * m, .8)
    if buckle is not None: k = min(n - 2, max(1, int(n * buckle))); p = q[k]; d = q[k + 1] - q[k - 1]; d = d / np.hypot(*d); u = np.array([-d[1], d[0]]); r = r or w * .66; ring(c, np.array([p - d * r - u * r, p + d * r - u * r, p + d * r + u * r, p - d * r + u * r]), 5.5); silver(c, np.array([p - d * r * .9, p, p + d * r * .9]), 3.4)
def ink(i, r=11): a = (i[..., 3] > 200).astype(np.uint8); return np.clip((96 - lum(i)) / 40, 0, 1) * (a - cv2.erode(a, np.ones((r, r), np.uint8)))  # the old outline
def pink(i): R, G, B = i[..., 0], i[..., 1], i[..., 2]; return (i[..., 3] > 60) & (R - G > 38) & (B - G > 6) & (R > 110)
def skin(i): R, G, B = i[..., 0], i[..., 1], i[..., 2]; return (i[..., 3] > 60) & (B - G < 9) & (R > 175) & (G > 100) & (R - G > 6)
RAMP = np.array([[0, *LINE], [30, *DEEP], [58, 34, 25, 42], [74, 58, 45, 70], [105, *GLOW], [165, *SHINE], [225, *WHITE]], np.float32)
def lacquer(i): L = lum(i); return np.dstack([np.interp(L, RAMP[:, 0], RAMP[:, k]) for k in (1, 2, 3)] + [i[..., 3]]).astype(np.float32)  # the old shading in the colours of lacquer

# ---- the corset, in the standing picture: from the upper edge (TOP) over the waist (WAIST) to the lower edge (HEM)
SIDE = P(946, 734, 938, 762, 922, 800, 916, 850, 922, 890, 941, 922, 962, 952, 973, 1000, 983, 1050, 984, 1104)
WAIST = P(984, 1100, 1040, 1110, 1100, 1116, 1160, 1118, 1220, 1116, 1280, 1110, 1336, 1100)
TOP = P(946, 734, 968, 720, 1000, 710, 1036, 706, 1074, 712, 1112, 724, 1140, 734, 1160, 739, 1180, 734, 1208, 724, 1246, 712, 1284, 706, 1320, 710, 1352, 720, 1374, 734)
UNDER = P(941, 922, 985, 951, 1040, 962, 1100, 957, 1160, 944, 1220, 957, 1280, 962, 1335, 951, 1379, 922)
def clasp(c, to, y, w, h):  # a silver hook in the middle of the front: a loop on both sides and the bar between them
    e, f = to(P(1160 - w / 2, y, 1160 + w / 2, y)); p = (e + f) / 2; d = (f - e) / np.hypot(*(f - e)); u = np.array([-d[1], d[0]]); t = max(4.2, h * .2)
    for k in (-1, 1): q = np.array([p + d * k * (w * .33 + i * w * .17) + u * j * h * .5 for i, j in ((-.8, -1), (.8, -1), (1, -.6), (1, .6), (.8, 1), (-.8, 1), (-1, .6), (-1, -.6))]).astype(np.float32); c.put(LINE, c.area(np.vstack([q]))); ring(c, q, t)
    silver(c, np.array([p - d * w * .24, p, p + d * w * .24]), t * 1.25)
def busk(c, to, y0, y1, hooks): q = to(curve(P(1160, y0, 1160, (y0 + y1) / 2, 1160, y1))); c.put(LINE, c.line(q, 11)); c.put((120, 116, 136), c.line(q, 5.5)); c.put(SILL, c.line(q + P(-1.2, 0), 1.8, (.3, .3))); [clasp(c, to, *k) for k in hooks]
def seams(c, k, m, Q):  # sewn lines, on both sides
    for q in Q:
        for z in (q, mirror(q)): c.put(LINE, c.line(k(z), 3.6, (.5, .5)) * m); c.put(GLOW, c.line(k(z + P(4.6, 0)), 2, (.2, .2)) * m, .55)
def corset(c, to, m, L, R):
    """m: where cloth is; L, R: its sides; everything else follows the standing picture"""
    k = lambda q, **o: to(curve(q, **o)); c.put(LAC, m); c.put(DEEP, soft(np.maximum(c.line(L, 50), c.line(R, 64)), 13) * m, .85)
    c.put(DEEP, soft(c.area(np.vstack([k(UNDER), k(UNDER + P(0, 36))[::-1]])), 9) * m, .9); c.put(DEEP, soft(c.area(np.vstack([k(WAIST + P(0, -44)), k(WAIST)[::-1]])), 10) * m, .8)
    for q, w, a in ((P(972, 772, 958, 812, 951, 850, 955, 884), 11, .85), (P(1346, 780, 1358, 816, 1362, 850), 7, .5), (P(1006, 980, 1012, 1028, 1020, 1076), 9, .9), (P(1070, 984, 1076, 1030, 1080, 1066), 7, .45), (P(1264, 980, 1264, 1028, 1260, 1074), 7, .55)): shine(c, k(q), w, m, a)
    c.put(GLOW, soft(c.line(k(P(1390, 846, 1378, 900, 1352, 950, 1340, 1010, 1330, 1084)), 7, (0, 0)), 1.2) * m, .7)
    seams(c, k, m, (P(1012, 712, 1002, 780, 1003, 860, 1016, 930, 1024, 964, 1036, 1032, 1046, 1106), P(1098, 962, 1102, 1030, 1106, 1112))); c.put(LINE, c.line(k(UNDER), 3.2, (.4, .4)) * m, .9); c.put(GLOW, c.line(k(UNDER + P(0, 4.6)), 1.8, (.2, .2)) * m, .45)
    busk(c, to, 744, 1112, ((774, 58, 26), (884, 40, 17), (972, 40, 17), (1056, 40, 17))); q = k(TOP); n = len(q); low = q + P(0, 7); c.put(LINE, c.line(q + P(0, 5), 17, (.7, .7)) * m); c.put(MID, c.line(low, 9, (.6, .6)) * m); c.put(SHINE, c.line(low[n // 14: n * 6 // 14] - P(0, 1.5), 3, (0, 0)) * m, .95); c.put(GLOW, c.line(low[n * 8 // 14: n * 13 // 14] - P(0, 1.5), 2.6, (0, 0)) * m, .9); c.put(LINE, c.line(q, 4.6))
def waist(c, to, hook=True):  # drawn in at the waist
    q = to(curve(WAIST + P(0, -2))); n = len(q); c.put(LINE, c.line(q, 15, (.8, .8))); c.put(DEEP, c.line(q, 9)); c.put(MID, c.line(q + P(0, -1.5), 5.5)); c.put(SHINE, c.line(q[n // 12: n * 5 // 12] + P(0, -2.4), 2.4, (0, 0)), .95); c.put(GLOW, c.line(q[n * 7 // 12: n * 11 // 12] + P(0, -2.4), 2.2, (0, 0)), .85); hook and clasp(c, to, 1119, 44, 20)
def ribbon(c, to, old): m = (lum(old) < 118).astype(np.float32) * c.area(to(P(1086, 500, 1234, 500, 1234, 590, 1216, 652, 1104, 652, 1086, 590))) * (old[..., 3] > 0); c.over(old, soft(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), .6))
# ---- leggings. Hips and thighs are painted with the same lines in the picture of the dress (hips) and of the legs (thighs), so nobody sees where one ends. Around the hip joints everything is plain, there the legs turn
OUTL, OUTR = P(984, 1098, 940, 1180, 911, 1270, 890, 1362, 873, 1422, 863, 1482, 855, 1542, 860, 1602, 884, 1662), P(1336, 1098, 1380, 1180, 1406, 1270, 1424, 1362, 1440, 1422, 1452, 1482, 1462, 1542, 1458, 1602, 1438, 1662)
HEM = P(946, 1158, 990, 1178, 1045, 1191, 1105, 1199, 1140, 1208, 1160, 1220, 1180, 1208, 1215, 1199, 1275, 1191, 1330, 1178, 1374, 1158); HIPS = P(984, 1098, 966, 1128, 946, 1158)  # the lower edge of the corset and its side below the waist
def tail(c, to):  # the corset below the waist, on the hips
    k = lambda q: to(curve(q)); h = k(HEM); m = c.area(np.vstack([k(HIPS), h, k(mirror(HIPS))[::-1], k(WAIST)[::-1]])); c.put(DEEP, soft(c.line(h + P(0, 12), 26), 8) * (c.i[..., 3] > 250) * (1 - m), .9); c.put(LAC, m); c.put(DEEP, soft(c.area(np.vstack([k(WAIST), k(WAIST + P(0, 34))[::-1]])), 10) * m, .9)
    seams(c, k, m, (P(1046, 1108, 1038, 1150, 1028, 1190), P(1106, 1112, 1108, 1150, 1106, 1200))); shine(c, k(P(978, 1128, 970, 1146, 964, 1160)), 8, m, .9); shine(c, k(P(1078, 1132, 1074, 1158, 1074, 1182)), 7, m, .6); shine(c, k(P(1262, 1130, 1268, 1154, 1270, 1176)), 6, m, .5)
    busk(c, to, 1118, 1216, ((1172, 38, 16),)); n = len(h) // 2; low = h + P(0, -7); c.put(LINE, c.line(h + P(0, -5), 15, (.8, .8)) * m); c.put(MID, c.line(low, 8) * m); c.put(SHINE, c.line(low[:n], 2.8, (.2, .2)) * m, .9); c.put(GLOW, c.line(low[n:], 2.8, (.2, .2)) * m, .9); c.put(LINE, c.line(h, 4.6)); c.put(LINE, np.maximum(c.line(k(HIPS), 5), c.line(k(mirror(HIPS)), 5)))
def tights(c, m):  # standing
    c.put(TIGHT, m); c.put(DEEP, soft(np.maximum(c.line(curve(OUTL), 60), c.line(curve(OUTR), 84)), 17) * m, .85); c.put(DEEP, soft(c.line(P(1160, 1440, 1160, 1690), 60), 16) * m, .8)
    for q, w, a in ((P(952, 1196, 925, 1280, 907, 1370, 895, 1460, 890, 1530, 893, 1580), 17, 1), (P(1030, 1390, 1014, 1460, 1010, 1530, 1016, 1600), 13, .8), (P(1300, 1380, 1307, 1450, 1308, 1530, 1302, 1600), 13, .85), (P(1378, 1206, 1400, 1290, 1416, 1380, 1427, 1460, 1433, 1530, 1431, 1580), 8, .65)): shine(c, curve(q), w, m, a, 3)
def hips(c):  # standing: from the waist to the thighs
    low = P(858, 1506, 1138, 1506, 1150, 1488, 1160, 1482, 1170, 1488, 1182, 1506, 1456, 1506); L, R = curve(OUTL), curve(OUTR); L, R = L[L[:, 1] < 1506], R[R[:, 1] < 1506]; m = c.area(np.vstack([L, low, R[::-1], curve(WAIST)[::-1]])); tights(c, m); c.put(LINE, np.maximum.reduce([c.line(L, 5), c.line(R, 5), c.line(curve(low[1:6]), 5)])); c.i[..., 3] *= np.clip((1506 - ROW(c.h)) / 12, 0, 1); tail(c, same)
WALKL, WALKR = P(1030, 1068, 976, 1136, 938, 1210, 917, 1290, 908, 1350, 905, 1384, 905, 1426), P(1380, 1112, 1391, 1176, 1406, 1260, 1420, 1340, 1429, 1400, 1430, 1426)
def to_end(q):  # walking: the end of the corset lies on the hips there as it does in the standing picture
    q = same(q); x, y = q[:, 0], q[:, 1]; d = np.maximum(y - 1098, 0); at = lambda e, v: np.interp(v, e[:, 1], e[:, 0]); L, R, l, r = (curve(e) for e in (OUTL, OUTR, WALKL, WALKR)); y1 = np.maximum(y, 1098); u = ((x - at(L, y1)) / (at(R, y1) - at(L, y1)))[:, None]
    a, b = np.c_[at(l, 1068 + d), 1068 + d], np.c_[at(r, 1112 + d), 1112 + d]; w = to_walk(np.c_[984 + 352 * u[:, 0], np.minimum(y, 1098)]); e, f = to_walk(P(984, 1098, 1336, 1098)); return (a + (b - a) * u + w - (e + (f - e) * u)).astype(np.float32)
def hips_walk(c):  # seen a little from the side. The thighs turn around their joints: down there everything is plain, the picture ends without a line and lets the outline of the thighs through
    L, R = curve(WALKL), curve(WALKR); y, x = ROW(c.h), COL(c.w); t = np.clip((y - 1330) / 60, 0, 1) * 6.5; l, r = (np.interp(y[:, 0], q[:, 1], q[:, 0])[:, None] for q in (L, R)); m = c.area(np.vstack([L, R[::-1], to_walk(curve(WAIST))[::-1]])) * np.clip(x - l - t + .5 + 9 * (y < 1330), 0, 1) * np.clip(r - t - x + .5 + 9 * (y < 1330), 0, 1)
    c.put(TIGHT, m); c.put(DEEP, soft(np.maximum(c.line(L, 50), c.line(R, 66)), 15) * m * (1 - .55 * np.clip((y - 1260) / 130, 0, 1)), .8); c.put(LINE, np.maximum(*(c.line(q[q[:, 1] < 1360], 5, (1, 0)) for q in (L, R))))
    for q, w, a in ((P(980, 1168, 948, 1240, 931, 1310, 926, 1372), 15, 1), (P(1380, 1204, 1391, 1270, 1402, 1340), 7, .6)): shine(c, curve(q), w, m, a, 3)
    c.i[..., 3] *= np.clip((1424 - y) / 50, 0, 1); tail(c, to_end)
LAPL, LAPR = P(902, 1296, 874, 1326, 838, 1380, 800, 1446, 770, 1516, 752, 1586, 745, 1640, 744, 1692, 751, 1738, 768, 1776, 800, 1806, 840, 1828, 880, 1844, 908, 1852), P(1330, 1296, 1360, 1326, 1396, 1380, 1434, 1446, 1464, 1516, 1484, 1586, 1492, 1640, 1493, 1692, 1486, 1738, 1468, 1776, 1436, 1808, 1400, 1832, 1366, 1850, 1346, 1862)
to_lap = lambda q: same(q) * P(1.216, .8) + P(1111 - 1160 * 1.216, 1300 - 1100 * .8)  # the end of the corset, seen from the front
def lap(c, m):  # sitting
    c.put(TIGHT, m); c.put(DEEP, soft(np.maximum(c.line(curve(LAPL), 52), c.line(curve(LAPR), 72)), 16) * m, .85); c.put(DEEP, soft(c.line(P(1124, 1470, 1129, 1730), 64), 17) * m, .9)
    for q, w, a in ((P(840, 1424, 804, 1500, 780, 1580, 774, 1662), 16, 1), (P(968, 1494, 922, 1532, 884, 1582), 12, .75), (P(1262, 1506, 1308, 1544, 1346, 1596), 9, .6), (P(1396, 1430, 1432, 1504, 1456, 1584, 1464, 1656), 8, .6)): shine(c, curve(q), w, m, a, 3)
    c.put(LINE, c.line(curve(P(1122, 1486, 1127, 1560, 1130, 1640, 1130, 1722)), 5, (.1, 1)) * m)
# ---- arms and shoulders without sleeves
def fill(old, bad, s=9):  # skin over what does not belong there, in the colours of the skin around it
    good = (skin(old) & (lum(old) > 196)).astype(np.uint8); good = cv2.erode(good, np.ones((5, 5), np.uint8)).astype(np.float32) * (1 - (bad > .02)); o = old[..., :3].copy(); w = np.zeros(good.shape, np.float32); v = np.zeros_like(o)
    for r in (s, s * 2.5, s * 6): g = soft(good, r); q = np.dstack([soft(old[..., k] * good, r) for k in range(3)]); t = np.clip(g * 4, 0, 1) * (1 - w); v += q / np.maximum(g, 1e-5)[..., None] * t[..., None]; w += t
    o = old.copy(); m = (bad * w)[..., None]; o[..., :3] = o[..., :3] * (1 - m) + v / np.maximum(w, 1e-5)[..., None] * m; return o
def tone(old): m = skin(old) & (lum(old) > 205); return np.median(old[m][:, :3], 0)
def like(n): at = ORG[:]; t = tone(rd(n)); ORG[:] = at; return t  # the skin of another picture
def limb(c, o, i, sk, shade=((0, .8), (0, .5)), ends=((1, 1), (1, 1)), a=None):
    """a bare piece of an arm between its outer and its inner edge. shade: from where to where the inner and the outer side are darker, 0 to 1 along the arm"""
    m = c.area(np.vstack([o, i[::-1]])) if a is None else a; c.put(sk, m); part = lambda q, k: q[int(len(q) * k[0]):max(int(len(q) * k[1]), int(len(q) * k[0]) + 3)]
    c.put(ROSY, soft(c.line(part(i, shade[0]), 34, (.9, 0)), 9) * m, .85); c.put(ROSY, soft(c.line(part(o, shade[1]), 13, (1, 0)), 3.5) * m, .75); c.put(LINEART, np.maximum(c.line(o, 3.7, ends[0]), c.line(i, 3.7, ends[1]))); return m
UPPER = {'S_upL': (P(886, 556, 874, 620, 868, 680, 864, 740, 861, 790, 858, 840, 856, 890, 853, 940, 849, 980, 843, 1022), P(972, 566, 973, 620, 972, 680, 968, 740, 963, 790, 957, 840, 951, 890, 945, 940, 941, 980, 940.5, 1022), 640),
    'S_upR': (P(1432, 580, 1444, 630, 1450, 690, 1453, 740, 1455, 790, 1457, 840, 1459, 890, 1462, 940, 1466, 980, 1471, 1022), P(1346, 566, 1345, 620, 1346, 680, 1350, 740, 1355, 790, 1360, 840, 1366, 890, 1371, 940, 1374, 980, 1374.5, 1022), 640),
    'W_upL': (P(884, 590, 874, 650, 868, 710, 858, 770, 845, 830, 832, 890, 820, 945, 810, 990, 801, 1027), P(985, 630, 990, 662, 1000, 692, 1001, 716, 996, 742, 987, 768, 973, 800, 954, 850, 936, 900, 924, 945, 916, 990, 913, 1027), 684),
    'W_upR': (P(1462, 610, 1476, 652, 1482, 700, 1485, 750, 1490, 800, 1496, 850, 1502, 900, 1507, 950, 1509, 1000, 1508, 1040, 1508, 1070), P(1370, 600, 1374, 680, 1383, 740, 1392, 800, 1400, 850, 1405, 900, 1405, 950, 1401, 1000, 1396, 1045, 1395, 1070), 628)}
def upper(n):  # upper arm: the old shoulder, everything below is new
    old = rd(n); o, i, y0 = UPPER[n]; o, i = curve(o), curve(i); c = Cloth(np.zeros_like(old)); y = ROW(c.h); sk = tone(old); m = limb(c, o, i, sk, ((.22, .84), (0, .8)), ((1, 1), (.25 if n != 'W_upL' else .05, 1))); old = fill(old, ((lum(old) < 150) & (COL(c.w) > o[0, 0] + 25) & (COL(c.w) < 1392) & (y > 566) & (old[..., 3] > 0)).astype(np.float32)) if n == 'W_upR' else old
    near = soft(c.area(P(958, 626, 1030, 626, 1030, 720, 958, 720)), 4) if n == 'W_upL' else 0; c.swap(old, np.clip((y0 - y) / 14 + .5, 0, 1) * np.ones((1, c.w), np.float32) * (1 - near)); c.i[..., 3] *= 1 if n != 'W_upL' else np.where(y < 628, np.clip((1012 - 22 * np.clip((y - 545) / 25, 0, 1) - COL(c.w)) / 22, 0, 1), 1); end_ = (ORG[1] + c.h - EDGE); c.i[..., 3] *= np.clip((end_ - y) / 12, 0, 1); return c.i
LOWER = {'S_lowL': (P(845.5, 1000, 842, 1022, 837, 1056, 830, 1092, 822, 1122, 814, 1156), P(940.5, 1000, 940.5, 1022, 938.5, 1056, 934, 1092, 929, 1122, 920, 1156), 1096),
    'S_lowR': (P(1469, 1000, 1471, 1022, 1475, 1056, 1481, 1092, 1489, 1122, 1498, 1156), P(1374.5, 1000, 1374, 1022, 1374, 1056, 1377, 1092, 1382, 1122, 1391, 1156), 1096),
    'W_lowL': (P(821, 936, 810, 990, 801, 1027, 786, 1064, 767, 1100, 751, 1144, 738, 1200, 727, 1260, 712, 1328), P(925, 936, 916, 990, 913, 1027, 907, 1064, 898, 1100, 883, 1144, 860, 1188, 832, 1231, 806, 1263, 785, 1293, 766, 1328), 1086),
    'W_lowR': (P(1508, 970, 1509, 1000, 1508, 1040, 1510, 1074, 1516, 1104, 1532, 1144), P(1403, 970, 1401, 1000, 1396, 1045, 1394, 1074, 1396, 1104, 1405, 1144), 1092)}
def lower(n):  # forearm: the old one without the shadow of the sleeve
    old = rd(n); o, i, y1 = LOWER[n]; o, i = curve(o), curve(i); c = Cloth(np.zeros_like(old)); y = ROW(c.h); limb(c, o, i, like(n.replace('low', 'up')), ((.42, .98), (.5, .98)) if n != 'W_lowL' else ((.3, .95), (.5, .98))); t = np.clip((y - y1) / 26 + .5, 0, 1) * np.ones((1, c.w), np.float32)
    if n == 'W_lowL': t = t * (1 - np.clip(1.6 * soft(c.line(i, 46), 4) * np.clip((1318 - y) / 24, 0, 1), 0, 1) * (COL(c.w) > 770)); t = np.maximum(t, (y > 1318))
    c.swap(old, t); c.i[..., 3] *= np.clip((y - ORG[3]) / 8, 0, 1); return c.i

# ---- boots and leggings: everything follows the edges of the leg
class Leg:
    def __init__(s, i, y0, y1, fix=(), only=None):
        """fix: (side, [(y, x), ...]): rows where a bow hides the edge, from the first to the last point"""
        a = (i[..., 3] > 128) & ~pink(i); a = a & only if only is not None else a; s.y0 = y0; s.L, s.R = np.full(y1 - y0, np.nan), np.full(y1 - y0, np.nan)
        for y in range(y0, y1):
            x = np.where(a[y - ORG[1]])[0] + ORG[0] if 0 <= y - ORG[1] < len(a) else []
            if len(x): s.L[y - y0], s.R[y - y0] = x[0], x[-1] + 1
        t = np.arange(y1 - y0)
        for side, q in fix: e = s.L if side == 'L' else s.R; q = curve(P(*[v for p in q for v in p])); r = np.arange(int(q[0, 0]), int(q[-1, 0])); e[r - y0] = np.interp(r, q[:, 0], q[:, 1])
        for e in (s.L, s.R): ok = ~np.isnan(e); e[:] = np.interp(t, t[ok], e[ok]); e[:] = cv2.GaussianBlur(np.pad(e, 20, 'edge')[None], (0, 0), 4)[0][20:-20]
    def at(s, u, y): y = np.asarray(y, np.float32); t = np.arange(len(s.L)) + s.y0; l, r = np.interp(y, t, s.L), np.interp(y, t, s.R); return np.stack([l + (r - l) * u, y], -1).astype(np.float32)
    def along(s, u0, u1, y0, y1): y = np.arange(y0, y1, 6.); return s.at(np.linspace(u0, u1, len(y)), y)
    def rim(s, c, l, r, w=5, inset=2): return np.maximum(c.line(s.along(0, 0, *l) + P(inset, 0), w), c.line(s.along(1, 1, *r) - P(inset, 0), w))  # the lines on both sides
    def across(s, y, bend, tilt=0, n=24): t = np.linspace(0, 1, n); q = s.at(t, np.full(n, float(y))); q[:, 1] += bend * (1 - (2 * t - 1) ** 2) + tilt * (t - .5); return q
    def bend(s, side, *q): e = s.L if side == 'L' else s.R; q = curve(P(*q)); r = np.arange(int(np.ceil(q[0, 1])), int(q[-1, 1])); v = np.interp(r, q[:, 1], q[:, 0]); a, b = e[r[0] - s.y0 - 1] - v[0], e[r[-1] - s.y0 + 1] - v[-1]; e[r - s.y0] = v + a * np.clip(1 - (r - r[0]) / 60, 0, 1) ** 2 + b * np.clip(1 - (r[-1] - r) / 60, 0, 1) ** 2  # another edge between the first and the last point
    def flare(s, yl, yr, d=7): t = np.arange(len(s.L)) + s.y0; s.L = s.L - d * np.exp(-np.maximum(t - yl, 0) / 110) * (t >= yl); s.R = s.R + d * np.exp(-np.maximum(t - yr, 0) / 110) * (t >= yr)  # the shaft stands off a little
    def mask(s, h, w, y0, y1): x = COL(w); m = np.zeros((h, w), np.float32); r = slice(y0 - s.y0, y1 - s.y0); m[y0 - ORG[1]:y1 - ORG[1]] = np.clip(x - s.L[r, None] + .5, 0, 1) * np.clip(s.R[r, None] - x + .5, 0, 1); return m
def thigh(i, y1):  # the bare skin above the stocking, without the bows
    m = (skin(i) | pink(i)).astype(np.uint8); m[y1 - ORG[1]:] = 0; n, l, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))); keep = np.zeros_like(m)
    for k in range(1, n): keep |= ((l == k) & (st[k, 4] > 12000)).astype(np.uint8)
    return cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)) > 0
def full(t, body): return np.maximum(t, cv2.dilate(t, np.ones((5, 21), np.uint8)) * (body - cv2.erode(body, np.ones((21, 21), np.uint8)) > .02)) * body  # the thigh out to the edge of the leg, where the old outline was
def cover(c, m, leg, y0, ends, light=()):  # leggings instead of skin
    c.put(TIGHT, m); c.put(DEEP, soft((c.i[..., 3] < 128).astype(np.float32), 18) * m * (.45 + .55 * np.clip((ROW(c.h) - y0) / 130, 0, 1)), 1.1); [shine(c, curve(q), w, m, a, 3) for q, w, a in light]; c.put(LINE, np.maximum(c.line(leg.along(0, 0, y0, 1740), 5, ends[0]), c.line(leg.along(1, 1, y0, 1740), 5, ends[1])) * cv2.dilate(m, np.ones((9, 9), np.uint8)))
def below(c, hem): x = COL(c.w)[0]; return np.clip(ROW(c.h) - np.interp(x, hem[:, 0], hem[:, 1])[None] + .5, 0, 1).astype(np.float32)  # everything under the upper edge of a boot
def way(leg, lace, y0, y1, foot):  # the middle of the lacing: down the shaft (lace: where across the leg, above and below), then over the instep
    y = np.arange(y0, y1 + 1, (y1 - y0) / 12); return curve(np.vstack([leg.at(np.interp(y, [y0, y1], lace), y), foot]), n=20)
def creases(c, m, Q):  # folds of the leather
    for q, w in Q: q = curve(q); c.put(DEEP, soft(c.line(q + P(0, w * .8), w * 1.5, (.1, 0)), 2.5) * m, .95); c.put(GLOW, soft(c.line(q, w * .8, (.1, 0)), 1.2) * m, .8); c.put(SHINE, c.line(q[:len(q) * 2 // 3] - P(0, w * .1), w * .3, (.1, 0)) * m, .75)
def lacing(c, m, mid, w, step=47.):
    """a long tongue under crossed laces. mid: from the upper edge of the boot to the cap of the toes, w: half the width of the gap above and below"""
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(mid, axis=0).T))]; n = max(4, int(round((d[-1] - 30) / step))); t = np.r_[0, np.linspace(26, d[-1] - 4, n)]; at = lambda t: np.stack([np.interp(t, d, mid[:, k]) for k in (0, 1)], -1); p, e = at(t), at(t + 6) - at(t - 6); e /= np.hypot(*e.T)[:, None]; e = np.c_[-e[:, 1], e[:, 0]]
    h = (np.interp(t, [0, d[-1]], w) + 9 * np.exp(-t / 34))[:, None]; q, r = p + e * h, p - e * h; f = lambda z: curve(z, n=10)  # q left, r right
    c.put(DEEP, c.area(np.vstack([f(q), f(r)[::-1]])) * m); c.put(BOOT, soft(c.line(f(p), float(h.mean()) * 1.1), 3) * m, .9); c.put(GLOW, soft(c.line(f(p - e * -h * .25), 5, (.2, .3)), 2) * m, .4)
    for z, k in ((q, 1), (r, -1)): c.put(LINE, c.line(f(z), 4.4)); c.put(MID, c.line(f(z + e * k * 6), 7, (.8, .5)) * m); c.put(GLOW, c.line(f(z + e * k * 3.4), 2.1, (.8, .4)) * m, .9); c.put(LINE, c.line(f(z + e * k * 17), 2.6, (.6, .4)) * m, .9)
    a, b = q + e * 8, r - e * 8
    for j in range(1, len(t) - 1):
        for x, y in ((a[j], b[j + 1]), (b[j], a[j + 1])): z = np.array([x, (x + y) / 2, y]); c.put(LINE, c.line(z, 9)); c.put((112, 98, 128), c.line(z, 5)); c.put(SHINE, c.line(z + P(-.5, -1.1), 1.7, (.3, .3)), .85)
    for j in range(1, len(t)): stud(c, a[j], 5.2); stud(c, b[j], 5.2)
    return q, r
def boot(c, leg, m, hem, mid, light, folds=(), w=(23, 14), body=None, soles=()):
    """high laced boots. m: where the boot is; hem: its upper edge from left to right, mid: the way of the lacing; soles: old drawing that stays (toe, platform, heel) begins below this seam"""
    body = m if body is None else body; c.put(DEEP, soft(m, 11) * body * (1 - m), .95); c.put(BOOT, m); c.put(DEEP, soft(1 - np.clip(body, 0, 1), 13) * m, 1.2)
    for q, v, a in light: shine(c, curve(q) if len(q) < 30 else q, v, m, a, 3)
    creases(c, m, folds); rim = np.clip(soft(cv2.dilate((m > .5).astype(np.uint8), np.ones((9, 9), np.uint8)), .8), 0, 1); i = np.hypot(*(hem - mid[0]).T).argmin(); q, r = lacing(c, np.maximum(m, soft(m, 1)), mid, w)
    for z, a in ((np.vstack([hem[hem[:, 0] < q[0, 0]] if hem[0, 0] < hem[-1, 0] else hem[:i], q[:1]]), 1), (np.vstack([r[:1], hem[hem[:, 0] > r[0, 0]] if hem[0, 0] < hem[-1, 0] else hem[i:]]), .8)):  # the edge of the shaft, open where the tongue is
        z = curve(z[::max(1, len(z) // 9)] if len(z) > 18 else z); g = np.gradient(z, axis=0); g /= np.maximum(np.hypot(*g.T), 1e-6)[:, None]; u = np.c_[-g[:, 1], g[:, 0]]; c.put(LINE, c.line(z + u * 3, 11) * rim); c.put(MID, c.line(z + u * 7, 8) * m); c.put(SHINE if a == 1 else GLOW, c.line((z + u * 5.6)[len(z) // 10: len(z) * 8 // 10], 3, (.1, .1)) * m, .95); c.put(LINE, c.line(z + u * 20, 2.6) * m, .9); c.put(GLOW, c.line(z + u * 23, 1.6, (.2, .2)) * m, .5)
    e = q[0] - r[0]; e = e / np.hypot(*e); u = np.array([-e[1], e[0]]); u = u if u[1] < 0 else -u; g = mid[0]; top = curve(np.array([q[0] - e * 2, g + e * 17 + u * 9, g + u * 11, g - e * 17 + u * 9, r[0] + e * 2])); z = c.area(np.vstack([top, (r[:3])[:, :], (q[:3])[::-1]])); y = c.area(np.vstack([top, r[1:2], q[1:2]])); c.put(BOOT, y); c.put(DEEP, soft(c.line(np.array([q[0], (q[1] + r[1]) / 2, r[0]]), 10), 4) * y, .7); c.put(LINE, c.line(top, 4.6)); c.put(MID, c.line(top - u * 6, 6, (.3, .3)) * y); c.put(GLOW, c.line(top[:len(top) * 2 // 3] - u * 5, 2.2, (.2, 0)) * y, .95)  # the end of the tongue
    [stud(c, z, 5.4) for z in (q[1] + (q[1] - r[1]) / np.hypot(*(q[1] - r[1])) * 8, r[1] - (q[1] - r[1]) / np.hypot(*(q[1] - r[1])) * 8)]
    for z in soles: c.put(LINE, c.line(curve(z), 5, (.4, .4))); c.put(GLOW, c.line(curve(z)[8:-8] + P(0, 6), 2.2, (.1, .1)), .8)
FOOT = {'S': (P(904, 2470, 903, 2600, 892, 2645, 885, 2682, 890, 2722, 902, 2764, 920, 2794, 948, 2806, 966, 2806, 1000, 2801, 1031, 2797, 1022, 2765, 1010, 2712, 996, 2650, 986, 2590, 981, 2540, 979, 2470), P(953, 2560, 962, 2640, 976, 2712, 990, 2776), P(908, 2782, 930, 2802, 962, 2811, 1000, 2806, 1036, 2801)),
    'WA': (P(1286, 2480, 1296, 2530, 1307, 2570, 1312, 2616, 1304, 2660, 1296, 2700, 1303, 2735, 1326, 2776, 1352, 2812, 1382, 2838, 1420, 2844, 1440, 2840, 1480, 2830, 1510, 2826, 1488, 2780, 1458, 2710, 1428, 2640, 1404, 2570, 1392, 2530, 1380, 2480), P(1366, 2560, 1398, 2650, 1430, 2730, 1460, 2800), P(1336, 2796, 1364, 2824, 1400, 2844, 1437, 2849, 1480, 2840, 1520, 2834)),
    'WB': (P(972, 2340, 964, 2390, 956, 2415, 940, 2445, 922, 2485, 922, 2515, 931, 2555, 942, 2592, 960, 2620, 985, 2626, 1008, 2614, 1046, 2607, 1036, 2550, 1028, 2490, 1028, 2440, 1036, 2400, 1048, 2370, 1060, 2340), P(1010, 2390, 1000, 2460, 1003, 2530, 1014, 2592), P(938, 2602, 960, 2626, 988, 2633, 1015, 2621, 1052, 2613)),
    'OA': (P(822, 2500, 820, 2570, 813, 2612, 802, 2655, 786, 2695, 774, 2730, 773, 2765, 784, 2812, 802, 2850, 828, 2882, 862, 2892, 890, 2888, 925, 2878, 960, 2874, 947, 2830, 933, 2770, 921, 2700, 916, 2640, 917, 2570, 919, 2500), P(880, 2620, 884, 2700, 896, 2780, 912, 2852), P(818, 2878, 840, 2894, 880, 2900, 925, 2888, 968, 2882)),
    'OB': (P(1284, 2600, 1285, 2680, 1284, 2740, 1278, 2800, 1267, 2870, 1252, 2930, 1240, 2963, 1275, 2968, 1312, 2978, 1345, 2981, 1372, 2966, 1396, 2930, 1414, 2890, 1424, 2858, 1423, 2832, 1410, 2795, 1398, 2755, 1391, 2722, 1388, 2680, 1387, 2600), P(1324, 2720, 1316, 2800, 1302, 2880, 1286, 2946), P(1232, 2970, 1275, 2977, 1316, 2989, 1350, 2982, 1370, 2968))}

# ---- the pictures
HEAD = lambda h, w, at: np.clip((at - ROW(h)) / 3 + .5, 0, 1) * np.ones((1, w), np.float32)
# what is cleaned from the skin (straps, frills), where the picture of the dress ends at the arms, and the line of the shoulders under the straps
SKINS = {'S_dress': (P(942, 562, 1002, 561, 1006, 549, 1052, 536, 1064, 562, 1160, 690, 1256, 562, 1268, 536, 1314, 549, 1318, 561, 1378, 562, 1378, 780, 942, 780), (P(870, 642, 941, 642, 946, 674, 955, 700, 953, 716, 946, 738, 870, 790), P(1450, 642, 1379, 642, 1374, 674, 1365, 700, 1367, 716, 1374, 738, 1450, 790)), (P(1000, 555, 1018, 552.5, 1036, 548, 1052, 542.5), P(1320, 555, 1302, 552.5, 1284, 548, 1268, 542.5)), (P(943, 644, 948, 674, 957, 700, 955, 730), P(1377, 644, 1372, 674, 1363, 700, 1365, 730))),
    'W_dress': (P(960, 552, 1040, 552, 1046, 530, 1090, 526, 1100, 552, 1260, 690, 1284, 560, 1300, 548, 1350, 572, 1430, 604, 1430, 800, 990, 800), (P(870, 640, 905, 667, 938, 685, 974, 701, 1002, 724, 1002, 740, 870, 800), P(1510, 640, 1417, 640, 1421.5, 660, 1417.5, 690, 1408.5, 718, 1414.5, 744, 1436, 768, 1510, 800)), (P(1036, 532.5, 1056, 534.5, 1076, 533, 1096, 529.5), P(1296, 551.5, 1314, 563, 1332, 571.5, 1354, 579)), (P(1419, 660, 1415, 690, 1406, 718, 1412, 744),))}
def bust(old, n, to, reg, cuts, lines, folds):  # the old picture above the corset, without straps and frills
    h, w = old.shape[:2]; c = Cloth(old); y = ROW(h); r = c.area(reg); a = np.maximum(old[..., 3] / 255, r * (y > 640)); bad = ((lum(old) < 172) | pink(old) | ~skin(old) | (old[..., 3] < 250)) & (a > 0) & (r > .01); bad = cv2.dilate(bad.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32) * (r > .01); bad = np.maximum(bad, c.area(P(980, 660, 1046, 668, 1046, 740, 980, 740))) if n == 'W_dress' else bad; mid = to(P(1160, 712))[0]; near = soft(c.area(curve(mid + OVAL * P(46, 62), True)), 9); o = fill(old, np.clip(soft(bad, 1.2) * 1.5, 0, 1)); flat_ = fill(o, np.clip(near * 1.3, 0, 1), 26); o[..., :3] = flat_[..., :3]
    for q in cuts: a = a * (1 - c.area(q))
    c = Cloth(np.dstack([o[..., :3], a * 255]).astype(np.float32)); on = cv2.dilate((a > .5).astype(np.uint8), np.ones((5, 5), np.uint8))
    for q in folds: q = curve(q); c.put(ROSY, soft(c.line(q, 15, (.1, .7)), 4.5) * on, .8); c.put(LINEART, c.line(q, 3.7, (.05, 1)) * on, .92)
    for q in lines: c.put(LINEART, c.line(curve(q), 3.8, (.8, .8)))
    return c.i
def dress(n, to, bottom):
    old = rd(n); c = Cloth(np.zeros_like(old)); y = ROW(c.h); L, R = to(curve(SIDE)), to(curve(mirror(SIDE))); q = to(curve(TOP)); up = np.interp(COL(c.w)[0], q[:, 0], q[:, 1])[None] ; up = np.clip(up - y + .5, 0, 1); m = c.area(np.vstack([q, R, to(curve(WAIST))[::-1], L[::-1]])); bottom(c)
    o = bust(old, n, to, *SKINS[n]); c.over(o, up); corset(c, to, m, L, R); c.put(LINE, np.maximum(c.line(L, 5), c.line(R, 5))); ribbon(c, to, old); waist(c, to); return c
def S_dress(): return dress('S_dress', same, hips).i
WEB = P(880, 630, 905, 664, 938, 682, 974, 698, 1003, 722)  # walking: the near armpit. The arm hangs in front of it and shows it when it goes up
def W_dress():
    c = dress('W_dress', to_walk, hips_walk); k = c.i[..., 3] > 250; g = to_walk(curve(TOP)); c.put(like('W_upL'), soft(c.area(P(978, 664, 1040, 660, 1056, 690, 1050, 740, 978, 740)), 4) * k * np.clip(np.interp(COL(c.w)[0], g[:, 0], g[:, 1], left=722)[None] - 3 - ROW(c.h), 0, 1)); q = curve(WEB); x, y = COL(c.w), ROW(c.h); m = c.area(np.vstack([q, P(1003, 716, 990, 630)])) * np.clip((996 - x) / 24, 0, 1); c.put(like('W_upL'), m); c.put(ROSY, soft(c.line(q, 17, (.2, .7)), 5) * np.maximum(m, c.i[..., 3] / 255), .7); c.put(LINEART, c.line(q, 3.7, (.05, 1)))
    c.i[..., 3] *= 1 - soft(np.maximum(c.area(P(1376, 500, 1376, 570, 1392, 581, 1407, 600, 1415, 622, 1417, 640, 1520, 640, 1520, 500)), c.area(P(930, 480, 1004, 480, 1000, 522, 984, 528, 971, 541, 962, 560, 957, 590, 956, 626, 930, 626))), 2.5) * (y < 646); return c.i  # round shoulders, the arms go on there
def W_back(): c = Cloth(np.zeros_like(rd('W_back'))); q = curve(P(1130, 1410, 1180, 1444, 1232, 1458, 1284, 1448, 1336, 1414)); c.put(TIGHT, c.area(np.vstack([q, P(1336, 1300, 1130, 1300)]))); c.put(LINE, c.line(q, 5)); return c.i  # what is seen between the thighs in a long step
def nothing(n): return np.zeros_like(rd(n))  # the back of the skirt
def S_leg(s):
    n = 'S_leg' + s; old = rd(n); c = Cloth(old.copy()); L = s == 'L'; z = (lambda q: same(q)) if L else (lambda q: (same(q) * P(-1, 1) + P(2309, 0))[::-1]); y = ROW(c.h)
    fix = [('L', [(2486, 893), (2530, 897), (2590, 897), (2630, 884), (2662, 872.5)])] if L else [('R', [(2486, 1416), (2530, 1412), (2590, 1412), (2630, 1425), (2662, 1437)])]
    leg = Leg(old, 1360, 2700, fix); r = np.arange(1360, 1628); e = curve(OUTL if L else OUTR); (leg.L if L else leg.R)[:268] = np.interp(r, e[:, 1], e[:, 0])
    for side, q in (('L', (855, 1540, 858, 1590, 864, 1640, 872, 1690, 882, 1740, 893, 1800, 905, 1850, 917, 1896)), ('R', (1149, 1500, 1149, 1560, 1145, 1620, 1137, 1680, 1126, 1740, 1113, 1800, 1103, 1850, 1096, 1900))) if L else (('R', (1462, 1540, 1459, 1590, 1453, 1640, 1446, 1690, 1437, 1740, 1426, 1800, 1414, 1850, 1401, 1896)), ('L', (1179, 1500, 1176, 1560, 1177, 1620, 1183, 1680, 1193, 1740, 1205, 1800, 1213, 1850, 1220, 1900))): leg.bend(side, *q)
    (leg.flare(1730, 1716) if L else leg.flare(1716, 1730)); hem = curve(z(P(868, 1732, 940, 1716, 1008, 1709, 1076, 1709, 1140, 1717)))
    body = np.maximum(leg.mask(c.h, c.w, 1360, 2660), (y >= 2660) * old[..., 3] / 255).astype(np.float32); c.i = np.dstack([lacquer(old)[..., :3], body * 255]).astype(np.float32); low = below(c, hem); foot, over, cap = FOOT['S']; m = body * low * np.maximum(y < 2660, c.area(z(foot))); tights(c, body * (1 - low)); c.put(LINE, np.maximum(c.line(leg.along(0, 0, 1360, 1740), 5), c.line(leg.along(1, 1, 1360, 1740), 5)) * (1 - low))
    u = (lambda v: v) if L else (lambda v: 1 - v); a = lambda u0, u1, y0, y1: leg.along(u(u0), u(u1), y0, y1); mid = way(leg, (u(.55), u(.62)), float(np.interp(1012 if L else 1297, hem[:, 0], hem[:, 1])) + 2, 2480, over if L else over * P(-1, 1) + P(2309, 0))
    boot(c, leg, m, hem, mid, ((a(.17, .2, 1768, 2010), 13, 1), (a(.2, .24, 2060, 2440), 12, .95), (a(.92, .9, 1770, 1960), 6, .7), (a(.9, .86, 2060, 2420), 6, .65), (z(P(918, 2600, 912, 2664, 926, 2732)), 8, .85)), ((z(P(908, 1972, 932, 1990, 962, 1994)), 7), (z(P(912, 2012, 938, 2020, 958, 2016)), 6), (z(P(1090, 1950, 1066, 1974, 1044, 1980)), 6), (z(P(898, 2508, 918, 2524, 936, 2526)), 6), (z(P(900, 2562, 918, 2572, 934, 2570)), 5), (z(P(984, 2530, 974, 2544, 966, 2546)), 5)), body=body, soles=(z(cap),))
    c.put(LINE, leg.rim(c, (1732 if L else 1722, 2664), (1722 if L else 1732, 2664))); return c.i
def W_leg(s):  # the top is round like a joint, so nothing sticks out when the leg swings
    n = 'W_leg' + s; old = rd(n); c = Cloth(old.copy()); near = s == 'A'; ankle = 2536 if near else 2346; foot, over, cap = FOOT['W' + s]; every = np.ones((c.h, c.w), np.float32)
    fix = [('L', [(1540, 966), (1575, 983), (1612, 990), (1660, 1007)]), ('L', [(2510, 1283), (2545, 1295), (2580, 1303), (2620, 1307), (2660, 1300), (2702, 1289)])] if near else [('R', [(1612, 1372), (1660, 1354), (1720, 1332), (1766, 1312)]), ('L', [(2318, 976), (2350, 965), (2380, 959), (2410, 952), (2440, 934), (2482, 914)]), ('R', [(2310, 1081), (2340, 1064), (2370, 1052), (2420, 1040), (2486, 1031)])]
    leg = Leg(old, 1290, ankle + 170, fix); leg.bend(*(('L', 899, 1370, 900, 1402, 905, 1440, 915, 1476, 930, 1510, 950, 1545, 972, 1575, 990, 1604, 1000, 1640, 1010, 1672) if near else ('R', 1412, 1370, 1414, 1400, 1417, 1440, 1416, 1480, 1410, 1522, 1398, 1560, 1384, 1592, 1370, 1622, 1354, 1662)))
    if near: leg.bend('R', 1226, 1400, 1234, 1450, 1243, 1500, 1253, 1550, 1262, 1600, 1270, 1650, 1278, 1700)
    hem = curve(P(1000, 1732, 1060, 1704, 1130, 1682, 1200, 1664, 1290, 1648) if near else P(1130, 1624, 1190, 1624, 1250, 1634, 1306, 1654, 1362, 1684)); leg.flare(*((1719, 1652) if near else (1624, 1679)), 7 if near else 6); y = ROW(c.h); low = ankle + (168 if near else 140); body = np.where(y < low, leg.mask(c.h, c.w, 1290, ankle + 170), old[..., 3] / 255); hx, hy, r = (1080, 1380, 181) if near else (1320, 1400, 95)
    body = np.where(y < hy, np.minimum(body, np.clip(r - np.hypot(COL(c.w) - hx, y - hy) + .5, 0, 1)), body).astype(np.float32); c.i = np.dstack([lacquer(old)[..., :3], body * 255]).astype(np.float32); low_ = below(c, hem); t = body * (1 - low_); m = body * low_ * np.maximum(y < low, c.area(foot))
    a = np.linspace(0, 1, 20); arc = np.c_[hx + (2 - r if near else r - 2) * np.cos(a), hy - (r - 2) * np.sin(a)]; cover(c, t, leg, hy, ((1, 1), (0, 1))[::1 if near else -1], ((P(944, 1470, 958, 1516, 980, 1566), 13, .9), (P(1098, 1446, 1084, 1500, 1084, 1556, 1098, 1612), 13, .8)) if near else ((P(1392, 1440, 1386, 1510, 1366, 1580), 9, .75), (P(1306, 1440, 1309, 1490, 1302, 1540, 1288, 1586), 11, .75))); c.put(LINE, c.line(arc, 5, (1, .4)) * body)
    if near: mid = way(leg, (.6, .68), 1672, 2480, over); light = ((leg.along(.17, .2, 1760, 1980), 13, 1), (leg.along(.18, .22, 2030, 2450), 13, 1), (leg.along(.92, .9, 1710, 1900), 6, .7), (leg.along(.9, .88, 2000, 2400), 6, .65), (P(1330, 2620, 1346, 2690, 1376, 2766), 9, .85)); folds = ((P(1136, 1900, 1164, 1916, 1190, 1914), 7), (P(1146, 1946, 1172, 1954, 1196, 1948), 6), (P(1298, 1900, 1282, 1920, 1268, 1924), 6), (P(1282, 2508, 1306, 2520, 1326, 2518), 6), (P(1302, 2566, 1322, 2574, 1340, 2570), 5), (P(1402, 2560, 1394, 2574, 1384, 2578), 5))
    else: mid = way(leg, (.56, .6), 1642, 2300, over); light = ((leg.along(.18, .2, 1670, 1830), 11, .9), (leg.along(.18, .22, 1960, 2270), 12, .9), (leg.along(.92, .9, 1740, 1880), 5, .6), (leg.along(.88, .86, 1980, 2230), 6, .6), (P(952, 2470, 950, 2520, 960, 2580), 7, .75)); folds = ((P(1084, 1870, 1110, 1884, 1134, 1880), 6), (P(1066, 1916, 1094, 1922, 1118, 1914), 6), (P(1268, 1880, 1250, 1896, 1236, 1898), 5), (P(962, 2352, 982, 2362, 996, 2358), 5), (P(1046, 2366, 1036, 2378, 1024, 2380), 5))
    boot(c, leg, m, hem, mid, light, folds, (24, 15) if near else (20, 13), body, (cap,)); c.put(LINE, leg.rim(c, (hem[0, 1] - 8, low + 3), (hem[-1, 1] - 2, low + 3)) * cv2.dilate(low_, np.ones((3, 3), np.uint8))); return c.i
# hands on the seat: the edges of the forearm, where the old hand begins, and what of its picture is used
FORE = {'L': (P(783, 1130, 776, 1190, 766, 1240, 754, 1295, 741, 1350, 731, 1410, 722, 1470, 708, 1536, 686, 1600, 656, 1654, 620, 1694, 583, 1717), P(885.5, 1130, 880.5, 1190, 878, 1240, 873, 1295, 862, 1350, 845, 1412, 821, 1476, 794, 1540, 764, 1604, 733, 1664, 704, 1716, 684, 1754, 667, 1780, 646, 1791), P(584, 1715, 592, 1736, 596, 1756, 630, 1768, 655, 1778, 649, 1789), P(420, 1812, 420, 1766, 500, 1741, 540, 1729, 582, 1712)),
        'R': (P(1447, 1130, 1453, 1190, 1460, 1240, 1467, 1295, 1475, 1350, 1484, 1410, 1500, 1470, 1520, 1536, 1546, 1600, 1578, 1656, 1612, 1702, 1648, 1727), P(1344.5, 1130, 1348.5, 1190, 1348, 1240, 1349, 1295, 1356, 1350, 1373, 1412, 1398, 1476, 1426, 1540, 1457, 1604, 1488, 1664, 1517, 1716, 1536, 1756, 1552, 1784, 1574, 1796), P(1650, 1727, 1640, 1746, 1622, 1760, 1601, 1769, 1580, 1774, 1562, 1782, 1569, 1793), P(1800, 1816, 1800, 1784, 1692, 1739, 1652, 1721))}
def O_fore(s):  # the wide old skirt hid most of the forearms, now they are seen down to the wrist
    old = rd('O_fore' + s); c = Cloth(np.zeros_like(old)); o, i = (curve(q) for q in FORE[s][:2]); seam, rest = FORE[s][2:]; z = curve(seam); y = ROW(c.h); top = np.clip((y - 1140) / 26, 0, 1); far = P(-9, 4) * ((1, 1) if s == 'L' else (-1, 1)) * np.linspace(1, 0, len(z))[:, None]
    m = c.area(np.vstack([o, z + far, i[::-1]])) * top; hand = c.area(np.vstack([z, rest])); c.put(like('S_upL'), m); n = len(i); c.put(ROSY, soft(c.line(i[n // 5:], 40, (.05, .3)), 10) * m, .8)
    c.put(HAND, soft(c.line(z, 34), 9) * m, 1.35); c.put(HAND, c.line(z, 9) * m); c.over(np.dstack([old[..., :3], np.maximum(old[..., 3], c.i[..., 3])]), old[..., 3] / 255 * hand)  # the hand is the old one, the shadow at the wrist hides where it begins
    c.put(LINEART, np.maximum(c.line(o, 3.8, (1, .6)), c.line(i, 3.8, (1, .6))) * top); return c.i
def O_legs():
    old = rd('O_legs'); c = Cloth(old.copy()); y, x = ROW(c.h), COL(c.w); dome = curve(P(905, 1846, 872, 1806, 851, 1750, 855, 1694, 882, 1650, 932, 1617, 1000, 1605, 1062, 1620, 1106, 1660, 1129, 1722)), curve(P(1131, 1724, 1152, 1684, 1192, 1654, 1250, 1640, 1312, 1655, 1356, 1696, 1384, 1750, 1380, 1802, 1358, 1850))
    b = c.area(np.vstack([*dome, P(1700, 1850, 1700, 3190, 600, 3190, 600, 1846)])); split = np.interp(y[:, 0], [1600, 1720, 1800, 1870, 1950, 2100, 2300], [1129, 1129, 1133, 1126, 1113, 1118, 1120])[:, None]
    A = Leg(old, 1850, 2790, [('L', [(2536, 814), (2570, 812), (2610, 808), (2650, 797), (2690, 780), (2722, 769), (2742, 766)])], x < split); B = Leg(old, 1850, 2890, [('R', [(2636, 1394), (2680, 1394), (2720, 1396), (2752, 1403), (2790, 1415), (2830, 1428), (2856, 1431)])], x >= split)
    body = np.where(y < 1870, np.maximum(old[..., 3] / 255 * ~(pink(old) & (y > 1840)), 0), np.maximum(np.where(y < 2736, A.mask(c.h, c.w, 1850, 2740), old[..., 3] / 255 * (x < 1100)), np.where(y < 2846, B.mask(c.h, c.w, 1850, 2850), old[..., 3] / 255 * (x > 1100)))); body = np.maximum(body, c.area(P(1290, 1790, 1379, 1790, 1370, 1832, 1354, 1856, 1338, 1874, 1329, 1890, 1290, 1890))); body = np.maximum(body, c.area(P(1352, 1800, 1440, 1796, 1400, 1833, 1366, 1853, 1344, 1867))); up = c.area(np.vstack([curve(LAPL), curve(LAPR)[::-1]])) * np.clip((y - 1512) / 4, 0, 1); body = np.where(y < 1870, np.maximum(up, body * b), body); t = (1 - b) * body * (y < 1870); c.i = np.dstack([lacquer(old)[..., :3], body * 255]).astype(np.float32)
    lap(c, t); c.put(LINE, np.maximum(c.line(curve(LAPL), 5), c.line(curve(LAPR), 5)) * (y > 1512) * (1 - b))
    for leg, m, hem, lace, top, light, folds, y1, k in ((A, b * body * (x < split), dome[0], (.5, .6), P(1000, 1609, 1001, 1700, 1001, 1790, 998, 1870), ((P(880, 1786, 878, 1740, 894, 1694, 932, 1662), 13, 1), (A.along(.2, .22, 1990, 2540), 13, 1), (A.along(.9, .88, 1990, 2480), 6, .7), (P(816, 2690, 808, 2740, 826, 2810), 9, .8)), ((P(924, 1884, 948, 1898, 972, 1898), 7), (P(1100, 1880, 1072, 1898, 1044, 1902), 6), (P(818, 2544, 836, 2556, 854, 2554), 6), (P(812, 2606, 832, 2614, 850, 2610), 5), (P(918, 2570, 906, 2582, 896, 2584), 5)), 2560, 'OA'),
        (B, b * body * (x >= split), dome[1], (.48, .42), P(1240, 1646, 1229, 1730, 1220, 1810, 1214, 1880), ((P(1158, 1776, 1160, 1736, 1184, 1700, 1222, 1680), 11, .9), (B.along(.14, .15, 2010, 2640), 11, 1), (B.along(.86, .84, 2010, 2600), 7, .8), (P(1394, 2800, 1400, 2850, 1384, 2910), 8, .7)), ((P(1142, 1896, 1164, 1908, 1184, 1906), 6), (P(1324, 1892, 1298, 1908, 1272, 1908), 7), (P(1284, 2640, 1300, 2652, 1312, 2652), 5), (P(1392, 2646, 1376, 2658, 1360, 2656), 6)), 2660, 'OB')):
        foot, over, cap = FOOT[k]; mid = curve(np.vstack([top, way(leg, lace, 1950, y1, over)[::20]])); boot(c, leg, m * np.maximum(y < (2736 if leg is A else 2846), c.area(foot)), hem, mid, light, folds, (25, 14), body, (cap,)); n = 2738 if leg is A else 2848; c.put(LINE, leg.rim(c, (1858 if leg is A else 1960, n), (1960 if leg is A else 1880, n)))
    c.put(LINE, c.line(curve(P(1129, 1712, 1133, 1800, 1126, 1870, 1113, 1956)), 5.5)); return c.i
def O_skirt():  # over the lap: the end of the corset, the hips; further down it is the same picture as the legs, so it may fade out there
    c = Cloth(np.zeros_like(rd('O_skirt'))); y = ROW(c.h); L, R = curve(LAPL), curve(LAPR); L, R = L[L[:, 1] < 1604], R[R[:, 1] < 1604]; m = c.area(np.vstack([L, R[::-1], curve(P(902, 1300, 1000, 1318, 1114, 1324, 1230, 1318, 1330, 1300))[::-1]])); lap(c, m); c.put(LINE, np.maximum(c.line(L, 5), c.line(R, 5))); c.i[..., 3] *= np.clip((1596 - y) / 40, 0, 1); tail(c, to_lap)
    k = lambda q: same(q) * P(1.125, 1.125) + P(-195, 66.3); q = P(983, 1072, 984, 1108); m = c.area(np.vstack([k(q), k(mirror(q))[::-1]])) * np.clip((y - 1278) / 10, 0, 1)  # a little of the corset above the waist, there the picture of the upper body ends
    c.put(LAC, m); c.put(DEEP, m, .8); seams(c, k, m, (P(1040, 1060, 1043, 1080, 1046, 1106), P(1104, 1060, 1105, 1085, 1106, 1112))); c.put(LINE, np.maximum(c.line(k(q), 5), c.line(k(mirror(q)), 5)) * np.clip((y - 1278) / 10, 0, 1)); b = Cloth(np.zeros_like(c.i)); busk(b, k, 1072, 1112, ()); c.over(b.i, np.clip((y - 1278) / 10, 0, 1) * np.ones((1, c.w), np.float32)); waist(c, to_lap); return c.i
def C_top():  # arms crossed: the old shoulders, forearms and the hand stay, between them the upper arms are new
    old = rd('C_top'); to = to_cross; c = Cloth(np.zeros_like(old)); y, x = ROW(c.h), COL(c.w); one = np.ones((c.h, c.w), np.float32); sk = tone(old); L, R = to(curve(SIDE)), to(curve(mirror(SIDE))); q = to(curve(TOP)); up = np.clip(np.interp(x[0], q[:, 0], q[:, 1])[None] - y + .5, 0, 1)
    z = (skin(old) & (y > 770)).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(z, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))); arms = np.isin(l, [j for j in range(1, n) if st[j, 4] > 9000]).astype(np.uint8); arms = cv2.morphologyEx(arms, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)).astype(np.float32)
    top = curve(P(1000, 926, 1040, 921, 1090, 931, 1150, 936, 1220, 936, 1290, 940, 1340, 951, 1376, 970)); hand = c.area(curve(P(936, 800, 904, 832, 904, 862, 922, 884, 950, 900, 984, 922, 1016, 940, 1070, 944, 1060, 860, 1010, 800), True))
    ol, or_ = curve(P(888, 630, 885, 690, 884, 750, 885, 810, 887, 860, 891, 910, 899, 950, 910, 986)), curve(P(1486, 640, 1490, 700, 1492, 760, 1492, 820, 1490, 880, 1485, 935, 1475, 985, 1465.5, 1015, 1458, 1030, 1454.5, 1040, 1450.5, 1050))
    upl, upr = c.area(np.vstack([ol, P(960, 985, 1010, 930, 1030, 800, 1030, 640)])), c.area(np.vstack([or_, P(1400, 1040, 1370, 975, 1390, 900, 1380, 640)])); new = np.maximum(upl, upr); c.put(sk, new); c.put(ROSY, soft(np.maximum(c.line(L[:70], 44, (.6, .2)), c.line(R[:70], 44, (.6, .2))), 11) * new, .9); c.put(ROSY, soft(np.maximum(c.line(ol, 13, (1, 0)), c.line(or_, 13, (1, 0))), 3.5) * new, .7); c.put(LINEART, np.maximum(c.line(ol, 3.7), c.line(or_, 3.7)))
    o = bust(old, 'C_top', to, P(1000, 548, 1056, 546, 1062, 534, 1096, 530, 1110, 556, 1204, 690, 1300, 566, 1308, 552, 1346, 566, 1356, 580, 1410, 590, 1410, 790, 1000, 790), (), (P(1052, 534.5, 1068, 537.5, 1084, 538, 1100, 535), P(1300, 554, 1318, 562, 1336, 569.5, 1356, 576)), ()); c.swap(o, np.clip((646 - y) / 12 + .5, 0, 1) * one); c.over(o, up * c.area(P(1000, 600, 1000, 800, 1400, 800, 1400, 600)))
    for f in (P(1004, 632, 1008, 664, 1015, 694, 1012, 716), P(1404, 648, 1400, 680, 1391, 712, 1395, 738)): f = curve(f); c.put(ROSY, soft(c.line(f, 15, (.1, .7)), 4.5), .8); c.put(LINEART, c.line(f, 3.7, (.05, 1)), .92)
    b = Cloth(np.zeros_like(old)); m = b.area(np.vstack([q, R, to(curve(WAIST))[::-1], L[::-1]])); corset(b, to, m, L, R); b.put(LINE, np.maximum(b.line(L, 5), b.line(R, 5))); waist(b, to, False); c.over(b.i, one); ribbon(c, to, old)
    gone = np.maximum(c.area(np.vstack([top, P(1376, 880, 1000, 880)])) * (1 - hand), c.area(P(860, 700, 1010, 700, 1010, 800, 960, 800, 900, 830, 896, 862, 912, 884, 944, 902, 978, 924, 940, 936, 900, 960, 860, 960)) * (1 - hand)); crease = curve(P(1405, 932, 1394, 954, 1376, 971, 1350, 988)); below_ = c.area(np.vstack([top, P(1400, 1010, 1000, 1010)])); hand = hand * (1 - below_)
    right = np.maximum.reduce([c.area(np.vstack([crease, P(1350, 1002, 1400, 1008, 1440, 1014, 1464, 1026, 1472, 1008, 1482, 940, 1440, 926)])) * np.clip(new + arms, 0, 1), c.area(P(1046, 930, 1100, 938, 1100, 960, 1050, 956)) * below_, c.area(P(1070, 940, 1182, 940, 1176, 974, 1080, 964)) * below_, c.area(P(1206, 942, 1290, 946, 1348, 960, 1340, 974, 1226, 984)) * below_, c.area(P(1312, 942, 1346, 946, 1382, 966, 1364, 979, 1338, 981, 1312, 977)) * below_]); arms = arms * (1 - gone) * (1 - right); under = np.maximum(c.area(np.vstack([top, P(1360, 990, 1330, 988, 1230, 986, 1180, 982, 1080, 976, 1000, 960)])), right) * (1 - hand); full = np.clip(arms + under, 0, 1)
    c.put(LINE, np.clip(soft(cv2.dilate(full, np.ones((5, 5), np.uint8)), .8) * 1.4, 0, 1) * (1 - new)); c.put(sk, soft(cv2.erode(full, np.ones((3, 3), np.uint8)), .7)); gap = c.area(P(938, 820, 950, 820, 988, 834, 982, 839, 940, 838));  # between two fingers
    c.over(old, soft(cv2.erode(arms, np.ones((3, 3), np.uint8)), .8)); c.put(HAND, gap * (lum(old) < 130)); c.put(ROSY, soft(c.line(crease + P(5, 3), 12, (.3, .3)), 4), .7); n = len(top); c.put(ROSY, soft(c.line(top[n * 7 // 10:] + P(-3, 9), 15, (0, .8)), 4.5) * below_ * full, .85); c.put(LINEART, np.maximum(c.line(crease, 3.4, (.6, .5)), c.line(curve(P(1290, 996, 1322, 989, 1352, 987)), 2.6, (.3, .7)))); c.i[..., 3] = np.maximum(c.i[..., 3], full * 255); c.i[..., 3] *= np.clip((1157 - y) / 6, 0, 1); return c.i  # it ends above the hook at the waist
JOBS = {'S_dress': S_dress, 'W_dress': W_dress, 'W_back': W_back, 'C_top': C_top, 'O_foreL': lambda: O_fore('L'), 'O_foreR': lambda: O_fore('R'), 'O_legs': O_legs, 'O_skirt': O_skirt, 'S_legL': lambda: S_leg('L'), 'S_legR': lambda: S_leg('R'), 'W_legA': lambda: W_leg('A'), 'W_legB': lambda: W_leg('B'),
    **{n: (lambda n=n: upper(n)) for n in UPPER}, **{n: (lambda n=n: lower(n)) for n in LOWER}, **{n: (lambda n=n: nothing(n)) for n in ('S_back', 'O_back', 'S_cuffL', 'S_cuffR', 'W_cuffR')}}
def job(n):  # paints a part and tells whether it reaches over the box of the old one
    cv2.setNumThreads(1); i = JOBS[n](); q = cv2.boundingRect((i[..., 3] > 6).astype(np.uint8)); wr(n, i); b = cv2.boundingRect((cv2.imread(A + n + '.png', -1)[..., 3] > 6).astype(np.uint8)); x, y = q[0] + ORG[0], q[1] + ORG[1]; return n, [] if not q[2] else [max(0, v) for v in (b[0] - 3 - x, b[1] - 3 - y, x + q[2] - b[0] - b[2] - 3, y + q[3] - b[1] - b[3] - 3)]
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(int(os.environ.get('CORES', 4))) as pool:
        for n, over in pool.imap_unordered(job, sys.argv[1:] or JOBS, 1): print(n, *(('ragt über das alte Bild (l, o, r, u):', over) if any(over) else ('leer' if not over else 'passt',)), flush=True)
