"""blender -b -P art/render_props.py -- <outdir> [names] : lacquered toy-wood props with transparent background, GPU only."""
import bpy, bmesh, sys, os, math, types
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import textiles as T
src = open(os.path.join(HERE, 'render_textiles.py'), encoding='utf-8').read().split("t0 = time.time()")[0]
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
want = args[1:]
sys.argv = ['x', '--', OUT]
R = types.ModuleType('R'); R.__file__ = os.path.join(HERE, 'render_textiles.py'); exec(compile(src, 'rt', 'exec'), R.__dict__)
SAFF, WHITE, GREEN, NAVY, WOOD, BRASS = '#F47C13', '#F8F1E2', '#0E7A35', '#17196B', '#8A5527', '#D9A03A'


def lac(hexv, rough=.22):
    m = R.simple_mat(hexv, R.srgb(hexv), rough)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Coat Weight'].default_value = .7
    b.inputs['Coat Roughness'].default_value = .08
    return m


def wood(hexv=WOOD):
    m = R.simple_mat('wood', R.srgb(hexv), .38)
    nt = m.node_tree; N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Coat Weight'].default_value = .35
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2, 26, 26)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.4; nz.inputs['Detail'].default_value = 6
    cr = N.new('ShaderNodeValToRGB')
    c = np.array(R.srgb(hexv))
    cr.color_ramp.elements[0].position = .32; cr.color_ramp.elements[1].position = .7
    cr.color_ramp.elements[0].color = (*(c[:3] * .45), 1); cr.color_ramp.elements[1].color = (*np.clip(c[:3] * 1.45, 0, 1), 1)
    L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], nz.inputs['Vector'])
    L.new(nz.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color'])
    return m


def done(o, m, bevel=0, smooth=True):
    o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 4
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o


def cyl(p, q, r, m, r2=None, v=48):
    from mathutils import Vector
    p, q = Vector(p), Vector(q)
    d = q - p
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=d.length, vertices=v, location=(p + q) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler())
    return done(bpy.context.object, m, min(r, r2 or r) * .22)


def box(loc, size, m, bevel=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(scale=True, location=False, rotation=False)
    return done(o, m, bevel, True)


def ball(loc, r, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=64, ring_count=32)
    o = bpy.context.object; o.scale = sc
    return done(o, m)


def torus(loc, R_, r, m, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=R_, minor_radius=r, major_segments=128, minor_segments=24)
    return done(bpy.context.object, m)


def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), n=96):
    pr = np.array(profile, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V = np.stack([pr[:, 0:1] * np.cos(a), pr[:, 0:1] * np.sin(a), np.repeat(pr[:, 1:2], n, 1)], -1).reshape(-1, 3)
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(pr) - 1) for j in range(n)]
    me = bpy.data.meshes.new('l'); me.from_pydata(V.tolist(), [], F); o = bpy.data.objects.new('l', me)
    o.location, o.rotation_euler = loc, rot
    bpy.context.collection.objects.link(o)
    return done(o, m)


def thread(pts, r, hexv):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4
    for p, c in zip(sp.points, pts): p.co = (*c, 1)
    cu.materials.append(R.simple_mat('th', R.srgb(hexv), .7))
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    return o


def wound(r0, r1, z0, z1, hexv, loc=(0, 0, 0), rot=(0, 0, 0), turns=34, d=.006):
    zs = np.linspace(z0, z1, turns * 12)
    t = (zs - z0) / (z1 - z0)
    r = r0 + (r1 - r0) * t + d * np.abs(np.sin(t * turns * np.pi))
    prof = [(1e-4, z0)] + list(zip(r, zs)) + [(1e-4, z1)]
    return lathe(prof, R.simple_mat('w', R.srgb(hexv), .62), loc, rot)


def stage(w=1000, h=1000):
    s = R.reset(); s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.quality = 90
    s.cycles.samples = 80
    next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = .55
    return s


def key(t=(0, 0, 0), k=1.0):
    R.area((-2.2, -2.4, 2.8), t, 1.2, 190 * k, (1, .95, .88))
    R.area((2.6, -1.6, 1.2), t, 2.2, 60 * k, (.9, .95, 1))
    R.area((.6, 2.4, 2.4), t, 1.4, 110 * k, (1, .9, .78))


def shuttle():
    s = stage(1400, 420)
    n, k = 140, 64
    xs = np.linspace(-1, 1, n)
    V = []
    for x in xs:
        w = .185 * max(1e-3, (1 - abs(x) ** 2.7)) ** .82
        hh = .135 * max(1e-3, (1 - abs(x) ** 3.2)) ** .82
        for a in np.linspace(0, 2 * np.pi, k, endpoint=False):
            c, sn = math.cos(a), math.sin(a)
            V.append((x, w * np.sign(c) * abs(c) ** .8, hh * np.sign(sn) * abs(sn) ** .8))
    F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    F += [tuple(range(k))[::-1], tuple((n - 1) * k + j for j in range(k))]
    me = bpy.data.meshes.new('s'); me.from_pydata(V, [], F); body = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(body)
    done(body, wood('#9A5A26'))
    cut = bmesh.new()
    prof = [(.50 * (1 if math.cos(a) > 0 else -1) + .088 * math.cos(a), .088 * math.sin(a)) for a in np.linspace(-math.pi / 2, 1.5 * math.pi, 64, endpoint=False)]
    lo = [cut.verts.new((x, y, -.045)) for x, y in prof]; hi = [cut.verts.new((x, y, .4)) for x, y in prof]
    cut.faces.new(lo[::-1]); cut.faces.new(hi)
    for i in range(64): cut.faces.new((lo[i], lo[(i + 1) % 64], hi[(i + 1) % 64], hi[i]))
    cm = bpy.data.meshes.new('c'); bmesh.ops.recalc_face_normals(cut, faces=cut.faces); cut.to_mesh(cm); co = bpy.data.objects.new('c', cm); bpy.context.collection.objects.link(co)
    co.hide_render = True
    b = body.modifiers.new('b', 'BOOLEAN'); b.object = co; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    cyl((-.52, 0, .05), (.54, 0, .05), .018, wood('#D8A062'))
    wound(.030, .066, -.40, .36, SAFF, (0, 0, .05), (0, math.pi / 2, 0), 60, .004)
    br = R.simple_mat('brass', R.srgb(BRASS), .18, 1)
    for sx in (-1, 1):
        lathe([(.062, 0), (.058, .03), (.040, .10), (.018, .17), (.002, .20)], br, (sx * .925, 0, 0), (0, sx * math.pi / 2, 0))
        torus((sx * .70, 0, 0), .151, .007, lac(GREEN if sx < 0 else NAVY), (0, math.pi / 2, 0)).scale = (.80, 1.0, 1)
    key((0, 0, 0), .55)
    R.camera(s, (0, -2.6, 5.6), (0, 0, 0), 96)
    return s


def charkha():
    s = stage()
    r = .62
    for y in (-.09, .09):
        torus((0, y, .74), r, .030, lac(SAFF)); torus((0, y, .74), r * .60, .011, lac(WHITE))
        torus((0, y, .74), .115, .02, lac(GREEN))
        for i in range(24):
            a = 2 * math.pi * i / 24
            cyl((.1 * math.cos(a), y, .74 + .1 * math.sin(a)), (r * math.cos(a), y, .74 + r * math.sin(a)), .011, lac(NAVY if i % 2 == 0 else WHITE), v=20)
    for i in range(24):
        a = 2 * math.pi * (i + .5) / 24
        cyl((r * math.cos(a), -.09, .74 + r * math.sin(a)), (r * math.cos(a), .09, .74 + r * math.sin(a)), .010, lac(WHITE), v=16)
    cyl((0, -.24, .74), (0, .24, .74), .045, lac(NAVY)); ball((0, -.25, .74), .062, lac(SAFF)); ball((0, .25, .74), .062, lac(SAFF))
    for y in (-.185, .185):
        lathe([(.052, 0), (.05, .10), (.032, .14), (.052, .19), (.040, .30), (.030, .46), (.05, .56), (.030, .60), (.045, .72), (.052, .80), (.0001, .84)], lac(GREEN), (0, y, .0))
    box((.42, 0, -.03), (1.72, .16, .08), wood('#A5642B'))
    for x in (-.36, 1.18): box((x, 0, -.06), (.13, .66, .08), lac(SAFF))
    for y in (-.13, .13): lathe([(.036, 0), (.03, .10), (.022, .16), (.036, .22), (.024, .30), (.034, .38), (.0001, .42)], lac(GREEN), (1.14, y, .0))
    cyl((1.14, -.22, .31), (1.14, .20, .31), .012, R.simple_mat('b', R.srgb(BRASS), .2, 1)); torus((1.14, 0, .31), .04, .016, lac(NAVY))
    wound(.022, .066, -.20, -.05, WHITE, (1.14, -.03, .31), (-math.pi / 2, 0, 0), 20, .004)
    dy, R1, r1 = 0, r + .03, .042
    d = math.hypot(1.14, .74 - .31); base = math.atan2(.31 - .74, 1.14); al = math.acos((R1 - r1) / d)
    for sg in (1, -1):
        a = base + sg * al
        thread([(R1 * math.cos(a), 0, .74 + R1 * math.sin(a)), (1.14 + r1 * math.cos(a), 0, .31 + r1 * math.sin(a))], .006, '#F3E3BE')
    key((.35, 0, .6), 1.1)
    R.camera(s, (-1.75, -4.9, 2.05), (.33, 0, .62), 88)
    return s


def spools():
    s = stage()
    for x, y, c, h in ((-.48, .12, GREEN, .78), (.02, -.14, SAFF, .92), (.52, .16, WHITE, .72)):
        lathe([(.0001, 0), (.25, 0), (.26, .02), (.25, .05), (.20, .06)], wood('#B9793A'), (x, y, 0))
        wound(.225, .115, .055, h, c, (x, y, 0), turns=46, d=.007)
        lathe([(.11, h - .01), (.125, h + .02), (.12, h + .05), (.06, h + .075), (.0001, h + .08)], wood('#B9793A'), (x, y, 0))
    pts = [(.16, -.24, .5), (.32, -.44, .2), (.3, -.62, .02), (.0, -.72, .01), (-.34, -.62, .01), (-.52, -.42, .01), (-.36, -.34, .01), (-.12, -.5, .01), (.12, -.86, .01), (.62, -.72, .01), (.86, -.42, .01)]
    thread(pts, .009, SAFF)
    key((0, 0, .4), 1)
    R.camera(s, (-.7, -4.6, 2.5), (.03, -.12, .38), 98)
    return s


def bag():
    s = stage()
    T.export('telia-rumal', os.path.join(R.TMP, 'telia-rumal'))
    m = R.cloth_mat('telia-rumal', 'cotton')
    nu, nv = 260, 200
    a = np.linspace(0, 2 * np.pi, nu)[None].repeat(nv, 0); v = np.linspace(0, 1, nv)[:, None].repeat(nu, 1)
    puff = np.sin(np.pi * np.clip(v, .02, 1) ** .75) ** .6
    hw, dp = .56 + .05 * puff, .045 + .19 * puff
    ex = .42
    x = hw * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** ex; y = dp * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .75
    y = y + .018 * np.sin(x * 13 + v * 4) * v + .012 * np.sin(v * 17 + x * 6)
    z = v * 1.12 - .035 * np.cos(x * 3) * v + .02 * np.sin(x * 7) * v
    front = np.where(np.sin(a) < 0, 1, -1)
    UV = np.stack([.5 + x / 1.62 * front, .16 + v * .62], -1)
    R.grid_mesh(np.stack([x, y, z], -1), UV, m)
    nb = 80
    th = np.linspace(0, 1, nb)[:, None].repeat(nu, 1)
    P = np.stack([x[0] * th, y[0] * th, z[0] * np.ones_like(th)], -1); R.grid_mesh(P, np.zeros((nb, nu, 2)) + .5, m)
    for yy, lean in ((-.055, -.10), (.055, .05)):
        for k in range(1):
            t = np.linspace(0, np.pi, 80); w = np.linspace(-.036, .036, 6)
            C = np.stack([.30 * np.cos(t), yy + lean * np.sin(t), 1.02 + .52 * np.sin(t) ** .8], -1)
            nrm = np.stack([np.cos(t), 0 * t, np.sin(t)], -1)
            P = C[:, None] + nrm[:, None] * w[None, :, None]
            o = R.grid_mesh(P, np.zeros((80, 6, 2)) + (.02, .5), R.simple_mat('strap', R.srgb('#1A1720'), .8))
            sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = .014
    key((0, 0, .6), .95)
    R.camera(s, (-1.15, -4.7, 1.75), (0, 0, .74), 86)
    return s


def loom():
    s = stage(1200, 1000)
    w = wood('#A5642B'); W2, D = .78, .82
    for x in (-W2, W2):
        for y, h in ((-D, .62), (D, 1.28), (.05, 1.28)):
            box((x, y, h / 2), (.09, .09, h), w); ball((x, y, h + .035), .055, lac(SAFF))
        box((x, 0, .16), (.07, 1.72, .07), w); box((x, .43, 1.2), (.07, .84, .07), w)
    cyl((-W2 - .1, -D, .56), (W2 + .1, -D, .56), .075, lac(GREEN)); cyl((-W2 - .1, D, .66), (W2 + .1, D, .66), .085, lac(NAVY))
    cyl((-W2 - .06, .05, 1.14), (W2 + .06, .05, 1.14), .035, lac(SAFF))
    T.export('pochampally-ikat-indigo', os.path.join(R.TMP, 'pochampally-ikat-indigo'))
    m = R.cloth_mat('pochampally-ikat-indigo', 'silk')
    fell = -.18
    u, v = np.meshgrid(np.linspace(0, 1, 80), np.linspace(0, 1, 80))
    X = (u - .5) * 1.24; Y = fell + (-D - fell) * v; Z = .66 - .02 * v
    R.grid_mesh(np.stack([X, Y, Z], -1), np.stack([u, .82 - v * .5], -1), m)
    a = np.linspace(math.pi / 2, math.pi * 1.55, 40)
    U, A = np.meshgrid(np.linspace(0, 1, 80), a)
    R.grid_mesh(np.stack([(U - .5) * 1.24, -D + .083 * np.cos(A), .56 + .083 * np.sin(A)], -1), np.stack([U, .32 - (A - math.pi / 2) * .04], -1), m)
    for i in range(96):
        x = (i / 95 - .5) * 1.22; up = .055 if i % 2 else -.055
        c = WHITE if i % 12 not in (0, 1) else SAFF
        thread([(x, fell, .66), (x, .05, .67 + up), (x, .05, .67 + up), (x, D, .735)], .0035, c)
    for y, z in ((.02, 0), (.10, .03)):
        for zz in (.50, .92): cyl((-.66, y, zz + z), (.66, y, zz + z), .015, lac(NAVY), v=16)
        for i in range(48): thread([((i / 47 - .5) * 1.22, y, .50 + z), ((i / 47 - .5) * 1.22, y, .92 + z)], .0018, WHITE)
        for x in (-.4, .4): thread([(x, y, .92 + z), (x, .05, 1.14)], .004, '#F3E3BE')
    box((0, -.10, .80), (1.46, .05, .06), lac(SAFF)); box((0, -.10, .56), (1.46, .06, .06), lac(SAFF))
    for i in range(70): cyl(((i / 69 - .5) * 1.28, -.10, .59), ((i / 69 - .5) * 1.28, -.10, .77), .0028, w, v=8)
    box((0, -1.22, .34), (1.1, .24, .05), w)
    for x in (-.46, .46): box((x, -1.22, .16), (.06, .2, .32), w)
    key((0, -.1, .6), 1.25)
    R.camera(s, (-3.3, -5.0, 3.1), (-.02, -.14, .54), 82)
    return s


for name in want or ['shuttle', 'charkha', 'spools', 'bag', 'loom']:
    s = globals()[name]()
    s.render.filepath = os.path.join(OUT, name + '.webp')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)
