"""blender -b -P art/render_cloths.py -- <outdir> [names] : one floating cloth per category, transparent background, GPU only."""
import bpy, sys, os, math, types
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import textiles as T
src = open(os.path.join(HERE, 'render_textiles.py'), encoding='utf-8').read().split("t0 = time.time()")[0]
args = sys.argv[sys.argv.index('--') + 1:]
OUT, want = args[0], args[1:]
sys.argv = ['x', '--', OUT]
R = types.ModuleType('R'); R.__file__ = os.path.join(HERE, 'render_textiles.py'); exec(compile(src, 'rt', 'exec'), R.__dict__)
sin, cos, pi = np.sin, np.cos, math.pi


def mat(key, surface):
    T.export(key, os.path.join(R.TMP, key))
    return R.cloth_mat(key, surface)


def grid(nu, nv):
    return np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv))   # u across the loom, v along the cloth


def put(P, u, v, m, s0=0.0, s1=1.0):
    R.grid_mesh(np.stack(P, -1), np.stack([u, s0 + (s1 - s0) * v], -1), m)


def flight(key, surface, wid, length, ph, rise, curl, tilt, fr=False, amp=1.0):
    """A cloth caught mid-air: the length sweeps left to right, the width hangs from it."""
    m = mat(key, surface)
    u, v = grid(420, 900)
    x = (v - .5) * length + .06 * sin(2 * pi * v * 1.3 + ph)
    zc = 1.45 * rise * sin(2 * pi * (v * .92 + .06) + ph) + .16 * (v - .5)
    yc = curl * cos(2 * pi * (v * 1.08) + ph * .7)
    w = (u - .5) * wid
    d = amp * (.075 * sin(2 * pi * (v * 2.6 + u * .35) + ph) + .036 * sin(2 * pi * (v * 5.1 - u * .8) + 2 * ph) + .012 * sin(2 * pi * (v * 10.7 + u * 1.7)))
    d = d * (.45 + .75 * np.abs(u - .45) + .5 * v)
    lean = tilt + .42 * sin(2 * pi * v * .9 + ph + .8)
    X = x + w * .16 * sin(2 * pi * v + ph); Y = yc + w * sin(lean) + d * cos(lean); Z = zc + w * cos(lean) - d * sin(lean)
    put((X, Y, Z), u, v, m, .0, 1.0)
    if fr:
        c = tuple(np.clip(T.CATALOGUE[key][0]().rgb[-4].mean(0), 0, 1) ** 2.2) + (1,)
        P = np.stack([X, Y, Z], -1)
        for row, inner in ((0, 6), (-1, -7)):
            e = P[row, ::4]; dr = e - P[inner, ::4]; dr /= np.linalg.norm(dr, axis=1, keepdims=True)
            R.fringe(e, dr + (0, 0, -.25), c, .10)


def sarees(): flight('kanjeevaram-crimson', 'silk', .74, 1.95, .5, .20, .34, -.12)
def dupattas(): flight('banarasi-pink', 'silk', .62, 1.9, 2.5, .27, .40, .16, True, 1.15)
def shawls(): flight('pashmina-kani', 'wool', .82, 1.75, 4.2, .15, .30, -.05, True, .85)


def dress():
    m = mat('mangalagiri-saffron', 'cotton')
    u, v = grid(260, 1500)
    turns, tail = 7.5, .30
    k = np.clip(v / (1 - tail), 0, 1); a = k * turns * 2 * pi
    r = .115 + .026 * k * turns
    q = np.clip((v - (1 - tail)) / tail, 0, 1)
    A = turns * 2 * pi - pi / 2 + pi / 2
    X = r * cos(a); Z = r * sin(a)
    X = np.where(q > 0, X + .0 * q + .20 * sin(q * 1.6) * 1.0, X)
    Z = np.where(q > 0, Z - 1.05 * q + .05 * sin(q * 9), Z)
    X = X + np.where(q > 0, .055 * sin(q * 10) * q, 0)
    W = (u - .5) * 1.35
    W = W * (1 + .015 * sin(q * 7))
    put((W, X, Z + .30 + .012 * sin(u * 9 + q * 8) * q), u, v, m, .12, 1.0)


def dhoti():
    m = mat('mangalagiri-green-dhoti', 'cotton')
    u, v = grid(1500, 260)
    n = 15
    th = (u - .5) * 2.35
    tri = 2 / pi * np.arcsin(.985 * sin(2 * pi * n * u))
    r = .16 + 1.22 * v
    dep = .078 * tri * (.25 + .95 * v)
    X = r * sin(th + .012 * tri); Z = r * cos(th) - .62; Y = -dep - .05 * v
    # pleats run along the cloth, so the green border lands on the outer edge
    R.grid_mesh(np.stack([X, Y, Z], -1), np.stack([v * .62 + .38, .22 + .72 * u], -1), m)
    bpy.ops.mesh.primitive_torus_add(location=(0, -.03, -.47), rotation=(0, 0, 0), major_radius=.12, minor_radius=.036, major_segments=96, minor_segments=24)
    b = R.simple_mat('brass', R.srgb('#D9A03A'), .2, 1); bpy.context.object.data.materials.append(b); bpy.ops.object.shade_smooth()


def rumal():
    m = mat('telia-rumal', 'cotton')
    u, v = grid(700, 700)
    a, b = (u - .5) * 2, (v - .5) * 2
    rad = np.sqrt(a * a + b * b); th = np.arctan2(b, a)
    f = sin(4 * th + .6) * .55 + .33 * sin(7 * th + 2.1) + .12 * sin(13 * th)
    out = .045 * np.clip(rad / .08, 0, 1) + .50 * rad ** 1.15 * (1 + .55 * f * np.clip(rad * 1.3, 0, 1))
    Z = .74 - 1.02 * rad ** .93 + .05 * f * rad + .20 * np.clip(rad - .55, 0, 1) ** 1.4
    put((out * cos(th + .25 * rad), out * sin(th + .25 * rad), Z), u, v, m, .3, .98)


CAM = {'sarees': (0, .0), 'dupattas': (0, .0), 'shawls': (0, .0), 'dress': (0, .02), 'dhoti': (0, .06), 'rumal': (0, .02)}
DRAFT = '--draft' in want
for name in [w for w in want if not w.startswith('--')] or list(CAM):
    s = R.reset(); s.render.film_transparent = True
    n = 420 if DRAFT else 1000
    s.render.resolution_x = s.render.resolution_y = n
    s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.quality = 90
    s.cycles.samples = 24 if DRAFT else 96
    next(x for x in s.world.node_tree.nodes if x.type == 'BACKGROUND').inputs['Strength'].default_value = .42
    globals()[name]()
    R.area((-2.4, -2.6, 2.6), (0, 0, 0), .9, 215, (1, .95, .88))
    R.area((2.8, -1.8, .6), (0, 0, 0), 2.4, 46, (.88, .93, 1))
    R.area((1.4, 2.2, 1.8), (0, 0, 0), 1.2, 150, (1, .82, .6))
    yaw = {'dress': -.62, 'rumal': .0, 'dhoti': .10}.get(name, .16)
    h = {'dress': 1.7, 'rumal': 1.15, 'dhoti': .5}.get(name, .75)
    R.camera(s, (5.4 * math.sin(yaw), -5.4 * math.cos(yaw), h), (CAM[name][0], 0, CAM[name][1]), {'dhoti': 74, 'dress': 84, 'rumal': 98}.get(name, 92))
    s.render.filepath = os.path.join(OUT, name + '.webp')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)
