import numpy as np,glob
from PIL import Image,ImageFilter,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
N='/tmp/claude-0/-home-user-gastrogoan/9f1abb2c-92fd-5a33-8aab-42cccc1d20dd/scratchpad/w/node/node_modules/@fontsource/'
for a,b in(('barlow-condensed/files/barlow-condensed-latin-700-normal.woff2','bc7.ttf'),('barlow-condensed/files/barlow-condensed-latin-600-normal.woff2','bc6.ttf')):
    f=TTFont(N+a);f.flavor=None;f.save(b)
im=Image.open('tapa0.png').convert('RGB');A=np.asarray(im,np.float32);H,W,_=A.shape
# tela limpia: grano de la franja sin letras, repetido en espejo; luz general muy suave
g=A.mean(2);b=np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.GaussianBlur(24)),np.float32);hf=(g-b)[770:1060]
t=np.concatenate([hf,hf[::-1]]*3)[:H];t=t*(1.0)
Y,X=np.mgrid[0:H,0:W];luz=1.05-.10*(Y/H)+.05*(1-X/W)
rng=np.random.default_rng(5);hilo=(np.sin(X*2.1+rng.normal(0,.5,(H,1)))*np.sin(Y*2.05+rng.normal(0,.5,(1,W))))*4.6+rng.normal(0,2.2,(H,W))
base=np.array([108,111,115],np.float32)
C=(base[None,None]*luz[...,None]+(t*.42+hilo)[...,None])
# bisagra
for x0,w,v in((44,7,-26),(54,5,14)):C-= -v*np.exp(-((X-x0)/w)**2)[...,None]
# borde redondeado de la tapa
e=np.minimum.reduce([X,W-1-X,Y,H-1-Y]);C*=(.80+.20*np.clip(e/7,0,1))[...,None]
S=3;m=Image.new('L',(W*S,H*S),0);d=ImageDraw.Draw(m);f=ImageFont.truetype('bc7.ttf',131*S)
for i,l in enumerate(('LAS CRÓNICAS','DE UN CHEF','MARCIANO')):d.text((136*S,(262+i*134)*S),l,font=f,fill=255)
d.text((134*S,1100*S),'MARCOS GONZÁLEZ ANGUIANO',font=ImageFont.truetype('bc6.ttf',64*S),fill=255)
m=m.resize((W,H),Image.LANCZOS);M=np.asarray(m,np.float32)/255
sh=lambda k:np.roll(np.roll(M,k,0),k,1)
C=C*(1-(M*.90)[...,None])+np.array([20,21,23],np.float32)*(M*.90)[...,None]
C+=(np.clip(sh(2)-M,0,1)*30)[...,None];C-=(np.clip(sh(-2)-M,0,1)*26)[...,None]
Image.fromarray(C.clip(0,255).astype(np.uint8)).save('tapa.webp',quality=84,method=6)
# planetas de la NASA (dominio público), recortados
for a,o,cr in(('marte_nasa.jpg','marte',None),):
    p=Image.open(a).convert('RGB');q=np.asarray(p,np.float32).max(2);s=q>(26 if o=='marte' else 14);ys=np.where(s.mean(1)>.02)[0];xs=np.where(s.mean(0)>.02)[0];cx,cy=(xs[0]+xs[-1])/2,(ys[0]+ys[-1])/2;r=max(xs[-1]-xs[0],ys[-1]-ys[0])/2*(.985);p=p.crop((int(cx-r),int(cy-r),int(cx+r),int(cy+r))).resize((720,720),Image.LANCZOS)
    k=Image.new('L',(1440,1440),0);ImageDraw.Draw(k).ellipse((8,8,1432,1432),fill=255);k=k.resize((720,720),Image.LANCZOS);yy,xx=np.mgrid[-1:1:720j,-1:1:720j];rr=np.sqrt(xx**2+yy**2)
    B=np.asarray(p,np.float32);z=np.sqrt(np.clip(1-rr**2,0,1));l=np.clip((-.45*xx-.55*yy+.70*z),0,1);B=B*(1.12 if o=='tierra' else 1.05)*(.42+.72*l)[...,None]+255*(.10*np.clip(rr-.82,0,1)/.18*np.clip(xx+yy,0,1))[...,None]
    p=Image.fromarray(B.clip(0,255).astype(np.uint8));p.putalpha(k);p.save(o+'.webp',quality=82,method=6)
