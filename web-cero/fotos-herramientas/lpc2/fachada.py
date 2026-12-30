import cv2,numpy as np
im=cv2.imread('g/32674473.jpg').astype(np.float32)/255;K=2.272
G=lambda a:cv2.GaussianBlur(a,(0,0),a.shape[1]*0+0) # sin uso
# rectifica con las esquinas de fuera de las contraventanas (escala 1000)
src=np.float32([(95,89),(957,87),(273,1421),(909,1421)])*K
# columnas a paso fijo: centros de hueco 211/529/845 -> 0,320,640 ; filas quedan donde están
c=np.float32([(211,190),(529,190),(845,188),(208,556),(529,556),(845,554),(209,946),(530,946),(847,945),(212,1313),(528,1313),(848,1312)])
d=np.float32([(210+320*(i%3),[190,556,946,1313][i//3]) for i in range(12)])
H,_=cv2.findHomography(c*K,d*K,0);R=cv2.warpPerspective(im,H,(2400,3408),borderMode=cv2.BORDER_REPLICATE)
P=int(320*K);X=lambda j:int((210-160+320*j)*K) # borde izq. de cada columna
col=[R[:,X(j):X(j)+P].copy() for j in range(3)]
Y=[(0,int(338*K)),(int(338*K),int(800*K)),(int(800*K),int(1100*K)),(int(1100*K),int(1500*K))]
# sin aires acondicionados: la franja de debajo de la fila 2, de la columna 2
y0,y1=int(668*K),int(760*K)
for j in(0,2):
    m=np.zeros(col[j].shape[:2],np.float32);m[y0:y1,int(20*K):int(300*K)]=1;m=cv2.GaussianBlur(m,(0,0),7)[...,None];col[j]=col[j]*(1-m)+col[1]*m
def monta(plan):# plan[fila][col]= columna de origen
    n=len(plan[0]);out=np.zeros((3408,P*n,3),np.float32)
    for f,(a,b) in enumerate(Y):
        for q in range(n):out[a:b,q*P:(q+1)*P]=col[plan[f][q]][a:b]
    # costuras verticales fundidas (la pared es lisa)
    for q in range(1,n):
        w=26;x=q*P;L=out[:,x-w-1:x-w].copy();T=out[:,x+w:x+w+1].copy();t=np.linspace(0,1,2*w)[None,:,None];base=L*(1-t)+T*t;g=out[:,x-w:x+w]-cv2.GaussianBlur(out[:,x-w:x+w],(0,0),9);out[:,x-w:x+w]=np.clip(base+g*.6,0,1)
    return out
# filas: 1.ª todas abiertas; 2.ª abre la 3; 3.ª abre la 3; 4.ª cerradas
F=monta([[0,1,2,0,2,1],[0,2,1,2,0,2],[2,0,2,1,2,0],[0,1,2,1,0,2]])
cv2.imwrite('fa.jpg',(F*255).astype(np.uint8));print(F.shape,P);cv2.imwrite('fa_s.jpg',cv2.resize((F*255).astype(np.uint8),None,fx=.33,fy=.33,interpolation=cv2.INTER_AREA))
