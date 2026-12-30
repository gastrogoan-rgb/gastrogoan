#!/usr/bin/env python3
"""LE PETIT COMITÉ · las ocasiones (30/12). Pexels, uso comercial. uso: python3 lpc-ocasiones.py <originales> <salida> [solo estas]"""
import sys;from PIL import Image,ImageEnhance
O,S=sys.argv[1:3]
# nombre: id, recorte (izq, arriba, der, abajo) en tantos por uno, brillo, color
P={'o-dos':('3171204',(0,.18,1,.92),.92,.92),'o-cata':('8775093',(.04,.02,.92,1),1.0,1.05),'o-cumple':('6555015',(.16,.04,.96,1),1.06,1),'o-empresa':('3938891',(.14,.10,.98,1),.90,.90),'o-boda':('20281151',(0,.20,1,.98),.86,.86),
'o-pedida':('5911310',(.12,.02,.86,1),1.18,1.02),'o-aniv':('3171837',(.02,0,.80,1),1.02,.98),'o-familia':('8841435',(.12,.02,1,1),.88,.86),'o-otra':('10811000',(0,.30,1,.98),1.22,1)}
for n,(i,(a,b,c,d),br,co) in P.items():
    if len(sys.argv)>3 and n not in sys.argv[3:]:continue
    im=Image.open(f'{O}/{i}.jpg').convert('RGB');W,H=im.size;im=im.crop((int(a*W),int(b*H),int(c*W),int(d*H)));w,h=im.size;R=.98
    if w/h>R:x=(w-h*R)/2;im=im.crop((int(x),0,int(x+h*R),h))
    else:y=(h-w/R)/2;im=im.crop((0,int(y),w,int(y+w/R)))
    im=im.resize((1160,int(1160/R)),Image.LANCZOS);im=ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(br)).enhance(co);im.save(f'{S}/{n}.webp',quality=80,method=6)
