"""TRAYECTORIA · Grado medio: la foto del dueño cortando cebolla, puesta en marcha (un «cinemagraph»: bucle de 2,4 s).
La mano con el cuchillo va en su capa y corta de verdad (gira sobre la punta); detrás, lo que tapaba se rellena siguiendo la tabla;
la cebolla queda delante de la hoja. Al fondo, la sartén va y viene, salta algo de comida y sube el humo. No se añade nada a primer plano.
uso: cebolla.py foto.png salida-carpeta [alto=1080] [cuadros=60]   (foto.png puede venir ampliada: se mide sola)"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
E = sys.argv[1]; S = sys.argv[2]; ALTO = int(sys.argv[3]) if len(sys.argv) > 3 else 1080; N = int(sys.argv[4]) if len(sys.argv) > 4 else 60
SOLO = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else range(N)
os.makedirs(S, exist_ok=True)
K = ALTO / 756; W, H = round(1344 * K), ALTO                      # las medidas de abajo son las de la foto original, 1344 × 756
im = Image.open(E).convert('L').resize((W, H), Image.LANCZOS); A = np.asarray(im, np.float32)
YY, XX = np.mgrid[:H, :W].astype(np.float32); X, Y = XX / K, YY / K   # coordenadas de la foto
s = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
def masc(P, pluma=1.0, mete=0):
    q = 3; m = Image.new('L', (W * q, H * q)); ImageDraw.Draw(m).polygon([(x * K * q, y * K * q) for x, y in P], fill=255); m = m.resize((W, H), Image.BOX)
    if mete: m = m.filter(ImageFilter.GaussianBlur(mete * K)).point(lambda v: max(0, min(255, (v - 150) * 4)))
    return np.asarray(m.filter(ImageFilter.GaussianBlur(pluma * K * .55)), np.float32) / 255
def borra(a, r):                                                   # desenfoque de gauss
    r = max(.3, r * K); n = int(r * 3) + 1; g = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r)); g = (g / g.sum()).astype(np.float32); a = a.astype(np.float32)
    p = np.pad(a, ((n, n), (0, 0)), 'edge'); a = sum(k * p[i:i + H] for i, k in enumerate(g)); p = np.pad(a, ((0, 0), (n, n)), 'edge'); return sum(k * p[:, i:i + W] for i, k in enumerate(g))
def toma(a, sx, sy):                                               # muestreo suave en (sx, sy), en píxeles
    x = np.clip(sx, 0, W - 1.001); y = np.clip(sy, 0, H - 1.001); i = x.astype(np.int32); j = y.astype(np.int32); f = x - i; g = y - j
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g

# ── las piezas ──
MANO = [(-20, 266), (0, 266), (30, 240), (64, 206), (82, 193), (96, 189), (110, 195), (130, 206), (150, 217), (175, 228), (205, 235), (240, 246), (270, 256), (292, 264), (315, 274), (340, 285), (372, 299),
        (396, 312), (425, 321), (448, 334), (470, 347), (484, 356), (497, 374), (512, 393), (525, 411), (530, 420), (600, 431), (700, 446), (760, 456), (800, 467), (820, 476), (834, 483),
        (815, 489), (790, 496), (765, 501), (740, 505), (700, 508), (650, 510), (600, 509), (550, 505), (508, 501), (508, 481), (497, 485), (484, 493), (476, 491), (473, 479), (455, 483), (437, 487), (418, 486),
        (400, 481), (384, 476), (365, 478), (349, 477), (340, 468), (333, 456), (341, 449), (320, 446), (303, 445), (296, 450), (290, 457), (278, 446), (264, 434), (256, 420), (257, 410), (268, 402), (285, 399), (299, 398),
        (289, 384), (280, 371), (272, 366), (240, 361), (200, 356), (150, 349), (100, 341), (50, 333), (0, 323), (-20, 320)]
CEB = [(566, 540), (568, 526), (572, 512), (584, 507), (597, 507), (601, 498), (607, 487), (618, 478), (630, 471), (645, 466), (660, 464), (678, 465), (694, 469), (708, 475), (719, 484), (728, 495), (734, 507), (738, 524),
       (752, 520), (790, 522), (815, 536), (836, 552), (830, 566), (802, 580), (780, 595), (730, 606), (690, 600), (640, 592), (600, 588), (560, 582)]
mM = masc(MANO, 1.0, .9); mF = masc(CEB, 1.0)
mS = masc([(-20, 268), (0, 266), (30, 240), (64, 206), (82, 193), (96, 189), (104, 180), (100, 150), (-20, 90)], 1.0)   # la manga, por encima del brazo
gran = masc(MANO, 1.0) ; gran = (borra(gran, 3.2) > .02) | (mF > .02) & (Y < 512)

# ── lo que hay detrás: se rellena copiando a lo largo del canto de la tabla (hacia abajo y a la izquierda) ──
B = A.copy(); falta = gran.copy(); d = 0
while falta.any() and d < 900:
    d += 1; sx = np.clip(XX - d, 0, W - 1).astype(np.int32); sy = np.clip(YY + .41 * d, 0, H - 1).astype(np.int32)
    ok = falta & ~gran[sy, sx]; B[ok] = A[sy[ok], sx[ok]]; falta &= ~ok
# junto al lomo de la hoja, lo de detrás se toma de justo encima (si no, asoma un filo claro)
C = B.copy(); falta = gran.copy()
for d in range(1, int(8 * K)):
    sy = np.clip(YY - d, 0, H - 1).astype(np.int32); sx = XX.astype(np.int32); ok = falta & ~gran[sy, sx]; C[ok] = A[sy[ok], sx[ok]]; falta &= ~ok
cerca = gran & ~falta; B = np.where(cerca, C, B)
suav = borra(B, 1.6); B = np.where(gran, suav, B)

# ── el fondo: brazos, sartén y humo ──
zona = lambda x, y, rx, ry, b=.45: 1 - s((np.hypot((X - x) / rx, (Y - y) / ry) - (1 - b)) / b)
zSar = np.maximum(zona(1052, 252, 128, 58), .85 * zona(945, 238, 90, 30)); zBr = zona(1035, 165, 120, 78, .7); zOt = zona(1150, 165, 85, 62, .7); zCu = zona(960, 60, 170, 200, .8)
rng = np.random.default_rng(7)
def ruido(nx, ny):                                                 # manchas suaves que se repiten en vertical
    g = rng.random((ny, nx)).astype(np.float32); x = X / 1344 * (nx - 1); return lambda yy: (lambda j, f, i, h: (g[j % ny, i] * (1 - h) + g[j % ny, i + 1] * h) * (1 - f) + (g[(j + 1) % ny, i] * (1 - h) + g[(j + 1) % ny, i + 1] * h) * f)(np.floor(yy).astype(np.int32), s(yy - np.floor(yy)), np.minimum(x.astype(np.int32), nx - 2), s(x - np.floor(x)))
R1, R2 = ruido(46, 12), ruido(88, 24)
def humo(t):                                                       # t de 0 a 1, en bucle
    h = R1(Y / 46 + 12 * t * 1) * .62 + R2(Y / 24 + 24 * t * 1) * .38
    a = np.exp(-((X - (1066 + (235 - Y) * .16 + 9 * np.sin(Y / 34 + 2 * np.pi * t))) / (26 + (235 - Y).clip(0) * .22)) ** 2) * s((238 - Y) / 40) * s((Y + 60) / 150)
    c = np.exp(-((X - (1186 + (190 - Y) * .05)) / (22 + (190 - Y).clip(0) * .2)) ** 2) * s((192 - Y) / 40) * s((Y + 40) / 120) * .7
    return s((h - .34) / .42) * (a + c)
def salta(a, t):                                                   # lo que salta en la sartén, desenfocado como todo el fondo
    o = Image.new('L', (W, H)); d = ImageDraw.Draw(o)
    for i in range(9):
        p = (t * 2 + .055 * (i % 4) - .06 * (i > 4)) % 1; q = (p - .10) / .52
        if not 0 < q < 1: continue
        x = 1012 + 9.5 * i + (12 - i * 2.2) * q; y = 240 - 4 * (26 + (i * 7) % 17) * q * (1 - q); r = 2.4 + (i * 5 % 3) * .7
        d.ellipse([(x - r * 1.3) * K, (y - r) * K, (x + r * 1.3) * K, (y + r) * K], fill=150 + (i * 37) % 80)
    v = np.asarray(o.filter(ImageFilter.GaussianBlur(1.7 * K)), np.float32); return np.where(v > a, a + (v - a) * np.clip(v / 90, 0, 1), a)

# ── el corte: sube despacio, baja de golpe, apoya ──
FZ = [1, .86, 1.04, .9, .97]; CORTES = len(FZ)
def alza(t):
    c = (t % 1) * CORTES; i = int(c) % CORTES; f = c - int(c); a, b = FZ[i], FZ[i]
    if f < .56: g = (f / .56); g = g * g * (3 - 2 * g)
    elif f < .82: g = 1 - ((f - .56) / .26) ** 1.7
    else: g = 0
    return g * a
GRADOS = 6.4; PX, PY = 806, 493
def capa(t):                                                       # la mano, en el instante t: imagen y máscara
    a = np.radians(GRADOS * alza(t)); ca, sa = np.cos(a) - 1, np.sin(a); av = 3.2 * np.sin(2 * np.pi * t)
    # cuánto manda la mano en cada punto: entera del puño a la punta; el antebrazo acompaña cada vez menos hasta el codo
    def D(x, y):
        w = .16 + .84 * s((x - 20) / 330); dx, dy = x - PX, y - PY
        return w * (dx * ca - dy * sa + av), w * (dx * sa + dy * ca)
    x, y = X, Y
    for _ in range(7):
        ax, ay = D(x, y); x, y = X - ax, Y - ay
    return x * K, y * K
Mp = A * mM
def cuadro(t):
    # fondo en marcha (deformación suave, sin cortes: está desenfocado)
    w2 = 2 * np.pi; va = np.sin(w2 * 2 * t); sube = np.maximum(0, np.sin(w2 * 2 * t + .9)) ** 2
    dx = zSar * 8.5 * va + zBr * 4.6 * np.sin(w2 * 2 * t - .3) + zOt * 4.0 * np.sin(w2 * 3 * t + 1) + zCu * 1.8 * np.sin(w2 * t)
    dy = -zSar * 6.5 * sube + zBr * -3.6 * sube + zOt * 3.4 * np.sin(w2 * 6 * t) + zCu * 1.0 * np.sin(w2 * 2 * t + 1)
    # los dedos que sujetan: ceden un poco con cada golpe
    zd = zona(630, 372, 130, 120, .7); dy = dy + zd * (1.9 * (1 - alza(t))); dx = dx - zd * 1.6 * np.sin(w2 * t)
    F = toma(B, (X - dx) * K, (Y - dy) * K)
    f = salta(F, t); h = humo(t); f = f + (226 - f) * np.clip(h * .40, 0, .5)
    # la mano, con un poco de estela cuando baja rápido
    c = np.zeros_like(f); m = np.zeros_like(f)
    for k in np.linspace(-.24, .24, 7):
        sx, sy = capa(t + k / N); c += toma(Mp, sx, sy) / 7; m += toma(mM, sx, sy) / 7
    f = f * (1 - m) + c
    f = f * (1 - mS) + A * mS
    f = f * (1 - mF) + A * mF                                       # la cebolla, delante de la hoja
    return f
def luz(a):                                                        # el tono de Trayectoria: oscuro, con la luz en la tabla
    b = (a / 255) ** 1.22 * .80; b *= 1 - .52 * s((180 - Y) / 220) * s((X - 330) / 260) * (1 - .75 * s((X - 860) / 80)) ; b *= 1 - .34 * s((np.hypot((X - 700) / 820, (Y - 420) / 470) - .55) / .6)
    return ((17 / 255 + b * (1 - 17 / 255)) * 255).clip(0, 255)
for n in SOLO:
    Image.fromarray(luz(cuadro(n / N)).astype(np.uint8)).save(f'{S}/{n:03d}.png'); print(n, end=' ', flush=True)
