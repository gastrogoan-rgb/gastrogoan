# endereza la tapa de la foto del dueño: textura frontal real de tela
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
import sys
p='/home/user/gastrogoan/web-cero/img/p-libro.webp';im=Image.open(p).convert('RGB');W,H=im.size;k=W/700
# esquinas de la tapa en la foto (700 px de ancho): arriba-izq, arriba-dcha, abajo-dcha, abajo-izq
Q=[(112,490),(352,399),(614,602),(352,741)]
Q=[(x*k,y*k) for x,y in Q]
w,h=900,1280
def coef(dst,src):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];B+=[u,v]
    return np.linalg.solve(np.array(A),np.array(B))
# el título corre a lo largo del lado izq→... : arriba del libro = lado arriba-izq/arriba-dcha
c=coef([(0,0),(w,0),(w,h),(0,h)],Q);im.transform((w,h),Image.PERSPECTIVE,c,Image.BICUBIC).save('tapa0.png')
v=im.resize((1400,int(H*1400/W)));d=ImageDraw.Draw(v);s=1400/W;d.line([(x*s,y*s) for x,y in Q+[Q[0]]],fill=(255,0,0),width=3);v.crop((150,700,1300,1550)).save('quad.png')
