"""EL LIBRO, el final (27/12) · paso 2: separa la noche y la luz, ensancha la playa, recorta a Socram (ampliado antes con sr.py) y guarda noche, luz y socram.webp."""
import numpy as np,cv2,onnxruntime as ort,sys
S='/tmp/claude-0/s/012284957641/scratchpad/li9/'
A=cv2.imread(S+'sin.png').astype('f4');A[1158:]=A[1150:1158][::-1];H,W=A.shape[:2];g=A.mean(2)
# noche: a cada fila se le quita la luz del centro, tomando la de sus lados
T=np.minimum(g[:,4:70].mean(1),g[:,-70:-4].mean(1));Ts=cv2.GaussianBlur(T[:,None],(1,0),sigmaX=1,sigmaY=14)[:,0];y=np.arange(H)
q=np.clip((y-770)/18,0,1);T=Ts*(1-q)+T*q
sky=cv2.GaussianBlur(g,(0,0),16);sea=cv2.GaussianBlur(g,(0,0),sigmaX=46,sigmaY=1.2);low=sky*(1-q)[:,None]+sea*q[:,None]
r=np.clip(T[:,None]/np.maximum(low,1),0,1);B=A*r[...,None]
# el cielo de noche no guarda ni rastro del haz: su tono por filas y unas nubes muy flojas
T0=Ts.copy();rn=np.random.default_rng(4).normal(0,1,(H,W)).astype('f4');nu=cv2.GaussianBlur(rn,(0,0),sigmaX=90,sigmaY=34);nu/=nu.std();ti=A[:760,:60].mean((0,1));ti/=ti.mean();cie=(T0[:,None]*(1+.055*nu))[...,None]*ti;B=cie*(1-q)[:,None,None]+B*q[:,None,None]
# donde la luz estaba quemada no queda grano: base lisa

def limpia(i):# el grano lo pone luego la web, en movimiento
    j=cv2.fastNlMeansDenoisingColored(i.clip(0,255).astype('u1'),None,7,3,5,15).astype('f4');k=np.clip((np.arange(H)-775)/14,0,1)[:,None,None];return j*(1-k)+(i*.55+j*.45)*k
A2,B2=limpia(A),limpia(B);D=np.clip(A2-B2,0,255).mean(2)
f=np.clip(np.minimum(np.arange(W),W-1-np.arange(W))/170,0,1);f=f*f*(3-2*f);D*=f[None]
# los destellos sueltos del agua se quedan con la luz, no con la noche
med=np.median(g,axis=1);B2=np.where(((y>775)&(y<1000))[:,None,None],np.minimum(B2,(med*1.0+9)[:,None,None]),B2);D=np.clip(A2-B2,0,255).mean(2)*f[None] if 0 else D
B2=B2.mean(2,keepdims=True)*np.array([.965,.985,1.],'f4')
n=890;w=np.pad(B2,((0,0),(n,n),(0,0)),'symmetric') if n<=W else np.pad(np.pad(B2,((0,0),(W,W),(0,0)),'symmetric'),((0,0),(n-W,n-W),(0,0)),'symmetric')
X=np.abs(np.arange(w.shape[1])-(n+408))/1300;w*=(1-.42*np.clip(X,0,1)**1.6)[None,:,None]
cv2.imwrite(S+'noche.png',w.clip(0,255));cv2.imwrite(S+'luz.png',D);print(w.shape,D.max())
v=w.copy();v[:,n:n+W]+=D[...,None];cv2.imwrite(S+'v.jpg',np.vstack([cv2.resize(w,(1300,583)),cv2.resize(v,(1300,583))]).clip(0,255))
# Socram
o=cv2.imread(S+'soc4.png');h=ort.InferenceSession('/tmp/claude-0/s/012284957641/scratchpad/mod/isnet.onnx');i=h.get_inputs()[0];print(i.shape)
z=cv2.copyMakeBorder(o,0,0,600,600,cv2.BORDER_REPLICATE);s=i.shape[2] if isinstance(i.shape[2],int) else 1024
a=cv2.cvtColor(cv2.resize(z,(s,s),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB).astype('f4')/255
a=(a-.5) if s==1024 else (a/a.max()-np.array([.485,.456,.406],'f4'))/np.array([.229,.224,.225],'f4')
m=h.run(None,{i.name:a.transpose(2,0,1)[None].astype('f4')})[0][0,0];m=(m-m.min())/(m.max()-m.min());m=cv2.resize(m,(z.shape[1],z.shape[0]),interpolation=cv2.INTER_CUBIC)[:,600:-600]
# las piernas y las botas, a mano: el modelo las confunde con la arena
def curva(c,n=14):# Catmull-Rom cerrada
    a,b,d,e=np.roll(c,1,0),c,np.roll(c,-1,0),np.roll(c,-2,0);t=(np.arange(n)/n)[:,None,None];return (.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t**2+(3*b-a-3*d+e)*t**3)).transpose(1,0,2).reshape(-1,2)
L=[[(126,730),(203,730),(200,790),(193,848),(188,866),(192,884),(184,908),(183,955),(172,968),(146,969),(116,964),(111,950),(118,936),(128,926),(130,905),(121,884),(127,862),(120,812),(124,770)],[(268,750),(341,750),(342,800),(343,846),(334,868),(338,894),(345,918),(357,936),(355,955),(338,961),(300,958),(279,958),(274,944),(277,912),(272,884),(278,864),(270,840),(266,800)]]
G=np.zeros(m.shape,np.uint8)
for l in L:
    cv2.fillPoly(G,[curva(np.array(l,float)*2.5).round().astype(np.int32)],255)
G=cv2.GaussianBlur(G.astype('f4')/255,(0,0),2.2);yy=np.arange(m.shape[0])[:,None];kk=np.clip((yy-2085)/30,0,1);osc=cv2.GaussianBlur(o.mean(2).astype('f4'),(0,0),1.5);lej=cv2.erode(G,np.ones((25,25)));G=np.where(yy<2290,G*np.maximum(np.clip((62-osc)/14,0,1),lej),G);m=np.clip(m,0,1)*(1-kk)+G*kk
np.save(S+'m.npy',m);k=m[...,None].clip(0,1);cv2.imwrite(S+'soc_v.jpg',cv2.resize(np.hstack([o,o*k+np.array([90,200,90])*(1-k)]),None,fx=.4,fy=.4));cv2.imwrite(S+'pies.jpg',cv2.resize((o*k+np.array([90,200,90])*(1-k))[1750:],None,fx=.8,fy=.8))
import numpy as np,cv2
S='/tmp/claude-0/s/012284957641/scratchpad/li9/';D='/home/user/gastrogoan/web-cero/img/libro/'
n=cv2.imread(S+'noche.png');cv2.imwrite(D+'noche.webp',cv2.resize(n,(2080,933),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,74])
l=cv2.imread(S+'luz.png');cv2.imwrite(D+'luz.webp',l,[cv2.IMWRITE_WEBP_QUALITY,78])
o=cv2.imread(S+'soc4.png').astype('f4');m=np.load(S+'m.npy').clip(0,1)
# el borde coge el tono de la figura, no el del cielo
k=(m>.97).astype('f4');a=cv2.GaussianBlur(o*k[...,None],(0,0),6);b=cv2.GaussianBlur(k,(0,0),6)[...,None];o=np.where(m[...,None]>.97,o,np.where(b>.02,a/np.maximum(b,.02),20))
q=np.dstack([o,m*255]);q=cv2.resize(q,(660,1272),interpolation=cv2.INTER_AREA);cv2.imwrite(D+'socram.webp',q.clip(0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,80])
