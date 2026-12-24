"""Prepara las fotos de El Pase (ChatGPT, del dueño, 24/12). uso: pase.py carpeta_de_origen carpeta_de_salida
acero: se le quita la luz (se divide por su versión borrosa) para que las lámparas las ponga la página; platos: los tres al mismo círculo."""
import sys, numpy as np
from PIL import Image, ImageFilter
O,S=sys.argv[1],sys.argv[2]
def g(im,n,q,**k): im.save(f'{S}/{n}.webp',quality=q,method=6,**k); print(n,im.size,im.mode)
# acero: solo el dibujo del metal
a=Image.open(f'{O}/95.webp').convert('RGB').crop((44,34,1656,912)); L=np.asarray(a.convert('L')).astype(float)+4
def bor(x,r):
    p=np.pad(x,r*3,mode='reflect'); i=Image.fromarray(np.clip(p,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(i).astype(float)[r*3:-r*3,r*3:-r*3]+.5
d=L/bor(L,26); s=bor(np.clip(abs(d-1)*400,0,255),60)/400; d=1+(d-1)*np.clip(.085/np.maximum(s,.02),.4,2.0)
for (x,y,r) in ((1413,723,22),(1443,736,22),(960,583,26),(840,828,40)):  # manchas que cantan al repetirse: se tapan con acero de al lado
    yy,xx=np.mgrid[-r:r,-r:r]; k=np.clip((r-np.hypot(xx,yy))/(r*.45),0,1); y2=min(max(y,r),d.shape[0]-r); q=d[y2-r:y2+r,x-r-90:x+r-90]; d[y2-r:y2+r,x-r:x+r]=d[y2-r:y2+r,x-r:x+r]*(1-k)+q*k
g(Image.fromarray(np.clip(d*112,0,255).astype('uint8')).convert('RGB'),'acero',88)
# platos: del óvalo a un círculo igual para los tres
def oval(n):
    im=Image.open(f'{O}/{n}.webp').convert('RGBA'); m=np.asarray(im)[...,3]>128; ys,xs=np.nonzero(m); c=np.array([xs.mean(),ys.mean()]); C=np.cov(np.vstack([xs,ys])); return im,c,C
R=470; N=960
for n,nom,ref in((96,'plato0',96),(97,'plato1',97),(98,'plato2',97)):
    im=Image.open(f'{O}/{n}.webp').convert('RGBA'); _,c,C=oval(ref); w,v=np.linalg.eigh(C); M=v@np.diag(np.sqrt(w)*2/R)@v.T  # salida→entrada
    p=np.asarray(im).astype(float); p[...,:3]*=p[...,3:]/255; pm=Image.fromarray(np.clip(p,0,255).astype('uint8'),'RGBA')
    t=c-M@np.array([N/2,N/2]); q=pm.transform((N,N),Image.AFFINE,(M[0,0],M[0,1],t[0],M[1,0],M[1,1],t[1]),Image.BICUBIC)
    z=np.asarray(q).astype(float); al=np.maximum(z[...,3:],1)/255; z[...,:3]=np.clip(z[...,:3]/al,0,255); g(Image.fromarray(z.astype('uint8'),'RGBA'),nom,84)
    print('   ejes',np.sqrt(w)*2)
# manos y camarero
m=Image.open(f'{O}/99.webp').convert('RGBA'); print('manos',m.getbbox()); g(m.crop((90,0,1530,930)).resize((1300,840),Image.LANCZOS),'manos',84)
c=Image.open(f'{O}/100.webp').convert('RGBA'); p=np.asarray(c).copy(); p[:100,:,3]=0; c=Image.fromarray(p); g(c.crop((20,120,1004,1536)).resize((860,1238),Image.LANCZOS),'camarero',86)
# las dos mesas
g(Image.open(f'{O}/101.webp').convert('RGB'),'mesa7',80); g(Image.open(f'{O}/102.webp').convert('RGB'),'cierre',82)
