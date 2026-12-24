import numpy as np
from PIL import Image,ImageOps,ImageFilter,ImageDraw
c=Image.open('perfil.png');m=Image.open('perfil_m.png');g=ImageOps.grayscale(c)
L=np.asarray(g,np.float32)/255;M=np.asarray(m,np.float32)/255
b=np.asarray(g.filter(ImageFilter.GaussianBlur(70)),np.float32)/255;f=np.asarray(g.filter(ImageFilter.GaussianBlur(3)),np.float32)/255
x=f-.62*b;ins=M>.8;lo,hi=np.percentile(x[ins],[2,98.5]);x=((x-lo)/(hi-lo)).clip(0,1)
h_,w_=x.shape;Y,X=np.mgrid[0:h_,0:w_];Y=Y/h_;X=X/w_;ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(((v-a)/(b-a)).clip(0,1));x=x*(1-.52*ss(.52,.92,Y)*(1-ss(.56,.62,X)))*(1-.35*ss(.16,.0,X));x=(.05+.95*x)
im=np.where(M>.5,20+x*235,0);im=Image.fromarray(im.astype(np.uint8)).resize((220,260),Image.LANCZOS);im.save('perfil.webp',quality=82,method=6)
a=np.asarray(Image.open('perfil.webp').convert('L'),np.float32)
W,H=685,810;C=4.2;o=Image.new('L',(W*2,H*2),0);d=ImageDraw.Draw(o);n=0;y=0;r=0
while y<H:
    X=(C/2 if r%2 else 0)
    while X<W:
        v=a[min(259,int(y/H*260)),min(219,int(X/W*220))]
        if v>14:
            s=C*(.16+.98*((v-20)/235))/2*1.02;s=max(.3,s);d.ellipse(((X-s)*2,(y-s)*2,(X+s)*2,(y+s)*2),fill=255);n+=1
        X+=C
    y+=C*.866;r+=1
q=np.asarray(o,np.float32)[...,None]/255;Image.fromarray((np.array([17,17,17])*(1-q)+np.array([179,226,191])*q).astype(np.uint8)).save('dp2.png');print(n)
