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
    name = 'lac' + hexv + str(rough)
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = R.simple_mat(hexv, R.srgb(hexv), rough)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Coat Weight'].default_value = .7
    b.inputs['Coat Roughness'].default_value = .08
    m.name = name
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
    cu.materials.append(bpy.data.materials.get('th' + hexv) or R.simple_mat('th' + hexv, R.srgb(hexv), .7))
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


CW, CH, HUB, SPOKES = 1320, 1020, (0, 0, .88), 8


def plank(x0, x1, w0, w1, t, m, bevel=.006):
    """A slat along X that widens from w0 to w1, so the grain runs down its length."""
    V = [(x, sy * t / 2, sz * w / 2) for x, w in ((x0, w0), (x1, w1)) for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    F = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new('p'); me.from_pydata(V, [], F); me.update()
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return done(o, m, bevel, False)


def charkha(turn=0.0):
    """Box-frame spinning wheel: crossed slats, a corded rim, a drive cord and a spindle of saffron yarn. turn is in degrees."""
    s = stage(CW, CH)
    # EEVEE: light on the GPU, and 36 wheel frames take a minute.
    s.render.engine = 'BLENDER_EEVEE'
    s.eevee.taa_render_samples = 40; s.eevee.use_raytracing = False; s.eevee.use_shadows = True
    s.eevee.shadow_ray_count = 1; s.eevee.shadow_step_count = 6; s.eevee.shadow_pool_size = '128'
    honey, teak, dark = wood('#BD7430'), wood('#9C5823'), wood('#713A16')
    brass = R.simple_mat('brass', R.srgb(BRASS), .2, 1)
    hx, _, hz = HUB
    pivot = bpy.data.objects.new('pivot', None); pivot.location = HUB; bpy.context.collection.objects.link(pivot)
    spin = []
    rim = .70
    for y, off, m, tip in ((-.105, 0, honey, SAFF), (.105, .5, dark, GREEN)):
        for k in range(SPOKES):
            a = 2 * math.pi * (k + off) / SPOKES
            for o in (plank(.03, rim, .058, .098, .026, m), plank(rim - .115, rim - .078, .0985, .1005, .030, lac(tip), .002)):
                o.location = (0, y, 0); o.rotation_euler = (0, -a, 0); spin.append(o)
        side = -1 if y < 0 else 1
        spin.append(cyl((0, y - .024, 0), (0, y + .024, 0), .125, teak)); spin.append(torus((0, y + side * .026, 0), .098, .010, lac(NAVY)))
        for k in range(SPOKES):
            a = 2 * math.pi * (k + .5) / SPOKES
            spin.append(ball((.066 * math.cos(a), y + side * .026, .066 * math.sin(a)), .011, brass))
    # The rim is cord, laced between front and back slat tips.
    tipR = rim - .03
    def at(k, y, r=tipR): a = 2 * math.pi * k / SPOKES; return (r * math.cos(a), y, r * math.sin(a))
    for k in range(SPOKES):
        for q in (k - .5, k + .5): spin.append(thread([at(k, -.105), at(q, .105)], .0068, '#EAD3A0'))
        spin.append(thread([at(k, -.119), at(k + 1, -.119)], .0055, '#EAD3A0')); spin.append(thread([at(k + .5, .119), at(k + 1.5, .119)], .0055, '#EAD3A0'))
    for o in spin: o.parent = pivot; o['part'] = 'wheel'
    pivot.rotation_euler = (0, math.radians(turn), 0)
    # Axle and its two uprights
    cyl((hx, -.12, hz), (hx, .31, hz), .030, brass)
    front = [cyl((hx, -.31, hz), (hx, -.13, hz), .030, brass), ball((hx, -.318, hz), .046, brass, (1, .55, 1)), torus((hx, -.301, hz), .052, .009, dark)]
    def post(x, y, h, w, d, m, round_top):
        n = 20; pr = [(-w / 2, 0), (w / 2, 0)]
        pr += [(w / 2 * math.cos(t), h - w / 2 + w / 2 * math.sin(t)) for t in np.linspace(0, math.pi, n)] if round_top else [(w / 2, h), (-w / 2, h)]
        bm = bmesh.new(); vs = [bm.verts.new((z, px, 0)) for px, z in pr]; f = bm.faces.new(vs)
        ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, d))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('post'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('post', me); bpy.context.collection.objects.link(o)
        from mathutils import Matrix   # local X is up, so the grain climbs the post
        o.matrix_world = Matrix(((0, 1, 0, x), (0, 0, 1, y - d / 2), (1, 0, 0, .15), (0, 0, 0, 1)))
        return done(o, m, .008, False)
    def bands(x, y, z, w, d):
        return [box((x, y, z - i * .021), (w + .006, d + .006, .017), lac(c), .003) for i, c in enumerate((SAFF, WHITE, GREEN))]
    for y in (-.25, .25):
        made = [post(hx, y, hz + .02, .135, .075, honey if y < 0 else teak, False), *bands(hx, y, .44, .135, .075)]
        if y < 0: front += made
    for o in front: o['part'] = 'front'
    # Long plank, cross feet
    box(((1.62) / 2 - .06, 0, .105), (1.80, .20, .09), teak, .010)
    for x in (0, 1.50): 
        o = plank(-.45, .45, .10, .10, .19, honey, .010); o.rotation_euler = (0, 0, math.pi / 2); o.location = (x, 0, .05 if x == 0 else .05)
        for y in (-.40, .40): cyl((x, y, .098), (x, y, .106), .022, brass)
    box((hx, 0, .15), (.19, .62, .02), dark, .004); box((1.50, 0, .15), (.19, .46, .02), dark, .004)
    # Spindle between two round-topped uprights
    sx, sz = 1.50, .46
    for y in (-.13, .13): post(sx, y, .43, .098, .06, honey if y < 0 else teak, True); bands(sx, y, .30, .098, .06)
    cyl((sx, -.47, sz), (sx, .20, sz), .010, brass, .010); cyl((sx, -.52, sz), (sx, -.47, sz), .0015, brass, .010)
    lathe([(.0001, -.035), (.05, -.035), (.052, -.028), (.034, 0), (.052, .028), (.05, .035), (.0001, .035)], lac(NAVY), (sx, 0, sz), (math.pi / 2, 0, 0))
    torus((sx, -.178, sz), .060, .012, dark).scale = (1, 1, 1)
    wound(.024, .078, -.44, -.205, SAFF, (sx, 0, sz), (-math.pi / 2, 0, 0), 30, .005)
    # Drive cord from rim to spindle
    R1, r1 = rim - .012, .036
    d = math.hypot(sx - hx, hz - sz); base = math.atan2(sz - hz, sx - hx); al = math.acos((R1 - r1) / d)
    for sg in (1, -1):
        a = base + sg * al
        thread([(hx + R1 * math.cos(a), 0, hz + R1 * math.sin(a)), (sx + r1 * math.cos(a), 0, sz + r1 * math.sin(a))], .0068, '#EAD3A0')
    R.area((-2.6, -3.0, 3.6), (.6, 0, .5), 1.8, 250, (1, .95, .87)); R.area((3.2, -2.4, 1.8), (.6, 0, .6), 2.6, 70, (.9, .95, 1)); R.area((.8, 2.8, 2.6), (.6, 0, .6), 1.6, 120, (1, .88, .74))
    R.camera(s, (-1.15, -7.4, 2.45), (.52, 0, .735), 97)
    from bpy_extras.object_utils import world_to_camera_view as wc
    from mathutils import Vector
    bpy.context.view_layer.update()
    P = lambda v: tuple(round(c, 4) for c in (lambda q: (q.x, 1 - q.y))(wc(s, s.camera, Vector(v))))
    ring = [P((hx + r_ * math.cos(t), y, hz + r_ * math.sin(t))) for t in np.linspace(0, 6.3, 60) for y in (-.13, .13) for r_ in (rim + .02,)]
    px = lambda v: Vector((P(v)[0] * CW, P(v)[1] * CH))
    ex, ez = (px((hx + .35, 0, hz)) - px((hx - .35, 0, hz))) / .7, (px((hx, 0, hz + .35)) - px((hx, 0, hz - .35))) / .7
    print('PLANE', 'hub', P((hx, 0, hz)), 'x', tuple(ex / ex.length), 'z', tuple(ez / ex.length), flush=True)
    print('TIP', P((sx, -.52, sz)), 'HUB', P((hx, -.32, hz)), 'WHEEL', min(p[0] for p in ring), min(p[1] for p in ring), max(p[0] for p in ring), max(p[1] for p in ring), flush=True)
    return s


def toran():
    """Marigold and mango-leaf garland, hung over doorways."""
    import random
    from mathutils import Matrix, Vector
    rnd = random.Random(4)
    s = stage(1500, 560)
    s.render.engine = 'BLENDER_EEVEE'; s.eevee.taa_render_samples = 48; s.eevee.use_raytracing = True
    def petal_ball(name, hexv):
        bm = bmesh.new()
        for ring, (r, tilt, n, size) in enumerate(((.050, .05, 13, .034), (.044, .45, 12, .033), (.034, .85, 10, .030), (.022, 1.2, 7, .026), (.006, 1.5, 4, .022))):
            for k in range(n):
                a = 2 * math.pi * (k + ring * .5) / n + rnd.uniform(-.12, .12)
                for sgn in ((1, -1) if ring < 3 else (1,)):
                    m = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r * math.cos(tilt * .3), 0, sgn * r * math.sin(tilt) * .9)) @ Matrix.Rotation(-tilt * sgn, 4, 'Y') @ Matrix.Diagonal((size * .8, size, size * .30, 1))
                    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1, matrix=m)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        me.materials.append(R.simple_mat(name, R.srgb(hexv), .62))
        for q in me.polygons: q.use_smooth = True
        return me
    kinds = [petal_ball('mari-o', '#F27A12'), petal_ball('mari-y', '#FFB81F')]
    V, F, n = [], [], 12
    for i in range(n + 1):
        t = i / n; w = .052 * math.sin(math.pi * t ** .8) + .001
        for sx in (-1, 0, 1): V.append((sx * w, -.012 * (1 - abs(sx)) - .03 * math.sin(t * 3), -t * .30))
    for i in range(n):
        for j in (0, 1): F.append((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3))
    leaf = bpy.data.meshes.new('leaf'); leaf.from_pydata(V, [], F); leaf.materials.append(lac('#1E7A3A', .4))
    for q in leaf.polygons: q.use_smooth = True
    def put(me, loc, rot, sc=1.0):
        o = bpy.data.objects.new('t', me); o.location, o.rotation_euler, o.scale = loc, rot, (sc,) * 3
        bpy.context.collection.objects.link(o)
        if me is leaf: o.modifiers.new('s', 'SOLIDIFY').thickness = .006
    W2, bays = 1.62, 4
    for b in range(bays):
        x0, x1 = -W2 + 2 * W2 * b / bays, -W2 + 2 * W2 * (b + 1) / bays
        m = 9
        for k in range(m):
            t = (k + .5) / m; x = x0 + (x1 - x0) * t; z = -.30 * (1 - (2 * t - 1) ** 2)
            put(kinds[k % 2], (x, 0, z), (math.pi / 2 + rnd.uniform(-.3, .3), rnd.uniform(0, 6), rnd.uniform(-.3, .3)))
    for b in range(bays + 1):
        x = -W2 + 2 * W2 * b / bays; drop = 6 if b % 2 == 0 else 5
        for k in range(drop): put(kinds[(k + b) % 2], (x, -.05, -.02 - k * .082), (math.pi / 2 + rnd.uniform(-.3, .3), rnd.uniform(0, 6), 0), .98)
        for a in (-.42, 0, .42): put(leaf, (x + a * .06, -.05 + abs(a) * .03, -.02 - drop * .082 + .035), (0, -a, 0), .92)
    for b in range(bays):
        x = -W2 + 2 * W2 * (b + .5) / bays
        for a in (-.5, 0, .5): put(leaf, (x + a * .07, -.02, -.335), (0, -a, 0), .72)
    R.area((-1.6, -3, 2.0), (0, 0, -.3), 1.6, 170, (1, .95, .87)); R.area((2.4, -2, .6), (0, 0, -.3), 2, 45, (.9, .95, 1)); R.area((0, 1.6, 1.6), (0, 0, -.3), 1.6, 70, (1, .85, .6))
    R.camera(s, (0, -8.4, -.36), (0, 0, -.36), 100)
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


def layers(frames, box_, batch=9):
    """The site stacks three pictures: the stand without its wheel, the wheel alone, and the post in front of it.
    The wheel looks the same every 45 degrees, so a few frames cover that step and the page turns each one the rest of the way.
    Finished files are skipped, so run it again to carry on; a small batch keeps GPU memory free."""
    s = charkha()
    parts = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
    def shoot(name, keep):
        path = os.path.join(OUT, 'layers', name + '.png')
        if os.path.exists(path): return 0
        for o in parts: o.hide_render = not keep(o.get('part', 'stand'))
        s.render.image_settings.file_format = 'PNG'
        s.render.filepath = os.path.join(OUT, 'layers', '_now.png')
        bpy.ops.render.render(write_still=True); os.replace(s.render.filepath, path)
        return 1
    n = shoot('stand', lambda k: k != 'wheel') + shoot('front', lambda k: k == 'front')
    s.render.use_border = s.render.use_crop_to_border = True
    s.render.border_min_x, s.render.border_max_x = box_[0], box_[2]
    s.render.border_min_y, s.render.border_max_y = 1 - box_[3], 1 - box_[1]
    for f in range(frames):
        if n >= batch: break
        bpy.data.objects['pivot'].rotation_euler = (0, math.radians(360 / SPOKES * f / frames), 0)
        n += shoot(f'{f:02d}', lambda k: k == 'wheel')


if want[:1] == ['layers']:
    layers(int(want[1]), tuple(float(v) for v in want[2:6])); sys.exit()
for name in want or ['shuttle', 'charkha', 'spools', 'bag', 'loom']:
    s = globals()[name]()
    s.render.filepath = os.path.join(OUT, name + '.webp')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)
