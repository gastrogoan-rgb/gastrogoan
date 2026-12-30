import cv2,numpy as np,sys,subprocess,os
from PIL import Image,ImageDraw,ImageFont
from multiprocessing import Pool
Z=.62;U=2.272*Z # px por unidad
def carga():
    F=cv2.imread('fa.jpg').astype(np.float32)/255;F=F[:int(1085*2.272)];F=cv2.resize(F,None,fx=Z,fy=Z,interpolation=cv2.INTER_AREA);return F**2.2
HO={0:(157,102,106,190),1:(157,455,98,206),2:(157,857,107,186)}
def ho(f,c):x,y,w,h=HO[f];return x-50+320*c,y,w,h
LIN=lambda n,g=1:(cv2.imread(f'g/{n}.jpg').astype(np.float32)/255)**2.2*g
W,H=1280,720
VE={'am':(2,0),'ca':(0,2),'pa':(0,4),'tu':(0,3)}
def capas():
    A=carga();h,w=A.shape[:2];lum=A@np.float32([.11,.59,.30])
    yy=np.linspace(0,1,h)[:,None,None]
    az=np.float32([.105,.056,.034])*(1.12-.42*yy)# luz de la noche (BGR)
    cal=np.float32([.010,.045,.085])*np.clip((yy-.45)/.55,0,1)**2*1.5 # farola, desde la calle
    off=A*.55*az*1.0+(lum[...,None]*.45)*az+A*cal
    def cristal(img,f,c,val):
        x,y,ww,hh=[int(v*U) for v in ho(f,c)];img[y:y+hh,x:x+ww]*=val
    for f in range(3):
        for c in range(6):
            if (f,c) in [(0,k) for k in range(6)]+[(1,1),(1,3),(1,5),(2,0),(2,2),(2,4)]:cristal(off,f,c,.35)
    def luz(vs,k=1):
        m=np.zeros((h,w),np.float32)
        for f,c in vs:x,y,ww,hh=[int(v*U) for v in ho(f,c)];m[y:y+hh,x:x+ww]=1
        g=cv2.GaussianBlur(m,(0,0),9)*.9+cv2.GaussianBlur(m,(0,0),34)*1.5+cv2.GaussianBlur(m,(0,0),110)*1.6
        L=A*g[...,None]*np.float32([.12,.42,1.0])*1.25*k;L*=(1-m)[...,None];return L,m
    otr=[(0,0),(1,1),(1,3),(0,5),(1,5),(2,4)]
    Lo,mo=luz(otr);cor=(.35+1.2*lum)[...,None]*np.float32([.10,.36,.82])*.75 # visillos encendidos
    va=np.ones((h,w,1),np.float32)
    for i,(f,c) in enumerate(otr):x,y,ww,hh=[int(v*U) for v in ho(f,c)];va[y:y+hh,x:x+ww]=[.55,.8,.5,.75,1.,.65][i]
    Lo+=mo[...,None]*cor*va
    L={k:luz([v]) for k,v in VE.items()};return off,Lo,L
su=lambda t:(lambda t:t*t*t*(t*(t*6-15)+10))(min(1,max(0,t)))
FO=lambda s,b:ImageFont.truetype(f'S{700 if b else 400}.ttf',s)
def texto(im,lin,x,y,s,al,ic=1.06):
    if al<=0:return im
    p=Image.new('L',(W,H),0);d=ImageDraw.Draw(p)
    for r in lin:
        cx=x
        for t,b in r[0]:
            f=FO(int(r[1] if len(r)>1 else s),b);
            for ch in t:d.text((cx,y),ch,font=f,fill=255,anchor='ls');cx+=f.getlength(ch)-f.size*.045
        y+=(r[2] if len(r)>2 else s*ic)
    a=(np.asarray(p).astype(np.float32)/255*al)[...,None];return im*(1-a)+np.float32([.92,.96,.97])*a
def rama(im,k,al):# sombra para leer
    x=np.linspace(0,1,W)[None,:,None];y=np.linspace(0,1,H)[:,None,None];return im*(1-al*k*np.clip((y-.38)/.5,0,1)*np.clip(1.15-x*.75,0,1))
C=None
def marco(n):
    global C
    if C is None:
        C=(*capas(),{'am':LIN(6555015,1.25),'ca':LIN(8775093,.62),'pa':LIN(3171204,.75)})
        C[3]['ca']*=np.float32([.86,.98,1.12])
    off,Lo,L,F=C;t=n/24;h,w=off.shape[:2]
    # cámara: centro (unidades) y escala (px de pantalla por unidad)
    s0=W/(6*320)*1.0;V0=(960,530,s0)
    def en(k):x,y,ww,hh=ho(*VE[k]);return(x+ww/2,y+hh/2,W/ww*1.12)
    def mz(a,b,q):# zoom en log, con el centro que llega antes
        ls=np.exp(np.log(a[2])*(1-q)+np.log(b[2])*q);r=(1/a[2]-1/ls)/(1/a[2]-1/b[2]) if a[2]!=b[2] else q;r=1-(1-min(1,max(0,r)))**2.4;return(a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r,ls)
    A,B=en('am'),en('ca')
    if t<3.4:cam=mz((960,530,s0*1.0),(960,540,s0*1.05),su(t/3.4));k=None;q=0
    elif t<9.2:k='am';q=su((t-3.4)/2.1) if t<7.6 else 1-su((t-7.6)/1.6);cam=mz((960,540,s0*1.05),A,q)
    elif t<14.6:k='ca';q=su((t-9.2)/1.9) if t<13 else 1-su((t-13)/1.6);cam=mz((960,540,s0*1.05),B,q)
    else:k=None;q=0;cam=mz((960,540,s0*1.05),(960+20,330,s0*1.55),su((t-14.6)/3.8))
    cx,cy,s=cam;m=lambda e=1:np.float32([[s/U*e,0,W/2-cx*s],[0,s/U*e,H/2-cy*s]])
    wp=lambda i:cv2.warpAffine(i,m(),(W,H),flags=cv2.INTER_AREA if s<U else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    if s<U*.7:# reducir bien
        r=.5
        wp=lambda i:cv2.warpAffine(cv2.GaussianBlur(i,(0,0),.45*U/s),m(),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    on=lambda a:su((t-a)/.7);im=wp(off)*(1+2.6*(1-su(t/2.2)));im=im+wp(Lo)*su((t-.35)/1.4)
    for i,(kk,a) in enumerate((('am',.9),('ca',1.4),('pa',1.9),('tu',16.6))):
        lz=on(a) if t>a else 0
        if lz<=0:continue
        l,ms=L[kk];im=im+wp(l)*lz*(.85 if kk!='tu' else 1.25);mm=wp(ms)[...,None]
        if kk=='tu':im=im*(1-mm*lz)+mm*lz*np.float32([.16,.50,.98]);continue
        P=F[kk];ph,pw=P.shape[:2];x,y,ww,hh=ho(*VE[kk]);fx,fy=dict(am=(.50,.55),ca=(.45,.55),pa=(.5,.42))[kk]
        qq=q if k==kk else 0;e0=max(hh*s*1.12/ph,ww*s*1.1/pw);e1=max(W/pw,H/ph)*1.02
        e=np.exp(np.log(e0)*(1-su(qq))+np.log(max(e1,1e-3))*su(qq)) if qq>0 else e0
        sx,sy=W/2+(x+ww/2-cx)*s,H/2+(y+hh/2-cy)*s;ax=fx*(1-qq)+.5*qq;ay=fy*(1-qq)+.5*qq
        if qq>=1 or(k==kk):e*=1+.035*max(0,(t-(5.5 if kk=='am' else 11.1))/3) if qq>=1 else 1
        M=np.float32([[e,0,sx-ax*pw*e],[0,e,sy-ay*ph*e]]);src=P
        if e<.7:src=cv2.GaussianBlur(P,(0,0),.42/e)
        v=cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);g=1.55-.55*su(qq)
        im=im*(1-mm*lz)+v*g*mm*lz
    b=cv2.GaussianBlur(np.maximum(im-.35,0),(0,0),14);im=im+b*.5
    im=np.clip(1-np.exp(-im*1.35),0,1)**(1/2.2)
    tr=lambda a,b,c=.5:su((t-a)/c)*(1-su((t-b)/.35))
    a=tr(1.5,3.35);im=rama(im,.80,su((t-1.2)/.8)*(1-su((t-3.3)/.8)));im=texto(im,[[[('Esta noche,',0)]],[[('el restaurante está ',0),('en tu casa.',1)]]],52,H-128,66,a)
    a=tr(5.35,7.55);im=rama(im,.86,a);im=texto(im,[[[('Una cena ',0),('con amigos.',1)],74,50],[[('Cocino en tu cocina, sirvo y recojo. Tú, a la mesa.',0)],25]],52,H-112,74,a)
    a=tr(10.95,12.95);im=rama(im,.86,a);im=texto(im,[[[('Una cata ',0),('en el salón.',1)],74,50],[[('Cinco vinos del Penedès, y quien te los cuenta.',0)],25]],52,H-112,74,a)
    a=su((t-15.1)/.6);im=rama(im,.80,a);im=texto(im,[[[('Falta ',0),('la tuya.',1)],92]],52,H-74,92,a)
    im=im+(np.random.default_rng(n).normal(0,.010,(H,W,1)).astype(np.float32));cv2.imwrite(f'fr/{n:04d}.png',(np.clip(im,0,1)*255+.5).astype(np.uint8));return n
if __name__=='__main__':
    N=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(int(18.6*24));cv2.setNumThreads(1)
    with Pool(8) as p:list(p.imap_unordered(marco,N,chunksize=4))
