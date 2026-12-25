# Muestra de nivel (25/12/2026)

`muestra.webp`: la invitación de Le Petit Comité hecha en 3D. Al dueño le gustó mucho («insólito, potente y creativo»): es la vara de medir.

- `escena.py`: la escena en Blender. `python escena.py SALIDA.png ANCHO ALTO MUESTRAS a` (tomas `a`, `b`, `c`; `v:60` = movimiento). Necesita Python 3.13 con `pip install bpy` y dos letras en `/tmp/claude-0/b3d/`: `sg.ttf` (fonts/schibsted-grotesk-700) y `pluma.ttf` (web-cero/pluma.woff2), las dos pasadas a TTF.
- `etalona.py`: el color de cine. `python etalona.py entrada.png salida.png [escala]`.
- Materiales y objetos escaneados, licencia CC0 (uso comercial libre): api.polyhaven.com funciona desde aquí.
