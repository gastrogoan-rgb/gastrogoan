# Las tres fotos de la entrada (dadas por el dueño el 26/12): asesoría, app y Le Petit Comité, en ese orden.
# A la de la tablet se le quita el aviso «Activar Windows», que estaba en la pantalla fotografiada.   uso: inicio.py asesoria.webp app.webp petit.webp
import sys,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
def limpia(im):
    a=np.asarray(im).astype(float);l=a.mean(2)
    def cruce(v,s):                                   # dónde pasa de claro a oscuro, con decimales
        for i in range(len(v)-1):
            if (v[i]-115)*(v[i+1]-115)<=0 and v[i]!=v[i+1]: return s+i+(115-v[i])/(v[i+1]-v[i])
    xs=[x for x in list(range(838,893,3))+[1008,1010,1012]];ys=[cruce(l[925:965,x],925) for x in xs]
    m1,b1=np.polyfit(xs,ys,1)                         # borde de abajo de la tarjeta «Gestión»
    yy=list(range(900,950,4))+list(range(985,1015,4));xx=[cruce(l[y,1022:1064],1022) for y in yy]
    m2,b2=np.polyfit(yy,xx,1)                         # borde derecho de la pantalla
    Y,X=np.mgrid[0:im.height,0:im.width]
    sua=lambda d:np.clip(d/1.5+.5,0,1)
    tarj=sua(m1*X+b1-Y);fuera=sua(X-(m2*Y+b2))
    q=(l>190)&(X>845)&(X<1030)&(Y>985)&(Y<1008);q|=(l>195)&(X>840)&(X<890)&(Y>948)&(Y<1000)
    A=np.stack([X[q],Y[q],np.ones(q.sum())],1);nuevo=a.copy()
    for c in range(3):
        k=np.linalg.lstsq(A,a[...,c][q],rcond=None)[0];blanco=k[0]*X+k[1]*Y+k[2]
        nuevo[...,c]=(blanco*(1-tarj)+[27,26,22][c]*tarj)*(1-fuera)+4*fuera
    nuevo+=np.random.default_rng(3).normal(0,.8,l.shape)[...,None]
    m=Image.new('L',im.size,0);d=ImageDraw.Draw(m);p=lambda *v:[(800+x/5,860+y/5) for x,y in v]
    d.polygon(p((480,362),(1018,410),(1030,500),(480,470)),fill=255);d.polygon(p((480,455),(1262,520),(1262,605),(480,535)),fill=255)
    m=np.asarray(m.filter(ImageFilter.GaussianBlur(1)))[...,None]/255.
    return Image.fromarray(np.clip(a*(1-m)+nuevo*m,0,255).astype('uint8'))
for n,f in zip(('e-asesoria','e-app','e-petit'),sys.argv[1:4]):
    im=Image.open(f).convert('RGB')
    if n=='e-app': im=limpia(im)
    im.resize((1100,1100),Image.LANCZOS).save(os.path.join(D,n+'.webp'),quality=84,method=6);print(n,os.path.getsize(os.path.join(D,n+'.webp'))//1024,'KB')
    if n=='e-app' and len(sys.argv)>4: im.crop((800,860,1090,1040)).resize((1450,900),Image.LANCZOS).save(sys.argv[4])
