"""Pasa las letras de la marca a TTF, que es lo que entiende Blender."""
import os
from fontTools.ttLib import TTFont
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); C = os.environ.get('GG_CACHE', '/tmp/claude-0/b3d/cache') + '/letras/'; os.makedirs(C, exist_ok=True)
for a, b in {**{'sg%d' % w: 'fonts/schibsted-grotesk-%d-normal.woff2' % w for w in (400, 500, 600, 700)}, 'mono400': 'fonts/ibm-plex-mono-400-normal.woff2', 'mono500': 'fonts/ibm-plex-mono-500-normal.woff2', 'pluma': 'web-cero/pluma.woff2', 'mano': 'web-cero/mano.woff2', 'courier': 'web-cero/courier.woff2'}.items():
    f = TTFont(os.path.join(R, b)); f.flavor = None; f.save(C + a + '.ttf')
print('letras listas en', C)
