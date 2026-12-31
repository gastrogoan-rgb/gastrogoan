# Entrada nueva (web desde cero)

- `index.src.html` + `node web-cero/build.mjs` → `index.html` (un solo fichero).
- Efecto tomado como referencia de onioncreative.studio (vídeo del dueño, 23/12). Código propio, sin librerías: malla WebGL2 en la que cada punto llega con retraso.
- Tiempos en `G`. Para ver un instante: `ggVer(segundos)` en la consola.
- **Las tres fotos de la entrada son del dueño** (26/12), en este orden: `img/e-asesoria`, `img/e-app` y `img/e-petit`. Las prepara `fotos-herramientas/inicio.py`, que a la de la tablet le quita el aviso «Activar Windows». Las de antes (`asesoria`, `app-oscura`, `petit`) ya no se usan.
- **El nombre va de margen a margen, medido por la tinta** (26/12, pedido suyo: «sobra mucho espacio blanco»): la «g» toca el izquierdo y la columna del punto y los iconos el derecho, en línea con la última foto (`cabe`, `tinta`, `M.dx2` en `medir`). En el móvil, las dos líneas.
- **La rueda de fotos nunca se cruza con el nombre** (26/12, pedido suyo: «no me gusta que quede por detrás de las letras»). Fuera el negativo (`mix-blend-mode`). La rueda se mide con el hueco que hay encima del nombre (`M.arriba` en `rueda3`), la foto elegida no se encoge (`sY`) y, si algo coincidiera, la foto va por delante. No volver al negativo.
- **La entrada no espera a tener todas las fotos** (26/12): el nombre se escribe ya y cada foto se espera justo antes de salir (`tope`, `LIS`). El logo y los servicios nacen ocultos; sin eso asomaban amontonados arriba a la izquierda con una conexión normal. Probar siempre con la red limitada.
- Los seis huecos están vacíos a propósito: los llena el dueño. Textos provisionales: nombres de sección y la frase de la línea.

## Tablet de la App
`tablet/tab.html` (three.js 0.188) + `tablet/render.mjs`: servir la carpeta en el puerto 8971 con `node_modules/three` y `tpv.png` (captura de la app a 1180x820 @2x) al lado. `SC` = carpeta de salida.

## Referencias en estudio (23/12)
- Entrada: onioncreative.studio (aprobada).
- Pantalla «mundo GastroGoan», sin scroll: dirtyhands.space (elegida por el dueño el 23/12: blanco, fila de piezas y nombre gigante). reframehk.com, descartada.
- **Norma del dueño**: la referencia se replica igual; solo se cambia la letra y el contenido. Nada de dibujos ni de lo anterior.

## Dónde se ve
- https://gastrogoan-nueva.pages.dev: se publica sola con cada push a esta rama que toque `web-cero/` (`.github/workflows/web-cero-vista-previa.yml`). El diseño anterior sigue en la rama `claude/web-nueva-cursor`; ojo: un push allí en `web-nueva/` volvería a ponerlo.

## La salsa
- Material líquido hecho en el shader (`salsa()`), sin imágenes. `modo` 1 = cae sobre la foto; 2 = se escurre del hueco; 3 = sube al pasar por un hueco. El brillo se atenúa detrás del nombre (`M.lg`). Si el aparato va lento baja la resolución, no la fluidez.

## Portadas de los huecos
- En reposo, blanco y negro; al pasar o tocar, color y un acercamiento lento. La salsa, al escurrirse en la entrada, va descubriendo la foto.
- Añadir una: `img/p-<nombre>.webp` (color) y `img/p-<nombre>-bn.webp`, y su línea en `FOTOS` de `build.mjs` (índice del hueco, y punto de interés x,y).
- `p-trayectoria`: imagen de Gemini del dueño (23/12); solo se ha tocado encuadre, luz y color, no la cara.
- Tratamiento común (ImageMagick): viñeta suave centrada en la persona, contraste 7x10, saturación 82; BN: gamma 1.12, curva 3x42%.

## La rueda (al tocar un hueco)
- Referencia: el vídeo del dueño de dirtyhands.space (23/12). La usan TODAS las secciones. `rueda3(C)`: tiempos en `R`; todo depende solo de `C`, así que «Volver» es lo mismo al revés (x1,75).
- La elegida va en color; una sección sin foto lleva la salsa. `ggSec(hueco, segundos)` enseña un instante.
- Acabado (23/12, segunda vuelta): sombras, desenfoque por distancia y por velocidad, brillo satinado, reverso negro con el logo (`imprimir()`), cartas con su nombre mientras no hay foto, letras que caen con gravedad. Los movimientos se solapan a propósito: no dejar paradas entre uno y otro.
- La página de cada sección es de momento un papel con su título y sus líneas: falta el contenido, lo da el dueño.
- `p-mentalidad`: imagen de Gemini del dueño (23/12). Se recolocaron «DISCIPLINA», «FOCO» y «SABOR / TEXTURA» 12 % a la izquierda (`tablet/pared.html`) para que no se partan en el hueco estrecho, y se borró un «disciplina» repetido.
- `p-libro`: imagen de Gemini del dueño (23/12). Tela del libro aclarada para que se lea el título, ventana bajada de luz y ancho comprimido un 7 % para que el libro quepa entero en el hueco.
- `p-libro` (2.ª versión): el dueño vio reflejos en el título; se borró y se reestampó mate en perspectiva. `p-asesoria`: brújula sobre escandallo (Gemini); se desenfocaron los garabatos, «NN» pasó a «NW», lista y libreta con textos reales. Las dos con `tablet/retoque.html` (?q=libro | ?q=ase).
- `p-app`: foto de Gemini del dueño con la pantalla sustituida por una captura REAL de la app (`tablet/pantalla.html` + `home790.png`, 790x560 @3x: a tamaño de tablet pequeña para que los textos se lean; primero se ilumina la foto y DESPUÉS se monta la pantalla, si no queda gris); el fondo, algo más desenfocado porque llevaba letras inventadas. Si cambia la pantalla de inicio de la app, se repite la captura.
- `p-petit`: imagen de Gemini del dueño, apaisada; escena ampliada 250 px por arriba (espejo del fondo desenfocado) y 70 por abajo para que la bandeja quepa en el hueco. Con esta, las seis portadas están puestas.
- Las portadas se pintan en un `<canvas>` a la medida exacta del hueco (`amedida`): el navegador, al encoger de golpe una foto grande, rompía las letras de la pantalla de la App (captura del dueño, 23/12). No volver a `background-image` en los huecos.
- Iconos de correo y WhatsApp: círculos del tamaño del punto, encima de él (`#wa`); el nombre va al 93,5 % del ancho. Al pasar por una sección, su texto se marca con rotulador (`.rot`, dos pasadas), no con una línea: lo pidió el dueño.

## Referencias para «Trayectoria» (23/12, por decidir con el dueño)
- mugaritz.com/about (recomendada): nombre gigante fijo, pantalla en dos mitades (chef | asesor), palabras enfrentadas, año enorme partido, «Abrir» agranda una mitad. patrickheng.com: camino horizontal. jackiezhang.co.za/about: libreta y polaroid. dualfroz.com (la del dueño): capítulos que se construyen y frases marcadas (nuestro rotulador).
- Miradas y descartadas: Berasategui, Ramsay, Quique Dacosta (texto y fotos sin más), Dennis Snellenberg, Cyd Stumpel, Niccolò Miranda, Aristide Benoist.
- NO hay ni un dato escrito de la trayectoria del dueño en el repositorio: se lo tiene que contar él. No inventar.
- jorgerieraflores.com (del dueño, 23/12): titular partido por la foto de los ojos, notas a mano que se escriben solas, lista «lo que hago | cuándo me llaman», polaroids que se mueven con «Ordenar» y «Barajar», tono con humor. Mezcla acordada para Trayectoria: DualFroz + Mugaritz + esta, siempre con el estilo de la portada (blanco, negro, verde). Antes de montar cada bloque se cierra con el dueño QUÉ entra.

## Trayectoria: el viaje (`viaje.js`)
- Idea del dueño (23/12): al tocar la foto se va DIRECTO a «Hoy es…», dice cuántos días hace que empezó y rebobina solo hasta 2012 (escuela de hostelería de Castelldefels, 16 años). De ahí se irá montando el resto hacia delante. Norma suya: nada de párrafos, todo visual.
- **1.ª versión RECHAZADA** (ventana con sol, papel, losa verde, nota a mano, polaroid): «se nota que lo has hecho tú». Lección: copiar una referencia de primer nivel y no añadir adornos. Una sola idea por pantalla.
- **2.ª versión**: coreografía de omegawatches.com/chronicle (letras que salen del desenfoque en orden suelto, año gigante, cifras que ruedan con los bordes fundidos, línea de años abajo) sobre foto a sangre con letra enorme (exoape.com/studio). El fondo es siempre la MISMA foto, que se desenfoca y pierde el color.
- `ggViaje(segundos)` enseña un instante; tiempos en `VT`. **`V_INICIO` es PROVISIONAL (17/09/2012)**.
- Cuando el dueño pase una foto de 2012: el desenfoque se aclara sobre ella al llegar al año.
- `p-trayectoria` es ahora panorámica (1564x1152): la original, su borde izquierdo en espejo y fundido a negro, para llenar la pantalla con sitio para el texto. La cara no se ha tocado.
- Nada de luces que parpadeen a pantalla completa (epilepsia): la luz pasa despacio.

## Trayectoria, hacia delante (`paradas.js`)
- Historia contada por el dueño (23/12). Once paradas en `PAR`: frase grande `t`, apoyo `s`, año `a`, foto. **Todo el pasado en blanco y negro; el color solo vuelve al llegar a hoy**, con la misma foto del principio, y ahí los enlaces a los tres servicios. Una frase por pantalla.
- Se avanza con rueda, dedo, flechas o «Siguiente». `ggParada(p)` enseña un instante (2.5 = entre la 2 y la 3).
- Efectos copiados: telón curvo con paralaje y rótulo infinito (Exo Ape), pantalla partida que se cruza (Mersi), carrete de países (Omega), apagón del covid (`fun:1`).
- Años e historia: **confirmados por el dueño el 26/12/2026** («la trayectoria es correcta»). No inventar títulos.
- **Fotos de `v/` provisionales** (Pexels; al food truck se le borró el rótulo ajeno). Se cargan aparte, al entrar en Trayectoria. Hay que cambiarlas por las suyas: su food truck, su local, sus prácticas, sus países.

## Trayectoria: las once paradas, RECHAZADAS (24/12)
- «No me mola nada, tiene que ser más interactivo, que al hacer scroll vaya interactuando». Eran diapositivas: pasar y mirar. Sigue publicada solo hasta que haya sustituta.
- Referencia que manda ahora: **jorgerieraflores.com**. Página continua: el titular se queda clavado y se transforma con el scroll (tramo fijo de ~2,3 pantallas), notas a mano que se escriben al llegar, foto de ojos que se abren y se cierran, tarjetas con piezas vivas que cambian de orden en cada visita, lista «qué | cuándo me llaman», polaroids que se arrastran con «Ordenar» y «Barajar». Un titular corto por bloque y humor.
- Forma de trabajo pedida por el dueño: PASO A PASO, un bloque cada vez y con su visto bueno.

## Trayectoria · bloque 1: «¿Quién soy?» (`quien.js`, 24/12)
- Pedido del dueño con captura: copia del «Who am I?» de jorgerieraflores.com, SIN fotos de fondo. Al tocar Trayectoria, la carta acaba la vuelta por su reverso negro, y ese negro se abre y es el fondo.
- El scroll encoge el titular y enciende el texto palabra a palabra; la nota a mano se escribe, se borra y cambia (`YO.notas`); las letras se apartan del ratón. `ggYo(scroll 0-1, segundos)` enseña un instante.
- Textos PROPUESTOS, pendientes de su visto bueno.
- **Bloque 2 (siguiente)**: la trayectoria en formato VÍDEO que empieza y acaba y cuenta toda la historia, sin fotos de fondo.
- Lo rechazado está en `antes/` (viaje, paradas y fotos): no se publica; sirve por los años y el orden de la historia.

## Trayectoria · bloque 2: la formación (`formacion.js`, 24/12)
- El dueño dio por bueno el estilo del bloque 1 («ahora sí vamos guay») y pasó dos textos largos; se condensaron en tres frases con sus palabras. «¿Quién soy?» se convierte en «Soy Marcos.» con el scroll.
- Todo lo mueve el scroll y cada efecto SIGNIFICA lo que cuenta: el año gira hacia atrás; un «Grado medio» se parte en dos; «Grado superior» sube en escalera; Aponiente y ABaC se cruzan en un muro; los números se descifran en «Máster»; lo aprendido cae y se coge y se lanza (matter.js 0.20, MIT, dentro del fichero).
- `ggFo(0…10.3)` enseña un instante. Tramos en `FR`; ritmo en `FU` (también en el alto `.fo-largo` del CSS: cambiarlos a la vez).
- La nota a mano va anclada para que la flecha no pise letras: lo comprueba el recorrido (`foreal.mjs`, borrador de sesión).
- Años: confirmados (26/12). Lo que cae son temas que ha nombrado él, NO títulos.
- **Siguiente (bloque 3)**: 2019 Morro Fino food truck → covid → local → gestión → Europa → hoy.

## NORMA DEL DUEÑO (24/12): copiar, no crear
- «No quiero que crees tú nada, solo quiero que copies todo. Si tienes que crear algo me lo dices y ChatGPT o Gemini me lo hacen». Nada de dibujos, ilustraciones ni efectos inventados: cada parte sale de una referencia vista, y lo que falte se le pide con el texto listo para pegar.
- Se retiró sin publicar un borrador de Morro Fino → hoy con furgoneta, persiana y balanza dibujadas aquí.
- Propuesto, pendiente de su respuesta: food truck y local (Exo Ape, con imágenes suyas), covid, gestión, Europa y final (Jorge Riera).
- Pendiente ya pedido: que las piezas de «Y sin parar.» caigan siempre derechas y legibles, sin que ninguna se escape de la pantalla.

## Trayectoria · bloque 3: de Morro Fino a hoy (`camino.js`, 24/12)
- Todo copiado: food truck y local de Exo Ape (imagen que crece / telón que sube, titular grande); covid, gestión, Europa y final de Jorge Riera (titular que se apaga, listas de líneas, titular que cambia y un botón blanco).
- Imágenes del dueño (hechas con IA, 1344x756): `img/truck.webp` e `img/local.webp`. Como el rótulo ya dice MORRO FINO, el titular dice «Sobre ruedas.» y «Con paredes.». En vertical la furgoneta pasa de lado con el scroll.
- Frase final APROBADA: «Antes cocinaba platos. Ahora cocino negocios.»
- Europa sin fotos: banderas oficiales (flag-icons, MIT, en `banderas/`). Las frases de cada país y las de gestión están redactadas aquí a petición suya («pon cosas que me pongan en valor»): **pendientes de que las confirme**.
- Lo que cae en «Y sin parar.» se endereza solo y no se escapa (`derecha`, `piDentro`).
- Años: confirmados por el dueño el 26/12/2026.

## Trayectoria · 2.ª vuelta (24/12): «es un 6 y necesito un 9»
Crítica del dueño: monótono; necesita más diferencia de formato, diseño, interacción y efectos SIN perder la línea. Copiar de más webs. Sin prisa, con resultado. Sin ningún CTA en Trayectoria (irán en los negocios).
Cada paso va numerado (1, 2, 3… hasta hoy) y tiene su mundo:
- Entrada: al tocar la foto de la portada, flecha a mano «por cierto, este soy yo 😉».
- Cuenta atrás: «Hace 5.xxx días que empecé mi carrera en el mundo gastronómico» y luego el año hacia atrás.
- 1 Grado medio (negro) · 2 Grado superior (blanco) · 3 Aponiente/ABaC (verde) · 4 Máster (negro) · 5 Y sin parar (blanco)
- 6 (2019) «Empiezo mi aventura emprendiendo»: truus.co, frase de lado con letras que caen; nota «no sé dónde me meto» con carita; la foto nace y crece como en telescope.fyi
- 7 Covid: linterna con el cursor o el dedo · 8 Local: telón (exoape)
- 9 «Pero… cocinar no basta»: la foto del local se encoge dentro de la frase (telescope al revés). Cerró porque necesitaba seguir aprendiendo y ver la vida real, no la que te enseñan en la escuela
- 10 Países SIN descripción, en ESTE orden: Suecia, Holanda, Noruega, Suiza, Dinamarca, Noruega. Panel de aeropuerto (split-flap)
- 11 (2025) «Voy encontrando mi mejor versión»: tres vías, asesoría, software-app y catering; abanico de cartas de truus.co
- 12 Hoy: «experto en negocios gastronómicos», su foto con el rótulo gigante (dennissnellenberg.com) · cierre: «Antes cocinaba platos. Ahora cocino negocios.»
- El dueño traerá imágenes NUEVAS de Morro Fino con su logo (las actuales son IA): se cambian `img/truck.webp` y `img/local.webp`.

## Trayectoria · 3.ª vuelta (24/12): «un 7, necesito el 9»
- Transiciones de verdad: los textos ya NO se desvanecen; cada paso es una capa que TAPA a la anterior (`EN`, `wClip`: u telón curvo, k escalera de columnas, c círculo, x diagonal, f láminas) mientras la de abajo se mueve con paralaje.
- Cuenta atrás: «Hace 14 años» (con tantos números se veía forzado). Paso 1 dice dónde empezó; paso 5 «Cursos sin parar.»; paso 6 «Mi primera empresa.» con nota «de pxxa madre 🍔» (texto del dueño).
- Paso 7: la foto pierde el color a tirones, se rompe en 14 tiras que se caen, y las dos líneas caen como golpes. (La linterna se quitó: «no se ve bien».)
- Paso 12: la frase va en la parte negra, no sobre él. Cierre: «Antes cocinaba platos.» → «Ahora cocino estrategias con sabor a éxito.» y botón «Volver al inicio» (pedido por él, además del de arriba).
- Cursor redondo que invierte lo que toca: cuberto.com (`#cu`, solo con ratón).
- `mirar.sh`/`fot.mjs` de la sesión enseñan instantes con `k<paso>-<0..1>`; `window.ggFR` da los tramos.

## Trayectoria · 4.ª vuelta (24/12): «7,5, púlelo tú de arriba abajo»
- Imágenes NUEVAS del dueño (local y food truck de remolque, con su lema «Gastronomic fast good»), etalonadas aquí: la food truck cálida y luminosa (para que el apagón del covid golpee) y el local de noche.
- Pedido: nota «hacía burgers de pxxa madre 🍔», «Hoy puedo decir que soy…», nota «sí, el mismo» fuera de la cara.
- Autocrítica aplicada: presentación más corta y más grande, y se hunde al entrar la cuenta atrás; máster con el mar de cifras de dualfroz.com (canvas `#nu`); el rótulo del local se enciende como un neón y dice «Y vuelvo a abrir.»; etiquetas de abajo sin repetir; cierre: el punto de «platos.» se vuelve verde, crece y llena la pantalla, y sobre él «Ahora cocino estrategias con sabor a éxito.».

## Trayectoria · 5.ª vuelta (24/12): «un 8; profesionalízalo, que sepa a GastroGoan, sin añadir»
- **La voz de la casa es la del logo** (norma para TODA la web): minúsculas, una parte fina (400) y otra gruesa (700), y el punto final verde (`voz`/`letras` en quien.js; «*» marca lo grueso). Fuera las mayúsculas y los contornos heredados de las referencias.
- Colores: negro #111, blanco, verde claro #b3e2bf y el verde del punto del logo #4a6352 (paso 10). El punto es claro sobre oscuro y oscuro sobre claro.
- **Lógica de las transiciones**: dentro de un capítulo, telón/escalera/láminas; cada capítulo nuevo (6, 10 y el cierre) NACE del punto del titular anterior (`puntoDe`, `foPt`).
- Paso 11: «Poco a poco voy encontrando mi mejor versión.» (pedido).

## Trayectoria · 6.ª vuelta (24/12): «un 8,3»
- Datos del dueño: UN AÑO de prácticas (Aponiente, ABaC y Hotel Arts); fuera del 22 al 26 (el año avanza mientras se llena el panel); «mejor versión» ya es 2026; «Pero… saber cocinar no basta.»
- Fotos ampliadas con Real-ESRGAN desde los ORIGINALES (`fotos-herramientas/`: sr.py amplía, monta.py suma el etalonaje aprobado y un grano fino): retrato 2737x2016, food truck y local 2400x1350. La cara no se ha retocado. En la pizarra se corrigió la errata de la IA («BUREERS» → «BURGERS»).
- Caritas y burger: Fluent Emoji 3D (Microsoft, MIT) en `caras/`; iguales en todos los aparatos. Nada de emojis del sistema.

## La película y Mentalidad · 1.ª toma (24/12)
- **NORMA para los SEIS apartados (dueño): se entra y solo hay que mirar.** `pelicula.js`: el tiempo mueve el scroll según un guion por apartado (`guion0`, `guion1`: capítulos → [posición, segundos]); botones atrás / pausar-seguir / adelante; rueda, dedo o flechas y manda la persona; espacio pausa. Con «reducir movimiento» no arranca sola. Trayectoria 87 s, Mentalidad 53 s. Un apartado nuevo = su `guionN` + `peInicia(...)` + `peY()`.
- **NORMA: la historia se cuenta en PASADO hasta llegar a hoy.**
- **Mentalidad** (`mentalidad.js`). 1-2 copia de **minhpham.design**: la frase se enciende palabra a palabra y un círculo enseña OTRA frase debajo; aquí el círculo es el punto final verde, que crece y vuelve a ser punto; con ratón, la lente lo sigue. En la última solo cambia una palabra (único/raro). 3 copia de **mugaritz.com/about**: la página baja y se parte; al abrir un lado, su color cubre la pantalla y sale una frase a mano.
- ⚠️ La **máquina de escribir** es de El libro y, desde el 26/12 y porque lo pidió el dueño, también de la hoja de Le Petit Comité. En ningún otro sitio.
- Frases propuestas por nosotros, pendientes de su visto bueno: las cuatro de debajo de la lente, los siete pares de palabras y las dos frases a mano.
- Pruebas (en el scratchpad de la sesión): `peli.mjs` (película y botones, pc y móvil), `pisa.mjs` (que el reproductor no pise textos, 4 tamaños), `todoreal.mjs`.

## Mentalidad · 2.ª toma: el rodillo (24/12)
- El dueño aprobó la entrada y rechazó la lista quieta de palabras («lo que todo el mundo espera encontrar»). Pidió un bucle hacia abajo en cada lado y palabras potentes de empresa, gastronomía y sociedad.
- **Rodillo sin fin** (`RU`, `ruPaso`): copia «Looping Words with Selector» de osmo.supply. Arranca como una tragaperras y cae siempre en la pareja 0 (Cicatriz/Título); luego va de pareja en pareja y la derecha contesta 0,1 s después. Va por reloj, no por scroll: sigue girando al acabar la película; solo lo para el botón de pausa. La rueda y el dedo le dan cuerda.
- **20 parejas, cada una con dos frases** (`ME_P`: palabra mía · la contraria · lo que pienso · lo que me dicen). Abierto un lado, el rodillo sigue y la frase cambia con la pareja. Botones: «Lo que pienso | Lo que me dicen». Pendientes del visto bueno del dueño.
- ⚠️ Fallo que tapaba la 1.ª toma: `.papel` (portada) quedaba por encima de la mitad izquierda en el ordenador y se comía clics y rueda. Ahora `pointer-events:none` (menos «Volver»). Al probar una pantalla nueva, pulsar DE VERDAD en las dos mitades.
- Pruebas: `rodillo.mjs` (arranque, bucle, pausa, rueda, clics) y `caben.mjs` (40 frases en 7 tamaños, de 320 a 1920).

## Mentalidad · 3.ª toma: «un punto que dice, parte y te dibuja» (24/12)
- El dueño puntuó la 2.ª con un 5. **Descartado, no volver a proponer**: foto al entrar, texto que se enciende palabra a palabra, lente que tapa la frase, «raro», efecto ruleta/muelle, parejas marcadas en el centro.
- **Un solo protagonista, el punto del logo**: cierra la frase → baja y dice algo DEBAJO (nunca encima) → se estira en línea y abre la pantalla en dos → la pantalla se cierra, vuelve a ser punto y estalla en ~17.000 que dibujan su perfil → acaba entre sus dedos y cierra las frases del final. En «una mente abierta» la cabeza se deshace al aire, sin parar.
- Las palabras bajan a velocidad constante (`meCae`), se apagan abajo y vuelven por arriba. La película abre la derecha, vuelve, bajan, abre la izquierda.
- Color por acto: verde del punto #4a6352 → verde claro/blanco → negro. La carta de la portada da la vuelta y su reverso verde llena la pantalla (tejer 27).
- Retrato: `img/perfil.webp` (220×260, 4 KB; 0 = fondo, 20-255 = luz), hecho de p-mentalidad con recorte u2net y `perfil.py`. WebGL propio con gl.POINTS (`MIL`, `ptPinta`), un punto por celda al tresbolillo. Técnica de «Interactive Particles» (Bruno Imbrizi, Codrops; licencia libre, también comercial). El ratón aparta los puntos.
- «|» en `ME_Z` fuerza el salto de línea. Pruebas: `encaja.mjs` (nada cortado ni pisado, 9 tamaños) y `tira.mjs` (fotos de la película en marcha).
- Retoque del dueño (24/12, «muy bien»): el inicio de Mentalidad va en NEGRO con texto blanco; en verde solo el punto y lo que dice. Si el aparato va justo, el retrato baja de resolución solo (`MIL.q`), nunca de fluidez.

### Mentalidad · 4.ª toma (25/12, dictada por el dueño)
- **El punto dice TRES cosas por frase** (`ME_T[i][1]`, tiempos en `ME_V`): se abre, se cierra en punto y se abre con la siguiente. Nada de citas inventadas de otras personas.
- **Dos columnas con cabecera**: izquierda «Como lo veo yo», derecha «Como lo ve la sociedad». Cada fila es LA MISMA cosa vista de dos maneras (`ME_P`); las primeras de la lista son las que se ven en la película, así que delante van las que más pegan (mismo orden en los tres idiomas).
- Al abrirse un lado, ocupa toda la pantalla y se escribe a mano (`ME_F`, tres tandas; `*…*` = rotulador). Primero la sociedad y después él, para que su respuesta cierre: el dueño tiene que salir bien parado.
- **Retrato nuevo** (`fotos-herramientas/perfil.py`): busto sin brazo (la mano se apoyaba en una pared que ya no está y salía suelta). En «una mente abierta» la parte de arriba de la cabeza se deshace en puntos.
- **Final (25/12, 2.ª vuelta)**: la tapa que se abría la descartó el dueño («muy forzado»): no volver a ella. Ahora la propia frase se hace puntos (`meTinta`: un punto por celda de letra), sube, le entra por la cabeza y cada punto se queda en un sitio del retrato (`aT`); el punto verde entra el último, una onda recorre la cara y el retrato pasa al centro (`meCaja`, `G.r2`) deshecho por los bordes.

## El libro · 1.ª toma (24/12): «Las crónicas de un chef marciano»
- ⚠️ **NORMA DEL DUEÑO: si hace falta una imagen, se le PIDE** con el texto listo para ChatGPT/Gemini; las hace muy bien y rápido. No buscarlas ni generarlas aquí.
- Copia **cardendenboy.com**: mesa clara, título gigante que se teclea (escribe «normal», borra, «marciano.»), el libro en 3D y objetos con historia alrededor; se abre, se escribe solo y acaba en el botón.
- **Socram** = Marcos al revés: cocinero con casco de astronauta antiguo, sin cara. Cinco fotos (`img/libro/p-*.webp`, 820×1166) y cuatro objetos recortados con su sombra (`o-*.webp`, `objetos.py`). Marte es de la NASA (PIA00407, dominio público): la primera que se probó era de la ESA (CC BY-SA) y se descartó.
- El libro (`libro.js`): WebGL propio, sin librerías. Hoja que se curva en 22 tramos con el borde de fuera por delante (`liHoja`), pliegue del lomo, sombra en la mesa. Cada página es un lienzo; la máquina escribe SOBRE el papel (`liTeclea`, Courier Prime, licencia OFL) y corrige con x encima (`~palabra~`; con `_` si son dos).
- El golpe: «Se llamaba | Socram.» → pasa la hoja → «Marcos. | Casi todo lo que cuenta ~es mentira~ me pasó a mí.» Las dos palabras ocupan el mismo sitio por las dos caras.
- En vertical la cámara enseña primero la foto (página izquierda) y luego va al texto.
- **Botón «Quiero el mío»**: hoy abre WhatsApp con la reserva escrita, porque el libro no está terminado. Para venderlo: rellenar `LI.compra = {url, precio}` y pasa a «Comprar el libro · precio» sin nota.
- Tapa: enderezada de la foto de la portada y vuelta a estampar (`tapa.py`). Provisional hasta que esté la definitiva.
- PENDIENTE antes de publicar en el dominio: la página pesa ya 3,9 MB en un solo fichero; sacar las imágenes a ficheros aparte.
- Pruebas: `encajal.mjs` (9 tamaños), `tiral.mjs` (en marcha, pc y móvil).

### El libro · 3.ª vuelta (25/12, dictada por el dueño: «está bien, sigue con esta base pero potenciarlo»)
- **Se presenta**: la máquina escribe «Te presento mi libro.», lo borra y escribe el título. El libro entra de pie, enseña el lomo (con su título), gira y se tumba (`c[7]` = giro, uniforme `uY`). Debajo del título, de qué va en una línea (`#liS`).
- **Cada hoja contesta una pregunta y se llena entera** (`LI_P` = [título impreso, texto]). La letra se ajusta sola hasta ocupar la hoja (`liOps`, `liCab`): si se cambia un texto no hay que medir nada. Pies de foto en `LI_C`.
- **Las cosas de la mesa acompañan a su hoja** (`liM.A`: de cada una, cuándo entra, cuándo sale y dónde). En móvil asoman por detrás del libro.
- **Cinta de raso** (`CIN` = el camino en 3D, `liCinta`, modos 4 y 5 del sombreador): canalé, orillos, brillo según dobla, punta al bies y sombra. La de antes era una tira plana y el dueño la vio «falsísima».
- **Una sola tela** para tapa, lomo y cantos (`fotos-herramientas/tela.py`). El canto de las hojas, color papel.
- **Cierre**: libro y texto son UN grupo centrado y la mesa se vuelve a llenar. En móvil, todo centrado.
- En móvil tumbado la cámara baja con lo que se escribe (`dy`).
- ⚠️ Textos de `LI_P` escritos aquí a partir de la historia que contó el dueño. Por confirmar con él: «No es un libro de recetas», lo de cenar de pie a la una y lo del lunes, el jefe y el turno doblado.
- **Todo lo escrito va DENTRO del papel** (pedido del dueño): `liEstampa` dibuja la letra aparte, el papel se come parte de la tinta (`liRoe`), y se posa con su huella (sombra arriba, filo de luz abajo). Cada tecla golpea distinto (giro mínimo y un lado más flojo). Las fotos son de imprenta: negros de tinta y grano del papel. ⚠️ El grano (`liGrano`), siempre fino: con manchas grandes parece un trapo.
- Prueba: `pruebas/inspector.mjs W H idioma '' libro`.

## Cierre del 24/12: «Sobre mí» completo (Trayectoria, Mentalidad, El libro) en es · ca · en
- **El libro**: acaba en «Al final volvió a su mundo…» (el dueño quitó «Se llamaba Socram / Marcos»). Botón «Prerreservar · 22,90 €» (precio confirmado por él) → WhatsApp; debajo, «Está casi a punto.» Para cobrar: poner el enlace en `LI.compra`.
- **Libro real**: páginas con perfil curvo desde el lomo (`liPer`), cantos con hojas, lomo redondeado (`liLomo`), cinta (`liCinta`), láminas con margen de papel, luz de ventana. La hoja en el aire nunca baja de lo que tiene debajo; la del retrato se pinta sobre la tapa sin profundidad (si no, sale a rayas).
- **Idiomas** (`idiomas.mjs`): filas [castellano EXACTO, catalán, inglés]. `build.mjs` monta `/`, `/ca/` y `/en/`. ⚠️ Si se cambia un texto en castellano y no su fila, **el montaje se para y dice cuál**. Apóstrofos siempre curvos (’). El libro se anuncia «escrito en castellano» en ca/en. Selector `#idi`, abajo a la derecha.
- **Fotos aparte**: van a `a/` con la huella en el nombre y caché para siempre; el HTML pesa ~360 KB por idioma (antes 3,9 MB). `index.html`, `a/`, `ca/` y `en/` se generan y NO se guardan en git: para verlo, `node web-cero/build.mjs`. La portada arranca con las fotos en blanco y negro; el color llega después (`colores`) y el libro al abrirlo (`liCarga`).
- **Tumbado**: `esMo()` = móvil de pie; `esBajo()` = tumbado de menos de 480 px de alto, con sus medidas. Nunca mirar solo `W<700`.
- **Pruebas** en `pruebas/` (servir la raíz del repo en el puerto 8950): `inspector.mjs W H idioma` recorre todas las pantallas y canta texto cortado, pisado, pequeño o bajo el reproductor; `peli.mjs apartado [m]`; `idi.mjs pc|m apartado`; `carga.mjs`. El 24/12: limpio en 22 tamaños, de 280×653 a 3440×1440.
- Pendiente del dueño: años de Trayectoria, visto bueno a las frases, libro terminado y portada definitiva. El paso a gastrogoan.com está en «Repaso general y paso al dominio».

## 24/12 · EL PASE (Asesoría): la sección más importante de la web
- **Nombre elegido por el dueño: «El Pase».** Su orden: primero una toma de contacto escrita (qué es, para quién, objetivo) y, sin botón de por medio, sale un tiquet y empieza el show; al final lo que ganas, el precio, la garantía y el año de app incluido.
- **Contexto**: pantalla partida (cocina negra / sala blanca). La raya es el pase; cada texto está dos veces (`paN`, `paB`) y la raya decide cuál se ve. El camarero (`paA`) lleva y trae las frases. El blanco se encoge y ES el papel del tiquet.
- **Show** (`pase.js`, WebGL propio, medidas en píxeles de pantalla): 9 paradas en una fila (`G.sc(k)`) y la cámara viaja (idea de 2025.oceanx.org). Papeles con perfil curvo de verdad (`paPapel`), acero con luz puesta por nosotros, fotos recortadas con su sombra (`paFoto`). Movimientos con fotogramas clave (`paKk`/`paKf`); `paCae` = llega volando y se posa.
- **Textos y precios**: SOLO en `pase-textos.mjs`, en es · ca · en. El montaje se para si un idioma no tiene la misma forma o si una línea no cabe en su tiquet. En inglés se llama «The Pass».
- **Garantía** (decidida por el dueño el 26/12): seguir tras los 30 días es GRATIS, **hasta 30 días más y una sola vez**, solo si el cliente queda descontento de verdad. Se aplica si se dan **las cinco a la vez**: falta un objetivo escrito, ha hecho su parte, se ha podido trabajar, pago al corriente y lo dice en los 7 días tras el cierre. Lo que él pidió: que se vea CLARO qué hace que se aplique (lista numerada y tres ejemplos). En la película, una frase y el enlace «mi garantía»; las condiciones enteras, en `/garantia-el-pase` (`legal/textos.json`) y en el acuerdo del Plan 360 (`js/core.js` y `admin-panel/plan360.html`, copias idénticas). Si cambia una, cambian las tres. Precio 950 € + IVA con la app dentro.
- El método completo (32 piezas, prueba de presión, 3 prioridades) está en un documento PRIVADO del dueño, no aquí: el repositorio es público. El ajedrez es de Kosno; aquí se cuenta como restaurante.
- **Fotos**: ChatGPT, del dueño. `fotos-herramientas/pase.py` quita la luz del acero, tapa sus manchas y calza los tres platos en el mismo círculo.
- **Pruebas**: `pruebas/pase.mjs pc|m [idioma]` (toca piezas, sigue, botones, volver) y el inspector, que ya recorre 23 momentos de El Pase. `ggPa(u)` enseña un momento; `ggPaC` son las paradas.

### La App, versión del 26/12 · GUION DEL DUEÑO (hecha; ver «La sección App»)
Orden dictado por él. Todo en la misma película (`kit*.js`), con atrás · pausar · adelante.
0. **Entrada** igual; la palabra grande pasa de «app» a **«GastroGoan App»**.
1. **«Hoy tu negocio está repartido en mil sitios»** con trozos reales de cada sitio (WhatsApp, email, Excel, libreta, memoria, calculadora, albarán, llamada perdida…) que se amontonan; se les pregunta cuánto ganaste ayer y contesta cada uno a su manera; se los traga una sola.
2. **«Ven, que te enseño cómo GastroGoan App te ayuda día a día»**: el punto verde de la frase crece y se convierte en la tablet.
3. **Pasada por la app, sin explicar**, con pantallas de verdad: acceso (propietarios / empleados) → elegir negocio → inicio con las tres áreas → cada tarjeta se abre y sale su mundo: Cocina (blanco), Sala (verde), Gestión (tinta) → la web de reservas y pedidos en el móvil.
4. **«Ahora te enseño cómo te va a ayudar en tu día a día. (Estoy convencido)»**.
5. **Cocina, Sala y Gestión: en qué ayuda**, no la app: lista entera a la vista, se abre una cada vez con su frase y la cámara va por la foto a donde pasa eso. Se puede tocar cualquiera.
6. **Resumiendo, tres cosas**: recuperar tu tiempo · saber lo que ganas · poder irte a casa. Tres paneles con los colores del inicio de la app.
7. **El precio**: el muro con todas las pantallas; se aleja y resulta que estaba dentro de las cifras «300 €». Botón, dudas y «probarla ahora» (la app de verdad, `demo/`).
- Pantallas: `pruebas/pantallas.mjs` las saca de `demo/` y de la web pública en los tres idiomas → `img/app/<idioma>/`. Repetir cuando cambie la app.

### El Pase, versión del 26/12 · GUION DEL DUEÑO (es el que manda; lo de abajo es historia)
Lo dictó él entero, con este orden, y pidió «cronología lógica, sin repetir, honesto, directo y que venda». Dura unos 3 min 25 s.
1. **`pase1.js`** · «El Pase» → **qué es**, con sus palabras («un proceso donde acompaño a dueños de negocios gastronómicos a potenciar su negocio de forma global y completa»), con su foto. Se quitaron «En un mes miro tu negocio…» y la pantalla siguiente. → «Es para ti si…»: tienes un negocio (bandeja, sin «Etc.») · sientes que puede dar más · necesitas un cambio o un apoyo real (efecto nuevo: la frase es una viga que se cae de un lado y «apoyo real» la pone recta) · le pones tiempo y dinero · tienes hambre de éxito.
   - **Tiempo y dinero es UNA pieza de dos caras** (idea suya): reloj por delante, moneda por detrás; no para de girar y se enciende la palabra de la cara que toca. Lleva el €, no el 950: el precio es la sorpresa del final.
2. **`pase2.js`** · tirón del mantel, «Ahora te enseño cómo lo hacemos, en tan solo 30 días». Fuera los tiquets.
3. **Día 1** (`pase4.js` + `pase3.js`): cliente misterioso → reunión inicial → evaluación general (las cartas). **El parón**: las 32 boca arriba, negras y claras; al tocar una se encienden las que afecta (`P3J`, ⚠️ propuesta mía, la confirma él). Va con dos ejemplos y botón «Seguir».
4. **Me voy y preparo el plan** (28 días) → **día 2**: te lo presento, masterclass de la app, team building → «en estos dos días ponemos tu negocio patas arriba» (se da la vuelta la mesa y también las palabras) «para poder ponerlo todo en orden».
5. **Días 3 a 30**: aplicamos el plan (corren los días y la mesa se ordena), hablamos cada día, medimos y corregimos hasta alcanzar los objetivos.
6. **`pase5.js`** · «Y ahora llega el momento en el que te estarás preguntando… ¿Cuánto cuesta esto?» → «Espera. Antes, todo lo que te llevas» (cartel con 14 cosas) → lo que no se toca, pero es real → **el precio solo, en la moneda** (950 € + IVA) → garantía y botones.
   - **La garantía va sola en su pantalla** (26/12, pedido suyo), entre el precio y la última: el precio se va, él se queda con su foto. La última es «¿Empezamos?», la moneda y el botón. Textos `F` (h2, p2 = la última) y `J.g`.
- **`fotos-herramientas/metal.py`** (Blender) hace la moneda, el reloj y la pieza de dos caras. ⚠️ **El precio está acuñado**: si cambia, hay que volver a sacar `moneda-giro` y `moneda-precio`. `X` en `pase-textos.mjs` lo recuerda.
- Atlas de giro: 6×6 posturas de 10°, 440 px. `paMoneda(contenedor, 's'|'d')`.
- ⚠️ **La primera medida tiene que dar lo mismo que la segunda**: el texto de «qué es» salía enano solo la primera vez que se entraba (se medía con `right` puesto) y en las fotos de prueba no se veía, porque ahí ya se había medido dos veces. Mirar siempre también la película en marcha.
- **Pruebas**: `inspector.mjs W H idioma '' pase` · `roto.mjs W H idioma pase 1/4` (a trozos: entera no cabe en un minuto en tamaños grandes) · `pase.mjs pc|m idioma`.
- **Por confirmar con él**: las conexiones de las cartas (`P3J`) y qué hay en «Biblioteca de plantillas» y «Recursos».

### El Pase, 1.ª versión: nota del dueño, 5 (24/12, tarde)
Es potente a la vista, pero **no se entiende paso a paso ni da ganas de comprar**. Lo que pidió para llegar al 9:
- Norma nueva: la cabeza del cliente (está en CLAUDE.md). Primero entender, después querer comprar.
- Abrir con un texto DIRECTO que diga qué es la consultoría; después, transición «ahora te cuento cómo funciona» y narrarlo de tú a tú: «me contratas, cerramos un día, voy a tu local y pruebo lo que ofreces…».
- **Fuera «Cocina / Sala»** como resumen del programa: entran muchos más factores. El pase es donde se juntan cocina y sala, y hay una figura que supervisa que todo salga (jefe de cocina a un lado, maître al otro). Esa figura, en el negocio entero, es Marcos.
- Ideas de otras webs: una frase narrada cada vez sobre una escena continua (ivress.co.jp, solo leída: no dejó pasar de la carga) y una marca siempre visible de dónde estás (aquí, un calendario: hoy · antes · día 1 · día 2 · cuatro semanas · final).
- El guion nuevo está en el documento privado del método. Pedidas 9 fotos.

### El Pase se rehace POR ETAPAS (24/12, noche). OK del dueño
**No se pasa de etapa hasta que el dueño le ponga un 9.** Se publica cada una en la vista previa; por detrás sigue lo antiguo.
1. **Qué es y para quién** (`pase1.js`; al dueño le gustó: «genial, mucho mejor», pidió más potencia y más visual). Texto dictado por él. Cada frase hace lo que dice:
   título = ventana a los platos que pasan y el último es el punto final · «de arriba abajo» = barrido de escáner · «falla» = rótulo gigante que parpadea; cae la letra, golpe, se va la luz; las manos la ponen y vuelve · «es para ti si…» = cuatro hojas que se apilan (formato de truus.co): el camarero con los negocios apilados en la bandeja (la mano cede con el peso) · «dar más» crece hasta que se entra por el palo de la «d» y, dentro, el caos (platos sucios, papeles, letras) se ordena de golpe · el plato es un reloj (tenedor y cuchillo de agujas), se lanza como moneda y sale de oro · a «excusas» le dan tres mordiscos. Sin culpar a nadie.
2. **El cambio en 30 días** (`pase2.js`, HECHA, pendiente de nota). La hoja blanca es un MANTEL: se tira de él y el plato se queda. Debajo, la mesa de cualquier cierre. «Ahora te enseño cómo pasar, en 30 días, / de ir tirando / a ir a por todas.» Corren los días y cada cosa del caos se va: **debajo ya estaba la mesa puesta**.
   - Las dos fotos del dueño (caos y mesa puesta) son la misma mesa: `fotos-herramientas/mesas.py` las calza (0,8 px), recorta cada objeto y reparte la mesa por trozos. En pantalla, cada trozo cambia de foto cuando su objeto se va (shader `uM 9`), y el objeto vuela (`uM 10`).
   - Los papeles sueltos son tiquets nuestros (`X` en `pase-textos.mjs`) y sirven también en «orden».
   - `fotos-herramientas/reloj.py`: endereza tenedor y cuchillo, y hace la moneda con el plato vacío.
3. **Las áreas, en cartas** (`pase3.js`, HECHA, pendiente de nota). Un tapete verde cae sobre la mesa y encima la baraja (formato de eduardbodak.com: carta crema, palo en las dos esquinas, dorso con filigrana, giro en perspectiva). «Miro tu negocio en 32 puntos»: 16 blancas que dependen de él (las 8 del recorrido del cliente, de una en una; las 8 que lo sostienen, de golpe) y 16 negras que le vienen de fuera. Remate: «No eliges las cartas que te tocan. Eliges cómo juegas las tuyas.» Al final se puede tocar cualquiera. Las áreas son las de Kosno (documento privado); el ajedrez se queda allí.
4 y 5. **Las seis fases** (`pase4.js`, HECHAS, pendientes de nota), con sus textos: cliente misterioso (la mesa 7 y las notas en la libreta) · reunión inicial (lo que me cuentas y lo que he visto se cruzan, flash y dos fotos instantáneas) · evaluación (las mismas 16 cartas con nota a mano y la media, marcada EJEMPLO) · plan de acción (calendario de cuatro semanas; lo que peor nota saca es lo urgente) · acompañamiento (chat, videollamada con su foto y visita) · cierre (la misma mesa: las notas del primer día, tachadas y cambiadas).
   - ⚠️ Las notas de ejemplo (`P4N`) y su media (tiquet `fin`) van a mano: si se cambia una, recalcular la otra.
   - Se quitó lo antiguo: tiquet de la mesa 7, los dos días, las 32 piezas de tiquet, la prueba de presión, las tres prioridades y las cuatro semanas.
6. **Que quiera comprar**: lo que gana, la cuenta, la garantía y el botón.
7. **Remate**: idiomas, tamaños y velocidad.
- Lo que se quita al llegar a su etapa: la prueba de presión y las 32 piezas tal como están.
- `fotos-herramientas/pinzas.py`: las mismas manos sin la hierba, con la punta de las pinzas rehecha. `camarero.webp` es el de la bandeja.
- **Arranque**: la escena se prepara a oscuras (`paLi`) y lo demás se sube a la gráfica solo en los momentos quietos (`paQu`), con las fotos descomprimidas fuera del hilo principal. Sin eso, un móvil flojo daba tirones de medio segundo.
- **Pruebas**: `inspector.mjs W H idioma f etapa1` (solo las etapas 1 y 2) · `pase.mjs` tarda algo más de un minuto en PC: un límite de 60 s la corta y parece que la página se cae.
- ⚠️ El montaje pone `../` a las fotos en ca y en buscando su nombre con huella: una expresión como `(a/12)` en el código rompía esos dos idiomas y en castellano no se veía. Probar SIEMPRE los tres.
- ⚠️ **Un fallo en un solo fotograma congelaba la web entera** (se pedía la posición del plato antes de calcularla, justo antes del tirón del mantel). Ya no puede pasar: `vuelta()` atrapa el error y sigue. Y hay prueba: `pruebas/roto.mjs W H idioma` recorre más de 2.000 instantes, seguidos y en frío. **Pasarla siempre antes de publicar.**
- `rend.mjs [salta a] [mide desde] [ms]`: medir llegando desde antes; si se salta directo, las cartas no están preparadas y salen tirones que nadie ve.
### EL LISTÓN (24/12, noche): «ahora no me sirve ya un 9, quiero ir a por el 10»
Cada pantalla se puntúa del 0 al 10 en estas ocho cosas, en PC y en móvil. Si una baja de 9, se cambia:
1. **Se entiende** a la primera, sin conocer a Marcos ni El Pase. Contesta UNA pregunta del cliente.
2. **Oratoria**: frase corta, de tú, dicha como la diría un hostelero. Sin culpar, sin palabrería, sin prometer lo que no se hace.
3. **Imagen**: manda un objeto de verdad (plato, papel, carta, moneda), no un adorno.
4. **Movimiento**: cuenta algo. Pesa, cae y se para. Nada de rebotes, brillos ni ruletas.
5. **Continuidad**: lo de una pantalla nace de la anterior (el plato, el reloj, la cuenta).
6. **Detalle**: nada cortado, pisado, desalineado ni con otro tamaño que su hermano.
7. **Móvil**: igual de grande y de claro que en PC. Se puede tocar con el pulgar.
8. **Velocidad**: arranca al momento y no se atasca.

**Cómo se juzga**: `pruebas/jurado.mjs W H prefijo idioma desde hasta` fotografía cada pausa (36) con su minuto y su texto. Se miran una a una y, además, las puntúa alguien que no conozca el proyecto (primero como dueño de bar, después como director de arte). Primera nota: 7,5. Después de cambiar lo que dijo: 8,2. Lo que pidió la segunda vez también está hecho; no se ha vuelto a puntuar.

### El Pase completo (24/12, noche)
- **La venta** (`pase5.js`): vuelve lo del principio («le pones tiempo y dinero» → «para ganar tiempo y dinero»), en tu bolsillo (monedas), en tu vida (el reloj devuelve «tu tiempo»), la cuenta (950 € + IVA) y el sello de la garantía. Precio, app y garantía: `pase-textos.mjs`. La garantía es la frase del dueño, con sus condiciones (ver «Garantía»).
- **Lo que cambió el jurado**: Marcos sale en el segundo 9 con su foto y «en esto desde 2012» (año dado por él para Trayectoria); «hambre / miedo» en vez de «excusas» (acusaba); 16 en tu mano + 16 de fuera = 32 (antes parecían 40); el plan sale de las peores notas y de lunes a jueves; el antes y el después, en una hoja con el día 1 impreso y el día 30 a mano; «Quiero empezar» en vez de «Cerramos un día» (para un hostelero, cerrar es bajar la persiana); en móvil, el abanico va en dos filas para poder tocarlo.
- **Inventado y marcado como EJEMPLO** en pantalla: el chat, las notas (5,3 y 7,8) y el antes y el después.
- **Sin decidir**: qué día caen las fases 3 y 4 (no se pone, no lo ha dicho).
- Dura unos 2 min 40 s. No se ha probado en un móvil de verdad.

## La sección App (26/12) · `kit.js` … `kit4.js`, `kit.css`, `kit-textos.mjs`

Una película de 2 min 27 s, función de `u` (paradas en `kt`), con el guion del dueño. Sustituye a la persiana y al «día entero» del 25/12 (están en el historial de git).
1. `kit.js` · la frase se queda en «GastroGoan App.» · «Hoy tu negocio está repartido en mil sitios» (12 trozos, cada uno con la pinta de donde vive) · «Pregúntales cuánto ganaste ayer» (seis contestan) · una sola que lo sabe · «Ven, que te enseño…».
2. `kit2.js` · la pasada SIN explicar: el punto verde se hace tablet (móvil en el móvil) → acceso → negocio → inicio → la tarjeta de Cocina se abre: Cocina (pantallas tumbadas), Sala (anillo), Gestión (pasillo) → la web del local en cuatro móviles.
3. `kit3.js` · «(estoy convencido)» y las tres áreas: foto del dueño + lista entera a la vista; se abre una cosa cada vez y la cámara va a donde pasa (`k3F`). Se puede tocar cualquiera.
4. `kit4.js` · tres cosas (columnas blanco/verde/tinta) → el muro de pantallas que resulta ser «300 €» → comprar, dudas y **«Probarla ahora»** (la app de verdad, `demo/`, solo se carga si se pide).

- **Pantallas**: `img/app/<idioma>/*.webp`, sacadas de la app con `node pruebas/pantallas.mjs <idioma>` (servidor en 8950). Si la app cambia de aspecto, volver a pasarlo. `toques.json` = dónde pulsa el dedo.
- **Fotos**: `img/app-{cocina,sala,gestion}.webp` (+ `-mo`), del dueño, ampliadas con `fotos-herramientas/amp.py`.
- **Pruebas**: `kit.mjs pc|m [idioma] toques|pelicula`, `inspector.mjs W H idioma '' app`, `roto.mjs W H idioma app`.
- ⚠️ «Menos de 1 € al día, IVA incluido» = (300 + 21 %) / 365 = 0,99 €: si cambia el precio, rehacer la cuenta.
- ⚠️ Un texto con `meLin` que deja de tocar se apaga con `meLin(e,0,0)`: si no, sus renglones quedan visibles dentro de un padre oculto.

## Le Petit Comité (sección 5): la película de vídeo (guion del dueño del 30/12)

Dos minutos y medio en es/ca/en, con **vídeo de verdad a toda pantalla** y pocas palabras. Orden dictado por el dueño en la 2.ª vuelta (30/12): qué es · los tres formatos · para qué ocasión · dónde · cómo funciona, en un chat · lo que ya se ha hecho (se toca) · reservar. **Primero toda la información y después el cómo.** Rechazados y no se vuelve a ellos: el sobre y la carta de tela (26/12), las ventanas (30/12) y la letra a mano.

| Momento (`A`) | Qué se ve | Fichero |
|---|---|---|
| a · e | «Le Petit Comité» sobre el emplatado y su lema, «Una mesa, muchas historias.»: suben cinco mesas distintas, una por historia | `lpc.js` (`p1`) |
| b | Una ventana redonda abre la flor: «Experiencias gastronómicas.» y qué es la empresa | `lpc.js` |
| s · s0 | Tres puertas con su vídeo (eventos, catas, chef privado); se abre una detrás de otra. Se tocan | `lpc2.js` (`reparto`, `p3`) |
| o | «¿Qué celebramos?»: nueve ocasiones (las de su web de antes más boda, comida en familia y «otra»). Corren solas y **se tocan**: lista grande en el ordenador, fichas en el móvil; la foto empuja a la anterior y el número corre. «Quiero celebrarlo» lleva a la reserva con la ocasión escrita (`Q.pide`) | `lpc2.js` (`p5`) |
| d | Dónde: tu casa, tu local, una masía, donde tú elijas; cada sitio con SU imagen | `lpc2.js` (`p8`) |
| q · c0 · c9 | «De la idea a la mesa» en una sola pantalla: los tres pasos se encienden según avanza el chat (marcado «Ejemplo»). El cliente teclea y envía; Marcos contesta tras los tres puntitos y manda la propuesta | `lpc4.js` (`p4`) |
| g | El último mensaje («Hecho. Tú no te preocupas de nada.») se despega del teléfono, llena la pantalla y de ahí salen los cortes | `lpc4.js` (`gl4`) |
| w3 · w4 | Cuatro cortes (Compro · **Preparo**, no «Cocino» · Sirvo · Y recojo) y el brindis | `lpc4.js` |
| h · h0 | La frase **bordada en el mantel** y las ocho propuestas: pestañas, flechas y tocar el plato. La boda es una tarta, no un plato | `lpc3.js` (`p6`) |
| i · z | «Tu próxima experiencia empieza aquí. Reserva tu fecha.»: se elige evento / catas / chef privado y lo demás se escribe libre, con ejemplos, más un hueco para notas («¿Algo más?»); WhatsApp o correo, ya redactado | `lpc3.js` (`p7`) |

- **Una pantalla escondida lleva `inert`** (`ve`, en `lpc.js`): lo de dentro se marca visible por su cuenta y, sin eso, se comía los toques de la que estaba delante al llegar de un salto.
- **Ocasiones**: `fotos-herramientas/lpc-ocasiones.py` (pedida 5911310, aniversario 3171837, familia 8841435, otra 10811000).
- **Bordado**: `fotos-herramientas/bordado.mjs` (dibuja las letras) y `bordado.py` (las cose con hilo, puntada a puntada) → `img/lpc/b/bordado-<idioma>[-mo].webp`. Va dentro del vídeo del mantel con `mix-blend-mode:multiply`: la sombra de la ventana le pasa por encima. **Si cambia la frase (`s6.ti`), hay que volver a coserla**; el reparto por renglones (`ho6`) depende de su interlineado (161,2 px).
- **Sitios y tarta**: `fotos-herramientas/lpc-tarta.py` (Pexels: tarta 31243101, local 17023023 y 34672243, masía 36713231, mar 5864611 y 5864590).
- **Formulario**: escribir para la película (`focusin`, `pointerdown`) y, con el teclado del móvil abierto, no se recoloca nada (`index.src.html`, `anR`). El correo se lee del enlace que ya hay en la página: no se escribe en el código. Si no cabe entero, `.ap` lo aprieta.
- **Motor**: `lpc.js` + `lpc2.js` + `lpc4.js` + `lpc3.js` + `lpc9.js` son UNA función (el orden importa). Todo depende de `u`. `plano(padre,clave,encuadre,re)` = foto fija + vídeo mudo en bucle encima; `rueda()` lo carga una pantalla antes y solo corre mientras se ve (3 a la vez como mucho). Con «reducir movimiento», o si el navegador no deja reproducir, queda la foto.
- **Vídeos**: `img/lpc/v/<clave>.mp4` (1920×1080), `-mo.mp4` (móvil de pie), `.webm` (repuesto pequeño; es el que ven las pruebas, porque su Chromium no lleva h264) y la foto fija. Los hace `fotos-herramientas/lpc-video.py` desde Pexels (uso comercial libre): plato 39453091, flor 39498946, mesa 8279991, eventos 3196064, catas 8764784, chef 39498953, linea 39498950, mercado 2016738, prepara 8625875, sirve 5765844, limpia 5780549, brindis 8279995, luz 39498943, cena 8279994. Fotos de las ocasiones (`lpc-ocasiones.py`): 3171204, 8775093, 6555015, 3938891, 20281151. **Si el dueño tiene vídeo de sus cenas, va antes que Pexels.**
- ⚠️ Una capa que va por encima de otras (`c5`, el fondo de las ocasiones) se esconde ella sola cuando no toca: si no, tapa toda la película.
- **Textos**: `lpc-textos.mjs`.
- «2 a 50 personas», «48 horas» y «toda Cataluña» son promesas del dueño, **confirmadas el 25/12/2026**, igual que las tres de la sección App («Sin comisión por reserva ni por pedido», «Sin límite de aparatos ni de empleados», «Funciona aunque se caiga internet»).
- **Pruebas**: `pruebas/lpc.mjs pc|m|t [idioma]` (uso real), `inspector.mjs W H idioma - lpc`, `roto-lpc.mjs`, `fluido-lpc.mjs`. En la consola: `ggLp(u)`, `ggLpA`, `ggLpM()`.

## Repaso general y paso al dominio (26/12, noche)
- **Volver sin destello**: al cerrar, `pasoRueda` pinta debajo la carta abierta (`R.fin-.002`) mientras se va el apartado. Las cartas de El libro y Asesoría se abren ya con el color de su primera pantalla (`fondoDe`, `tejer(27,…)`).
- **Portada en móvil tumbado y ventanas casi cuadradas**: `M.movil=W<700&&H>W*1.2`. Entrada de unos 8 s; un toque o una tecla la acelera (`saltar`).
- **Enlaces directos**: `/#asesoria`, `/ca/#app`, `/en/#consulting`… abren su apartado; `#inicio` se salta la entrada (lo usan los idiomas y las páginas legales).
- **Páginas legales** (`legal/legal.mjs`, textos en `legal/textos.json`): nueve direcciones, las MISMAS que la web anterior, y `/gracias` (vuelta de Stripe). Enlace «legal» junto a los idiomas.
- **Google y WhatsApp**: `SEO` y `cabeza(l)` en `build.mjs`; imagen de compartir `og/es|ca|en.jpg` (portada a 1200×630: si cambia la portada, rehacerla).
- **Publicar**: `node build.mjs`, `node demo-web.mjs` y `node salida.mjs <carpeta vacía> vista|dominio`. `vista` va a gastrogoan-nueva.pages.dev con cada push a la rama, sin indexar. `dominio` lleva además `sitemap.xml`, `robots.txt` y `_redirects` (las direcciones de la web anterior abren su apartado).
- ⚠️ **Al dominio, SOLO cuando el dueño diga que sí**, y **nunca fusionando la rama**: a `main` se sube solo con `tools/subir-a-main.sh "mensaje" ficheros…`, dando únicamente los de la web (la salida `dominio` puesta en `deploy/web/public`). Componer esa salida desde una copia limpia (`git archive HEAD | tar x -C <carpeta nueva>`): en `a/` se acumulan fotos viejas.
- ⚠️ `.gitignore`: `/ca/` y `/en/` con barra delante. Sin ella se llevaba `img/app/ca` y la publicación falló tres veces sin que nada avisara: **tras cada push, comparar la huella de la web publicada con la local**.
- Mirado en marcha: los seis apartados enteros, en ordenador o móvil y en los tres idiomas; corren sin errores publicados. Falta probarlo en un iPhone de verdad.
- **Móvil tumbado** (menos de 480 px de alto, `.baj`): los tamaños de letra de móvil van siempre con `ph&&m`, nunca solo con `ph`; si no, salen gigantes o minúsculos. Los títulos del centro llevan su frase al lado (`.pa-g.dos`). Mirar 640×360 y 568×320, no solo 844×390.
- **Pantallas de la app** (`img/app/`): sacadas otra vez el 26/12 de la app auditada (sello 26/12/2026 01:41). Los ocho menús de Le Petit Comité son reales (dicho por el dueño).

## Punto 5 del dueño (26/12): entrada en «Marcos», notas y reproductor
- **La cámara entra directa en la foto final** (él a la derecha, texto a la izquierda; en móvil, texto debajo): nunca pasa por la foto centrada (`yoLetras`/`yoLienzo` en `quien.js`).
- **NORMA de las notas a mano: nunca letra blanca sobre una foto.** Sobre foto, la nota lleva la clase `ft` (rotulador menta de la casa y letra negra); sobre fondo liso, sin ella. Una nota nueva sobre una foto nace con `ft`. La flecha no llega a la cara ni pisa el texto.
- **Reproductor**: adelante y atrás mueven 2 segundos (`PE_S`); si esos 2 caen en una pausa de lectura, sigue hasta que algo se mueve (un toque sin efecto parece un botón roto). Mantener pulsado sigue avanzando. Las flechas del teclado hacen lo mismo.
- Los nombres apagados de la lista de la App van al 76 % (al 50 % no se leían) y «La garantía de Marcos» empieza debajo de «Volver».
- Mirar notas y pausas desde la consola: `ggYoN(momento, n.º)`, `ggTr(etapa, 0-1)`.

## Punto 6 del dueño (26/12): la tercera frase, con su foto
- Frase nueva (su idea, redactada): «No creo en hacer las cosas porque siempre se han hecho de la misma forma. Creo en preguntar, probar, equivocarme y volver a construir **hasta llegar al resultado que buscamos.**» En verde va el resultado, no los verbos.
- **Foto del dueño, él con un cliente** (`img/bn-cliente.webp`, la prepara `fotos-herramientas/cliente.py`: solo luz y recorte). Corte de cine (`YT.cli`, `#yoJ`): la foto nueva nace con su cara donde estaba la del retrato, y la cámara se aparta hasta descubrir con quién habla.
- La nota «no salgo en la tele» entra con la segunda frase y se va antes del corte: en la foto nueva hay dos personas y señalaría mal.

## Punto 7 del dueño (26/12): la cebolla, la flecha, el año con los mejores y la foto partida
- **Grado medio**: su foto, animada con código (sin IA de vídeo ni créditos). `fotos-herramientas/cebolla.py` saca 60 cuadros de un bucle de 2,4 s: el cuchillo gira sobre la punta y corta, detrás saltean, saltan los trozos y sube el vapor. Vive en `img/cebolla.mp4` (390 KB) y `cebolla.webm`, con `bn-cebolla.webp` de portada. Se carga al entrar en Trayectoria, corre solo en esa etapa, se para con «pausar» y con «reducir movimiento» se queda la foto quieta. ⚠️ En un bucle así, lo que delata es el relleno detrás de la mano: si se toca `MANO`, mirar el cuadro 0 y el 6 ampliados.
- **Grado superior**: la foto del escandallo (calculadora, libreta y portátil) DENTRO de la escalera, y sigue siendo el fondo al irse el blanco. La flecha se calcula: nace al lado de la nota y la punta cae siempre encima del punto verde del último escalón, en cualquier tamaño e idioma.
- **«Cuando acabé mis estudios, me pasé un año trabajando con los mejores.»** (etapa 3, `lzPinta`): se apaga la luz de la escuela y se enciende la cocina, una lámpara por renglón (`.lw`: la misma foto en capas con máscara; `bomb` es el parpadeo). Luego pasan los nombres sobre esa cocina a media luz. Aquí empieza el color: hasta entonces la película va en blanco y negro.
- **«Acabé mi formación.»**: su foto partida en diagonal. El corte de la pantalla es el de la foto (.5325 → .407 del ancho) y por ahí se abre hacia «Y entonces decidí…». En vertical, las dos mitades van una encima de otra.
- Las fotos fijas las prepara `fotos-herramientas/etapas.py` (solo luz y recorte).

## Punto 8 del dueño (26/12): el camino, la food truck, el porqué del cierre y sus dos fotos nuevas
- **La carretera** (`ruta.js`, lienzo propio en la tarjeta gráfica, sin vídeo ni librerías): tras «emprender mi propio camino.» la cámara baja la vista y ahí está el camino; el texto va pintado en el asfalto y al fondo crece la food truck, que se abre hasta llenar la pantalla. El cierre es el mismo viaje entero (`RTP`, 2012 → 2026) con sus fotos a los lados, y la cámara vuelve a levantar la vista hacia «Ahora cocino estrategias con sabor a éxito.».
  - `RTX`/`RTP` son los textos (`*` negrita, `|` salto de renglón cuando no cabe). La altura de la cámara (`r.h`) se calcula para que el asfalto no pise los números de las esquinas; si aun así los roza, cada cifra elige su color (`rtSobre`).
  - Si el móvil le quita la gráfica a la página al irse a otra app, se vuelve a montar; sin gráfica, el texto sale escrito (`.sr.sg`).
- **Fuera la hamburguesa y la cara de apuro animadas** (el dueño las veía infantiles). La nota «hacía burgers de pxxa madre» señala las burgers que hay de verdad en la barra de su foto. No volver a meter emojis en esta historia.
- **Etapa 9**: la frase se aparta y cuenta el porqué en tres pasos (cierre, llevar un negocio es mucho más que cocinar, ver la vida real). **Etapa 10**: «A trabajar de chef, de un país a otro.» y los años 2022 → 2026 debajo de los destinos, al paso del número grande.
- **Fotos del aeropuerto y de «Hoy»**: venían con texto encima; se limpia con `fotos-herramientas/limpia.py` (LaMa) y se amplían y preparan con `hoy.py`. **La cara no se retoca nunca**: si no se le parece del todo, la rehace él.
- El cursor es tinta (no granate) sobre el verde menta.

## Punto 9 del dueño (26/12): Mentalidad, frases que suman, su filosofía y el final de frente
- **Lo que dice el punto**: «Todos querían un puesto fijo. Yo decidí emprender.», «No encontraba mi sitio, así que lo construí.» y, para cerrar el bloque, «Porque tu negocio me importa más que caerte bien.» Norma: frases que suman, nunca que resten.
- **Las dos columnas** (`ME_P`): idea suya. A la izquierda «Como lo veo yo», tres pasos que llevan a algún sitio, con el último en negrita («Cliente, habitual, **amigo**»); a la derecha «Como se hace hoy», la misma palabra tres veces, como un eco que se apaga («Dinero, dinero, dinero»). Todo del sector y de hoy. Ojo: no meter contra la app (QR, reservas en línea, reparto) ni contra las hamburguesas de su food truck.
- **Al abrir cada lado** (`ME_F`): «Mi filosofía» son cinco valores nada típicos (Paciencia, Palabra, Oficio, Vergüenza, Memoria) con su significado a mano; «Lo que se lleva» son sus contrarios en las empresas del sector (Prisa, Promesas, Apariencia, Cara dura, Olvido), cada uno en la misma fila que el suyo. Ya no hay tandas.
- **El final**: la frase entra en la cabeza, el retrato **gira y mira a quien lee** (`ptFrente`, `uG`: cada punto del perfil va a su sitio en el retrato de frente, a su misma altura) y cierra «Si piensas parecido, nos vamos a entender.» El punto verde cae y es el punto final.
- `img/frente.webp` sale de su retrato aprobado con `fotos-herramientas/frente.py`: silueta marcada a mano (el pelo y la pared son del mismo gris), solo luz y recorte.

## Punto 10 del dueño (27/12): El libro, el final
Dijo que el libro estaba muy bien, pero que la última página era «muy como el principio» y pidió algo más único, «en la contraportada o algo que te inventes».
- **La historia**: la última lámina es Socram en la playa bajo un haz de luz («De vuelta a casa»). El libro ya no se cierra en la mesa: se entra en esa foto y pasa lo que cuenta. El mar se mueve, el haz se lo lleva con la maleta, se apaga y, a oscuras, «Se lo llevó todo. **Menos esto.**» Vuelve el haz y baja el libro justo donde estaba él; enseña la tapa, da media vuelta y el mensaje de siempre («Para los que tampoco encajan») está **estampado en la contraportada**, con una etiqueta de trazabilidad: «Origen: otro planeta». Su código de barras es de verdad: al leerlo pone SOCRAM.
- Se puede girar con el dedo o el ratón; se queda en la cara más cercana (`liR.g`, `liR.m`).
- **Cómo está hecho**: todo en el lienzo del libro. `liFin(c,z,G)` da la cámara y el estado del momento `z` (contado desde `LE`, tiempos en `LZ`); `liPlaya(E)` pinta la foto viva (noche + luz + Socram en capas, con el mar, el polvo y el grano en movimiento); `liDib(…,true)` pinta el libro colgado del haz (`uN` = luz de arriba) con la contraportada. `liF2P` y `liPro` casan la foto con su lámina para que el salto no se note.
- **Imágenes** (todas salen de su misma foto `p-vuelta.webp`): `noche.webp` (la playa sin él y sin luz, ensanchada a los lados), `luz.webp` (solo lo que añade el haz), `socram.webp` (él, recortado) con `fotos-herramientas/playa-1.py` y `playa-2.py`; `contra-es|ca|en.webp` con `fotos-herramientas/contra.py`, sobre la tela de la tapa.
- Si cambia el precio no hay que tocar la contraportada: solo está en el botón (`LI.precio`).
- Descartado antes de empezar: cerrar el libro otra vez en la mesa con más objetos. Es lo que ya había.

## Punto 11 del dueño (27-30/12): El Pase, vuelta entera
Encargo escrito en `ENCARGO-PASE.md`. Orden de los ficheros en `pase.js` (cabecera). Lo nuevo:
- **Notas sobre foto** (`fina` y `fiPx` en `quien.js`, `.nota.ft`): un punto en lo que se señala, un hilo y dos líneas. Las usan Trayectoria, Mentalidad y El Pase.
- **Fotos** (`fotos-herramientas/pase2/`): todas con el mismo revelado. La cara del dueño NO se retoca. Textos de pizarra, plan, libreta, portátil y tableta los pinta la web: salen en los tres idiomas y se cambian en `pase-textos.mjs`.
- **Día 1 con horas** (`PA_T`, `.hor`): 14:00, 17:00 y 18:30; día 2, 10:00, 11:30 y 17:00. Faltan por confirmar.
- **Cartas** sobre el pase de acero; las dos manos (`CV`) antes del parón.
- **Patas arriba → en orden**: una sola sala con máscara por zonas (`patas-m`), las cosas caen y se van.
- **Días 3 a 30** (`pase6.js`): el mes corre por el acero. `P6D` = día y qué toca; las notas de antes son las de la evaluación.
- **Medir y corregir** (`p6Pant`, `p6Dia`): la pantalla se dibuja en un lienzo y se pega en perspectiva; cada objetivo cumplido enciende una lámpara. Cifras de EJEMPLO.
- **Precio** en un plato, sin moneda. **Garantía** con la tableta (`p5Curva`).
- **Contratar** (`p5Cita`): calendario de tres semanas desde dentro de una semana y de lunes a viernes (31/12, dicho por el dueño: si el Día 1 es viernes, el Día 2 es el lunes; lo apunta el guion, `dia2_`; un cliente por día: el Día 1 y el Día 2 de alguien cierran el día entero, comida y cena), comida o cena. (⚠️ cambiado el 30/12 por la tarde: ahora SÍ se paga, ver «Asesoría · retoques del 30/12».) Antes no se pagaba en la web: WhatsApp con la fecha escrita, o llamar; se firma y se paga por transferencia. Las horas del día 1 y 2 son de ejemplo y lo dicen.
- Pruebas: `pruebas/momentos.mjs` (instantes sueltos en una hoja), `pase.mjs`, `inspector.mjs W H idioma - pase`, `roto.mjs`. El inspector siempre avisa de «Necesitas un cambio» (se cruzan a propósito) y de «patas arriba» (está girado).
- Ya no se usan, y no se publican: `mesa7`, `mesaA/B/M/S`, `moneda-precio`.

## Punto 12 del dueño (27-30/12): la App, tarjeta que cambia, una foto por punto y repaso
- **«Mejor una sola que lo sepa todo»**: la tarjeta negra pasa por cinco cosas (lo ganado ayer, el pedido, el stock, el turno y la cena de 22). Textos en `KX.r` (`kit-textos.mjs`); si se añade una, el guion se alarga solo (`kt.dn`, `kt.ds`). Son EJEMPLOS y lo dice la tarjeta.
- **Cocina, Sala y Gestión**: una foto por punto (`k3Pide`, `.k3x` en `kit3.js`). Las de cada área se piden al acercarse, no al abrir la web.
- **«Resumiendo, tres cosas»** (`kit4.js`): cada columna con su foto (reloj, móvil con el panel, en casa).
- **Origen**: 28 fotos de Pexels (licencia: uso comercial, sin citar autor; no se pueden revender tal cual ni dar a entender que quien sale recomienda la app). Los números de cada foto están en `fotos-herramientas/app25.py`, que las recorta, les da el mismo color y mete en las pantallas capturas de la app de verdad. Uso: `python3 fotos-herramientas/app25.py originales salida [nombres]`. Las originales se bajan de `images.pexels.com/photos/ID/pexels-photo-ID.jpeg?w=2000`.
- Arreglado: al girar el móvil en «tres cosas» las columnas desaparecían (`cssText` borraba la visibilidad).
- Pruebas: `SECC=app pruebas/momentos.mjs`, `inspector.mjs W H idioma - app`, `roto.mjs W H idioma app 1/3`, `kit.mjs pc|m idioma toques|pelicula`. A 320 px el inspector avisa de letra de 10-11 px dentro de los dibujos de WhatsApp: son dibujo, no texto que haya que leer.

## Punto 13 del dueño (30/12): Le Petit Comité, película de vídeo
«Es lo peor que hay en la web». Se le propuso «Falta la tuya» (una fachada con ventanas) y la rechazó. Pidió: presentación, los tres servicios, cómo funciona y para qué ocasiones, y el catálogo interactivo; «el mismo estilo de página estilo vídeo pero en un formato más fino», que dé confianza a quien contrata un catering. Hecho; ver «Le Petit Comité (sección 5)». **2.ª vuelta, mismo día** («esto es otra cosa… la base es buena»): sus diez correcciones, hechas; el orden de la tabla es el suyo. **3.ª vuelta, misma tarde**: el chef sin repetir lo mismo arriba y abajo (también las catas), el teléfono más al centro, el último mensaje que enlaza, notas en la reserva y las ocasiones interactivas.

## Repaso global viéndola en marcha (30/12, tarde)
Todas las secciones grabadas a su velocidad (una foto cada 1,5-3 s, ordenador y móvil) y miradas una a una. Lo que salió:
- **El Pase, títulos bajo foto**: todos comparten cuerpo (`fz.b`) y el horario del Día 1 los encogía: en 1886×796 iban a 38 px y ahora a 72. El horario (`class="hor"`) va aparte (`fz.bh`). Al añadir un título largo a un grupo, medir en una pantalla apaisada.
- **El Pase, final en pantallas pequeñas**: el calendario se cortaba en 568×320 y el titular en 320×568 (inglés); la nota de abajo no pasa por debajo de los mandos (`--fm`). Las cartas acaban por encima de los mandos.
- **Le Petit Comité, «Experiencias gastronómicas»**: el texto va ARRIBA (`G.yf`, sombra `.lp-so.fa`): abajo tapaba la flor que se posa en el plato, que es lo que cuenta el plano.
- **Pantallas de la App**: la comanda y Comandas Cocina decían «Sin categoría» porque los pedidos de ejemplo no llevaban sección (`tanda`, `demo/sembrar.js`; también lo veía quien pulsa «Probarla ahora»). Repetidas Cocina y Sala en los tres idiomas.
- «Tú no te preocupas de nada» y «Con los tuyos» en grande (clase `tuy`), pedidos por el dueño.

## Lo que decía la web anterior y no se había traído (30/12, noche)
El dueño pidió repasar gastrogoan.com antes de cambiarla. Se leyó entera y se compararon los mensajes uno a uno. Añadido:
- **`hoja.js`**: un papel que sube y ocupa la pantalla. A la izquierda lo que se pregunta y a la derecha contesta, con su foto; en vertical, cada respuesta se abre en su sitio. La abren **«Antes, tengo dudas»** (App: 7 dudas, `KIT.D`) y **«Servicios sueltos»** (al final de contratar El Pase: 8 servicios, `PASE.S`). Con ella abierta, los mandos de la película se esconden y el teclado es suyo.
- ⚠️ **`KIT.D` tiene que decir lo mismo que las condiciones de compra** (pago anual que se renueva solo, no se devuelve, datos en la nube del negocio). Si cambian, cambian las dos.
- «El Libro de marca», en el cartel de lo que te llevas. Correo e Instagram propios en Le Petit Comité.
- Lo que NO se trajo, a propósito: las tres opiniones de clientes (nadie ha confirmado que sean reales), «deja de regalar 300 € cada mes» (cuenta de ejemplo) y «lista en 20 minutos» (choca con la hora de configuración).
- Prueba: `pruebas/hoja.mjs <carpeta> <idioma> 1440x900 390x780…`; las dudas también se tocan en `pruebas/kit.mjs`.

- **Contacto de la portada**: correo y teléfono. El teléfono (`.tlw`) se alarga y deja elegir llamar o WhatsApp: con el ratón al pasar, con el dedo al tocar. Los demás ficheros sacan el número y el icono de `#wa a[href*="wa.me"]`: no quitar ese enlace. Prueba: `pruebas/contacto.mjs <carpeta> <idioma> 1440x900 390x780`.

## Trayectoria · retoques del 30/12 (mandan sobre los puntos 7 y 8 de arriba)
Lo que pidió el dueño: la flecha de «marciano» al «soy»; ninguna nota apuntando a su oreja; un vídeo de cortar cebolla de verdad; toda la formación seguida (medio, superior, máster, cursos) y luego las prácticas, con Noma; y un camino mucho mejor que el verde.
- **Orden de etapas**: 1 medio · 2 superior · 3 máster · 4 cursos · 5 prácticas · 6 emprender… `k` es la etapa en `FO`, `FL` (duración), `BG`, `EN` y `ETI`, y también en `RTP`; los textos traducidos de `idiomas.mjs` van por texto exacto. Prácticas pasa de 2017 a **2018**, confirmado por el dueño.
- **Máster**: la mesa de números que se ve dentro de la escalera se queda de fondo y el título sale al momento. Fuera la lluvia de cifras y el texto que se descifraba.
- **Cebolla**: metraje real (Pexels 4252283), en blanco y negro (`fotos-herramientas/cebolla.py`), en ancho y de pie. Se carga el que toca.
- **Camino** (`ruta.js` + `fotos-herramientas/camino.py`): carretera de verdad (Pexels 7895574) enderezada para que la calzada caiga SIEMPRE en el mismo sitio y sin su línea amarilla. Encima, un lienzo transparente pinta solo las letras y las rayas. `RTM` son las medidas de cada vídeo (horizonte, apertura, distancia): si se cambia el vídeo hay que volver a medirlas. El vídeo ajusta su velocidad a la de las letras (`rtCorre`).
- **Food truck**: `truck-suelta.webp` es su foto recortada con el MISMO encuadre que `truck.webp` (`truck-suelta.py`); por eso, al llegar, el patio aparece alrededor sin que ella se mueva.
- **Cierre**: el mismo camino, con las fotos en vallas a los lados, y al anochecer la frase.
- **Notas**: apuntan al delantal, al pecho o al hombro. Nunca a la cara. En pantallas muy bajas, «sí, el mismo» no sale (pisaba el titular).

## Mentalidad y El libro · retoques del 30/12
- **Mentalidad** (al dueño le mola tal cual: no rehacer, solo afinar). En las etiquetas verdes de dos mitades pesa la suya («Donde otros veían un plato, **yo veía un negocio.**», `meEt`). En la lista doble, la pareja del centro va a plena tinta y el resto más flojo (la máscara de `meU`): se leen de una en una, los dos lados a la vez.
- **El libro**: el título se equivoca con «humano» (`LI_H`; ca «humà», en «human chef»), se borra y pone «marciano.». Al final baja, enseña la contraportada y **vuelve a la portada** (`LZ.vu`), algo ladeada para que se vean las hojas; el botón sale ahí.

## Asesoría · retoques del 30/12 (mandan sobre el punto 11)
- **Tiempo y dinero** (`pase1.js`, `p1Ng`/`p1Fl`): cada vez que sale la cara de la moneda se dibuja una flecha hasta «tu negocio». Se entiende que el dinero lo pone en SU negocio.
- **Hambre de éxito → plan** (`pase2.js`): el plato se va hacia abajo con su mantel. No acaba encima del plan.
- **Precio** (`pase5.js`): centrado, «Todo esto, por» y debajo el plato con «950 € + IVA». Sin el total con IVA (lo pidió el dueño). El «+ IVA» se queda siempre.
- **¿Empezamos?**: 1 eliges tu Día 1 · 2 haces el pago · 3 el plan se pone en marcha. «Reservar mi Día 1» lleva a **Stripe** con el día puesto en `client_reference_id` (`dia1_2027-01-12_cena`; se ve en la ficha del pago). El enlace va en `X.pago` (`pase-textos.mjs`): **vacío = abre WhatsApp** con el día escrito, para que nunca haya un botón muerto.
- **Después de pagar**: `reservado.html` (textos en `legal/reservado.json`, tres idiomas en una página, no indexada). Enseña el día que eligió (lo recuerda `localStorage.gg_dia1`) y un botón de WhatsApp ya escrito. Si pagó desde otro aparato, le pide el día.
- Para encenderlo: enlace de pago en Stripe de 950 € + IVA, pago único, con el NIF y el nombre del negocio como datos obligatorios, aceptación de condiciones y vuelta a `https://gastrogoan.com/reservado`.
- **Dudas en el final** (`#paFd`, `pase5.js`): «¿Dudas? Habla conmigo» abre WhatsApp, llamar y email con el mensaje empezado; datos e iconos salen del pie (`#wa`). Se cierra tocando fuera, con Escape o al salir con el tabulador. Las condiciones se aceptan AL PAGAR en Stripe: en la web ya no se habla de firmar.
- En el móvil (alto ≥ 740) la letra del final deja sitio a la foto (`H*.105` en `p5Cita`).
- **Condiciones** (`legal/textos.json`, tercera página de cada idioma): una sola dirección (`/condiciones`, la única que admite Stripe) con dos partes, `#app` y `#el-pase`. Una entrada `["#algo","Título"]` empieza parte nueva (`legal/legal.mjs`). Las de la App no cambian; las de El Pase salen del acuerdo del panel, de la garantía y de la web. ⚠️ Pendientes de abogado, y el acuerdo del panel aún dice 28 días.
- **La agenda de verdad** (`calendario-el-pase.gs`, Google Apps Script en la cuenta de Marcos; se pega a mano en script.google.com, tocar el fichero aquí no cambia nada allí). Lee su Google Calendar y devuelve solo días: `{'2027-01-12':'cn'}` (c = sin comida, n = sin cena). Máximo **3 clientes a la vez**, 30 días cada uno; el Día 2 tiene que estar libre de 9:30 a 18:30. Cada 5 minutos mira los pagos de Stripe con una clave restringida de solo lectura y apunta Día 1 y Día 2.
- Su dirección (`…/exec`) va en `X.cal` (`pase-textos.mjs`). Vacía: se puede elegir cualquier día, como antes. Puesta: los ocupados salen en gris, y si no contesta **no se cobra** (el botón vuelve a WhatsApp). Al pulsar «Reservar» se vuelve a mirar si hace más de un minuto.
- `X.cal` está encendida desde el 30/12. `X.pago` NO: se enciende al publicar en gastrogoan.com, porque Stripe devuelve a `/reservado` y enlaza `/condiciones`, que hasta entonces no existen allí. El enlace ya está apuntado al lado.

## La demo «Probarla ahora», con límites (30/12)
El dueño: «que haya límites, que no deje comprar licencia o salir». Es la app publicada (`deploy/app/public/index.html`) sin tocar; todo va en capas de la demo.
- **`demo-limites.js`**: se ocultan Negocios, Actualizar, Cerrar sesión y el estado de la nube, y en Mi Negocio las tarjetas de código, PIN, conexiones, VeriFactu y copias. Lo que queda y no se puede (Stripe, clave de IA, WhatsApp, enlaces) avisa con «Esto es la demo…» (es/ca/en). Lo que la app hace sola calla. Nunca se llega a la entrada, al selector ni a los asistentes. Cualquier PIN vale y lo dice.
- **Lo que se imprime se ve en papel** (`#gdPa`), dentro de la demo, con la letra de la página.
- **`viste()` en `demo-web.js`**: para que ninguna pantalla salga vacía: nombre del negocio, cinco fichas de cocina, gente fichada, tareas a medias, apertura firmada y clientes con visitas normales. Datos de ejemplo.
- **Barra de arriba** (`k4Abre`, `kit4.js`): cuatro atajos (`KX.P2.at` → `GD_VE(k)`), «Quiero la app» y «Cerrar». El iframe lleva `sandbox`: no abre ventanas ni saca a nadie de la web. Con la demo abierta los mandos de la película se esconden (`.k4-on`).
- En el precio, «Probarla ahora» es un botón, no un enlace pequeño. La tarjeta de «Mejor una sola» ya no queda debajo de los mandos.
- **Pruebas**: `node pruebas/demo-limites.mjs es|ca|en [desde,hasta]` toca los botones de 30 pantallas (ventanas y menús incluidos) y falla si aparece la entrada, el selector, un asistente, una compra o una petición fuera. `kit.mjs` prueba los atajos. Tras cambiar la app publicada: `node demo-web.mjs` y esta prueba.
- **Cataluña y cambio de día** (dicho por el dueño el 30/12): El Pase solo en locales de Cataluña (paso 1 y condiciones; si la factura es de fuera, el email le avisa). El cliente puede cambiar su Día 1 una vez, con 48 horas (31/12; antes 7 días). Pendiente en la app: quitar el acuerdo que se firma aparte (28 días, 250 €), porque ya se acepta al pagar.
- **La compra de la App, igual** (`/gracias`, `legal/gracias.{json,css,js}`): Stripe tiene que devolver a `https://gastrogoan.com/gracias?s={CHECKOUT_SESSION_ID}`. Con ese número, la agenda comprueba en Stripe que ha pagado, enseña los huecos de Marcos (L-V 9-19, sábados no, con 48 h de antelación, 30 días; margen y sábados, 31/12) y reserva una hora con Meet e invitación de Google. Se puede cambiar hasta 48 h antes. Al cliente, además de la invitación, le llega un email de Marcos con el Meet, qué tener a mano y el enlace para cambiar la hora; si paga y no elige hora, el enlace para elegirla. Sin número o si no contesta, queda el botón a su página de citas de Google. A Marcos le llega un email al venderse, al reservar o cambiar, y a las 24 h si no hay hora.
- El programa de Google usa el servicio avanzado **Calendar** (Servicios → Google Calendar API). Al cambiarlo: pegar, ejecutar `instalar` y Gestionar implementaciones → Editar → Nueva versión (la dirección no cambia).
- **Tras pagar El Pase nadie escribe a nadie** (dicho por el dueño el 30/12): `/reservado` explica el cliente misterioso y que el dueño del local tiene que estar durante el servicio elegido y al terminar; si no está y no avisó con 48 horas, El Pase se anula (salvo urgencia justificada, en las condiciones). La agenda le manda a Marcos el aviso y al cliente la confirmación en su idioma (`confirma_`; el idioma viaja en `client_reference_id`). Si el día no puede ser, al cliente no se le manda nada: le escribe Marcos. Nunca poner «a la hora marcada»: la hora no se le dice. **Pierde el importe íntegro** (decidido por el dueño el 30/12); se avisa también antes de pagar, en el paso 3.

## PUBLICADA en gastrogoan.com (30/12, noche)
- El dueño lo autorizó el 30/12, después del repaso final. `main` 08bff6e9. La web anterior está en el historial (`git show 1120fac1:deploy/web/public/...`). Comprobada en vivo: páginas, idiomas, los seis apartados, direcciones antiguas y los tres círculos.
- **Para volver a publicar**: copia limpia (`git archive HEAD | tar x -C <nueva>`) → `node web-cero/build.mjs` → `node web-cero/demo-web.mjs` → `node web-cero/salida.mjs <vacía> dominio` → sustituir `deploy/web/public` → ⚠️ `git add -f` de `favicon.png` e `icono-180.png` (el `.gitignore` se los salta) → batería en verde → `tools/subir-a-main.sh` con la unión de los ficheros nuevos y los de main.
- **Portada (30/12)**: tres círculos iguales. Contacto (llamar, WhatsApp, email), Instagram (GastroGoan, Le Petit Comité) y, en el propio punto del nombre, la «i» (textos legales). Desaparece el «legal» suelto.
- **El Pase**: si el cliente falta el Día 1 sin avisar, pierde el importe íntegro (decisión del dueño); con excepción por urgencia justificada. El abogado dio el visto bueno el 31/12 (lo dice el dueño) y ese día se encendió `X.pago`: «Reservar» lleva a Stripe.
- ⚠️ **31/12: el botón abría WhatsApp** a quien pulsaba antes de que la agenda de Google contestara (se pedía al llegar al calendario). Ahora se pide al entrar en la asesoría, con un segundo intento, y si alguien pulsa antes se espera hasta 8 segundos. Si Google no contesta se paga igual, porque el guion mira el día al recibir el pago y manda «REVISAR EL DÍA». WhatsApp queda solo para cuando está completo.
- ⚠️ Un texto que anima `meLin` NO se enciende además con `p1Vi`: salía entero de golpe encima del título de El Pase.
