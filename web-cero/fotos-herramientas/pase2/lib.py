"""Común a todas las fotos: leer, tapar lo escrito (LaMa), ampliar (Real-ESRGAN) y revelar igual."""
import sys, os, numpy as np, cv2
S='/tmp/claude-0/s/012284957641/scratchpad/'; G='/tmp/claude-0/-home-user-gastrogoan/9f1abb2c-92fd-5a33-8aab-42cccc1d20dd/images/'
_s=None
def ses():
    global _s
    if _s is None:
        import onnxruntime as ort; o=ort.SessionOptions(); o.intra_op_num_threads=4; _s=ort.InferenceSession(S+'lama/m/lama_fp32.onnx',o)
    return _s
def lee(f): return cv2.imread(f if '/' in f else G+f)[:,:,::-1].copy()
def sal(f,i): cv2.imwrite(S+'pf/'+f,np.clip(i,0,255).astype('uint8')[:,:,::-1] if i.shape[2]==3 else cv2.cvtColor(i,cv2.COLOR_RGBA2BGRA)); print(f,i.shape,flush=True)
def poli(m,p,e=0):
    t=np.zeros_like(m); cv2.fillPoly(t,[np.array(p,np.int32)],255)
    if e: t=cv2.dilate(t,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*e+1,)*2))
    m|=t; return m
def lama(i,m,c,grano=1.3):
    """c = (x0,y0,x1,y1); se trabaja a 512"""
    x0,y0,x1,y1=c; r,q=i[y0:y1,x0:x1],m[y0:y1,x0:x1]
    a=cv2.resize(r,(512,512),interpolation=cv2.INTER_AREA if x1-x0>512 else cv2.INTER_CUBIC).astype('float32')/255; b=(cv2.resize(q,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype('float32')
    o=ses().run(None,{'image':a.transpose(2,0,1)[None],'mask':b[None,None]})[0][0].transpose(1,2,0)
    o=cv2.resize(np.clip(o,0,255).astype('uint8'),(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC if x1-x0>512 else cv2.INTER_AREA).astype(float)
    p=np.clip(cv2.GaussianBlur(q.astype('float32')/255,(0,0),1.6)[...,None]*1.6,0,1); g=np.random.default_rng(7).normal(0,grano,r.shape[:2])[...,None]
    i[y0:y1,x0:x1]=np.clip(r*(1-p)+(o+g)*p,0,255).astype('uint8'); q[:]=0
def curva(i,P,ok,g=2,grano=1.2,semilla=2):
    """color liso de una superficie: polinomio de grado g ajustado a lo que se ve de ella (ok) y puesto en P"""
    H,W=i.shape[:2]; y,x=np.where(ok); E=[(a,b) for a in range(g+1) for b in range(g+1-a)]; n=max(H,W)
    X=lambda x,y:np.stack([(x/n)**a*(y/n)**b for a,b in E],1); A=X(x.astype(float),y.astype(float)); yy,xx=np.where(P>0); B=X(xx.astype(float),yy.astype(float)); o=i.astype('float32').copy()
    for c in range(3): o[yy,xx,c]=B@np.linalg.lstsq(A,i[y,x,c].astype(float),rcond=None)[0]
    return o+np.random.default_rng(semilla).normal(0,grano,(H,W,1))
def funde(i,f,P,s=1.0):
    a=cv2.GaussianBlur((P>0).astype('float32'),(0,0),s)[...,None]; return np.clip(i*(1-a)+f*a,0,255)
