import numpy as np,sys
from PIL import Image,ImageOps
T=sys.argv[1]+'/image-';F={'socram':('78c51dc12e2e69c9f13f20fbbfeec5e75fcf40d56ac4f512ab5624a93ff0e6dc',.10),'planeta':('7e0754193797be3442ad34bf73d079c340f7f2a77284b089a6e997ba96509089',.5),'espeto':('462ee1ff0ffbf5571fe7378da4dee5ccb7035e9391d261a7605f7dc57476d441',.6),'cocina':('4a0b8b37411fdf4cdd5424ea83a70465ab53ac15e6b4e9b5a230726af42df798',.45),'vuelta':('0b7667d5c5d4d41feb1f3470a73daad7b91333c7fca359996df42cd0f200de3a',.45)}
for n,(f,y) in F.items():
    im=Image.open(T+f+'.webp').convert('L');W,H=im.size;h=int(W*1280/900);im=im.crop((0,int((H-h)*y),W,int((H-h)*y)+h)).resize((820,1166),Image.LANCZOS)
    x=np.asarray(ImageOps.autocontrast(im,cutoff=(.3,.15)),np.float32)/255;x=x**.93
    # tinta sobre papel: negro que no es negro del todo y blanco de papel
    k=np.array([18,18,19]);p=np.array([244,240,232]);Image.fromarray((k+(p-k)*x[...,None]).clip(0,255).astype(np.uint8)).save('p-'+n+'.webp',quality=66,method=6)
