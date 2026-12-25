# SOBRE MÍ · LA PELÍCULA. Un solo plano recorre la mesa de 2012 a hoy; la persiana cuenta la historia: sube, cae de golpe, vuelve a subir, la baja él y sube del todo.
#   TOMA: pc (1600×900) · mo (900×1600) · con GG_CUADROS=a,b,paso calcula la película · GG_T=seg1,seg2… saca fotos sueltas de esos segundos · GG_QUADS=ruta.json escribe dónde van los textos en cada cuadro
from atrezo import *
from plato import _proyecta, _b
from PIL import Image, ImageDraw, ImageFont
MO = TOMA.startswith('mo'); inicio(exposicion=.20, mundo=(.004, .005, .008), vertical=MO)
Z = .90; L0, L1 = -1.4, 7.16; cy = (L0 + L1) / 2; Y0, PASO = .86, .42; Yd = 7.75; anio = lambda a: Y0 + (a - 2012) * PASO
# ── la mesa, con la regla de los años
def regla(ancho=.21, k=2000, estira=1.7):
    y0, y1 = Y0 - .12, anio(2026) + .22; W, H = int(ancho * k), int((y1 - y0) * k); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); f = ImageFont.truetype(LETRAS + 'sg700.ttf', int(.062 * k)); Y = lambda y: H - int((y - y0) * k)
    for a in range(2012, 2027):
        y = Y(anio(a)); d.rectangle((0, y - int(.0030 * k), int(W * .20), y + int(.0030 * k)), 255)
        for j in range(1, 5 if a < 2026 else 1): q = Y(anio(a) + PASO * j / 5); d.rectangle((0, q - int(.0013 * k), int(W * .10), q + int(.0013 * k)), 190)
        t = Image.new('L', (int(.17 * k), int(.066 * k)), 0); ImageDraw.Draw(t).text((0, int(.056 * k)), str(a), 255, f, anchor='ls'); t = t.resize((t.size[0], int(t.size[1] * estira))); im.paste(t, (int(W * .25), y - t.size[1] + int(.020 * k)))
    p = CACHE + '/mascara/regla_%d.png' % os.getpid(); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p); return p, y0, y1, ancho
m = acero(.25, (.52, .515, .50), 'X', 1.15); CR = (.88, .83, .70); p, a_, b_, w_ = regla(); s = _proyecta(m, p, (-.485 + w_ / 2, (a_ + b_) / 2 - cy), w_, b_ - a_); i_ = nodo(m, 'ShaderNodeMath', operation='SUBTRACT'); i_.inputs[0].default_value = 1; une(m, s, i_.inputs[1]); relieve(m, i_.outputs[0], .8, .0011); g_ = nodo(m, 'ShaderNodeMath', operation='MULTIPLY'); une(m, s, g_.inputs[0]); une(m, rampa(m, ruido(m, 11, 11, aspereza=.75), (.28, .85), (.42, 1.)), g_.inputs[1]); pinta_color(m, g_.outputs[0], CR)
for n, v in (('Metallic', 0.), ('Roughness', .55)):
    x = nodo(m, 'ShaderNodeMix'); une(m, g_.outputs[0], x.inputs[0]); q = _b(m).inputs[n]
    if q.is_linked: une(m, q.links[0].from_socket, x.inputs[2])
    else: x.inputs[2].default_value = q.default_value
    x.inputs[3].default_value = v; une(m, x.outputs[0], q)
caja('mesa', (.98, L1 - L0, .045), (0, cy, Z - .0225), m, .003); caja('faldon', (.94, L1 - L0 - .1, .10), (0, cy, Z - .09), acero(.3), .002)
# ── el local
az = material_ph('long_white_tiles', escala=1.2, tinte=(.20, .32, .25)); plano('izq', 11.5, 3.8, (-2.35, 2.95, 1.9), (90, 0, 90), az); plano('der', 11.5, 3.8, (2.15, 2.95, 1.9), (90, 0, -90), az); plano('suelo', 6, 11, (0, 2.35, 0), (0, 0, 0), material_ph('floor_tiles_06', escala=1.4, claro=.4, barniz=.3)); plano('techo', 6, 13, (0, 3.0, 3.6), (180, 0, 0), material('techo', (.02, .02, .02), .9)); plano('atras', 6, 4, (0, -2.6, 1.8), (90, 0, 180), material('atras', (.02, .022, .022), .8))
mu = material_ph('plastered_wall_04', escala=2.4, claro=.42); PERS, HOJA = persiana_movil(3.5, 2.95, (-.10, Yd, 0))
for a, b in ((-2.5, -1.90), (1.70, 2.3)): caja('muro', (b - a, .3, 3.7), ((a + b) / 2, Yd + .1, 1.85), mu, 0)
caja('dintel', (3.8, .3, .7), (-.10, Yd + .1, 3.40), mu, 0); caja('frente', (4.4, .03, .75), (-.10, Yd - .30, 3.62), mu, 0)
objeto('steel_frame_shelves_01', (-1.95, 3.5, 0), 90, alto=2.35); objeto('steel_frame_shelves_01', (1.85, 2.9, 0), -90, alto=2.35)
for i, (x, y, z) in enumerate(((1.80, 2.6, 1.40), (1.82, 3.05, 1.40), (1.80, 2.75, .93), (1.80, 3.2, 1.87), (-1.92, 3.3, 1.40), (-1.92, 3.75, 1.87), (-1.92, 3.7, .93))): objeto(('brass_pot_01', 'metal_jug', 'brass_pot_02', 'jug_01', 'ceramic_pot', 'brass_pot_01', 'ceramic_pot')[i], (x, y, z), 40 * i, alto=(.24, .26, .10, .19, .20, .23, .19)[i])
ac = acero(.2, (.66, .65, .62), 'Z', .5); neg = material('esmalte', (.90, .85, .72), .45)
# ── 2012: la escuela
A = [objeto('wooden_cutting_board', (.30, anio(2012) + .22, Z), 97, 1.0), objeto('fish_knife', (.275, anio(2012) + .21, Z + .042), 78, 1.15, rot=(90, 0, 0)), objeto('lemon', (.41, anio(2012) + .42, Z), 20, 1, rot=(90, 0, 30)), objeto('binder_notebook', (-.03, anio(2012) + .26, Z), 6, 1.15, solo='=binder_notebook')]
# ── un año con los grandes: los nombres, grabados en los cazos; y el máster, en un lomo
def cazo_con(nombre, x, y, giro, alto): o = objeto('brass_pot_01', (x, y, Z), giro, alto=alto); k = alto / .291; al = .040 * k if len(nombre) < 9 else .031 * k; t = texto_curvo(nombre, [radio_de(o, x, y, Z + .105 * k + q) for q in (0, al * .72)], .040 * k if len(nombre) < 9 else .031 * k, .105 * k, neg, 'gorda'); t.location = (x, y, Z); return [o, t]
Yp = 2.36
B1 = cazo_con('APONIENTE', .285, Yp, 90, .25) + cazo_con('ABaC', .02, Yp + .10, 90, .25) + cazo_con('HOTEL ARTS', -.245, Yp - .02, 90, .25) + [objeto('metal_jug', (.40, Yp + .34, Z), 40, alto=.20), batidor((.405, Yp + .34, Z + .06), (8, -7, 0), .30, ac), cazo((.39, Yp + .35, Z + .10), (-6, 9, 40), .27, .034, ac), objeto('wooden_spoon', (.42, Yp + .33, Z + .20), 0, 1, rot=(-7, 11, 0))]
Yb = 3.20; B2 = [tomo('', (-.14, Yb + .01, Z), 5, (.36, .24, .040), (.10, .06, .035)), tomo('', (-.155, Yb, Z + .040), -4, (.34, .23, .034), (.055, .065, .075)), tomo('MÁSTER · CETT', (-.14, Yb - .01, Z + .074), 2, (.35, .23, .066), (.030, .060, .042), (.88, .74, .42), alto=.040), pila_platos(6, (.30, Yb + .06, Z), .125, True)]
# ── 2019, la food truck · 2021, el local: dos copias grandes, de pie
def copia_de_pie(img, x, y, giro, ancho=.44):   # copia grande con el margen de abajo ancho, para escribir a mano
    al = ancho * 9 / 16; f = vacio('copia', (x, y, Z + .024)); ab = .078; bo = .014; pp = plano('papel', ancho + bo * 2, al + bo + ab, (0, (al + bo + ab) / 2, .0004), (0, 0, 0), material('papel foto', (.86, .85, .82), .38), 1); im = plano('imagen', ancho, al, (0, ab + al / 2, .0009), (0, 0, 0), foto_mat('web-cero/img/%s.webp' % img, 0, .30, .35), 1); pp.parent = im.parent = f; f.rotation_euler = (math.radians(80), 0, math.radians(giro)); t = caja('taco', (.16, .05, .022), (x, y + .012, Z + .013), material_ph('dark_wood', escala=.8), .002); return [f, t]
Yt = 3.98; C1 = copia_de_pie('truck', .02, Yt, -3); Yl = 4.80; C2 = copia_de_pie('local', .0, Yl, 3)
# ── 2022-2025, las maletas, con sus países
Ym = 5.80 if not MO else 5.28; D = [objeto('vintage_suitcase', (.175, Ym, Z), 5, alto=.42, solo='case_01'), objeto('vintage_suitcase', (-.165, Ym - .25, Z), -6, alto=.35, solo='case_02')]

def centra(o, x, y): bpy.context.view_layer.update(); from plato import _caja_de; a, b = _caja_de(piezas(o)); o.location.x += x - (a.x + b.x) / 2; o.location.y += y - (a.y + b.y) / 2
centra(D[0], .20, Ym); centra(D[1], -.20, Ym - .25)
PEG = [pega_en(*k) for k in ((-.275, Z + .245, Ym - .9, 'SVERIGE', 'se', 'se', .150, 7), (-.125, Z + .225, Ym - .9, 'NEDERLAND', 'nl', 'nl', .140, -6), (-.275, Z + .105, Ym - .9, 'NORGE', 'no', 'no', .140, -5), (-.07, Z + .095, Ym - .9, 'SCHWEIZ', 'ch', 'ch', .125, 8, 'redonda'), (.27, Z + .290, Ym - .9, 'DANMARK', 'dk', 'dk', .155, -4), (.345, Z + .130, Ym - .9, 'NORGE', 'no', 'no2', .135, 7, 'redonda'))]; PEG = [o for o in PEG if o]
# ── hoy: el retrato y las tres vías
Yh = 6.80; E = [marco('rodaje/datos/marcos.jpg', .285, (.0, Yh + .16, Z), 0, 82), tablet('rodaje/datos/resultado.png', (-.285 if not MO else -.225, Yh + (.02 if not MO else -.05), Z + .108), (77, 0, 20), .270, 1.2), sobre((0, 0, 0), 0, '', 'LPC')]
xs = .285 if not MO else .235; ys = Yh + (.03 if not MO else -.03); E[2].location = (xs, ys, Z + .078); E[2].rotation_euler = (math.radians(74), 0, math.radians(-20)); E[2].scale = (1.15,) * 3; E.append(caja('apoyo', (.12, .012, .05), (xs + .015, ys + .045, Z + .025), material('apoyo', (.03, .03, .03), .5), .003, giro=-20))
tq, kq = imagen_tique([('GASTROGOAN', 1.5, 'b'), ('ASESORÍA', 1.5, 'b'), '-', ('DÍA 1', 'SIN AVISAR'), ('SEMANA 1', 'HECHO'), ('SEMANA 2', 'HECHO'), ('SEMANA 3', 'HECHO'), ('DÍA 30', 'SE NOTA'), '-', 1], 'hoy'); tk = plano('tique', .092, .092 * kq, (.155 if not MO else .06, Yh - .11, Z + .003), (0, 0, -14), foto_mat(tq, 0, .7), 14)
for v in tk.data.vertices: v.co.z += .010 * (abs(v.co.y) / (.046 * kq)) ** 3
E.append(tk); E.append(caja('pizarra', (.80, .22, .009) if not MO else (.60, .44, .009), (0, 6.50 if not MO else 6.34, Z + .0045), material('pizarra', (.022, .021, .019), .82), .002)); TAB = _b(next(o for o in E[1].children if o.name.startswith('pantalla')).data.materials[0]).inputs['Emission Strength']
# ── la calle y las luces
c = bpy.data.materials.new('calle'); c.use_nodes = True; e = nodo(c, 'ShaderNodeEmission'); ti = nodo(c, 'ShaderNodeTexImage', image=bpy.data.images.load(calle_foto('stone_alley_03', 0, 76, 2)), extension='EXTEND'); tn = nodo(c, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); tn.inputs[0].default_value = 1; une(c, ti.outputs[0], tn.inputs[6]); une(c, tn.outputs[2], e.inputs[0]); une(c, e.outputs[0], next(n for n in c.node_tree.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0]); CALLE = plano('calle', 15.5, 15.5 * 9 / 16, (-.1, Yd + 6.6, 1.72), (90, 0, 0), c); CALLE.visible_diffuse = False
ACM = material_ph('monastery_stone_floor', escala=2.2); plano('acera', 16, 7, (0, Yd + 3.6, -.01), (0, 0, 0), ACM); AC = nodo(ACM, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); AC.inputs[0].default_value = 1; une(ACM, _b(ACM).inputs['Base Color'].links[0].from_socket, AC.inputs[6]); une(ACM, AC.outputs[2], _b(ACM).inputs['Emission Color'])   # la acera tiene la misma luz que la calle de la foto
SOL_ = sol(8.6, 168, 30, (1, .62, .32), .5); PUE = area((-.10, Yd + .5, .95), (-.1, 1, .95), 300, (1, .68, .40), 3.3, 1.5, brilla=False); R1 = area((-1.1, -1.5, 2.6), (.05, .4, .9), 20, (.74, .82, 1), .9, brilla=False); R2 = area((1.5, -.2, 2.3), (.2, 1.7, 1.0), 16, (1, .74, .52), .7, brilla=False); TEC = area((0, 3.6, 3.5), (0, 3.5, 0), 6, (.66, .78, 1), .75, 4.6)
PV = punto_verde((-.462, anio(2026) + .02, Z + .012), .012, 40); PVL = punto_luz((-.462, anio(2026) + .02, Z + .03), .12, VERDE_LUZ, .012)
# ── el guion: segundos
T = dict(sube=(.7, 3.1), cae=(38.9, 39.2), sube2=(45.0, 47.4), baja=(57.6, 62.6), sube3=(63.6, 66.2), sube4=(71.8, 75.0), fin=86.5)
def abierta(t): return tramo(t, (T['sube'][0], .0), (T['sube'][1], 1.46), (T['cae'][0], 1.46)) if t < T['cae'][0] else (1.46 * max(0, 1 - ((t - T['cae'][0]) / (T['cae'][1] - T['cae'][0])) ** 2) if t < T['cae'][1] else tramo(t, (T['sube2'][0], .0), (T['sube2'][1], 1.50), (T['baja'][0], 1.50), (T['baja'][1], .0), (T['sube3'][0], .0), (T['sube3'][1], 1.15), (T['sube4'][0], 1.15), (T['sube4'][1], 2.72)))
AM, MD, AT, AZ, HO = (1, .62, .32), (1, .84, .62), (1, .46, .18), (.55, .70, 1), (1, .86, .68)
def luces(t):
    ap = min(1., abierta(t) / 1.46); col = tramo(t, (0, AM), (40, AM), (41, MD), (56, MD), (60, AT), (62.9, AT), (63.1, AZ), (71, AZ), (75, HO)); cie = tramo(t, (0, (1.25, .72, .38)), (40, (1.25, .78, .45)), (41, (1.1, .95, .78)), (56, (1.1, .92, .72)), (60, (1.3, .50, .20)), (62.9, (1.2, .42, .16)), (63.1, (.30, .52, 1.15)), (71, (.40, .60, 1.1)), (75, (1.1, .96, .82)))
    alt = math.radians(tramo(t, (0, 8.6), (40, 8.6), (41, 15), (56, 14), (62, 5.5), (62.9, 5.5), (63.1, 9), (71, 9), (76, 15))); rm = math.radians(168); v = Vector((math.sin(rm) * math.cos(alt), -math.cos(rm) * math.cos(alt), math.sin(alt)))
    SOL_.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); SOL_.data.color = col; SOL_.data.energy = tramo(t, (0, 46), (8, 46), (11, 26), (56, 22), (62, 13), (62.9, 13), (63.1, 8), (71, 8), (76, 10), (82.4, 10), (85, 22)); PUE.data.color = tuple(.5 * (a + b) for a, b in zip(col, (1, .75, .5))) if t < 63 or t > 73 else col; PUE.data.energy = tramo(t, (0, 520), (8, 520), (11, 260), (56, 200), (62.9, 130), (63.1, 150), (71, 150), (76, 150)); tn.inputs[7].default_value = AC.inputs[7].default_value = (*cie, 1);  e.inputs[1].default_value = tramo(t, (0, 3.4), (40, 3.4), (56, 3.0), (62.9, 1.5), (63.1, 1.3), (71, 1.4), (76, 1.9), (82.4, 2.0), (85.3, 40))
    _b(ACM).inputs['Emission Strength'].default_value = e.inputs[1].default_value * 1.5
    y = CAM.location.y; q = .10 + .90 * ap; R1.data.energy = 58 * q * tramo(t, (0, 2.3), (8, 2.3), (10.5, .8), (18, 1.25), (70, 1.25), (76, .75)); R2.data.energy = 44 * q; R1.location = (-1.1, y - .75, 2.45); R1.rotation_euler = (Vector((.02, y + 1.0, .92)) - R1.location).to_track_quat('-Z', 'Y').to_euler(); R2.location = (1.4, y + .30, 2.1); R2.rotation_euler = (Vector((.1, y + 1.3, .98)) - R2.location).to_track_quat('-Z', 'Y').to_euler(); TEC.data.energy = tramo(t, (0, 1.6), (9, 1.6), (12, 4)) * ap; AZL.data.energy = tramo(t, (39.3, 0), (40.6, 85), (45, 85), (46.2, 0), (63.2, 0), (64.0, 8), (65.2, 0)); LAM.data.energy = tramo(t, (39.25, 0), (40.8, 34), (45, 34), (46, 0), (63.2, 0), (64.4, 8), (70, 8), (72, 0)); COB.data.energy = 26 * (.15 + .85 * ap); COB2.data.energy = 9 * (.15 + .85 * ap)
# ── la cámara: paradas (PC y móvil)
P0 = lambda *k: k
PC = [dict(t=(0, 8.0), a=P0((.03, -1.22, 1.60), (0, .86, 1.075), 30, (0, .5, .9), 8), b=P0((.03, -.96, 1.56), (0, .97, 1.06), 30, (0, .5, .9), 8)),
 dict(t=(10.2, 16.6), a=P0((-.075, .20, 1.37), (.045, 1.08, .905), 28, (.05, 1.08, .92), 4.5), b=P0((-.03, .27, 1.355), (.065, 1.10, .905), 28, (.05, 1.08, .92), 4.5)),
 dict(t=(18.8, 24.0), a=P0((-.03, 1.50, 1.17), (.02, 2.40, 1.02), 29, (.02, 2.18, 1.0), 4.5), b=P0((.035, 1.56, 1.165), (.025, 2.40, 1.02), 29, (.02, 2.18, 1.0), 4.5)),
 dict(t=(26.2, 29.8), a=P0((-.03, 2.60, 1.215), (-.05, 3.24, .975), 30, (-.13, 3.08, 1.0), 4), b=P0((-.005, 2.64, 1.21), (-.055, 3.24, .975), 30, (-.13, 3.08, 1.0), 4), por=(0, 0, .14)),
 dict(t=(31.8, 37.2), a=P0((.05, 3.20, 1.155), (.02, 3.98, 1.082), 32, (.02, 3.98, 1.08), 4.5), b=P0((.03, 3.265, 1.15), (.02, 3.98, 1.082), 32, (.02, 3.98, 1.03), 4.5), por=(.05, 0, .10)),
 dict(t=(38.7, 45.2), a=P0((-.02, 3.62, 1.40), (-.07, Yd, 1.34), 27, (0, Yd, 1.3), 5), b=P0((-.02, 3.72, 1.40), (-.07, Yd, 1.34), 27, (0, Yd, 1.3), 5), por=(0, 0, .03)),
 dict(t=(47.6, 52.6), a=P0((-.03, 4.02, 1.155), (.0, 4.80, 1.082), 32, (.0, 4.80, 1.08), 4.5), b=P0((-.01, 4.085, 1.15), (.0, 4.80, 1.082), 32, (.0, 4.80, 1.03), 4.5), por=(0, 0, .12)),
 dict(t=(55.0, 63.2), a=P0((-.02, 4.88, 1.42), (-.01, 6.05, .985), 26, (0, 5.8, .9), 6), b=P0((-.02, 4.97, 1.41), (-.01, 6.08, .985), 26, (0, 5.8, .9), 6), por=(0, 0, .10)),
 dict(t=(63.2, 70.4), a=P0((-.05, 4.52, 1.20), (.0, 5.62, 1.075), 29, (-.1, 5.45, 1.05), 5), b=P0((.0, 4.58, 1.195), (.005, 5.62, 1.075), 29, (-.1, 5.45, 1.05), 5)),
 dict(t=(74.2, 82.4), a=P0((-.02, 5.90, 1.35), (.0, 6.80, 1.000), 30, (0, 6.88, 1.0), 6), b=P0((.01, 5.97, 1.33), (.0, 6.80, 1.003), 30, (0, 6.88, 1.0), 6), por=(0, 0, .30)),
 dict(t=(85.6, 86.5), a=P0((-.05, 7.1, 1.75), (-.1, 11.1, 1.95), 24, (0, 9.6, 1.8), 8), b=P0((-.05, 7.3, 1.78), (-.1, 11.3, 2.0), 24, (0, 9.6, 1.8), 8), por=(0, 0, .16))]
ME = {0: ((0.03, -1.36, 1.86), (0, 0.8, 1.1), (0.03, -1.1, 1.82), (0, 0.9, 1.08), 28.5), 1: ((-0.02, 0.02, 1.64), (0.0, 1.05, 0.93), (0.0, 0.1, 1.62), (0.01, 1.06, 0.93), 21), 2: ((0.0, 1.16, 1.4), (0.02, 2.27, 0.99), (0.03, 1.22, 1.39), (0.02, 2.27, 0.99), 23.5), 3: ((-0.1, 2.44, 1.44), (-0.12, 3.15, 0.96), (-0.09, 2.49, 1.43), (-0.12, 3.16, 0.96), 26.5), 4: ((0.03, 3.17, 1.3), (0.02, 3.93, 0.985), (0.02, 3.24, 1.29), (0.02, 3.93, 0.985), 26), 5: ((-0.05, 3.45, 1.46), (-0.09, 7.75, 1.46), (-0.05, 3.55, 1.46), (-0.09, 7.75, 1.46), 25), 6: ((-0.01, 3.99, 1.3), (0.0, 4.75, 0.985), (0.0, 4.06, 1.29), (0.0, 4.75, 0.985), 26), 7: ((-0.02, 4.86, 1.66), (-0.01, 5.98, 0.95), (-0.02, 4.95, 1.64), (-0.01, 6.01, 0.95), 22), 8: ((-0.02, 3.5, 1.42), (0.0, 4.98, 1.02), (0.0, 3.57, 1.41), (0.0, 4.98, 1.02), 24.5), 9: ((0.0, 5.7, 1.48), (0.0, 6.8, 0.99), (0.0, 5.78, 1.46), (0.0, 6.8, 0.99), 23), 10: ((-0.05, 7.0, 1.85), (-0.1, 11.1, 2.05), (-0.05, 7.2, 1.88), (-0.1, 11.3, 2.1), 26)}
if MO:
    for i, (p0, m0, p1, m1, l) in ME.items(): q = PC[i]; q['a'] = (p0, m0, l, *q['a'][3:]); q['b'] = (p1, m1, l, *q['b'][3:])
REC = Recorrido(PC); CAM = camara((0, -1, 1.5), (0, 1, 1), 26, (0, 0, 1), 5)
AZL = area((-1.9, Yd - 2.6, 3.2), (.1, Yd, 1.3), 0, (.50, .68, 1), 1.0, brilla=False); COB = area((-.9, 1.2, 1.75), (.0, 2.4, 1.0), 26, (1, .84, .66), .9); enlaza(COB, B1); COB2 = area((.9, 1.35, 1.25), (.1, 2.4, 1.0), 9, (1, .72, .46), .35); enlaza(COB2, B1); LAM = area((.7, 3.0, 3.3), (0, Yd, 1.3), 0, (.42, .60, 1), 2.4); enlaza(LAM, [HOJA])
def ve(objs, si):
    for o in piezas(*objs): o.hide_render = not si
def mueve(t):
    k = REC.en(t); d = t - T['cae'][1]; sac = math.exp(-d * 9) * .0045 * math.sin(d * 95) if 0 <= d < .6 else 0; pon_camara(CAM, k, 0, (sac, sac * .4)); HOJA.location.z = abierta(t); luces(t); lejos = t < 9.2
    ve(C2, lejos or 39.3 < t < 63.2); ve(C1, t < 39.3); ve(D + PEG, lejos or t > 63.2); ve(E, lejos or t > 63.2); TAB.default_value = .9 * tramo(t, (9, 1), (9.1, 0), (71.6, 0), (74, 1)); ve([PV], True)
    return [(CAM, 'location'), (CAM, 'rotation_quaternion'), (CAM.data, 'lens'), (HOJA, 'location')]
def haces(t): q = en_pantalla(CAM, (-.1, Yd + 3, 1.25)); return (q[0], q[1], tramo(t, (0, .62), (8, .62), (11, .30), (70, .30), (76, .14), (82.4, .14), (85, .5)) * min(1, abierta(t) / 1.0)) if q else None
# ── dónde van los textos: rectángulos del decorado (esquina de arriba a la izquierda, ancho →, alto ↓)
Zt = Z + .0006; suelo_ = lambda x, y, w, h: [(x, y, Zt), (x + w, y, Zt), (x + w, y - h, Zt), (x, y - h, Zt)]
def en_foto(o, x0, y0, x1, y1): bpy.context.view_layer.update(); return [tuple(o.matrix_world @ Vector(q)) for q in ((x0, y1, .003), (x1, y1, .003), (x1, y0, .003), (x0, y0, .003))]
QU = {'intro': suelo_(-.355, .475, .80, .46) if not MO else suelo_(-.31, .47, .62, .78), 'escuela': suelo_(-.265, .975, .425, .215) if not MO else suelo_(-.29, .81, .62, .36), 'grandes': suelo_(-.235, 2.14, .60, .085) if not MO else suelo_(-.215, 2.09, .43, .34), 'master': [(-.303, 3.283, 1.0415), (.018, 3.294, 1.0415), (.024, 3.106, 1.0415), (-.297, 3.095, 1.0415)], 'truck': en_foto(C1[0], -.215, .005, .215, .0725), 'covid': [(-1.45, Yd - .03, 1.95), (1.25, Yd - .03, 1.95), (1.25, Yd - .03, .95), (-1.45, Yd - .03, .95)] if not MO else [(-1.02, Yd - .03, 1.80), (.92, Yd - .03, 1.80), (.92, Yd - .03, 1.08), (-1.02, Yd - .03, 1.08)], 'local': en_foto(C2[0], -.215, .005, .215, .0725), 'cerre': suelo_(-.255, 6.05, .68, .48) if not MO else suelo_(-.235, 6.0, .47, .64), 'fuera': suelo_(-.30, 5.43, .60, .205) if not MO else suelo_(-.27, 4.90, .54, .42), 'hoy': [(x, y, z + .009) for x, y, z in (suelo_(-.365, 6.595, .73, .185) if not MO else suelo_(-.225, 6.535, .45, .38))], 'nota': [(-.064, 1.198, .9165), (.074, 1.222, .9165), (.094, 1.034, .914), (-.040, 1.018, .910)]}
def quads(ruta):
    import json as J; n = int(T['fin'] * FPS); R = {k: [] for k in QU if QU[k]}
    for f in range(n + 1):
        t = f / FPS; pon_camara(CAM, REC.en(t))
        for k in R: q = [en_pantalla(CAM, p) for p in QU[k]]; R[k].append(None if any(x is None for x in q) else [round(v, 4) for x in q for v in x])
    J.dump(dict(fps=FPS, fin=T['fin'], paradas=[p['t'] for p in PC], q=R), open(ruta, 'w'), separators=(',', ':')); print('textos en', ruta)
# cuadros que se calculan de verdad: pocos en las paradas, todos en los viajes y mientras la persiana se mueve deprisa
def lista_claves():
    pts = [(x, y / 5, z) for x in (-.45, 0, .45) for y in range(-4, 36, 2) for z in (.9, 1.2)] + [(x, Yd - .05, z) for x in (-1.6, 0, 1.6) for z in (.3, 1.3, 2.3)]
    return claves(CAM, REC.en, T['fin'], pts, (9.2, 39.3, 63.2), lambda a, b: abs(abierta(b) - abierta(a)) > .021 or 38.9 < b and a < 40.6)
if os.environ.get('GG_CLAVES'): import json; L = lista_claves(); json.dump(L, open(os.environ['GG_CLAVES'], 'w'), separators=(',', ':')); print('claves', len(L), 'de', L[-1] + 1)
elif os.environ.get('GG_QUADS'): quads(os.environ['GG_QUADS'])
elif os.environ.get('GG_CUADROS'): rueda_video(mueve, 'amanecer', haces, velo=lambda t: suave((t - 83.9) / 1.6), borroso=lambda t: (REC.en(t + .02)['pos'] - REC.en(t - .02)['pos']).length > .004 or abs(abierta(t + .02) - abierta(t - .02)) > .003, exposicion=.05)
else:
    base = SALIDA
    for t in (float(x) for x in os.environ.get('GG_T', '6').split(',')):
        mueve(t); import plato; plato.SALIDA = base[:-4] + '_%05.1f.png' % t; rueda('amanecer', haces=haces(t), exposicion=.05)
