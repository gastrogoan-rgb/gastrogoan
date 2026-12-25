# ASESORÍA · EL PASE. La frase se lee en los tiques: a la izquierda, el caos; a la derecha, el orden.
from atrezo import *
inicio(exposicion=.5, mundo=(.0012, .0011, .0010))
T = [([('ENTRO', 4.1, 'b'), ('COMO UN', 3.0, 'b')], ('MESA 12', '21:47'), ['2 CROQUETAS', '1 RISOTTO *SIN SAL', '  FALTA EL PAN', '1 AGUA'], (-5.5, .62, -.004)),
     ([('CLIENTE', 2.95, 'b')], ('MESA 4', '21:52'), ['1 BRAVAS', '1 PULPO', '  «LLEVAN 40 MIN»', '2 CAÑAS'], (4.2, .55, -.008)), ([('MÁS.', 5.0, 'b')], ('BARRA', '21:58'), ['1 CAFÉ', '1 TARTA'], (-2.6, .35, -.003)),
     ([('NO ME', 4.1, 'b'), ('VOY', 5.6, 'b')], ('SEMANA 1', 'HECHO'), ['CARTA', 'ESCANDALLO', 'COMPRAS'], (0, .05, 0)), ([('HASTA', 4.1, 'b'), ('QUE SE', 3.4, 'b')], ('SEMANA 3', 'HECHO'), ['TURNOS', 'SALA', 'COCINA'], (0, .04, 0)), ([('NOTE.', 4.1, 'b')], ('DÍA 30', 'HECHO'), ['MISMA HOJA', 'OTRA NOTA'], (0, .03, 0))]
Zr = 1.600; w = .110; x = -.372
for i, (gr, cab, li, (inc, arr, dz)) in enumerate(T):
    L = [(cab[0], cab[1], 1.15), '-', .4] + gr + [.4, '-'] + [(q, 1.05) for q in li] + [.6]; ord_ = i >= 3; tique(L, 'pase%d' % i, (x + w / 2, -.004 - (0 if ord_ else .006 * (i + 1)), Zr - .004 + dz), w, (0 if ord_ else (5, -4, 3)[i]), .010 if ord_ else .020, inc, 0 if ord_ else .5, arr); x += w + (.0155 if ord_ or i == 2 else (.013, .010)[min(i, 1)])
ac = acero(.24, (.62, .61, .58), 'X', 1.1); caja('rail', (1.9, .026, .034), (0, .006, Zr + .012), ac, .004); caja('labio', (1.9, .010, .020), (0, -.030, Zr - .002), ac, .003); tubo('cristales', [(-.95, -.036, Zr - .009), (.95, -.036, Zr - .009)], .0030, cristal((.75, .9, .8)), suave=False)
# mostrador, platos y lámparas
Zm = 1.215; caja('mostrador', (3.4, .72, .04), (0, .62, Zm - .02), acero(.22, (.60, .59, .56), 'X', 1.2), .004); caja('repisa', (3.4, .05, .06), (0, .27, Zm - .02), ac, .004)
for i, xl in enumerate((-.62, -.02, .58, 1.18)): lampara_calor((xl, .56, 1.700), (30, 34, 40, 34)[i], .20, 1.4)
plato_lpc((.40, .52, Zm), .125); pila_platos(9, (.86, .66, Zm), .12); pila_platos(4, (-.74, .60, Zm), .12); objeto('brass_pan_01', (-.22, .60, Zm), 200, .9)
for q, xv in enumerate((-.24, .16, .42, -.55)): vapor((xv, .60 + .05 * (q % 2), Zm + .02), (.46, .40, .44, .50)[q], (.10, .08, .09, .11)[q], (34, 12, 26, 14)[q], q * 1.7 + 1.3)
# cocina al fondo
plano('azulejo', 7, 3.4, (0, 4.1, 1.7), (90, 0, 0), material_ph('long_white_tiles', escala=1.1, tinte=(.22, .40, .29))); caja('campana', (3.4, 1.0, .46), (-.2, 3.6, 2.25), acero(.3, veta='X'), .01); caja('fogones', (3.4, .8, .9), (-.2, 3.6, .55), acero(.32, (.35, .34, .33)), .01)
for i in range(4): area((-1.5 + i * .9, 3.4, 2.0), (-1.5 + i * .9, 3.4, 0), 9, (1, .80, .55), .35)
for i, xp in enumerate((-1.45, -.75, .15, .95)): objeto(('brass_pot_01', 'brass_pot_02', 'brass_pan_01', 'brass_pot_01')[i], (xp, 3.45, 1.0), 40 * i, 1.1); torno('fuego', [(0, 0), (.085, .004), (.07, .030), (0, .05)], brillo(((.2, .45, 1), (1, .42, .08), (1, .42, .08), (.2, .45, 1))[i], 30, 14), 20, (xp, 3.45, 1.0))
caja('balda', (3.6, .3, .03), (.2, 3.95, 1.72), ac, .003)
for i in range(7): objeto(('brass_pot_02', 'jug_01', 'brass_pot_01', 'metal_jug', 'ceramic_pot', 'brass_pan_01', 'pot_enamel_01')[i], (-1.4 + i * .5, 3.92, 1.735), 30 * i, .8 if i != 3 else .45)
area((.1, -1.3, 2.1), (0, 0, 1.5), 7.5, (1, .86, .70), .55); area((-1.4, -.5, 1.7), (-.2, 0, 1.5), 3.5, (1, .52, .26), .3); punto_verde((.402, -.030, Zr + .017), .0080, 26, .05); area((.2, .10, 2.3), (.0, .56, 1.75), 9, (1, .70, .45), .8, brilla=True)
camara((.02, -1.0, 1.545), (.02, 0, 1.515), 40, (0, 0, 1.52), 5.6); rueda('servicio')
