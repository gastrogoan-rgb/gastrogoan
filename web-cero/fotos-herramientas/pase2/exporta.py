# Saca las fotos de la ronda del 27/12 para la web: mismo revelado para todas (nada de colores chillones ni plástico) y recortes.
from lib import *
import json
from PIL import Image, ImageDraw, ImageFont
D='/home/user/gastrogoan/web-cero/img/pase/'; rng=np.random.default_rng(3); que=set(sys.argv[1:])
def lee16(n): return np.load(S+'sr/m-'+n+'.png.npy').astype('float32')
def revela(r,grano=.013,sat=.90,verde=.80,s=.10,semilla=3):
    """r 0..1. Menos color (el verde y el naranja, contenidos), curva de película, un punto menos de nitidez y grano, más en los medios"""
    r=cv2.GaussianBlur(r,(0,0),.55)*.55+r*.45; l=(r@np.array([.3,.59,.11],'float32'))[...,None]
    h=cv2.cvtColor(r.astype('float32'),cv2.COLOR_RGB2HSV)[...,0]; g=np.exp(-((h-115)/45.)**2)[...,None]; k=sat*(1-g)+verde*sat*g; o=l+(r-l)*k
    o=o*(1-s)+s*(o*o*(3-2*o)); o=.012+o*.985; H,W=o.shape[:2]; n=cv2.GaussianBlur(np.random.default_rng(semilla).normal(0,1,(H,W)).astype('float32'),(0,0),.75); n/=n.std(); return np.clip(o+n[...,None]*grano*(.45+1.1*np.sqrt(np.clip(l*(1-l),0,1))),0,1)
def guarda(n,r,q=82): Image.fromarray((r*255+.5).astype('uint8')).save(D+n+'.webp',quality=q,method=6); print(n,r.shape,os.path.getsize(D+n+'.webp')//1024,'KB',flush=True)
def fuente(t): 
    f=S+'pf/mano.ttf'
    return ImageFont.truetype(f,t)
if 'marcos' in que:
    r=lee16('42c'); H,W=r.shape[:2]; k=2
    # motas de la pizarra
    u=(r*255).astype('uint8'); m=np.zeros((H,W),'uint8')
    for x,y in((332,550),(336,602),(332,662)): poli(m,[(x-8,y-7),(x+50,y-7),(x+50,y+7),(x-8,y+7)])
    m[:, :328]=0; g=curva(u,m,(poli(np.zeros((H,W),'uint8'),[(345,430),(520,425),(530,730),(360,735)])>0)&(m==0),2,1.0); r=(funde(u,g,m,1.5)/255).astype('float32')
    r=revela(r); T={'es':('RENTABILIDAD',['CARTA','COCINA','SALA','EQUIPO']),'ca':('RENDIBILITAT',['CARTA','CUINA','SALA','EQUIP']),'en':('PROFIT',['MENU','KITCHEN','FLOOR','TEAM'])}
    for l,(t,f) in T.items():
        a,b=760,1000; c=Image.new('L',(a,b),0); d=ImageDraw.Draw(c); ft=fuente(118 if len(t)>8 else 170); w=d.textlength(t,font=ft); d.text(((a-w)/2,70),t,font=ft,fill=255,stroke_width=1); v=Image.new('L',(a,b),0); e=ImageDraw.Draw(v); y0=70+int(ft.size*1.18); e.line([((a-w)/2-6,y0+4),((a-w)/2+w*.5,y0-3),((a+w)/2+10,y0+2)],fill=255,width=9,joint='curve')
        for i,x in enumerate(f):
            y=330+i*150; d.text((250,y),x,font=fuente(112),fill=255,stroke_width=1)
            e.line([(150,y+62),(176,y+92),(216,y+26)],fill=255,width=10,joint='curve')
        M=cv2.getPerspectiveTransform(np.float32([(0,0),(a,0),(a,b),(0,b)]),np.float32([(306,408),(532,408),(545,742),(338,750)])); q=r.copy()
        # el cliente tapa un lado de la pizarra
        tapa=np.ones((H,W),'float32'); tapa[:]=1; cab=poli(np.zeros((H,W),'uint8'),[(160,470),(320,480),(330,560),(338,610),(322,680),(330,760),(160,760)]); tapa=1-cv2.GaussianBlur((cab>0).astype('float32'),(0,0),2)
        for im,col in((c,(.12,.12,.13)),(v,(.16,.36,.24))):
            z=cv2.warpPerspective(np.asarray(im).astype('float32')/255,M,(W,H),flags=cv2.INTER_AREA); z=cv2.GaussianBlur(z,(0,0),.8)*.84*tapa; q=q*(1-z[...,None])+q*np.array(col,'float32')*1.25*z[...,None]
        # se funde con el fondo negro por la izquierda
        x=np.arange(W)/W; al=np.clip((x-.02)/.20,0,1); al=al*al*(3-2*al); o=Image.fromarray(np.dstack([(q*255+.5).clip(0,255),np.repeat((al*255)[None],H,0)]).astype('uint8'),'RGBA'); n='marcos-'+l; o.resize((1104,1283),Image.LANCZOS).save(D+n+'.webp',quality=82,method=6); print(n,os.path.getsize(D+n+'.webp')//1024,'KB')
if 'plan' in que:
    r=lee16('43d'); k=2; H,W=r.shape[:2]; u=(r*255).astype('uint8')
    # el canto dentado de la hoja, liso
    m=np.zeros((H,W),'uint8'); poli(m,[(1230,868),(1850,796),(1858,806),(1850,812),(1240,888)]); b=cv2.GaussianBlur(u.astype('float32'),(0,0),3.2); u=funde(u,b,m,1.2).astype('uint8')
    # la tableta: el panel de verdad de la app
    p=np.asarray(Image.open('/home/user/gastrogoan/web-cero/img/app/es/panel.webp').convert('RGB')).astype('float32'); a,b=p.shape[1],p.shape[0]; q=np.float32([(540,75),(714,21),(748,138),(581,196)])*k; e=q.mean(0); q=e+(q-e)*.985
    b2=int(a*.70); p=p[:min(b,b2)]; b=p.shape[0]; M=cv2.getPerspectiveTransform(np.float32([(0,0),(a,0),(a,b),(0,b)]),q); p=cv2.GaussianBlur(p,(0,0),a/420); w=cv2.warpPerspective(p,M,(W,H),flags=cv2.INTER_AREA); z=cv2.GaussianBlur(cv2.warpPerspective(np.ones((b,a),'float32'),M,(W,H)),(0,0),1)[...,None]; u=u*(1-z)+(w*.80*np.array([1,.975,.93]))*z
    # letras inventadas de los papeles: a esa distancia no se leen
    for P,s in(([(668,540),(1010,510),(985,760),(660,900)],2.6),([(2190,90),(2490,70),(2330,170),(2330,380),(2560,380),(2530,440),(2270,440)],2.4)):
        mm=poli(np.zeros((H,W),'uint8'),[(x,y) for x,y in P]); mm[(cv2.cvtColor(u.astype('uint8'),cv2.COLOR_RGB2HSV)[...,1]>92)]=0; u=funde(u,cv2.GaussianBlur(u.astype('float32'),(0,0),s),cv2.erode(mm,np.ones((5,5))),2.5)
    r=revela((u/255).astype('float32'))[:, 320:2700]; guarda('plan',cv2.resize(r,(2000,round(2000*H/2380)),interpolation=cv2.INTER_AREA),82); print('caja x0',320/k,'an',2380/k)
if 'mano' in que:
    a=np.load(S+'pf/mano.npy').astype('float32'); r=revela(a[...,:3]/255); al=a[...,3]; H,W=al.shape
    pp=poli(np.zeros((H,W),'uint8'),[(280,170),(330,165),(336,186),(290,196)]); al=al*(1-cv2.GaussianBlur((pp>0).astype('float32'),(0,0),1.5)*(a[...,:3].min(2)>120)); pp=poli(np.zeros((H,W),'uint8'),[(405,95),(436,95),(424,118),(404,130)]); al=np.where((pp>0),0,al)
    f=np.clip((np.arange(W)[None]-2)/120.,0,1)*np.clip((H-6-np.arange(H)[:,None])/46.,0,1); al=cv2.GaussianBlur(al,(0,0),.6)*f; Image.fromarray(np.dstack([r*255,al]).astype('uint8'),'RGBA').save(D+'mano.webp',quality=86,method=6); print('mano',W,H,os.path.getsize(D+'mano.webp')//1024)
if 'pola' in que:
    for n,s in(('45hoy','pola-hoy'),('45v','pola-vamos')): guarda(s,revela(lee16(n),sat=.86),82)
if 'acero' in que: guarda('pase-cartas',revela(lee16('46b'),sat=.88),82)
if 'garantia' in que: guarda('tableta',revela(lee16('51a')),82)
if 'patas' in que:
    A,V,B=[revela(lee16(n)) for n in('48a','48v','49b')]; H,W=A.shape[:2]; k=W/1344; z=np.load(S+'pf/48m.npz'); M={n:cv2.resize(z[n],(W,H),interpolation=cv2.INTER_CUBIC) for n in z.files}
    for n,i in(('patas-a',A),('patas-v',V),('patas-b',B)): guarda(n,i,80)
    CA=[['silla'],['carpeta'],['cafe'],['papeles'],['calcu'],['bola','recA','recB','rec2','lapiz'],['libreta']]; h2,w2=189,336; yy,xx=np.mgrid[:h2,:w2]; w=[]
    for g in CA:
        F=np.zeros((H,W),'uint8')
        for n in g: F|=(M[n]>40).astype('uint8')*255
        f=cv2.resize(F,(w2,h2),interpolation=cv2.INTER_AREA); f=(f>30).astype('uint8')*255
        # la sombra de cada cosa también es suya
        w.append(np.exp(-cv2.distanceTransform(255-f,cv2.DIST_L2,5)/(5.5 if g[0]=='silla' else 3.2)))
    w=np.stack(w); sala=np.clip(1-w.max(0)*1.6,0,1); w=np.concatenate([w,sala[None]])+1e-9; w/=w.sum(0); w=np.stack([cv2.GaussianBlur(q,(0,0),1.6) for q in w]); m=np.zeros((h2,w2*3,3),'uint8')
    for i,q in enumerate(w): m[:,w2*(i//3):w2*(i//3+1),i%3]=np.clip(q*255,0,255)
    Image.fromarray(m).save(D+'patas-m.webp',lossless=True,method=6)
    g=30; R=[]; x=y=alto=0; AN=1400
    for n,F in sorted(M.items(),key=lambda q:-cv2.boundingRect((q[1]>20).astype('uint8'))[3]):
        X,Y,w_,h_=cv2.boundingRect((F>20).astype('uint8')); X-=3;Y-=3;w_+=6;h_+=6
        if x+w_+2*g>AN: x=0;y+=alto;alto=0
        R.append((n,X,Y,w_,h_,x+g,y+g)); x+=w_+2*g; alto=max(alto,h_+2*g)
    L=np.zeros((y+alto,AN,4),'uint8'); med={}
    for n,X,Y,w_,h_,u,v in R:
        a=cv2.GaussianBlur(cv2.erode(M[n],np.ones((3,3))),(0,0),1.0)[Y:Y+h_,X:X+w_]; c=(A[Y:Y+h_,X:X+w_]*255).astype('uint8'); f=cv2.inpaint(c.copy(),(a<200).astype('uint8'),3,cv2.INPAINT_TELEA); c=np.where(a[...,None]<200,f,c); L[v:v+h_,u:u+w_,:3]=c; L[v:v+h_,u:u+w_,3]=a
        med[n]=[round((X+w_/2)/W,4),round((Y+h_/2)/H,4),round(w_/W,4),round(h_/W,4),*[round(q,5) for q in(u/AN,v/L.shape[0],(u+w_)/AN,(v+h_)/L.shape[0])]]
    Image.fromarray(L,'RGBA').save(D+'patas-s.webp',quality=86,method=6); json.dump({'med':med},open(D+'patas-s.json','w')); print(L.shape,os.path.getsize(D+'patas-s.webp')//1024,med)
if 'portatil' in que:
    r=lee16('50c'); H,W=r.shape[:2]; k=W/1344; u=(r*255).astype('uint8'); Q=np.float32([(582.5,207.6),(955.5,214),(926,503.5),(553,455)]) ; print('esquinas a ojo; ver pantalla.png')
    P=poli(np.zeros((H,W),'uint8'),[(x*k,y*k) for x,y in Q],2); u=funde(u,np.zeros_like(u,'float32')+np.array([12,13,14.]),P,.8)
    r=revela((u/255).astype('float32')); guarda('portatil',r,82); im=(r*255).astype('uint8').copy(); [cv2.circle(im,(int(x*k),int(y*k)),3,(255,0,0),-1) for x,y in Q]; cv2.imwrite(S+'pf/pantalla.png',im[260:760,780:1400,::-1])
    # la misma sala con las lámparas apagadas: solo queda la luz de la pantalla
    l=(r@np.array([.3,.59,.11],'float32'))[...,None]; yy,xx=np.mgrid[:H,:W].astype('float32'); osc=(l*.55+r*.45)*np.array([.20,.235,.29],'float32')
    for x,y,rx,ry in((75,80,46,34),(180,75,46,34),(525,66,70,46),(800,45,82,50),(1177,22,100,50)):# la boca de cada lámpara
        g=np.exp(-(((xx/k-x)/rx)**2+((yy/k-y-6)/ry)**2)*1.6)[...,None]; osc=osc*(1-g*.86)
    pa=np.exp(-(((xx/k-745)/330)**2+((yy/k-470)/190)**2))[...,None]; osc=osc+r*pa*np.array([.30,.33,.36],'float32'); guarda('portatil-off',np.clip(osc,0,1),78)
    c=[[(75,80),(180,75)],[(525,66)],[(800,45)],[(1177,22)]]; w=[]; h2,w2=189,336; yy,xx=np.mgrid[:h2,:w2].astype('float32'); 
    for g in c: w.append(sum(np.exp(-(((xx*4-x)/300)**2+((yy*4-y)/520)**2)) for x,y in g))
    w=np.stack(w); w/=w.sum(0); m=np.zeros((h2,w2*3,3),'uint8')
    for i,q in enumerate(w): m[:,w2*(i//3):w2*(i//3+1),i%3]=np.clip(q*255,0,255)
    Image.fromarray(m).save(D+'portatil-m.webp',lossless=True,method=6)
if 'dia1' in que:
    q=Image.open(S+'bl3/q1.png').convert('RGBA'); a=np.asarray(q).astype('float32'); H,W=a.shape[:2]; b=np.minimum(np.minimum(np.arange(W),W-1-np.arange(W))[None],np.minimum(np.arange(H),H-1-np.arange(H))[:,None]); a[...,3]*=np.clip(b/60.,0,1)
    p=Image.open(D+'plato0.webp').convert('RGBA'); c=round(p.width*.66); q=Image.fromarray(a.astype('uint8'),'RGBA').resize((c,c),Image.LANCZOS); p.alpha_composite(q,((p.width-c)//2,(p.height-c)//2)); r=np.asarray(p).astype('float32'); o=revela(r[...,:3]/255,grano=.010,sat=.95,verde=.92); Image.fromarray(np.dstack([o*255,r[...,3]]).astype('uint8'),'RGBA').save(D+'plato-duda.webp',quality=86,method=6); print('plato',os.path.getsize(D+'plato-duda.webp')//1024)
