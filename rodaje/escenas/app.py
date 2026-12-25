# APP · la misma barra a tres horas: 9:00, 14:30 y 00:30. Lo único que no cambia es la tablet.   TOMA: m (mañana) · d (servicio) · n (noche)
from atrezo import *
T = TOMA or 'n'; inicio(exposicion={'m': .15, 'd': .35, 'n': .75}[T], mundo={'m': (.05, .06, .075), 'd': (.012, .011, .010), 'n': (.0016, .0022, .0045)}[T])
Yw = 2.4; Zb = 1.06; ac = acero(.22, (.64, .63, .60), 'X', .9)
plano('pared', 9, 4, (0, Yw, 1.9), (90, 0, 0), material_ph('long_white_tiles', escala=1.05, tinte=(.20, .36, .26), barniz=.4)); plano('techo', 9, 6, (0, .5, 3.2), (180, 0, 0), material('techo', (.03, .03, .03), .9)); plano('suelo', 9, 6, (0, 1, 0), (0, 0, 0), material_ph('floor_tiles_06', claro=.5))
ro = material_ph('american_walnut_veneer', barniz=.35, claro=.9); caja('barra', (5.2, .74, .055), (0, -.30, Zb - .0275), ro, .008, seg=4); tubo('canto', [(-2.6, .065, Zb + .004), (2.6, .065, Zb + .004)], .007, laton(.2), suave=False); caja('mueble', (5.2, .55, .92), (0, 2.12, .46), ro, .004); caja('encimera', (5.2, .60, .04), (0, 2.10, .95), ac, .004)
# estantes con botellas
bo = None; r = random.Random(3)
for k, z in enumerate((1.42, 1.80)):
    caja('balda', (4.9, .22, .035), (0, Yw - .12, z), ro, .004); caja('led', (4.8, .008, .006), (0, Yw - .03, z + .024), brillo((1, .66, .34), 40 if T == 'n' else (16 if T == 'd' else .4), 6 if T != 'm' else .5), 0)
    for i in range(7):
        x = -2.02 + i * .68 + r.uniform(-.03, .03)
        if (k, i) in ((0, 3), (1, 1), (1, 5)):
            for j in range(4): copa((x - .16 + j * .105, Yw - .12, z + .018), .92, False)
        elif (k, i) in ((0, 6), (1, 3)): objeto('potted_plant_02' if k else 'potted_plant_04', (x, Yw - .12, z + .018), 40 * i, alto=.27 if k else .20)
        else:
            q = ['bordeaux', 'alsace', 'burgundy', 'champagne', 'bordeaux', 'burgundy']; r.shuffle(q)
            for j in range(r.choice((4, 5, 6))): objeto('wine_bottles_01', (x - .24 + j * .098 + r.uniform(-.008, .008), Yw - .12 + r.uniform(-.03, .02), z + .018), r.uniform(0, 360), .92, solo=q[j % 6])
# la cafetera
g = vacio('cafetera', (-1.05, 2.02, .97)); neg = material('negro', (.012, .012, .012), .35, Coat_Weight=.5); caja('cuerpo', (.78, .44, .30), (0, 0, .25), ac, .03, seg=5).parent = g; caja('base', (.80, .50, .10), (0, -.02, .06), ac, .02).parent = g; caja('frente', (.70, .012, .13), (0, -.225, .29), neg, .006).parent = g
for x in (-.19, .19): o = torno('grupo', [(0, 0), (.036, 0), (.036, .06), (.030, .075), (0, .075)], ac, 48, (x, -.255, .155)); o.parent = g; tubo('mango', [(x, -.29, .150), (x + .01, -.44, .130)], .013, neg).parent = g; copa_ = torno('taza', [(0, 0), (.020, 0), (.031, .020), (.034, .048), (.031, .048), (.027, .018), (0, .006)], porcelana(), 40, (x, -.26, .062)); copa_.parent = g
for x in (-.36, .36): tubo('vapor', [(x, -.22, .33), (x * 1.03, -.30, .30), (x * 1.02, -.32, .13)], .006, ac).parent = g
for i in range(12): torno('taza', [(0, 0), (.022, 0), (.034, .022), (.037, .052), (.034, .052), (.030, .020), (0, .006)], porcelana(), 32, (-.30 + (i % 6) * .118, -.06 + (i // 6) * .11, .402)).parent = g
objeto('CashRegister_01', (1.25, 2.02, .97), 0, alto=.46)
# el rótulo
W = 3.66; a1, a2 = trazos('Sabes lo que ganas ')[1], trazos('hoy.')[1]; al = W / (a1 + a2); pat = material('pata', (.6, .6, .58), .3, 1); ap = material('tubo apagado', (.80, .79, .74), .22, Coat_Weight=.6)
neon('Sabes lo que ganas ', al, (-W / 2, Yw, 2.185), {'m': ap, 'd': brillo((1, .66, .40), 5, 2.2), 'n': brillo((1, .60, .34), 15, 2.6)}[T], 'fina', alinea='LEFT', soporte=pat); neon('hoy.', al, (-W / 2 + a1 * al, Yw, 2.185), {'m': ap, 'd': brillo(VERDE_LUZ, 8, 1.5), 'n': brillo(VERDE_LUZ, 26, 1.9)}[T], 'fina', alinea='LEFT', soporte=pat)
# encima de la barra, cada hora lo suyo
tablet(os.environ.get('GG_PANTALLA', '/tmp/claude-0/b3d/ref/app/resultado.png'), (.02, -.40, Zb + .114), (74, 0, -4), .305, {'m': 1.0, 'd': .95, 'n': .62}[T], reflejo=.10); caja('soporte', (.17, .10, .008), (.03, -.36, Zb + .004), ac, .002); caja('pata', (.12, .006, .15), (.036, -.345, Zb + .07), ac, .002, rot=(-22, 0, -5))
def taza(x, y):
    p = porcelana(); torno('platillo', [(0, .002), (.030, .002), (.040, .006), (.070, .013), (.072, .015), (.068, .015), (.038, .009), (0, .006)], p, 96, (x, y, Zb)); torno('taza', [(0, .008), (.024, .008), (.028, .012), (.040, .036), (.0425, .062), (.0400, .062), (.0375, .036), (.025, .014), (0, .013)], p, 96, (x, y, Zb)); torno('cafe', [(.0392, .054), (0, .054)], material('cafe', (.10, .040, .012), .25), 64, (x, y, Zb)); tubo('asa', [(x + .040, y, Zb + .050), (x + .062, y, Zb + .050), (x + .060, y, Zb + .028), (x + .036, y, Zb + .026)], .0042, p)
if T == 'm': taza(-.33, -.44); pl = plato_lpc((-.50, -.27, Zb), .095); objeto('croissant', (-.50, -.27, Zb + .014), 35, alto=.055); vapor((-.33, -.44, Zb + .05), .20, .05, 26, 2)
if T == 'd': taza(-.33, -.44); copa((.33, -.34, Zb), .95, True, (.62, .40, .06)); plato_lpc((-.50, -.27, Zb), .11, True)
if T == 'n': copa((.335, -.42, Zb), 1.0, True); copa((.45, -.28, Zb), 1.0, False); vela((.50, -.44, Zb), .07, True, 1.3)
for x in (-1.3, 0, 1.3): punto_luz((x, .75, 2.75), {'m': .5, 'd': 26, 'n': 3.5}[T], CALIDO, .06, False)
# la luz de la calle, por el ventanal de la izquierda
if T != 'n':
    for z in (.9, 1.55, 2.2): caja('traviesa', (.05, 5, .05), (-3.3, -.4, z), neg, 0)
    for y in range(6): caja('montante', (.05, .05, 2.6), (-3.3, -2.6 + y * .95, 1.6), neg, 0)
if T == 'm': sol(24, -62, 7.5, (1, .80, .55), .7); area((-3.2, -.6, 1.9), (0, 1, 1.2), 190, DIA, 2.6)
if T == 'd': area((-3.2, -.6, 1.9), (0, 1, 1.2), 34, (1, .90, .78), 2.4); area((0, -.2, 2.9), (0, .4, 1), 34, (1, .74, .46), 2.0)
if T == 'n': area((-3.2, -.6, 2.0), (0, 1, 1.2), 16, LUNA, 2.0); area((0, 2.0, 2.5), (0, .2, 1.0), 16, (1, .55, .26), 3.0, .2, brilla=False); area((0, 1.2, 2.9), (0, 2.1, .9), 9, (1, .62, .34), 2.6, .5, brilla=False); area((.5, -1.2, 2.2), (.1, -.4, 1.1), 1.8, (1, .75, .5), .5, brilla=False)
punto_verde((1.62, 1.79, 1.09), .012, 30, .1)
camara((0, -1.34, 1.42), (0, Yw, 1.372), 26, (.03, -.40, 1.2), 7.5, recta=True); fr = os.environ.get('GG_FRANJA'); rueda({'m': 'dia', 'd': 'servicio', 'n': 'noche'}[T], franja=tuple(float(q) for q in fr.split(',')) if fr else None)
