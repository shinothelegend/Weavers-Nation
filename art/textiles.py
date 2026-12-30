"""Procedural Indian handloom patterns, drawn thread by thread.

Every cloth is a grid of W warp threads by H picks. Motifs are thresholded on that grid,
so their edges step exactly like a real jacquard or ikat. Output: RGB colour + zari (metal) mask.
"""
import numpy as np

W, H = 720, 1000  # threads across, picks down


def hexc(h):
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
    return c


GOLD = hexc('#E0A93B')
SILVER = hexc('#D9DBDF')

ELEPHANT = """
......########........
....############......
...##############.....
..################....
.####.############....
####..#############...
###...##############..
##....##############..
##....##############..
.#....####..####.###..
.##...###....###..#...
..#...###....###......
......###....###......
.....####...####......
"""
PEACOCK = """
...#.#.#......................
....###.......................
...#####......................
.########.....................
...####.......................
...###........................
...####.......................
...#####......................
....######..........####......
....#########....#########....
....############.###...####...
.....##############..#..####..
......############..###..####.
.......############..#..#####.
.........############..######.
...........#############.####.
............########..##..###.
............##..#####.####.##.
............##....########.##.
...........###......######.##.
..........##.#........####..#.
"""


def bitmap(s):
    rows = [r for r in s.strip('\n').split('\n')]
    w = max(map(len, rows))
    return np.array([[c == '#' for c in r.ljust(w, '.')] for r in rows])


class Cloth:
    def __init__(self, base, seed=1):
        self.rng = np.random.default_rng(seed)
        self.rgb = np.ones((H, W, 3)) * hexc(base)
        self.zari = np.zeros((H, W))
        self.y, self.x = np.mgrid[0:H, 0:W].astype(float)

    def paint(self, mask, color, zari=False):
        m = mask.astype(bool)
        self.rgb[m] = GOLD if color == 'gold' else SILVER if color == 'silver' else hexc(color)
        self.zari[m] = 1.0 if (zari or color in ('gold', 'silver')) else 0.0

    # ---- coordinate helpers
    def edge(self):
        return np.minimum(self.x, W - 1 - self.x)

    def tile(self, px, py, half_drop=False, y0=0):
        cx = np.floor(self.x / px)
        yy = self.y - y0 + (np.mod(cx, 2) * py / 2 if half_drop else 0)
        return np.mod(self.x, px) - px / 2, np.mod(yy, py) - py / 2, cx, np.floor(yy / py)

    # ---- regions
    def body(self, border, pallu):
        return (self.edge() >= border) & (self.y < H - pallu)

    def pallu(self, border, pallu):
        return (self.y >= H - pallu) & (self.edge() >= border)

    # ---- motif masks
    @staticmethod
    def paisley(dx, dy, s):
        x, y = dx / s, dy / s
        # teardrop with a hooked tip
        bend = x - 0.55 * np.clip(-y, 0, 1.4) ** 2 * 0.7
        r = np.where(y > 0, np.hypot(bend, y), np.hypot(bend * (1 + 1.5 * np.clip(-y, 0, 2)), y * 0.62))
        return r

    @staticmethod
    def flower(dx, dy, s, k=8, depth=.28):
        r = np.hypot(dx, dy) / s
        t = np.arctan2(dy, dx)
        return r / (1 - depth + depth * np.cos(k * t))

    def feather(self, amount):
        """per-warp-thread slip that gives ikat its blurred edge"""
        n = self.rng.normal(0, amount, W)
        n = .7 * n + .3 * np.convolve(n, np.ones(5) / 5, 'same')
        return n[None, :]

    def slub(self, amt=.05):
        n = self.rng.normal(0, amt, (H, 1)) + self.rng.normal(0, amt * .7, (1, W))
        self.rgb = np.clip(self.rgb * (1 + n[..., None]), 0, 1)

    # ---- borders
    def temple(self, at, size, color, period=None):
        p = period or size * 1.1
        tri = np.abs(np.mod(self.y, p) / p - .5) * 2
        e = self.edge()
        step = np.floor((1 - tri) * 7) / 7
        self.paint((e >= at) & (e < at + size * step) & (self.y < H), color)

    def lines(self, spec):
        e = self.edge()
        for a, b, c in spec:
            self.paint((e >= a) & (e < b), c)

    def hlines(self, spec, inset=0):
        for a, b, c in spec:
            d = H - 1 - self.y
            self.paint((d >= a) & (d < b) & (self.edge() >= inset), c)

    def stamp(self, bmp, cx, cy, scale, color, region=None, flip=False):
        b = np.kron(bmp[:, ::-1] if flip else bmp, np.ones((scale, scale), bool))
        h, w = b.shape
        y0, x0 = int(cy - h / 2), int(cx - w / 2)
        m = np.zeros((H, W), bool)
        ys, xs = max(0, y0), max(0, x0)
        ye, xe = min(H, y0 + h), min(W, x0 + w)
        if ye <= ys or xe <= xs:
            return
        m[ys:ye, xs:xe] = b[ys - y0:ye - y0, xs - x0:xe - x0]
        if region is not None:
            m &= region
        self.paint(m, color)


# ------------------------------------------------------------------ weaves
def kanjeevaram(base, border, seed=1, body='butti', accent='gold'):
    c = Cloth(base, seed)
    B, P = 104, 270
    bd = c.body(B, P)
    if body == 'butti':
        dx, dy, *_ = c.tile(64, 84, True)
        f = c.flower(dx, dy, 11)
        c.paint(bd & (f < 1) & (f > .34), accent)
    elif body == 'checks':
        c.paint(bd & ((np.mod(c.x, 44) < 3) | (np.mod(c.y, 44) < 3)), accent)
        dx, dy, i, j = c.tile(88, 88, False)
        c.paint(bd & (c.flower(dx, dy, 9, 4) < 1), accent)
    e = c.edge()
    c.paint(e < B, border)
    c.paint((c.y >= H - P), border)
    c.temple(B, 46, border, 40)
    c.lines([(6, 12, 'gold'), (16, 19, 'gold'), (70, 73, 'gold'), (78, 90, 'gold'), (94, 97, 'gold')])
    dy = np.mod(c.y, 46) - 23
    r = c.flower(e - 44, dy, 19, 8)
    c.paint((r < 1) & (r > .72) & (e < B), 'gold')
    c.paint((r < .5) & (e < B), 'gold')
    # pallu
    pl = c.pallu(B, P)
    d = H - 1 - c.y
    for a, b in [(8, 18), (24, 28), (118, 122), (128, 140), (146, 150), (244, 248), (252, 264)]:
        c.paint(pl & (d >= a) & (d < b), 'gold')
    dx, dy, *_ = c.tile(74, 74, False, y0=H - 110)
    q = c.paisley(dx, dy, 22)
    band = pl & (d >= 34) & (d < 112)
    c.paint(band & (q < 1) & ((q > .72) | (q < .42)), 'gold')
    dx, dy, *_ = c.tile(46, 46, True)
    f = c.flower(dx, dy, 17, 6)
    c.paint(pl & (d >= 156) & (d < 240) & (f < 1) & (f > .35), 'gold')
    c.slub(.03)
    return c


def banarasi(base, seed=1, jaal=True, meena='#C2185B', metal='gold'):
    c = Cloth(base, seed)
    B, P = 78, 280
    bd = c.body(B, P)
    if jaal:
        px, py = 120, 160
        a = np.sin(2 * np.pi * c.x / px)
        b = np.cos(2 * np.pi * c.y / py)
        vine = np.abs(a * .9 - b) < .13
        c.paint(bd & vine, metal)
        dx, dy, *_ = c.tile(px / 1, py, True, y0=40)
        f = c.flower(dx, dy, 25, 10, .22)
        c.paint(bd & (f < 1.3), base)
        c.paint(bd & (f < 1) & (f > .3), metal)
        c.paint(bd & (f < .62) & (f > .42), meena)
    else:
        dx, dy, *_ = c.tile(80, 104, True)
        q = c.paisley(dx, dy, 15)
        c.paint(bd & (q < 1) & ((q > .66) | (q < .34)), metal)
    e = c.edge()
    c.paint(e < B, metal)
    dy = np.mod(c.y, 54) - 27
    q = c.paisley(e - 40, dy, 17)
    c.paint((e < B) & (e > 14) & (e < 64) & (q < 1.12), base)
    c.paint((e < B) & (q < .8) & (q > .45), metal)
    c.paint((e < B) & (q <= .45), meena)
    c.lines([(5, 8, base), (66, 69, base)])
    pl = c.pallu(B, P)
    d = H - 1 - c.y
    c.paint(pl, metal)
    dx, dy, *_ = c.tile(82, 104, False, y0=H - 230)
    q = c.paisley(dx, dy, 25)
    main = pl & (d > 46) & (d < 246)
    c.paint(main & (q < 1.18), base)
    c.paint(main & (q < .9) & (q > .62), metal)
    c.paint(main & (q <= .62) & (q > .36), meena)
    dx, dy, *_ = c.tile(24, 24, True)
    c.paint(pl & ((d < 40) | (d > 252)) & (c.flower(dx, dy, 8, 4) < 1), base)
    c.slub(.03)
    return c


def ikat(base, c1, c2, border, seed=1, style='diamond', metal=False, soft=5):
    c = Cloth(base, seed)
    B, P = 74, 250
    fy = c.y + c.feather(soft)
    fx = c.x
    bd = c.body(B, P)
    if style == 'diamond':
        px, py = 116, 150
        u = np.abs(np.mod(fx, px) / px - .5) * 2
        v = np.abs(np.mod(fy, py) / py - .5) * 2
        s = np.floor(u * 9) / 9 + v
        c.paint(bd & (s < .98), c1)
        c.paint(bd & (s < .72), base)
        c.paint(bd & (s < .5), c2)
        c.paint(bd & (s < .22), base)
        c.paint(bd & (s > 1.62), c2)
    elif style == 'chevron':
        px = 60
        u = np.abs(np.mod(fx, px) / px - .5) * 2
        v = np.mod(fy + u * 30, 48)
        c.paint(bd & (v < 23), c1)
        c.paint(bd & (v > 40), c2)
    elif style == 'telia':
        px = 146
        X, Y = np.mod(fx - B, px), np.mod(fy, px)
        c.paint(bd & ((X < 12) | (Y < 12)), c2)
        dx, dy = X - px / 2 - 6, Y - px / 2 - 6
        s = (np.abs(np.floor(dx / 6)) + np.abs(np.floor(dy / 6)))
        i, j = np.floor((fx - B) / px), np.floor(fy / px)
        odd = np.mod(i + j, 2) == 0
        c.paint(bd & odd & (s < 9.5) & (s > 6.6), c1)
        c.paint(bd & odd & (s < 4.6), c1)
        c.paint(bd & odd & (s < 2), base)
        plus = ((np.abs(dx) < 7) & (np.abs(dy) < 40)) | ((np.abs(dy) < 7) & (np.abs(dx) < 40))
        c.paint(bd & ~odd & plus & (X > 14) & (Y > 14), c1)
        c.paint(bd & ~odd & (np.hypot(np.abs(dx) - 26, np.abs(dy) - 26) < 9), c1)
    elif style == 'patola':
        px, py = 144, 132
        X, Y = np.mod(fx - B, px), np.mod(fy, py)
        c.paint(bd & ((X < 6) | (Y < 6)), c2)
        i = np.floor((c.x - B) / px)
        el = np.kron(bitmap(ELEPHANT), np.ones((5, 5), bool))
        yi = np.clip(Y - 32, -1, el.shape[0]).astype(int)
        xi = np.clip(X - 20, -1, el.shape[1]).astype(int)
        ok = (yi >= 0) & (yi < el.shape[0]) & (xi >= 0) & (xi < el.shape[1])
        m = np.zeros((H, W), bool)
        m[ok] = el[yi[ok], xi[ok]]
        c.paint(bd & m, c1)
    e = c.edge()
    c.paint(e < B, border)
    c.lines([(5, 9, 'gold' if metal else c2), (58, 62, 'gold' if metal else c2)])
    v = np.abs(np.mod(fy, 38) / 38 - .5) * 2
    s = np.abs(e - 34) / 20 + v
    c.paint((e < B) & (s < .95) & (s > .45), c1 if not metal else 'gold')
    pl = c.pallu(B, P)
    d = H - 1 - fy
    c.paint(pl, border)
    for a, b, k in [(12, 22, c2), (30, 34, c1), (112, 118, c1), (124, 136, c2), (142, 148, c1), (226, 230, c1), (236, 246, c2)]:
        c.paint(pl & (d >= a) & (d < b), 'gold' if metal and k == c2 else k)
    u = np.abs(np.mod(fx, 78) / 78 - .5) * 2
    v = np.abs((d - 73) / 36)
    s = np.floor(u * 8) / 8 + v
    c.paint(pl & (s < 1) & (s > .62), c1)
    c.paint(pl & (s < .36), c2)
    v = np.abs((d - 187) / 36)
    s = np.floor(u * 8) / 8 + v
    c.paint(pl & (s < 1) & (s > .5), c1)
    c.slub(.05)
    return c


def jamdani(base, motif, seed=1, zari=False, style='floral'):
    c = Cloth(base, seed)
    B, P = 46, 250
    k = 'gold' if zari else motif
    bd = c.body(B, P)
    if style == 'floral':
        dx, dy, *_ = c.tile(68, 78, True)
        f = c.flower(dx, dy, 15, 5, .34)
        c.paint(bd & (f < 1) & (f > .26), k)
        c.paint(bd & (np.abs(dx - dy * .4) < 2) & (dy > 12) & (dy < 27), k)
    else:
        dx, dy, *_ = c.tile(72, 72, True)
        s = np.abs(np.floor(dx / 4)) + np.abs(np.floor(dy / 4))
        c.paint(bd & (s < 6) & (np.mod(s, 2) == 0), k)
        c.paint(bd & (np.abs(np.mod(c.x + c.y, 144) - 72) < 1.5), k)
    e = c.edge()
    c.paint(e < 14, k)
    c.lines([(18, 21, k), (40, 44, k)])
    v = np.abs(np.mod(c.y, 26) / 26 - .5) * 2
    c.paint((e > 22) & (e < 22 + 16 * (1 - np.floor(v * 6) / 6)), k)
    pl = c.pallu(B, P)
    d = H - 1 - c.y
    for a, b in [(8, 22), (28, 31), (110, 113), (118, 130), (136, 139), (222, 225), (230, 244)]:
        c.paint(pl & (d >= a) & (d < b), k)
    dx, dy, *_ = c.tile(66, 72, False, y0=H - 106)
    f = c.flower(dx, dy, 27, 8, .3)
    c.paint(pl & (d > 34) & (d < 108) & (f < 1) & ((f > .62) | (f < .34)), k)
    dx, dy, *_ = c.tile(56, 76, False, y0=H - 218)
    q = c.paisley(dx, dy, 18)
    c.paint(pl & (d > 142) & (d < 220) & (q < 1) & ((q > .7) | (q < .36)), k)
    c.slub(.045)
    return c


def paithani(base, border, seed=1):
    c = Cloth(base, seed)
    B, P = 84, 330
    bd = c.body(B, P)
    dx, dy, *_ = c.tile(74, 92, True)
    f = c.flower(dx, dy, 9, 6)
    c.paint(bd & (f < 1), 'gold')
    e = c.edge()
    c.paint(e < B, border)
    c.lines([(5, 10, 'gold'), (70, 80, 'gold')])
    s = np.abs(np.mod(c.y, 54) - 27) / 27 + np.abs(e - 40) / 26
    c.paint((e < B) & (s < .95) & (s > .7), 'gold')
    c.paint((e < B) & (s < .42), '#138A4B')
    pl = c.pallu(B, P)
    c.paint(pl, 'gold')
    d = H - 1 - c.y
    for a, b, k in [(14, 20, border), (26, 34, '#138A4B'), (292, 300, '#138A4B'), (308, 314, border)]:
        c.paint(pl & (d >= a) & (d < b), k)
    pk = bitmap(PEACOCK)
    cols = ['#0F7C6B', '#1B4FA8']
    for r, cy in enumerate([H - 232, H - 102]):
        for i in range(4):
            cx = B + 72 + i * (W - 2 * B - 144) / 3
            c.stamp(pk, cx, cy, 4, cols[(i + r) % 2], pl, flip=bool(r))
        for i in range(3):
            cx = B + 72 + (i + .5) * (W - 2 * B - 144) / 3
            c.paint(pl & (c.flower(c.x - cx, c.y - cy - 34, 9, 5) < 1), '#C2264B')
    c.slub(.03)
    return c


def plain_zari(base, border, seed=1, stripes=None, checks=None, B=62, metal='gold', thin=True):
    """Mangalagiri / Maheshwari / Chanderi / Gadwal family: quiet body, crisp border."""
    c = Cloth(base, seed)
    P = 210
    bd = c.body(B, P)
    if stripes:
        c.paint(bd & (np.mod(c.x, stripes[0]) < stripes[1]), stripes[2])
    if checks:
        n, t, k = checks
        c.paint(bd & ((np.mod(c.x, n) < t) | (np.mod(c.y, n) < t)), k)
    e = c.edge()
    c.paint(e < B, border)
    c.temple(B, 24, border, 20)
    c.lines([(4, 16, metal), (22, 25, metal), (B - 14, B - 11, metal), (B - 8, B - 3, metal)])
    pl = c.pallu(B, P)
    c.paint(pl, border)
    d = H - 1 - c.y
    for i, a in enumerate(range(14, P - 12, 24)):
        c.paint(pl & (d >= a) & (d < a + (12 if i % 2 == 0 else 4)), metal)
    c.slub(.05)
    return c


def wool(base, motif, accent, seed=1, style='kutch'):
    c = Cloth(base, seed)
    P = 300
    d_bot, d_top = H - 1 - c.y, c.y
    if style == 'kutch':
        end = np.minimum(d_bot, d_top)
        for a, b, k in [(10, 26, accent), (32, 36, motif), (150, 154, motif), (160, 176, accent), (182, 186, motif)]:
            c.paint((end >= a) & (end < b), k)
        u = np.abs(np.mod(c.x, 60) / 60 - .5) * 2
        s = np.floor(u * 8) / 8 + np.abs(end - 92) / 46
        c.paint((s < 1) & (s > .66), motif)
        c.paint((s < .4), accent)
        dx, dy, *_ = c.tile(90, 120, True)
        st = np.abs(np.floor(dx / 5)) + np.abs(np.floor(dy / 5))
        c.paint((end > 210) & (st < 3.5), motif)
    elif style == 'kullu':
        end = np.minimum(d_bot, d_top)
        cols = [accent, motif, '#138808', '#F6C445']
        for i, a in enumerate([14, 60, 152, 198]):
            v = np.abs(np.mod(c.x, 36) / 36 - .5) * 2
            m = (end >= a) & (end < a + 34)
            z = np.floor((v + (end - a) / 34) * 4) % 4
            for q in range(4):
                c.paint(m & (z == q), cols[(q + i) % 4])
        s = np.floor(np.abs(np.mod(c.x, 90) / 90 - .5) * 2 * 6) / 6 + np.abs(end - 122) / 24
        c.paint((s < .95), motif)
        c.paint((s < .5), accent)
    elif style == 'pashmina':
        # kani style paisley ends + narrow hashia
        e = c.edge()
        c.paint(e < 34, accent)
        dy = np.mod(c.y, 30) - 15
        c.paint((e < 34) & (c.flower(e - 17, dy, 10, 6) < 1), motif)
        end = np.minimum(d_bot, d_top)
        rg = e >= 34
        c.paint(rg & (end >= 8) & (end < 34), accent)
        dx, _, *_ = c.tile(30, 30)
        c.paint(rg & (end >= 8) & (end < 34) & (c.flower(dx, end - 21, 9, 6) < 1), motif)
        dx, _, *_ = c.tile(92, 92)
        q = c.paisley(dx, 100 - end, 38)
        c.paint(rg & (end > 38) & (end < 190) & (q < 1), accent)
        c.paint(rg & (end > 38) & (end < 190) & (q < .82), motif)
        f = c.flower(dx, 100 - end, 18, 7, .3)
        c.paint(rg & (end > 38) & (end < 190) & (f < 1), base)
        c.paint(rg & (end > 38) & (end < 190) & (f < .5), accent)
        dx, dy, *_ = c.tile(66, 74, True)
        c.paint(rg & (end > 215) & (c.flower(dx, dy, 8, 5, .3) < 1), accent)
    c.slub(.07)
    return c


# ------------------------------------------------------------------ catalogue: key -> (cloth, surface, fringe, wall tint)
CATALOGUE = {
    'pochampally-ikat-indigo': (lambda: ikat('#F4EFE4', '#1B2C78', '#E2711D', '#1B2C78', 3, 'diamond'), 'silk', 0, '#F3E9DA'),
    'pochampally-chevron': (lambda: ikat('#B3202A', '#F6EFE2', '#141432', '#141432', 5, 'chevron'), 'silk', 0, '#E9EDF2'),
    'telia-rumal': (lambda: ikat('#8E1F22', '#F3EAD7', '#1A1720', '#1A1720', 7, 'telia', soft=2.5), 'cotton', 1, '#EFE7DB'),
    'gadwal-green': (lambda: plain_zari('#E9DFC8', '#0C6B3B', 9, checks=(36, 2, '#D9C48F'), B=92), 'cotton', 0, '#E3ECE2'),
    'mangalagiri-saffron': (lambda: plain_zari('#F08A1D', '#8C1D3F', 11, stripes=(48, 2, '#F7B357')), 'cotton', 0, '#F6EAD6'),
    'venkatagiri-white': (lambda: jamdani('#F7F3EA', '#16795A', 13, True, 'floral'), 'sheer', 0, '#DDE8E3'),
    'kanjeevaram-crimson': (lambda: kanjeevaram('#B0122B', '#0B5A3A', 15), 'silk', 0, '#F2E6D5'),
    'kanjeevaram-navy': (lambda: kanjeevaram('#191C5E', '#D9541E', 17, 'checks'), 'silk', 0, '#EEF0F4'),
    'kanjeevaram-emerald': (lambda: kanjeevaram('#0A6A44', '#7E1546', 19), 'silk', 0, '#F4EBDB'),
    'banarasi-red': (lambda: banarasi('#A50E24', 21, True, '#0E7A4B'), 'silk', 0, '#F1E4D4'),
    'banarasi-midnight': (lambda: banarasi('#14163F', 23, False, '#E4572E'), 'silk', 0, '#E6E9EF'),
    'banarasi-pink': (lambda: banarasi('#C61E68', 25, True, '#1C8A56', 'silver'), 'silk', 1, '#F4E8E6'),
    'paithani-purple': (lambda: paithani('#5C1A6B', '#B3123B', 27), 'silk', 0, '#EFE9E2'),
    'patola-patan': (lambda: ikat('#A8142B', '#F1C232', '#0F7046', '#0F7046', 29, 'patola', soft=1.6), 'silk', 0, '#F3EBD9'),
    'sambalpuri-black': (lambda: ikat('#17151C', '#F0E9DA', '#D8342B', '#B5201F', 31, 'diamond', soft=6), 'cotton', 0, '#EDE9E1'),
    'jamdani-white': (lambda: jamdani('#F8F6F0', '#B51C30', 33, False, 'floral'), 'sheer', 0, '#E8DFD2'),
    'jamdani-teal': (lambda: jamdani('#0E6E78', '#F5EFDF', 35, False, 'geo'), 'sheer', 0, '#F1EADB'),
    'chanderi-mint': (lambda: jamdani('#BFE0CB', '#C08A2B', 37, True, 'floral'), 'sheer', 0, '#F6F1E6'),
    'maheshwari-blue': (lambda: plain_zari('#3C6FA8', '#1B2456', 39, stripes=(26, 2, '#C9DAEA'), metal='silver'), 'sheer', 0, '#F2EDE2'),
    'pashmina-kani': (lambda: wool('#F1E7D3', '#A6212F', '#1F4E79', 41, 'pashmina'), 'wool', 1, '#DFE4E8'),
    'pashmina-saffron': (lambda: wool('#D96B12', '#5C1020', '#F6E3BF', 43, 'pashmina'), 'wool', 1, '#E4EAE2'),
    'bhujodi-black': (lambda: wool('#1D1B22', '#F3EBDC', '#D7372A', 45, 'kutch'), 'wool', 1, '#F0E5D3'),
    'kullu-grey': (lambda: wool('#8D8A86', '#C9243F', '#F4F1EA', 47, 'kullu'), 'wool', 1, '#EFF0EE'),
    'mangalagiri-green-dhoti': (lambda: plain_zari('#FBF8F0', '#0E6B35', 49, B=70), 'cotton', 0, '#E6EDE3'),
}


def export(key, path, up=3):
    import bpy
    c = CATALOGUE[key][0]()
    rgba = np.dstack([c.rgb, c.zari]).astype(np.float32)
    big = np.kron(rgba, np.ones((up, up, 1), np.float32))[::-1]
    # store linear values untouched: colour and mask as two sRGB/non-colour pngs
    h, w, _ = big.shape
    for name, data, cs in ((path + '_c.png', np.dstack([big[..., :3], np.ones((h, w))]), 'sRGB'),
                           (path + '_z.png', np.dstack([big[..., 3:]] * 3 + [np.ones((h, w))]), 'Non-Color')):
        im = bpy.data.images.new('t', w, h, alpha=False)
        im.colorspace_settings.name = cs
        im.pixels.foreach_set(data.astype(np.float32).ravel())
        im.filepath_raw = name
        im.file_format = 'PNG'
        im.save()
        bpy.data.images.remove(im)
