"""TRAYECTORIA · «Y me fui fuera» y «Hoy» (fotos del dueño, 26/12) ya limpias (limpia.py) y ampliadas (sr.py). Solo luz y grano: la cara es la de su foto, mezclada con el original para que no quede de plástico.
uso: hoy.py aero.png aeroX4.png hoy.png hoyX4.png img/"""
import sys, numpy as np
from PIL import Image
a, A, b, B, S = sys.argv[1:6]
F = lambda f, t: np.asarray(Image.open(f).convert('RGB').resize(t, Image.LANCZOS), float) / 255
def cara(t, cx, cy, rx, ry):
    yy, xx = np.mgrid[:t[1], :t[0]]; d = np.hypot((xx / t[0] - cx) / rx, (yy / t[1] - cy) / ry); return np.clip(1.6 - d, 0, 1)[..., None] ** .8
def saca(i, f, q=82):
    g = np.random.default_rng(3).normal(0, .0075, i.shape[:2])[..., None]; Image.fromarray(((i + g).clip(0, 1) * 255 + .5).astype('uint8')).save(S + '/' + f, quality=q, method=6); print(f, i.shape[1], i.shape[0])
def mezcla(o, x, t, c, m=.55):  # en la cara manda el original; fuera, la ampliada
    n, e = F(o, t), F(x, t); k = cara(t, *c) * m; return e * (1 - k) + n * k
t = (1400, 1600); i = mezcla(a, A, t, (.525, .32, .16, .16)); saca(i, 'c-aeropuerto.webp', 80)
t = (840, 960); i = mezcla(a, A, t, (.525, .32, .16, .16), .3); saca(i, 'c-aeropuerto-mo.webp', 80)
t = (2400, 1351); i = mezcla(b, B, t, (.70, .26, .10, .20)); saca(i, 'c-hoy.webp', 80)
g = (i * [.30, .59, .11]).sum(2, keepdims=True); saca(np.repeat(g ** 1.05, 3, 2), 'bn-hoy.webp', 74)
