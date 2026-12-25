"""LE PETIT COMITÉ · prepara las fotos del dueño (25/12). uso: lpc.py carpeta_de_origen carpeta_de_salida
sobre: las dos fotos a la misma medida (1200×650) y en piezas (dentro, delantero y solapa) para poder abrirlo y sacar la tarjeta de verdad; vela: la llama aparte, para que se mueva; platos: al mismo círculo."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
O,S=sys.argv[1],sys.argv[2]; W,H=1200,650
sys.argv=['x',O,S]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'platos.py')).read().split('for n,nom,T in')[0]; exec(src.split('O,S=')[0].split('"""')[-1]); exec('def borde'+src.split('def borde')[1])
def rgba(f): return np.asarray(Image.open(f'{O}/{f}').convert('RGBA')).astype(float)
def g(a,n,q=86,t=None):
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA') if not isinstance(a,Image.Image) else a
    if t: im=im.resize(t,Image.LANCZOS)
    im.save(f'{S}/{n}.webp',quality=q,method=6); print(n,im.size,os.path.getsize(f'{S}/{n}.webp')//1024,'KB')
def pega(p,box,t):
    """recorta una caja y la lleva a su tamaño, con el color multiplicado por la transparencia"""
    q=p.copy(); q[...,:3]*=q[...,3:]/255; im=Image.fromarray(np.clip(q,0,255).astype('uint8'),'RGBA').crop(box).resize(t,Image.LANCZOS); z=np.asarray(im).astype(float); al=np.maximum(z[...,3:],1)/255; z[...,:3]=np.clip(z[...,:3]/al,0,255); return z
def mas(pts,t,k=4):
    m=Image.new('L',(t[0]*k,t[1]*k),0); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in pts],fill=255); return np.asarray(m.resize(t,Image.LANCZOS)).astype(float)
def circulo(f,n,T=960,R=.4896):
    p=rgba(f); h,w=p.shape[:2]
    if w>h*1.1: d=(w-h)//2; p=p[:,d:d+h]; q=np.zeros((1254,1254,4)); e=(1254-h)//2; q[e:e+h,e:e+h]=p; p=q
    al=p[...,3]>128; ys,xs=np.nonzero(al); c0=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; P=[]
    for a in np.linspace(0,2*np.pi,900,endpoint=False):
        r=np.arange(640,300,-.5); x=np.clip((c0[0]+np.cos(a)*r).round().astype(int),0,p.shape[1]-1); y=np.clip((c0[1]+np.sin(a)*r).round().astype(int),0,p.shape[0]-1); i=np.argmax(al[y,x]); P.append((c0[0]+np.cos(a)*r[i],c0[1]+np.sin(a)*r[i]))
    c,M=elipse(np.array(P)); print('  ',n,'ejes',np.linalg.eigvalsh(M).round(1)); M=M/(T*R); p[...,:3]*=p[...,3:]/255; t=c-M@np.array([T/2,T/2])
    q=Image.fromarray(np.clip(p,0,255).astype('uint8'),'RGBA').transform((T,T),Image.AFFINE,(M[0,0],M[0,1],t[0],M[1,0],M[1,1],t[1]),Image.BICUBIC); z=np.asarray(q).astype(float); a=np.maximum(z[...,3:],1)/255; z[...,:3]=np.clip(z[...,:3]/a,0,255); g(z,n,86)
if os.path.exists(f'{O}/01-plato.webp'): circulo('01-plato.webp','plato')
if os.path.exists(f'{O}/08-tartar.webp'): circulo('08-tartar.webp','m-tartar',900)
# ── sobre cerrado
c=rgba('02-sobre.webp'); ys,xs=np.nonzero(c[...,3]>128); bx=(xs.min()+1,ys.min()+1,xs.max(),ys.max()); print('cerrado',bx); C=pega(c,bx,(W,H))
sx=W/(bx[2]-bx[0]); sy=H/(bx[3]-bx[1]); f=lambda L:[((x-bx[0])*sx,(y-bx[1])*sy) for x,y in L]
iz=[(112,195),(121,214),(133,241),(143,264),(150,276),(160,286),(172,293)]; pu=[(738,607),(750,613),(770,616),(790,613),(804,607)]; sol=f(iz+pu+[(1538-x,y) for x,y in iz[::-1]])
F=C[:int((620-bx[1])*sy)].copy(); F[...,3]=np.minimum(F[...,3],mas(sol,(W,F.shape[0])))
# ── sobre abierto: venía con los cuadritos de «transparente» pintados; se recorta por su dibujo, que son rectas
a=rgba('03-abierto.webp'); izq=[(190,1000),(190,345),(196,323),(206,306),(222,292),(240,283),(735,29),(752,23)]; con=izq+[(766,21),(778,23),(794,30),(1296,286),(1314,293),(1331,307),(1341,324),(1347,345),(1347,1000)]; a[...,3]=mas(con,(1536,1024))
x0,x1,yt,yb,y1=190,1347,21,346,1000; k=W/(x1-x0); hs=round((yb-yt)*k*.98); B=pega(a,(x0,yb,x1,y1),(W,H)); A=pega(a,(x0,yt,x1,yb),(W,hs))
v=nd.gaussian_filter(B[...,1]-B[...,0],1.2)>4; lb,n=nd.label(v); v=lb==1+np.argmax(nd.sum(v,lb,range(1,n+1))); bo=np.array([ (np.nonzero(v[:,x])[0].max()+3 if v[:,x].any() else 0) for x in range(W)],float); q=nd.median_filter(bo,15); q=nd.gaussian_filter1d(q,7)   # borde de la boca, limpio
D=np.zeros((hs+H,W,4)); D[:hs]=A; D[hs:]=B; g(D,'dentro',86); yy=np.mgrid[:H,:W][0]; Bq=B.copy(); Bq[...,3]*=np.clip(yy-q[None,:]+.5,0,1); g(Bq,'delantero',88); print('solapa abierta',hs,'boca',q.max())
# el cerrado, del mismo tono que el abierto
to=B[430:620,300:900,:3].mean((0,1))/C[430:620,300:900,:3].mean((0,1)); print('tono',to.round(3)); C[...,:3]*=to; F[...,:3]*=to; g(C,'sobre',88); g(F,'solapa',88)
# ── lacre
l=rgba('04-lacre.webp'); ys,xs=np.nonzero(l[...,3]>128); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; r=max(xs.max()-xs.min(),ys.max()-ys.min())/2+6; g(pega(l,(int(cx-r),int(cy-r),int(cx+r),int(cy+r)),(520,520)),'lacre',88)
# ── vela y llama
v=rgba('05-vela.png'); ys,xs=np.nonzero(v[...,3]>128); print('vela',xs.min(),ys.min(),xs.max(),ys.max()); bx=(xs.min()-2,0,xs.max()+2,ys.max()+2); h=1300; w=round(h*(bx[2]-bx[0])/(bx[3]-bx[1])); V=pega(v,bx,(w,h)); e=h/(bx[3]-bx[1]); print('escala',e,'ancho',w)
yy,xx=np.mgrid[:h,:w]; lu=V[...,:3].mean(2); corte=208*e; ll=V.copy(); ll[...,3]*=np.clip((corte-yy)/7,0,1); caja=(int((470-bx[0])*e),0,int((566-bx[0])*e),int(corte+8)); g(Image.fromarray(np.clip(ll,0,255).astype('uint8'),'RGBA').crop(caja),'llama',90); print('llama en',caja); V[...,3]*=np.clip((yy-corte+16*e)/6,0,1)*np.where((yy<corte)&(lu>120),0,1); g(V,'vela',86)
# ── los demás (25/12, tarde)
def redondo(f,n,T=900):
    """lo que no lleva plato: centrado en su cuadro, sin deformar"""
    p=rgba(f); ys,xs=np.nonzero(p[...,3]>90); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; r=max(xs.max()-xs.min(),ys.max()-ys.min())/2+4; q=np.zeros((p.shape[0]+800,p.shape[1]+800,4)); q[400:400+p.shape[0],400:400+p.shape[1]]=p; g(pega(q,(int(cx-r)+400,int(cy-r)+400,int(cx+r)+400,int(cy+r)+400),(T,T)),n,84)
for f,n in(('10-brasa','m-brasa'),('11-boda','m-boda'),('15-dia','m-dia')): circulo(f+'.webp',n,900)
for f,n in(('09-arroz','m-arroz'),('13-quesos','m-quesos'),('12-vinos','m-vinos'),('14-semana','m-semana')): redondo(f+'.webp',n,960 if n in('m-arroz','m-semana') else 900)
z=rgba('07-cazo.webp'); ys,xs=np.nonzero(z[...,3]>128); print('cazo',xs.min(),ys.min(),xs.max(),ys.max()); g(pega(z,(370,0,1536,1014),(1100,round(1100*1014/1166))),'cazo',86)
# la copa: el cristal deja ver lo de detrás (venía con un velo blanco)
c=rgba('06-copa.webp'); lu=c[...,:3].min(2); t=c[...,3]/255; k=np.clip((lu-150)/70,0,1); c[...,3]=255*(t*(1-k)+(t**2.4*.80)*k); ys,xs=np.nonzero(c[...,3]>30); bx=(int(xs.min())-2,int(ys.min())-2,int(xs.max())+3,int(ys.max())+3); h=1240; g(pega(c,bx,(round(h*(bx[2]-bx[0])/(bx[3]-bx[1])),h)),'copa',88)
