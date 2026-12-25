# busto de perfil para el retrato de puntos de Mentalidad: la foto de la pared, sin pared y sin brazo
import sys;sys.path.insert(0,'/tmp/claude-0/s/012284957641/scratchpad/py')
import cv2,numpy as np
a=cv2.imread('p-mentalidad.webp');MM=np.load('mm.npy');X0,Y0,X1,Y1=0,262,750,1275
c=a[Y0:Y1,X0:X1].copy();m=(MM[Y0:Y1,X0:X1]>127).astype(np.uint8)
P=lambda L:np.array([[x*1.25-X0,(y*1.25+150)-Y0] for x,y in L],np.int32)
cv2.fillPoly(m,[P([(470,783),(497,812),(522,822),(526,850),(537,893),(700,893),(700,540),(560,560),(520,700)])],0)
gc=np.where(m>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8)
gc[cv2.erode(m,np.ones((21,21)))>0]=cv2.GC_FGD;gc[cv2.dilate(m,np.ones((9,9)))==0]=cv2.GC_BGD
b=cv2.grabCut(c,gc,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)[0]
f=((b==1)|(b==3)).astype(np.uint8)
n,l,s,_=cv2.connectedComponentsWithStats(f);f=(l==1+np.argmax(s[1:,4])).astype(np.uint8);f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((9,9)));f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((9,9)))
F=(cv2.GaussianBlur(f.astype(np.float32),(0,0),4)>.56).astype(np.float32)
g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
# contraste local dentro de la silueta (sin que el fondo contamine)
G=lambda v,s:cv2.GaussianBlur(v,(0,0),s)
nb=lambda s:G(g*F,s)/np.maximum(G(F,s),1e-3)
x=np.clip(g*1.02,0,1)**.62;loc=(nb(1.4)-nb(26));x=x+loc*1.35+(nb(1.0)-nb(5))*1.1
H,W=g.shape;Y,X=np.mgrid[0:H,0:W].astype(np.float32);Y/=H;X/=W
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
lo,hi=np.percentile(x[F>0],[3,98.6]);x=np.clip((x-lo)/(hi-lo),0,1)
d=cv2.distanceTransform((F>0).astype(np.uint8),cv2.DIST_L2,5);x=np.maximum(x,.62*np.exp(-(d/5.5)**2)*(1-ss(.60,.80,Y)))   # filo de luz en el contorno
jk=G(((nb(4)<.30)&(Y>.47)).astype(np.float32),5);x=x*(1-.40*jk)*(1-.30*ss(.62,.96,Y))   # la chaquetilla, en segundo plano: manda la cara
out=np.where(F>0,20+x*235,0).clip(0,255).astype(np.uint8)
o=cv2.resize(out,(296,400),interpolation=cv2.INTER_AREA);cv2.imwrite('perfil.webp',o,[cv2.IMWRITE_WEBP_QUALITY,88]);print(o.shape)
# muestra: como lo pinta la web
p=cv2.imread('perfil.webp',0);S=2;RH=800;RW=int(RH*750/1013);C=RH/250;q=np.zeros((RH*S,RW*S),np.uint8);y=C/2;r=0;n=0
while y<RH:
    xx=C if r%2 else C/2
    while xx<RW:
        v=p[min(399,int(y/RH*400)),min(295,int(xx/RW*296))]
        if v>14:cv2.circle(q,(int(xx*S),int(y*S)),max(1,int(round(C*(.15+1.0*(float(v)-20)/235)/2*S))),255,-1,cv2.LINE_AA);n+=1
        xx+=C
    y+=C*.866;r+=1
q=cv2.resize(q,(RW,RH),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255
z=(np.array([17,17,17])*(1-q)+np.array([191,226,179])*q).astype(np.uint8);print(n);cv2.imwrite('mu.jpg',np.hstack([cv2.resize(cv2.merge([out]*3),(RW,RH)),z]))
