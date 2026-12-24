"""EL PASE · «tiempo y dinero»: el tenedor y el cuchillo de la mesa puesta (agujas de reloj) y el plato hecho moneda de oro.
uso: reloj.py carpeta_de_origen carpeta_de_salida fuente_negrita.ttf [prueba.png]"""
import sys,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
O,S,F=sys.argv[1:4]; B=cv2.imread(f'{O}/101.webp')
def corta(x0,y0,x1,y1,pista,n):
    a=B[y0:y1,x0:x1]; m=np.full(a.shape[:2],cv2.GC_BGD,np.uint8); p=8; h=cv2.cvtColor(a,cv2.COLOR_BGR2HSV).astype(int); m[p:-p,p:-p]=cv2.GC_PR_BGD; g=pista(h,a.astype(int)); g[:p]=g[-p:]=False; g[:,:p]=g[:,-p:]=False; m[g]=cv2.GC_PR_FGD
    cv2.grabCut(a,m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK); k=((m==1)|(m==3)).astype(np.uint8); q,l,st,_=cv2.connectedComponentsWithStats(k); k=(l==1+np.argmax(st[1:,4])).astype(np.uint8)*255
    return a,k
def recta(a,k,n,alto):  # la pone vertical, con la punta arriba
    ys,xs=np.nonzero(k); vx,vy,cx,cy=cv2.fitLine(np.stack([xs,ys],1).astype(np.float32),cv2.DIST_L2,0,.01,.01).ravel(); an=np.degrees(np.arctan2(vy,vx)); an=an-90 if an>0 else an+90
    h,w=k.shape; M=cv2.getRotationMatrix2D((float(cx),float(cy)),float(an),1); W2,H2=w+160,h+160; M[:,2]+=80; f=cv2.inpaint(a,(cv2.erode(k,np.ones((3,3)))<200).astype(np.uint8),3,cv2.INPAINT_TELEA); c=cv2.warpAffine(f,M,(W2,H2),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); q=cv2.warpAffine(cv2.GaussianBlur(cv2.erode(k,np.ones((3,3))),(0,0),.8),M,(W2,H2),flags=cv2.INTER_LINEAR)
    X,Y,w,h=cv2.boundingRect((q>8).astype(np.uint8)); o=np.dstack([c[Y:Y+h,X:X+w,::-1],q[Y:Y+h,X:X+w]]); im=Image.fromarray(o,'RGBA'); im.save(f'{S}/{n}.webp',quality=88,method=6); print(n,im.size); return im
kn=recta(*corta(1108,372,1232,868,lambda h,a:(h[...,2]>92)&((h[...,1]<150)|(h[...,2]>150)),'k'),'cuchillo',0)
fo=recta(*corta(316,424,404,824,lambda h,a:(h[...,1]<62)|(h[...,2]<118),'f'),'tenedor',0)
# la moneda: el plato vacío, en oro, con el canto estriado y el € en relieve
P=np.asarray(Image.open(f'{S}/plato0.webp').convert('RGBA').resize((720,720),Image.LANCZOS)).astype(float); L=P[...,:3].mean(-1); N=720; yy,xx=np.mgrid[:N,:N]; R=np.hypot(xx-N/2,yy-N/2)/(N/2)
hgt=np.zeros((N,N)); t=Image.new('L',(N,N)); d=ImageDraw.Draw(t); f=ImageFont.truetype(F,390); b=d.textbbox((0,0),'€',font=f); d.text((N/2-(b[0]+b[2])/2,N/2-(b[1]+b[3])/2),'€',font=f,fill=255); tx=np.asarray(t)/255.
al=cv2.GaussianBlur(tx,(0,0),3.2)*9+cv2.GaussianBlur(tx,(0,0),1.2)*3; ring=np.exp(-((R-.70)/.012)**2)*3.2; an=np.arctan2(yy-N/2,xx-N/2); est=(np.sin(an*150)*.5+.5)*np.clip((R-.925)/.01,0,1)*np.clip((.982-R)/.006,0,1)*2.2
gy,gx=np.gradient(al+ring+est); luz=-(gx*.62+gy*.78)
v=np.clip((L-150)/105,0,1)**1.25*.62+.10+luz*.42+(np.random.default_rng(3).normal(0,.010,(N,N))); v+=.16*np.exp(-(((xx-250)/190.)**2+((yy-190)/120.)**2)); v=np.clip(v,0,1)
ramp=np.array([[58,34,6],[128,84,20],[196,142,46],[236,192,96],[255,238,186]],float); q=v*4; i=np.minimum(q.astype(int),3); c=ramp[i]+(ramp[i+1]-ramp[i])*(q-i)[...,None]
Image.fromarray(np.dstack([c,P[...,3]]).clip(0,255).astype('uint8'),'RGBA').save(f'{S}/moneda.webp',quality=86,method=6)
if len(sys.argv)>4:
    pr=Image.new('RGBA',(1500,740),(74,99,82,255)); pl=Image.open(f'{S}/plato0.webp').convert('RGBA').resize((720,720)); pr.alpha_composite(pl,(10,10)); m=Image.open(f'{S}/moneda.webp'); pr.alpha_composite(m,(740,10)); pr.alpha_composite(kn,(280,60)); pr.alpha_composite(fo,(420,80)); pr.save(sys.argv[4])
