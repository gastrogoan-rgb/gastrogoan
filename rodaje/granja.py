"""LA GRANJA · reparte el cálculo entre muchos ordenadores de GitHub Actions (gratis en un repositorio público).
Se le pide trabajo escribiendo rodaje/encargo.json y subiéndolo:
  {"id": "nombre", "trabajos": [
     {"escena": "petit", "calidad": "final"},                                            una foto
     {"escena": "app", "toma": "m", "calidad": "final", "env": {"GG_FRANJA": "0,.43"}},   con ajustes
     {"escena": "sm", "toma": "pc", "calidad": "video", "cuadros": [0, 2015], "trozo": 40, "paso": 1}]}   una película, a trozos
  granja.py reparte            → la lista de tandas para la matriz
  granja.py calcula '<tanda>'  → hace la suya y deja los ficheros en rodaje/salida/
"""
import json, math, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
def reparte():
    e = json.load(open(D + '/encargo.json')); T = []
    for i, t in enumerate(e['trabajos']):
        if 'cuadros' in t:
            if isinstance(t['cuadros'], str):   # lista de cuadros clave (GG_CLAVES de la escena): se parte a partes iguales
                N = len(json.load(open(D + '/' + t['cuadros']))); n = math.ceil(N / t.get('partes', 20))
                for x in range(0, N, n): T.append({**t, 'cuadros': '%s:%d:%d' % (t['cuadros'], x, min(N, x + n)), 'id': '%s_%s_%05d' % (t['escena'], t.get('toma', ''), x)})
                continue
            a, b = t['cuadros']; n = t.get('trozo', 40)
            for x in range(a, b + 1, n): T.append({**t, 'cuadros': [x, min(b, x + n - 1)], 'id': '%s_%s_%05d' % (t['escena'], t.get('toma', ''), x)})
        else: T.append({**t, 'id': '%s_%s%s' % (t['escena'], t.get('toma', ''), t.get('nombre', ''))})
    print(json.dumps(T, separators=(',', ':')))
def calcula(t):
    t = json.loads(t); o = D + '/salida'; os.makedirs(o, exist_ok=True); v = dict(os.environ, GG_CALIDAD=t.get('calidad', 'final'), GG_TOMA=t.get('toma', ''), GG_SALIDA='%s/%s.png' % (o, t['id']), PYTHONPATH=D, PYTHONWARNINGS='ignore', **{k: str(x) for k, x in t.get('env', {}).items()})
    if 'cuadros' in t: v['GG_CUADROS'] = t['cuadros'] if isinstance(t['cuadros'], str) else '%d,%d,%d' % (*t['cuadros'], t.get('paso', 1)); v['GG_SALIDA'] = '%s/%s_%s.png' % (o, t['escena'], t.get('toma', ''))
    subprocess.run([sys.executable, D + '/letras.py'], env=v, check=True); r = subprocess.run([sys.executable, '%s/escenas/%s.py' % (D, t['escena'])], env=v, cwd=os.path.dirname(D))
    if not t.get('crudo'):
        for f in os.listdir(o):
            if f.endswith('_crudo.png'): os.remove(o + '/' + f)
    print('\n'.join(sorted(os.listdir(o))[:12]), len(os.listdir(o)), 'ficheros'); sys.exit(r.returncode)
def monta(carpeta):
    """junta los cuadros de cada película; si falta uno de cada dos (planos lentos), lo inventa siguiendo el movimiento"""
    import re, cv2, numpy as np
    G = {}
    for r, _, fs in os.walk(carpeta):
        for f in fs:
            m = re.match(r'(.+)_(\d{5})\.jpg$', f)
            if m: G.setdefault(m[1], {})[int(m[2])] = r + '/' + f
    os.makedirs('pelicula', exist_ok=True); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    def flujos(a, b): ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b)); return dis.calc(ga, gb, None), dis.calc(gb, ga, None)
    def medio(a, b, F, u):
        """cuadro que falta entre a y b, a la distancia u (0-1): cada punto se mueve su parte del camino"""
        h, w = a.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); q = lambda i, f, k: cv2.remap(i, X - f[..., 0] * k, Y - f[..., 1] * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); return (q(a, F[0], u) * (1 - u) + q(b, F[1], 1 - u) * u + .5).clip(0, 255).astype(np.uint8)
    for n, F in G.items():
        k = sorted(F); pasos = [b - a for a, b in zip(k, k[1:])]; p = min(pasos) if pasos else 1; h, w = cv2.imread(F[k[0]]).shape[:2]
        for sal, ops in (('pelicula/%s_master.mp4' % n, ['-crf', '12', '-preset', 'medium']),):
            ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (w, h), '-r', '%g' % (24 / p), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', *ops, '-movflags', '+faststart', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', sal], stdin=subprocess.PIPE); ant = None
            for i, x in enumerate(k):
                im = cv2.imread(F[x])
                if ant is not None and pasos[i - 1] > p:
                    m = pasos[i - 1] // p; FL = flujos(ant, im)
                    if m > 8: print('¡FALTAN cuadros!', n, k[i - 1], x)
                    for z in range(1, m): ff.stdin.write(medio(ant, im, FL, z / m).tobytes())
                ff.stdin.write(im.tobytes()); ant = im
            ff.stdin.close(); ff.wait()
        print(n, len(k), 'cuadros', k[0], k[-1])
if __name__ == '__main__' and sys.argv[1] == 'monta': monta(sys.argv[2]); sys.exit()
if __name__ == '__main__': reparte() if sys.argv[1] == 'reparte' else calcula(sys.argv[2])
