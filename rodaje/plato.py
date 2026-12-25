"""EL PLATÓ · biblioteca para hacer las fotos de GastroGoan en 3D (Blender 5.3 sin ventana, Cycles, procesador).

    from plato import *
    inicio(exposicion=.3)
    caja('mesa', (2, .8, .04), (0, 0, .74), material_ph('oak_veneer_01'))
    foco((1, -1, 2), (0, 0, .8), 60, CALIDO)
    camara((0, -1.6, 1.2), mira=(0, 0, .8), lente=50, foco_en=(0, 0, .8), f=2.8)
    rueda('vela')

Se lanza con  bash rodaje/rueda.sh escenas/NOMBRE.py borrador|medio|final [TOMA]   ·   TODO EN METROS, z hacia arriba, el frente mira a -y.
"""
import bpy, bmesh, math, os, sys, json, random, fcntl, time, urllib.request, subprocess
from mathutils import Vector, Quaternion, Matrix, Euler, noise

RODAJE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(RODAJE)
CACHE = os.environ.get('GG_CACHE', '/tmp/claude-0/b3d/cache'); LETRAS = CACHE + '/letras/'
CALIDAD = os.environ.get('GG_CALIDAD', 'borrador'); TOMA = os.environ.get('GG_TOMA', ''); SALIDA = os.environ.get('GG_SALIDA', '/tmp/claude-0/b3d/out/prueba.png')
CAL = {'borrador': (640, 360, 28, .10), 'medio': (1120, 630, 72, .04), 'final': (1920, 1080, 150, .018), 'video': (1600, 900, 22, .05), 'guion': (640, 360, 16, .12)}[CALIDAD]
ES_FINAL = CALIDAD == 'final'; RES = '2k' if ES_FINAL else '1k'
CALIDO = (1, .58, .26); VELA = (1, .54, .20); SOL = (1, .78, .52); LUNA = (.42, .58, 1); DIA = (.86, .93, 1); BLANCA = (1, .95, .88)
TINTA = (.0056, .0056, .0056); VERDE_CLARO = (.451, .760, .521); VERDE_PUNTO = (.068, .124, .084); VERDE_CASA = (.036, .068, .046); VERDE_LUZ = (.105, .80, .30)   # #111 · #b3e2bf · #4a6352 · #35493b en lineal
S = None

# ───────────────────────────── arranque ─────────────────────────────
def inicio(exposicion=0., contraste='AgX - Medium High Contrast', mundo=(.004, .004, .005), semilla=7, vertical=False):
    """Deja la escena vacía y lista. exposicion en pasos; mundo = luz de relleno general (color lineal)."""
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; random.seed(semilla); noise.seed_set(semilla)
    S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = CAL[2]; c.use_adaptive_sampling = True; c.adaptive_threshold = CAL[3]; c.use_denoising = True
    c.max_bounces = 10; c.diffuse_bounces = 4; c.glossy_bounces = 6; c.transmission_bounces = 10; c.transparent_max_bounces = 16; c.volume_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8; c.blur_glossy = .5
    if CALIDAD in ('video', 'guion'):   # en una película mandan los fotogramas por minuto: menos rebotes, y la limpieza hace el resto
        c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 4; c.blur_glossy = 1.
        if os.environ.get('GG_MUESTRAS'): c.samples = int(os.environ['GG_MUESTRAS'].split(',')[0]); c.adaptive_threshold = float(os.environ['GG_MUESTRAS'].split(',')[1])
    r = S.render; r.resolution_x, r.resolution_y = ((720, 1280) if CALIDAD == 'video' else (CAL[1], CAL[0])) if vertical else (CAL[0], CAL[1]); r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'
    S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = exposicion
    try: S.view_settings.look = contraste
    except Exception as e: print('look:', e)
    w = bpy.data.worlds.new('mundo'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*mundo, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
    return S
def _pon(o): S.collection.objects.link(o); return o
def vacio(nombre='grupo', pos=(0, 0, 0), giro=0, escala=1):
    o = _pon(bpy.data.objects.new(nombre, None)); o.location = pos; o.rotation_euler = (0, 0, math.radians(giro)); o.scale = (escala,) * 3; return o
def cuelga(hijo, padre): hijo.parent = padre; return hijo
def liso(o, angulo=None):
    for p in o.data.polygons: p.use_smooth = True
    if angulo:
        m = o.modifiers.new('n', 'EDGE_SPLIT'); m.split_angle = math.radians(angulo)
    return o

# ───────────────────────────── materiales ─────────────────────────────
def material(nombre, color=(.5, .5, .5), rugoso=.5, metal=0, **k):
    """Principled. Los demás ajustes, con guion bajo: Coat_Weight=.5, Subsurface_Weight=1, Transmission_Weight=1, IOR=1.45, Sheen_Weight=.3…"""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rugoso; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def _b(m): return m.node_tree.nodes['Principled BSDF']
def nodo(m, tipo, **k):
    n = m.node_tree.nodes.new(tipo)
    for a, v in k.items(): setattr(n, a, v)
    return n
def une(m, a, b): m.node_tree.links.new(a, b)
def mezcla_color(m, fac, a, b, modo='MIX'):
    """nodo de mezcla de color; fac/a/b pueden ser salida de nodo o valor. Devuelve la salida."""
    n = nodo(m, 'ShaderNodeMix', data_type='RGBA', blend_type=modo)
    for i, v in ((0, fac), (6, a), (7, b)):
        if hasattr(v, 'node'): une(m, v, n.inputs[i])
        else: n.inputs[i].default_value = v if i == 0 else (*v[:3], 1)
    return n.outputs[2]
def ruido(m, escala=5, detalle=6, estira=(1, 1, 1), coord='Object', aspereza=.5, dist=0):
    tc = nodo(m, 'ShaderNodeTexCoord'); mp = nodo(m, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = estira; n = nodo(m, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = detalle; n.inputs['Roughness'].default_value = aspereza; n.inputs['Distortion'].default_value = dist
    une(m, tc.outputs[coord], mp.inputs[0]); une(m, mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
def rampa(m, entrada, *paradas):
    """paradas: (posición, color o gris)…"""
    r = nodo(m, 'ShaderNodeValToRGB'); une(m, entrada, r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(paradas): e.new(.5)
    for x, (p, c) in zip(e, paradas): x.position = p; x.color = (*(c if hasattr(c, '__len__') else (c,) * 3)[:3], 1)
    return r.outputs[0]
def relieve(m, altura, fuerza=.4, dist=.001):
    """suma un bump a lo que ya hubiera"""
    b = nodo(m, 'ShaderNodeBump'); b.inputs['Strength'].default_value = fuerza; b.inputs['Distance'].default_value = dist; une(m, altura, b.inputs['Height']); d = _b(m).inputs['Normal']
    if d.is_linked: une(m, d.links[0].from_socket, b.inputs['Normal'])
    une(m, b.outputs[0], d); return m
def vive(m, escala=6, de=-.10, a=.12, sucio=0.):
    """rompe el acabado de catálogo: el brillo varía a manchas (huellas, uso) y, si se quiere, el color también"""
    b = _b(m); base = b.inputs['Roughness'].default_value if not b.inputs['Roughness'].is_linked else .4
    if not b.inputs['Roughness'].is_linked: une(m, rampa(m, ruido(m, escala, 8, aspereza=.62), (.30, max(.02, base + de)), (.72, min(1, base + a))), b.inputs['Roughness'])
    if sucio and not b.inputs['Base Color'].is_linked:
        c = b.inputs['Base Color'].default_value[:3]; une(m, mezcla_color(m, rampa(m, ruido(m, escala * .6, 9, aspereza=.66), (.42, 0.), (.75, sucio)), c, tuple(x * .35 for x in c)), b.inputs['Base Color'])
    return m
def acero(rugoso=.30, tono=(.60, .59, .57), veta='X', uso=1.):
    """acero inoxidable cepillado de cocina, con huellas y arañazos. veta = eje del cepillado"""
    m = material('acero', tono, rugoso, 1); e = {'X': (3, 700, 700), 'Y': (700, 3, 700), 'Z': (700, 700, 3)}[veta]
    relieve(m, ruido(m, 1, 2, e), .22, .00025); relieve(m, rampa(m, ruido(m, 26, 9, aspereza=.75, dist=1.6), (.60, 0.), (.66, 1.)), .10 * uso, .0004); return vive(m, 3.2, -.10 * uso, .16 * uso)
def laton(rugoso=.24):
    m = material('laton', (.72, .46, .16), rugoso, 1); relieve(m, ruido(m, 60, 4), .10, .0006); return vive(m, 14, -.08, .18)
def cobre(rugoso=.26): m = material('cobre', (.78, .34, .18), rugoso, 1); relieve(m, ruido(m, 40, 4), .10, .0006); return vive(m, 10, -.08, .20)
def cristal(tinte=(1, 1, 1), rugoso=0., ior=1.46):
    """vidrio que deja pasar la luz sin ensuciar (sombra transparente)"""
    m = bpy.data.materials.new('cristal'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); g = t.nodes.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = rugoso; g.inputs['Color'].default_value = (*tinte, 1)
    tr = t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*(max(0, 1 - (1 - c) * .8) for c in tinte), 1); mx = t.nodes.new('ShaderNodeMixShader'); lp = t.nodes.new('ShaderNodeLightPath'); o = t.nodes.new('ShaderNodeOutputMaterial'); mm = t.nodes.new('ShaderNodeMath'); mm.operation = 'MAXIMUM'
    t.links.new(lp.outputs['Is Shadow Ray'], mm.inputs[0]); t.links.new(lp.outputs['Is Diffuse Ray'], mm.inputs[1]); t.links.new(mm.outputs[0], mx.inputs[0]); t.links.new(g.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0]); return m
def vino(color=(.20, .003, .010)): return material('vino', color, .02, Transmission_Weight=.86, IOR=1.34)
def porcelana(color=(.86, .85, .82)): return vive(material('porcelana', color, .13, Coat_Weight=.6, Coat_Roughness=.03), 5, -.03, .07)
def brillo(color=CALIDO, fuerza=10, camara_fuerza=None):
    """material que da luz. camara_fuerza: lo que ve la cámara (para que una bombilla potente no salga quemada)"""
    m = bpy.data.materials.new('brillo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza; o = t.nodes.new('ShaderNodeOutputMaterial')
    if camara_fuerza is not None:
        e2 = t.nodes.new('ShaderNodeEmission'); e2.inputs[0].default_value = (*color, 1); e2.inputs[1].default_value = camara_fuerza; lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(e.outputs[0], mx.inputs[1]); t.links.new(e2.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    else: t.links.new(e.outputs[0], o.inputs[0])
    return m
def tela_mat(color=(.78, .71, .60), trama=520, sheen=.45, grosor=.0010):
    """lino: trama de verdad (hilos en los dos sentidos), nudos y pelusa. La trama sale en object coords (metros)"""
    m = material('tela', color, .93, Sheen_Weight=sheen, Sheen_Roughness=.45); s = []
    for eje in 'XY':
        tc = nodo(m, 'ShaderNodeTexCoord'); w = nodo(m, 'ShaderNodeTexWave', bands_direction=eje); w.inputs['Scale'].default_value = trama; w.inputs['Distortion'].default_value = 3; w.inputs['Detail'].default_value = 3; w.inputs['Detail Scale'].default_value = .5; une(m, tc.outputs['Object'], w.inputs['Vector']); s.append(w.outputs[1])
    ma = nodo(m, 'ShaderNodeMath', operation='ADD'); une(m, s[0], ma.inputs[0]); une(m, s[1], ma.inputs[1]); relieve(m, ma.outputs[0], .85, grosor); c = _b(m).inputs['Base Color']
    une(m, mezcla_color(m, rampa(m, ruido(m, 260, 3, (1, .12, 1)), (.35, .0), (.75, .55)), color, tuple(x * .74 for x in color)), c); return m
def papel(color=(.83, .76, .64), rugoso=.84): m = material('papel', color, rugoso, Sheen_Weight=.10); relieve(m, ruido(m, 1500, 8), .35, .00025); return m
def _abre(ruta): return bpy.data.images.load(ruta if os.path.isabs(ruta) else os.path.join(REPO, ruta), check_existing=True)
def foto_mat(ruta, brillo_=0., rugoso=.5, barniz=0., gamma=1.):
    """material con una imagen (usa UV). brillo_ > 0 la enciende como una pantalla"""
    m = material('foto', (1, 1, 1), rugoso, Coat_Weight=barniz, Coat_Roughness=.05); t = nodo(m, 'ShaderNodeTexImage', image=_abre(ruta), extension='EXTEND'); c = t.outputs[0]
    if gamma != 1: g = nodo(m, 'ShaderNodeGamma'); g.inputs[1].default_value = gamma; une(m, c, g.inputs[0]); c = g.outputs[0]
    if brillo_: _b(m).inputs['Base Color'].default_value = (.01, .01, .01, 1); une(m, c, _b(m).inputs['Emission Color']); _b(m).inputs['Emission Strength'].default_value = brillo_
    else: une(m, c, _b(m).inputs['Base Color'])
    return m

def nodo_foto(m): return next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE').outputs[0]

# ───────────────────────────── biblioteca escaneada (Poly Haven, CC0) ─────────────────────────────
def _baja(url, ruta):
    if os.path.exists(ruta) and os.path.getsize(ruta): return ruta
    os.makedirs(os.path.dirname(ruta), exist_ok=True); tmp = ruta + '.%d.tmp' % os.getpid()
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=60) as r, open(tmp, 'wb') as f: f.write(r.read())
            os.replace(tmp, ruta); return ruta
        except Exception as e: err = e; time.sleep(1.5 * (i + 1))
    raise RuntimeError('no baja %s: %s' % (url, err))
def _ficha(id, que='files'): return json.load(open(_baja('https://api.polyhaven.com/%s/%s' % (que, id), '%s/ficha/%s_%s.json' % (CACHE, que, id))))
def material_ph(id, escala=None, tinte=None, relieve_=1., giro=0, res=None, mas_rugoso=0., satura=1., claro=1., coord='Object', metal=None, barniz=0.):
    """material escaneado. escala = metros que mide una repetición (None = la real). Se proyecta en caja: no necesita UV"""
    f = _ficha(id); info = _ficha(id, 'info'); res = res or RES; esc = escala or (info.get('dimensions') or [2000])[0] / 1000
    m = material(id, (.5, .5, .5), .6, metal or 0, Coat_Weight=barniz, Coat_Roughness=.08); tc = nodo(m, 'ShaderNodeTexCoord'); mp = nodo(m, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / esc,) * 3; mp.inputs['Rotation'].default_value = (0, 0, math.radians(giro)); une(m, tc.outputs[coord], mp.inputs[0])
    def tex(k, dato):
        if k not in f: return None
        q = f[k].get(res) or f[k]['1k']; e = 'jpg' if 'jpg' in q else list(q)[0]; r = _baja(q[e]['url'], '%s/t/%s' % (CACHE, os.path.basename(q[e]['url']))); im = bpy.data.images.load(r, check_existing=True)
        if dato: im.colorspace_settings.name = 'Non-Color'
        t = nodo(m, 'ShaderNodeTexImage', image=im, projection='BOX', projection_blend=.2); une(m, mp.outputs[0], t.inputs[0]); return t.outputs[0]
    c = tex('Diffuse', 0) or tex('Color', 0) or tex('diff', 0)
    if c is None: k = next(k for k in f if k.lower().startswith(('diff', 'col'))); c = tex(k, 0)
    if satura != 1 or claro != 1: h = nodo(m, 'ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = satura; h.inputs['Value'].default_value = claro; une(m, c, h.inputs['Color']); c = h.outputs[0]
    if tinte: c = mezcla_color(m, 1., c, tinte, 'MULTIPLY')
    une(m, c, _b(m).inputs['Base Color']); r = tex('Rough', 1)
    if r is not None:
        if mas_rugoso: a = nodo(m, 'ShaderNodeMath', operation='ADD', use_clamp=True); a.inputs[1].default_value = mas_rugoso; une(m, r, a.inputs[0]); r = a.outputs[0]
        une(m, r, _b(m).inputs['Roughness'])
    if metal is None and 'Metal' in f: une(m, tex('Metal', 1), _b(m).inputs['Metallic'])
    d = tex('Displacement', 1)
    if d is None: d = c
    if relieve_: relieve(m, d, min(1, .6 * relieve_), .004 * relieve_ * min(1, esc))
    return m
_hechos = {}
def _caja_de(objs):
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    return Vector((min(p.x for p in P), min(p.y for p in P), min(p.z for p in P))), Vector((max(p.x for p in P), max(p.y for p in P), max(p.z for p in P)))
def objeto(id, pos=(0, 0, 0), giro=0, escala=1, alto=None, rot=None, solo=None, res=None, suelo=True, centro=True):
    """objeto escaneado de Poly Haven. pos = centro de su base. alto = altura en metros (si no, tamaño real). solo = trozo del nombre para quedarse con una pieza del juego.
    rot=(x,y,z) en grados si hay que tumbarlo. Devuelve el grupo (vacío) con las piezas dentro. En borrador imprime sus medidas."""
    res = res or RES; k = (id, res, solo)
    if k not in _hechos:
        F = _ficha(id); tipo = 'gltf' if 'gltf' in F else 'blend'; f = F[tipo]; g = (f.get(res) or f['1k'])[tipo]; d = '%s/m/%s_%s/' % (CACHE, id, res); a = set(bpy.data.objects)
        for n, x in g.get('include', {}).items(): _baja(x['url'], d + n)
        r = _baja(g['url'], d + id + '.' + tipo)
        if tipo == 'gltf': bpy.ops.import_scene.gltf(filepath=r)
        else:
            with bpy.data.libraries.load(r) as (de, al): al.objects = list(de.objects)
            for o in al.objects:
                if o and o.type in ('MESH', 'EMPTY'): _pon(o)
        n = [o for o in S.collection.objects if o not in a]
        if solo:
            igual = (lambda o: o.name.split('.')[0].lower() == solo[1:].lower()) if solo[0] == '=' else (lambda o: solo.lower() in o.name.lower())
            for o in [o for o in n if o.type == 'MESH' and not igual(o)]: n.remove(o); bpy.data.objects.remove(o)
        for o in n:
            for c in o.users_collection: c.objects.unlink(o)
        _hechos[k] = n; print('· objeto', id, 'piezas:', [o.name for o in n if o.type == 'MESH'][:12])
    mapa = {o: o.copy() for o in _hechos[k]}
    for o, c in mapa.items():
        _pon(c)
        if o.parent in mapa: c.parent = mapa[o.parent]; c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    e = vacio(id); raiz = [c for o, c in mapa.items() if o.parent not in mapa]
    for c in raiz: c.parent = e
    if rot: e.rotation_euler = tuple(math.radians(a) for a in rot)
    a, b = _caja_de(list(mapa.values())); t = b - a
    if alto: escala = alto / t.z
    m = vacio(id + '·', (0, 0, 0)); e.parent = m; e.location = (-(a.x + b.x) / 2 if centro else 0, -(a.y + b.y) / 2 if centro else 0, -a.z if suelo else 0); m.scale = (escala,) * 3; m.rotation_euler = (0, 0, math.radians(giro)); m.location = pos
    if CALIDAD == 'borrador': print('· %s mide %.3f × %.3f × %.3f m' % (id, *(t * escala)))
    return m
def hdri(id, fuerza=1., giro=0, visible=False, res='1k', fondo=(.004, .004, .006), tinte=None):
    """luz de un sitio real. visible=False: ilumina y se refleja, pero la cámara ve el color de fondo"""
    q = _ficha(id)['hdri']; q = (q.get(res) or q['1k'])['hdr']; im = bpy.data.images.load(_baja(q['url'], '%s/h/%s_%s.hdr' % (CACHE, id, res)), check_existing=True); t = S.world.node_tree; bg = t.nodes['Background']
    tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(giro)); en = t.nodes.new('ShaderNodeTexEnvironment'); en.image = im; t.links.new(tc.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], en.inputs[0]); c = en.outputs[0]
    if tinte: n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = 'MULTIPLY'; n.inputs[0].default_value = 1; n.inputs[7].default_value = (*tinte, 1); t.links.new(c, n.inputs[6]); c = n.outputs[2]
    t.links.new(c, bg.inputs[0]); bg.inputs[1].default_value = fuerza
    if not visible:
        b2 = t.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value = (*fondo, 1); lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(bg.outputs[0], mx.inputs[1]); t.links.new(b2.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_WORLD').inputs[0])

def mundo_reflejado(imagen, fuerza=1.):
    """panorama (2:1) que solo existe en los reflejos: lo que ve un visor, una copa o un metal. La cámara y la luz ni se enteran. El centro del frente (-y) cae en la columna 3/4 de la imagen"""
    t = S.world.node_tree; sal = next(n for n in t.nodes if n.type == 'OUTPUT_WORLD'); an = sal.inputs[0].links[0].from_socket; tc = t.nodes.new('ShaderNodeTexCoord'); en = t.nodes.new('ShaderNodeTexEnvironment'); en.image = _abre(imagen); b = t.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = fuerza; lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader')
    t.links.new(tc.outputs['Generated'], en.inputs[0]); t.links.new(en.outputs[0], b.inputs[0]); t.links.new(lp.outputs['Is Glossy Ray'], mx.inputs[0]); t.links.new(an, mx.inputs[1]); t.links.new(b.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], sal.inputs[0])

def tinta(o, color, modo='MULTIPLY'):
    """cambia el tono de un objeto escaneado (sin perder su textura)"""
    for q in piezas(o):
        for i, sl in enumerate(q.material_slots):
            if sl.material and not sl.material.get('tintado'):
                m = sl.material.copy(); m['tintado'] = 1; sl.link = 'OBJECT'; sl.material = m
                if 'Principled BSDF' in m.node_tree.nodes: c = _b(m).inputs['Base Color']; a = c.links[0].from_socket if c.is_linked else tuple(c.default_value[:3]); une(m, mezcla_color(m, 1., a, color, modo), c)
    return o

# ───────────────────────────── formas ─────────────────────────────
def malla(nombre, V, F, m=None, suave=False, uv=None):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    if uv:
        l = me.uv_layers.new()
        for p in me.polygons:
            for i in p.loop_indices: l.data[i].uv = uv[me.loops[i].vertex_index]
    o = _pon(bpy.data.objects.new(nombre, me))
    if m: me.materials.append(m)
    return liso(o) if suave else o
def caja(nombre, tam, pos=(0, 0, 0), m=None, bisel=.0015, giro=0, rot=None, seg=2):
    """pos = centro de la caja"""
    x, y, z = (t / 2 for t in tam); V = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o = malla(nombre, V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m); o.location = pos; o.rotation_euler = tuple(math.radians(a) for a in rot) if rot else (0, 0, math.radians(giro))
    if bisel: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bisel, min(tam) * .45); b.segments = seg; b.harden_normals = False
    return o
def plano(nombre, ancho, alto, pos=(0, 0, 0), rot=(0, 0, 0), m=None, div=1):
    """rectángulo con UV, tumbado (normal +z) antes de girarlo. rot en grados; de pie mirando a la cámara: rot=(90,0,0)"""
    V = []; U = []; F = []; n = max(1, div)
    for j in range(n + 1):
        for i in range(n + 1): V.append(((i / n - .5) * ancho, (j / n - .5) * alto, 0)); U.append((i / n, j / n))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    o = malla(nombre, V, F, m, div > 1, U); o.location = pos; o.rotation_euler = tuple(math.radians(a) for a in rot); return o
def torno(nombre, perfil, mats, seg=128, pos=(0, 0, 0), irregular=None):
    """revolución. perfil = [(radio, z[, nº de material])…]; mats = uno o lista; irregular(ángulo, r, z) → factor del radio"""
    V = []; F = []; M = []; p = len(perfil); mats = mats if isinstance(mats, (list, tuple)) else [mats]
    for i in range(seg):
        a = i / seg * 2 * math.pi
        for q in perfil: k = irregular(a, q[0], q[1]) if irregular else 1; V.append((math.cos(a) * q[0] * k, math.sin(a) * q[0] * k, q[1]))
    for i in range(seg):
        for j in range(p - 1): a, b = i * p + j, ((i + 1) % seg) * p + j; F.append((a, b, b + 1, a + 1)); M.append(perfil[j + 1][2] if len(perfil[j + 1]) > 2 else 0)
    o = malla(nombre, V, F, None, True)
    for m in mats: o.data.materials.append(m)
    for q, i in zip(o.data.polygons, M): q.material_index = i
    o.location = pos; return o
def tubo(nombre, puntos, radio, m, cierra=False, suave=True, res=6):
    c = bpy.data.curves.new(nombre, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = radio; c.bevel_resolution = res; c.use_fill_caps = True; sp = c.splines.new('BEZIER' if suave else 'POLY'); P = sp.bezier_points if suave else sp.points; P.add(len(puntos) - 1)
    for b, v in zip(P, puntos):
        if suave: b.co = v; b.handle_left_type = b.handle_right_type = 'AUTO'
        else: b.co = (*v, 1)
    sp.use_cyclic_u = bool(cierra); o = _pon(bpy.data.objects.new(nombre, c)); c.materials.append(m); return o
def contorno(nombre, puntos, grosor, m, bisel=0):
    """figura plana recortada (lista de puntos x,y) con grosor, de pie en el plano XZ mirando a -y"""
    c = bpy.data.curves.new(nombre, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = grosor / 2; c.bevel_depth = bisel; sp = c.splines.new('POLY'); sp.points.add(len(puntos) - 1)
    for b, v in zip(sp.points, puntos): b.co = (v[0], v[1], 0, 1)
    sp.use_cyclic_u = True; o = _pon(bpy.data.objects.new(nombre, c)); c.materials.append(m); o.rotation_euler = (math.radians(90), 0, 0); return o
FUENTE = {'fina': 'sg400.ttf', 'media': 'sg500.ttf', 'semi': 'sg600.ttf', 'gorda': 'sg700.ttf', 'mono': 'mono400.ttf', 'monom': 'mono500.ttf', 'pluma': 'pluma.ttf', 'mano': 'mano.ttf', 'maquina': 'courier.ttf'}
def texto(t, fuente='gorda', alto=.1, grosor=.01, m=None, pos=(0, 0, 0), rot=(90, 0, 0), alinea='CENTER', junta=1., bisel=0., linea=1., valign='CENTER', engorda=0.):
    """texto en 3D. alto = cuerpo de letra en metros (la mayúscula mide ~0,72). rot=(90,0,0): de pie mirando a la cámara; (0,0,0): tumbado, leído desde -y"""
    c = bpy.data.curves.new('txt', 'FONT'); c.body = t; c.font = bpy.data.fonts.load(LETRAS + FUENTE[fuente], check_existing=True); c.size = alto; c.extrude = grosor / 2; c.bevel_depth = bisel; c.bevel_resolution = 2; c.offset = engorda; c.align_x = alinea; c.align_y = valign; c.space_character = junta; c.space_line = linea; c.resolution_u = 16
    o = _pon(bpy.data.objects.new('txt·' + t[:12], c)); o.location = pos; o.rotation_euler = tuple(math.radians(a) for a in rot)
    if m: c.materials.append(m)
    return o
def ancho_de(o): bpy.context.view_layer.update(); return o.dimensions.x
def frase(trozos, alto=.1, grosor=.004, m=None, m2=None, pos=(0, 0, 0), rot=(90, 0, 0), alinea='CENTER', junta=.96, punto=None, bisel=0.):
    """la voz de la casa: [('Sé lo que es ', 'fina'), ('levantar una persiana', 'gorda')] en una línea; punto = material del punto final (redondo). Devuelve el grupo"""
    g = vacio('frase'); x = 0; bpy.context.view_layer.update()
    for i, (t, f) in enumerate(trozos):
        o = texto(t, f, alto, grosor, (m2 or m) if f == 'gorda' else m, (0, 0, 0), (0, 0, 0), 'LEFT', junta, bisel, valign='TOP_BASELINE'); bpy.context.view_layer.update(); o.location = (x, 0, 0); o.parent = g
        u = texto(t + '|', f, alto, 0, None, (0, 0, 0), (0, 0, 0), 'LEFT', junta, valign='TOP_BASELINE'); v = texto('|', f, alto, 0, None, (0, 0, 0), (0, 0, 0), 'LEFT', junta, valign='TOP_BASELINE'); bpy.context.view_layer.update(); x += u.dimensions.x - v.dimensions.x
        for q in (u, v): bpy.data.objects.remove(q)
    if punto:
        r = alto * .078; d = torno('punto', [(0, -grosor / 2), (r, -grosor / 2), (r, grosor / 2), (0, grosor / 2)], [punto], 48); d.location = (x + r * 1.25, r, 0); d.parent = g; x += r * 2.4
    for o in g.children: o.location.x -= {'CENTER': x / 2, 'LEFT': 0, 'RIGHT': x}[alinea]
    g.location = pos; g.rotation_euler = tuple(math.radians(a) for a in rot); g['ancho'] = x; return g
def logotipo(alto=.4, grosor=.05, m=None, punto=None, pos=(0, 0, 0), rot=(90, 0, 0), alinea='CENTER'):
    """gastro (fino) + goan (gordo) + punto verde. NO se cambia nada del logotipo"""
    return frase([('gastro', 'fina'), ('goan', 'gorda')], alto, grosor, m, m, pos, rot, alinea, .93, punto or brillo(VERDE_CLARO, 6))
def graba(o, letra, hondo=.0015):
    """hunde un texto (o cualquier objeto) en una pieza: la luz rasante lo hace legible. La letra tiene que atravesar la superficie"""
    bpy.context.view_layer.update(); d = bpy.context.evaluated_depsgraph_get(); objs = [letra] if letra.type != 'EMPTY' else [c for c in letra.children_recursive]; me = []
    for l in objs:
        me_ = bpy.data.meshes.new_from_object(l.evaluated_get(d)); bm = bmesh.new(); bm.from_mesh(me_); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-7); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me_); bm.free(); q = bpy.data.objects.new('corte', me_); q.matrix_world = l.matrix_world.copy(); _pon(q); q.hide_render = True; q.hide_viewport = False; q.display_type = 'WIRE'; l.hide_render = True; me.append(q)
    for q in me: b = o.modifiers.new('graba', 'BOOLEAN'); b.object = q; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    return o

# ───────────────────────────── copiar, texto grabado o pintado, luces que solo tocan lo que tú digas ─────────────────────────────
def piezas(*x):
    """lista plana de todo lo que se ve dentro de uno o varios grupos"""
    r = []
    for o in x:
        for q in (o if isinstance(o, (list, tuple)) else [o]): r += [q] + list(q.children_recursive)
    return [o for o in r if o.type != 'EMPTY']
def copia(g, pos, giro=0, escala=None):
    """otra copia de un grupo entero compartiendo la malla (no gasta memoria)"""
    M = {}
    for o in [g] + list(g.children_recursive): M[o] = _pon(o.copy())
    for o, c in M.items():
        if o.parent in M: c.parent = M[o.parent]; c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    n = M[g]; n.location = pos; n.rotation_euler = (n.rotation_euler.x, n.rotation_euler.y, math.radians(giro))
    if escala: n.scale = (escala,) * 3
    return n
def enlaza(luz, reciben=None, tapan=None, menos=None):
    """la luz solo ilumina a «reciben» y solo le hacen sombra «tapan» (None = todo). menos = a quién NO ilumina"""
    if menos is not None:
        c = bpy.data.collections.new(luz.name + '·menos'); luz.light_linking.receiver_collection = c
        for o in piezas(*menos): c.objects.link(o)
        for q in c.collection_objects: q.light_linking.link_state = 'EXCLUDE'
    for q, a in ((reciben, 'receiver_collection'), (tapan, 'blocker_collection')):
        if q is None: continue
        c = bpy.data.collections.new(luz.name + '·' + a)
        for o in piezas(*q) if isinstance(q, (list, tuple)) else piezas(q): c.objects.link(o)
        setattr(luz.light_linking, a, c)
    return luz
def mascara(lineas, clave, px=3600, inter=1.02, alinea='izq', junta=-.022, margen=.012, suave=.0011):
    """texto blanco sobre negro para grabar, pintar o encender. lineas = [[('Sé lo que es ', 'fina')], [('levantar', 'gorda', 1.3)]]. El tamaño se ajusta solo al ancho. Devuelve (nítida, suave, alto/ancho)"""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    F = lambda n, t: ImageFont.truetype(LETRAS + FUENTE[n], max(4, int(t)))
    def corre(d, x, y, tr, t):
        for r in tr:
            c, n = r[0], r[1]; q = F(n, t * (r[2] if len(r) > 2 else 1)); a, _ = q.getmetrics()
            for i, ch in enumerate(c):
                if d: d.text((x, y), ch, 255, q, anchor='ls')
                x += (q.getlength(c[i:i + 2]) - q.getlength(c[i + 1:i + 2]) if i + 1 < len(c) else q.getlength(ch)) + junta * q.size
        return x
    t = 200.; mx = max(corre(None, 0, 0, l, t) for l in lineas); t *= px * (1 - 2 * margen) / mx; k = lambda l: max(r[2] if len(r) > 2 else 1 for r in l); H = sum(k(l) for l in lineas) * t * inter + t * .22; im = Image.new('L', (px, int(H)), 0); d = ImageDraw.Draw(im); y = 0
    for l in lineas: y += k(l) * t * inter * (.80 if y == 0 else 1); w = corre(None, 0, 0, l, t); corre(d, {'izq': px * margen, 'centro': (px - w) / 2, 'der': px * (1 - margen) - w}[alinea], y, l, t)
    im = im.crop((0, 0, px, int(min(H, y + t * .30)))); p = '%s/mascara/%s' % (CACHE, clave); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p + '.png'); im.filter(ImageFilter.GaussianBlur(px * suave)).save(p + '_s.png'); return p + '.png', p + '_s.png', im.size[1] / px
def _proyecta(m, ruta, centro, ancho, alto):
    tc = nodo(m, 'ShaderNodeTexCoord'); mp = nodo(m, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / ancho, 1 / alto, 1); mp.inputs['Location'].default_value = (.5 - centro[0] / ancho, .5 - centro[1] / alto, 0); une(m, tc.outputs['Object'], mp.inputs[0]); im = bpy.data.images.load(ruta, check_existing=True); im.colorspace_settings.name = 'Non-Color'
    t = nodo(m, 'ShaderNodeTexImage', image=im, extension='CLIP'); une(m, mp.outputs[0], t.inputs[0]); return t.outputs[0]
def graba_texto(m, masc, centro, ancho, estira=1., hondo=.0011, tono=.45):
    """hunde el texto en la cara de arriba de una pieza (coordenadas de la pieza: su centro es 0,0). estira > 1 lo alarga hacia el fondo, como las letras de la carretera. Devuelve el alto"""
    h = ancho * masc[2] * estira; s = _proyecta(m, masc[1], centro, ancho, h); i = nodo(m, 'ShaderNodeMath', operation='SUBTRACT'); i.inputs[0].default_value = 1; une(m, s, i.inputs[1]); relieve(m, i.outputs[0], 1, hondo); pinta_color(m, _proyecta(m, masc[0], centro, ancho, h), (1 - tono,) * 3, 'MULTIPLY'); return h
def pinta_color(m, fac, color, modo='MIX'):
    c = _b(m).inputs['Base Color']; a = c.links[0].from_socket if c.is_linked else tuple(c.default_value[:3]); une(m, mezcla_color(m, fac, a, color, modo), c)
def pinta_texto(m, masc, centro, ancho, color, emite=0, estira=1., gasta=0.):
    """rotula el texto sobre una pieza. gasta 0-1: pintura comida por el uso. emite: lo enciende"""
    h = ancho * masc[2] * estira; f = _proyecta(m, masc[0], centro, ancho, h)
    if gasta: q = nodo(m, 'ShaderNodeMath', operation='MULTIPLY'); une(m, f, q.inputs[0]); une(m, rampa(m, ruido(m, 9, 10, aspereza=.72), (.36, 1 - gasta), (.52, 1.)), q.inputs[1]); f = q.outputs[0]
    pinta_color(m, f, color)
    if emite: une(m, mezcla_color(m, f, (0, 0, 0), color), _b(m).inputs['Emission Color']); _b(m).inputs['Emission Strength'].default_value = emite
    return h
def suciedad(m, dist=.03, color=(.25, .20, .15), fuerza=.8):
    """mugre en los rincones"""
    a = nodo(m, 'ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = dist; a.samples = 6; pinta_color(m, rampa(m, a.outputs['AO'], (.25, fuerza), (.80, 0.)), color, 'MULTIPLY'); return m
def trazos(t, fuente='fina', px=420):
    """el esqueleto de una letra: por donde iría el tubo de neón. Devuelve [(puntos, cerrado)…] con 1 = cuerpo de letra, y el ancho"""
    from PIL import Image, ImageDraw, ImageFont; import numpy as np; from skimage.morphology import skeletonize
    f = ImageFont.truetype(LETRAS + FUENTE[fuente], px); R = []; X = 0.
    for i, ch in enumerate(t):
        av = (f.getlength(t[i:i + 2]) - f.getlength(t[i + 1:i + 2])) if i + 1 < len(t) else f.getlength(ch)
        if ch.strip():
            im = Image.new('L', (int(px * 1.6), int(px * 1.7)), 0); ImageDraw.Draw(im).text((px * .3, px * 1.15), ch, 255, f, anchor='ls'); a = np.asarray(im) > 128; s = skeletonize(a); P = set(zip(*[q.tolist() for q in np.nonzero(s)[::-1]])); V = lambda p: [(p[0] + u, p[1] + v) for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)) if (p[0] + u, p[1] + v) in P]
            G = {p: V(p) for p in P}; N = [p for p in P if len(G[p]) != 2]; visto = set(); C = []
            for n in N:
                for q in G[n]:
                    if (n, q) in visto: continue
                    c = [n, q]; visto.add((n, q))
                    while len(G[c[-1]]) == 2 and c[-1] != n: w = [z for z in G[c[-1]] if z != c[-2]]; c.append(w[0]); 
                    visto.add((c[-1], c[-2])); C.append((c, len(G[n]) == 1 or len(G[c[-1]]) == 1))
            usados = {p for c, _ in C for p in c}; L = [c for c, punta in C if len(c) > (px * .075 if punta else 3)]
            for p in P - usados:
                if p in usados or p in N: continue
                c = [p]; usados.add(p)
                while True:
                    w = [z for z in G[c[-1]] if z not in usados]
                    if not w: break
                    c.append(w[0]); usados.add(w[0])
                if len(c) > px * .12: L.append(c + [c[0]])
            if not L: ys, xs = np.nonzero(a); cx, cy = xs.mean(), ys.mean(); L = [[(cx - 1, cy), (cx + 1, cy)]]
            for c in L:
                q = np.array(c, float); cerr = bool(abs(q[0] - q[-1]).max() < 1.5 and len(q) > 20); k = 9
                if len(q) > 2 * k: w = np.ones(2 * k + 1) / (2 * k + 1); z = np.pad(q[:-1] if cerr else q, ((k, k), (0, 0)), 'wrap' if cerr else 'edge'); z = np.stack([np.convolve(z[:, j], w, 'valid') for j in (0, 1)], 1); 
                else: z = q
                if not cerr and len(q) > 2 * k: z[0], z[-1] = q[0], q[-1]
                paso = max(1, len(z) // 26); z = z[::paso] if cerr else np.vstack([z[:-1:paso], z[-1:]]); R.append(([((u - px * .3) / px + X, (px * 1.15 - v) / px) for u, v in z], cerr))
        X += av / px
    return R, X
def neon(t, alto, pos, m, fuente='fina', radio=None, rot=(90, 0, 0), alinea='CENTER', separa=.02, soporte=None):
    """rótulo de neón de verdad: tubo que sigue el trazo de la letra. alto = cuerpo de letra. m = brillo(...) o cristal() si está apagado"""
    g = vacio('neon'); T, w = trazos(t, fuente); radio = radio or alto * .026; dx = {'CENTER': -w / 2, 'LEFT': 0, 'RIGHT': -w}[alinea]
    for P, cerr in T:
        c = tubo('tubo', [((x + dx) * alto, y * alto, separa) for x, y in (P if len(P) > 1 else P * 2)], radio, m, cierra=cerr, res=4); c.parent = g
        if soporte:
            for x, y in P[2::9]: tubo('pata', [((x + dx) * alto, y * alto, separa), ((x + dx) * alto, y * alto, 0)], radio * .45, soporte, suave=False, res=2).parent = g
    g.location = pos; g.rotation_euler = tuple(math.radians(a) for a in rot); g['ancho'] = w * alto; return g
def silueta(imagen, alto, umbral=.5, suave=1.6, amplia=8):
    """contorno de un recorte (por su transparencia): [[(x, z)…]…] con la base en z=0 y centrado en x"""
    import cv2, numpy as np
    from PIL import Image
    im = Image.open(imagen if os.path.isabs(imagen) else os.path.join(REPO, imagen)); a = np.asarray(im.convert('L') if im.mode in 'L1' else im.convert('RGBA'))[..., None if im.mode in 'L1' else slice(3, 4)][..., 0].astype(np.float32) / 255; amplia = max(1, min(amplia, 2400 // a.shape[0])); a = cv2.resize(a, None, fx=amplia, fy=amplia, interpolation=cv2.INTER_CUBIC); a = cv2.GaussianBlur(a, (0, 0), suave * amplia / 2); C, _ = cv2.findContours((a > umbral).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); H, W = a.shape; k = alto / H
    return [[((x - W / 2) * k, (H - y) * k) for x, y in c[::3, 0]] for c in sorted(C, key=len, reverse=True) if len(c) > 90]
def reflejo(imagen, pos, ancho, rot=(90, 0, 180), fuerza=1.):
    """imagen que SOLO se ve reflejada (en un visor, una copa, un metal). Ni la ve la cámara ni ilumina"""
    im = _abre(imagen); o = plano('reflejo', ancho, ancho * im.size[1] / im.size[0], pos, rot, foto_mat(imagen, fuerza, 1)); o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = o.visible_volume_scatter = False; return o

# ───────────────────────────── película: la cámara recorre el decorado sin parar ─────────────────────────────
FPS = 24; D_ = os.path.dirname(os.path.abspath(__file__))
def suave(x): x = max(0., min(1., x)); return x * x * x * (x * (x * 6 - 15) + 10)
def tramo(t, *paradas):
    """valor que cambia con el tiempo: tramo(t, (0, 1), (2, 5), …) va de un valor al siguiente con suavidad (sirve con números y con colores)"""
    if t <= paradas[0][0]: return paradas[0][1]
    for (a, x), (b, y) in zip(paradas, paradas[1:]):
        if t <= b: k = suave((t - a) / max(1e-6, b - a)); return tuple(i + (j - i) * k for i, j in zip(x, y)) if hasattr(x, '__len__') else x + (y - x) * k
    return paradas[-1][1]
class Recorrido:
    """paradas = [dict(t=(entra, sale), a=pose, b=pose, por=(dx, dy, dz)?)…], pose = (dónde, a dónde mira, lente, qué se ve nítido, diafragma). En cada parada la cámara sigue avanzando despacio de «a» a «b»; entre paradas viaja sin tirones. «por» = cuánto se aparta el viaje que LLEGA a esa parada"""
    def __init__(s, P): s.P = [dict(p, a=s._v(p['a']), b=s._v(p.get('b') or p['a'])) for p in P]
    @staticmethod
    def _v(p): return [Vector(p[0]), Vector(p[1]), Vector((p[2], 0, 0)), Vector(p[3]), Vector((math.log(p[4]), 0, 0))]
    def en(s, t):
        P = s.P; i = next((k for k, p in enumerate(P) if t <= p['t'][1]), len(P) - 1); p = P[i]; t0, t1 = p['t']; v = lambda q: [(y - x) / max(.01, q['t'][1] - q['t'][0]) for x, y in zip(q['a'], q['b'])]
        if t >= t0 or i == 0: u = max(0., min(1., (t - t0) / max(.01, t1 - t0))); r = [x.lerp(y, u) for x, y in zip(p['a'], p['b'])]
        else:
            q = P[i - 1]; T = t0 - q['t'][1]; u = (t - q['t'][1]) / T; r = []
            for x, y, v0, v1 in zip(q['b'], p['a'], v(q), v(p)): d = y - x; a, b = v0 * T, v1 * T; r.append(x + a * u + (d * 10 - a * 6 - b * 4) * u ** 3 + (d * -15 + a * 8 + b * 7) * u ** 4 + (d * 6 - a * 3 - b * 3) * u ** 5)
            if p.get('por'): r[0] = r[0] + Vector(p['por']) * (64 * u ** 3 * (1 - u) ** 3)
        return dict(pos=r[0], mira=r[1], lente=r[2].x, foco=r[3], f=math.exp(r[4].x))
def pon_camara(c, k, gira=0., tiembla=(0, 0)):
    """coloca una cámara ya creada en una pose del recorrido"""
    q = (k['mira'] - k['pos']).to_track_quat('-Z', 'Y'); q = q @ Euler((tiembla[0], tiembla[1], math.radians(gira))).to_quaternion(); c.rotation_mode = 'QUATERNION'
    if c.rotation_quaternion.dot(q) < 0: q = -q
    c.location = k['pos']; c.rotation_quaternion = q; c.data.lens = k['lente']; c.data.dof.focus_distance = max(.05, (k['foco'] - k['pos']).dot(q @ Vector((0, 0, -1)))); c.data.dof.aperture_fstop = k['f']
def en_pantalla(c, p):
    """dónde cae un punto del decorado en la imagen: (x, y) de 0 a 1 desde arriba a la izquierda, y si está delante"""
    r = S.render; w, h = r.resolution_x, r.resolution_y; q = c.rotation_quaternion.inverted() @ (Vector(p) - c.location) if c.rotation_mode == 'QUATERNION' else c.rotation_euler.to_matrix().inverted() @ (Vector(p) - c.location); m = max(w, h); k = c.data.lens / 36 * m
    if q.z >= -1e-4: return None
    return (.5 + q.x / -q.z * k / w, .5 - q.y / -q.z * k / h)
def _lista():
    """qué cuadros tocan: GG_CUADROS=primero,último,paso · o GG_CUADROS=fichero.json:desde:hasta (trozo de la lista de cuadros clave)"""
    q = os.environ['GG_CUADROS']
    if '.json' in q: import json; f, i, j = q.rsplit(':', 2); return json.load(open(f if os.path.isabs(f) else os.path.join(D_, f)))[int(i):int(j)]
    a, b, p = (int(x) for x in q.split(',')); return list(range(a, b + 1, p))
def claves(c, en, fin, puntos, salta=(), aparte=None, tope=15, pasos=(8, 6, 4, 3, 2)):
    """cuadros que hay que calcular de verdad; los de en medio los saca la granja siguiendo el movimiento. Deja huecos solo donde nada se mueve más de «tope» píxeles (en 1600) entre dos cuadros. salta = segundos en que algo aparece o desaparece. aparte(t0, t1) = True si ahí hay que ir cuadro a cuadro"""
    k = 1600 / max(S.render.resolution_x, S.render.resolution_y); W, H = S.render.resolution_x * k, S.render.resolution_y * k; P = []; n = round(fin * FPS); C = {f for s in salta for f in (math.floor(s * FPS), math.floor(s * FPS) + 1)}; L = [0]
    for f in range(n + 1): pon_camara(c, en(f / FPS)); P.append([en_pantalla(c, p) for p in puntos])
    def mueve(a, b): return max([math.hypot((x[0] - y[0]) * W, (x[1] - y[1]) * H) for x, y in zip(P[a], P[b]) if x and y and (-.03 < x[0] < 1.03 and -.03 < x[1] < 1.03 or -.03 < y[0] < 1.03 and -.03 < y[1] < 1.03)] or [0])
    while L[-1] < n:
        a = L[-1]; L.append(next((a + p for p in pasos if a + p <= n and not any(a < q < a + p for q in C) and not (aparte and aparte(a / FPS, (a + p) / FPS)) and mueve(a, a + p) <= tope), a + 1))
    return L
def rueda_video(mueve, color='neutro', haces=None, velo=None, borroso=None, **aj):
    """mueve(t) coloca cámara, luces y objetos en el segundo t y devuelve [(cosa, 'propiedad')…] con lo que se mueve (para el desenfoque de movimiento). GG_CUADROS=primero,último,paso. haces(t) → (x, y, fuerza) del sol en la imagen. velo(t) = cuánto se funde a crema. borroso(t) = si ese cuadro lleva desenfoque de movimiento"""
    import revela, cv2, numpy as np
    from concurrent.futures import ThreadPoolExecutor
    lista = _lista(); a, b = lista[0], lista[-1]; base = SALIDA[:-4]; os.makedirs(os.path.dirname(SALIDA), exist_ok=True); S.render.fps = FPS; S.render.use_motion_blur = CALIDAD != 'guion'; S.render.motion_blur_shutter = .5; S.render.use_persistent_data = True; S.render.threads_mode = 'FIXED'; S.render.threads = os.cpu_count() or 4; H = {}
    for f in range(a - 1, b + 2):
        for o, q in mueve(f / FPS): o.keyframe_insert(q, frame=f)
        H[f] = haces(f / FPS) if haces else None
    ex = ThreadPoolExecutor(2); L = []
    def revelar(f, crudo):
        im = cv2.imread(crudo, cv2.IMREAD_UNCHANGED); x = revela.revela(im[..., :3][..., ::-1].astype(np.float32) / 65535, color, dict(aj, grano=0, haces=H[f])); q = velo(f / FPS) if velo else 0; x = x * (1 - q) + np.array([.980, .965, .933], np.float32) * q if q else x; cv2.imwrite('%s_%05d.jpg' % (base, f), (x[..., ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 97, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); os.remove(crudo)
    t0 = time.time(); n = 0
    for f in lista:
        if borroso and CALIDAD != 'guion': S.render.use_motion_blur = bool(borroso(f / FPS))
        S.frame_set(f); mueve(f / FPS); crudo = '%s_%05d_crudo.png' % (base, f); S.render.filepath = crudo; bpy.ops.render.render(write_still=True); L.append(ex.submit(revelar, f, crudo)); n += 1; print('· cuadro %d · %.1f s de media' % (f, (time.time() - t0) / n), flush=True)
    [x.result() for x in L]; print('LISTO', n, 'cuadros')

# ───────────────────────────── tela que cae de verdad ─────────────────────────────
def tela_cae(nombre, ancho, largo, pos, choca, m, div=110, cuadros=60, rigidez=8., grosor=.0012, clave=None, sujeta=None, arruga=.004):
    """simula un paño soltado sobre los objetos «choca» y se queda con el resultado. clave = nombre para guardar y no repetir el cálculo (cámbiala si cambias algo)"""
    import numpy as np
    r = '%s/tela/%s_%d.npy' % (CACHE, clave, div) if clave else None; nx = div; ny = max(4, int(div * largo / ancho)); V = []; F = []; U = []
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = (i / nx - .5) * ancho, (j / ny - .5) * largo; V.append((x, y, noise.noise(Vector((x * 3, y * 3, 1))) * arruga)); U.append((i / nx, j / ny))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    if r and os.path.exists(r): V = np.load(r); o = malla(nombre, V, F, m, True, U)
    else:
        o = malla(nombre, V, F, m, True, U); o.location = pos
        for c in choca:
            if not any(x.type == 'COLLISION' for x in c.modifiers): c.modifiers.new('choca', 'COLLISION'); c.collision.thickness_outer = .002; c.collision.cloth_friction = 12
        k = o.modifiers.new('tela', 'CLOTH'); q = k.settings; q.quality = 7; q.mass = .25; q.tension_stiffness = q.compression_stiffness = 18; q.bending_stiffness = rigidez * .06; q.air_damping = 1.2; k.collision_settings.collision_quality = 3; k.collision_settings.distance_min = .002; k.collision_settings.use_self_collision = True; k.collision_settings.self_distance_min = .002
        k.point_cache.frame_end = cuadros
        for f in range(1, cuadros + 1): S.frame_set(f)
        d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); W = o.matrix_world; V = np.array([tuple(W @ v.co) for v in me.vertices]); e.to_mesh_clear(); bpy.data.objects.remove(o); S.frame_set(1)
        if r: os.makedirs(os.path.dirname(r), exist_ok=True); np.save(r, V)
        o = malla(nombre, V, F, m, True, U)
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = 0; s.render_levels = 1; g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = grosor; return o

# ───────────────────────────── luz y aire ─────────────────────────────
def _apunta(o, a, b): o.location = a; o.rotation_euler = (Vector(b) - Vector(a)).to_track_quat('-Z', 'Y').to_euler(); return o
def _luz(tipo, vatios, color, **k):
    d = bpy.data.lights.new(tipo, tipo); d.energy = vatios; d.color = color
    for a, v in k.items(): setattr(d, a, v)
    return _pon(bpy.data.objects.new(tipo, d))
def punto_luz(pos, vatios=10, color=CALIDO, radio=.02, brilla=True): o = _luz('POINT', vatios, color, shadow_soft_size=radio); o.location = pos; o.visible_glossy = brilla; return o
def area(pos, hacia, vatios=50, color=BLANCA, tam=.5, alto=None, ve_camara=False, brilla=True):
    o = _luz('AREA', vatios, color, size=tam)
    if alto: o.data.shape = 'RECTANGLE'; o.data.size_y = alto
    o.visible_camera = ve_camara; o.visible_glossy = brilla; return _apunta(o, pos, hacia)
def foco(pos, hacia, vatios=200, color=BLANCA, angulo=45, borde=.6, radio=.03): return _apunta(_luz('SPOT', vatios, color, shadow_soft_size=radio, spot_size=math.radians(angulo), spot_blend=borde), pos, hacia)
def sol(altura, rumbo, fuerza=3, color=SOL, blando=.6):
    """altura y rumbo en grados. rumbo 0 = viene de detrás de la cámara (-y); 90 = desde la derecha (+x); 180 = contraluz (+y)"""
    o = _luz('SUN', fuerza, color, angle=math.radians(blando)); a, r = math.radians(altura), math.radians(rumbo); v = Vector((math.sin(r) * math.cos(a), -math.cos(r) * math.cos(a), math.sin(a))); return _apunta(o, v * 10, (0, 0, 0))
def niebla(tam, pos, densidad=.04, hacia_luz=.45, color=(1, 1, 1)):
    """aire con polvo: hace visibles los rayos de luz. densidad .01 (apenas) … .15 (humo)"""
    m = bpy.data.materials.new('aire'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); v = t.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value = (*color, 1); v.inputs['Density'].default_value = densidad; v.inputs['Anisotropy'].default_value = hacia_luz; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(v.outputs[0], o.inputs['Volume']); return caja('aire', tam, pos, m, 0)
def vapor(pos, alto=.35, ancho=.10, densidad=26., semilla=0., color=(1, 1, 1)):
    """columna de vapor que sube y se deshace (pos = base)"""
    m = bpy.data.materials.new('vapor'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; tc = N('ShaderNodeTexCoord'); sx = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sx.inputs[0]); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / ancho * .62, 1 / ancho * .62, 1 / ancho * .27); mp.inputs['Location'].default_value = (semilla * 3.1, semilla * 1.7, semilla); L(tc.outputs['Object'], mp.inputs[0])
    no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.35; no.inputs['Detail'].default_value = 3.2; no.inputs['Roughness'].default_value = .42; no.inputs['Distortion'].default_value = 2.6; L(mp.outputs[0], no.inputs['Vector']); r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .46; r.color_ramp.elements[1].position = .80; L(no.outputs[0], r.inputs[0])
    vm = N('ShaderNodeVectorMath'); vm.operation = 'SUBTRACT'; vm.inputs[1].default_value = (.5, .5, 0); L(tc.outputs['Generated'], vm.inputs[0]); s2 = N('ShaderNodeSeparateXYZ'); L(vm.outputs[0], s2.inputs[0]); cx = N('ShaderNodeCombineXYZ'); L(s2.outputs[0], cx.inputs[0]); L(s2.outputs[1], cx.inputs[1]); ln = N('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L(cx.outputs[0], ln.inputs[0]); r2 = N('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .12; r2.color_ramp.elements[0].color = (1, 1, 1, 1); r2.color_ramp.elements[1].position = .47; r2.color_ramp.elements[1].color = (0, 0, 0, 1); L(ln.outputs['Value'], r2.inputs[0]); r3 = N('ShaderNodeValToRGB'); r3.color_ramp.elements[0].position = 0; r3.color_ramp.elements[0].color = (0, 0, 0, 1); r3.color_ramp.elements[1].position = 1; r3.color_ramp.elements[1].color = (0, 0, 0, 1); e = r3.color_ramp.elements.new(.12); e.color = (1, 1, 1, 1); e = r3.color_ramp.elements.new(.55); e.color = (.4, .4, .4, 1); L(sx.outputs[2], r3.inputs[0])
    a = N('ShaderNodeMath'); a.operation = 'MULTIPLY'; L(r.outputs[0], a.inputs[0]); L(r2.outputs[0], a.inputs[1]); b = N('ShaderNodeMath'); b.operation = 'MULTIPLY'; L(a.outputs[0], b.inputs[0]); L(r3.outputs[0], b.inputs[1]); c = N('ShaderNodeMath'); c.operation = 'MULTIPLY'; c.inputs[1].default_value = densidad; L(b.outputs[0], c.inputs[0]); v = N('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value = (*color, 1); v.inputs['Anisotropy'].default_value = .5; L(c.outputs[0], v.inputs['Density']); o = N('ShaderNodeOutputMaterial'); L(v.outputs[0], o.inputs['Volume']); return caja('vapor', (ancho * 2.4, ancho * 2.4, alto), (pos[0], pos[1], pos[2] + alto / 2), m, 0)
def polvo(centro, tam, n=120, radio=.0007, m=None):
    """motas flotando en la luz (cerca de la cámara y desenfocadas dan mucha vida)"""
    m = m or material('mota', (.9, .85, .75), .9); r = random.Random(3); V = []; F = []
    for _ in range(n):
        p = Vector(centro) + Vector([(r.random() - .5) * t for t in tam]); k = radio * r.uniform(.5, 1.8); b = len(V); V += [p + Vector(d) * k for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; F += [tuple(b + i for i in f) for f in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
    return malla('polvo', V, F, m)

# ───────────────────────────── cámara y disparo ─────────────────────────────
def camara(pos, mira, lente=50, foco_en=None, f=2.8, recta=False, gira=0):
    """lente en mm (sensor 36). foco_en = punto nítido; f pequeño = fondo más desenfocado (en macro, f 4-8). recta=True: no inclina la cámara, desplaza el encuadre (verticales rectas, arquitectura)"""
    c = bpy.data.cameras.new('cam'); o = _pon(bpy.data.objects.new('cam', c)); S.camera = o; c.lens = lente; c.clip_start = .004; c.clip_end = 400; p, q = Vector(pos), Vector(mira)
    if recta: d = q - p; l = math.hypot(d.x, d.y); o.location = p; o.rotation_euler = (math.radians(90), 0, math.atan2(-d.x, d.y)); c.shift_y = d.z / l * lente / 36
    else: _apunta(o, p, q); o.rotation_euler.rotate_axis('Z', math.radians(gira))
    if foco_en is not None: c.dof.use_dof = True; c.dof.focus_distance = abs((Vector(foco_en) - p).dot((o.rotation_euler.to_matrix() @ Vector((0, 0, -1))))); c.dof.aperture_fstop = f; c.dof.aperture_blades = 9
    return o
def rueda(color='neutro', franja=None, **ajustes):
    """dispara y revela. color = nombre de revelado (ver revela.py); ajustes: exposicion, contraste, halo, saturacion, vineta, grano, calor"""
    if os.environ.get('GG_PIX'):   # qué hay en esos puntos de la foto: GG_PIX='.57,.97;.2,.4' (desde arriba a la izquierda, 0-1)
        bpy.context.view_layer.update(); c = S.camera; F = [c.matrix_world @ p for p in c.data.view_frame(scene=S)]; o = c.matrix_world.translation; tr, br, bl, tl = F; D = bpy.context.evaluated_depsgraph_get()
        for uv in os.environ['GG_PIX'].split(';'):
            u, v = (float(q) for q in uv.split(',')); p = tl.lerp(tr, u).lerp(bl.lerp(br, u), v); d = (p - o).normalized(); q = o.copy()
            for _ in range(2):
                ok, h, n, i, ob, mw = S.ray_cast(D, q, d)
                if not ok: break
                print('PIX', uv, ob.name, tuple(round(x, 3) for x in h)); q = h + d * .0005
        return
    if franja: S.render.use_border = True; S.render.border_min_x, S.render.border_max_x = franja; S.render.border_min_y, S.render.border_max_y = 0, 1; S.render.use_crop_to_border = False
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True); crudo = SALIDA[:-4] + '_crudo.png'; S.render.filepath = crudo; S.render.threads_mode = 'FIXED'; S.render.threads = os.cpu_count() or 4; t = time.time()
    bpy.ops.render.render(write_still=True)
    print('· calculó %.0f s' % (time.time() - t)); subprocess.run([sys.executable, RODAJE + '/revela.py', crudo, SALIDA, color, json.dumps(ajustes)], check=True); print('LISTO', SALIDA)
def calle_foto(id, giro=0, campo=70, sube=0, tam=(2048, 1152), res='4k', luz=.55):
    """trozo de un sitio real (HDRI) visto recto, como si se mirara por una puerta: devuelve la ruta de una imagen lineal .hdr. giro y campo en grados"""
    import cv2, numpy as np
    r = '%s/calle_%s_%d_%d.hdr' % (CACHE, id, giro, campo)
    if os.path.exists(r): return r
    q = _ficha(id)['hdri']; q = (q.get(res) or q['1k'])['hdr']; im = cv2.imread(_baja(q['url'], '%s/h/%s_%s.hdr' % (CACHE, id, res)), cv2.IMREAD_UNCHANGED).astype(np.float32); H, W = im.shape[:2]; w, h = tam; f = w / 2 / math.tan(math.radians(campo / 2)); x, y = np.meshgrid((np.arange(w) - w / 2) / f, (np.arange(h) - h / 2) / f - math.tan(math.radians(sube))); lon = np.arctan2(x, 1) + math.radians(giro); lat = np.arctan2(-y, np.hypot(x, 1)); u = ((lon / (2 * math.pi) + .5) % 1) * W; v = (.5 - lat / math.pi) * H
    o = cv2.remap(im, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); o = np.minimum(o, np.percentile(o, 99.3) * 1.5); o *= luz / max(1e-4, float(np.median(o))); cv2.imwrite(r, o); return r
