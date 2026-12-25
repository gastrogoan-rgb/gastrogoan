# LA INVITACIÓN en 3D (prueba de nivel). uso: python escena.py SALIDA.png ANCHO ALTO MUESTRAS [toma]
import bpy, bmesh, math, sys, random, os
LINO = os.environ.get('LINO', 'verde'); RAPIDO = os.environ.get('RAPIDO')
from mathutils import Vector, noise
OUT, W, H, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); TOMA = sys.argv[5] if len(sys.argv) > 5 else 'a'
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.cycles.max_bounces = 10; S.cycles.transmission_bounces = 10; S.cycles.caustics_refractive = False; S.cycles.caustics_reflective = False
S.render.resolution_x, S.render.resolution_y = W, H; S.render.filepath = OUT; S.render.image_settings.file_format = 'PNG'
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .65
try: S.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e: print(e)

def mat(n, color, rough=.5, metal=0, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def nodo(m, t, **k):
    n = m.node_tree.nodes.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n
def bump(m, alto, escala, detalle=6, dist=.0004, coord='Object'):
    L = m.node_tree.links; tc = nodo(m, 'ShaderNodeTexCoord'); no = nodo(m, 'ShaderNodeTexNoise'); no.inputs['Scale'].default_value = escala; no.inputs['Detail'].default_value = detalle
    b = nodo(m, 'ShaderNodeBump'); b.inputs['Strength'].default_value = alto; b.inputs['Distance'].default_value = dist
    L.new(tc.outputs[coord], no.inputs['Vector']); L.new(no.outputs['Fac' if 'Fac' in no.outputs else 0], b.inputs['Height']); L.new(b.outputs['Normal'], m.node_tree.nodes['Principled BSDF'].inputs['Normal']); return no, b
def obj(n, me, m=None):
    o = bpy.data.objects.new(n, me); C.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def liso(o):
    for p in o.data.polygons: p.use_smooth = True
    return o
def torno(n, perfil, mats, seg=160, irreg=None):
    """superficie de revolución; perfil = [(r, z, indice de material)…]"""
    me = bpy.data.meshes.new(n); V = []; F = []; M = []
    for i in range(seg):
        a = i / seg * 2 * math.pi
        for r, z, *_ in perfil:
            k = irreg(a, r, z) if irreg else 1; V.append((math.cos(a) * r * k, math.sin(a) * r * k, z))
    p = len(perfil)
    for i in range(seg):
        for j in range(p - 1):
            a, b = i * p + j, ((i + 1) % seg) * p + j; F.append((a, b, b + 1, a + 1)); M.append(perfil[j + 1][2] if len(perfil[j + 1]) > 2 else 0)
    me.from_pydata(V, [], F); me.update(); o = obj(n, me)
    for m in mats: me.materials.append(m)
    for q, i in zip(me.polygons, M): q.material_index = i
    return liso(o)

# ── materiales
lino = mat('lino', {'verde': (.050, .082, .058), 'marfil': (.78, .71, .60), 'tinta': (.045, .042, .038)}[LINO], .94, Sheen_Weight=.55); lino.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value = {'verde': (.55, .75, .55, 1), 'marfil': (1, .95, .85, 1), 'tinta': (.8, .7, .6, 1)}[LINO]
L = lino.node_tree.links; B = lino.node_tree.nodes['Principled BSDF']; tc = nodo(lino, 'ShaderNodeTexCoord'); tot = None
for eje, esc in (('X', 520), ('Y', 500)):
    w = nodo(lino, 'ShaderNodeTexWave', bands_direction=eje); w.inputs['Scale'].default_value = esc; w.inputs['Distortion'].default_value = 3.2; w.inputs['Detail'].default_value = 3; w.inputs['Detail Scale'].default_value = .5; L.new(tc.outputs['Object'], w.inputs['Vector'])
    if tot is None: tot = w.outputs['Fac' if 'Fac' in w.outputs else 1]
    else:
        ma = nodo(lino, 'ShaderNodeMath', operation='ADD'); L.new(tot, ma.inputs[0]); L.new(w.outputs['Fac' if 'Fac' in w.outputs else 1], ma.inputs[1]); tot = ma.outputs[0]
bu = nodo(lino, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .9; bu.inputs['Distance'].default_value = .0012; L.new(tot, bu.inputs['Height']); L.new(bu.outputs['Normal'], B.inputs['Normal'])
papel = mat('papel', (.83, .75, .62), .82, Sheen_Weight=.12); bump(papel, .35, 1400, 8, .00025)
papel2 = mat('papel-solapa', (.85, .775, .65), .82, Sheen_Weight=.12); bump(papel2, .35, 1500, 8, .00025)
cera = mat('cera', (.016, .075, .038), .40, Subsurface_Weight=.25, Coat_Weight=.35, Coat_Roughness=.26); cera.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.002, .006, .003); bump(cera, .25, 90, 3, .0012)
porc = mat('porcelana', (.88, .87, .84), .10, Coat_Weight=.6, Coat_Roughness=.03); verde = mat('filo verde', (.018, .062, .040), .14, Coat_Weight=.8); oro = mat('oro', (.86, .58, .22), .20, 1); laton = mat('laton', (.72, .47, .17), .26, 1); bump(laton, .12, 60, 4, .0008)
acero = mat('acero', (.78, .76, .72), .16, 1); bump(acero, .05, 50, 3, .0005)
vela = mat('vela', (.93, .86, .72), .38, Subsurface_Weight=1); vela.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.022, .012, .006)
tinta = mat('tinta', (.030, .085, .055), .5)
vidrio = bpy.data.materials.new('vidrio'); vidrio.use_nodes = True; nt = vidrio.node_tree; nt.nodes.clear(); g = nt.nodes.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = 1.46; g.inputs['Roughness'].default_value = 0; tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); lp = nt.nodes.new('ShaderNodeLightPath'); so = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); nt.links.new(g.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], so.inputs[0])
vino = mat('vino', (.22, .004, .012), .02, Transmission_Weight=.86, IOR=1.34)

# ── la mesa: lino con arrugas de verdad
me = bpy.data.meshes.new('mesa'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=420, y_segments=420, size=.9)
for v in bm.verts:
    x, y = v.co.x, v.co.y
    z = noise.fractal(Vector((x * 2.1, y * 2.6, 1.3)), 1, 2, 4) * .0125 + abs(noise.noise(Vector((x * 5 + y * 3.4, y * 1.5 - x, 7)))) * .0120 + noise.noise(Vector((x * 30, y * 30, 2))) * .0004
    pl = .0042 * math.exp(-((x + .245) / .006) ** 2) + .0038 * math.exp(-((y - .47) / .006) ** 2) + .0022 * math.exp(-((x - .62) / .006) ** 2)
    d = min(1, max(0, (math.hypot(x / 1.35, y) - .10) / .14)); v.co.z = z * d * d + pl
bm.to_mesh(me); bm.free(); liso(obj('mesa', me, lino))

# ── el sobre (22 × 12 cm) con sus dobleces, y la solapa un poco levantada
def lamina(n, pts, z, gr, m, curva=None, sub=18):
    me = bpy.data.meshes.new(n); bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in pts]; bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    for v in bm.verts: v.co.z = z + (curva(v.co.x, v.co.y) if curva else 0)
    bm.to_mesh(me); bm.free(); o = obj(n, me, m); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = gr; s.offset = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = gr * .35; b.segments = 2; b.limit_method = 'ANGLE'; return liso(o)
sob = bpy.data.objects.new('sobre', None); C.objects.link(sob); a, h = .110, .061
piezas = [lamina('cuerpo', [(-a, -h), (a, -h), (a, h), (-a, h)], .0010, .0009, papel),
          lamina('izq', [(-a, -h), (-.004, -.002), (-.004, .004), (-a, h)], .0021, .00035, papel, lambda x, y: .0004 * max(0, (x + a) / a)),
          lamina('der', [(a, h), (.004, .004), (.004, -.002), (a, -h)], .0021, .00035, papel, lambda x, y: .0004 * max(0, (a - x) / a)),
          lamina('abajo', [(-a, -h), (a, -h), (.010, .004), (0, .0075), (-.010, .004)], .0027, .00035, papel, lambda x, y: .0007 * max(0, (y + h) / h)),
          lamina('solapa', [(a, h), (-a, h), (-a * .955, h * .74), (-.012, -.0185), (0, -.023), (.012, -.0185), (a * .955, h * .74)], .0036, .0004, papel2, lambda x, y: .0030 * math.sin(max(0, min(1, (h - y) / .084)) * math.pi) * .8 + .0004)]
for p in piezas: p.parent = sob

# ── el lacre, con su borde irregular y las letras hundidas
R = .0165
def irr(t, r, z): return 1 + (r / R) ** 3 * (.085 * math.sin(3 * t + .6) + .055 * math.sin(5 * t + 2.1) + .035 * math.sin(8 * t))
la = torno('lacre', [(0, .0026), (R * .62, .0026), (R * .67, .0027), (R * .70, .0036), (R * .76, .0047), (R * .86, .0049), (R * .95, .0040), (R * 1.0, .0021), (R * 1.005, .0006), (R * .99, 0)], [cera], 220, irr)
sb = la.modifiers.new('s', 'SUBSURF'); sb.levels = 1; sb.render_levels = 2; la.parent = sob; la.location = (0, -.0165, .0062); la.rotation_euler = (-.17, .06, .35)
def texto(t, f, cu, ext, m, pos, padre, al='CENTER', rot=0, bis=0):
    c = bpy.data.curves.new(t, 'FONT'); c.body = t; c.font = bpy.data.fonts.load(f); c.size = cu; c.extrude = ext; c.bevel_depth = bis; c.bevel_resolution = 2; c.align_x = al; c.align_y = 'CENTER'; o = bpy.data.objects.new(t, c); C.objects.link(o); o.data.materials.append(m); o.parent = padre; o.location = pos; o.rotation_euler = (0, 0, rot); return o
texto('LPC', '/tmp/claude-0/b3d/sg.ttf', .0098, .0004, cera, (0, 0, .0028), la, bis=.00022, rot=-.35)
texto('Para ti', '/tmp/claude-0/b3d/pluma.ttf', .030, .00002, tinta, (.050, -.040, .0040), sob, rot=.02)
sob.location = (-.012, -.035, .0012); sob.rotation_euler = (0, 0, math.radians(-13))

# ── el plato con el filo verde y oro, los cubiertos, la copa y la vela
def plato(x, y, r=.135):
    k = r / .135; f = [(0, .004, 0), (.070, .004, 0), (.082, .0052, 0), (.090, .0105, 0), (.096, .0140, 0), (.104, .0158, 0), (.1215, .0188, 0), (.1218, .0190, 2), (.1226, .0191, 2), (.1229, .0191, 0), (.1240, .0193, 0), (.1242, .0194, 1), (.1318, .0206, 1), (.1320, .0206, 2), (.1346, .0208, 2), (.1352, .0200, 0), (.1335, .0182, 0), (.108, .0132, 0), (.098, .0095, 0), (.090, .0030, 0), (.075, .0010, 0), (.070, 0, 0)]
    o = torno('plato', [(a * k, b * k, c) for a, b, c in f], [porc, verde, oro], 256); o.location = (x, y, .003); return o
plato(.150, .165)
def copa(x, y, e=1):
    ex = [(0, .0), (.034, .0006), (.035, .0016), (.030, .0028), (.012, .0060), (.0048, .012), (.0040, .030), (.0040, .075), (.0052, .086), (.016, .096), (.031, .110), (.0395, .128), (.0405, .146), (.0375, .172), (.0315, .204)]
    ins = [(.0307, .204), (.0367, .172), (.0397, .146), (.0387, .128), (.0302, .1112), (.0152, .0978), (.002, .0920), (0, .0918)]
    o = torno('copa', [(r * e, z * e, 0) for r, z in ex + ins], [vidrio], 128); vi = torno('vino', [(0, .0922, 0), (.002, .0923, 0), (.0150, .0981, 0), (.0300, .1115, 0), (.0384, .1282, 0), (.0393, .1405, 0), (.0380, .1408, 0), (0, .1406, 0)], [vino], 128)
    for q in (o, vi): q.location = (x, y, .003)
copa(-.165, .215); plato(-.02, .62, .13); copa(.21, .47)
def cubierto(x, y, rot, fork=True):
    me = bpy.data.meshes.new('cub'); bm = bmesh.new()
    def tira(P, gr):
        ant = None
        for px, w, z in P:
            f = [bm.verts.new((-w + dx, px, z)) for dx in (0,)] + [bm.verts.new((w, px, z)), bm.verts.new((w, px, z - gr)), bm.verts.new((-w, px, z - gr))]
            if ant:
                for i in range(4): bm.faces.new((ant[i], ant[(i + 1) % 4], f[(i + 1) % 4], f[i]))
            else: bm.faces.new(f)
            ant = f
        bm.faces.new(ant[::-1])
    tira([(-.100, .0085, .0035), (-.092, .0100, .0036), (-.06, .0072, .0045), (-.02, .0036, .0075), (.03, .0032, .0095), (.052, .0058, .0080), (.060, .0112, .0060), (.070, .0122, .0052)] if fork else [(-.100, .0082, .0035), (-.06, .0080, .0040), (-.02, .0068, .0045), (.005, .0072, .0045), (.02, .0092, .0040), (.08, .0088, .0035), (.108, .0048, .0032), (.113, .0010, .0030)], .0020)
    if fork:
        for i in range(4):
            cx = -.0092 + i * .00613
            for v0, v1 in (((.068, .0051), (.100, .0068)), ((.100, .0068), (.112, .0096))):
                q = [bm.verts.new((cx + s * (.0019 if v0[0] < .09 else .0016), p[0], p[1] - d)) for p in (v0, v1) for s, d in ((-1, 0), (1, 0), (1, .0017), (-1, .0017))]
                for i2 in range(4): bm.faces.new((q[i2], q[(i2 + 1) % 4], q[4 + (i2 + 1) % 4], q[4 + i2]))
                bm.faces.new(q[4:]); bm.faces.new(q[3::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); o = obj('cub', me, acero); b = o.modifiers.new('b', 'BEVEL'); b.width = .0006; b.segments = 3; s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = 2; o.location = (x, y, .003); o.rotation_euler = (0, 0, rot); return liso(o)
cubierto(-.020, .185, math.radians(4)); cubierto(.318, .150, math.radians(-4), False)
VX, VY = -.055, .335
torno('candelero', [(0, .0, 0), (.043, .0, 0), (.0445, .002, 0), (.043, .005, 0), (.036, .0075, 0), (.022, .012, 0), (.011, .021, 0), (.0085, .028, 0), (.0125, .032, 0), (.0125, .035, 0), (.0080, .039, 0), (.0075, .046, 0), (.0110, .051, 0), (.0175, .054, 0), (.0185, .056, 0), (.0150, .058, 0), (.0150, .078, 0), (.0195, .081, 0), (.0195, .083, 0), (.0118, .083, 0), (.0118, .07, 0), (0, .07, 0)], [laton], 128).location = (VX, VY, .003)
def goteo(t, r, z): return 1 + (.05 * math.sin(3 * t + z * 40) + .035 * math.sin(7 * t + 1 - z * 90)) * min(1, max(0, (z - .06) / .1))
torno('vela', [(0, .07, 0), (.0110, .07, 0), (.0108, .12, 0), (.0105, .17, 0), (.0103, .205, 0), (.0104, .2145, 0), (.0096, .2165, 0), (.0075, .2125, 0), (0, .2110, 0)], [vela], 96, goteo).location = (VX, VY, .003)
fl = bpy.data.materials.new('llama'); fl.use_nodes = True; nt = fl.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); ra = nt.nodes.new('ShaderNodeValToRGB'); tcf = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ')
ra.color_ramp.elements[0].position = .02; ra.color_ramp.elements[0].color = (.10, .16, .55, 1); ra.color_ramp.elements[1].position = 1; ra.color_ramp.elements[1].color = (1, .22, .03, 1); e = ra.color_ramp.elements.new(.22); e.color = (1, .50, .12, 1); e = ra.color_ramp.elements.new(.55); e.color = (1, .80, .40, 1)
nt.links.new(tcf.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs['Z'], ra.inputs[0]); nt.links.new(ra.outputs[0], em.inputs[0]); em.inputs[1].default_value = 26; nt.links.new(em.outputs[0], ou.inputs[0])
fz = VZ = .003 + .2145
ll = torno('llama', [(0, 0, 0), (.0024, .0018, 0), (.0043, .0060, 0), (.0046, .0100, 0), (.0038, .0165, 0), (.0022, .0245, 0), (.0008, .0315, 0), (0, .0345, 0)], [fl], 48); ll.location = (VX, VY, fz + .0035); ll.visible_shadow = False
me = torno('mecha', [(.0006, -.003, 0), (.0006, .0075, 0), (0, .008, 0)], [mat('mecha', (.01, .008, .006), .9)], 12); me.location = (VX, VY, fz)

hoja = mat('hoja', (.060, .110, .040), .42, Sheen_Weight=.15); nt = hoja.node_tree; gi = nt.nodes.new('ShaderNodeNewGeometry'); mc = nt.nodes.new('ShaderNodeMix'); mc.data_type = 'RGBA'; mc.inputs['A'].default_value = (.050, .098, .034, 1); mc.inputs['B'].default_value = (.30, .36, .27, 1); nt.links.new(gi.outputs['Backfacing'], mc.inputs['Factor']); nt.links.new(mc.outputs['Result'], nt.nodes['Principled BSDF'].inputs['Base Color'])
rama = mat('rama', (.16, .11, .065), .8); oliva = mat('oliva', (.085, .110, .030), .22, Coat_Weight=.5)
def hoja_(p, d, giro, L_=.045, a_=.0062):
    me = bpy.data.meshes.new('h'); bm = bmesh.new(); N_ = 14; F = []
    cu = random.uniform(-.010, .012)
    for i in range(N_ + 1):
        t = i / N_; w_ = a_ * math.sin(math.pi * min(1, t ** .78)) ** .9 * (1 - .15 * t); z_ = cu * math.sin(t * math.pi * .9); F.append([bm.verts.new((L_ * t, -w_, z_ + w_ * .42)), bm.verts.new((L_ * t, 0, z_)), bm.verts.new((L_ * t, w_, z_ + w_ * .42))])
    for i in range(N_):
        for j in (0, 1): bm.faces.new((F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); o = obj('hoja', me, hoja); sb_ = o.modifiers.new('s', 'SUBSURF'); sb_.render_levels = 1; q = Vector(d).normalized().to_track_quat('X', 'Z'); o.rotation_mode = 'QUATERNION'; from mathutils import Quaternion; o.rotation_quaternion = q @ Quaternion((1, 0, 0), giro); o.location = p; return liso(o)
def olivo(p0, ang, largo=.19, n=11, sem=2):
    random.seed(sem); c = bpy.data.curves.new('rama', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .00115; sp = c.splines.new('BEZIER'); sp.bezier_points.add(3); P = []
    for i in range(4):
        t = i / 3; P.append(Vector((p0[0] + math.cos(ang + .35 * t) * largo * t, p0[1] + math.sin(ang + .35 * t) * largo * t, p0[2] + .004 + .012 * math.sin(t * 2.6))))
    for b_, v in zip(sp.bezier_points, P): b_.co = v; b_.handle_left_type = b_.handle_right_type = 'AUTO'; b_.radius = 1
    sp.bezier_points[-1].radius = .45; o = bpy.data.objects.new('rama', c); C.objects.link(o); o.data.materials.append(rama)
    for i in range(n):
        t = .08 + .92 * i / (n - 1); k_ = t * 3; a0 = min(2, int(k_)); q = P[a0].lerp(P[a0 + 1], k_ - a0); dr = (P[a0 + 1] - P[a0]).normalized()
        for lado in (-1, 1):
            gi_ = random.uniform(.55, .95) * lado * (1 - .55 * t); d_ = Vector((dr.x * math.cos(gi_) - dr.y * math.sin(gi_), dr.x * math.sin(gi_) + dr.y * math.cos(gi_), random.uniform(.02, .42))); hoja_(q, d_, random.uniform(-.9, .9), random.uniform(.034, .050) * (1 - .25 * t))
        if i in (3, 6, 7):
            m_ = torno('oliva', [(0, -.0078, 0), (.0035, -.0070, 0), (.0058, -.0035, 0), (.0062, .0005, 0), (.0052, .0045, 0), (.0028, .0074, 0), (0, .0082, 0)], [oliva], 32); m_.location = q + Vector((random.uniform(-.008, .008), random.uniform(-.008, .008), .003)); m_.rotation_euler = (random.uniform(.9, 1.6), random.uniform(-.6, .6), random.uniform(0, 3))
olivo((-.235, .085, .004), math.radians(-38)); random.seed(11)

# ── luz: la vela manda; un ventanal frío al fondo dibuja los bordes; puntos de luz desenfocados detrás
def luz(t, pos, en, col, **k):
    d = bpy.data.lights.new(t, t); d.energy = en; d.color = col
    for a_, v in k.items(): setattr(d, a_, v)
    o = bpy.data.objects.new(t, d); C.objects.link(o); o.location = pos; return o
PL = luz('POINT', (VX, VY, fz + .018), 2.3, (1, .54, .20), shadow_soft_size=.011)
def area(pos, hacia, en, col, tam):
    o = luz('AREA', pos, en, col, size=tam); o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
area((-1.05, .22, .34), (0, .05, 0), 4.6, (1, .66, .40), .34); area((1.05, .75, .50), (.05, .1, 0), 3.4, (.55, .72, 1), .40); area((.1, -.9, .9), (0, 0, 0), .60, (1, .86, .70), .8)
W_ = bpy.data.worlds.new('w'); S.world = W_; W_.use_nodes = True; W_.node_tree.nodes['Background'].inputs[0].default_value = (.012, .010, .009, 1); W_.node_tree.nodes['Background'].inputs[1].default_value = 1
pared = mat('pared', (.30, .20, .13), .85); bump(pared, .5, 3, 4, .02); me_ = bpy.data.meshes.new('pared'); me_.from_pydata([(-5, 4.2, -1), (5, 4.2, -1), (5, 4.2, 4), (-5, 4.2, 4)], [], [(0, 1, 2, 3)]); obj('pared', me_, pared)
for x_ in (-2.3, -.75, .95, 2.5):
    l_ = luz('SPOT', (x_, 3.90, 1.25), 95, (1, .58, .26), shadow_soft_size=.05, spot_size=math.radians(120), spot_blend=.9); l_.rotation_euler = (Vector((x_, 4.2, .35)) - Vector((x_, 3.95, 1.55))).to_track_quat('-Z', 'Y').to_euler()
for i in range(46):
    m = bpy.data.materials.new('b%d' % i); m.use_nodes = True; m.node_tree.nodes.clear(); em = m.node_tree.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, random.uniform(.42, .66), random.uniform(.12, .30), 1); em.inputs[1].default_value = random.choice((10, 16, 30, 70)); o_ = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(em.outputs[0], o_.inputs[0])
    b = torno('bk', [(0, -.006, 0), (.005, -.003, 0), (.006, 0, 0), (.005, .003, 0), (0, .006, 0)], [m], 12); b.location = (random.uniform(-2.1, 2.3), random.uniform(1.7, 3.7), random.uniform(-.02, .62)); b.visible_diffuse = False

# ── cámara
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co
T = {'a': ((.060, -.640, .300), (.018, .165, .098), 37, (-.012, -.045, .012), 3.4), 'b': ((-.115, -.205, .070), (-.010, -.040, .012), 58, (-.014, -.055, .010), 2.4), 'c': ((.075, .055, .78), (.075, .056, 0), 38, (.05, .05, .005), 5.6)}[TOMA if TOMA in 'abc' else 'a']
def mira(P, Q, lente, foco, f):
    co.location = P; co.rotation_euler = (Vector(Q) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lente; cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(foco) - Vector(P)).length; cam.dof.aperture_fstop = f; cam.dof.aperture_blades = 9; cam.clip_start = .005
ENERGIA = PL.data.energy
def cuadro(n, N):
    t = n / (N - 1); e = t * t * t * (t * (6 * t - 15) + 10)
    A = ((-.090, -.190, .060), (-.012, -.046, .010), 60, (-.014, -.056, .010), 2.2); Z = ((.060, -.640, .300), (.018, .165, .098), 37, (-.012, -.045, .012), 3.4)
    m = lambda p, q: tuple(a_ + (b_ - a_) * e for a_, b_ in zip(p, q)); mira(m(A[0], Z[0]), m(A[1], Z[1]), A[2] + (Z[2] - A[2]) * e, m(A[3], Z[3]), A[4] + (Z[4] - A[4]) * e)
    k = 1 + .05 * math.sin(n * 1.9) + .035 * math.sin(n * 3.7 + 1); ll.scale = (1 / math.sqrt(k), 1 / math.sqrt(k), k); ll.rotation_euler = (.05 * math.sin(n * .9), .06 * math.sin(n * .6 + 2), 0); PL.data.energy = ENERGIA * (.93 + .07 * k + .03 * math.sin(n * 1.3))
if TOMA.startswith('v'):
    import os
    N = int(TOMA.split(':')[1]); S.render.use_persistent_data = True; S.cycles.adaptive_threshold = .04
    for n in range(N):
        p_ = OUT % n
        if os.path.exists(p_): continue
        cuadro(n, N); S.render.filepath = p_; bpy.ops.render.render(write_still=True); print('LISTO', n, flush=True)
    sys.exit(0)
mira(*T)
bpy.ops.render.render(write_still=True); print('LISTO', OUT)
