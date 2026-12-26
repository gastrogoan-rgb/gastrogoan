"""EL LIBRO · la contraportada (27/12): la misma tela que la tapa, con el mensaje estampado. Una por idioma.
uso: contra.py img/libro/tapa.webp bc7.ttf bc6.ttf salida/     (Barlow Condensed, licencia OFL)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T, F7, F6, SAL = sys.argv[1:5]
TX = {'es': (('PARA LOS QUE', 'TAMPOCO', 'ENCAJAN.'), 'Para reírte, para que te pique un poco y para regalárselo a quien haya llevado un delantal.', 'ORIGEN: OTRO PLANETA'),
      'ca': (('PER ALS QUE', 'TAMPOC', 'ENCAIXEN.'), 'Per riure, perquè et piqui una mica i per regalar-lo a qui hagi portat un davantal.', 'ORIGEN: UN ALTRE PLANETA'),
      'en': (('FOR THOSE WHO', 'DON’T FIT IN', 'EITHER.'), 'For a laugh, for the odd sting, and to give to anyone who has ever worn an apron.', 'ORIGIN: ANOTHER PLANET')}
A = np.asarray(Image.open(T).convert('RGB'), np.float32); H, W, _ = A.shape
# tela limpia: la franja de la tapa que no lleva letras, en espejo; y la bisagra al otro lado, porque es la cara de atrás
b = A[850:1320]; n = b.shape[0]; t = np.concatenate([b, b[::-1]] * 4)[:H][:, ::-1].copy()
Y, X = np.mgrid[0:H, 0:W]; e = np.minimum(Y, H - 1 - Y); t *= ((.80 + .20 * np.clip(e / 7, 0, 1)) * (1.03 - .06 * Y / H))[..., None]
S = 3
def codigo(s):
    """Code 128 B de verdad: si lo lees con el móvil, pone SOCRAM"""
    P = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split()
    v = [104] + [ord(c) - 32 for c in s]; v.append((v[0] + sum(i * k for i, k in enumerate(v[1:], 1))) % 103); v.append(106)
    return [int(c) for k in v for c in P[k]]
for idi, (ti, tx, eti) in TX.items():
    m = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(m); X0, AN = 96, 880
    f = 260
    while max(d.textlength(l, font=ImageFont.truetype(F7, f)) for l in ti) > AN: f -= 1
    y = 118
    for l in ti: d.text((X0 * S - f * S * .04, y * S), l, font=ImageFont.truetype(F7, f * S), fill=255, anchor='la'); y += int(f * .93)
    g = 68; F = ImageFont.truetype(F6, g * S); L = ['']
    for w in tx.split():
        q = (L[-1] + ' ' + w).strip()
        if d.textlength(q, font=F) > AN * S: L.append(w)
        else: L[-1] = q
    y += 66
    for l in L: d.text((X0 * S, y * S), l, font=F, fill=255, anchor='la'); y += int(g * 1.17)
    print(idi, f, L, y)
    M = np.asarray(m.resize((W, H), Image.LANCZOS), np.float32) / 255
    sh = lambda k: np.roll(np.roll(M, k, 0), k, 1)
    C = t * (1 - (M * .90)[..., None]) + np.array([20, 21, 23], np.float32) * (M * .90)[..., None]
    C += (np.clip(sh(2) - M, 0, 1) * 30)[..., None]; C -= (np.clip(sh(-2) - M, 0, 1) * 26)[..., None]
    # la etiqueta de trazabilidad, de papel, como la de cualquier género que entra en una cocina
    w, h = 470, 250; x0, y0 = X0, H - 118 - h; E = Image.new('RGB', (w * S, h * S), (240, 236, 226)); d = ImageDraw.Draw(E)
    c = codigo('SOCRAM'); u = (w - 60) * S / sum(c); x = 30 * S
    for i, k in enumerate(c):
        if i % 2 == 0: d.rectangle((round(x), 28 * S, round(x + k * u) - 1, 152 * S), fill=(24, 24, 25))
        x += k * u
    q = 60
    while d.textlength(eti, font=ImageFont.truetype(F7, q)) > w - 60: q -= 1
    d.text((w * S / 2, 200 * S), eti, font=ImageFont.truetype(F7, q * S), fill=(24, 24, 25), anchor='mm')
    E = np.asarray(E.resize((w, h), Image.LANCZOS), np.float32); r = np.random.default_rng(3); E += r.normal(0, 2.4, (h, w))[..., None] + (t[y0:y0 + h, x0:x0 + w].mean(2) - 105)[..., None] * .16
    so = np.zeros((H, W), np.float32); so[y0 + 3:y0 + h + 5, x0 + 3:x0 + w + 5] = 1; so = np.asarray(Image.fromarray((so * 255).astype('u1')).filter(ImageFilter.GaussianBlur(5)), np.float32) / 255; C *= (1 - .42 * so)[..., None]
    C[y0:y0 + h, x0:x0 + w] = E; C[y0:y0 + 1, x0:x0 + w] += 10
    Image.fromarray(C.clip(0, 255).astype('u1')).save(f'{SAL}/contra-{idi}.webp', quality=76, method=6)
