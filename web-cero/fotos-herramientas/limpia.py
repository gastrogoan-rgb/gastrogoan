"""TRAYECTORIA · quita los rótulos y botones pegados en las dos capturas del dueño (26/12) y deja solo la foto. La cara no se toca: solo se rellena donde había letras.
uso: limpia.py aeropuerto.webp hoy.webp lama_fp32.onnx salida/     (LaMa: huggingface.co/Carve/LaMa-ONNX, Apache 2.0)"""
import sys, numpy as np, cv2, onnxruntime as ort
A, B, MOD, S = sys.argv[1:5]
ses = ort.InferenceSession(MOD)
lee = lambda f: cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
def letras(i, m, caja, umbral, engorda, lleno=False):
    """marca lo claro de una caja (las letras) y le da margen; `lleno` = la caja entera"""
    x0, y0, x1, y1 = caja; r = i[y0:y1, x0:x1].astype(int)
    q = np.ones(r.shape[:2], bool) if lleno else r.min(2) > umbral
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (engorda * 2 + 1,) * 2); t = np.zeros_like(m); t[y0:y1, x0:x1] = q * 255
    m |= cv2.dilate(t, k)
def rellena(i, m, caja):
    """LaMa ve un cuadrado de 512; la ventana puede ser mayor (se encoge) porque detrás está desenfocado"""
    x0, y0, x1, y1 = caja; r, q = i[y0:y1, x0:x1], m[y0:y1, x0:x1]
    a = cv2.resize(r, (512, 512), interpolation=cv2.INTER_AREA).astype('float32') / 255; b = (cv2.resize(q, (512, 512), interpolation=cv2.INTER_NEAREST) > 0).astype('float32')
    o = ses.run(None, {'image': a.transpose(2, 0, 1)[None], 'mask': b[None, None]})[0][0].transpose(1, 2, 0)
    o = cv2.resize(np.clip(o, 0, 255).astype('uint8'), (x1 - x0, y1 - y0), interpolation=cv2.INTER_CUBIC).astype(float)
    p = cv2.GaussianBlur(q.astype('float32') / 255, (0, 0), 1.6)[..., None]; p = np.clip(p * 1.6, 0, 1)
    # el mismo grano que el resto de la foto
    g = np.random.default_rng(7).normal(0, 1.3, r.shape[:2])[..., None]
    i[y0:y1, x0:x1] = np.clip(r * (1 - p) + (o + g) * p, 0, 255).astype('uint8'); q[:] = 0
def guarda(i, f): cv2.imwrite(S + '/' + f, cv2.cvtColor(i, cv2.COLOR_RGB2BGR)); print(f, i.shape)
# «Y me fui fuera»: la mitad izquierda de la captura
i = lee(A)[0:890, 0:779].copy(); m = np.zeros(i.shape[:2], 'uint8')
letras(i, m, (16, 20, 88, 52), 0, 2, True); letras(i, m, (16, 765, 132, 866), 175, 6); letras(i, m, (148, 806, 356, 862), 105, 6); letras(i, m, (750, 802, 779, 868), 0, 2, True)
rellena(i, m, (0, 0, 256, 256)); rellena(i, m, (0, 634, 256, 890)); rellena(i, m, (120, 634, 376, 890)); rellena(i, m, (523, 634, 779, 890)); guarda(i, 'aeropuerto.png')
# «Hoy»: la captura entera
i = lee(B).copy(); m = np.zeros(i.shape[:2], 'uint8')
letras(i, m, (24, 28, 106, 66), 90, 5); letras(i, m, (26, 246, 536, 306), 95, 7); letras(i, m, (26, 335, 580, 445), 95, 8); letras(i, m, (26, 432, 530, 552), 95, 8); letras(i, m, (26, 545, 872, 672), 95, 8)
letras(i, m, (832, 612, 866, 646), 0, 2, True); letras(i, m, (24, 805, 256, 900), 95, 8); letras(i, m, (740, 836, 932, 902), 0, 3, True); letras(i, m, (1418, 814, 1672, 906), 150, 7); letras(i, m, (1652, 874, 1672, 904), 0, 2, True)
rellena(i, m, (700, 645, 996, 941)); rellena(i, m, (1360, 629, 1672, 941)); rellena(i, m, (0, 0, 230, 230)); rellena(i, m, (0, 110, 900, 941)); guarda(i, 'hoy.png')
