from exporta import *
b=lee(S+'pf/m7.png').astype('float32'); l=np.asarray(Image.open(S+'bl3/l1.png').convert('RGBA')).astype('float32'); h,w=l.shape[:2]; K=1.72; W0,H0=1536,1024; B=cv2.resize(b,(int(W0*1.25),int(H0*1.25)),interpolation=cv2.INTER_CUBIC); H,W=B.shape[:2]
# la hoja en la imagen de la libreta (medida): 4 esquinas de papel útil
ALT=560/ (h) ; g=np.deg2rad(5.0); cx,cy=1352*1.25,318*1.25; c,s=np.cos(g)*ALT,np.sin(g)*ALT; M=np.float32([[c,-s,cx-(c*w/2-s*h/2)],[s,c,cy-(s*w/2+c*h/2)]])
Q=np.float32([(168,180),(634,175),(654,800),(147,800)]); P=cv2.getPerspectiveTransform(np.float32([(0,0),(700,0),(700,1000),(0,1000)]),Q); rn=np.zeros((1000,700),'float32')
for y in range(150,985,70): rn[y:y+3]=1
rn=cv2.warpPerspective(rn,P,(w,h),flags=cv2.INTER_AREA)[...,None]*(l[...,3:]>200); l[...,:3]=l[...,:3]*(1-rn*.30)+np.array([92,112,120.])*rn*.30
z=cv2.warpAffine(l,M,(W,H),flags=cv2.INTER_AREA); a=z[...,3:]/255; pm=cv2.warpAffine(l[...,:3]*(l[...,3:]/255),M,(W,H),flags=cv2.INTER_AREA)
yy,xx=np.mgrid[:H,:W].astype('float32'); luz=(1.13-.34*np.clip((xx/1.25-1200)/280,0,1)-.16*np.clip((yy/1.25-180)/300,0,1))[...,None]; pm=pm*luz*np.array([1.05,.93,.765],'float32')
o=B*(1-a)+pm; r=revela((np.clip(o,0,255)/255).astype('float32'),sat=.97,verde=.95,s=.03,grano=.010); guarda('mesa7b',r,80); print(M.tolist(),w,h)
sal('z.png',(r*255)[100:800,1150:1920])
np.savetxt(S+'pf/l1M.txt',M)

q=(M[:,:2]@Q.T+M[:,2:]).T/np.array([W,H]); print('hoja',q.round(5).tolist())
