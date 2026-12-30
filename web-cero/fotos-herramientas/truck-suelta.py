"""TRAYECTORIA · la food truck recortada, para verla al final del camino (30/12). La misma foto (img/truck.webp, 2400x1350): solo se le quita el patio.
uso: truck-suelta.py truck.webp isnet.onnx salida-carpeta     sale truck-suelta.webp, MISMO encuadre que la foto (al llegar, una se funde con la otra sin que se mueva nada)"""
import cv2, numpy as np, onnxruntime as ort, sys
from PIL import Image
T, Mo, S = sys.argv[1:4]; im = Image.open(T).convert('RGB'); a = np.asarray(im); H, W = a.shape[:2]
s = ort.InferenceSession(Mo, providers=['CPUExecutionProvider']); x = np.asarray(im.resize((1024, 1024), Image.LANCZOS), np.float32) / 255 - .5
m = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; m = (m - m.min()) / (m.max() - m.min()); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_CUBIC)
g = np.full((H, W), cv2.GC_BGD, np.uint8); g[m > .10] = cv2.GC_PR_BGD; g[m > .5] = cv2.GC_PR_FGD; g[cv2.erode((m > .93).astype(np.uint8), np.ones((13, 13))) > 0] = cv2.GC_FGD
cv2.imwrite(S + '/m0.png', (m * 255).clip(0, 255).astype(np.uint8))
b = cv2.cvtColor(a, cv2.COLOR_RGB2BGR); cv2.grabCut(b, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
r = np.where((g == 1) | (g == 3), 1, 0).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(r); r = (l == 1 + st[1:, 4].argmax()).astype(np.uint8)
inv = 1 - r; n, l, st, _ = cv2.connectedComponentsWithStats(inv); [r.__setitem__(l == i, 1) for i in range(1, n) if st[i, 4] < 2500]
# la pared de acero de dentro es suya; por la ventana del fondo se tiene que ver lo que haya detrás. Las ruedas, redondas
r[345:680, 1222:1703] = 1; [cv2.ellipse(r, c, e, 0, 0, 360, 1, -1) for c, e in (((1469, 1103), (121, 134)), ((1724, 1081), (110, 123)), ((471, 1218), (44, 45)))]
al = cv2.GaussianBlur(cv2.erode(r, np.ones((3, 3))).astype(np.float32), (0, 0), 1.1); cv2.imwrite(S + '/m1.png', (al * 255).astype(np.uint8))
so = np.zeros((H, W), np.float32); [cv2.ellipse(so, c, e, 0, 0, 360, v, -1) for c, e, v in (((1290, 1195), (720, 42), .55), ((1470, 1228), (150, 20), .9), ((1725, 1196), (140, 20), .9), ((472, 1258), (62, 9), .8))]   # la sombra que la apoya en el suelo
so = cv2.GaussianBlur(so, (0, 0), 16); A2 = al + so * (1 - al); C = a * (al / np.maximum(A2, 1e-3))[..., None]; p = np.dstack([C, A2 * 255]).clip(0, 255).astype(np.uint8); Image.fromarray(p).resize((2000, 1125), Image.LANCZOS).save(S + '/truck-suelta.webp', quality=82, method=6)
f = C * A2[..., None] + np.array([90, 86, 80]) * (1 - A2[..., None]); Image.fromarray(f.astype(np.uint8)).resize((1600, 900)).save(S + '/ver.jpg')
