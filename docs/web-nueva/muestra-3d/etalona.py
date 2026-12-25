# Etalonaje de cine: halo de las luces, contraste, sombras frías y luces cálidas, viñeta y grano. uso: etalona.py entrada.png salida.png [escala]
import sys, numpy as np
from PIL import Image, ImageFilter
E, S = sys.argv[1], sys.argv[2]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 1
im = Image.open(E).convert('RGB')
if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]
# exposición y halo (solo lo muy brillante, en dos radios)
a = 1 - np.power(1 - np.clip(a, 0, 1), 1.42)
br = np.clip(a - .72, 0, 1) / .28; sal = a.copy()
for r, f in ((w * .008, .42), (w * .034, .34)):
    g = Image.fromarray((np.clip(br, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); g = np.asarray(g).astype(np.float32) / 255; sal = 1 - (1 - sal) * (1 - np.clip(g * f * np.array([1, .72, .42]), 0, 1))
a = sal
# curva en S y color partido
l = a.mean(2, keepdims=True); a = np.clip(a, 0, 1); a = a + (a * a * (3 - 2 * a) - a) * .55
som = np.array([-.010, .004, .012]) * (1 - l) ** 2; luc = np.array([.030, .008, -.026]) * l ** 1.4; a = a + som + luc
m = a.mean(2, keepdims=True); a = m + (a - m) * 1.12
yy, xx = np.mgrid[:h, :w]; d = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)); a = a * (1 - .30 * np.clip(d - .55, 0, 1) ** 1.6)[..., None]
rng = np.random.default_rng(7); g = rng.normal(0, 1, (h, w)).astype(np.float32); g = np.asarray(Image.fromarray(((g * 32 + 128).clip(0, 255)).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))).astype(np.float32); g = (g - 128) / 32
a = a + (g * .020 * (1 - .5 * l[..., 0]))[..., None]
Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(S)
