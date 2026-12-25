from atrezo import *
inicio(exposicion=.6)
c = caja('chapa', (.9, .5, .03), (0, 0, -.015), acero(.26), .002); graba(c, texto('2012', 'gorda', .16, .006, None, (0, .03, 0), (0, 0, 0))); graba(c, frase([('sé lo que es ', 'fina'), ('levantar una persiana', 'gorda')], .035, .003, pos=(0, -.12, 0), rot=(0, 0, 0)))
objeto('brass_pot_01', (.27, .10, 0), 20, alto=.12); vapor((.27, .10, .10), .34, .07); caja('fondo', (4, .1, 3), (0, 2, 0), material('negro', (.01, .01, .01), .6))
area((-1.2, 1.2, .35), (0, 0, 0), 26, SOL, .3); foco((.6, .9, .7), (.27, .1, .2), 60, BLANCA, 40); camara((0, -.75, .42), (0, 0, .05), 40, (0, 0, 0), 8); rueda('amanecer')
