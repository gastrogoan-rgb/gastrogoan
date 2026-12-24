# recorta los cuatro objetos (fondo blanco) conservando su sombra: objeto opaco + sombra como negro transparente
import numpy as np,sys,onnxruntime as ort
from PIL import Image,ImageFilter
S=ort.InferenceSession('../sr/modelo/isnet.onnx',providers=['CPUExecutionProvider'])
def red(im):
    a=np.asarray(im.convert('RGB').resize((320,320),Image.LANCZOS),np.float32);a/=a.max();a=(a-[.485,.456,.406])/[.229,.224,.225];o=S.run(None,{S.get_inputs()[0].name:a.transpose(2,0,1)[None].astype(np.float32)})[0][0,0];return Image.fromarray((((o-o.min())/(o.max()-o.min()))*255).astype(np.uint8)).resize(im.size,Image.BICUBIC)
I=Image.open(sys.argv[1]).convert('RGB');W,H=I.size;k=W/1536
Q={'espeto':(0,0,768,512),'cohete':(800,0,1536,505),'maleta':(0,505,800,1024),'casco':(860,505,1536,1024)}
from scipy import ndimage as nd
for n,b in Q.items():
    c=I.crop([int(v*k) for v in b]);A=np.asarray(c,np.float32);mx=A.max(2);mn=A.min(2);sat=mx-mn;L=A.mean(2)
    # sombra: gris liso y sin color. objeto: con color, oscuro o con detalle fino
    g=np.asarray(c.convert('L'),np.float32);gx=nd.gaussian_gradient_magnitude(g,1.0)
    obj=(sat>(24 if n!='casco' else 26))|(L<(78 if n!='casco' else 95))|((gx>9)&(n in('casco','cohete')))
    obj=nd.binary_closing(obj,iterations=2);lh,q=nd.label(~obj);sh=nd.sum(~obj,lh,range(1,q+1));obj|=np.isin(lh,[i+1 for i,v in enumerate(sh) if v<(260 if n in('espeto','maleta') else 9000)])
    if n=='casco':obj|=np.asarray(red(c),np.float32)>200
    lb,m=nd.label(obj);sz=nd.sum(obj,lb,range(1,m+1));obj=np.isin(lb,[i+1 for i,s in enumerate(sz) if s>500])
    # dentro, opaco; en el borde y en la sombra, el blanco se convierte en transparencia
    M=nd.gaussian_filter(nd.binary_erosion(obj,iterations=3).astype(np.float32),1.1);fondo=min(254,np.percentile(L,97)+1);B=np.clip(A/fondo,0,1);ca=1-B.min(2);ca=np.where(ca<.012,0,ca);al=M+(1-M)*ca
    F=np.where(ca[...,None]>1e-3,(B-(1-ca[...,None]))/np.maximum(ca[...,None],1e-3),0).clip(0,1)*255
    C=(A*M[...,None]+F*((1-M)*ca)[...,None])/np.maximum(al,1e-3)[...,None]
    # el borde trae blanco del fondo: se quita
    o=np.dstack([C.clip(0,255),(al*255).clip(0,255)]).astype(np.uint8);ys,xs=np.where(al>.015);p=Image.fromarray(o,'RGBA').crop((max(0,xs.min()-2),max(0,ys.min()-2),xs.max()+3,ys.max()+3));p.save('o-'+n+'.webp',quality=84,method=6);print(n,p.size)
