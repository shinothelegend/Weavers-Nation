"""blender -b -P art/render_textiles.py -- <outdir> [keys...] : hang, fold and macro shot of every cloth, GPU only."""
import bpy, sys, os, math, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textiles as T

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
KEYS = [a for a in args[1:] if not a.startswith('--')] or list(T.CATALOGUE)
SHOTS = [a[2:] for a in args[1:] if a.startswith('--')] or ['hang', 'fold', 'macro']
TMP = os.path.join(OUT, '_tex')
os.makedirs(TMP, exist_ok=True)


def srgb(h):
    c = T.hexc(h)
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)


def gpu(scene):
    p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            p.compute_device_type = t
            p.get_devices()
            if any(d.type == t for d in p.devices):
                for d in p.devices:
                    d.use = d.type == t
                break
        except TypeError:
            continue
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'GPU'
    print('GPU backend', p.compute_device_type)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    gpu(s)
    s.cycles.samples = 56
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPTIX' if bpy.context.preferences.addons['cycles'].preferences.compute_device_type == 'OPTIX' else 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 6
    s.render.resolution_x, s.render.resolution_y = 960, 1200
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'WEBP'
    s.render.image_settings.quality = 86
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (1, .98, .95, 1)
    bg.inputs['Strength'].default_value = .30
    return s


def area(loc, target, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA')
    l.size = size
    l.energy = power
    l.color = color
    o = bpy.data.objects.new('a', l)
    o.location = loc
    bpy.context.collection.objects.link(o)
    aim(o, target)
    return o


def aim(o, target):
    from mathutils import Vector
    o.rotation_euler = (Vector(target) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()


def camera(s, loc, target, lens, fstop=None, focus=None):
    cd = bpy.data.cameras.new('c')
    cd.lens = lens
    o = bpy.data.objects.new('c', cd)
    o.location = loc
    bpy.context.collection.objects.link(o)
    aim(o, target)
    if fstop:
        cd.dof.use_dof = True
        cd.dof.aperture_fstop = fstop
        cd.dof.focus_distance = focus
    s.camera = o


def simple_mat(name, color, rough=.8, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


def cloth_mat(key, surface):
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    uv = N.new('ShaderNodeTexCoord')
    def tex(suffix, cs):
        t = N.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(TMP, key + suffix))
        t.image.colorspace_settings.name = cs
        t.extension = 'EXTEND'
        L.new(uv.outputs['UV'], t.inputs['Vector'])
        return t
    col, zar = tex('_c.png', 'sRGB'), tex('_z.png', 'Non-Color')
    L.new(col.outputs['Color'], b.inputs['Base Color'])
    mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = .82
    L.new(zar.outputs['Color'], mm.inputs[0]); L.new(mm.outputs[0], b.inputs['Metallic'])
    base_r = {'silk': .46, 'cotton': .82, 'sheer': .62, 'wool': .92}[surface]
    mr = N.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = base_r, .34
    L.new(zar.outputs['Color'], mr.inputs['Value']); L.new(mr.outputs[0], b.inputs['Roughness'])
    b.inputs['Sheen Weight'].default_value = {'silk': .06, 'cotton': .10, 'sheer': .08, 'wool': .35}[surface]
    b.inputs['Sheen Roughness'].default_value = .4
    # over/under thread relief: sin(x)*sin(y) checker at one cell per thread
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sep.inputs[0])
    def wave(sock, n):
        a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = n * math.pi
        L.new(sock, a.inputs[0])
        s = N.new('ShaderNodeMath'); s.operation = 'SINE'; L.new(a.outputs[0], s.inputs[0])
        return s
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'
    L.new(wave(sep.outputs['X'], T.W).outputs[0], k.inputs[0]); L.new(wave(sep.outputs['Y'], T.H).outputs[0], k.inputs[1])
    add = N.new('ShaderNodeMath'); add.operation = 'ADD'
    zz = N.new('ShaderNodeMath'); zz.operation = 'MULTIPLY'; zz.inputs[1].default_value = 1.1
    L.new(zar.outputs['Color'], zz.inputs[0]); L.new(k.outputs[0], add.inputs[0]); L.new(zz.outputs[0], add.inputs[1])
    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = {'silk': .32, 'cotton': .55, 'sheer': .4, 'wool': .8}[surface]
    bp.inputs['Distance'].default_value = .0009
    L.new(add.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    if surface == 'sheer':
        out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
        tr = N.new('ShaderNodeBsdfTranslucent'); L.new(col.outputs['Color'], tr.inputs['Color'])
        mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .28
        L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs['Surface'])
    return m


def grid_mesh(P, UV, mat, thick=.0012):
    nv, nu, _ = P.shape
    idx = np.arange(nu * nv).reshape(nv, nu)
    f = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('cloth')
    me.from_pydata(P.reshape(-1, 3).tolist(), [], f.tolist())
    uvl = me.uv_layers.new(name='UVMap')
    uvl.data.foreach_set('uv', UV.reshape(-1, 2)[f.ravel()].astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(f))
    me.materials.append(mat)
    o = bpy.data.objects.new('cloth', me)
    bpy.context.collection.objects.link(o)
    return o


def fringe(P0, P1, color, length, mat_rough=.8):
    """tassels along an edge; P0 edge points, P1 outward direction points"""
    cu = bpy.data.curves.new('fr', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = .0011
    cu.bevel_resolution = 1
    rng = np.random.default_rng(4)
    for p, d in zip(P0, P1):
        sp = cu.splines.new('POLY')
        sp.points.add(4)
        j = rng.normal(0, .004, 3)
        for k in range(5):
            t = k / 4
            q = p + d * length * t + j * t * t
            sp.points[k].co = (*q, 1)
    cu.materials.append(simple_mat('fringe', color, mat_rough))
    o = bpy.data.objects.new('fr', cu)
    bpy.context.collection.objects.link(o)


def shot_hang(key, surface, fr, tint, seed):
    s = reset()
    rng = np.random.default_rng(seed)
    m = cloth_mat(key, surface)
    WD, LN = 1.12, 1.56
    nu, nv = 560, 420
    u = np.linspace(0, 1, nu)[None, :].repeat(nv, 0)
    v = np.linspace(0, 1, nv)[:, None].repeat(nu, 1)
    ph = rng.uniform(0, 6.28, 6)
    fall = .22 + .78 * v ** .8
    stiff = {'silk': 1, 'cotton': .8, 'sheer': 1.05, 'wool': .72}[surface]
    a = u + .012 * np.sin(3 * v + ph[0])
    d = stiff * fall * (.046 * np.sin(2 * np.pi * 4.0 * a + ph[1] + .5 * v) + .021 * np.sin(2 * np.pi * 7.3 * a + ph[2] - .8 * v)
                        + .006 * np.sin(2 * np.pi * 15 * a + ph[3]) * v)
    gather = .86 + .05 * v
    x = WD * (u - .5) * gather - .010 * np.cos(2 * np.pi * 4.0 * a + ph[1]) * fall
    z = -LN * v + .008 * np.sin(2 * np.pi * u * 2 + ph[4]) * v
    y = -d
    r = .019
    # wrap over the rod
    arc = math.pi * r
    s_len = LN * v
    on = s_len < arc
    th = np.pi - s_len / r
    y = np.where(on, -r * np.cos(np.pi - th) * -1 * 1.0, -r + y * np.clip((s_len - arc) / .15, 0, 1))
    y = np.where(on, r * np.cos(s_len / r), y)
    z = np.where(on, r * np.sin(s_len / r), z + arc)
    P = np.stack([x, y, z], -1)
    UV = np.stack([u, 1 - v], -1)
    grid_mesh(P, UV, m)
    if fr:
        step = 5
        c = T.CATALOGUE[key][0]().rgb[-4].mean(0)
        e = P[-1, ::step]
        dirs = np.tile(np.array([0, 0, -1.]), (len(e), 1))
        fringe(e, dirs, tuple(np.clip(c, 0, 1) ** 2.2) + (1,), .075)
    # rod with brass ends
    bpy.ops.mesh.primitive_cylinder_add(radius=r * .9, depth=1.22, rotation=(0, math.pi / 2, 0), vertices=64)
    bpy.context.object.data.materials.append(simple_mat('teak', srgb('#6B3E1E'), .45))
    bpy.ops.object.shade_smooth()
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.03, location=(sx * .62, 0, 0), segments=48, ring_count=24)
        bpy.context.object.data.materials.append(simple_mat('brass', srgb('#D39A35'), .22, 1))
        bpy.ops.object.shade_smooth()
    # wall
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, .16, 0), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(simple_mat('wall', srgb(tint), .95))
    area((-1.9, -1.7, .7), (0, 0, -.7), .8, 58, (1, .96, .9))
    area((1.8, -2.4, -.4), (0, 0, -.8), 2.2, 13, (.92, .96, 1))
    camera(s, (0, -4.05, -.76), (0, 0, -.77), 81)
    return s


def shot_fold(key, surface, fr, tint, seed):
    s = reset()
    m = cloth_mat(key, surface)
    layers, gap, ln, wid = 9, .0088, .34, .27
    pts, dist = [], [0]
    def push(p):
        if pts:
            dist.append(dist[-1] + float(np.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1])))
        pts.append(p)
    rng = np.random.default_rng(seed)
    for i in range(layers):
        zc = i * gap
        j = rng.normal(0, .0028)
        xs = np.linspace(-ln / 2 + abs(j), ln / 2 - abs(j), 40)
        if i % 2:
            xs = xs[::-1]
        for xx in xs:
            t = i / (layers - 1)
            push((xx, zc + .004 * t * math.sin(xx * 9 + 1) + .0035 * t * math.cos(xx * 23)))
        if i < layers - 1:
            sg = 1 if i % 2 == 0 else -1
            for a in np.linspace(-math.pi / 2, math.pi / 2, 14)[1:-1]:
                push((sg * (ln / 2 - abs(j) + gap * .8 * math.cos(a)), zc + gap / 2 + gap / 2 * math.sin(a)))
    pts, dist = np.array(pts), np.array(dist)
    nw = 220
    w = np.linspace(0, 1, nw)
    P = np.zeros((len(pts), nw, 3)); UV = np.zeros((len(pts), nw, 2))
    P[..., 0] = pts[:, 0:1]
    P[..., 1] = (w - .5)[None] * wid
    P[..., 2] = pts[:, 1:2] + .0016 * np.sin(w * 17 + pts[:, 0:1] * 12)
    # the border runs along the front edge; the pallu lands on the top layer
    UV[..., 0] = .012 + w[None] * .40
    tot = dist[-1]
    top = 1.56
    UV[..., 1] = (.045 + (tot - dist) / top)[:, None]
    UV[..., 1] = np.clip(UV[..., 1], 0, .985)
    grid_mesh(P, UV, m)
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -.0055))
    bpy.context.object.data.materials.append(simple_mat('table', srgb(tint), .9))
    area((-.75, -.35, .75), (0, 0, 0), .5, 9.5, (1, .95, .88))
    area((.9, -.8, .7), (0, 0, 0), 1.2, 3.2, (.93, .97, 1))
    camera(s, (.27, -.70, .62), (.0, .0, .020), 56, 6.3, .95)
    return s


def shot_macro(key, surface, fr, tint, seed):
    s = reset()
    m = cloth_mat(key, surface)
    nu, nv = 700, 700
    u = np.linspace(0, 1, nu)[None, :].repeat(nv, 0)
    v = np.linspace(0, 1, nv)[:, None].repeat(nu, 1)
    rng = np.random.default_rng(seed + 5)
    ph = rng.uniform(0, 6.28, 4)
    S = .80
    x, y = (u - .5) * S, (.5 - v) * S
    q = x * .8 + y * .6
    z = .017 * np.sin(q * 15 + ph[0]) + .008 * np.sin(q * 29 + ph[1] + 3 * x) + .004 * np.sin(y * 21 + ph[2])
    P = np.stack([x + .06, y, z], -1)
    UV = np.stack([.0 + u * S / 1.12, .02 + (1 - v) * S / 1.56], -1)
    grid_mesh(P, UV, m)
    area((-.55, .45, .42), (0, 0, 0), .35, 6.2, (1, .95, .88))
    area((.6, -.5, .8), (0, 0, 0), 1, 2.6, (.94, .97, 1))
    camera(s, (-.03, -.27, .44), (-.04, -.005, 0), 60, 3.6, .515)
    return s


t0 = time.time()
for i, key in enumerate(T.CATALOGUE):
    if key not in KEYS:
        continue
    _, surface, fr, tint = T.CATALOGUE[key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    T.export(key, os.path.join(TMP, key))
    for sh in SHOTS:
        s = {'hang': shot_hang, 'fold': shot_fold, 'macro': shot_macro}[sh](key, surface, fr, tint, i * 7 + 2)
        s.render.filepath = os.path.join(OUT, f'{key}-{sh}.webp')
        bpy.ops.render.render(write_still=True)
        print('DONE', key, sh, round(time.time() - t0, 1), flush=True)
