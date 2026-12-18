# Ficha técnica de chefmasanyc.com (medido el 12/12/2026)

Medido con un navegador real (Chromium) a 1440×900 y en iPhone 13 (390×664 útiles), leyendo su HTML, su CSS y su JavaScript. Solo información: no se ha aplicado nada todavía.

## 1. Tecnología
- Webflow + jQuery 3.5.1 + **GSAP 3.12.2** (cdnjs). Nada de 3D ni de canvas: todo son **imágenes WebP con el objeto recortado y su sombra ya pintada**, colocadas en una rejilla HTML que se mueve con `transform`.
- Cada objeto es un elemento de su CMS («masa-artifacts») con: imagen, categoría, texto largo, fecha. URL propia: `/masa-artifacts/<slug>` (al abrirla directamente redirige a `/?drawer=<slug>` y abre el cajón a los 3,5 s).
- Bloquean clic derecho, copiar, cortar, pegar, seleccionar texto y arrastrar imágenes.

## 2. Paleta (variables reales)
| Variable | Valor | Uso |
|---|---|---|
| `--cream` | `#ebe6d8` | fondo de la web y de los cajones claros |
| `--navy-blue` | `#141927` | texto, logo, botón Menú, botones |
| `--dark-cream` | `#d8d4ca` | bordes, hover de botones blancos |
| `--light-navy` | `#5e616b` | enlaces del menú (gris) y hover del botón Menú |
| `--navy-40` | `#14192766` | fecha bajo el texto, iconos de zoom |
| `--white` | `#fff` | botón Filtros, botones circulares |
| overlay | `rgba(0,0,0,.2)` | velo al abrir cajones (en móvil, velo crema opaco) |

## 3. Tipografía
- Todo el texto: **Portrait 2 Web** (serif de pago, Commercial Type), 16 px / 120 %, peso 400. Párrafos del cajón en peso 500.
- Enlaces del menú: Portrait 72 px / 90 %, letter-spacing −2 px, color gris `#5e616b` → blanco al pasar.
- Títulos genéricos: h1 5 vw (46 px en tablet, 32 px en móvil), h2 32 px, h3 24 px; todos con interlineado 90 %.
- La capital inicial del texto: `initial-letter: 3` (ocupa 3 líneas) y margen derecho 0,5 em.
- Copyright: Portrait 17,6 px.
- Logo: firma manuscrita «Masa» en SVG (260×92 px en PC, 180 px en tablet, 160 px en móvil), arriba centrado a 16 px, con `mix-blend-mode: difference`.

## 4. El lienzo de objetos (pantalla principal)
- **Rejilla de 16 × 16 = 256 teselas**, `display:grid; grid-template-columns: repeat(16, auto)`, padding 4 rem (64 px).
- **Separación 6 rem (96 px)** en PC; **2 rem (32 px)** en tablet (≤1024) y móvil (≤768).
- **Tesela: 250 px de ancho, proporción 4:5 (250×313)**; en móvil 160×200. La imagen ocupa la tesela entera (`object-fit: cover`); el aire alrededor del objeto ya viene dentro de la imagen (el objeto suele ocupar un 60-85 %).
- Imágenes originales de 1792×2400 px; piden la de 250 px de ancho con `sizes`.
- **Reparto**: barajan las imágenes («bolsa»: salen todas una vez antes de repetir) y **nunca ponen dos iguales tocándose**, ni en diagonal (radio 1).
- El lienzo es finito (5568×6568 px) y arranca **centrado**; no se puede salir de sus bordes (se limita).
- **Arrastre**: el objetivo sigue al ratón y la posición real lo persigue con un suavizado de **0,1 por fotograma** (sensación de «flotar»). En móvil va 1:1, sin suavizado. Rueda o trackpad también mueven. Cursor `grab` / `grabbing`.
- Un arrastre no abre el objeto al soltar (bloquean el clic si ha habido movimiento).

## 5. Entrada (al cargar), con tiempos exactos
1. **0,3 s**: aparece el logo (opacidad 0→1, 0,6 s, `power2.inOut`).
2. El lienzo empieza a **escala 0,5** y **a los 1,6 s hace zoom hasta 1** en **2 s** (1,5 s en tablet y móvil), `power3.inOut`. Hasta que acaba, no se puede arrastrar.
3. Cada tesela aparece al entrar en pantalla (margen de 200 px): **de escala 0 a 1 y opacidad 0 a 1, 0,4 s, `back.out(1.7)`**, con un retraso aleatorio de **1 a 1,8 s** en la carga inicial (0 a 0,2 s después). Esperan a que la imagen esté decodificada.
4. **3,2 s**: suben los botones de abajo (Menú, Filtros, zoom): de y +40 px y opacidad 0 a su sitio, 0,5 s, `back.out(1.7)`, escalonados 0,1 s.
5. **3,7 s**: aparece «Drag to explore» igual. Desaparece en cuanto se pulsa, se toca o se usa la rueda.

## 6. Pasar el ratón por un objeto
- La tesela crece a **escala 1,2 en 1 s, `power4.out`**; al salir vuelve a 1 en 0,6 s. No hay cambio de cursor especial ni etiqueta con el nombre.

## 7. Abrir un objeto (el cajón)
1. La tesela pulsada **se encoge a 0** (0,5 s, `power2.in`) mientras se carga el contenido.
2. Los botones de abajo bajan y desaparecen (y +40, 0,3 s, escalonado 0,05).
3. Velo oscuro `rgba(0,0,0,.2)` (0,4 s).
4. **Cajón crema de 540 px** entra desde la izquierda (x −100 % → 0, **0,5 s, `power3.out`**). En móvil ocupa todo el ancho.
5. Dentro: la **imagen grande (448×600)** aparece de escala 0 a 1 (0,5 s, `back.out(1.7)`), y después el texto, la fecha y el botón de compartir suben 10 px y aparecen (0,4 s, escalonado 0,08).
6. Contenido del cajón: padding 46 px (32 en tablet, 24 en móvil), separación 32 px. Imagen → texto con **capital inicial de 3 líneas** (puede llevar más fotos dentro) → fecha en gris → **botón cuadrado de 60 px** «copiar enlace» (icono de eslabón que se retrae al pasar y se convierte en un tick dibujado al copiar).
7. Botón de cerrar: **círculo blanco de 60 px**, arriba a la derecha (24 px), borde `#d8d4ca`, hover `#d8d4ca`.
8. Al cerrar: el cajón sale (0,4 s, `power3.in`), se va el velo y **la tesela vuelve de 0 a 1** (0,5 s, `back.out(1.7)`, retraso 0,2 s); los botones de abajo vuelven a subir.
9. La URL cambia a la del objeto (se puede compartir y el «atrás» del navegador cierra el cajón).

## 8. Barra de abajo
- Centrada a 32 px del borde inferior (24 px en móvil), separación entre piezas 4 px.
- **Menú**: cuadrado 60×60 azul marino con icono de tres rayas blancas + etiqueta «Menu» 60 px de alto, padding 0 24 px, radio 4 px. Hover: fondo `#5e616b` y las tres rayas se desplazan ±3 px alternas (0,3 s).
- **Filtros**: cuadrado 60×60 blanco con icono de tres palancas + etiqueta «Filters», borde `#d8d4ca`, radio 4 px. Hover: fondo `#d8d4ca` y las palancas suben/bajan al azar (0,4 s). Separados del Menú por 24 px.
- Al abrir los filtros en PC: el botón se vuelve círculo (radio 100 px), las palancas desaparecen y se dibuja una X; la etiqueta se cambia por las **categorías en fila** (History, Philosophy, Travel, Food and Drink, Surprise Me) que suben escalonadas (0,4 s, `back.out(1.7)`, 0,05). Cada categoría es una pastilla blanca de 36 px, radio 8, que al marcarla saca una ✕ con efecto elástico. Aparece «Clear All» con el número de filtros. El botón Menú se esconde mientras.
- Al filtrar: todas las teselas se encogen a 0 al azar (0,3 s) y se rehace la rejilla solo con esa categoría, que vuelve a aparecer con el mismo efecto de entrada.
- En móvil y tablet, Filtros abre un **cajón crema a pantalla completa** con título «Filters», casillas, botón «Apply Filters» (azul, 60 px) y enlace «Clear All».
- **Zoom** (solo PC, abajo a la izquierda a 32 px): dos círculos de 46 px con borde `#d8d4ca` (+ y −), hover blanco. Tres niveles: **1, 0,6 y 0,4**. Si el lienzo no está centrado, primero vuelve al centro (1 s) y luego hace zoom (1,2 s, `power3.inOut`). El botón del límite se desactiva.
- **«Drag to explore»** (solo PC, abajo a la derecha a 32 px): icono de flechas en cruz de 16 px + texto.

## 9. Menú
- **Cajón azul marino de 540 px** desde la izquierda (0,5 s, `power3.out`), padding 64 px 32 px 32 px; en móvil pantalla completa.
- Enlaces en Portrait **72 px**, gris `#5e616b` que pasa a blanco: Explore, Newsroom, Restaurants, Biography, Contact. Aparecen escalonados (0,4 s, `back.out(1.7)`, 0,05).
- Abajo: «© 2026 Masa» y su sello en kanji (雅).
- Cerrar: círculo azul de 60 px con borde blanco al 20 %.
- Al ir a otra página: se esconden los botones y el logo y **todas las teselas se encogen a 0 al azar** (0,5 s), y entonces cambia de página.

## 10. Otras páginas
- **Newsroom**: lista de noticias en columna centrada (foto vertical + titular con capital inicial), con filtros.
- **Restaurants**: tabla de restaurantes a la izquierda (número, nombre, dirección, «Visit») y foto grande a la derecha que cambia; en móvil, tarjetas en columna.
- **Biography**: foto panorámica arriba y texto biográfico en columna estrecha con capital inicial.
- **Contact**: un párrafo con capital inicial, email de prensa e Instagram, centrado.
- Las cuatro mantienen el logo arriba y el botón Menú abajo.

## 11. Móvil (iPhone 13)
- Logo de 160 px. Teselas de 160×200 con 32 px de separación, dos columnas visibles.
- Menú y Filtros en la misma fila abajo (sin zoom ni «Drag to explore»). Filtros abre el cajón completo.
- Arrastre sin suavizado, sin inercia; el lienzo hace el mismo zoom de entrada.

## 12. Lo que habría que adaptar para GastroGoan
- **Objetos**: imágenes 4:5 con el objeto recortado y la sombra pintada, todas con el mismo encuadre. Ya tenemos 9 (cuchillo, tablet, bandeja, marco, libro, pasaporte, bombilla-cohete, maletín e «i»), en baja resolución; para que el cajón (448×600) se vea nítido hacen falta originales de unos 1000×1250 px.
- **Tipografía**: Portrait es de pago; las candidatas propias son Gambarino (serif con carácter) o Schibsted Grotesk (la de la marca).
- **Logo**: el wordmark «gastrogoan.» en lugar de la firma, con el mismo `mix-blend-mode: difference`.
- **Paleta**: la suya es casi la nuestra (crema + tinta); cambiar el azul marino por la tinta `#1C1A17` y usar el oliva como acento.
- **Categorías de filtro**: por ejemplo Asesoría, App, Catering y Sobre mí.
- **Menú**: Explorar, Asesoría, La app, Le Petit Comité, Mi libro, Contacto.
- **Cajón**: imagen grande + texto con capital inicial + datos (precio) en gris + botón de WhatsApp + copiar enlace.
- **Páginas**: biografía y contacto se pueden hacer como las suyas; noticias y restaurantes no aplican tal cual.
