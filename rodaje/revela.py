"""Revelado de cine. revela.py CRUDO.png SALIDA.png REVELADO ['{"exposicion":.2}']   (el crudo viene en 16 bits)"""
import sys, json, numpy as np, cv2
B = dict(exposicion=0., contraste=.45, halo=.38, halo_color=(1, .74, .46), umbral=.74, sombras=(0, 0, 0), luces=(0, 0, 0), saturacion=1.08, vineta=.26, grano=.016, calor=0., negros=.0, haces=None, bn=0., tinte=(1, 1, 1), nitidez=.35)
R = {
 'neutro': {},
 'vela': dict(sombras=(-.008, .003, .010), luces=(.030, .008, -.026), halo=.46, saturacion=1.10, grano=.018),
 'amanecer': dict(sombras=(-.012, .004, .022), luces=(.040, .014, -.030), halo=.52, halo_color=(1, .80, .52), umbral=.70, contraste=.40, grano=.016),
 'verde': dict(bn=.82, tinte=(.92, 1.02, .95), luces=(-.030, .030, .000), sombras=(0, .002, .001), contraste=.62, halo=.44, halo_color=(.72, 1, .80), vineta=.34, grano=.024),
 'luna': dict(sombras=(-.012, -.002, .020), luces=(.028, .010, -.018), saturacion=.94, halo=.40, contraste=.52, vineta=.34, grano=.026),
 'servicio': dict(sombras=(-.012, .000, .014), luces=(.034, .008, -.022), saturacion=1.12, halo=.50, halo_color=(1, .62, .30), contraste=.56, vineta=.30, grano=.018),
 'dia': dict(luces=(.012, .004, -.008), sombras=(-.004, .000, .008), halo=.26, contraste=.38, vineta=.16, grano=.011),
 'noche': dict(sombras=(-.010, .001, .020), luces=(.018, .008, -.010), saturacion=1.12, halo=.54, contraste=.50, vineta=.28, grano=.018)}
def revela(a, n, extra):
    p = {**B, **R[n], **extra}; h, w = a.shape[:2]; k = w / 1920
    a = np.clip(a * 2 ** p['exposicion'], 0, None); a = np.where(a > .8, .8 + (1 - np.exp(-(a - .8) / .2)) * .2, a)
    # halo: lo muy brillante se derrama en tres radios
    br = np.clip(np.clip(a, 0, 1) - p['umbral'], 0, 1) / (1 - p['umbral']); br = br * br * (3 - 2 * br); s = a; hc = np.array(p['halo_color'], np.float32)
    # el resplandor es del color de lo que brilla (un neón verde da halo verde), con un poco del tono de la escena
    M = br.max(-1, keepdims=True); mx = a.max(-1, keepdims=True) + 1e-4; cr = (a / mx) ** 1.7; br = M * (cr * (.45 + .55 * hc))
    for r, f in ((9, .46), (38, .34), (130, .22)): g = cv2.GaussianBlur(br, (0, 0), r * k); s = 1 - (1 - np.clip(s, 0, 1)) * (1 - np.clip(g * f * p['halo'] * 2.1, 0, 1))
    a = np.clip(s, 0, 1)
    if p['haces'] and p['haces'][2] > .01:   # rayos de luz desde un punto de la imagen (la puerta, el sol)
        X, Y, q = p['haces'][:3]; X *= w; Y *= h; z = cv2.resize(np.clip(a - .62, 0, 1) / .38, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); H2, W2 = z.shape[:2]
        for i in range(6): e = 1 - .30 * 2. ** -i; z = (z + cv2.warpAffine(z, np.float32([[1 / e, 0, X / 2 * (1 - 1 / e)], [0, 1 / e, Y / 2 * (1 - 1 / e)]]), (W2, H2), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)) * .5
        z = cv2.GaussianBlur(cv2.resize(z, (w, h), interpolation=cv2.INTER_LINEAR), (0, 0), 6 * k); a = 1 - (1 - a) * (1 - np.clip(z * q * np.array(p['halo_color'], np.float32), 0, .92))
    a = a + (a * a * (3 - 2 * a) - a) * p['contraste']
    l = (a @ np.array([.2126, .7152, .0722], np.float32))[..., None]; a = a + np.array(p['sombras'], np.float32) * (1 - l) ** 2 + (np.array(p['luces'], np.float32) + np.array([p['calor'], p['calor'] * .25, -p['calor']], np.float32)) * l ** 1.35
    l = (a @ np.array([.2126, .7152, .0722], np.float32))[..., None]; a = l + (a - l) * p['saturacion']; a = a * (1 - p['bn']) + l * np.array(p['tinte'], np.float32) * p['bn']
    a = p['negros'] + a * (1 - p['negros'])
    if p['nitidez']: a = a + (a - cv2.GaussianBlur(a, (0, 0), 1.3 * k)) * p['nitidez']
    y, x = np.mgrid[:h, :w].astype(np.float32); d = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2) * .92); a = a * (1 - p['vineta'] * np.clip(d - .48, 0, 1) ** 1.5)[..., None]
    if not p['grano']: return np.clip(a, 0, 1)
    g = np.random.default_rng(7).normal(0, 1, (h, w)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), max(.45, .85 * k)); g /= g.std(); a = a + (g * p['grano'] * (1 - .55 * np.clip(l[..., 0], 0, 1)))[..., None]
    return np.clip(a, 0, 1)
if __name__ == '__main__':
    im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED); f = 65535. if im.dtype == np.uint16 else 255.; a = im[..., :3][..., ::-1].astype(np.float32) / f
    a = revela(a, sys.argv[3] if len(sys.argv) > 3 else 'neutro', json.loads(sys.argv[4]) if len(sys.argv) > 4 else {})
    cv2.imwrite(sys.argv[2], (a[..., ::-1] * 255 + .5).astype(np.uint8))
