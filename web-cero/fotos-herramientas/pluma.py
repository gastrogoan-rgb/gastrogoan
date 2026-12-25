"""La letra de Le Petit Comité (Mrs Saint Delafield, licencia OFL) trae rota la «ú»: se rehace con su «u» y el acento de la «ó». uso: pluma.py original.woff2 salida.woff2"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont(sys.argv[1]); c=f.getBestCmap(); gs=f.getGlyphSet(); print(f.keys())
def cont(ch):
    p=DecomposingRecordingPen(gs); gs[c[ord(ch)]].draw(p); L=[];
    for op in p.value:
        if op[0]=='moveTo': L.append([])
        L[-1].append(op)
    return L
def caja(k):
    b=BoundsPen(gs)
    for op,a in k: getattr(b,op)(*a)
    return b.bounds
ac=max(cont('ó'),key=lambda k:caja(k)[1]); o=[k for k in cont('ó') if k is not ac]; bo=caja(o[0]); uu=cont('u'); bu=caja(uu[0]); dx=(bu[0]+bu[2])/2-(bo[0]+bo[2])/2; print('acento',caja(ac),'o',bo,'u',bu,'dx',dx)
pen=TTGlyphPen(gs)
for k in uu:
    for op,a in k: getattr(pen,op)(*a)
t=TransformPen(pen,(1,0,0,1,dx,0))
for op,a in ac: getattr(t,op)(*a)
n=c[ord('ú')]; f['glyf'][n]=pen.glyph(); f['hmtx'][n]=f['hmtx'][c[ord('u')]]; f.flavor='woff2'; f.save(sys.argv[2])
