# SOBRE MÍ · una mesa de cocina larga al amanecer, y la persiana a medio subir. Cada objeto, un año: de 2012 a hoy.
from atrezo import *
from plato import _proyecta, _b
from PIL import Image, ImageDraw, ImageFont
inicio(exposicion=.20, mundo=(.0040, .0052, .0085))
Z = .90; L0, L1 = -1.0, 5.45; cy = (L0 + L1) / 2; Y0, PASO = .86, .308; anio = lambda a: Y0 + (a - 2012) * PASO
def regla(ancho=.21, k=2400, estira=1.7):
    y0, y1 = Y0 - .12, anio(2026) + .22; W, H = int(ancho * k), int((y1 - y0) * k); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); f = ImageFont.truetype(LETRAS + 'sg700.ttf', int(.062 * k)); Y = lambda y: H - int((y - y0) * k)
    for a in range(2012, 2027):
        y = Y(anio(a)); d.rectangle((0, y - int(.0030 * k), int(W * .20), y + int(.0030 * k)), 255)
        for j in range(1, 5 if a < 2026 else 1): q = Y(anio(a) + PASO * j / 5); d.rectangle((0, q - int(.0013 * k), int(W * .10), q + int(.0013 * k)), 190)
        t = Image.new('L', (int(.17 * k), int(.066 * k)), 0); ImageDraw.Draw(t).text((0, int(.056 * k)), str(a), 255, f, anchor='ls'); t = t.resize((t.size[0], int(t.size[1] * estira))); im.paste(t, (int(W * .25), y - t.size[1] + int(.020 * k)))
    p = CACHE + '/mascara/regla.png'; os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p); return p, y0, y1, ancho
m = acero(.25, (.52, .515, .50), 'X', 1.15); CR = (.88, .83, .70)
masc = mascara([[('Sé lo que es', 'fina')], [('levantar una persiana.', 'gorda')], [('Y sé lo que es ', 'fina'), ('bajarla.', 'gorda')]], 'sobremi', inter=1.02)
def esmalta(m, ruta, c, an, al):
    s = _proyecta(m, ruta, c, an, al); i = nodo(m, 'ShaderNodeMath', operation='SUBTRACT'); i.inputs[0].default_value = 1; une(m, s, i.inputs[1]); relieve(m, i.outputs[0], .8, .0011); g = nodo(m, 'ShaderNodeMath', operation='MULTIPLY'); une(m, s, g.inputs[0]); une(m, rampa(m, ruido(m, 11, 11, aspereza=.75), (.28, .88), (.42, 1.)), g.inputs[1]); pinta_color(m, g.outputs[0], CR); b = _b(m)
    for n, v in (('Metallic', 0.), ('Roughness', .55)):
        x = nodo(m, 'ShaderNodeMix'); une(m, g.outputs[0], x.inputs[0]); q = b.inputs[n]
        if q.is_linked: une(m, q.links[0].from_socket, x.inputs[2])
        else: x.inputs[2].default_value = q.default_value
        x.inputs[3].default_value = v; une(m, x.outputs[0], q)
AT = .80; esmalta(m, masc[0], (.045, .245 - cy), AT, AT * masc[2] * 1.55); p, a, b, w = regla(); esmalta(m, p, (-.485 + w / 2, (a + b) / 2 - cy), w, b - a)
caja('mesa', (.98, L1 - L0, .045), (0, cy, Z - .0225), m, .003); caja('faldon', (.94, L1 - L0 - .1, .10), (0, cy, Z - .09), acero(.3), .002)
# los años
ac = acero(.2, (.66, .65, .62), 'Z', .5); objeto('wooden_cutting_board', (.27, anio(2012) + .16, Z), 97, 1.0); objeto('fish_knife', (.245, anio(2012) + .15, Z + .042), 78, 1.15, rot=(90, 0, 0)); objeto('lemon', (.405, anio(2012) + .34, Z), 20, 1, rot=(90, 0, 30))
objeto('binder_notebook', (.10, anio(2013) + .22, Z), 14, 1.0, solo='closed'); objeto('metal_jug', (.33, anio(2014) + .10, Z), 40, alto=.20); batidor((.335, anio(2014) + .10, Z + .06), (8, -7, 0), .30, ac); cazo((.32, anio(2014) + .11, Z + .10), (-6, 9, 40), .27, .034, ac); objeto('wooden_spoon', (.35, anio(2014) + .09, Z + .20), 0, 1, rot=(-7, 11, 0))
objeto('brass_pot_02', (.24, anio(2015) + .22, Z), 80, 1.0); objeto('brass_pot_01', (.28, anio(2016) + .30, Z), 30, alto=.25); objeto('brass_pan_01', (.02, anio(2016) + .10, Z), 205, .95); pila_platos(8, (.05, anio(2017) + .12, Z), .125, True)
for im, y, x, g in (('truck', 2019.1, .18, -9), ('local', 2021.0, .23, 7)): f = foto_papel('web-cero/img/%s.webp' % im, .27, (x, anio(y), Z + .088), 0, .011, .002); f.rotation_euler = (math.radians(77), 0, math.radians(g)); caja('taco', (.10, .035, .02), (x, anio(y) + .035, Z + .01), material('madera', (.20, .12, .06), .6), .002)
objeto('vintage_suitcase', (.16, anio(2022) + .10, Z), 9, alto=.40, solo='01'); objeto('vintage_suitcase', (.14, anio(2023) + .22, Z), -6, alto=.46, solo='02'); libro((-.03, anio(2024) + .30, Z + .109), (81, 0, 8)); tablet('web-cero/tablet/home790.png', (.24, anio(2025) + .20, Z + .10), (76, 0, -6), .265, 1.4)
# el local
az = material_ph('long_white_tiles', escala=1.2, tinte=(.20, .32, .25)); plano('izq', 9, 3.8, (-2.35, 2.3, 1.9), (90, 0, 90), az); plano('der', 9, 3.8, (2.15, 2.3, 1.9), (90, 0, -90), az); plano('suelo', 6, 12, (0, 3, 0), (0, 0, 0), material_ph('floor_tiles_06', escala=1.4, claro=.4, barniz=.3)); plano('techo', 6, 12, (0, 2.5, 3.6), (180, 0, 0), material('techo', (.02, .02, .02), .9))
Yd = 6.1; AB = 1.46; persiana(3.5, 2.95, AB, (-.10, Yd, 0)); mu = material_ph('plastered_wall_04', escala=2.4, claro=.42)
for a_, b_ in ((-2.5, -1.90), (1.70, 2.3)): caja('muro', (b_ - a_, .3, 3.7), ((a_ + b_) / 2, Yd + .1, 1.85), mu, 0)
caja('dintel', (3.8, .3, .7), (-.10, Yd + .1, 3.40), mu, 0)
es = objeto('steel_frame_shelves_01', (-1.95, 3.5, 0), 90, alto=2.35); objeto('steel_frame_shelves_01', (1.85, 2.9, 0), -90, alto=2.35)
for i, (x, y, z) in enumerate(((1.80, 2.6, 1.40), (1.82, 3.05, 1.40), (1.80, 2.75, .93), (1.80, 3.2, 1.87), (-1.92, 3.3, 1.40), (-1.92, 3.75, 1.87), (-1.92, 3.7, .93))): objeto(('brass_pot_01', 'metal_jug', 'brass_pot_02', 'jug_01', 'ceramic_pot', 'brass_pot_01', 'ceramic_pot')[i], (x, y, z), 40 * i, alto=(.24, .26, .10, .19, .20, .23, .19)[i])
# la calle amaneciendo
c = bpy.data.materials.new('cielo'); c.use_nodes = True; e = nodo(c, 'ShaderNodeEmission'); tc = nodo(c, 'ShaderNodeTexCoord'); sx = nodo(c, 'ShaderNodeSeparateXYZ'); une(c, tc.outputs['Generated'], sx.inputs[0]); une(c, rampa(c, sx.outputs[1], (.0, (.14, .07, .035)), (.14, (.36, .16, .06)), (.155, (1.25, .52, .15)), (.24, (1.2, .74, .34)), (.42, (.95, .82, .70)), (1., (.35, .52, .85))), e.inputs[0]); e.inputs[1].default_value = 2.7; une(c, e.outputs[0], next(n for n in c.node_tree.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0]); plano('calle', 24, 12, (0, 16, 4.2), (90, 0, 0), c)
sol(8.6, 168, 30, (1, .62, .32), .5); area((-.10, Yd + .5, .95), (-.1, 1, .95), 260, (1, .68, .40), 3.3, 1.4, brilla=False); area((-1.1, -1.5, 2.6), (.05, .4, .9), 22, (.74, .82, 1), .9, brilla=False); area((1.5, -.2, 2.3), (.2, 1.7, 1.0), 16, (1, .74, .52), .7, brilla=False)
area((0, 4.3, 3.5), (0, 4.2, 0), 3, (.66, .78, 1), .75, 4.2); punto_verde((-.462, anio(2026) + .02, Z + .012), .012, 40, .12); niebla((4.4, 7.6, 3.5), (-.1, 2.2, 1.78), .011, .74)
camara((.03, -.80, 1.52), (.0, .95, 1.045), 26, (0, .55, .90), 8.0); rueda('amanecer')
