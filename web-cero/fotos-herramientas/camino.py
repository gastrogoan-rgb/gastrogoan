"""TRAYECTORIA · EL CAMINO (30/12): una carretera de verdad, filmada avanzando. Antes estaba dibujada, sobre fondo verde, y al dueño le pareció fea.
Pexels 7895574 (uso comercial, sin citar autor): 1920x1080 a 30 fps, 13,5 s.
1) se miden las dos rayas blancas en cada cuadro; 2) el suelo se endereza para que la carretera caiga siempre en el mismo sitio (así la web puede pintar encima);
3) se quitan las rayas amarillas del centro (las letras las pinta ruta.js); 4) se va más despacio: los cuadros que faltan se sacan moviendo el suelo, no fundiendo;
5) para el móvil, el mismo camino visto desde más alto. Las medidas que usa ruta.js (RTV): YH, R y Q.
uso: camino.py original.mp4 img/ [segundo de prueba]"""
import cv2, multiprocessing as mp, numpy as np, subprocess as sp, sys
O, S = sys.argv[1:3]; PR = float(sys.argv[3]) if len(sys.argv) > 3 else None
W, H, YH, XH, R, Q = 1920, 1080, 590., 960., 2.2, 515.             # horizonte, píxeles por media calzada y por píxel bajo el horizonte, distancia = Q / píxeles bajo el horizonte
V0, V1, FPS, DUR, FUN, K0 = 20.7, 3.2, 30, 14.6, .6, 6              # velocidad de la grabación y la de la web (medias calzadas por segundo)
c = cv2.VideoCapture(O); F = []
while len(F) < 175:
    ok, f = c.read()
    if not ok: break
    F.append(f)
def rayas(f):
    g = f.min(axis=2); r = []
    for l in (-1, 1):
        P = []
        for y in range(660, 1000, 10):
            x = np.where(g[y] > 150)[0]; x = x[x < 900] if l < 0 else x[x > 1020]
            if len(x) < 3: continue
            a = b = x.max() if l < 0 else x.min()
            while 0 < b + l < W - 1 and g[y, b + l] > 130: b += l
            if 3 <= abs(b - a) < 90: P.append((y, (a + b) / 2))
        P = np.array(P, float); A = np.polyfit(P[:, 0], P[:, 1], 1); e = np.abs(np.polyval(A, P[:, 0]) - P[:, 1]); P = P[e < np.median(e) * 3 + 1.5]; r.append(np.polyfit(P[:, 0], P[:, 1], 1))
    (b1, a1), (b2, a2) = r; y = (a2 - a1) / (b1 - b2); return a1 + b1 * y, y, b1, b2
M = np.array([rayas(f) for f in F]); q = np.hanning(15); q /= q.sum(); M = np.stack([np.convolve(np.pad(m, 7, 'edge'), q, 'valid') for m in M.T], 1)
yy, xx = np.mgrid[:H, :W].astype(np.float32); D = yy - YH; X = (xx - XH) / np.maximum(D, 1) / R; sue = D > 1.5
def cuadro(k, ds):                                                 # el cuadro k, enderezado y con el suelo movido ds hacia delante
    x0, y0, b1, b2 = M[k]; d = Q / (Q / np.maximum(D, .5) + ds); m = (b1 + b2) / 2; h = (b2 - b1) / 2
    def toma(Xq): return cv2.remap(F[k], np.where(sue, x0 + (Xq * h + m) * d, xx - XH + x0).astype(np.float32), np.where(sue, y0 + d, yy - YH + y0).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    a = toma(X); t = np.clip((.24 - np.abs(X)) / .05, 0, 1) * np.clip((D - 2) / 3, 0, 1); b = toma(np.where(X < 0, X - .30, X + .30)); return a * (1 - t[..., None]) + b * t[..., None]
def en(s):                                                         # el camino cuando se llevan recorridas s medias calzadas
    k = s / V0 * 30 + K0; i = int(k); f = k - i; f = f * f * (3 - 2 * f); u = V0 / 30
    d = Q / np.maximum(Q / np.maximum(D, .5) - (i + 1 - k) * u, 1e-3); xs = XH + X * R * d; v = np.clip((478 - d) / 60, 0, 1) * np.clip(np.minimum(xs + 10, W + 10 - xs) / 90, 0, 1); v = np.where(sue, v, 1)
    f = (f * v)[..., None]; return cuadro(i, (k - i) * u) * (1 - f) + cuadro(i + 1, (k - i - 1) * u) * f
MW, MH, MYH, KY = 720, 1280, 600., 2.98                            # de pie: el cielo igual y el suelo estirado (cámara más alta)
my, mx = np.mgrid[:MH, :MW].astype(np.float32); md = my - MYH; MX = ((mx - MW / 2) / 1.0167 + XH).astype(np.float32); MY = np.where(md > 0, YH + md / KY, YH + md / 1.0167).astype(np.float32)
def color(a):                                                      # al amanecer: menos azul, más hondo, las nubes sin quemar
    a = np.clip(a / 255, 0, 1); l = (a * [.114, .587, .299]).sum(2, keepdims=True); a = l + (a - l) * .50; a = a ** 1.20 * .87; a = a * (1 - .16 * a)
    a += (1 - l) * l * np.array([.030, .004, -.012]) + l ** 2 * np.array([-.055, -.012, .030]); return np.clip(a * 255, 0, 255).astype(np.uint8)
def saca(s): a = color(en(s)); return a, cv2.remap(a, MX, MY, cv2.INTER_CUBIC)
if PR is not None:
    for i in (0, .13): a, b = saca((PR + i) * V1); cv2.imwrite(f'{S}/p{i}.jpg', a); cv2.imwrite(f'{S}/pm{i}.jpg', b)
    sys.exit()
def tubo(n, w, h, an, br): return sp.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-vf', f'scale={an}:-2:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '27', '-maxrate', br, '-bufsize', '4000k', '-preset', 'medium', '-tune', 'film', '-movflags', '+faststart', f'{S}/{n}.mp4'], stdin=sp.PIPE)
A, B = tubo('camino', W, H, 1600, '2000k'), tubo('camino-mo', MW, MH, 720, '1500k'); n = int(DUR * FPS); nf = int(FUN * FPS)
def hace(i):                                                      # el cuadro i de la salida; el final se funde con el principio
    a, b = saca((i + nf) / FPS * V1)
    if i >= n - 2 * nf: t = (i - n + 2 * nf + 1) / nf; a2, b2 = saca((i - n + 2 * nf) / FPS * V1); a = cv2.addWeighted(a, 1 - t, a2, t, 0); b = cv2.addWeighted(b, 1 - t, b2, t, 0)
    return a, b
cv2.setNumThreads(1)
with mp.get_context('fork').Pool(4) as po:
    for i, (a, b) in enumerate(po.imap(hace, range(n - nf), 4)):
        if i == 0: cv2.imwrite(f'{S}/camino.webp', cv2.resize(a, (1600, 900), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 78]); cv2.imwrite(f'{S}/camino-mo.webp', b, [cv2.IMWRITE_WEBP_QUALITY, 76])
        A.stdin.write(a.tobytes()); B.stdin.write(b.tobytes())
for p in (A, B): p.stdin.close(); p.wait()
sp.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{S}/camino.mp4', '-vf', 'scale=960:-2', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1', '-cpu-used', '4', f'{S}/camino.webm'], check=True)
