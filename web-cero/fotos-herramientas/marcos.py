"""EL PASE · Marcos, para «en un mes miro tu negocio»: recorte de su foto de Trayectoria, fundido por la izquierda y por arriba. uso: marcos.py p-trayectoria.webp salida.webp"""
import sys,numpy as np
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB').crop((1130,170,2737,2016)); im=im.resize((960,round(960*im.height/im.width)),Image.LANCZOS); a=np.asarray(im).astype(float); h,w=a.shape[:2]; yy,xx=np.mgrid[:h,:w]
s=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1)); m=s((xx/w-.02)/.36)*s((yy/h)/.20)
Image.fromarray(np.dstack([a,m*255]).clip(0,255).astype('uint8'),'RGBA').save(sys.argv[2],quality=82,method=6); print(im.size)
