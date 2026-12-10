# Notas de las dos referencias (paso A) — 10/12/2026

Estudiadas en un Chromium real (sin cabeza): capturas en 1440×900 y 375×812, arrastre del lienzo, clic en objetos, menú, filtros, zoom, scroll completo, y lectura de lo que cargan (scripts, fuentes, variables CSS). Capturas en el scratchpad de la sesión (`ref/`).

Límite de lo que he podido ver: veo **fotogramas fijos**, no el movimiento en vivo. Las transiciones las deduzco de varias capturas seguidas. El WebGL de Two Halves corre en software (swiftshader), y sus vídeos AV1 pueden no pintarse igual que en un móvil real.

## 1) Chef Masa — chefmasanyc.com

**Qué es por dentro**
- Webflow + jQuery 3.5.1 + **GSAP 3.12.2** (sin plugins cargados como globales: el arrastre, la inercia y el zoom los programan ellos).
- **Una sola fuente**: «Portrait 2 Web» (Commercial Type, de pago), serif fina. Toda la interfaz va en ella: menú, botones, fechas, textos.
- Colores (variables reales de su CSS): crema `#ebe6d8` (fondo), azul tinta `#141927` (texto, botón Menú, logo), crema oscuro `#d8d4ca`, gris azulado `#5e616b`, tinta al 40 % `#14192766`.
- El logo es una **firma manuscrita** en tinta, arriba y centrada, fija sobre el lienzo.

**Pantalla inicial**
- Lienzo infinito que se arrastra en cualquier dirección. Los objetos están en una **rejilla regular** (4 columnas en PC, 2 en móvil) con MUCHO aire entre ellos; la rejilla se repite al arrastrar.
- 256 enlaces a objetos (`/masa-artifacts/...`). Cada objeto es un **WebP de 1792×2400 con transparencia y la sombra ya incluida en la foto** (el CSS no añade `filter` ni `box-shadow`). Fotografía de estudio, misma luz para todos.
- Abajo al centro: botón cuadrado oscuro (☰) + «Menu» oscuro, y botón claro (ajustes) + «Filters». Abajo a la izquierda: zoom + / − (círculos con borde fino). Abajo a la derecha: «✥ Drag to explore».
- Zoom: cambia la escala del lienzo (en la captura tras «+», menos objetos y más grandes).

**Panel de un objeto**
- Al pulsar, el lienzo se **oscurece** (velo gris) y entra desde la izquierda un **panel crema de ~540 px**: el objeto grande arriba, una **capital inicial enorme** («W» de *Where the wild things are…*), la fecha en gris («October 8, 2026») y un botón cuadrado de copiar enlace. Cierre: círculo con «×».
- La URL cambia (`/masa-artifacts/at-sea`): cada objeto tiene su página propia, que sirve para compartir y para Google.

**Menú y filtros**
- Menú: panel **azul tinta** de ~540 px desde la izquierda, con 5 enlaces en serif enorme (Explore, Newsroom, Restaurants, Biography, Contact), © abajo y un sello japonés (雅) en la esquina.
- Filtros: categorías (History, Philosophy, Travel, Food and Drink, «Surprise Me»), con «Apply Filters» y «Clear All».

**Por qué funciona**: los objetos son reales y personales (su bici, sus zapatillas, una postal, una foto enmarcada, sus palillos). Cero adornos: el diseño desaparece y queda la colección. Lo que lo hace caro es la **fotografía**, no el código.

## 2) Two Halves — twohalves.co

**Qué es por dentro**
- Next.js (Turbopack) en Vercel. **5 canvas** (WebGL) y un **vídeo** (`reel-v1-av1.mp4`) repetido en las tarjetas.
- Fuentes: **Cutive Mono** (Google, libre) para titulares y detalles; **Aileron** (texto, libre) y **Voice** (NT, de pago) para frases destacadas.
- Colores: tinta `#000`, papel `#fff5ee`, papel 2 `#f2e9e2`, grises `#9a9a9a` / `#6e6e6e`, pliegue `#8c8c8c`.

**Apertura** (secuencia capturada a 0,6 s / 1,5 s / 3 s / 6 s)
1. Pantalla negra con «Two Halves™» a la izquierda y un contador «000» a la derecha (carga).
2. Se parte en dos: mitad izquierda papel, mitad derecha negra. El titular se **escribe a máquina** con cursor: «You build it Physically, | We design it Digitally.».
3. Menú arriba (Work, Services, Studio, Contact) y «Start a project ↗».

**Recorrido al bajar**
- «Selected work.»: **cubos 3D** con capturas de cada proyecto girando en órbita alrededor de una grulla de papel; se pulsan o se giran. Una **línea discontinua con un avión de papel** baja por toda la página haciendo de hilo.
- Texto del estudio que se escribe solo, con palabras en gris claro.
- «Work that moves.» y una **pila de tarjetas** grandes (captura del proyecto en un marco con relieve, cliente, año/estado, disciplinas y ↗) que pasan una a una.
- Servicios numerados (01–05) en filas con título + frase, sobre papel.
- **«Pick your ticket.»**: 4 paquetes como **tickets de comanda** (fecha, hora, «Order #01», «Server», líneas con «Incl.», «Items», plazo, total en $ $$ $$$, «Chef's note», código de barras y borde dentado). Sin precios: «Fixed quote on request».
- Equipo con nombres en mono enorme, cierre «Let's make yours.» y pie negro.

**Por qué funciona**: contraste fuerte papel/negro, una sola idea de movimiento repetida (máquina de escribir, hilo con avión) y el ticket como metáfora de hostelería.

## Lo que llevo a GastroGoan (técnica, no sus piezas)
- De Masa: lienzo de objetos reales recortados con sombra, rejilla con mucho aire, logo arriba fijo, panel lateral con la historia de cada objeto (inicial grande, fecha, enlace propio), menú en panel, filtros por categoría, zoom y «Arrastra para explorar».
- De Two Halves: apertura partida en dos con titular a máquina, servicios numerados en filas, **paquetes como tickets de comanda**, hilo conductor al bajar, contraste papel/tinta.
- Librerías: GSAP 3.12 en local (`/lib`). Three.js solo si un momento concreto lo pide.

## Lo que NO se puede copiar
- Sus fotos, sus textos, sus logotipos y su código.
- Sus fuentes de pago (Portrait de Commercial Type, Voice de NT). Cutive Mono y Aileron son libres; para la serif elegiré una libre equivalente.
