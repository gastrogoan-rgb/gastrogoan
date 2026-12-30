"""Las 25 fotos de «En cocina / En sala / En gestión» (kit3.js): una por cada punto.
   Uso: python3 app25.py <carpeta con los originales ID.jpg> <web-cero/img/app25> [nombre…]
   Originales: Pexels (https://www.pexels.com/license/: uso comercial gratis, sin citar, se pueden retocar). El número es el de la foto:
   https://www.pexels.com/photo/ID/ · descarga: https://images.pexels.com/photos/ID/pexels-photo-ID.jpeg?w=2000
   Qué se les hace: recorte 1300×1180 con lo importante a la derecha del centro, un mismo color (menos chillón, más oscuro, sombras cálidas),
   y donde salía la pantalla de otro programa, la de GastroGoan (img/app/<idioma>). Los rótulos de otros negocios se borran."""
import sys,os,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
E,O,*solo=sys.argv[1:];AQ=os.path.dirname(os.path.abspath(__file__));APP=os.path.join(AQ,'..','img','app');os.makedirs(O,exist_ok=True)
# nombre: (id, centro x, centro y, ancho del recorte (todo en fracción del ancho/alto), brillo medio, saturación)
F={'c0':(12935057,.52,.44,.62,.33,.62),'c1':(17452597,.60,.52,.96,.37,.85),'c2':(5964491,.68,.52,.62,.38,.8),'c3':(17237180,.50,.50,.80,.42,.92),'c4':(10560073,.52,.60,1,.34,.9),'c5':(5953631,.40,.52,.80,.38,.85),'c6':(26733059,.44,.50,.80,.36,.78),'c7':(8629127,.62,.55,.72,.34,.85),'c8':(36702871,.50,.72,1,.27,.92),
's0':(12935100,.38,.56,.70,.34,.68),'s1':(40242718,.52,.60,1,.36,.75),'s2':(6684773,.55,.52,.74,.4,.85),'s3':(5847661,.56,.50,.66,.33,.85),'s4':(5791668,.45,.52,.74,.36,.85),'s5':(15750727,.42,.54,.80,.23,.85),'s6':(8425199,.52,.55,.72,.24,.9),'s7':(34862454,.40,.45,.94,.28,.82),
'g0':(6372908,.44,.55,.66,.3,.8),'g1':(5648039,.56,.52,.74,.24,.85),'g2':(7680736,.48,.50,.72,.42,.62),'g3':(40495051,.50,.55,.74,.3,.85),'g4':(210679,.52,.52,.94,.33,.95),'g5':(11773871,.56,.55,.76,.42,.8),'g6':(34293528,.52,.52,.74,.22,.85)}
AN,AL=1300,1180
ID=lambda n,w=2000:cv2.imread(os.path.join(E,f'{n}.jpg')).astype(np.float32)/255
def poli(h,w,p,b=3):
    m=np.zeros((h,w),np.float32);cv2.fillPoly(m,[np.array(p,np.int32)],1.0,cv2.LINE_AA);return cv2.GaussianBlur(m,(0,0),b) if b else m
def pone(im,pant,q,luz=.92,tapa=None,difu=.8):
    """mete la pantalla «pant» en el cuadrilátero q (arriba izq, arriba der, abajo der, abajo izq)"""
    h,w=im.shape[:2];ph,pw=pant.shape[:2];s=np.float32([[0,0],[pw,0],[pw,ph],[0,ph]]);M=cv2.getPerspectiveTransform(s,np.float32(q));k=max(1,int(round(pw/np.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]))))
    if k>1: pant=cv2.GaussianBlur(pant,(0,0),k*.42)
    v=cv2.warpPerspective(pant,M,(w,h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE);v=cv2.GaussianBlur(v,(0,0),difu);m=poli(h,w,q,.9)
    if tapa is not None:m=m*(1-tapa)
    # el brillo que ya había en la pantalla: más claro hacia donde le da la luz
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);g=luz*(.94+.10*xx/w-.06*yy/h);v=np.clip(v*g[...,None]+.012,0,1)
    return im*(1-m[...,None])+v*m[...,None]
def web(l,n):return cv2.cvtColor(np.array(Image.open(os.path.join(APP,l,n+'.webp')).convert('RGB')),cv2.COLOR_RGB2BGR).astype(np.float32)/255
def piel(im,zona):
    H=cv2.cvtColor((im*255).astype(np.uint8),cv2.COLOR_BGR2HSV);m=((H[...,0]<20)|(H[...,0]>172))&(H[...,1]>95)&(H[...,2]>45);m=m.astype(np.float32)*(zona>.5);k=np.ones((9,9),np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,k)
    n,L,st,_=cv2.connectedComponentsWithStats((m>.5).astype(np.uint8));r=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>4000:r[L==i]=1
    r=cv2.dilate(r,np.ones((3,3),np.uint8));return cv2.GaussianBlur(r,(0,0),1.4)
def borra(im,pols,r=7):
    u=(np.clip(im,0,1)*255).astype(np.uint8);h,w=u.shape[:2];m=np.zeros((h,w),np.uint8)
    for p in pols:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return cv2.inpaint(u,m,r,cv2.INPAINT_TELEA).astype(np.float32)/255
def arregla(n,im,l):
    h,w=im.shape[:2]
    if n=='c0':
        z=lambda p:[(740+a*.8444,60+b*.8444) for a,b in p]
        t=np.maximum(poli(h,w,z([(790,-60),(702,117),(708,127),(842,134),(782,238),(788,250),(910,262),(910,-60)]),1),poli(h,w,z([(96,614),(120,606),(138,602),(150,610),(151,620),(134,632),(96,640)]),1))
        return pone(im,web(l,'comandas'),[(818,193),(1395,133),(1419,587),(843,616)],.95,t)
    if n=='s0':
        z=lambda p:[(150+a*.8889,300+b*.8889) for a,b in p]
        zo=np.maximum(poli(h,w,z([(510,362),(640,328),(720,360),(790,470),(810,600),(700,720),(600,620),(505,520)]),0),poli(h,w,z([(640,60),(820,60),(820,330),(735,270),(690,150)]),0))
        return pone(im,web(l,'tpv')[:, :1060],[(241,421),(764,392),(864,819),(361,970)],.86,piel(im,zo),.7)
    if n=='g0':return pone(im,web(l,'panel')[:760],[(483,408),(1152,400),(1173,818),(490,837)],.80)
    if n=='s3':
        z=lambda p:[(850+a*.7857,280+b*.7857) for a,b in p]
        im=im.copy();neg=poli(h,w,z([(100,130),(440,96),(560,800),(180,868)]),2)[...,None]
        t=poli(h,w,z([(372,740),(382,715),(420,700),(470,686),(530,694),(620,720),(640,860),(560,818),(500,806),(440,802),(395,785)]),1.2)
        return pone(im,web(l,'web-3'),z([(100,150),(441,112),(566,800),(196,872)]),.92,t,.9)
    if n=='s1' and l!='en':
        # el cartel: se quita «RESERVED» y se escribe en su idioma, con la madera del pie
        u=im.copy();T=[(655,1500),(1510,1690),(1520,1890),(1330,1860),(1230,1840),(1040,1790),(820,1752),(670,1712)];m=poli(h,w,T,0)
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);osc=((g<.62)&(m>.5)).astype(np.uint8);osc=cv2.dilate(osc,np.ones((41,41),np.uint8))
        x0,y0,x1,y1=580,1380,1640,2020;tab=poli(h,w,[(600,1350),(1590,1545),(1600,2010),(1420,1960),(1300,1860),(820,1780),(620,1770)],0);ok=(tab>.5)&(osc<1)&(g>.6);ys,xs=np.where(ok);A=np.c_[np.ones(len(xs)),xs/w,ys/h,xs*ys/w/h]
        yy,xx=np.mgrid[0:h,0:w];B=np.stack([np.ones_like(xx,float),xx/w,yy/h,xx*yy/w/h],-1)
        for c in range(3):
            k=np.linalg.lstsq(A,im[...,c][ok],rcond=None)[0];f=(B@k).astype(np.float32);mm=cv2.GaussianBlur(osc.astype(np.float32),(0,0),9);u[...,c]=im[...,c]*(1-mm)+f*mm
        tx={'es':'RESERVADO','ca':'RESERVAT'}[l];F0=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',300);bb=F0.getbbox(tx,stroke_width=2);tw,th=bb[2]-bb[0],bb[3]-bb[1];q=[(672,1522),(1492,1703),(1492,1866),(686,1682)]
        def capa(dx,dy):
            i=Image.new('L',(tw+40,th+40));ImageDraw.Draw(i).text((20-bb[0],20-bb[1]),tx,font=F0,fill=255,stroke_width=2,stroke_fill=255);M=cv2.getPerspectiveTransform(np.float32([[20,20],[tw+20,20],[tw+20,th+20],[20,th+20]]),np.float32([(a+dx,b+dy) for a,b in q]));a=np.array(i).astype(np.float32)/255;a=cv2.GaussianBlur(a,(0,0),1.6);return cv2.warpPerspective(a,M,(w,h),flags=cv2.INTER_AREA)
        def foco(a):
            b1=cv2.GaussianBlur(a,(0,0),2.2);b2=cv2.GaussianBlur(a,(0,0),7);k=np.clip(np.abs(xx-1080)/420,0,1)**1.6;return (b1*(1-k)+b2*k).astype(np.float32)
        mad=im[1830:1960,840:1240];mad=cv2.resize(mad,(900,420));mad=np.tile(mad,(1,1,1));tex=np.zeros_like(im);tex[1500:1920,650:1550]=mad;tex=np.clip(tex*1.15,0,1)
        som=foco(capa(16,18));u=u*(1-.20*som[...,None])
        for d in range(12,0,-2):a=foco(capa(-d*.55,d*.12))[...,None];u=u*(1-a)+tex*.62*a
        a=foco(capa(0,0))[...,None];return u*(1-a)+np.clip(tex*1.35+.02,0,1)*a
    if n=='g6':
        H=cv2.cvtColor((im*255).astype(np.uint8),cv2.COLOR_BGR2HSV);m=(((H[...,0]<12)|(H[...,0]>168))&(H[...,1]>110)&(H[...,2]>40)).astype(np.uint8);m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((21,21),np.uint8)),np.ones((13,13),np.uint8));return cv2.inpaint((im*255).astype(np.uint8),m,9,cv2.INPAINT_TELEA).astype(np.float32)/255
    return im
def recorta(im,cx,cy,an):
    h,w=im.shape[:2];W=w*an;H=W*AL/AN
    if H>h:H=h;W=H*AN/AL
    x=min(max(cx*w-W/2,0),w-W);y=min(max(cy*h-H/2,0),h-H);c=im[int(y):int(y+H),int(x):int(x+W)];return cv2.resize(c,(AN,AL),interpolation=cv2.INTER_AREA if W>AN else cv2.INTER_LANCZOS4)
def color(c,bri,sat):
    """un mismo color para las 25: luz media «bri», menos chillonas, sombras un punto cálidas, algo de contraste y un grano finísimo"""
    c=np.clip(c,0,1);L=(c@np.float32([.114,.587,.299]))
    # primero una curva suave (que no se coma las sombras) y lo que falte, bajando la luz de toda la foto
    g=float(np.clip(np.log(bri)/np.log(max(L.mean(),1e-3)),.72,1.22));k=np.minimum((np.maximum(L,1e-3)**g)/np.maximum(L,1e-3),2.4);c=c*k[...,None]
    m=(np.clip(c,0,1)@np.float32([.114,.587,.299])).mean();c=np.clip(c*min(bri/m,1.35),0,1);L=(c@np.float32([.114,.587,.299]))[...,None]
    c=L+(c-L)*sat;L=np.clip(L,0,1);c=c+(np.float32([-.012,.002,.014]))*(1-L)**2          # sombras cálidas (BGR)
    c=c*(1-.06*L)+0.0;s=c*c*(3-2*c);c=c*.86+s*.14
    r=np.random.default_rng(7).normal(0,1,c.shape[:2]).astype(np.float32);c=c+cv2.GaussianBlur(r,(0,0),.7)[...,None]*.011
    # los blancos, blancos: que ninguna se quede gris
    p=float(np.percentile(c@np.float32([.114,.587,.299]),99.6))
    if p<.93:c=np.clip(c,0,1)**1.10;c=c/(p**1.10)*.93
    return np.clip(c,0,1)
def guarda(c,n):
    i=Image.fromarray(cv2.cvtColor((c*255+.5).astype(np.uint8),cv2.COLOR_BGR2RGB));i=i.filter(ImageFilter.UnsharpMask(1.1,45,2));i.save(os.path.join(O,n+'.webp'),quality=70,method=6);i.resize((860,round(860*AL/AN)),Image.LANCZOS).save(os.path.join(O,n+'-m.webp'),quality=68,method=6)
for n,(i,cx,cy,an,b,s) in F.items():
    if solo and n not in solo:continue
    im=ID(i)
    for l in (['es','ca','en'] if n in('c0','s0','s1','s3','g0') else ['']):
        guarda(color(recorta(arregla(n,im,l or 'es'),cx,cy,an),b,s),n+('-'+l if l else ''))
if not solo or 'g7' in solo:# varios negocios: tres locales de noche, juntos
    a=ID(16827465);b_=ID(15979205);c_=ID(18823964);z=np.full((AL,AN,3),.066,np.float32);g=14;W=(AN-2*g)//3
    def tira(im,cx,cy,al):
        h,w=im.shape[:2];H=h*al;A=H*W/AL;x=min(max(cx*w-A/2,0),w-A);y=min(max(cy*h-H/2,0),h-H);return cv2.resize(im[int(y):int(y+H),int(x):int(x+A)],(W,AL),interpolation=cv2.INTER_AREA)
    for k,(im,cx,cy,al,b) in enumerate([(a,.40,.60,.80,.30),(b_,.62,.52,.92,.26),(c_,.45,.55,.95,.28)]):z[:,k*(W+g):k*(W+g)+W]=color(tira(im,cx,cy,al),b,.8)
    guarda(z,'g7')
# «Tres cosas» (kit4.js): una columna de 760×1240 (en el móvil se ve la mitad derecha de cada franja). La pantalla del móvil sale de la demo (img/app25/base)
R={'r0':(8327633,(.50,.42,.92),.30,.75),'r1':(36316397,(.62,.52,1),.27,.85),'r2':(6651159,(.32,.50,1),.33,.9)}
def corta(im,cx,cy,an,A,L,alto=False):
    h,w=im.shape[:2]
    if alto:H=h*an;W=H*A/L
    else:W=w*an;H=W*L/A
    if W>w:W=w;H=W*L/A
    if H>h:H=h;W=H*A/L
    x=min(max(cx*w-W/2,0),w-W);y=min(max(cy*h-H/2,0),h-H);return cv2.resize(im[int(y):int(y+H),int(x):int(x+W)],(A,L),interpolation=cv2.INTER_AREA if W>A else cv2.INTER_LANCZOS4)
for n,(i,pc,b,s) in R.items():
    if solo and n not in solo:continue
    for l in (['es','ca','en'] if n=='r1' else ['']):
        im=ID(i)
        if n=='r1':# el croma verde del móvil → el panel de la app
            h,w=im.shape[:2];ve=im[...,1]-np.maximum(im[...,0],im[...,2]);m=np.clip((ve-.10)/.14,0,1)*poli(h,w,[(1015,80),(1475,84),(1470,1015),(1015,1010)],0);m=cv2.GaussianBlur(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)),(0,0),.8)[...,None]
            t=cv2.cvtColor(np.array(Image.open(os.path.join(AQ,'..','img','app25','base',f'panel-movil-{l}.webp'))),cv2.COLOR_RGB2BGR).astype(np.float32)/255;t=t[96:];q=np.float32([(1032,97),(1459,101),(1452,1000),(1036,996)]);M=cv2.getPerspectiveTransform(np.float32([[0,0],[t.shape[1],0],[t.shape[1],t.shape[0]],[0,t.shape[0]]]),q);t=cv2.GaussianBlur(t,(0,0),.7);v=cv2.warpPerspective(t,M,(w,h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
            # el reflejo verde de la mano, fuera
            z=im.copy();z[...,1]=np.minimum(im[...,1],(im[...,0]+im[...,2])/2*1.06);im=z*(1-m)+v*.90*m
        k=Image.fromarray(cv2.cvtColor((color(corta(im,*pc,760,1240,True),b,s)*255+.5).astype(np.uint8),cv2.COLOR_BGR2RGB));k.filter(ImageFilter.UnsharpMask(1.1,45,2)).save(os.path.join(O,n+('-'+l if l else '')+'.webp'),quality=70,method=6)
