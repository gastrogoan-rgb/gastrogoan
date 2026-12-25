# LE PETIT COMITÉ · la mesa de la muestra, que crece de 2 a 50, de noche, bajo los olivos.
from atrezo import *
inicio(exposicion=.75, mundo=(.0030, .0062, .0150))
Z = .75; A = 1.02; L0, L1 = -1.0, 17.; lino = tela_mat((.80, .74, .63), 520, .45, .0010); mantel(A, L1 - L0, Z, .40, lino, (0, (L0 + L1) / 2))
# un servicio, y cincuenta
def servicio(giro=0):
    g = vacio('servicio', (0, 0, 0)); plato_lpc((0, 0, 0)).parent = g; n = servilleta((0, 0, .016), 0, (.085, .190)); n.parent = g; cubierto((-.170, 0, 0)).parent = g; cubierto((.172, 0, 0), 0, 'cuchillo').parent = g; copa((.175, .155, 0), 1, False).parent = g; return g
S0 = servicio(); S0.location = (0, -50, Z); r = random.Random(5); si = objeto('painted_wooden_chair_01', (0, -50, 0), 0, res='1k'); paso = .66; i = 0; y = .62
while y < L1 - .4:
    for s in (-1, 1): copia(S0, (s * .335, y, Z + .001), 90 * s + r.uniform(-2, 2)); copia(si, (s * (.80 + r.uniform(-.02, .05)), y + r.uniform(-.03, .03), 0), (90 if s < 0 else -90) + 180 + r.uniform(-7, 7))
    y += paso; i += 1
# el centro de la mesa: olivo y velas
O = [olivo((0, -60 - k, 0), 0, .30, 14, 10 + k, (3, 5, 8, 11)) for k in range(4)]; y = .10; k = 0
while y < L1 - .5: copia(O[k % 4], (r.uniform(-.045, .045), y, Z + .001), 90 + r.uniform(-28, 28) + (180 if k % 2 else 0)); y += .20 if y < 5 else .34; k += 1
y = .46; k = 0
while y < L1 - .6: vela((r.uniform(-.09, .09) * (1 if k else 0) + (.10 if k == 0 else 0), y, Z), (.150, .11, .17, .13)[k % 4], True, 1.5 if y < 7 else 2.4); y += .47 if y < 6 else .72; k += 1
# el sitio de quien mira: el plato, el sobre y la tarjeta
plato_lpc((-.085, .060, Z + .001)); sobre((-.088, .035, Z + .019), 6, '', 'LPC'); tj = vacio('tarjeta', (-.080, .085, Z + .031)); tj.rotation_euler = (math.radians(72), 0, math.radians(5)); p = papel((.88, .82, .71))
import atrezo as _a; q = _a._lamina('tarjeta', [(-.108, 0), (.108, 0), (.108, .138), (-.108, .138)], 0, .0011, p, lambda x, y: .0016 * math.sin(x * 14 + 1)); q.parent = tj; tn = material('tinta', (.018, .052, .034), .45)
for t, f, al, yy in (('Tú invitas.', 'pluma', .0430, .0920), ('Yo cocino.', 'pluma', .0430, .0470)): texto(t, f, al, .00005, tn, (0, yy, .0030), (0, 0, 0), engorda=.00028).parent = tj
texto('LE PETIT COMITÉ', 'media', .0056, .00004, tn, (0, .0135, .0028), (0, 0, 0), junta=1.35).parent = tj
copa((.165, .215, Z), 1.02, True, (.24, .004, .014)); cubierto((-.262, .060, Z + .001)); cubierto((.094, .060, Z + .001), 0, 'cuchillo'); copa((.255, .150, Z), .92, False)
# el jardín
plano('suelo', 44, 50, (0, 18, 0), (0, 0, 0), material_ph('monastery_stone_floor', claro=.55)); ol = objeto('island_tree_01', (-3.7, 5.0, 0), 0, alto=4.6)
for x, y, g, e in ((4.1, 7.6, 130, 1.05), (-4.3, 11.5, 230, 1.1), (4.4, 14.5, 40, 1.0), (-3.9, 18.5, 80, 1.15), (3.4, 21, 200, 1.2)): copia(ol, (x, y, 0), g, ol.scale.x * e)
mu = material_ph('old_stone_wall', escala=2.6, tinte=(1, .90, .76)); plano('masia', 26, 7, (0, 25.5, 3.5), (90, 0, 0), mu)
def arco(x, y, z, w, h, m):
    P = [(-w / 2, 0), (w / 2, 0), (w / 2, h - w / 2)] + [(math.cos(a) * w / 2, h - w / 2 + math.sin(a) * w / 2) for a in [math.pi * i / 18 for i in range(1, 18)]] + [(-w / 2, h - w / 2)]; o = contorno('arco', P, .02, m); o.location = (x, y, z)
for x in (-5.4, -1.8, 1.8, 5.4):
    arco(x, 25.42, .1, 1.5, 3.0, brillo((1, .50, .18), 5, 1.5)); foco((x + 1.8, 24.6, .3), (x + 1.8, 25.4, 5), 70, (1, .55, .24), 70)
    for d in (-.38, 0, .38): caja('barrote', (.05, .06, 3.0), (x + d, 25.36, 1.6), material('forja', (.01, .01, .01), .5), 0)
    for h in (.9, 1.6, 2.25): caja('barrote', (1.5, .06, .05), (x, 25.36, h), material('forja', (.01, .01, .01), .5), 0)
for k in range(9): y = 1.6 + k * 2.1; s = 1 if k % 2 else -1; guirnalda((-3.3, y, 3.05), (3.3, y + 1.9 * s, 3.10), 15, .55, 0, (1, .56, .22), .026, 60, 4.2)
for x, y in ((-3.5, 4.2), (3.9, 6.9), (-4.1, 10.8), (4.2, 13.8), (-3.7, 17.8)): foco((x * .80, y - .5, .15), (x * 1.05, y + .5, 3.6), 240, (1, .62, .30), 62, .8, .06)
for y in (2.5, 6, 10, 14.5): area((0, y, 3.0), (0, y, 0), 26, (1, .60, .30), 2.6)
area((-.75, -.75, 1.75), (-.07, .08, .85), 5.0, (1, .80, .58), .35, brilla=False); area((3.5, 6, 4.5), (0, 2, .8), 60, LUNA, 1.6); punto_verde((1.02, 3.42, 2.665), .034, 60, .8)
camara((.045, -.560, 1.185), (.005, .62, .925), 28, (-.08, .09, .86), 3.5); rueda('vela')
