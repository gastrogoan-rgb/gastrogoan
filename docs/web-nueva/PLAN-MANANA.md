# Plan de trabajo · web nueva al estilo Chef Masa

Base: la maqueta ya subida en https://gastrogoan-nueva.pages.dev (código en `web-nueva/masa/`) y la ficha de medidas `docs/web-nueva/FICHA-CHEFMASA.md`.
Composición acordada: **arriba** foto (trayectoria), Mentalidad, libro y Contacto; **abajo** los 3 servicios (Asesoría Plan 360º, App, Le Petit Comité). Sin repeticiones, de cerca.

## Paso 1 · Imágenes (lo que más se nota)
El dueño pasa **una imagen por objeto**; por cada una:
1. Comprobar resolución: mínimo 1000 px de lado, ideal 2000 (Masa usa 1792×2400). Si llega más pequeña, se dice y no se usa.
2. Recorte del fondo y limpieza del halo blanco del borde (umbral + contorno suave de 1-2 px).
3. **Sombra única para todos**: la misma dirección, desenfoque y opacidad en los 7 objetos. Es lo que hace que la rejilla de Masa parezca una sola mesa.
4. Encuadre uniforme: mismo tamaño visual (los anchos como la bandeja y el teléfono ocupan el ancho; los altos como el marco y el libro, el alto).
5. Exportar en WebP en **dos tamaños** (600 y 1200 px) con `srcset`, para que el móvil no descargue la grande y la pantalla retina se vea nítida.
6. Revisar cada una de cerca antes de pasar a la siguiente.

Correcciones ya acordadas: la tablet con la pantalla real de la app (no la inventada con dólares) y el pasaporte sin el escudo oficial (si al final entra).

## Paso 2 · Composición final
- 4 columnas que llenan el ancho y 2 filas que llenan el alto, como ahora.
- Añadir **«respiración»**: un desplazamiento suave del lienzo con el ratón (paralaje de ±20 px, con el mismo suavizado de 0,1 de Masa) para que esté vivo sin necesidad de arrastrar.
- Logo arriba con `mix-blend-mode`, que pase por encima de los objetos como en Masa.
- Comprobar en 1280, 1440, 1920 y 2560 de ancho, y en tablet vertical.

## Paso 3 · Movimiento y efectos (sacados de lo que funciona)
De Chef Masa, calcado con sus tiempos:
- Entrada: logo a 0,3 s, zoom de 0,5 a 1 en 2 s, objetos con rebote entre 1 y 1,8 s, botones a 3,2 s.
- Ratón encima: escala 1,2 en 1 s; panel lateral de 540 px; el objeto se encoge al abrir y vuelve con rebote; velo al 20 %; copiar enlace con tick dibujado; menú oscuro de 540 px; filtros con la X dibujada y las categorías en fila.
- Transición al cambiar de página: todos los objetos se encogen al azar.

Añadidos que funcionan en otras webs del estilo (Two Halves, galerías «drag to explore» premiadas en Awwwards):
- **Cursor que acompaña** con el nombre del objeto al pasar («Asesoría · Ver»), en lugar de etiquetas fijas: se entiende qué es cada cosa sin ensuciar la composición.
- **Sombra que se levanta** al pasar el ratón (el objeto «sube» de la mesa), además de la escala.
- **Grano de papel finísimo** sobre el fondo crema, para que no parezca un color plano.
- **Revelado del texto del panel** línea a línea con máscara (el texto sube desde una ranura).
- Todo con «reducir movimiento» respetado.

## Paso 4 · Contenido de cada panel
Formato fijo: foto grande → título → texto con capital inicial de 3 líneas → para quién y qué incluye → precio en gris → botón de WhatsApp con mensaje escrito + copiar enlace.
- Asesoría Plan 360º · App · Le Petit Comité: textos y precios ya escritos (revisarlos con el dueño).
- **Pendiente del dueño**: textos de Mi trayectoria y de Mentalidad (qué es y a quién ayuda), y la fecha del libro.

## Paso 5 · Menú, filtros y páginas
- Menú: Explorar, Mi trayectoria, Servicios (los 3), Mi libro, Mentalidad, Contacto.
- Filtros: Servicios / Sobre mí.
- Cada objeto con su dirección propia (`/asesoria`, `/app`, …) para poder mandar el enlace directo.

## Paso 6 · Calidad y publicación
1. Pruebas: ordenador, tablet y móvil (5 anchos), sin errores de consola, nada cortado, botones de 44 px como mínimo y contraste del texto.
2. Peso: objetivo menos de 1,5 MB en la primera carga.
3. Subir a gastrogoan-nueva.pages.dev para que el dueño la pruebe en su móvil.
4. **Solo con el visto bueno del dueño** se lleva a gastrogoan.com.
