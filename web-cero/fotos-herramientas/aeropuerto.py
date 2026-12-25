import sys;sys.path.insert(0,'/tmp/claude-0/s/012284957641/scratchpad/py')
import numpy as np,cv2
src=open('/tmp/claude-0/s/012284957641/scratchpad/reto.py').read().split('# 1 ·')[0];exec(src)
# 1 · letras y dibujos inventados, borrados sobre la ampliación
def borra(poly,um,r=9,dil=9):
    p=(np.array(poly)*4).astype(np.int32);x0,y0=p.min(0)-40;x1,y1=p.max(0)+40;x0=max(x0,0);z=sr[y0:y1,x0:x1];M=np.zeros(z.shape[:2],np.uint8);cv2.fillPoly(M,[p-[x0,y0]],255)
    g=cv2.cvtColor(z,cv2.COLOR_BGR2GRAY).astype(np.float32);loc=cv2.GaussianBlur(cv2.dilate(g,np.ones((41,41))),(0,0),12);K1=((g<loc-um)&(M>0)).astype(np.uint8)*255;K1=cv2.dilate(K1,np.ones((dil,dil),np.uint8))&cv2.dilate(M,np.ones((dil,dil),np.uint8));sr[y0:y1,x0:x1]=cv2.inpaint(z,K1,r,cv2.INPAINT_TELEA)
borra([(518.5,638),(525,640),(545,646),(541,657),(518.5,655)],18,9,11)
borra([(541,796),(548,796),(549,803),(542,803)],22);borra([(573,799),(587,800),(587,806),(573,806)],22);borra([(575,811),(585,811),(585,816),(575,816)],22)
borra([(99,756),(116,756),(116,763),(98,764)],20);borra([(137,771),(156,771),(156,780),(137,781)],20)
borra([(9,862),(50,862),(72,862),(72,870),(9,877)],24)
def plano(poly,col,fu):   # una superficie lisa: se queda su luz, se va el dibujo
    p=(np.array(poly)*4).astype(np.int32);M=np.zeros(sr.shape[:2],np.float32);cv2.fillPoly(M,[p],1.);M=cv2.GaussianBlur(M,(0,0),1.6)[...,None];x0,y0=p.min(0)-9;x1,y1=p.max(0)+9
    z=sr[y0:y1,x0:x1].astype(np.float32);l=cv2.GaussianBlur(z,(0,0),26).mean(2,keepdims=True);c=np.array(col,np.float32)*(1+(l/l.mean()-1)*fu);m0=M[y0:y1,x0:x1];sr[y0:y1,x0:x1]=(z*(1-m0)+c*m0).clip(0,255).astype(np.uint8)
plano([(252.3,546),(259.2,546),(253.4,580.6),(237,578.8),(233,577),(238,572),(243,564)],(122,78,48),.25)
plano([(230,548),(232.6,549),(228.6,566),(226.8,570),(211.6,570.6),(219,560)],(222,226,226),.25)
o2=o;s2=cv2.resize(sr,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
O=cv2.resize(o2,SZ,interpolation=cv2.INTER_LANCZOS4).astype(np.float32);R=cv2.resize(s2,SZ,interpolation=cv2.INTER_CUBIC).astype(np.float32);P=cv2.resize(m,SZ,interpolation=cv2.INTER_CUBIC).clip(0,1)
Y,X=np.mgrid[0:SZ[1],0:SZ[0]].astype(np.float32)/K;P=suave(G(P,1.8),.50,.90)

# nítido de lado a lado: el fondo es la ampliación limpia, sin desenfoque
im=R.copy()
# persona: ropa ampliada; cara y manos, mitad y mitad (la ampliación da nitidez, su foto pone barba y poros)
cara=np.exp(-(((X-388)/82)**4+((Y-592)/104)**4));manos=np.exp(-(((X-520)/120)**4+((Y-1050)/85)**4));piel=np.maximum(cara,manos)
det=O-G(O,2.2);det=np.clip(det,-9,9)                      # poros y barba, sin los bloques del jpg
cc=R*.62+O*.38+det*.55
Pn=np.clip(P[...,None],0,1);z=(piel[...,None])*Pn;im=im*(1-z)+cc*z
# piel: un punto menos naranja, hacia el tono de su retrato, sin apagarla
L=cv2.cvtColor(im.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
esp=suave(L[:,:,1],131,140)*suave(L[:,:,2],131,140)*suave(L[:,:,0],35,80);esp=G(esp*np.maximum(np.exp(-(((X-385)/98)**6+((Y-608)/150)**6)),manos),4)[...,None]
L=L+esp*np.array([5.,-3.2,-7.0]);im=cv2.cvtColor(L.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
# luz: contraste limpio y un poco más de cielo; nada de filtros
f=im/255;w=1-Pn;cielo=(1-suave(Y,420,640))[...,None]*w
f=f*(1-.13*cielo)-cielo*np.array([-.012,.010,.030]);f=f*(1-.05*w)
s=f*f*(3-2*f);f=f*.80+s*.20;gr=f.mean(2,keepdims=True);f=gr+(f-gr)*(1+.14*w)
f=f+(f-G(f.astype(np.float32),1.4))*.35                    # nitidez final
im=(f.clip(0,1)*255).astype(np.uint8);cv2.imwrite(S+'final2.png',im)
def c(a,k,b,wh):
    x0,y0,x1,y1=b;return cv2.resize(a[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],wh,interpolation=cv2.INTER_AREA)
ref=cv2.imread(S+'tr.png');print(ref.shape)
cv2.imwrite(S+'c1.jpg',np.hstack([c(im,K,(270,430,480,687),(620,760)),c(im,K,(0,520,300,888),(620,760)),c(im,K,(480,520,756,858),(620,760))]))
cv2.imwrite(S+'c2.jpg',cv2.resize(im,(620,1102),interpolation=cv2.INTER_AREA))
