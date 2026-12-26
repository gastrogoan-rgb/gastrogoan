"""EL LIBRO, el final (27/12) · paso 1: quita a Socram de su foto (p-vuelta.webp) con LaMa y rellena la playa. Rutas de trabajo dentro."""
# quita a Socram de la foto (LaMa)
import numpy as np,cv2,onnxruntime as ort
S='/tmp/claude-0/s/012284957641/scratchpad/'
ses=ort.InferenceSession(S+'lama/m/lama_fp32.onnx')
im=cv2.cvtColor(cv2.imread(S+'li9/vuelta.png'),cv2.COLOR_BGR2RGB);H,W=im.shape[:2]
P=np.array([[352,620],[350,560],[380,540],[430,540],[462,575],[462,625],[492,650],[510,720],[528,830],[535,858],[580,862],[582,1010],[500,1020],[508,1150],[330,1152],[336,1000],[280,995],[300,900],[308,760],[320,660]])
m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[P],255);m=cv2.dilate(m,np.ones((15,15),np.uint8));cv2.fillPoly(m,[np.array([[318,1100],[515,1100],[520,1166],[312,1166]])],255)
def go(r,q):
    a=cv2.resize(r,(512,512),interpolation=cv2.INTER_AREA).astype('f4')/255;b=(cv2.resize(q,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype('f4')
    o=ses.run(None,{'image':a.transpose(2,0,1)[None],'mask':b[None,None]})[0][0].transpose(1,2,0);return cv2.resize(np.clip(o,0,255).astype('u1'),(r.shape[1],r.shape[0]),interpolation=cv2.INTER_CUBIC)
x0,y0,x1,y1=60,440,760,1166
o=im.copy();r=go(im[y0:y1,x0:x1],m[y0:y1,x0:x1]);k=cv2.GaussianBlur(m[y0:y1,x0:x1].astype('f4')/255,(0,0),3)[...,None]
o[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-k)+r*k).astype('u1')
cv2.imwrite(S+'li9/sin.png',cv2.cvtColor(o,cv2.COLOR_RGB2BGR))
