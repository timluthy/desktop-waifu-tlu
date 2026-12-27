# python3 tools/art/hoodie.py [part ...]: her "Claude Code" clothes: hoodie, pleated skirt, striped stockings, chunky boots. teile/*.png -> teile/claude/*.png, same canvas and place as the first set (see outfit.py)
# Designed once for the standing picture and bent into the others with the points of the figure. The boots are one picture (teile/boot.png, left foot, seen as she stands) that is fitted to every foot.
import os, sys, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import outfit as o
from outfit import A, P, Cloth, ORG, ROW, COL, curve, soft, lum, pink, skin, rd, to_walk, same, mirror, warp, two
from PIL import Image, ImageDraw, ImageFont
o.EDGE = 110; o.OUT = OUT = A + 'claude/'; os.makedirs(OUT, exist_ok=True)
INK, DARK, SHADE, BASE, HI = (22, 10, 17), (30, 20, 28), (43, 32, 41), (64, 50, 61), (84, 68, 81)  # cloth, dark to light
ROSE, ROSED, ROSEL, ORANGE, METAL, PAPER = (228, 116, 148), (176, 76, 108), (249, 163, 186), (240, 126, 98), (150, 138, 150), (250, 246, 250)
SKINC, SKIND = (254, 226, 222), (240, 186, 184)
FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
def low(x, y): y1 = (y + 4 - 268 * .0684) / .9316; return [x, y, x + 18.5 + (y1 - 268) * .0081, y1]  # below the waist nothing moves when she crosses her arms (rig.js: cross)
to_cross = warp(two([[580, 264, 598.5, 268], [552, 250, 569, 252], [606, 250, 625, 252], [440, 292, 449, 284], [718, 293, 737, 312], [424, 362, 444, 338], [734, 362, 745, 378], [580, 398, 605, 388], [459, 425, 490, 400], [699, 425, 713, 425], [388, 440, 405, 411], [768, 440, 778, 446], [489, 547, 495.5, 567.5], [668, 547, 680, 563.5], [580, 552, 595, 577], [492, 530, 503, 553], [664, 530, 675, 555]] + [low(*q) for q in ((430, 620), (722, 622), (405, 660), (744, 662), (580, 660), (421, 740), (737, 738), (580, 757))]))
# ---- prints: the little star and the two words, as masks. put on the cloth so that they follow it
def star(n=400):
    i = Image.new('L', (n, n)); d = ImageDraw.Draw(i); c = n / 2
    for k, (a, l) in enumerate(((4, .93), (33, .84), (62, .95), (90, .86), (117, .97), (149, .82), (180, .95), (211, .87), (243, .96), (270, .88), (300, .95), (331, .84))):
        t = np.radians(a); u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)]); r = c * l; d.polygon([tuple(c + q) for q in (v * 9, u * r + v * 17, u * r - v * 17, -v * 9)], 255)
    d.ellipse((c - 40, c - 40, c + 40, c + 40), 255); return np.array(i)
def words(s, h=120):
    f = ImageFont.truetype(FONT, h); x0, y0, x1, y1 = f.getbbox(s); i = Image.new('L', (x1 - x0 + 16, y1 - y0 + 16)); ImageDraw.Draw(i).text((8 - x0, 8 - y0), s, 255, f); return np.array(i)
STAR = star()
def stamp(c, img, to, at, size, turn=0, color=PAPER, m=1.0, a=1.0):  # size: how high it is, at: the middle, both in the standing picture
    h, w = img.shape; k = size / h; t = np.radians(turn); at = np.array(at, np.float32); u, v = np.array([np.cos(t), np.sin(t)]) * size / 2, np.array([-np.sin(t), np.cos(t)]) * size / 2
    p, x, y = to(np.array([at, at + u, at + v], np.float32)); M = np.array([(x - p) * 2 / h, (y - p) * 2 / h]).T; b = p - M @ np.array([w / 2, h / 2]) - np.array(ORG[:2]); z = max(1, int(round(.5 / max(k, .05))))
    s = cv2.resize(img, None, fx=1 / z, fy=1 / z, interpolation=cv2.INTER_AREA) if z > 1 else img; M2 = np.c_[M * np.array([w / s.shape[1], h / s.shape[0]]), b]
    c.put(color, cv2.warpAffine(s, M2.astype(np.float64), (c.w, c.h), flags=cv2.INTER_LINEAR).astype(np.float32) / 255 * m, a)
# ---- cloth
def fold(c, q, w, m, a=1.0, side=1): q = curve(q); c.put(SHADE, soft(c.line(q + P(side * w * .7, 2), w * 2.4, (.1, .1)), 2.2) * m, .95 * a); c.put(INK, c.line(q, max(3.2, w * .36), (.05, .05)) * m, .9 * a)
def gleam(c, q, w, m, a=.8): c.put(HI, soft(c.line(curve(q), w, (.05, .05)), 3) * m, a)
def band(c, a, b, m=1.0, dark=0):  # a pink ribbon between two lines
    q = np.vstack([a, b[::-1]]); r = c.area(q) * m; c.put(ROSE, r); c.put(ROSED, soft(c.line(b, 9), 2) * r, .8); c.put(ROSEL, c.line(a + (b - a) * .3 if len(a) == len(b) else a, 4, (.1, .1)) * r, .7); dark and c.put(SHADE, r, dark); c.put(INK, np.maximum(c.line(a, 3.6), c.line(b, 3.6)) * m)
def strap(c, q, w, m=1.0, buckle=None):
    q = curve(q); c.put(INK, c.line(q, w + 7) * m); c.put(DARK, c.line(q, w) * m); c.put(HI, c.line(q + P(0, -w * .3), 3, (.1, .1)) * m, .7)
    if buckle is not None:
        k = min(len(q) - 3, max(2, int(len(q) * buckle))); p = q[k]; d = q[k + 2] - q[k - 2]; d = d / np.hypot(*d); u = np.array([-d[1], d[0]]); r = w * .72; f = np.array([p - d * r - u * r, p + d * r - u * r, p + d * r + u * r, p - d * r + u * r, p - d * r - u * r, p + d * r - u * r], np.float32); c.put(INK, c.line(f, 14) * m); c.put(METAL, c.line(f, 6.5) * m); c.put(PAPER, c.line(f[:2] + P(0, -1), 2.4, (.1, .1)) * m, .8)
# ---- the hoodie, left half of the standing picture; the right one is its mirror picture
ARMHOLE = P(884, 604, 893, 650, 905, 700, 922, 744, 936, 780); FLANK = P(936, 780, 926, 830, 918, 890, 918, 950, 926, 1010, 932, 1070, 924, 1130, 908, 1190, 897, 1240, 900, 1280)
HEM = P(900, 1276, 950, 1296, 1010, 1309, 1085, 1318, 1160, 1321, 1235, 1318, 1310, 1309, 1370, 1296, 1420, 1276)
INNER = P(1054, 470, 1062, 496, 1082, 526, 1110, 556, 1136, 578, 1160, 594); OUTER = P(1054, 470, 1010, 474, 962, 484, 916, 504, 882, 534, 866, 572, 866, 608, 880, 640); SEAM = P(880, 640, 920, 622, 970, 614, 1030, 616, 1095, 622, 1160, 628)
def cat(*q): return np.vstack(q)
def body(c, to, belly=True, low=9999):
    """the hoodie between the shoulders and the hem"""
    k = lambda q, **o: to(curve(q, **o)); L, R = np.vstack([curve(ARMHOLE), curve(FLANK)]), None; R = mirror(L); hem = curve(HEM); top = curve(P(884, 604, 960, 590, 1160, 600, 1360, 590, 1436, 604))
    m = c.area(cat(to(L), to(hem), to(R)[::-1], to(top)[::-1])); c.put(BASE, m); n = len(L)
    # light and shadow: one light from the upper left, soft folds of thick cloth
    c.put(SHADE, soft(c.area(cat(to(mirror(curve(P(1010, 640, 985, 760, 968, 880, 962, 1000, 952, 1130, 930, 1270)))), to(R)[::-1])), 5) * m, .9); c.put(SHADE, soft(c.line(to(L), 26, (.2, 1)), 5) * m, .75)
    c.put(SHADE, soft(c.area(k(P(960, 985, 1030, 1010, 1110, 1004, 1160, 992, 1210, 1004, 1290, 1010, 1360, 985, 1330, 1046, 1240, 1060, 1160, 1046, 1080, 1060, 990, 1046), closed=True)), 7) * m, .85)
    gleam(c, to(curve(P(948, 690, 966, 760, 960, 850, 948, 930))), 13, m, .55); gleam(c, to(curve(P(1010, 1080, 1000, 1140, 985, 1210))), 12, m, .5)
    for q, w, s in ((P(940, 752, 976, 762, 1008, 784), 10, 1), (mirror(P(940, 752, 976, 762, 1008, 784)), 10, -1), (P(934, 1090, 966, 1112, 990, 1150), 10, 1), (mirror(P(934, 1090, 966, 1112, 990, 1150)), 10, -1), (P(918, 1220, 940, 1236, 960, 1268), 8, 1), (mirror(P(918, 1220, 940, 1236, 960, 1268)), 8, -1)): fold(c, to(curve(q)), w, m, .9, s)
    if belly:  # pocket
        q = P(1022, 1290, 1020, 1210, 1034, 1160, 1078, 1096, 1160, 1094, 1242, 1096, 1286, 1160, 1300, 1210, 1298, 1290); f = np.vstack([k(q[:4]), k(q[3:6]), k(q[5:])]); c.put(SHADE, soft(c.line(f, 18), 4) * (1 - c.area(np.vstack([f, to(P(1298, 1312, 1022, 1312))]))) * m, .9); c.put(INK, c.line(f, 4.2) * m)
        for z in (q[1:4], mirror(q[1:4])): e = k(z); band(c, e, k(z + (P(13, 5) if z is not None and z[0, 0] < 1160 else P(-13, 5))), m)
    strap(c, to(curve(P(926, 926, 990, 946, 1070, 958, 1160, 961, 1250, 958, 1330, 946, 1394, 926))), 30, m, .5)
    band(c, k(HEM - P(0, 27)), k(HEM), m); c.put(INK, np.maximum.reduce([c.line(to(L), 5), c.line(to(R), 5), c.line(to(hem), 5)])); return m
def prints(c, to, m=1.0, flip=False):  # flip: for the picture that is shown mirrored
    f = (lambda i: i[:, ::-1]) if flip else (lambda i: i); stamp(c, STAR, to, (1272, 716), 82, 0, ORANGE, m); stamp(c, f(words('Claude')), to, (1272, 789), 37, 0, PAPER, m); stamp(c, f(words('Code')), to, (1272, 832), 37, 0, PAPER, m)
def hood(c, to, neck=True):
    k = lambda q: to(curve(q)); il, ir = k(INNER), k(mirror(INNER)); ol, or_ = k(OUTER), k(mirror(OUTER)); sl, sr = k(SEAM), k(mirror(SEAM))
    if neck:  # throat and the pink lining
        c.put(ROSED, c.area(cat(il, ir[::-1]))); q = P(1106, 430, 1108, 480, 1118, 520, 1138, 560, 1160, 592); a = cat(k(q), k(mirror(q))[::-1]); r = c.area(a); c.put(SKINC, r); c.put(SKIND, soft(c.area(k(P(1090, 400, 1230, 400, 1222, 500, 1190, 548, 1160, 560, 1130, 548, 1098, 500))), 4) * r, .95)
        for z in (q, mirror(q)): c.put(INK, c.line(k(z), 3.8))
        for z in (1, -1): f = P(1078, 486, 1092, 520, 1118, 556); f = f if z > 0 else mirror(f); c.put(ROSE, soft(c.line(k(f + P(-6 * z, 4)), 17, (.4, .1)), 2) * c.area(cat(il, ir[::-1])) * (1 - r))
    for i, u, s, z in ((il, ol, sl, 1), (ir, or_, sr, -1)):
        e = cat(i, s[::-1], u[::-1]); m = c.area(e); c.put(BASE, m); g = (lambda q: k(q)) if z > 0 else (lambda q: k(mirror(q))); c.put(SHADE, soft(c.line(s + P(0, -7), 24, (.6, 1)), 5) * m, .9); z < 0 and c.put(SHADE, soft(c.line(u, 34), 7) * m, .8)
        c.put(HI, soft(c.line(g(P(908, 540, 944, 514, 1000, 500, 1046, 508)), 12, (.05, .05)), 3) * m, .7); fold(c, g(P(1052, 506, 1010, 530, 960, 548, 912, 590)), 9, m, .9, 0); fold(c, g(P(1088, 548, 1050, 574, 1000, 588)), 8, m, .8, 0); c.put(SHADE, soft(c.line(s + P(0, 9), 16, (.3, .3)), 4) * (1 - m) * (c.i[..., 3] > 250), .95); c.put(INK, np.maximum.reduce([c.line(i, 5), c.line(u, 5), c.line(s, 4.6)]))
def strings(c, to):
    k = lambda q: to(curve(q))
    for q, e in ((P(1092, 590, 1100, 660, 1112, 740, 1119, 820, 1120, 872), (1092, 588)), (P(1228, 590, 1224, 620, 1214, 650, 1210, 676), (1228, 588))):
        l = k(q); n = len(l); c.put(SHADE, soft(c.line(l + P(9, 5), 16), 3), .8); c.put(INK, c.line(l, 20)); c.put(ROSE, c.line(l, 12.5)); c.put(ROSEL, c.line(l + P(-2.6, 0), 3.6, (.1, .1)), .8); t = l[-7:]; c.put(INK, c.line(t, 21)); c.put(METAL, c.line(t, 13)); c.put(PAPER, c.line(t + P(-3, 0), 3), .8)
        p = to(P(*e)); r = curve(p + 15 * o.OVAL, True); c.put(INK, c.area(curve(p + 18.5 * o.OVAL, True))); c.put(PAPER, c.area(r)); c.put(DARK, c.area(curve(p + 8.5 * o.OVAL, True))); c.put(ROSE, c.line(np.vstack([p, l[4]]), 12))
# ---- the skirt: pleats that lie over each other, from both sides to the middle
def pleats(c, T, B, n=9, dark=0.0, print_=None):
    """T, B: the upper and the lower edge as functions of 0 to 1"""
    order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))
    for i in order:
        s = np.sign(i - (n - 1) / 2) or 0; a, b = i / n, (i + 1) / n; a2, b2 = (a - .012, b + .035) if s < 0 else (a - .035, b + .012) if s > 0 else (a - .03, b + .03); t0, t1, b0, b1 = T(a2), T(b2), B(a2), B(b2); d = 11; b0, b1 = b0 + P(0, d if s > 0 else 0)[0], b1 + P(0, d if s < 0 else 0)[0]; mid = (b0 + b1) / 2 + P(0, 5)[0]
        L, R = curve(np.array([t0, (t0 + b0) / 2 + P(s * 3, 0)[0], b0])), curve(np.array([t1, (t1 + b1) / 2 + P(s * 3, 0)[0], b1])); e = curve(np.array([b0, mid, b1])); m = c.area(cat(L, e, R[::-1])); c.put((52, 39, 49), m); inner = R if s < 0 else L
        c.put(DARK, soft(c.line(R if s >= 0 else L, 46), 8) * m, .8); c.put(HI, soft(c.line((L + R) / 2 + (R - L) * .1 * (-s or -.6), 11, (.05, .3)), 3) * m, .4); up = lambda f: np.array([b0 + (t0 - b0) * f, mid + ((t0 + t1) / 2 - mid) * f, b1 + (t1 - b1) * f], np.float32); band(c, curve(up(.155)), curve(up(.055)), m); dark and c.put(DARK, m, dark)
        c.put(INK, np.maximum.reduce([c.line(L, 4.2), c.line(R, 4.2), c.line(e, 5)]))
WAISTL = P(908, 1290, 970, 1308, 1060, 1318, 1160, 1321, 1260, 1318, 1350, 1308, 1412, 1290); LOWER = P(818, 1492, 880, 1520, 960, 1540, 1060, 1552, 1160, 1556, 1260, 1552, 1360, 1540, 1440, 1520, 1502, 1492)
def edge(q): q = curve(q); k = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k /= k[-1]; return lambda t: np.array([np.interp(np.clip(t, 0, 1), k, q[:, j]) for j in (0, 1)], np.float32)
def skirt(c, to):
    T, B = edge(WAISTL - P(0, 14)), edge(LOWER); f = lambda E: (lambda t: to(E(t)[None])[0]); pleats(c, f(T), f(B)); k = lambda q: to(curve(q))
    for z in (1, -1):  # a loose strap with a pink strip on both sides, as on a cargo skirt
        g = (lambda q: k(q)) if z > 0 else (lambda q: k(mirror(q))); q = g(P(936, 1300, 912, 1350, 880, 1402, 872, 1440, 900, 1452, 924, 1430)); c.put(INK, c.line(q, 25)); c.put(DARK, c.line(q, 17)); c.put(ROSE, c.line(q[6:44], 6.5, (.3, .3)))
    stamp(c, STAR, to, (1378, 1430), 62, 0, ORANGE)
def S_dress(): old = rd('S_dress'); ORG[1] -= 0; c = Cloth(np.zeros_like(old)); skirt(c, same); body(c, same); hood(c, same); strings(c, same); prints(c, same); return c.i
def W_dress(flip=False): old = rd('W_dress'); c = Cloth(np.zeros_like(old)); skirt(c, to_walk); body(c, to_walk); hood(c, to_walk); strings(c, to_walk); prints(c, to_walk, flip=flip); return c.i
def behind(c, to, L):  # the inside of the skirt
    T, B = edge(L[0]), edge(L[1]); f = lambda E: (lambda t: to(E(t)[None])[0]); pleats(c, f(T), f(B), 7, .72)
def S_back(): c = Cloth(np.zeros_like(rd('S_back'))); behind(c, same, (P(930, 1300, 1160, 1310, 1390, 1300), P(846, 1470, 1000, 1500, 1160, 1508, 1320, 1500, 1474, 1470))); return c.i
def W_back(): c = Cloth(np.zeros_like(rd('W_back'))); behind(c, to_walk, (P(930, 1300, 1160, 1310, 1390, 1300), P(836, 1500, 1000, 1540, 1160, 1550, 1320, 1540, 1484, 1500))); return c.i
# ---- sleeves
def sleeve(c, out, inn, a=None, lines=True, cap=None):
    m = c.area(np.vstack([out, inn[::-1]])) if a is None else a; m = np.maximum(m, cap) if cap is not None else m; c.put(BASE, m); c.put(SHADE, soft(c.line(inn, 46), 7) * m, .95); c.put(HI, soft(c.line(out + (inn - out) * .22 if len(inn) == len(out) else out, 11, (.05, .05)), 3) * m, .6)
    if lines: c.put(INK, np.maximum(c.line(out, 5), c.line(inn, 5)))
    return m
UPPER = {'S_upL': ((924, 610), P(856, 610, 850, 680, 842, 750, 834, 820, 826, 890, 820, 960, 813, 1060), P(986, 640, 990, 700, 990, 760, 986, 830, 980, 900, 972, 970, 961, 1060), 72),
    'S_upR': ((1392, 612), P(1462, 612, 1470, 680, 1478, 750, 1484, 820, 1490, 890, 1496, 960, 1501, 1053), P(1330, 640, 1326, 700, 1326, 760, 1330, 830, 1338, 900, 1344, 970, 1352, 1053), 72),
    'W_upL': ((904, 584), P(836, 590, 830, 660, 820, 730, 808, 800, 794, 870, 782, 940, 772, 1012, 761, 1066), P(976, 610, 984, 670, 984, 740, 974, 810, 960, 880, 946, 950, 932, 1020, 917, 1066), 71),
    'W_upR': ((1444, 612), P(1514, 616, 1522, 690, 1526, 760, 1532, 830, 1538, 900, 1544, 970, 1547, 1040, 1547, 1082), P(1380, 640, 1376, 700, 1380, 770, 1386, 840, 1390, 910, 1390, 980, 1386, 1050, 1384, 1082), 72)}
def upper(n, flip=False):
    (x, y), out, inn, r = UPPER[n]; pad = 60; i = rd_size(n, pad); c = Cloth(i); out, inn = curve(out), curve(inn); cap = np.clip(r - np.hypot(COL(c.w) - x, ROW(c.h) - y) + .5, 0, 1); m = np.maximum(c.area(np.vstack([out, inn[::-1]])), cap.astype(np.float32)); c.put(INK, cv2.dilate(m, np.ones((5, 5), np.uint8))); sleeve(c, out, inn, m, False); left = n[-1] == 'L'
    w = lambda t, v: (np.array([np.interp(v, out[:, 1], out[:, 0]), v]) * (1 - t) + np.array([np.interp(v, inn[:, 1], inn[:, 0]), v]) * t); f = lambda *q: np.array([w(*p) for p in q], np.float32); y1 = out[-1, 1]
    for q, s in ((f((1.0, y1 - 330), (.72, y1 - 316), (.5, y1 - 292)), 1), (f((0, y1 - 190), (.22, y1 - 170), (.42, y1 - 164)), 1), (f((1.0, y1 - 116), (.74, y1 - 104), (.52, y1 - 84)), 1)): fold(c, q, 8, m, .85, 0)
    if left:  # star and words run down the sleeve
        e = .34 if n[0] == 'S' else .47; t = np.degrees(np.arctan2(*(w(e, y1 - 60) - w(e, y1 - 360))[::-1])); g = lambda q: same(q); stamp(c, STAR, g, w(e, y + 78 if n[0] == 'S' else y + 60), 60 if n[0] == 'S' else 74, 0, ORANGE, m); word = words('Claude Code'); word = word[::-1] if flip else word; stamp(c, word, g, w(e, y + 226 if n[0] == 'S' else y + 256), 36 if n[0] == 'S' else 42, t, PAPER, m)
    else: a = f(*[(.05, v) for v in np.linspace(y - 20, y1, 12)]); b = f(*[(.17, v) for v in np.linspace(y - 20, y1, 12)]); band(c, curve(a), curve(b), m); strap(c, f((-.02, y1 - 236), (.5, y1 - 226), (1.02, y1 - 236)), 26, m, .3)
    c.i[..., 3] *= np.clip((y1 + 8 - ROW(c.h)) / 10, 0, 1); return c.i
def rd_size(n, pad): h, w = rd(n).shape[:2]; ORG[0] -= pad; ORG[1] -= pad; return np.zeros((h + 2 * pad, w + 2 * pad, 4), np.float32)
LOWER_ = {'S_lowL': ((887, 1074), (798, 1432)), 'S_lowR': ((1423, 1067), (1512, 1424)), 'W_lowL': ((837, 1094), (704, 1424)), 'W_lowR': ((1466, 1096), (1580, 1400))}  # elbow, wrist
SLEEVE = ((0, 76, 76), (.2, 77, 74), (.45, 72, 70), (.66, 70, 70), (.78, 68, 68), (.85, 54, 54))  # how wide: along the forearm (0 elbow, 1 wrist), outside, inside. The same shape as in arm.js
def lower(n):  # a wide sleeve and a cuff; the hand is the old one
    old = rd(n); pad = 60; ORG[0] -= pad; ORG[1] -= pad; old = cv2.copyMakeBorder(old, pad, pad, pad, pad, cv2.BORDER_CONSTANT); c = Cloth(np.zeros_like(old)); E, W = (np.array(q, np.float32) for q in LOWER_[n]); d = W - E; l = np.hypot(*d); d /= l; s = -1 if n[-1] == 'L' else 1; u = np.array([-d[1], d[0]]) * -s; u = u if u[0] * s > 0 else -u
    at = lambda t, x: E + d * l * t + u * x; out = curve(np.array([at(t, a + (9 if n == 'W_lowL' and t < .1 else 0)) for t, a, b in SLEEVE], np.float32)); inn = curve(np.array([at(t, -b) for t, a, b in SLEEVE], np.float32)); y, x = ROW(c.h), COL(c.w); along = ((x - E[0]) * d[0] + (y - E[1]) * d[1]) / l
    hand = np.clip((along - .97) * l / 6, 0, 1).astype(np.float32); c.over(old, hand); c.put((236, 178, 190), soft(c.line(np.array([at(1.0, 60), at(1.0, -60)], np.float32), 34), 8) * (c.i[..., 3] / 255) * hand, .9)
    t_ = np.linspace(-.15, 1.5, 20)[:, None]; arc = (E - 77 * (u * np.cos(t_) + d * np.sin(t_))).astype(np.float32); dot = np.clip(77 - np.hypot(x - E[0], y - E[1]) + .5, 0, 1).astype(np.float32); c.put(BASE, dot); m = sleeve(c, out, inn, lines=False); c.put(INK, np.maximum(c.line(out, 5, (.4, 1)), c.line(inn, 5, (.8, 1)))); c.put(INK, c.line(arc, 4.6, (.9, .05))); f = lambda *q: np.array([at(t, v) for t, v in q], np.float32)
    for q in (f((.16, -70), (.2, -40), (.27, -14)), f((.42, 70), (.46, 40), (.44, 12)), f((.62, -68), (.67, -34), (.66, 0)), f((.74, 62), (.77, 30), (.75, 4))): fold(c, q, 8, m, .85, 0)
    if n[-1] == 'R': band(c, curve(f(*[(t, 64 - 6 * t) for t in np.linspace(-.17, .83, 11)])), curve(f(*[(t, 46 - 6 * t) for t in np.linspace(-.17, .83, 11)])), m)
    cuff(c, at); return c.i
def cuff(c, at, t0=.83, t1=1.03, w=(50, 45)):
    q = np.array([at(t0, w[0]), at((t0 + t1) / 2, w[0]), at(t1, w[1])], np.float32), np.array([at(t0, -w[0]), at((t0 + t1) / 2, -w[0]), at(t1, -w[1])], np.float32); a, b = curve(q[0]), curve(q[1]); e = curve(np.array([at(t1, w[1]), at(t1 + .025, 0), at(t1, -w[1])], np.float32)); top = curve(np.array([at(t0, w[0]), at(t0 + .025, 0), at(t0, -w[0])], np.float32)); m = c.area(np.vstack([a, e, b[::-1]])); c.put(SHADE, m); c.put(DARK, soft(c.line(b, 34), 6) * m, .8)
    for x in np.linspace(-.72, .72, 7): c.put(DARK, c.line(np.array([at(t0 + .03, w[0] * x), at(t1 - .005, w[1] * x)], np.float32), 3, (.2, .2)) * m, .9)
    c.put(INK, np.maximum.reduce([c.line(a, 5), c.line(b, 5), c.line(e, 5), c.line(top, 4.4)]))
# ---- stockings and boots
def boot(c, at, x, y):  # at: where the middle of the sole is, x and y: one pixel of the boot's picture to the right and down
    i = cv2.cvtColor(cv2.imread(A + 'boot.png', -1), cv2.COLOR_BGRA2RGBA).astype(np.float32); a = i[..., 3:] / 255; i[..., :3] *= a; M = np.array([x, y], np.float64).T; T = np.c_[M, np.array(at) - ORG[:2] - M @ SOLE]; i = cv2.GaussianBlur(i, (0, 0), .8)
    w = cv2.warpAffine(i, T, (c.w, c.h), flags=cv2.INTER_LINEAR).clip(0, 255); w[..., :3] = np.minimum(w[..., :3] / np.maximum(w[..., 3:] / 255, 1e-3), 255); c.over(w, np.ones((c.h, c.w), np.float32))
SOLE = np.array([330, 1158])
def clean(old, area, inside=None):  # the stocking without its bow. inside: where the stocking is, if skin is next to it
    c = Cloth(old); r = c.area(area) > .5; bow = (pink(old) & ~skin(old) if inside is None else pink(old) | (lum(old) > 118)) & r if inside is None else (pink(old) | (lum(old) > 118)) & r & (inside > .5); bow = cv2.dilate(bow.astype(np.uint8), np.ones((17, 17), np.uint8)) > 0; k = np.ones((c.h, c.w), bool) if inside is None else inside > .5; m = (r & (bow | ~k | (old[..., 3] < 250))) | (cv2.dilate(r.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) & (~k | (old[..., 3] < 250))
    good = cv2.erode(((old[..., 3] >= 250) & k & ~m).astype(np.uint8), np.ones((9, 9), np.uint8), borderValue=1) > 0; assert good.any(); _, lab = cv2.distanceTransformWithLabels((~good).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); tab = np.zeros((lab.max() + 1, 3), np.float32); tab[lab[good]] = old[good][:, :3]; near = tab[lab]  # colours from the nearest good place, so nothing else runs in
    i = old.copy(); v = cv2.inpaint(near.clip(0, 255).astype(np.uint8), m.astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32); v = np.dstack([soft(v[..., j], 3) for j in range(3)]); i[..., :3] = np.where((m & k)[..., None], v, old[..., :3]); return i
def trim(i, q, right):  # nothing beyond this edge (a bow was there), and its line
    c = Cloth(i); q = curve(q); y = ROW(c.h); t = (y >= q[0, 1]) & (y <= q[-1, 1]); e = np.interp(y[:, 0], q[:, 1], q[:, 0])[:, None]; d = (e - COL(c.w) if right else COL(c.w) - e) + .5; near = np.abs(COL(c.w) - e) < 150; c.i[..., 3] = np.where(t & near, np.minimum(c.i[..., 3], np.clip(d, 0, 1) * 255), c.i[..., 3]); full_ = t & near & (d > 1) & (d < 30); c.i[..., 3] = np.where(full_, 255, c.i[..., 3]); c.put((40, 25, 34), c.line(q + P(-1.6 if right else 1.6, 0), 4.2)); return c.i
def stripe(c, top, m, w=17, gap=26, at=None, size=64):  # the pink line under the edge, the star
    q = curve(top) + P(0, gap); band(c, q, q + P(0, w), m); at is not None and stamp(c, STAR, same, at, size, 0, ORANGE, m)
def bowless(old, q, area, e):  # next to the bow is the edge of the stocking and skin behind it. q: that edge, e: corners inside
    u = Cloth(old); k = u.area(np.vstack([curve(q), e])); a, b = clean(old, area, k), clean(old, area, 1 - k); w = u.area(area)[..., None] > .5; old = old.copy(); old[..., :3] = np.where(w, a[..., :3] * k[..., None] + b[..., :3] * (1 - k[..., None]), old[..., :3]); v = Cloth(old); v.put(INK, v.line(curve(q), 4.4) * u.area(area) * (old[..., 3] > 250)); return v.i
def S_leg(s):
    n = 'S_leg' + s; old = rd(n); L = s == 'L'; z = (lambda q: same(q)) if L else (lambda q: (same(q) * P(-1, 1) + P(2309, 0))); old = clean(old, z(P(880, 1668, 990, 1668, 990, 1790, 880, 1790))); y = ROW(old.shape[0]); old[..., 3] *= np.clip((2490 - y) / 4, 0, 1); c = Cloth(old.copy()); m = old[..., 3] / 255 * (~skin(old))
    stripe(c, z(P(878, 1662, 905, 1644, 945, 1629, 1008, 1619, 1072, 1627, 1110, 1643, 1136, 1664)), old[..., 3] / 255, at=z(P(938, 1738))[0]); boot(c, z(P(960, 2974))[0], (.5 if L else -.5, 0), (0, .5)); return c.i
def W_leg(s):
    n = 'W_leg' + s; old = rd(n); near = s == 'A'; old = bowless(old, P(960, 1650, 976, 1600, 1000, 1546, 1040, 1494, 1090, 1462, 1140, 1452), P(940, 1490, 1090, 1490, 1090, 1690, 940, 1690), P(1140, 1700, 960, 1700)) if near else clean(old, P(1296, 1622, 1420, 1590, 1420, 1770, 1270, 1770)); old = trim(old, P(975, 1590, 990, 1618, 1010, 1660, 1026, 1690), False) if near else trim(old, P(1380, 1600, 1372, 1620, 1354, 1660, 1332, 1720, 1312, 1768), True); y = ROW(old.shape[0]); old[..., 3] *= np.clip(((2475 if near else 2335) - y) / 4, 0, 1); c = Cloth(old.copy()); a = old[..., 3] / 255
    if near: stripe(c, P(976, 1600, 1000, 1546, 1040, 1494, 1090, 1462, 1140, 1452, 1190, 1462, 1230, 1500, 1256, 1562), a, at=(1072, 1596), size=70); boot(c, (1455, 3036), (.58, .02), (.122, .58))
    else: stripe(c, P(1246, 1562, 1290, 1559, 1330, 1566, 1360, 1584, 1384, 1610), a, 14, 20, (1318, 1660), 50); boot(c, (1000, 2756), (.44, 0), (-.032, .44))
    return c.i
LAPT = P(858, 1226, 846, 1262, 828, 1300, 818, 1344, 824, 1394, 846, 1436); LAPH = P(846, 1430, 910, 1452, 1000, 1466, 1111, 1471, 1222, 1466, 1312, 1452, 1376, 1430); flip_ = lambda q: same(q) * P(-1, 1) + P(2222, 0)
def O_legs():
    old = rd('O_legs'); old = bowless(old, P(913, 1880, 905, 1846, 872, 1806, 851, 1750, 855, 1694, 882, 1650, 932, 1617, 1000, 1605), P(820, 1660, 950, 1660, 950, 1880, 820, 1880), P(1000, 1880)); old = bowless(old, P(1240, 1640, 1312, 1655, 1356, 1696, 1384, 1750, 1380, 1802, 1358, 1850, 1346, 1880), P(1270, 1700, 1410, 1700, 1410, 1890, 1270, 1890), P(1240, 1880))
    y, x = ROW(old.shape[0]), COL(old.shape[1]); old[..., 3] *= np.where(x < 1100, np.clip((2600 - y) / 4, 0, 1) * ((x > 812) | (y < 2530)), np.clip((2685 - y) / 4, 0, 1) * ((x < 1394) | (y < 2630))); c = Cloth(old.copy()); a = old[..., 3] / 255
    stripe(c, P(872, 1806, 852, 1750, 856, 1694, 882, 1650, 932, 1617, 1000, 1605, 1062, 1620, 1106, 1660, 1128, 1712), a, at=(936, 1752), size=66); stripe(c, P(1132, 1724, 1152, 1684, 1192, 1654, 1250, 1640, 1312, 1655, 1356, 1696, 1384, 1750, 1372, 1806), a, at=(1306, 1782), size=66)
    boot(c, (905, 3078), (.5, 0), (.03, .5)); boot(c, (1265, 3164), (-.5, 0), (-.073, .5)); return c.i
def O_back(): c = Cloth(np.zeros_like(rd('O_back'))); behind(c, same, (P(790, 1530, 1111, 1500, 1432, 1530), P(600, 1690, 800, 1790, 1111, 1800, 1422, 1790, 1622, 1690))); return c.i
def O_skirt():
    c = Cloth(np.zeros_like(rd('O_skirt'))); T, B = edge(LAPH - P(0, 14)), edge(P(628, 1650, 700, 1668, 790, 1652, 890, 1634, 1000, 1630, 1111, 1650, 1222, 1630, 1332, 1634, 1432, 1652, 1522, 1668, 1594, 1650)); pleats(c, T, B, 11); stamp(c, STAR, same, (1420, 1560), 66, 0, ORANGE)
    L, R = curve(LAPT), curve(flip_(LAPT)); h = curve(LAPH); m = c.area(np.vstack([L, h, R[::-1]])); c.put(BASE, m); c.put(SHADE, soft(c.area(np.vstack([R, (R - P(74, 0))[::-1]])), 6) * m, .9); c.put(SHADE, soft(c.line(L, 26), 5) * m, .7)
    for q in (P(852, 1330, 900, 1356, 940, 1392), P(1370, 1330, 1322, 1356, 1282, 1392), P(1010, 1300, 1000, 1360, 976, 1420), P(1212, 1300, 1222, 1360, 1246, 1420)): fold(c, q, 9, m, .85, 0)
    band(c, curve(LAPH - P(0, 28)), h, m); c.put(INK, np.maximum.reduce([c.line(L, 5), c.line(R, 5), c.line(h, 5)])); c.i[..., 3] *= np.clip((ROW(c.h) - 1232) / 34, 0, 1); return c.i  # runs softly into the upper body
def O_fore(s):  # hands on the seat: long sleeves down to the wrist
    old = rd('O_fore' + s); pad = 40; ORG[0] -= pad; old = cv2.copyMakeBorder(old, 0, 0, pad, pad, cv2.BORDER_CONSTANT); c = Cloth(np.zeros_like(old)); z = (lambda q: same(q)) if s == 'L' else (lambda q: same(q) * P(-1, 1) + P(2230, 10)); d = 1
    seam = P(583, 1717, 594, 1740, 600, 1760, 640, 1770, 655, 1784); h = c.area(z(P(400, 1840, 400, 1700, 560, 1700, 640, 1690, 700, 1840))); c.over(old, h)
    out = curve(z(P(742, 1130, 734, 1200, 722, 1270, 708, 1340, 696, 1410, 684, 1480, 664, 1550, 636, 1616, 602, 1668))); inn = curve(z(P(904, 1130, 902, 1200, 900, 1270, 894, 1340, 884, 1412, 866, 1486, 838, 1560, 800, 1640, 756, 1720, 716, 1772))); inn = inn[np.linspace(0, len(inn) - 1, len(out)).astype(int)]; m = sleeve(c, out, inn); f = lambda i, t: out[i] * (1 - t) + inn[i] * t; n = len(out)
    for i, a, b in ((n * 4 // 10, 1, .5), (n * 6 // 10, 0, .5), (n * 8 // 10, 1, .45)): fold(c, np.array([f(i, a), f(i + 3, (a + b) / 2), f(i + 9, b)]), 9, m, .85, 0)
    if s == 'R': band(c, out + (inn - out) * .06, out + (inn - out) * .18, m)
    a, b = z(P(612, 1662, 712, 1778)); d = np.array([-.72, .69]) if s == 'L' else np.array([.72, .69]); q = np.array([a, b, b + d * 48 + (a - b) * .06, a + d * 48 - (a - b) * .06], np.float32); r = c.area(q); c.put(SHADE, r)
    for t in np.linspace(.14, .86, 7): p = a + (b - a) * t; c.put(DARK, c.line(np.array([p, p + d * 46], np.float32), 3, (.2, .2)) * r, .9)
    c.put(INK, np.maximum.reduce([c.line(np.array([q[i], q[(i + 1) % 4]], np.float32), 5) for i in range(4)])); c.i[..., 3] *= np.clip((ROW(c.h) - 1140) / 26, 0, 1); return c.i
def C_top():  # arms crossed
    old = rd('C_top'); pad = 40; ORG[0] -= pad; ORG[1] -= pad; old = cv2.copyMakeBorder(old, pad, pad, pad, pad, cv2.BORDER_CONSTANT); c = Cloth(np.zeros_like(old)); body(c, to_cross, False); prints(c, lambda q: to_cross(same(q) - P(14, 0)))
    # the upper arms, then the forearm from the right, then the one from the left that lies on top, then the fingers on the sleeve
    ul, ur = P(892, 560, 864, 620, 852, 700, 850, 780, 854, 860, 864, 940, 884, 1010, 912, 1072), P(1482, 590, 1506, 640, 1518, 720, 1520, 800, 1516, 880, 1506, 960, 1490, 1040, 1462, 1130); il, ir = P(1000, 640, 1010, 720, 1010, 800, 1006, 880, 1000, 960), P(1390, 650, 1376, 730, 1372, 810, 1370, 890, 1372, 970)
    for out, inn, p in ((ul, il, (960, 580)), (ur, ir, (1430, 612))): a, b = curve(out), curve(inn); m = c.area(np.vstack([a, b[::-1]])); sleeve(c, a, b[np.linspace(0, len(b) - 1, len(a)).astype(int)], m, False); c.put(INK, np.maximum(c.line(a, 5), c.line(b, 4, (.1, .3))))
    low = curve(P(1462, 1130, 1420, 1152, 1360, 1148, 1280, 1136, 1190, 1112, 1100, 1080, 1060, 1040)); top = curve(P(1500, 1000, 1470, 968, 1420, 962, 1340, 968, 1240, 988, 1140, 1012, 1060, 1040)); m = c.area(np.vstack([curve(P(1500, 1000, 1488, 1060, 1462, 1130)), low, top[::-1]])); c.put(BASE, m); c.put(SHADE, soft(c.line(low, 44), 7) * m, .9); c.put(HI, soft(c.line(top + P(0, 26), 12, (.1, .1)), 3) * m, .4); c.put(INK, c.line(low, 5)); fold(c, P(1440, 1080, 1400, 1064, 1350, 1062), 9, m, .85, 0); fold(c, P(1330, 1126, 1290, 1100, 1240, 1092), 9, m, .85, 0)
    low = curve(P(912, 1072, 960, 1086, 1030, 1082, 1110, 1066, 1200, 1040, 1300, 1012, 1370, 1000, 1412, 972)); top = curve(P(872, 960, 900, 930, 960, 908, 1040, 900, 1140, 902, 1240, 906, 1330, 916, 1390, 940, 1412, 972)); m = c.area(np.vstack([curve(P(872, 960, 884, 1010, 912, 1072)), low, top[::-1]])); c.put(BASE, m); c.put(SHADE, soft(c.line(low + P(0, -6), 46), 8) * m, .9); c.put(HI, soft(c.line(top + P(0, 24), 12, (.1, .1)), 3) * m, .55); c.put(INK, np.maximum(c.line(low, 5), c.line(top[len(top) // 4:], 5)))
    for q in (P(930, 1050, 960, 1020, 1000, 1008), P(1090, 1060, 1120, 1020, 1160, 1000), P(1250, 1018, 1270, 980, 1310, 958)): fold(c, q, 9, m, .85, 0)
    r = c.area(curve(P(930, 802, 898, 832, 898, 862, 916, 890, 950, 906, 990, 926, 1050, 934, 1052, 880, 1010, 796), True)); h = ((skin(old) | ((lum(old) < 130) & ~pink(old))) & (r > .5)).astype(np.uint8); s = cv2.morphologyEx((skin(old) & (r > .5)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(s); s = np.isin(l, [j for j in range(1, n) if st[j, 4] > 900]).astype(np.uint8); f = cv2.morphologyEx(s, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    c.put(INK, np.clip(soft(cv2.dilate(f, np.ones((7, 7), np.uint8)).astype(np.float32), .9) * 1.4, 0, 1)); c.over(old, soft(f.astype(np.float32), .8)); e = P(1000, 926, 1052, 880, 1070, 900, 1060, 940, 1010, 940)
    hood(c, to_cross); strings(c, to_cross); c.i[..., 3] *= np.clip((1165 - ROW(c.h)) / 12, 0, 1); return c.i
def nothing(n): return np.zeros_like(rd(n))
JOBS = {'S_dress': S_dress, 'S_back': S_back, 'W_dress': W_dress, 'W_back': W_back, 'C_top': C_top, 'O_skirt': O_skirt, 'O_back': O_back, 'O_legs': O_legs, 'O_foreL': lambda: O_fore('L'), 'O_foreR': lambda: O_fore('R'), 'S_legL': lambda: S_leg('L'), 'S_legR': lambda: S_leg('R'), 'W_legA': lambda: W_leg('A'), 'W_legB': lambda: W_leg('B'),
    **{n: (lambda n=n: upper(n)) for n in UPPER}, **{n: (lambda n=n: lower(n)) for n in LOWER_}, **{n: (lambda n=n: nothing(n)) for n in ('S_cuffL', 'S_cuffR', 'W_cuffR')}, 'W_dressM': lambda: W_dress(True), 'W_upLM': lambda: upper('W_upL', True)}  # M: mirror writing, for the way to the other side
def job(n): cv2.setNumThreads(1); i = JOBS[n](); q = cv2.boundingRect((i[..., 3] > 6).astype(np.uint8)); h, w = cv2.imread(A + n.rstrip('M') + '.png', -1).shape[:2]; z = np.zeros((h, w, 4), np.uint8); x, y = ORG[0], ORG[1]; a, b = max(0, -x), max(0, -y); s = i[b:b + h - max(0, y), a:a + w - max(0, x)].clip(0, 255).round().astype(np.uint8); z[max(0, y):max(0, y) + s.shape[0], max(0, x):max(0, x) + s.shape[1]] = s; cv2.imwrite(OUT + n + '.png', cv2.cvtColor(z, cv2.COLOR_RGBA2BGRA)); return n, (q[0] + x, q[1] + y, q[2], q[3])
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(int(os.environ.get('CORES', 4))) as pool:
        for r in pool.imap_unordered(job, sys.argv[1:] or JOBS, 1): print(*r, flush=True)
