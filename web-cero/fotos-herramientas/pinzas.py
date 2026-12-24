"""Las manos del cocinero SIN la hierba que llevan las pinzas (ahí irá la letra que se ha caído). uso: pinzas.py 99.webp salida.webp [prueba.png]"""
import sys,numpy as np
from PIL import Image, ImageDraw, ImageFilter
im=Image.open(sys.argv[1]).convert('RGBA').crop((90,0,1530,930)); a=np.asarray(im).astype(float)
# todo lo que hay más abajo de esta diagonal, entre las dos manos, es hierba o punta: fuera
yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; corte=(xx-560)*.62+(yy-650)*.78  # avanza por la dirección de las pinzas
k=np.clip((corte-172)/4,0,1)*((xx>590)&(xx<775)&(yy>715)&(yy<915)); a[...,3]*=1-k
v=(a[...,1]>a[...,0]*1.03)&(xx>590)&(xx<775)&(yy>715)&(yy<915); v=np.asarray(Image.fromarray((v*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))>0; a[...,3]*=1-v*(corte>150)
im=Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA')
# las dos patas, acabadas en punta: mismo acero que lo que queda arriba
E=4; lienzo=Image.new('RGBA',(260*E,260*E),(0,0,0,0)); d=ImageDraw.Draw(lienzo); ox,oy=560,650
def pata(p0,p1,q,osc,cla):
    n=40
    for i in range(n):
        t0,t1=i/n,(i+1.4)/n; f=lambda A,B,t:((A[0]+(B[0]-A[0])*t-ox)*E,(A[1]+(B[1]-A[1])*t-oy)*E)
        m=lambda A,B:((A[0]+B[0])/2,(A[1]+B[1])/2); c0=m(p0,p1)
        d.polygon([f(p0,q,t0),f(c0,q,t0),f(c0,q,t1),f(p0,q,t1)],fill=osc); d.polygon([f(c0,q,t0),f(p1,q,t0),f(p1,q,t1),f(c0,q,t1)],fill=cla)
im2=Image.new('RGBA',im.size,(0,0,0,0))
# puntos medidos sobre la foto (recorte 1440×930): donde se cortan las patas y la punta común
pata((655,783),(668,779),(711,838),(98,91,82,255),(128,120,109,255))   # pata de la izquierda
pata((670,777),(683,770),(713,838),(52,48,40,255),(34,31,27,255))   # pata de la derecha
im2.alpha_composite(lienzo.resize((260,260),Image.LANCZOS),(ox,oy)); im2.alpha_composite(im)
o=im2.resize((1300,840),Image.LANCZOS); o.save(sys.argv[2],quality=86,method=6)
if len(sys.argv)>3: b=Image.new('RGBA',o.size,'white'); b.alpha_composite(o); b.crop((430,510,850,840)).resize((1260,990)).save(sys.argv[3])
