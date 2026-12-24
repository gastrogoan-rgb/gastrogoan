import numpy as np,onnxruntime as ort
from PIL import Image,ImageOps,ImageFilter
S=ort.InferenceSession('modelo/isnet.onnx',providers=['CPUExecutionProvider'])
def mask(im):
    a=np.asarray(im.convert('RGB').resize((320,320),Image.LANCZOS),np.float32);a/=a.max();a=(a-[.485,.456,.406])/[.229,.224,.225]
    o=S.run(None,{S.get_inputs()[0].name:a.transpose(2,0,1)[None].astype(np.float32)})[0][0,0];o=(o-o.min())/(o.max()-o.min());return Image.fromarray((o*255).astype(np.uint8)).resize(im.size,Image.LANCZOS)
P=Image.open('p-mentalidad.webp').convert('RGB');c=P.crop((0,200,1100,1500));m=mask(c);c.save('perfil.png');m.save('perfil_m.png')
F=Image.open('p82.png').convert('RGB');print(F.size);c2=F.crop((300,150,1250,1150));m2=mask(c2);c2.save('frente.png');m2.save('frente_m.png')
def ver(c,m,W,n):
    # semitono: punto por celda, tamaño según luz local
    h=int(W*c.height/c.width);g=ImageOps.grayscale(c);b=ImageOps.autocontrast(g,cutoff=1);L=np.asarray(b.resize((W,h),Image.LANCZOS),np.float32)/255;M=np.asarray(m.resize((W,h),Image.LANCZOS),np.float32)/255
    k=6;out=Image.new('L',(W*k,h*k),0);from PIL import ImageDraw;d=ImageDraw.Draw(out)
    for y in range(h):
        for x in range(W):
            if M[y,x]<.45: continue
            r=(.10+.52*max(0,min(1,(L[y,x]-.04)*1.35))**.75)*k*.98
            d.ellipse((x*k+k/2-r,y*k+k/2-r,x*k+k/2+r,y*k+k/2+r),fill=255)
    a=np.asarray(out,np.float32)[...,None]/255;Image.fromarray((np.array([17,17,17])*(1-a)+np.array([179,226,191])*a).astype(np.uint8)).save(n)
ver(c,m,150,'dp.png');ver(c2,m2,140,'df.png')
