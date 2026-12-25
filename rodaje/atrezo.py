"""ATREZO de la casa: lo que no está en la biblioteca escaneada porque es NUESTRO (plato con filo verde y oro, invitación, tiques, tablet con la app, libro…).
    from atrezo import *      (ya trae todo lo de plato.py)"""
from plato import *
from plato import _pon, _b, _abre, _apunta, _luz, _caja_de

def plato_lpc(pos=(0, 0, 0), radio=.135, filo=True):
    """el plato de Le Petit Comité, con su filo verde y oro (filo=False: blanco liso). pos = centro, apoyado"""
    k = radio / .135; f = [(0, .004, 0), (.070, .004, 0), (.082, .0052, 0), (.090, .0105, 0), (.096, .0140, 0), (.104, .0158, 0), (.1215, .0188, 0), (.1218, .0190, 2), (.1226, .0191, 2), (.1229, .0191, 0), (.1240, .0193, 0), (.1242, .0194, 1), (.1318, .0206, 1), (.1320, .0206, 2), (.1346, .0208, 2), (.1352, .0200, 0), (.1335, .0182, 0), (.108, .0132, 0), (.098, .0095, 0), (.090, .0030, 0), (.075, .0010, 0), (.070, 0, 0)]
    p = porcelana(); return torno('plato', [(a * k, b * k, c) for a, b, c in f], [p, material('filo verde', (.018, .062, .040), .14, Coat_Weight=.8) if filo else p, material('oro', (.86, .58, .22), .20, 1) if filo else p], 192, pos)
def comida(foto, pos, radio=.135, giro=0):
    """plato con comida de verdad, de las fotos cenitales del dueño (web-cero/img/lpc/m-*.webp, img/pase/plato*.webp). SOLO sirve visto desde arriba (cámara a más de 60°)"""
    m = foto_mat(foto, 0, .35); t = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'); une(m, t.outputs[1], _b(m).inputs['Alpha']); o = plano('comida', radio * 2 * 1.02, radio * 2 * 1.02, (pos[0], pos[1], pos[2] + .012), (0, 0, giro), m); return o
def copa(pos=(0, 0, 0), escala=1, lleno=True, color=(.20, .003, .010)):
    e = escala; ex = [(0, .0), (.034, .0006), (.035, .0016), (.030, .0028), (.012, .0060), (.0048, .012), (.0040, .030), (.0040, .075), (.0052, .086), (.016, .096), (.031, .110), (.0395, .128), (.0405, .146), (.0375, .172), (.0330, .197), (.0319, .2025), (.0317, .2036), (.0313, .2040)]; ins = [(.0308, .2036), (.0310, .2025), (.0321, .197), (.0367, .172), (.0397, .146), (.0387, .128), (.0302, .1112), (.0152, .0978), (.002, .0920), (0, .0918)]
    g = vacio('copa', pos); torno('copa', [(r * e, z * e) for r, z in ex + ins], cristal(), 96).parent = g
    if lleno: torno('vino', [(r * e, z * e) for r, z in [(0, .0922), (.002, .0923), (.0150, .0981), (.0300, .1115), (.0384, .1282), (.0393, .1405), (.0380, .1408), (0, .1406)]], vino(color), 96).parent = g
    return g
def llama_mat():
    m = bpy.data.materials.new('llama'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); r = t.nodes.new('ShaderNodeValToRGB'); tc = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); q = r.color_ramp.elements
    q[0].position = .02; q[0].color = (.10, .16, .55, 1); q[1].position = 1; q[1].color = (1, .22, .03, 1); x = q.new(.22); x.color = (1, .50, .12, 1); x = q.new(.55); x.color = (1, .80, .40, 1); t.links.new(tc.outputs['Generated'], sx.inputs[0]); t.links.new(sx.outputs['Z'], r.inputs[0]); t.links.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = 22; t.links.new(e.outputs[0], o.inputs[0]); return m
def vela(pos=(0, 0, 0), largo=.145, candelero=True, vatios=1.9, encendida=True):
    """vela de mesa con su candelero de latón. Da luz de verdad (vatios). Devuelve el grupo; g['llama'] = altura de la llama"""
    g = vacio('vela', pos); z = 0
    if candelero: torno('candelero', [(0, .0), (.043, .0), (.0445, .002), (.043, .005), (.036, .0075), (.022, .012), (.011, .021), (.0085, .028), (.0125, .032), (.0125, .035), (.0080, .039), (.0075, .046), (.0110, .051), (.0175, .054), (.0185, .056), (.0150, .058), (.0150, .078), (.0195, .081), (.0195, .083), (.0118, .083), (.0118, .07), (0, .07)], laton(), 96).parent = g; z = .07
    c = material('cera de vela', (.93, .86, .72), .38, Subsurface_Weight=1); _b(c).inputs['Subsurface Radius'].default_value = (.022, .012, .006); L_ = largo; s = random.uniform(0, 9)
    torno('cera', [(0, z), (.0110, z), (.0108, z + L_ * .35), (.0105, z + L_ * .7), (.0103, z + L_ * .93), (.0104, z + L_), (.0096, z + L_ + .002), (.0075, z + L_ - .002), (0, z + L_ - .0035)], c, 72, irregular=lambda a, r, h: 1 + (.05 * math.sin(3 * a + h * 40 + s) + .035 * math.sin(7 * a + 1 - h * 90)) * min(1, max(0, (h - z + .01) / .1))).parent = g; z += L_; torno('mecha', [(.0006, z - .003), (.0006, z + .0075), (0, z + .008)], material('mecha', (.01, .008, .006), .9), 10).parent = g
    if encendida:
        l = torno('llama', [(0, 0), (.0024, .0018), (.0043, .0060), (.0046, .0100), (.0038, .0165), (.0022, .0245), (.0008, .0315), (0, .0345)], llama_mat(), 40); l.location = (0, 0, z + .0035); l.visible_shadow = False; l.parent = g; q = punto_luz((0, 0, z + .018), vatios, VELA, .011); q.parent = g
    g['llama'] = z + .018; return g
def cubierto(pos, giro=0, tipo='tenedor', m=None):
    m = m or acero(.18, (.76, .74, .70), 'Y', .5); bm = bmesh.new()
    def tira(P, gr):
        ant = None
        for y, w, z in P:
            f = [bm.verts.new((-w, y, z)), bm.verts.new((w, y, z)), bm.verts.new((w, y, z - gr)), bm.verts.new((-w, y, z - gr))]
            if ant:
                for i in range(4): bm.faces.new((ant[i], ant[(i + 1) % 4], f[(i + 1) % 4], f[i]))
            else: bm.faces.new(f)
            ant = f
        bm.faces.new(ant[::-1])
    if tipo == 'tenedor':
        tira([(-.100, .0085, .0035), (-.092, .0100, .0036), (-.06, .0072, .0045), (-.02, .0036, .0075), (.03, .0032, .0095), (.052, .0058, .0080), (.060, .0112, .0060), (.070, .0122, .0052)], .0020)
        for i in range(4):
            cx = -.0092 + i * .00613
            for v0, v1 in (((.068, .0051), (.100, .0068)), ((.100, .0068), (.112, .0096))):
                q = [bm.verts.new((cx + s * (.0019 if v0[0] < .09 else .0016), p[0], p[1] - d)) for p in (v0, v1) for s, d in ((-1, 0), (1, 0), (1, .0017), (-1, .0017))]
                for j in range(4): bm.faces.new((q[j], q[(j + 1) % 4], q[4 + (j + 1) % 4], q[4 + j]))
                bm.faces.new(q[4:]); bm.faces.new(q[3::-1])
    else: tira([(-.100, .0082, .0035), (-.06, .0080, .0040), (-.02, .0068, .0045), (.005, .0072, .0045), (.02, .0092, .0040), (.08, .0088, .0035), (.108, .0048, .0032), (.113, .0010, .0030)], .0020)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(tipo); bm.to_mesh(me); bm.free(); o = _pon(bpy.data.objects.new(tipo, me)); me.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = .0006; b.segments = 3; s = o.modifiers.new('s', 'SUBSURF'); s.levels = 0; s.render_levels = 2; o.location = pos; o.rotation_euler = (0, 0, math.radians(giro)); return liso(o)
def _lamina(nombre, pts, z, gr, m, curva=None, sub=16):
    me = bpy.data.meshes.new(nombre); bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    for v in bm.verts: v.co.z = z + (curva(v.co.x, v.co.y) if curva else 0)
    bm.to_mesh(me); bm.free(); o = _pon(bpy.data.objects.new(nombre, me)); me.materials.append(m); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = gr; s.offset = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = gr * .35; b.segments = 2; b.limit_method = 'ANGLE'; return liso(o)
def cera_mat(): m = material('lacre', (.016, .075, .038), .36, Subsurface_Weight=.25, Coat_Weight=.35, Coat_Roughness=.22); _b(m).inputs['Subsurface Radius'].default_value = (.002, .006, .003); return relieve(m, ruido(m, 90, 3), .25, .0012)
def lacre(letras='LPC', radio=.0165):
    R = radio; g = vacio('lacre'); c = cera_mat(); o = torno('cera', [(0, .0026), (R * .62, .0026), (R * .67, .0027), (R * .70, .0036), (R * .76, .0047), (R * .86, .0049), (R * .95, .0040), (R * 1.0, .0021), (R * 1.005, .0006), (R * .99, 0)], c, 200, irregular=lambda t, r, z: 1 + (r / R) ** 3 * (.085 * math.sin(3 * t + .6) + .055 * math.sin(5 * t + 2.1) + .035 * math.sin(8 * t))); s = o.modifiers.new('s', 'SUBSURF'); s.levels = 0; s.render_levels = 2; o.parent = g
    t = texto(letras, 'gorda', R * .60, .0008, c, (0, 0, .0028), (0, 0, 0), bisel=.00022); t.parent = g; return g
def sobre(pos=(0, 0, 0), giro=0, escrito='Para ti', sello='LPC'):
    """la invitación: sobre crema de 22 × 12 cm con su lacre verde y escrito a pluma"""
    g = vacio('sobre', pos, giro); a, h = .110, .061; p = papel(); p2 = papel((.85, .775, .65)); P = [_lamina('cuerpo', [(-a, -h), (a, -h), (a, h), (-a, h)], .0010, .0009, p), _lamina('izq', [(-a, -h), (-.004, -.002), (-.004, .004), (-a, h)], .0021, .00035, p, lambda x, y: .0004 * max(0, (x + a) / a)), _lamina('der', [(a, h), (.004, .004), (.004, -.002), (a, -h)], .0021, .00035, p, lambda x, y: .0004 * max(0, (a - x) / a)), _lamina('abajo', [(-a, -h), (a, -h), (.010, .004), (0, .0075), (-.010, .004)], .0027, .00035, p, lambda x, y: .0007 * max(0, (y + h) / h)), _lamina('solapa', [(a, h), (-a, h), (-a * .955, h * .74), (-.012, -.0185), (0, -.023), (.012, -.0185), (a * .955, h * .74)], .0036, .0004, p2, lambda x, y: .0024 * math.sin(max(0, min(1, (h - y) / .084)) * math.pi) + .0004)]
    if sello: l = lacre(sello); l.location = (0, -.0165, .0062); l.rotation_euler = (-.12, .04, .35); P.append(l)
    if escrito: P.append(texto(escrito, 'pluma', .030, .00004, material('tinta', (.020, .060, .040), .45), (.048, -.040, .0040), (0, 0, 1)))
    for q in P: q.parent = g
    return g
def olivo(pos, giro=0, largo=.19, n=11, semilla=2, aceitunas=(3, 6, 7)):
    """rama de olivo tumbada, con aceitunas"""
    r = random.Random(semilla); h = material('hoja', (.05, .10, .034), .42, Sheen_Weight=.15); gi = nodo(h, 'ShaderNodeNewGeometry'); une(h, mezcla_color(h, gi.outputs['Backfacing'], (.055, .105, .038), (.30, .36, .27)), _b(h).inputs['Base Color']); ac = material('aceituna', (.085, .115, .030), .22, Coat_Weight=.5); g = vacio('olivo', pos, giro); P = [Vector((math.cos(.35 * t) * largo * t, math.sin(.35 * t) * largo * t, .004 + .012 * math.sin(t * 2.6))) for t in (0, 1 / 3, 2 / 3, 1)]; tubo('rama', P, .00115, material('rama', (.16, .11, .065), .8)).parent = g
    for i in range(n):
        t = .08 + .92 * i / (n - 1); k = t * 3; a0 = min(2, int(k)); q = P[a0].lerp(P[a0 + 1], k - a0); d = (P[a0 + 1] - P[a0]).normalized()
        for lado in (-1, 1):
            w = r.uniform(.55, .95) * lado * (1 - .55 * t); v = Vector((d.x * math.cos(w) - d.y * math.sin(w), d.x * math.sin(w) + d.y * math.cos(w), r.uniform(.02, .42))); L_ = r.uniform(.034, .050) * (1 - .25 * t); cu = r.uniform(-.010, .012); F = []; V = []
            for j in range(13): s = j / 12; an = .0062 * math.sin(math.pi * min(1, s ** .78)) ** .9 * (1 - .15 * s) if 0 < s < 1 else 0; z = cu * math.sin(s * math.pi * .9); V += [(L_ * s, -an, z + an * .42), (L_ * s, 0, z), (L_ * s, an, z + an * .42)]
            for j in range(12):
                for c in (0, 1): F.append((j * 3 + c, j * 3 + 3 + c, j * 3 + 4 + c, j * 3 + 1 + c))
            o = malla('hoja', V, F, h, True); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.normalized().to_track_quat('X', 'Z') @ Quaternion((1, 0, 0), r.uniform(-.9, .9)); o.location = q; o.parent = g
        if i in aceitunas: o = torno('aceituna', [(0, -.0078), (.0035, -.0070), (.0058, -.0035), (.0062, .0005), (.0052, .0045), (.0028, .0074), (0, .0082)], ac, 28); o.location = q + Vector((r.uniform(-.008, .008), r.uniform(-.008, .008), .003)); o.rotation_euler = (r.uniform(.9, 1.6), r.uniform(-.6, .6), r.uniform(0, 3)); o.parent = g
    return g
def imagen_tique(lineas, clave, ancho_px=760, papel_=(250, 247, 238), tinta=(28, 26, 24), arruga=True):
    """dibuja un tique de cocina y devuelve (ruta, alto/ancho). línea = 'texto' · ('texto', tamaño) · ('izq', 'der', tamaño) · '-' raya · número = hueco. tamaño 1 = normal, 2 = titular; añade 'b' para negrita: ('CLIENTE', 1.6, 'b')"""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    import numpy as np
    B = ancho_px / 24; f = lambda s, b: ImageFont.truetype(LETRAS + ('mono500.ttf' if b else 'mono400.ttf'), int(B * 1.62 * s)); y = B * 1.6; op = []; mg = B * 1.5
    for l in lineas:
        if l == '-': op.append(('-', y + B * .6)); y += B * 1.25; continue
        if isinstance(l, (int, float)): y += B * l; continue
        l = (l,) if isinstance(l, str) else tuple(l); b = 'b' in l[1:]; l = tuple(x for i, x in enumerate(l) if i == 0 or x != 'b'); s = next((x for x in l[1:] if isinstance(x, (int, float))), 1); T = [x for x in l if isinstance(x, str)]; op.append((T, y, s, b)); y += B * 2.05 * s
    h = int(y + B * 1.6); im = Image.new('RGB', (ancho_px, h), papel_); d = ImageDraw.Draw(im)
    for o in op:
        if o[0] == '-':
            x = mg
            while x < ancho_px - mg: d.line([(x, o[1]), (x + B * .5, o[1])], tinta, max(2, int(B * .09))); x += B * .85
        else:
            T, y0, s, b = o; q = f(s, b); st = int(B * s * .055) if b and s > 1.8 else 0; d.text((mg, y0), T[0], tinta, q, stroke_width=st)
            if len(T) > 1: d.text((ancho_px - mg - d.textlength(T[1], q), y0), T[1], tinta, q, stroke_width=st)
    a = np.asarray(im).astype(np.float32); r = np.random.default_rng(len(clave) + h); a = a * (1 - .10 * (r.random((h, ancho_px, 1)) > .93) * (a < 120)); im = Image.fromarray(a.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)); p = CACHE + '/tiques/%s.png' % clave; os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p); return p, h / ancho_px
def tique(lineas, clave, pos=(0, 0, 0), ancho=.080, giro=0, curva=.012, inclina=0, alabeo=0., arrugado=0.):
    """tique colgado: pos = centro de su borde de ARRIBA, mirando a -y. curva = cuánto se abomba; inclina = grados que se ladea; arrugado 0-1"""
    p, k = imagen_tique(lineas, clave); m = foto_mat(p, 0, .72); h = ancho * k; o = plano('tique ' + clave, ancho, h, (0, 0, 0), (0, 0, 0), m, 36)
    for v in o.data.vertices:
        x, y = v.co.x / ancho, .5 - v.co.y / h; z = -curva * math.sin(y * math.pi * .9) - curva * .5 * y ** 3 + alabeo * x * y * ancho + noise.noise(Vector((x * 5, y * 5 * k, len(clave)))) * .012 * arrugado + abs(noise.noise(Vector((x * 9 + y * 6, y * 7 * k, 3)))) * .010 * arrugado; v.co = (v.co.x, 0, 0); v.co.z = -y * h; v.co.y = z
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .00012; o.location = pos; o.rotation_euler = (0, math.radians(inclina), math.radians(giro)); return o
def foto_papel(imagen, ancho=.10, pos=(0, 0, 0), giro=0, borde=.006, curva=.004, alto=None, brillo_=.35):
    """copia en papel fotográfico con marco blanco, tumbada (un pelín abarquillada)"""
    im = _abre(imagen); k = im.size[1] / im.size[0]; h = alto or ancho * k; g = vacio('foto', pos, giro)
    for n, w, l, z, m in (('papel', ancho + borde * 2, h + borde * 2, .0004, material('papel foto', (.86, .85, .82), .35)), ('imagen', ancho, h, .0007, foto_mat(imagen, 0, .30, brillo_))):
        o = plano(n, w, l, (0, 0, 0), (0, 0, 0), m, 20)
        for v in o.data.vertices: v.co.z = z + curva * ((v.co.x / (ancho / 2)) ** 2 * .8 + (v.co.y / (h / 2)) ** 2 * .3) * (1 if v.co.x * v.co.y > 0 else .45)
        o.parent = g
    return g
def tablet(imagen, pos=(0, 0, 0), rot=(90, 0, 0), ancho=.265, luz=1.5, marco=.0085, reflejo=.25):
    """tablet con la app de verdad en pantalla. imagen = captura; pos = centro; rot=(90,0,0) de pie; (68,0,0) apoyada hacia atrás; (0,0,0) tumbada"""
    im = _abre(imagen); k = im.size[1] / im.size[0]; h = ancho * k; g = vacio('tablet', pos); g.rotation_euler = tuple(math.radians(a) for a in rot); W, H_ = ancho + marco * 2, h + marco * 2; V = []; r = .012; n = 10
    for cx, cy, a0 in ((W / 2 - r, H_ / 2 - r, 0), (-W / 2 + r, H_ / 2 - r, 90), (-W / 2 + r, -H_ / 2 + r, 180), (W / 2 - r, -H_ / 2 + r, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); V.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    for nom, z, gr, m in (('cuerpo', -.0035, .0066, material('aluminio', (.045, .045, .048), .34, 1)), ('frente', .0004, .0010, material('cristal negro', (.004, .004, .004), .08, Coat_Weight=1, Coat_Roughness=.02))): o = contorno(nom, V, gr, m, .0006); o.rotation_euler = (0, 0, 0); o.location = (0, 0, z); o.parent = g
    m = foto_mat(imagen, luz, .12, reflejo); o = plano('pantalla', ancho, h, (0, 0, .0017), (0, 0, 0), m); o.parent = g; return g
def lampara_calor(pos, vatios=26, diametro=.19, cable=1.2, m=None):
    """lámpara de calor del pase: campana de cobre con la bombilla al rojo. pos = centro de la boca"""
    r = diametro / 2; g = vacio('calor', pos); torno('campana', [(r, 0), (r * 1.01, .004), (r * .97, .02), (r * .80, .075), (r * .52, .125), (r * .30, .150), (r * .27, .175), (.012, .182), (0, .182)], m or cobre(), 96).parent = g; torno('dentro', [(r * .985, .001), (r * .94, .02), (r * .77, .073), (r * .49, .121), (0, .142)], material('dentro', (.80, .74, .66), .35), 96).parent = g
    torno('bombilla', [(0, .018), (.020, .020), (.036, .034), (.041, .055), (.034, .078), (.018, .098), (.013, .125), (0, .125)], brillo((1, .24, .05), 70, 9), 48).parent = g; tubo('cable', [(0, 0, .18), (0, 0, .18 + cable)], .0035, material('cable', (.01, .01, .01), .6), suave=False).parent = g; f = foco((0, 0, .030), (0, 0, -1), vatios, (1, .40, .13), 118, .55, .03); f.parent = g; return g
def guirnalda(a, b, n=12, caida=.5, vatios=0, color=(1, .60, .28), radio=.022, fuerza=26, ve=7):
    """cable de bombillas entre dos puntos, con su caída. vatios > 0 pone además una luz por bombilla (caro: úsalo en pocas)"""
    a, b = Vector(a), Vector(b); g = vacio('guirnalda'); q = lambda t: a.lerp(b, t) + Vector((0, 0, -4 * caida * t * (1 - t))); tubo('cable', [q(i / 24) for i in range(25)], .0032, material('cable', (.012, .012, .012), .6)).parent = g; m = brillo(color, fuerza, ve); c = material('casquillo', (.015, .013, .012), .5); v = cristal((1, .93, .82))
    for i in range(n):
        p = q((i + .5) / n); torno('casquillo', [(0, 0), (.011, 0), (.012, -.012), (.013, -.034), (0, -.034)], c, 20, p).parent = g; o = torno('bombilla', [(0, -.034 - radio * 2.5), (radio * .55, -.034 - radio * 2.4), (radio * .95, -.034 - radio * 1.75), (radio, -.034 - radio * 1.25), (radio * .72, -.034 - radio * .5), (.010, -.034)], v, 28, p); o.visible_shadow = False; o.parent = g; torno('filamento', [(0, -.034 - radio * 1.9), (radio * .34, -.034 - radio * 1.7), (radio * .36, -.034 - radio * .9), (0, -.034 - radio * .7)], m, 14, p).parent = g
        if vatios: punto_luz(p + Vector((0, 0, -.034 - radio * 1.3)), vatios, color, radio).parent = g
    return g
def libro(pos=(0, 0, 0), rot=(0, 0, 0), tam=(.155, .220, .030), portada='web-cero/img/libro/tapa.webp', tela=(.115, .118, .122), faja=None, faja_color=(.030, .060, .040)):
    """«Las crónicas de un chef marciano», con su tapa de verdad. Tumbado, tapa hacia arriba, lomo a la izquierda (-x); de pie mirando a la cámara: rot=(82,0,-20) y pos z = mesa + .109. faja = [líneas] la banda de papel que llevan los libros en la librería"""
    w, h, g_ = tam; g = vacio('libro', pos); g.rotation_euler = tuple(math.radians(a) for a in rot); t = tela_mat(tela, 900, .35, .0004); q = .0026
    for n, s, p, m, b in (('tapa', (w, h, q), (0, 0, g_ - q / 2), t, .0007), ('contra', (w, h, q), (0, 0, q / 2), t, .0007), ('hojas', (w - .007, h - .008, g_ - q * 2), (.0005, 0, g_ / 2), None, .0002)):
        if m is None: m = material('hojas', (.80, .74, .62), .9); relieve(m, ruido(m, 1, 1, (2, 2, 2600)), .8, .0006)
        caja(n, s, p, m, b).parent = g
    L_ = 14; V = []; F = []
    for j in (-1, 1):
        for i in range(L_ + 1): a = math.pi / 2 + math.pi * i / L_; V.append((-w / 2 + .001 + math.cos(a) * .0065, j * h / 2, g_ / 2 + math.sin(a) * g_ / 2))
    for i in range(L_): F.append((i, i + 1, L_ + 2 + i, L_ + 1 + i))
    o = malla('lomo', V, F, t, True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = q; o.parent = g
    if portada: m = foto_mat(portada, 0, .86); relieve(m, nodo_foto(m), .5, .0004); o = plano('portada', w - .0012, h - .0012, (0, 0, g_ + .00012), (0, 0, 0), m); o.parent = g
    if faja:
        fm = papel(faja_color, .62); hf = .058; yf = -h * .165; caja('faja', (w + .0009, hf, g_ + .0010), (0, yf, g_ / 2), fm, .0006).parent = g; k = material('tinta clara', (.84, .82, .74), .6); n = len(faja); al = hf * .60 / n
        for i, l in enumerate(faja): c = frase(l, al, .00006, k, k, (-w * .385, yf + (.5 * (n - 1) - i) * al * 1.12 - al * .34, g_ + .00062), (0, 0, 0), 'LEFT', .97, brillo(VERDE_CLARO, 1.2) if i == n - 1 else None); c.parent = g
    return g
def punto_verde(pos, radio=.012, fuerza=14, vatios=0):
    """el punto del logotipo: la única luz verde de cada escena"""
    o = torno('punto', [(radio * math.sin(math.pi * i / 16), -radio * math.cos(math.pi * i / 16)) for i in range(17)], brillo(VERDE_LUZ, fuerza, min(fuerza, 1.5)), 40, pos)
    if vatios: punto_luz(pos, vatios, VERDE_LUZ, radio)
    return o

def persiana(ancho, alto, abierta, pos=(0, 0, 0), m=None, paso=.078, cajon=.34):
    """persiana de local, de lamas. pos = centro del hueco a ras de suelo; abierta = metros que deja libres"""
    g = vacio('persiana', pos); m = m or vive(suciedad(acero(.38, (.46, .46, .45), 'X', 1.3), .03), 2.2, -.05, .2); n = 12; P = [(-.0135 * math.sin(math.pi * min(1, i / (n - 2))) ** .75, i / n * paso) for i in range(n + 1)]; V = [(x * ancho / 2, y, z) for x in (-1, 1) for y, z in P]; F = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]
    o = malla('lamas', V, F, m, False); o.location = (0, 0, abierta + .06); a = o.modifiers.new('a', 'ARRAY'); a.count = max(1, int((alto - abierta - .06) / paso) + 1); a.use_relative_offset = False; a.use_constant_offset = True; a.constant_offset_displace = (0, 0, paso); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .0014; o.parent = g; liso(o, 35)
    k = acero(.34, (.40, .40, .39), 'X', 1.2); caja('zocalo', (ancho, .032, .07), (0, -.004, abierta + .03), k, .004).parent = g; caja('tirador', (.16, .02, .024), (0, -.026, abierta + .034), k, .003).parent = g
    for s in (-1, 1): caja('guia', (.075, .075, alto), (s * (ancho / 2 + .02), 0, alto / 2), k, .004).parent = g
    caja('cajon', (ancho + .16, .36, cajon), (0, .10, alto + cajon / 2 - .02), k, .006).parent = g; return g
def casco(pos=(0, 0, 0), giro=0, escala=1, visor=None):
    """el casco de astronauta de «Las crónicas de un chef marciano»: viejo, crema y desconchado, con visor dorado que refleja lo que tiene delante. pos = centro de su base; mira a -y"""
    R = .150; zc = .205; g = vacio('casco', pos, giro, escala); a, b, n = .1185, .0905, 2.7; sg = lambda v, e: math.copysign(abs(v) ** e, v); dz = .010
    p = material('pintura', (.70, .64, .53), .42, Coat_Weight=.12, Coat_Roughness=.25); d = ruido(p, 26, 12, aspereza=.70, dist=.4); des = rampa(p, d, (.640, 0.), (.652, 1.)); pinta_color(p, rampa(p, ruido(p, 7, 9, aspereza=.6), (.40, 0.), (.75, .55)), (.52, .45, .34)); pinta_color(p, des, (.085, .070, .055)); relieve(p, ruido(p, 26, 12, aspereza=.70, dist=.4), .35, .0012); suciedad(p, .022, (.20, .15, .10), .92); vive(p, 12, -.10, .22)
    me = suciedad(vive(material('metal viejo', (.42, .38, .32), .34, 1), 18, -.1, .25), .012, (.18, .13, .08), .9); go = material('goma', (.012, .011, .010), .55); dentro = lambda x, z, k=1.: (abs(x / (a * k)) ** n + abs((z - dz) / (b * k)) ** n) < 1
    def cas(r, na, nb, vale, m, nom):
        V = []; F = []
        for j in range(nb + 1):
            t = math.pi * j / nb
            for i in range(na): f = 2 * math.pi * i / na; V.append((r * math.sin(t) * math.sin(f), -r * math.sin(t) * math.cos(f), r * 1.035 * math.cos(t)))
        for j in range(nb):
            for i in range(na):
                q = (j * na + i, (j + 1) * na + i, (j + 1) * na + (i + 1) % na, j * na + (i + 1) % na); c = [sum(V[k][e] for k in q) / 4 for e in (0, 1, 2)]
                if vale(*c): F.append(q)
        o = malla(nom, V, F, m, True); o.location = (0, 0, zc); o.parent = g; return o
    cas(R, 420, 260, lambda x, y, z: z > -.124 and not (y < 0 and dentro(x, z)), p, 'calota'); cas(R * .987, 260, 180, lambda x, y, z: y < 0 and dentro(x, z, 1.05), visor or vive(material('visor', (.60, .47, .30), .028, 1, Coat_Weight=.5, Coat_Roughness=.01), 9, -.015, .05), 'visor')
    def aro(k, r, m, f=1.): 
        P = []
        for i in range(72): t = 2 * math.pi * i / 72; x = a * k * sg(math.cos(t), 2 / n); z = dz + b * k * sg(math.sin(t), 2 / n); P.append((x, -math.sqrt(max(1e-6, 1 - (x / R) ** 2 - (z / (R * 1.035)) ** 2)) * R * f, z + zc))
        tubo('aro', P, r, m, True, res=8).parent = g
    aro(.985, .0042, go, 1.004); aro(1.055, .0078, p, 1.010); aro(1.145, .0036, me, 1.006)
    for s in (-1, 1):
        o = torno('oreja', [(0, .030), (.012, .030), (.013, .026), (.022, .025), (.024, .019), (.034, .018), (.037, .013), (.0385, 0), (.0385, -.02)], [p], 72); o.rotation_euler = (0, s * math.pi / 2, 0); o.location = (s * (R - .008), .012, zc - .004); o.parent = g
        for i in range(6): t = i * math.pi / 3; q = torno('tornillo', [(0, .004), (.0026, .0034), (.0034, .001), (.0034, 0)], me, 14); q.rotation_euler = (0, s * math.pi / 2, 0); q.location = (s * (R + .0115), .012 + math.cos(t) * .029, zc - .004 + math.sin(t) * .029); q.parent = g
    torno('cuello', [(.100, .092, 0), (.112, .084, 0), (.126, .078, 0), (.131, .072, 0), (.131, .066, 1), (.139, .064, 1), (.141, .058, 1), (.139, .050, 1), (.133, .048, 1), (.133, .044, 0), (.147, .042, 0), (.150, .034, 0), (.150, .020, 0), (.146, .014, 0), (.139, .013, 1), (.143, .010, 1), (.143, .002, 1), (.139, 0, 1), (.12, 0, 1)], [p, me], 160).parent = g
    for i in range(10): t = math.pi * 2 * i / 10 + .16; o = caja('grapa', (.020, .010, .017), (math.sin(t) * .1455, -math.cos(t) * .1455, .055), me, .002); o.rotation_euler = (0, 0, t); o.parent = g; q = torno('perno', [(0, .0052), (.003, .0045), (.0042, .001), (.0042, 0)], me, 14); q.rotation_euler = (math.pi / 2, 0, t); q.location = (math.sin(t + .31) * .1505, -math.cos(t + .31) * .1505, .027); q.parent = g
    for s in (-1, 1): tubo('tubo', [(s * .150, .03, zc - .02), (s * .172, .035, zc - .075), (s * .160, .02, .060), (s * .146, .0, .045)], .0055, go).parent = g
    return g
def batidor(pos=(0, 0, 0), rot=(0, 0, 0), largo=.30, m=None):
    """varillas. pos = extremo del mango; crece hacia +z antes de girarlo"""
    m = m or acero(.22, (.70, .69, .66), 'Z', .4); g = vacio('batidor', pos); g.rotation_euler = tuple(math.radians(a) for a in rot); L = largo; torno('mango', [(0, 0), (.008, .001), (.0095, .010), (.0085, L * .22), (.0095, L * .38), (.0075, L * .44), (0, L * .445)], m, 32).parent = g
    for i in range(6): a = math.pi * i / 6; f = lambda r, z: (math.cos(a) * r, math.sin(a) * r, z); tubo('varilla', [f(.004, L * .42), f(.020, L * .60), f(.036, L * .80), f(.026, L * .955), f(0, L), f(-.026, L * .955), f(-.036, L * .80), f(-.020, L * .60), f(-.004, L * .42)], .00095, m, res=3).parent = g
    return g
def cazo(pos=(0, 0, 0), rot=(0, 0, 0), largo=.32, r=.044, m=None):
    """cucharón: mango hacia +z, taza abajo mirando a -y"""
    m = m or acero(.20, (.70, .69, .66), 'Z', .4); g = vacio('cazo', pos); g.rotation_euler = tuple(math.radians(a) for a in rot); o = torno('taza', [(r, 0), (r * .985, -r * .25), (r * .82, -r * .62), (r * .45, -r * .90), (0, -r), (0, -r * .97), (r * .43, -r * .87), (r * .79, -r * .60), (r * .955, -r * .25), (r * .97, 0)], m, 64); o.location = (0, -r, 0); o.parent = g; tubo('mango', [(0, 0, -.004), (0, .006, .05), (0, .004, largo * .6), (0, 0, largo * .94), (0, -.012, largo), (0, -.022, largo * .97)], .0036, m).parent = g; return g
def coctelera(pos=(0, 0, 0), alto=.23, m=None): k = alto / .23; return torno('coctelera', [(a * k, b * k) for a, b in [(0, 0), (.034, 0), (.037, .003), (.044, .135), (.0445, .140), (.0425, .143), (.040, .165), (.028, .183), (.0195, .189), (.0195, .194), (.0205, .196), (.0200, .222), (.016, .229), (0, .230)]], m or acero(.14, (.74, .73, .70), 'Z', .5), 96, pos)
def pila_platos(n=8, pos=(0, 0, 0), radio=.125, filo=False):
    g = vacio('pila', pos); b = plato_lpc((0, 0, 0), radio, filo); b.parent = g; r = random.Random(n)
    for i in range(1, n): c = _pon(b.copy()); c.parent = g; c.location = (r.uniform(-.0015, .0015), r.uniform(-.0015, .0015), i * .0068); c.rotation_euler = (0, 0, r.uniform(0, 6))
    return g
def mantel(ancho, largo, z, caida=.42, m=None, pos=(0, 0), semilla=3, onda=.030):
    """mantel largo sobre una mesa: cae a los lados con sus pliegues. pos = centro (x, y)"""
    r = random.Random(semilla); fa = [r.uniform(0, 6.3) for _ in range(6)]; ny = int(largo / .028); lado = [(i / 14) for i in range(15)]; S_ = [-(ancho / 2) - .004 - 1e-3 for _ in ()]; U = []
    sec = [('l', t) for t in lado[::-1]] + [('c', -1 + 2 * i / 26) for i in range(1, 26)] + [('r', t) for t in lado]; V = []; F = []
    for j in range(ny + 1):
        y = (j / ny - .5) * largo; pl = .55 * math.sin(y * 13 + fa[0]) + .35 * math.sin(y * 21.7 + fa[1]) + .25 * math.sin(y * 7.1 + fa[2]); pr = .55 * math.sin(y * 12.3 + fa[3]) + .35 * math.sin(y * 23.1 + fa[4]) + .25 * math.sin(y * 6.4 + fa[5])
        for q, t in sec:
            if q == 'c': V.append((t * (ancho / 2 - .006), y, noise.noise(Vector((t * 2.2, y * 2.2, 4))) * .0022))
            else: s = -1 if q == 'l' else 1; e = min(1, t * 1.25) ** 1.3; o = pl if q == 'l' else pr; V.append((s * (ancho / 2 + .008 * min(1, t * 9) + (o * onda + onda * .9) * e), y + .012 * o * e, -t * caida - (.004 if t else 0)))
    k = len(sec)
    for j in range(ny):
        for i in range(k - 1): F.append((j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i))
    o = malla('mantel', V, F, m or tela_mat(), True); o.location = (pos[0], pos[1], z); q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = .0012; q.offset = 1; return o
def servilleta(pos=(0, 0, 0), giro=0, tam=(.105, .215), m=None, lazo=True):
    """servilleta doblada, atada con una ramita"""
    g = vacio('servilleta', pos, giro); w, h = tam; m = m or tela_mat((.80, .75, .66), 900, .5, .0006)
    for i, (dw, dh) in enumerate(((0, 0), (-.004, -.003), (-.002, -.006))):
        V = []; F = []; a, b = 14, 26
        for j in range(b + 1):
            for k in range(a + 1): x, y = (k / a - .5) * (w + dw), (j / b - .5) * (h + dh); q = abs(k / a - .5) * 2; V.append((x, y, .0024 + i * .0034 + noise.noise(Vector((x * 22, y * 16, i * 3))) * .0022 - .0020 * q ** 6 - (.0032 * math.exp(-(y / .012) ** 2) if lazo else 0)))
        for j in range(b):
            for k in range(a): t = j * (a + 1) + k; F.append((t, t + 1, t + a + 2, t + a + 1))
        o = malla('pliegue', V, F, m, True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0028; s.offset = -1; o.parent = g
    if lazo: tubo('cordel', [(-w / 2 - .001, 0, .004), (-w * .25, 0, .0112), (0, .001, .0118), (w * .25, 0, .0112), (w / 2 + .001, 0, .004)], .0011, material('cordel', (.32, .24, .14), .9)).parent = g
    return g

def arena(pos, ancho, fondo, alto=.018, semilla=2, granos=500, m=None):
    """montón de arena que se deshace en granos por los bordes"""
    m = m or material_ph('sand_01', escala=.35, tinte=(1, .90, .74), relieve_=1.6); u = nodo(m, 'ShaderNodeUVMap'); g = vacio('arena', pos); n = 130; V = []; F = []; U = []; f = lambda x, y: math.hypot(x / (ancho * .42), y / (fondo * .42)) + noise.noise(Vector((x * 7 / ancho, y * 7 / fondo, semilla))) * .30 + noise.noise(Vector((x * 22 / ancho, y * 22 / fondo, semilla + 9))) * .10
    for j in range(n + 1):
        for i in range(n + 1): x, y = (i / n - .5) * ancho, (j / n - .5) * fondo; d = f(x, y); V.append((x, y, max(0, 1 - d) ** .8 * alto + noise.noise(Vector((x * 45, y * 45, 5))) * .0022 * max(0, 1.1 - d) + .0004)); U.append((min(1, max(0, d)), 0))
    for j in range(n):
        for i in range(n): t = j * (n + 1) + i; F.append((t, t + 1, t + n + 2, t + n + 1))
    o = malla('arena', V, F, m, True, U); o.parent = g; sx = nodo(m, 'ShaderNodeSeparateXYZ'); une(m, u.outputs[0], sx.inputs[0]); q = nodo(m, 'ShaderNodeMath', operation='SUBTRACT'); une(m, rampa(m, sx.outputs[0], (.50, 0.), (1., 1.)), q.inputs[1]); une(m, rampa(m, ruido(m, 1150, 2, aspereza=.8), (.32, 0.), (.68, 1.)), q.inputs[0]); k = nodo(m, 'ShaderNodeMath', operation='GREATER_THAN'); k.inputs[1].default_value = -.001; une(m, q.outputs[0], k.inputs[0]); une(m, k.outputs[0], _b(m).inputs['Alpha'])
    r = random.Random(semilla); gm = [material('grano', c, .75) for c in ((.55, .42, .27), (.40, .30, .19), (.70, .60, .44))]; b = [caja('grano', (.0011, .0009, .0008), (0, 0, -9), x, 0) for x in gm]
    for i in range(granos): a = r.uniform(0, 6.283); d = 1 + abs(r.gauss(0, .30)); c = _pon(b[i % 3].copy()); e = r.uniform(.5, 1.5); c.scale = (e,) * 3; c.location = (math.cos(a) * ancho * .42 * d, math.sin(a) * fondo * .42 * d, .0005 * e); c.rotation_euler = (0, 0, r.uniform(0, 3)); c.parent = g
    return g

def radio_de(o, x, y, z):
    """a qué distancia del centro (x, y) está la pared de un cazo, por delante, a la altura z"""
    bpy.context.view_layer.update(); D = bpy.context.evaluated_depsgraph_get(); ok, h, *_ = bpy.context.scene.ray_cast(D, Vector((x, y - .6, z)), Vector((0, 1, 0)), distance=.6); return y - h.y if ok else .14
def texto_curvo(t, radio, alto, z, m, fuente='gorda', centro=0., grosor=.0008, junta=1.02):
    """letras que abrazan un cazo o una botella, mirando a -y. radio en metros, z = altura de la línea"""
    o = texto(t, fuente, alto, grosor, m, (0, 0, 0), (0, 0, 0), junta=junta); d = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me)
    for _ in range(2): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .004], cuts=1)
    r0, r1 = radio if hasattr(radio, '__len__') else (radio, radio)
    for v in bm.verts: rr = r0 + (r1 - r0) * v.co.y / (alto * .72); a = v.co.x / r0 + math.radians(centro); q = rr + v.co.z; v.co = (math.sin(a) * q, -math.cos(a) * q, z + v.co.y)
    bm.to_mesh(me); bm.free(); n = _pon(bpy.data.objects.new('curvo·' + t[:10], me))
    if not me.materials: me.materials.append(m)
    return n
def persiana_movil(ancho, alto, pos=(0, 0, 0), paso=.078, cajon=.34):
    """como persiana(), pero sube y baja: g['hoja'].location.z = metros abiertos. Una pared por encima esconde lo recogido"""
    g = persiana(ancho, alto, -.06, pos, None, paso, cajon); h = vacio('hoja', (0, 0, 0)); h.parent = g
    for o in list(g.children):
        if o.name.startswith(('lamas', 'zocalo', 'tirador')): o.parent = h
    next(o for o in h.children if o.name.startswith('lamas')).location.z = .0; return g, h
def tomo(lomo, pos, giro=0, tam=(.24, .17, .045), color=(.05, .075, .06), tinta_=(.62, .47, .20), alto=.020, fuente='semi'):
    """libro gordo tumbado, con el lomo hacia la cámara y su rótulo dorado"""
    w, d, h = tam; g = vacio('tomo', pos, giro); t = tela_mat(color, 900, .3, .0004); hj = material('hojas', (.78, .72, .60), .9); relieve(hj, ruido(hj, 1, 1, (2, 2, 2600)), .8, .0006)
    for n, s, p, m, b in (('tapa', (w, d, .003), (0, 0, h - .0015), t, .0008), ('contra', (w, d, .003), (0, 0, .0015), t, .0008), ('hojas', (w - .010, d - .008, h - .006), (0, .003, h / 2), hj, .0003)): caja(n, s, p, m, b).parent = g
    V = []; F = []; n = 14
    for x in (-w / 2, w / 2):
        for i in range(n + 1): a = math.pi * i / n; V.append((x, -d / 2 + .001 - math.sin(a) * .007, h / 2 - math.cos(a) * h / 2))
    for i in range(n): F.append((i, n + 1 + i, n + 2 + i, i + 1))
    o = malla('lomo', V, F, t, True); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .003; o.parent = g
    if lomo: o = texto(lomo, fuente, alto, .0004, material('pan de oro', tinta_, .42), (0, -d / 2 - .0066, h / 2), (90, 0, 0), junta=1.04); o.parent = g
    return g
def pegatina(texto_, bandera, clave, forma='rect'):
    """etiqueta de viaje antigua, con su bandera. Devuelve (ruta, alto/ancho). bandera: se no dk (cruz nórdica) · nl (franjas) · ch (cruz)"""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    import numpy as np
    W, H = (900, 560) if forma == 'rect' else (760, 760); im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); pp = (238, 228, 206, 255); ti = (34, 32, 28, 255); C = {'se': ((0, 82, 147), (254, 203, 0), None), 'no': ((186, 12, 47), (255, 255, 255), (0, 32, 91)), 'dk': ((198, 12, 48), (255, 255, 255), None)}
    d.rounded_rectangle((6, 6, W - 6, H - 6), 60 if forma == 'rect' else W // 2, pp); d.rounded_rectangle((30, 30, W - 30, H - 30), 44 if forma == 'rect' else W // 2, None, ti, 7); f = ImageFont.truetype(LETRAS + 'sg700.ttf', 118 if forma == 'rect' else 92)
    while f.getlength(texto_) > W - (150 if forma == 'rect' else 190): f = f.font_variant(size=f.size - 4)
    fw, fh = (360, 230) if forma == 'rect' else (300, 192); x, y = (W - fw) // 2, 92 if forma == 'rect' else 170
    if bandera in C:
        a, b, c = C[bandera]; d.rectangle((x, y, x + fw, y + fh), a); vx = x + int(fw * .36)
        for col, g in ((b, .22), (c, .11)):
            if col: g = int(fh * g); d.rectangle((vx - g // 2, y, vx + g // 2, y + fh), col); d.rectangle((x, y + fh // 2 - g // 2, x + fw, y + fh // 2 + g // 2), col)
    elif bandera == 'nl':
        for i, c in enumerate(((174, 28, 40), (255, 255, 255), (33, 70, 139))): d.rectangle((x, y + fh * i // 3, x + fw, y + fh * (i + 1) // 3), c)
    else: x += (fw - fh) // 2; d.rectangle((x, y, x + fh, y + fh), (218, 41, 28)); g = fh // 5; d.rectangle((x + fh // 2 - g // 2, y + g, x + fh // 2 + g // 2, y + fh - g), (255, 255, 255)); d.rectangle((x + g, y + fh // 2 - g // 2, x + fh - g, y + fh // 2 + g // 2), (255, 255, 255))
    d.text((W / 2, y + fh + (H - 60 - y - fh) * .56), texto_, ti, f, anchor='mm'); a = np.asarray(im).astype(np.float32); r = np.random.default_rng(len(clave) * 7); n = np.asarray(Image.fromarray((r.random((H // 6, W // 6)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255; a[..., :3] *= (.80 + .24 * n)[..., None]; a[..., :3] = a[..., :3] * np.array([1, .965, .88]); a[..., 3] *= (n > .06)
    im = Image.fromarray(a.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)); p = '%s/tiques/peg_%s.png' % (CACHE, clave); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p); return p, H / W
def pega(texto_, bandera, clave, ancho, pos, rot, forma='rect'):
    p, k = pegatina(texto_, bandera, clave, forma); m = foto_mat(p, 0, .5); une(m, next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE').outputs[1], _b(m).inputs['Alpha']); o = plano('pegatina ' + clave, ancho, ancho * k, pos, rot, m); return o
def pega_en(x, z, y0, texto_, bandera, clave, ancho, gira=0, forma='rect', hacia=(0, 1, 0)):
    """pega una etiqueta en lo primero que encuentre yendo recto desde (x, y0, z): se adapta a la cara del objeto"""
    bpy.context.view_layer.update(); D = bpy.context.evaluated_depsgraph_get(); ok, h, n, _, ob, _ = bpy.context.scene.ray_cast(D, Vector((x, y0, z)), Vector(hacia).normalized(), distance=3)
    if not ok: print('pegatina al aire', clave); return None
    p, k = pegatina(texto_, bandera, clave, forma); m = foto_mat(p, 0, .5); une(m, next(q for q in m.node_tree.nodes if q.type == 'TEX_IMAGE').outputs[1], _b(m).inputs['Alpha']); o = plano('pegatina ' + clave, ancho, ancho * k, (0, 0, 0), (0, 0, 0), m); q = n.normalized().to_track_quat('Z', 'Y'); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Quaternion((0, 0, 1), math.radians(gira)); o.location = h + n.normalized() * .0025; return o
def marco(imagen, alto=.30, pos=(0, 0, 0), giro=0, inclina=80):
    """foto enmarcada en latón, de pie sobre la mesa. pos = centro de abajo"""
    im = _abre(imagen); w = alto * im.size[0] / im.size[1]; g = vacio('marco', pos); g.rotation_euler = (math.radians(inclina), 0, math.radians(giro)); la = laton(.22); q = .012; pa = .016
    plano('foto', w, alto, (0, alto / 2 + q + pa, .004), (0, 0, 0), foto_mat(imagen, 0, .35, .5)).parent = g; caja('paspartu', (w + pa * 2, alto + pa * 2, .003), (0, alto / 2 + q + pa, .0015), material('paspartú', (.84, .81, .74), .8), .0004).parent = g; caja('trasera', (w + pa * 2 + q, alto + pa * 2 + q, .008), (0, alto / 2 + q + pa, -.004), material('trasera', (.02, .02, .02), .6), .001).parent = g
    for s, p in (((w + pa * 2 + q * 2, q, .016), (0, q / 2, 0)), ((w + pa * 2 + q * 2, q, .016), (0, alto + pa * 2 + q * 1.5, 0)), ((q, alto + pa * 2 + q * 2, .016), (-(w / 2 + pa + q / 2), alto / 2 + q + pa, 0)), ((q, alto + pa * 2 + q * 2, .016), ((w / 2 + pa + q / 2), alto / 2 + q + pa, 0))): caja('listón', s, p, la, .003).parent = g
    p = caja('pie', (.05, alto * .72, .004), (0, alto * .36, -.05), material('trasera', (.02, .02, .02), .6), .001); p.rotation_euler = (math.radians(-22), 0, 0); p.parent = g; return g
