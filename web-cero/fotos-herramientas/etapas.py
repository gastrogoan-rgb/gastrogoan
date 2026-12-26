"""TRAYECTORIA · las fotos del dueño del 26/12 (escandallo, lámparas, teoría y práctica): solo luz y recorte, nada retocado.
uso: etapas.py escandallo.png lamparas.png mitades.png img/"""
import sys, numpy as np
from PIL import Image
E, L, M, S = sys.argv[1:5]
s = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
def abre(f, an, modo='RGB', caja=None):
    i = Image.open(f).convert(modo)
    if caja: w, h = i.size; i = i.crop(tuple(round(v * (w if k % 2 == 0 else h)) for k, v in enumerate(caja)))
    return i.resize((an, round(an * i.height / i.width)), Image.LANCZOS)
def guarda(a, f, q=80): Image.fromarray((a * 255).clip(0, 255).astype('uint8')).convert('RGB').save(S + '/' + f, quality=q, method=6); print(f, a.shape[1], a.shape[0])
# Grado superior: dentro de la escalera, en blanco y negro como toda la formación
a = np.asarray(abre(E, 2000, 'L'), float) / 255; h, w = a.shape; yy, xx = np.mgrid[:h, :w]; xx = xx / w; yy = yy / h
b = a ** 1.18 * .74; b *= 1 - .45 * s((yy - .80) / .20); b *= 1 - .30 * s((.30 - xx) / .30); guarda(17 / 255 + b * (1 - 17 / 255), 'bn-escandallo.webp')
# un año con los mejores: la foto tal cual; la luz la ponen las lámparas en la web
a = np.asarray(abre(L, 2200), float) / 255; guarda(a, 'c-lamparas.webp', 80)
# la teoría y la práctica: entera (la diagonal es la suya) y, para el móvil, cada mitad por separado
a = np.asarray(abre(M, 2200), float) / 255; guarda(a, 'c-mitades.webp', 80)
a = np.asarray(abre(M, 900, 'RGB', (0, .10, .405, 1)), float) / 255; guarda(a, 'c-teoria-mo.webp', 78)
a = np.asarray(abre(M, 900, 'RGB', (.545, .06, 1, 1)), float) / 255; guarda(a, 'c-practica-mo.webp', 78)
