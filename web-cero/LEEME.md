# Entrada nueva (web desde cero)

- `index.src.html` + `node web-cero/build.mjs` → `index.html` (un solo fichero).
- Efecto tomado como referencia de onioncreative.studio (vídeo del dueño, 23/12). Código propio, sin librerías: malla WebGL2 en la que cada punto llega con retraso.
- Tiempos en `G`. Para ver un instante: `ggVer(segundos)` en la consola.
- **Fotos provisionales**: asesoria (Pexels 31080809, en blanco y negro) y petit (la de «chef privado» de la web actual). `app.webp` es la app real (datos de demo) en una tablet hecha en 3D.
- Textos provisionales: titular y las tres frases del menú.

## Tablet de la App
`tablet/tab.html` (three.js 0.188) + `tablet/render.mjs`: servir la carpeta en el puerto 8971 con `node_modules/three` y `tpv.png` (captura de la app a 1180x820 @2x) al lado. `SC` = carpeta de salida.
