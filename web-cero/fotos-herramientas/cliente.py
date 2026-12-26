"""TRAYECTORIA · él con un cliente en la mesa (tercera frase): el mismo tono oscuro que su retrato en blanco y negro. Solo luz y recorte, nada retocado. uso: cliente.py original.webp img/bn-cliente.webp"""
import sys,numpy as np
from PIL import Image
im=Image.open(sys.argv[1]).convert('L').crop((16,0,832,1248)); a=np.asarray(im).astype(float)/255; h,w=a.shape; yy,xx=np.mgrid[:h,:w]; xx=xx/w; yy=yy/h
s=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
b=a**1.45*.93                                                    # la foto venía mucho más clara que su retrato
b*=1-.62*s((.34-xx)/.34)*s((.52-yy)/.25)                         # la ventana
b*=1-.50*s((.24-yy)/.24)                                         # la campana
b*=1-.26*s((yy-.68)/.18)                                         # los papeles de delante no compiten con las caras
b=17/255+b*(1-17/255)
Image.fromarray((b*255).clip(0,255).astype('uint8')).convert('RGB').save(sys.argv[2],quality=84,method=6); print(im.size,np.percentile(b*255,[10,50,90]).round())
