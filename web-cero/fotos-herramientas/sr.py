# sr.py entrada salida [x y w h] : amplía x4 por mosaicos solapados
import sys,time,glob,numpy as np,ncnn
from PIL import Image
a=sys.argv;im=Image.open(a[1]).convert('RGB')
if len(a)>3: x,y,w,h=map(int,a[3:7]);im=im.crop((x,y,x+w,y+h))
A=np.asarray(im,np.float32)/255;H,W,_=A.shape
m=glob.glob('v/lib/python3*/site-packages/realesrgan_ncnn_py/models')[0]+'/realesrgan-x4plus'
n=ncnn.Net();n.opt.num_threads=4;n.opt.use_vulkan_compute=False;n.load_param(m+'.param');n.load_model(m+'.bin')
T,P=160,10;O=np.zeros((H*4,W*4,3),np.float32);t0=time.time();k=0;N=-(-H//T)*-(-W//T)
R=np.pad(A,((P,P),(P,P),(0,0)),'reflect')
for y in range(0,H,T):
  for x in range(0,W,T):
    h,w=min(T,H-y),min(T,W-x);t=np.ascontiguousarray(R[y:y+h+2*P,x:x+w+2*P].transpose(2,0,1))
    e=n.create_extractor();e.input('data',ncnn.Mat(t));_,o=e.extract('output');o=np.array(o).transpose(1,2,0)
    O[y*4:(y+h)*4,x*4:(x+w)*4]=o[P*4:(P+h)*4,P*4:(P+w)*4];k+=1
    print(k,'/',N,round(time.time()-t0,1),flush=True)
Image.fromarray((O.clip(0,1)*255+.5).astype(np.uint8)).save(a[2])
