#!/usr/bin/env python3
"""LE PETIT COMITÉ · la frase bordada en el mantel (30/12). Punto de satén: los hilos cruzan cada trazo y la luz les da de lado. Sale sobre blanco: se pone con «multiply» y la tela y sus sombras se ven debajo.
uso: python3 bordado.py <carpeta de letras-*.png> <salida> [nombre]"""
import sys,glob,os,numpy as np,cv2
I,S=sys.argv[1:3]
def cose(f,o):
    g=cv2.imread(f,0).astype(np.float32)/255;M=1-g;h,w=M.shape;rn=np.random.default_rng(7)
    # hacia dónde va el trazo (tensor de la forma, suavizado): los hilos van de lado a lado, un poco caídos
    B=cv2.GaussianBlur(M,(0,0),4);gx=cv2.Sobel(B,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(B,cv2.CV_32F,0,1,ksize=3)
    a=cv2.GaussianBlur(gx*gx-gy*gy,(0,0),11);b=cv2.GaussianBlur(2*gx*gy,(0,0),11);an=.5*np.arctan2(b,a)+.30
    dx,dy=np.cos(an).astype(np.float32),np.sin(an).astype(np.float32);X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    # hebras: ruido estirado a lo largo del hilo
    n=rn.random((h,w)).astype(np.float32);n=cv2.GaussianBlur(n,(0,0),.95);A=n.copy();c=1
    for s in(1,-1):
        x,y=X.copy(),Y.copy();ux,uy=dx,dy
        for _ in range(26):
            x=x+s*ux*1.5;y=y+s*uy*1.5;vx=cv2.remap(dx,x,y,cv2.INTER_LINEAR);vy=cv2.remap(dy,x,y,cv2.INTER_LINEAR);k=np.sign(vx*ux+vy*uy);k[k==0]=1;ux,uy=vx*k,vy*k;A+=cv2.remap(n,x,y,cv2.INTER_LINEAR);c+=1
    A/=c;H=(A-cv2.GaussianBlur(A,(0,0),9));H/=H[M>.5].std();H=np.clip(H,-2.4,2.4)
    # el borde no es de imprenta: cada hebra llega un poco más o un poco menos
    D=cv2.distanceTransform((M>.5).astype(np.uint8),cv2.DIST_L2,5)-cv2.distanceTransform((M<=.5).astype(np.uint8),cv2.DIST_L2,5);m=np.clip((D+H*.95+.6)/1.8+.5,0,1)
    # relieve: el trazo es un cordón y cada hebra también
    R=13.;d=np.clip(D,0,R)/R;alto=np.sqrt(1-(1-d)**2)*9;alto=cv2.GaussianBlur(alto.astype(np.float32),(0,0),1.6)+H*.40
    nx=-cv2.Sobel(alto,cv2.CV_32F,1,0,ksize=3)/8;ny=-cv2.Sobel(alto,cv2.CV_32F,0,1,ksize=3)/8;z=1/np.sqrt(nx*nx+ny*ny+1);lx,ly,lz=-.52,-.56,.645;l=np.clip((nx*lx+ny*ly+lz)*z,0,1)
    # el brillo del satén depende de hacia dónde mira el hilo: por eso cambia de un trazo a otro
    br=(.5+.5*np.cos(2*(an-.95)))*np.clip(l-.45,0,1)*1.05
    lum=.34+.80*l+H*.045;C=np.array([72,102,80],np.float32)[::-1]/255;K=np.array([170,196,176],np.float32)[::-1]/255
    hilo=np.clip(C*lum[...,None]*1.22,0,1);hilo=hilo+(K-hilo)*np.clip(br,0,.75)[...,None]
    # la tela se hunde alrededor y recibe la sombra
    so=cv2.GaussianBlur(np.roll(np.roll(m,5,0),4,1).astype(np.float32),(0,0),4.5)*.42+cv2.GaussianBlur(m.astype(np.float32),(0,0),9)*.16
    t=(1-np.clip(so,0,.6))[...,None]*np.ones(3,np.float32);t[...,2]*=1;o_=t*(1-m[...,None])+hilo*m[...,None];o_=cv2.resize(o_,(int(w*.8),int(h*.8)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(o,(np.clip(o_,0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]);print(os.path.basename(o),o_.shape[1::-1],os.path.getsize(o)//1024,'K')
for f in sorted(glob.glob(I+'/letras-*.png')):
    n=os.path.basename(f)[7:-4]
    if len(sys.argv)<4 or sys.argv[3]==n:cose(f,f'{S}/bordado-{n}.webp')
