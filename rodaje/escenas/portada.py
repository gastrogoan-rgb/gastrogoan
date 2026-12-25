# LA PORTADA · el restaurante cortado por la mitad, de noche. Seis estancias encendidas: las seis pantallas de la web.
from atrezo import *
inicio(exposicion=.95, mundo=(.0050, .0100, .0135))
RW, RH, SL, MU, FO = 4.2, 2.72, .30, .20, 3.7; Z1 = 1.32; Z2 = Z1 + RH + SL; XS = (-(RW + MU), 0, RW + MU); XT = 3 * RW + 4 * MU; ZT = Z2 + RH + SL
cr = vive(material('revoco', (.62, .58, .50), .8), 3, -.05, .1, .25); osc = material_ph('plastered_wall_04', escala=2.2, claro=.35); ac = acero(.24, (.62, .61, .58), 'X', .9); neg = material('hierro', (.012, .012, .012), .45); roble = material_ph('oak_veneer_01', barniz=.2); nogal = material_ph('american_walnut_veneer', barniz=.3)
# el esqueleto
for z in (Z1 - SL / 2, Z2 - SL / 2, ZT + SL / 2 - SL): caja('forjado', (XT, FO + .3, SL), (0, FO / 2 + .05, z), cr, .012)
for i in range(4): x = -XT / 2 + MU / 2 + i * (RW + MU); caja('muro', (MU, FO + .2, ZT - Z1), (x, FO / 2 + .1, (Z1 + ZT) / 2 - .1), cr, .012)
piedra = material_ph('large_sandstone_blocks', escala=2.4, claro=.30, satura=.35); HZ = Z1 - SL + .01; caja('zocalo', (XT + .5, FO + .9, HZ), (0, FO / 2, HZ / 2), piedra, .02)
crema = material('letra crema', (.84, .80, .70), .5); frase([('Tú ves un ', 'fina'), ('plato.', 'gorda'), ('  Yo veo ', 'fina'), ('todo lo que hay detrás', 'gorda')], .47, .02, crema, crema, (1.55, -.462, .37), (90, 0, 0), punto=brillo(VERDE_CLARO, 7, 2.6))
for i in range(6): foco((-3.6 + i * 2.05, -1.25, .04), (-3.6 + i * 2.05, -.40, 1.05), 26, (1, .82, .60), 88, .9, .05)
def cuarto(i, z, pared, suelo, techo=None):
    x = XS[i]; a = plano('fondo', RW, RH, (x, FO, z + RH / 2), (90, 0, 0), pared); b = plano('l', FO, RH, (x - RW / 2 + .002, FO / 2, z + RH / 2), (90, 0, 90), pared); c = plano('r', FO, RH, (x + RW / 2 - .002, FO / 2, z + RH / 2), (90, 0, -90), pared); plano('s', RW, FO, (x, FO / 2, z + .003), (0, 0, 0), suelo); plano('t', RW, FO, (x, FO / 2, z + RH - .003 - SL * 0), (180, 0, 0), techo or osc); return x, z, a, b, c
def techo_luz(x, z, w, c, t=1.4): w = w * 2.3; area((x, FO * .45, z + RH - .10), (x, FO * .45, z), w, c, t, brilla=False)
# ── arriba · 1 Trayectoria: la persiana y el amanecer
x, z, *_ = cuarto(0, Z2, osc, material_ph('floor_tiles_06', claro=.6)); persiana(2.2, 2.3, 1.05, (x - .35, FO - .12, z), cajon=.24); plano('alba', 2.2, 1.25, (x - .35, FO - .02, z + .62), (90, 0, 0), brillo((1, .52, .20), 11, 4.5)); area((x - .35, FO - .35, z + .55), (x - .2, 0, z + .6), 46, (1, .56, .25), 2.0, .95, brilla=False)
caja('mesa', (.8, 2.5, .05), (x + .15, 1.65, z + .88), ac, .004); [caja('pata', (.05, .05, .86), (x + .15 + a * .34, 1.65 + b * 1.15, z + .43), ac, .003) for a in (-1, 1) for b in (-1, 1)]
objeto('vintage_suitcase', (x + .20, 2.3, z + .905), 8, alto=.44, solo='01'); objeto('brass_pot_01', (x + .30, 1.55, z + .905), 0, alto=.26); objeto('metal_jug', (x + .0, 1.2, z + .905), 0, alto=.24); objeto('vintage_suitcase', (x - 1.35, 1.0, z), 24, alto=.52, solo='02'); objeto('steel_frame_shelves_01', (x + 1.75, 2.1, z), -90, alto=2.1); techo_luz(x, z, 7, (.8, .86, 1))
for i, (y, h) in enumerate(((1.8, .85), (2.3, .85), (2.0, 1.27), (2.4, 1.68), (1.8, 1.68))): objeto(('brass_pot_01', 'jug_01', 'brass_pot_02', 'ceramic_pot', 'metal_jug')[i], (x + 1.74, y, z + h), 30 * i, (.8, .9, .8, .9, .42)[i])
# ── 2 Mentalidad: la bombilla y la sombra
yeso = material_ph('plastered_wall_04', escala=2.2, claro=.85, satura=.1); x, z, pf, pl, pr = cuarto(1, Z2, yeso, material_ph('dark_wood', claro=.5)); caja('mesa', (1.9, .8, .05), (x - .85, 1.45, z + .80), nogal, .004); [caja('pata', (.06, .06, .78), (x - .85 + a * .85, 1.45 + b * .32, z + .39), nogal, .003) for a in (-1, 1) for b in (-1, 1)]
Q = [objeto('brass_pot_01', (x - .75, 1.55, z + .825), 20, alto=.26), pila_platos(6, (x - .75, 1.55, z + 1.085), .10), objeto('jug_01', (x - .52, 1.60, z + .825), 200, alto=.20), coctelera((x - .74, 1.55, z + 1.12), .24, ac), batidor((x - .66, 1.55, z + 1.02), (-5, 14, 0), .30, ac)]
B = Vector((x - 1.40, 1.10, z + .98)); fil = torno('bombilla', [(0, -.035), (.030, -.02), (.034, .005), (.02, .035), (0, .045)], brillo((1, .72, .42), 30, 14), 24, B); fil.visible_shadow = False; k = (FO - B.y) / (1.55 - B.y); sil = contorno('perfil', silueta('rodaje/datos/perfil.png', 2.30 / k)[0], .002, neg); sil.location = (B.x + (x + .40 - B.x) / k, 1.55, B.z + (z + .02 - B.z) / k); sil.visible_camera = sil.visible_glossy = sil.visible_diffuse = False; enlaza(punto_luz(B, 95, (1, .80, .58), .012), [pf], [sil]); enlaza(punto_luz(B, 26, (1, .78, .55), .015), None, Q)
# ── 3 El libro: luna, casco y libros
az = material_ph('plastered_wall_03', escala=2.2, claro=.55, tinte=(.50, .62, .90)); x, z, *_ = cuarto(2, Z2, az, material_ph('dark_wood', claro=.6)); caja('mesa', (1.9, .85, .05), (x + .1, 1.3, z + .76), nogal, .004); [caja('pata', (.06, .06, .74), (x + .1 + a * .86, 1.3 + b * .34, z + .37), nogal, .003) for a in (-1, 1) for b in (-1, 1)]
casco((x - .18, 1.15, z + .785), 12, 1.25, material('visor', (1, .55, .22), .1, 1, Emission_Color=(1, .34, .08, 1), Emission_Strength=1.6)); libro((x + .42, 1.05, z + .785 + .137), (80, 0, -14), (.195, .275, .036)); objeto('vintage_oil_lamp', (x + .88, 1.45, z + .785), 0, alto=.42); punto_luz((x + .88, 1.38, z + 1.14), 7, CALIDO, .03)
for k_, h in enumerate((1.35, 1.80, 2.22)): caja('balda', (2.0, .26, .03), (x - .85, FO - .14, z + h), nogal, .003); objeto('decorative_book_set_01' if k_ != 1 else 'book_encyclopedia_set_01', (x - .85, FO - .15, z + h + .016), 0, alto=.27, solo=None)
caja('ventana', (1.15, .03, 1.35), (x + 1.10, FO - .02, z + 1.55), brillo((.36, .52, 1), 3.2, 1.1), 0); torno('luna', [(0, 0), (.16, 0)], [brillo((.95, .97, 1), 14, 5)], 40, (x + 1.25, FO - .05, z + 1.85)).rotation_euler = (math.radians(90), 0, 0); [caja('marco', s, (x + 1.10 + dx, FO - .06, z + 1.55 + dz), nogal, .003) for s, dx, dz in (((1.25, .05, .06), 0, .68), ((1.25, .05, .06), 0, -.68), ((.06, .05, 1.4), -.6, 0), ((.06, .05, 1.4), .6, 0), ((.035, .04, 1.35), 0, 0), ((1.15, .04, .035), 0, 0))]; area((x + 1.1, FO - .3, z + 1.6), (x - .3, .6, z + .6), 26, LUNA, 1.1, brilla=False); objeto('dining_chair_02', (x + .15, 2.05, z), 180, 1)
# ── abajo · 4 Asesoría: el pase
vd = material_ph('long_white_tiles', escala=.9, tinte=(.26, .44, .33), barniz=.3); x, z, *_ = cuarto(0, Z1, vd, material_ph('floor_tiles_06', claro=.5)); caja('pase', (3.5, .75, .06), (x, .95, z + .98), ac, .004); caja('cuerpo', (3.4, .65, .95), (x, 1.0, z + .475), acero(.34, (.40, .39, .38)), .004); caja('fuegos', (3.6, .75, .9), (x, FO - .45, z + .45), acero(.34, (.34, .33, .32)), .006); caja('campana', (3.2, .9, .45), (x, FO - .5, z + 2.25), ac, .01)
for i in range(4): lampara_calor((x - 1.25 + i * .83, .95, z + 1.62), 17, .25, .95); plato_lpc((x - 1.25 + i * .83, .92, z + 1.012), .13, True)
caja('rail', (3.3, .03, .04), (x, .62, z + 1.62), ac, .003); caja('rs', (.03, .03, .62), (x - 1.62, .62, z + 1.31), ac, .002); caja('rs', (.03, .03, .62), (x + 1.62, .62, z + 1.31), ac, .002)
for i in range(9): tique([('MESA %d' % (i + 3), 2, 'b'), '-', '2 CROQUETAS', '1 ARROZ', '1 PULPO'], 'p%d' % i, (x - 1.42 + i * .355, .595, z + 1.61), .13, 0, .012, (-6, 4, -3, 2, 0, 0, 0, 0, 0)[i])
for i in range(4): xp = x - 1.3 + i * .85; objeto(('brass_pot_01', 'brass_pan_01', 'brass_pot_02', 'brass_pot_01')[i], (xp, FO - .5, z + .92), 50 * i, 1.15); torno('fuego', [(0, 0), (.12, .003), (.10, .03), (0, .05)], brillo((1, .42, .08), 22, 9), 20, (xp, FO - .5, z + .905)); vapor((xp, FO - .5, z + 1.15), .8, .16, 6, i)
techo_luz(x, z, 26, (1, .86, .68))
# ── 5 App: la barra
x, z, *_ = cuarto(1, Z1, vd, material_ph('dark_wood', claro=.6)); caja('barra', (3.3, .62, .06), (x, 1.15, z + 1.06), nogal, .006); caja('frente', (3.1, .45, 1.03), (x, 1.2, z + .515), material_ph('long_white_tiles', escala=.9, tinte=(.60, .58, .52)), .004); caja('contra', (3.8, .5, .92), (x, FO - .3, z + .46), nogal, .004)
r = random.Random(8)
for h in (1.32, 1.72):
    caja('balda', (3.6, .22, .035), (x, FO - .14, z + h), nogal, .003); caja('led', (3.5, .01, .01), (x, FO - .03, z + h + .03), brillo((1, .62, .30), 30, 5), 0)
    for i in range(24): objeto('wine_bottles_01', (x - 1.68 + i * .146 + r.uniform(-.01, .01), FO - .14, z + h + .018), r.uniform(0, 360), .95, solo=r.choice(('bordeaux', 'alsace', 'burgundy', 'champagne')))
neon('hoy.', .62, (x, FO, z + 2.16), brillo((.20, .95, .42), 30, 4), 'fina', .016); tablet('/tmp/claude-0/b3d/ref/app/resultado.png', (x + .12, 1.00, z + 1.255), (76, 0, -6), .46, 2.4); [objeto('metal_stool_01', (x + d, .55, z), 30 * i, alto=.74) for i, d in enumerate((-1.2, -.55, .72, 1.3))]; copa((x + .75, 1.05, z + 1.09), 1.1, True); copa((x - .55, 1.10, z + 1.09), 1.1, True)
for d in (-1.0, 0, 1.0): objeto('hanging_industrial_lamp', (x + d, 1.15, z + 1.86), 0, alto=.86); punto_luz((x + d, 1.15, z + 1.93), 9, CALIDO, .05)
# ── 6 Le Petit Comité: la mesa
x, z, *_ = cuarto(2, Z1, material_ph('old_stone_wall', escala=2.0, tinte=(1, .88, .72), claro=.8), roble); mantel(.95, 3.05, z + .76, .36, None, (x - .02, 1.95)); si = objeto('painted_wooden_chair_01', (x - .82, .85, z), 270, 1)
for i in range(4):
    for s in (-1, 1): y = .85 + i * .68; copia(si, (x + s * .84, y, z), 270 if s < 0 else 90); plato_lpc((x + s * .28, y, z + .762), .125, True); copa((x + s * .15, y + .16, z + .762), 1, i % 2 == 0)
for i in range(6): vela((x + (.05 if i % 2 else -.05), .70 + i * .48, z + .762), (.16, .11, .19)[i % 3], True, 2.6); olivo((x, .8 + i * .45, z + .764), 80 + 20 * i, .28, 12, i + 3)
guirnalda((x - 2.0, .5, z + 2.45), (x + 2.0, 1.4, z + 2.45), 13, .28, 0, (1, .60, .28), .030, 60, 7); guirnalda((x + 2.0, 1.9, z + 2.45), (x - 2.0, 2.9, z + 2.45), 13, .28, 0, (1, .60, .28), .030, 60, 7); techo_luz(x, z, 15, (1, .62, .32)); objeto('wine_barrel_01', (x + 1.62, 3.2, z), 20, 1); objeto('potted_plant_01', (x - 1.72, 3.2, z), 0, alto=1.5)
# ── los nombres, en el canto de cada forjado, y la frase en el zócalo
tx = material('letra', (.016, .030, .021), .5)
for i, (a, b) in enumerate((('Trayectoria', 'Asesoría'), ('Mentalidad', 'App'), ('El libro', 'Le Petit Comité'))):
    for t, zz in ((a, Z2 - SL / 2), (b, Z1 - SL / 2)): texto(t, 'semi', .235, .012, tx, (XS[i], -.107, zz - .080), (90, 0, 0), junta=.98, valign='TOP_BASELINE')
# ── el rótulo de la azotea
lz = brillo((1, .84, .62), 9, 2.6); L = logotipo(1.62, .16, lz, brillo(VERDE_CLARO, 26, 3.4), (0, .55, ZT + .36)); caja('viga', (L['ancho'] + .5, .08, .08), (0, .62, ZT + .22), neg, .004); caja('viga', (L['ancho'] + .5, .08, .06), (0, .75, ZT + .95), neg, .004)
for i in range(11): xx = -L['ancho'] / 2 + i * L['ancho'] / 10; caja('pie', (.05, .05, 1.1), (xx, .76, ZT + .55), neg, .002); caja('tirante', (.035, 1.35, .035), (xx, 1.30, ZT + .52), neg, 0, rot=(38, 0, 0))
punto_luz((L['ancho'] / 2 - .1, .2, ZT + .45), 40, VERDE_CLARO, .1); area((0, -1.2, ZT + .9), (0, .4, ZT - .2), 60, (1, .80, .56), 8, .8, brilla=False); caja('caseta', (1.8, 1.4, .8), (4.4, 2.6, ZT + .4), osc, .01); torno('chimenea', [(.22, 0), (.22, 1.3), (.30, 1.34), (.30, 1.50), (0, 1.50)], ac, 40, (-4.6, 2.4, ZT)); vapor((-4.6, 2.4, ZT + 1.5), 1.6, .30, 3.2, 2)
# ── la calle mojada
cal = material_ph('asphalt_02', escala=3, claro=.35); _rg = rampa(cal, ruido(cal, .55, 8, aspereza=.62), (.36, .05), (.66, .30)); une(cal, _rg, [n for n in cal.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0].inputs['Roughness']); plano('calle', 60, 30, (0, 2, 0), (0, 0, 0), cal)
ol = objeto('island_tree_01', (-9.0, .8, 0), 20, alto=4.4); copia(ol, (9.1, 1.4, 0), 150); foco((-8.4, -1.4, .2), (-9.0, .8, 3), 260, (1, .68, .38), 70, .8, .1); foco((8.5, -1.0, .2), (9.1, 1.4, 3), 260, (1, .68, .38), 70, .8, .1); objeto('street_lamp_01', (-7.55, -.9, 0), 0, alto=3.6); punto_luz((-7.55, -.9, 3.22), 60, CALIDO, .08); objeto('standing_chalkboard_01', (7.45, -.75, 0), 160, alto=1.05)
area((-10, -12, 9), (0, 0, 4), 420, (.62, .74, 1), 6, brilla=False); area((9, -14, 6), (0, 0, 3.5), 520, (1, .82, .62), 5, brilla=False)
# ── la mesita: «tú ves un plato»
mx, my = -5.55, -3.4; torno('mantelito', [(0, .752), (.40, .752), (.425, .744), (.44, .60), (.47, .36), (0, .36)], tela_mat((.82, .77, .67), 520), 96, (mx, my, 0), irregular=lambda a, r, z: 1 + (.075 * math.sin(9 * a) + .03 * math.sin(14 * a + 1)) * max(0, (.74 - z) / .38) if r > .3 else 1); torno('pie', [(.24, 0), (.24, .02), (.035, .06), (.03, .74), (0, .74)], neg, 40, (mx, my, 0))
plato_lpc((mx, my - .06, .754), .16, True); copa((mx + .22, my + .10, .754), 1.15, True); vela((mx - .22, my + .12, .754), .15, True, 3); si2 = objeto('painted_wooden_chair_01', (mx + .05, my + .74, 0), 0, 1); foco((mx - .5, my - 1.2, 5.2), (mx, my, .6), 900, (1, .84, .62), 19, .35, .05); niebla((2.6, 2.4, 5.2), (mx - .1, my - .3, 2.6), .05, .55)
camara((0, -27.5, 4.6), (0, 0, 4.72), 56, (0, .2, 3.5), .16, recta=True); rueda('noche')
