# comprobación: hacia dónde mira cada asiento con giro 0 (la flecha roja apunta a -y, hacia la cámara)
from atrezo import *
inicio(exposicion=1.2, mundo=(.4, .4, .4)); plano('suelo', 8, 8, (0, 0, 0), (0, 0, 0), material('s', (.5, .5, .5), .8))
for i, n in enumerate(('painted_wooden_chair_01', 'dining_chair_02', 'bar_chair_round_01', 'metal_stool_03')): objeto(n, (-1.8 + i * 1.2, 0, 0), 0); caja('f', (.05, .8, .02), (-1.8 + i * 1.2, -.7, .01), brillo((1, .05, .02), 2), 0)
area((-2, -3, 4), (0, 0, 0), 200, BLANCA, 2); camara((1.6, -4.2, 2.6), (0, 0, .4), 40); rueda()
