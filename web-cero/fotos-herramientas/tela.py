# tapa, lomo y tela del libro: UNA sola tela de encuadernar (urdimbre y trama irregulares), para que tapa, cantos y lomo sean del mismo libro.
# uso: python3 tela.py <carpeta con bc7.woff2 y bc6.woff2 (Barlow Condensed 700 y 600, OFL)> ; deja tapa.webp, lomo.webp y tela.webp en img/libro
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
F=sys.argv[1];O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img/libro')
for n in('bc7','bc6'):
    f=TTFont(f'{F}/{n}.woff2');f.flavor=None;f.save(f'{F}/{n}.ttf')
def cir(a,sy,sx):# desenfoque que da la vuelta por los bordes: así la tela se repite sin costura
    H,W=a.shape;ky=np.fft.fftfreq(H)[:,None];kx=np.fft.fftfreq(W)[None];return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*((ky*sy)**2+(kx*sx)**2))).real
def tela(H,W,s=7):
    r=np.random.default_rng(s);n=lambda:r.normal(0,1,(H,W));u=lambda a:a/a.std()
    trama=u(cir(n(),.75,9))+.55*u(cir(n(),1.1,30));urd=u(cir(n(),11,.75))+.5*u(cir(n(),34,1.1))
    return u(trama*1.0+urd*.85+.25*u(cir(n(),.6,.6))+.18*u(cir(n(),60,60)))
B=np.array([109,113,116],np.float32)
def sella(C,M):# estampado en seco: hundido, con su filo de luz abajo
    sh=lambda k:np.roll(np.roll(M,k,0),k,1);C=C*(1-(M*.90)[...,None])+np.array([22,23,25],np.float32)*(M*.90)[...,None]
    C+=(np.clip(sh(2)-M,0,1)*24)[...,None];C-=(np.clip(sh(-2)-M,0,1)*24)[...,None];return C
guarda=lambda C,n,q=86:Image.fromarray(C.clip(0,255).astype(np.uint8)).save(f'{O}/{n}.webp',quality=q,method=6)
# tapa
W,H=1100,1564;k=W/900;t=tela(H,W);Y,X=np.mgrid[0:H,0:W];luz=1.045-.085*(Y/H)+.04*(1-X/W);C=B[None,None]*luz[...,None]+(t*5.6)[...,None]
for x0,w,v in((44,8,-30),(56,5,15)):C+=v*np.exp(-((X-x0*k)/(w*k))**2)[...,None]
e=np.minimum.reduce([X,W-1-X,Y,H-1-Y]);C*=(.82+.18*np.clip(e/8,0,1))[...,None]
Q=2;m=Image.new('L',(W*Q,H*Q),0);d=ImageDraw.Draw(m);f=ImageFont.truetype(f'{F}/bc7.ttf',int(131*k*Q))
for i,l in enumerate(('LAS CRÓNICAS','DE UN CHEF','MARCIANO')):d.text((136*k*Q,(262+i*134)*k*Q),l,font=f,fill=255)
d.text((134*k*Q,1100*k*Q),'MARCOS GONZÁLEZ ANGUIANO',font=ImageFont.truetype(f'{F}/bc6.ttf',int(64*k*Q)),fill=255)
C=sella(C,np.asarray(m.resize((W,H),Image.LANCZOS),np.float32)/255);guarda(C,'tapa',84)
# lomo: se lee de abajo arriba, como los de aquí
w,h=200,1564;C=B[None,None]+(tela(h,w,11)*5.6)[...,None];m=Image.new('L',(h*Q,w*Q),0);d=ImageDraw.Draw(m)
d.text((120*Q,w*Q/2),'LAS CRÓNICAS DE UN CHEF MARCIANO',font=ImageFont.truetype(f'{F}/bc7.ttf',66*Q),fill=255,anchor='lm');d.text(((h-110)*Q,w*Q/2),'M. GONZÁLEZ',font=ImageFont.truetype(f'{F}/bc6.ttf',50*Q),fill=255,anchor='rm')
C=sella(C,np.asarray(m.resize((h,w),Image.LANCZOS).rotate(90,expand=True),np.float32)/255);guarda(C,'lomo',84)
# la tela sola, para cantos y tapas por debajo (gris medio = el color que se le dé)
t=tela(256,256,3);Image.fromarray((128+t*6.6).clip(0,255).astype(np.uint8)).convert('RGB').save(f'{O}/tela.webp',quality=80,method=6)
