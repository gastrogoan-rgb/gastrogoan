#!/usr/bin/env python3
"""LE PETIT COMITÉ · los planos de vídeo (30/12). Pexels: uso comercial, sin citar autor; no dar a entender que quien sale recomienda nada.
Cada plano: se recorta el trozo bueno, a cámara lenta si se rodó a 50, mismo color en todos, y el final se funde con el principio para que el bucle no salte.
uso: python3 lpc-video.py <originales> <salida> [nombres]      originales: ID.mp4 de https://www.pexels.com/download/video/ID/
Sale: nombre.mp4 (1600×900), nombre-mo.mp4 (720×1280), nombre.webm (960×540, para quien no lee mp4) y nombre.webp / nombre-mo.webp (primer cuadro)"""
import os,subprocess as sp,sys
# nombre: id, desde, cuánto, velocidad, centro del recorte vertical (0-1), color propio
P={
'plato':('39453091',.10,5.6,.55,.36,''),
'flor':('39498946',1.35,3.6,.55,.47,'eq=brightness=-.05:saturation=.94'),
'mesa':('8279991',7.5,8.0,1,.52,'eq=brightness=-.05:contrast=1.06:saturation=.82'),
'eventos':('3196064',.2,6.6,1,.42,'eq=brightness=-.05:contrast=1.05:saturation=.86'),
'catas':('8764784',.2,7.6,1,.46,'colorbalance=rm=.04:bm=-.05,eq=contrast=1.05:brightness=-.02'),
'chef':('39498953',3.45,5.9,.62,.62,''),
'linea':('39498950',7.6,8.0,.8,.52,''),
'mercado':('2016738',0,3.7,1,.40,'eq=brightness=-.06:contrast=1.04:saturation=.84,colorbalance=rm=.03:bm=-.05'),
'prepara':('8625875',.2,5.2,1,.62,'eq=brightness=.02:contrast=1.06:saturation=1.05,colorbalance=rm=.05:bm=-.06:rs=.02:bs=-.02'),
'sirve':('5765844',0,3.7,1,.52,'eq=brightness=-.06:contrast=1.05:saturation=.90'),
'limpia':('5780549',10.7,3.9,1,.48,'eq=brightness=-.03:saturation=.80'),
'brindis':('8279995',.1,6.6,1,.46,'eq=brightness=-.05:contrast=1.05:saturation=.84'),
'luz':('39498943',.2,9.6,.8,.46,''),
'cena':('8279994',.1,9.0,1,.55,'eq=brightness=-.03:saturation=.88'),
}
TODO='curves=all=\'0/0 .22/.19 .75/.77 1/1\''            # negros un poco más hondos, igual en todos
def ff(*a):
    r=sp.run(['ffmpeg','-y','-loglevel','error',*a],capture_output=True,text=True)
    if r.returncode:sys.exit(' '.join(a)[-400:]+'\n'+r.stderr[-800:])
def plano(O,S,n):
    i,a,d,v,cx,co=P[n];F=.5;t=d/v
    for m,(w,h) in{'':(1600,900),'-mo':(720,1280) if n!='luz' else (900,1600)}.items():   # la mesa (luz) se rodó desde arriba: de pie se gira, y la tela queda arriba para el bordado
        gira='transpose=2,' if m and n=='luz' else 'crop=2720:1530:1120:250,' if n=='prepara' else ''
        rec=f"crop=w='min(iw,ih*{w}/{h})':h=ih:x='(iw-ow)*{cx}':y=0," if m else ''
        base=f"setpts=(PTS-STARTPTS)/{v},fps=25,{gira}{rec}scale={w}:{h}:flags=lanczos,setsar=1,"+(co+',' if co else '')+TODO+',format=yuv420p'
        # el último medio segundo se funde con el primero: el bucle no salta
        fc=f"[0:v]{base},split[x][y];[x]trim=start={F},setpts=PTS-STARTPTS[p];[y]trim=duration={F},setpts=PTS-STARTPTS[q];[p][q]xfade=transition=fade:duration={F}:offset={t-2*F:.3f}[o]"
        T=f'{S}/{n}{m}.tmp.mp4'
        ff('-ss',str(a),'-t',str(d),'-i',f'{O}/{i}.mp4','-filter_complex',fc,'-map','[o]','-an','-c:v','libx264','-crf','12','-preset','veryfast',T)
        ff('-i',T,'-an','-c:v','libx264','-profile:v','high','-crf','27','-maxrate','1800k' if not m else '1300k','-bufsize','3600k','-preset','slow','-tune','film','-pix_fmt','yuv420p','-movflags','+faststart',f'{S}/{n}{m}.mp4')
        ff('-i',T,'-frames:v','1','-c:v','libwebp','-quality','74',f'{S}/{n}{m}.webp')
        if not m:ff('-i',T,'-an','-vf','scale=960:-2','-c:v','libvpx-vp9','-crf','40','-b:v','0','-row-mt','1','-cpu-used','4',f'{S}/{n}.webm')
        os.remove(T)
if __name__=='__main__':
    O,S,*q=sys.argv[1:];os.makedirs(S,exist_ok=True)
    for n in q or P:plano(O,S,n);print(n,*[f"{os.path.getsize(f'{S}/{n}{e}')//1024}K" for e in('.mp4','-mo.mp4','.webm','.webp','-mo.webp')],flush=True)
