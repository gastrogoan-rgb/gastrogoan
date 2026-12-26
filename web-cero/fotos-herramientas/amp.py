import sys,time;S='/tmp/claude-0/s/012284957641/scratchpad/';sys.path.insert(0,S+'py')
import onnxruntime as ort,numpy as np,cv2
o=ort.SessionOptions();o.intra_op_num_threads=4;s=ort.InferenceSession(S+'onnx/onnx/model.onnx',o,providers=['CPUExecutionProvider'])
i=s.get_inputs()[0];fixed=isinstance(i.shape[2],int);T=i.shape[2] if fixed else 192;P=12;st=T-2*P;ty=np.float16 if 'float16' in i.type else np.float32
for e,d in zip(sys.argv[1::2],sys.argv[2::2]):
  im=cv2.imread(e)[:,:,::-1].astype(np.float32)/255;H,W=im.shape[:2];pad=cv2.copyMakeBorder(im,P,P+T,P,P+T,cv2.BORDER_REFLECT_101);R=None;t0=time.time()
  for y in range(0,H,st):
    for x in range(0,W,st):
      r=s.run(None,{i.name:pad[y:y+T,x:x+T].transpose(2,0,1)[None].astype(ty)})[0][0].transpose(1,2,0).astype(np.float32);k=r.shape[0]//T
      if R is None:R=np.zeros((H*k,W*k,3),np.float32)
      c=r[P*k:(P+st)*k,P*k:(P+st)*k];h=min(st*k,H*k-y*k);w=min(st*k,W*k-x*k);R[y*k:y*k+h,x*k:x*k+w]=c[:h,:w]
  # 2688 px: mitad ampliación, mitad su foto (la suya pone la piel y la textura) y grano fino
  A=cv2.resize(R.clip(0,1),(2688,1512),interpolation=cv2.INTER_AREA);B=cv2.resize(im,(2688,1512),interpolation=cv2.INTER_LANCZOS4)
  O=A*.68+B*.32;g=np.random.default_rng(7).normal(0,1,(1512,2688,1)).astype(np.float32);O=O+cv2.GaussianBlur(g,(0,0),.7)[:,:,None]*.011
  cv2.imwrite(d,(O.clip(0,1)*255).round().astype(np.uint8)[:,:,::-1]);print(d,k,round(time.time()-t0,1),flush=True)
