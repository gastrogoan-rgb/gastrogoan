# monta las tres fotos ampliadas conservando exactamente el color ya aprobado (la diferencia de etalonaje se suma, suavizada)
import numpy as np
from PIL import Image,ImageFilter
R='/home/user/gastrogoan/web-cero/img/';I='/tmp/claude-0/-home-user-gastrogoan/9f1abb2c-92fd-5a33-8aab-42cccc1d20dd/images/'
L=Image.LANCZOS;F=lambda i:np.asarray(i.convert('RGB'),np.float32)
def une(sr,orig,grad,S,mez,out,q,g=1.6):
    s=F(Image.open(sr).resize(S,L));o=Image.open(orig).convert('RGB').resize(S,L);gr=Image.open(grad).convert('RGB').resize(S,L)
    d=F(gr.filter(ImageFilter.GaussianBlur(3)))-F(o.filter(ImageFilter.GaussianBlur(3)))
    x=s*mez+F(o)*(1-mez)+d;x+=np.random.default_rng(7).normal(0,g,x.shape[:2])[...,None]
    im=Image.fromarray(x.clip(0,255).astype(np.uint8))
    if out:im.save(out,quality=q,method=6)
    return im
k=1.75
p=une('x82.png',I+'82.webp','g82.webp',(int(864*k),int(1152*k)),.72,None,0);p.save('p82.png')
W,H=int(1564*k),int(1152*k);v=Image.open(R+'p-trayectoria.webp').convert('RGB').resize((W,H),L)
x0=W-p.width;A=F(v);B=A.copy();B[:,x0:]=F(p)
m=np.zeros((H,W,1),np.float32);m[:,x0:]=np.clip((np.arange(p.width)-20)/90,0,1)[None,:,None]
o=Image.fromarray((A*(1-m)+B*m).clip(0,255).astype(np.uint8));o.save('p.png');o.save('p-trayectoria.webp',quality=80,method=6)
une('x91.png',I+'91.webp',R+'local.webp',(2400,1350),.75,'local.webp',78);une('x92.png',I+'92.webp',R+'truck.webp',(2400,1350),.75,'truck.webp',78)
