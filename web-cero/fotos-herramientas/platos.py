"""EL PASE · los platos que mandó el dueño (25/12): cada uno, del óvalo de la foto al mismo círculo de los demás. uso: platos.py carpeta_de_origen carpeta_de_salida
La primera (103) venía con los cuadritos de «transparente» pintados: se le busca el borde al plato y se recorta."""
import sys, numpy as np
from PIL import Image
O,S=sys.argv[1],sys.argv[2]; R=470; N=960
def borde(p):
    """radio del plato en cada ángulo, desde fuera hacia dentro"""
    h,w=p.shape[:2]; c=(w*.5,h*.507); B=p[...,:3].min(2).astype(float); A=p[...,3]; opaca=A.min()>250; P=[]
    for a in np.linspace(0,2*np.pi,720,endpoint=False):
        r=np.arange(620,300,-1); x=(c[0]+np.cos(a)*r).round().astype(int); y=(c[1]+np.sin(a)*r).round().astype(int); ok=(x>=0)&(x<w)&(y>=0)&(y<h); x,y,r=x[ok],y[ok],r[ok]
        v=B[y,x]>221 if opaca else A[y,x]>128; n=14 if opaca else 3
        k=np.convolve(v.astype(int),np.ones(n,int),'valid')[:]>=n; i=np.argmax(k)
        if k.any(): P.append((c[0]+np.cos(a)*r[i],c[1]+np.sin(a)*r[i]))
    return np.array(P)
def elipse(P):
    """x²+Bxy+Cy²+Dx+Ey+F=0 por mínimos cuadrados, quitando lo que se sale (los mangos de los cubiertos)"""
    for _ in range(12):
        x,y=P.T; A=np.stack([x*y,y*y,x,y,np.ones_like(x)],1); s,*_=np.linalg.lstsq(A,-x*x,rcond=None); B,C,D,E,F=s
        Q=np.array([[1,B/2],[B/2,C]]); c=np.linalg.solve(2*Q,-np.array([D,E])); k=c@Q@c-F; w,v=np.linalg.eigh(Q/k); d=np.sqrt(np.einsum('ij,jk,ik->i',P-c,Q/k,P-c))-1
        m=abs(d)<max(.004,2.2*np.median(abs(d)));
        if m.all(): break
        P=P[m]
    return c,v@np.diag(1/np.sqrt(w))@v.T   # centro y matriz círculo unidad → óvalo
for n,nom,T in((103,'plato3',900),(104,'plato4',900),(105,'plato5',760),(106,'plato6',760),(107,'plato7',600),(108,'plato8',760)):   # T: tamaño, según lo grande que sale
    p=np.asarray(Image.open(f'{O}/{n}.webp').convert('RGBA')).astype(float); c,M=elipse(borde(p)); print(nom,'centro',c.round(1),'ejes',np.linalg.eigvalsh(M).round(1))
    if p[...,3].min()>250:
        yy,xx=np.mgrid[:p.shape[0],:p.shape[1]]; d=np.stack([xx-c[0],yy-c[1]],-1)@np.linalg.inv(M).T; r=np.hypot(d[...,0],d[...,1])*np.linalg.eigvalsh(M).mean(); p[...,3]=np.clip(np.linalg.eigvalsh(M).mean()-2.2-r+.5,0,1)*255
    M=M/R; p[...,:3]*=p[...,3:]/255; pm=Image.fromarray(np.clip(p,0,255).astype('uint8'),'RGBA'); t=c-M@np.array([N/2,N/2])
    q=pm.transform((N,N),Image.AFFINE,(M[0,0],M[0,1],t[0],M[1,0],M[1,1],t[1]),Image.BICUBIC); z=np.asarray(q).astype(float); al=np.maximum(z[...,3:],1)/255; z[...,:3]=np.clip(z[...,:3]/al,0,255)
    Image.fromarray(z.astype('uint8'),'RGBA').resize((T,T),Image.LANCZOS).save(f'{S}/{nom}.webp',quality=82,method=6)
