# EL LIBRO · el casco y el libro en la trastienda, de noche. En el visor sigue siendo verano: la playa y los espetos.
from atrezo import *
import numpy as np, cv2
inicio(exposicion=.55, mundo=(.0012, .0018, .0032))
def playa():
    # la foto del libro (playa, espetos), en color de atardecer y como panorama para el visor
    a = cv2.imread(REPO + '/web-cero/img/libro/p-espeto.webp', 0).astype(np.float32) / 255; a = a[60:1010]; h, w = a.shape; a = (a - a.min()) / (a.max() - a.min()); hz = int(.395 * h); X = int(w * 1.05)
    # los lados: el mismo mar y la misma arena, seguidos y borrosos (sin repetir a nadie)
    lado = lambda b, s: cv2.GaussianBlur(np.repeat(cv2.GaussianBlur(b, (0, 0), 9).mean(1, keepdims=True), X, 1) * (1 + .22 * cv2.GaussianBlur(np.random.default_rng(s).normal(0, 1, (h, X)).astype(np.float32), (0, 0), 22, sigmaY=3) * 12), (0, 0), 2)
    a = np.hstack([lado(a[:, :60], 1), a, lado(a[:, -60:], 2)]); m = np.ones_like(a)
    for u in (X, X + w): k = np.exp(-((np.arange(a.shape[1]) - u) / 26.) ** 2)[None]; a = a * (1 - k) + cv2.GaussianBlur(a, (0, 0), 24) * k
    H, W = a.shape; y, x = np.mgrid[:H, :W]
    P = np.array([0, .20, .42, .66, 1.]); C = np.array([(.006, .005, .010), (.13, .045, .030), (.62, .21, .07), (1, .52, .19), (1, .84, .56)]); c = np.stack([np.interp(a, P, C[:, i]) for i in range(3)], -1); ci = np.clip((hz - y) / hz, 0, 1)[..., None]; c = c * (1 - ci * .7) + (np.array([.20, .13, .26]) * (.35 + a[..., None])) * ci * .7
    g = lambda u, v, s, e=1: np.exp(-(((x - u) ** 2 + ((y - v) * e) ** 2) / (2 * s * s)))[..., None]; sx = X + w * .20; c = c + g(sx, hz - 26, 25) * np.array([9, 6.6, 3.4]) + g(sx, hz - 10, 230, 1.6) * np.array([1.25, .50, .13]) + g(X + w * .56, hz + H * .16, 46, 1.4) * np.array([3.2, 1.0, .16]); c *= (np.clip(np.minimum(x, W - x) / (X * .9), 0, 1) ** .55)[..., None]
    PW, PH = 3000, 1500; k = (86 / 360 * PW) / w; q = cv2.resize(c.astype(np.float32), (int(W * k), int(H * k)), interpolation=cv2.INTER_CUBIC); o = np.zeros((PH, PW, 3), np.float32); x0 = int(PW * (.75 - 25 / 360) - (X + w * .40) * k); y0 = int(PH * .5 - hz * k - PH * .012); yy = slice(max(0, y0), min(PH, y0 + q.shape[0])); xx = slice(max(0, x0), min(PW, x0 + q.shape[1])); o[yy, xx] = q[yy.start - y0:yy.stop - y0, xx.start - x0:xx.stop - x0]
    o = np.maximum(o, 0); n = max(0, y0) + 2; o[:n] = o[n:n + 1] * np.linspace(.30, 1, n)[:, None, None]; f = yy.stop - 2; o[f:] = o[f - 1:f] * np.linspace(1, .15, PH - f)[:, None, None]; r = CACHE + '/playa.hdr'; cv2.imwrite(r, o[..., ::-1]); return r
Z = .75; caja('mesa', (3.2, 1.5, .06), (0, .42, Z - .03), material_ph('dark_wood', escala=1.3, claro=.62, barniz=.25), .004)
cs = casco((-.165, .02, Z), 17); libro((.205, -.225, Z + .1095), (80, 0, -13), faja=[[('Para los que', 'fina')], [('tampoco encajan', 'gorda')]])
objeto('book_encyclopedia_set_01', (.56, .46, Z), 8, alto=.24); objeto('vintage_radio_transceiver', (-.72, .72, Z), 12, solo=None) if TOMA == 'radio' else None; objeto('vintage_oil_lamp', (.72, .40, Z), 0, alto=.40)
arena((-.13, -.02, Z), .86, .50, .017)
# cuarto: pared, estante y ventana con luna
plano('pared', 7, 4, (0, 2.3, 1.6), (90, 0, 0), material_ph('plastered_wall_03', escala=2.4, satura=.4, claro=.5)); caja('estante', (2.6, .26, .03), (.5, 2.14, 1.42), material_ph('dark_wood', escala=1.2, claro=.6), .003); objeto('decorative_book_set_01', (.35, 2.12, 1.435), 0, alto=.24); objeto('wooden_lantern_01', (1.35, 2.10, 1.435), 20, alto=.30)
for x in range(4): caja('listón', (.05, .05, 2.4), (-2.6, .2 + x * .5, 1.9), material('negro', (.01, .01, .01), .6), 0)
for z in range(4): caja('listón', (.05, 2.0, .05), (-2.6, .95, 1.0 + z * .6), material('negro', (.01, .01, .01), .6), 0)
area((-3.6, 1.4, 2.6), (0, .2, .95), 260, LUNA, 1.1); area((.9, 1.6, 2.2), (-.1, 0, .95), 20, LUNA, .5, brilla=False)
mundo_reflejado(playa(), 1.15); area((.75, -1.5, 1.7), (.10, 0, .90), 11, (1, .66, .40), .8, brilla=False); area((.35, -1.3, 1.9), (.22, -.22, .86), 5, (.86, .92, 1), .5, brilla=False); area((-.9, -1.2, .9), (.1, 0, .9), 2.4, (1, .66, .40), .4, brilla=False)
camara((.030, -1.36, 1.045), (.030, .0, .897), 52, (.06, -.17, .93), 6.3); rueda('luna', saturacion=1.12)
