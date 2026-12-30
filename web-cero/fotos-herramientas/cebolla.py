"""TRAYECTORIA · Grado medio: un cocinero cortando cebolla DE VERDAD (30/12). Antes era la foto del dueño movida con código y se notaba.
Pexels 4252283 (uso comercial, sin citar autor; no dar a entender que quien sale recomienda nada): 4096x2160 a 25 fps, 33 s.
Se coge el trozo en que ya está picando, en blanco y negro como toda la formación, y el final se funde con el principio.
uso: cebolla.py original.mp4 img/     sale: cebolla.mp4 (ancho), cebolla-mo.mp4 (de pie), cebolla.webm (repuesto) y bn-cebolla.webp, bn-cebolla-mo.webp"""
import subprocess as sp, sys
O, S = sys.argv[1:3]
A, D, V, F = 17.6, 13.4, 1.12, .5                                  # desde, cuánto, velocidad, fundido del bucle
def ff(*a): sp.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)
for m, rec, w, h in (('', 'crop=3060:1722:260:438', 1600, 900), ('-mo', 'crop=1216:2160:1040:0', 720, 1280)):
    t = D / V
    luz = "format=gray,curves=all='0/0 .18/.12 .55/.50 1/.92',vignette=angle=PI/5.4,format=yuv420p"
    fc = (f"[0:v]setpts=(PTS-STARTPTS)/{V},fps=25,{rec},scale={w}:{h}:flags=lanczos,setsar=1,{luz},split[x][y];"
          f"[x]trim=start={F},setpts=PTS-STARTPTS[p];[y]trim=duration={F},setpts=PTS-STARTPTS[q];[p][q]xfade=transition=fade:duration={F}:offset={t - 2 * F:.3f}[o]")
    T = f'{S}/cebolla{m}.tmp.mp4'
    ff('-ss', str(A), '-t', str(D), '-i', O, '-filter_complex', fc, '-map', '[o]', '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', T)
    ff('-i', T, '-an', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '28', '-maxrate', '1500k', '-bufsize', '3000k', '-preset', 'slow', '-tune', 'film', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{S}/cebolla{m}.mp4')
    ff('-i', T, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '76', f'{S}/bn-cebolla{m}.webp')
    if not m: ff('-i', T, '-an', '-vf', 'scale=960:-2', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1', '-cpu-used', '4', f'{S}/cebolla.webm')
