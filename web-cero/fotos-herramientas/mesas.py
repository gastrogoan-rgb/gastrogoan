"""EL PASE · etapa 2. Las dos fotos (caos y mesa puesta) son la misma mesa: se calzan al píxel y se recorta cada cosa del caos.
uso: mesas.py carpeta_de_origen carpeta_de_salida [carpeta_de_pruebas]
sale: mesaB.webp (mesa puesta, en el encuadre del caos) · mesaM.webp (máscaras, 3 por casilla) · mesaS.webp (recortes) y sus medidas por pantalla."""
import sys, json, numpy as np, cv2
O,S=sys.argv[1],sys.argv[2]; T=sys.argv[3] if len(sys.argv)>3 else None
A=cv2.imread(f'{O}/102.webp'); B0=cv2.imread(f'{O}/101.webp'); H,W=A.shape[:2]
# 1 · calzar: puntos comunes de la lámpara, las flores y la veta
g=cv2.createCLAHE(3,(8,8)); f=cv2.SIFT_create(6000,contrastThreshold=.01); ka,da=f.detectAndCompute(g.apply(cv2.cvtColor(A,6)),None); kb,db=f.detectAndCompute(g.apply(cv2.cvtColor(B0,6)),None)
m=[a for a,b in cv2.BFMatcher().knnMatch(db,da,k=2) if a.distance<.72*b.distance]; P=np.float32([kb[q.queryIdx].pt for q in m]); Q=np.float32([ka[q.trainIdx].pt for q in m])
M,ok=cv2.findHomography(P,Q,cv2.RANSAC,2.5); B=cv2.warpPerspective(B0,M,(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); r=np.linalg.norm(cv2.perspectiveTransform(P[None],M)[0]-Q,axis=1)[ok[:,0]>0]; print('puntos',int(ok.sum()),'error medio',round(float(r.mean()),2),'px')
# 2 · la misma luz en la madera común
D=cv2.absdiff(cv2.GaussianBlur(A,(0,0),2),cv2.GaussianBlur(B,(0,0),2)).max(2).astype(np.float32); print('diferencia mediana',float(np.median(D)))
# 3 · recortes: caja, y dentro GrabCut con la diferencia como pista
C={'papeles':(74,298,394,622),'calcu':(428,114,628,302),'cafe':(772,126,976,304),'llaves':(890,302,1070,424),'recibos1':(1000,116,1290,366),'recibos2':(1030,372,1304,668),'manoI':(188,482,582,756),'manoD':(776,456,1114,756)}
import itertools
masks={}
for n,(x0,y0,x1,y1) in C.items():
    p=14; X0,Y0,X1,Y1=max(0,x0-p),max(0,y0-p),min(W,x1+p),min(H,y1+p); a=A[Y0:Y1,X0:X1]; d=D[Y0:Y1,X0:X1]; hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV); v=hsv[...,2].astype(int); s=hsv[...,1].astype(int)
    m=np.full(a.shape[:2],cv2.GC_BGD,np.uint8); yy,xx=np.mgrid[Y0:Y1,X0:X1]; c=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1); m[c]=cv2.GC_PR_BGD
    if n.startswith(('papeles','recibos')): fg=(v>105)&(s<95)
    elif n.startswith('mano'): fg=(v>88)&(d>22)
    else: fg=(d>30)&(s<130)
    m[c&fg]=cv2.GC_PR_FGD; e=cv2.erode(fg.astype(np.uint8),np.ones((7,7)))>0; m[c&e]=cv2.GC_FGD
    if n=='manoI': m[(yy<618)&(xx<330)]=cv2.GC_BGD
    if n=='manoD': m[(yy<664)&(xx>1016)]=cv2.GC_BGD
    cv2.grabCut(a,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); k=((m==1)|(m==3)).astype(np.uint8)
    k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5))); q,l,st,_=cv2.connectedComponentsWithStats(k); big=1+int(np.argmax(st[1:,4])); keep=np.isin(l,[i for i in range(1,q) if i==big or st[i,4]>st[big,4]*(.10 if n=='llaves' else .9)]); k=keep.astype(np.uint8)
    if n!='llaves':  # tapa agujeros
        inv=1-k; q,l,st,_=cv2.connectedComponentsWithStats(np.pad(inv,1,constant_values=1)); k=(l!=l[0,0])[1:-1,1:-1].astype(np.uint8)
    F=np.zeros((H,W),np.uint8); F[Y0:Y1,X0:X1]=k*255
    if n=='cafe': F[:]=0; cv2.ellipse(F,(874,229),(93,67),0,0,360,255,-1); cv2.ellipse(F,(881,187),(60,53),0,0,360,255,-1); cv2.ellipse(F,(941,215),(26,24),0,0,360,255,-1); cv2.line(F,(898,280),(922,292),255,14)  # platillo, taza, asa y cuchara
    if n=='calcu': q=np.array([(440,157),(549,123),(556,126),(620,243),(619,252),(507,295),(499,292),(437,166)]); cv2.fillPoly(F,[q],255)
    masks[n]=F; print(n,int(k.sum()))
if T:
    v=A.copy()//3; col=[(80,80,255),(80,255,80),(255,120,80),(80,255,255),(255,80,255),(255,255,80),(160,160,255),(160,255,160)]
    for (n,F),c in zip(masks.items(),col): v[F>0]=(A[F>0]*.8+np.array(c)*.2).astype(np.uint8)
    cv2.imwrite(f'{T}/ma.png',v); cv2.imwrite(f'{T}/mb.png',B); cv2.imwrite(f'{T}/md.png',np.clip(D*2,0,255).astype(np.uint8))
# 4 · a quién pertenece cada trozo de mesa: reparto suave que suma 1 (al irse todo, queda la mesa puesta entera)
w=[]
for n,F in masks.items(): w.append(np.exp(-cv2.distanceTransform(255-F,cv2.DIST_L2,5)/7.))
w=np.stack(w)+1e-9; w/=w.sum(0); w=np.stack([cv2.GaussianBlur(q,(0,0),4) for q in w]); m=np.zeros((189,336*3,3),np.uint8)
for i,q in enumerate(w): m[:,336*(i//3):336*(i//3+1),i%3]=np.clip(cv2.resize(q,(336,189),interpolation=cv2.INTER_AREA)*255,0,255)
from PIL import Image
Image.fromarray(m).save(f'{S}/mesaM.webp',lossless=True,method=6); Image.fromarray(B[...,::-1]).save(f'{S}/mesaB.webp',quality=84,method=6); Image.fromarray(A[...,::-1]).save(f'{S}/mesaA.webp',quality=84,method=6)
# 5 · una sola lámina con los recortes, separados para que sus sombras no se toquen
g=26; R=[]; x=y=alto=0
for n,F in sorted(masks.items(),key=lambda q:-cv2.boundingRect(q[1])[3]):
    X,Y,w_,h_=cv2.boundingRect(F); X-=2;Y-=2;w_+=4;h_=min(h_+4,H-Y); X=max(X,0)
    if x+w_+2*g>1080: x=0;y+=alto;alto=0
    R.append((n,X,Y,w_,h_,x+g,y+g)); x+=w_+2*g; alto=max(alto,h_+2*g)
L=np.zeros((y+alto,1080,4),np.uint8); med={}
for n,X,Y,w_,h_,u,v in R:
    a=cv2.GaussianBlur(cv2.erode(masks[n],np.ones((3,3))),(0,0),.9)[Y:Y+h_,X:X+w_]
    if n.startswith('mano'): a[-1]=masks[n][Y+h_-2,X:X+w_]
    c=A[Y:Y+h_,X:X+w_,::-1]; f=cv2.inpaint(c.copy(),(a<200).astype(np.uint8),3,cv2.INPAINT_TELEA); c=np.where(a[...,None]<200,f,c)  # sin el borde oscuro de la mesa
    L[v:v+h_,u:u+w_,:3]=c; L[v:v+h_,u:u+w_,3]=a; med[n]=[round((X+w_/2)/W,4),round((Y+h_/2)/H,4),round(w_/W,4),round(h_/W,4),*[round(q,5) for q in(u/1080,v/L.shape[0],(u+w_)/1080,(v+h_)/L.shape[0])]]
Image.fromarray(L,'RGBA').save(f'{S}/mesaS.webp',quality=86,method=6); json.dump({'orden':list(masks),'med':med,'lam':[1080,L.shape[0]]},open(f'{S}/mesaS.json','w')); print(L.shape,med)
if T: v=np.full((*L.shape[:2],3),(60,110,70),np.uint8); al=L[...,3:]/255.; cv2.imwrite(f'{T}/ms.png',(v*(1-al)+L[...,2::-1]*al).astype(np.uint8)); cv2.imwrite(f'{T}/mm.png',m)
