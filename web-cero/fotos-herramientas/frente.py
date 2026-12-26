# su retrato de frente, para el de puntos de Mentalidad: la foto de la cocina, sin cocina. Solo luz y recorte: la cara no se toca
# frente.py p-trayectoria.webp frente.webp [muestra.jpg]
import sys,cv2,numpy as np
a=cv2.imread(sys.argv[1]);X0,Y0,W0,H0=1674,250,622,841
c=a[Y0:Y0+H0,X0:X0+W0].copy();H,W=c.shape[:2]
# su silueta, a mano sobre la foto (y suavizada): el pelo y la pared son casi del mismo gris y ningún recorte automático los separa bien
L=[(196,185),(194,150),(199,112),(214,82),(240,60),(268,49),(298,46),(330,52),(358,70),(378,98),(387,135),(386,178),(396,182),(397,205),(389,230),(376,243),(371,280),(366,306),(380,328),(440,346),(520,380),(566,430),(600,520),(610,900),(-20,900),(-10,520),(40,435),(80,390),(150,364),(212,346),(226,336),(222,312),(210,280),(204,246),(194,232),(189,205),(190,186)]
p=np.array([[1585+x*1.385-X0,235+y*1.385-Y0] for x,y in L],np.float32);m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[(p*16).astype(np.int32)],1,shift=4)
F=(cv2.GaussianBlur(m.astype(np.float32),(0,0),6)>.5).astype(np.float32)
G=lambda v,s:cv2.GaussianBlur(v,(0,0),s);k=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
nb=lambda s:G(k*F,s)/np.maximum(G(F,s),1e-3);Y,X=np.mgrid[0:H,0:W].astype(np.float32);Y/=H;X/=W
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
x=nb(1.2)*.75+k*.25;x=x+(nb(1.6)-nb(18))*.55+(nb(1.2)-nb(5))*.9
lo,hi=np.percentile(x[(F>0)&(Y<.60)],[1.5,99.2]);x=np.clip((x-lo)/(hi-lo),0,1);x=x**1.08*.95+.03
d=cv2.distanceTransform((F>0).astype(np.uint8),cv2.DIST_L2,5);x=np.maximum(x,.50*np.exp(-(d/4.)**2)*(1-ss(.66,.86,Y)))   # filo de luz en el contorno
ro=ss(.655,.70,Y);x=x*(1+.9*ro)*(1-.25*ro);x=np.clip(x,0,1)
out=np.where(F>0,20+x*235,0).clip(0,255).astype(np.uint8);o=cv2.resize(out,(296,400),interpolation=cv2.INTER_AREA);cv2.imwrite(sys.argv[2],o,[cv2.IMWRITE_WEBP_QUALITY,88])
if len(sys.argv)>3:   # como lo pinta la web
    S=2;RH=800;RW=592;C=RH/235;q=np.zeros((RH*S,RW*S),np.uint8);y=C/2;r=0
    while y<RH:
        xx=C if r%2 else C/2
        while xx<RW:
            v=o[min(399,int(y/RH*400)),min(295,int(xx/RW*296))]
            if v>14:cv2.circle(q,(int(xx*S*8),int(y*S*8)),max(4,int(round(C*(.10+.92*(float(v)-20)/235)/2*S*8))),255,-1,cv2.LINE_AA,shift=3)
            xx+=C
        y+=C*.866;r+=1
    q=cv2.resize(q,(RW,RH),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255
    cv2.imwrite(sys.argv[3],np.hstack([cv2.resize(c,(RW,RH)),cv2.resize(cv2.merge([out]*3),(RW,RH)),(np.array([17,17,17])*(1-q)+np.array([191,226,179])*q).astype(np.uint8)]))
