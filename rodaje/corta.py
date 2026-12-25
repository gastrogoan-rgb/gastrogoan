"""CORTA · del máster de la película a lo que usa la web: un vídeo por capítulo (rodaje de escenas/sm.py → web-cero/cine/sm/).
  corta.py MASTER.mp4 QUADS.json pc|mo CARPETA [crf]
Cada capítulo empieza justo donde acaba la parada anterior: así, al tocar «adelante», la cámara sale de viaje hacia el siguiente."""
import json, os, subprocess, sys, glob
from concurrent.futures import ThreadPoolExecutor
M, Q, m, D = sys.argv[1:5]; crf = sys.argv[5] if len(sys.argv) > 5 else '25'; j = json.load(open(Q)); fps = j['fps']; P = j['paradas']; cap = [0] + [p[1] for p in P[:-1]]; fin = [*cap[1:], j['fin']]; os.makedirs(D, exist_ok=True)
for f in glob.glob('%s/%s-*.mp4' % (D, m)): os.remove(f)
def uno(k):
    a, b = round(cap[k] * fps), round(fin[k] * fps) + (1 if k == len(cap) - 1 else 0); o = '%s/%s-%02d.mp4' % (D, m, k)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', M, '-vf', 'trim=start_frame=%d:end_frame=%d,setpts=PTS-STARTPTS' % (a, b), '-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-tune', 'film', '-pix_fmt', 'yuv420p', '-g', '24', '-bf', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', o], check=True); return os.path.getsize(o)
with ThreadPoolExecutor(3) as ex: T = list(ex.map(uno, range(len(cap))))
print(m, len(cap), 'capítulos ·', ' '.join('%dK' % (t // 1024) for t in T), '· total %.1f MB' % (sum(T) / 1048576))
