# MENTALIDAD · un montón de cacharros y una bombilla. La sombra es Marcos, escribiendo en la pared.
from atrezo import *
inicio(exposicion=.35, mundo=(.0010, .0010, .0011))
Yp = 2.2; B = Vector((-1.10, -.22, .902)); XS_, HS = .42, 2.32; C = (B.x + (XS_ - B.x) / ((2.2 - B.y) / (.42 - B.y)), .42); KS = (2.2 - B.y) / (C[1] - B.y)
mp = material_ph('plastered_wall_04', escala=2.6, satura=.15, claro=.95); masc = mascara([[('Donde otros', 'mano')], [('veían un plato,', 'mano')], [('yo veía', 'mano')], [('un negocio', 'mano')]], 'mentalidad', inter=.92)
ANT = 1.60; XT = 1.93; ZT = 1.80; pinta_texto(mp, masc, (XT, ZT - 2.2), ANT, (.97, .96, .90), emite=.035, gasta=.30)
pared = plano('pared', 14, 7, (0, Yp, 2.2), (90, 0, 0), mp); mesa = caja('mesa', (3.4, 1.55, .07), (-.75, -.02, .715), material_ph('dark_wood', escala=1.6, claro=.75, barniz=.15), .006)
sil = contorno('perfil', silueta('rodaje/datos/perfil.png', HS / KS)[0], .002, material('negro', (0, 0, 0), 1)); sil.location = (C[0], C[1], B.z + (.40 - B.z) / KS); sil.visible_camera = sil.visible_glossy = sil.visible_diffuse = sil.visible_transmission = False
Q = []; DX, DY = C[0] + .79, C[1] - .25
def pon(o): o.location.x += DX; o.location.y += DY; Q.append(o); return o
Z = .75; ac = acero(.20, (.62, .61, .58), 'Z', .8)
pon(objeto('brass_pot_01', (-.90, .26, Z), 20, alto=.22)); pon(pila_platos(7, (-.90, .26, Z + .222), .105)); pon(objeto('ceramic_pot', (-.72, .32, Z), 70, alto=.17)); pon(objeto('jug_01', (-.74, .30, Z + .17), 200, alto=.18)); pon(objeto('brass_pot_02', (-.86, .27, Z + .272), 65, alto=.095)); pon(coctelera((-.84, .27, Z + .30), .27, ac)); pon(objeto('wooden_bowl_02', (-.77, .28, Z + .36), 30, alto=.10))
pon(batidor((-.80, .27, Z + .36), (-6, 9, 20), .29, ac)); pon(cazo((-.70, .26, Z + .26), (0, 52, 0), .30, .036, ac)); pon(objeto('wooden_spoon', (-.62, .25, Z + .25), 0, 1, rot=(0, 62, 0), suelo=False)); pon(objeto('fish_knife', (-.64, .22, Z + .30), 10, 1, rot=(0, 78, 0), suelo=False)); pon(objeto('lemon', (-.52, .04, Z), 35, 1, rot=(90, 0, 0))); pon(copa((-1.03, .12, Z), 1, False)); pon(plato_lpc((-.26, -.46, Z), .13, True)); pon(cubierto((-.09, -.46, Z + .002), 0, 'tenedor'))
b0 = Vector((C[0] - .02, C[1], Z)); K = 1.32
for o in Q[:-2]: o.location = b0 + (o.location - b0) * K; o.scale = o.scale * K
# la bombilla, en su casquillo de porcelana
g = vacio('lampara', (B.x, B.y, Z)); torno('casquillo', [(0, 0), (.042, 0), (.044, .004), (.040, .016), (.024, .024), (.021, .046), (.0175, .050), (0, .050)], porcelana((.72, .70, .66)), 72).parent = g; b = objeto('lightbulb_01', (0, 0, .034), 0, alto=.185); b.parent = g; tubo('cable', [(.035, 0, .006), (.10, -.10, .004), (.22, -.20, .004), (.30, -.36, .004), (.34, -.62, .004)], .0032, material('cable', (.012, .012, .012), .6)).parent = g
fil = tubo('filamento', [(x_, 0, z_) for x_, z_ in ((-.017, -.020), (-.015, .012), (-.009, -.006), (-.003, .015), (.003, -.006), (.009, .015), (.015, -.004), (.017, -.020))], .00135, brillo((1, .62, .26), 90, 34)); fil.location = B; fil.visible_shadow = False; gl_ = torno('resplandor', [(.030 * math.sin(math.pi * k / 14), -.034 * math.cos(math.pi * k / 14)) for k in range(15)], brillo((1, .58, .24), 1.6, 1.1), 40, B); gl_.visible_shadow = False; gm_ = gl_.data.materials[0]; tr_ = gm_.node_tree.nodes.new('ShaderNodeBsdfTransparent'); mx_ = gm_.node_tree.nodes.new('ShaderNodeMixShader'); sa_ = next(n for n in gm_.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'); an_ = sa_.inputs[0].links[0].from_socket; lw_ = gm_.node_tree.nodes.new('ShaderNodeLayerWeight'); lw_.inputs[0].default_value = .5; gm_.node_tree.links.new(lw_.outputs['Facing'], mx_.inputs[0]); gm_.node_tree.links.new(an_, mx_.inputs[1]); gm_.node_tree.links.new(tr_.outputs[0], mx_.inputs[2]); gm_.node_tree.links.new(mx_.outputs[0], sa_.inputs[0])
for o in piezas(b): o.visible_shadow = False
L1 = punto_luz(B, 190, (1, .74, .48), .010); enlaza(L1, [pared], [sil]); L2 = punto_luz(B, 30, (1, .72, .44), .012); enlaza(L2, [mesa] + Q + [g], [mesa] + Q)
f = foco((-2.3, 2.0, 2.4), (-.8, .2, 1.1), 26, LUNA, 40, .8, .10); enlaza(f, Q + [mesa]); punto_verde((XT + ANT * (.5 - .012) - .295, Yp - .02, ZT - ANT * masc[2] * .5 + .128), .024, 24, .5)
if TOMA == 'luz': fil.hide_render = gl_.hide_render = True; b.hide_render = True;
if TOMA == 'luz': sil.visible_camera = True; sil.data.materials[0] = brillo((1, .05, .05), .25); camara(B, (C[0] + .02, C[1], 1.05), 26); rueda('neutro', exposicion=1.2)
else: camara((.14, -2.66, 1.33), (.14, 2.2, 1.585), 28.5, (-.6, .9, 1.0), 6.5, recta=True); rueda('vela', saturacion=.78, contraste=.55)
