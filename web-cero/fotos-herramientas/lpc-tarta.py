#!/usr/bin/env python3
"""LE PETIT COMITÉ · la tarta de boda del catálogo y los sitios (30/12). Pexels, uso comercial: tarta 31243101 · local 17023023 (de pie, 34672243) · masía 36713231 · junto al mar 5864611 (de pie, 5864590).
uso: python3 lpc-tarta.py <originales> <salida>"""
import sys,math,numpy as np,cv2;from PIL import Image,ImageEnhance
O,S=sys.argv[1:]
# ── la tarta: el contorno, a mano (el fondo es casi del mismo blanco y no se separa solo); las patas del pie, fuera
im=cv2.imread(f'{O}/31243101.jpg')[720:2700,200:2000];h,w=im.shape[:2];K=4/3
P=[(247,90),(258,68),(276,84),(330,84),(480,78),(620,74),(760,74),(900,80),(1040,92),(1122,106),(1136,122),(1137,210),(1135,328),(1139,333),(1128,372),(1122,470),(1119,502),(1141,514),(1143,545),(1136,566),(1165,520),(1200,535),(1226,560),(1239,592),(1240,640),(1236,760),(1229,884),(1254,904),(1272,936),(1282,980),(1286,1030)]+[(675+612*math.cos(t),1062+358*math.sin(t)) for t in np.linspace(.02,math.pi-.02,40)]+[(68,1050),(78,1000),(96,952),(126,912),(166,884),(162,800),(157,690),(154,624),(120,610),(96,590),(79,562),(110,582),(154,602),(158,580),(176,550),(206,524),(255,503),(250,430),(244,330),(245,200)]
ss=2;m=np.zeros((h*ss,w*ss),np.uint8);cv2.fillPoly(m,[np.int32([(x*K*ss,y*K*ss) for x,y in P])],255);m=cv2.GaussianBlur(m,(0,0),9);m=np.clip((m.astype(float)-128)*1.0*.9+150-22,0,255);m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)/255
m=np.clip((m-.5)*3.2+.35,0,1);m=cv2.GaussianBlur(m,(0,0),1.6)
f=im.astype(np.float32)/255
# luz de la mesa blanca: fuera el rojo de la sala, sobre todo en el plato y el aro
L=cv2.cvtColor(f,cv2.COLOR_BGR2LAB);y=np.linspace(0,1,h)[:,None];x=np.linspace(0,1,w)[None,:]
verde=(L[...,1]<-3);baja=np.clip((y-.70)/.12,0,1)
L[...,1]=np.where(verde,L[...,1],L[...,1]*(.42-.22*baja)+.4);L[...,2]=np.where(verde,L[...,2],L[...,2]*(.62-.08*baja)+1.2)
# un poco más de volumen, que no se pierda sobre el blanco: los costados caen
e=np.clip(np.abs(x-.512)/.44,0,1)**3.2;L[...,0]=np.clip(L[...,0]*(1.035-.15*e)-1.5,0,100)
f=np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_LAB2BGR),0,1)
# el borde coge color de dentro, no del fondo
k=(m>.97).astype(np.float32);den=cv2.GaussianBlur(k,(0,0),7);rel=cv2.GaussianBlur(f*k[...,None],(0,0),7)/np.maximum(den,1e-4)[...,None];a=np.clip((.985-m)/.3,0,1)[...,None]*(den>1e-3)[...,None];f=f*(1-a)+rel*a
T=1000;o=np.zeros((T,T,4),np.float32);r=T*.965/max(w,h);n=(int(w*r),int(h*r));f2=cv2.resize(f,n,interpolation=cv2.INTER_AREA);m2=cv2.resize(m,n,interpolation=cv2.INTER_AREA);X=(T-n[0])//2;Y=(T-n[1])//2
o[Y:Y+n[1],X:X+n[0],:3]=f2;o[Y:Y+n[1],X:X+n[0],3]=m2;Image.fromarray((cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)*255).round().astype(np.uint8)).save(f'{S}/m-tarta.webp',quality=86,method=6)
# ── los sitios: a toda pantalla, tumbados y de pie, con el mismo atardecer
def sitio(n,i,caja,tam,br,co,cal):
    im=Image.open(f'{O}/{i}.jpg').convert('RGB');W,H=im.size;im=im.crop(tuple(int(v*(W if k%2==0 else H)) for k,v in enumerate(caja)));w,h=im.size;R=tam[0]/tam[1]
    if w/h>R:x=(w-h*R)/2;im=im.crop((int(x),0,int(x+h*R),h))
    else:y=(h-w/R)/2;im=im.crop((0,int(y),w,int(y+w/R)))
    im=im.resize(tam,Image.LANCZOS);a=np.asarray(im).astype(np.float32)/255;a=a**(1.08)*np.array([1+cal,1,1-cal],np.float32)*br;im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8));ImageEnhance.Color(im).enhance(co).save(f'{S}/{n}.webp',quality=78,method=6)
D=(1600,900);M=(800,1280)
sitio('d-local','17023023',(0,.04,1,1),D,.90,.74,.05);sitio('d-local-mo','34672243',(0,.12,1,1),M,.92,.92,.05)
sitio('d-masia','36713231',(.02,.04,.90,.97),D,.78,.90,.08);sitio('d-masia-mo','36713231',(.30,0,.84,1),M,.80,.90,.08)
sitio('d-mar','5864611',(.17,.47,.745,.955),D,1.10,.86,.02);sitio('d-mar-mo','5864590',(0,.10,1,1),M,1.08,.90,.02)
