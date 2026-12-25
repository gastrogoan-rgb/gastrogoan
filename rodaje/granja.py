"""LA GRANJA · reparte el cálculo entre muchos ordenadores de GitHub Actions (gratis en un repositorio público).
Se le pide trabajo escribiendo rodaje/encargo.json y subiéndolo:
  {"id": "nombre", "trabajos": [
     {"escena": "petit", "calidad": "final"},                                            una foto
     {"escena": "app", "toma": "m", "calidad": "final", "env": {"GG_FRANJA": "0,.43"}},   con ajustes
     {"escena": "sm", "toma": "pc", "calidad": "video", "cuadros": [0, 2015], "trozo": 40, "paso": 1}]}   una película, a trozos
  granja.py reparte            → la lista de tandas para la matriz
  granja.py calcula '<tanda>'  → hace la suya y deja los ficheros en rodaje/salida/
"""
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
def reparte():
    e = json.load(open(D + '/encargo.json')); T = []
    for i, t in enumerate(e['trabajos']):
        if 'cuadros' in t:
            a, b = t['cuadros']; n = t.get('trozo', 40)
            for x in range(a, b + 1, n): T.append({**t, 'cuadros': [x, min(b, x + n - 1)], 'id': '%s_%s_%05d' % (t['escena'], t.get('toma', ''), x)})
        else: T.append({**t, 'id': '%s_%s%s' % (t['escena'], t.get('toma', ''), t.get('nombre', ''))})
    print(json.dumps(T, separators=(',', ':')))
def calcula(t):
    t = json.loads(t); o = D + '/salida'; os.makedirs(o, exist_ok=True); v = dict(os.environ, GG_CALIDAD=t.get('calidad', 'final'), GG_TOMA=t.get('toma', ''), GG_SALIDA='%s/%s.png' % (o, t['id']), PYTHONPATH=D, PYTHONWARNINGS='ignore', **{k: str(x) for k, x in t.get('env', {}).items()})
    if 'cuadros' in t: v['GG_CUADROS'] = '%d,%d,%d' % (*t['cuadros'], t.get('paso', 1)); v['GG_SALIDA'] = '%s/%s_%s.png' % (o, t['escena'], t.get('toma', ''))
    subprocess.run([sys.executable, D + '/letras.py'], env=v, check=True); r = subprocess.run([sys.executable, '%s/escenas/%s.py' % (D, t['escena'])], env=v, cwd=os.path.dirname(D))
    if not t.get('crudo'):
        for f in os.listdir(o):
            if f.endswith('_crudo.png'): os.remove(o + '/' + f)
    print('\n'.join(sorted(os.listdir(o))[:12]), len(os.listdir(o)), 'ficheros'); sys.exit(r.returncode)
if __name__ == '__main__': reparte() if sys.argv[1] == 'reparte' else calcula(sys.argv[2])
