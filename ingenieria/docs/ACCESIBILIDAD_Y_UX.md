# Accesibilidad y calidad visual (F12)

Estado: **DIAGNÓSTICO AUTOMATIZADO EXISTENTE; revisión humana pendiente (F10)** · 3/12/2026.

## Lo que ya vigila la batería (cada prueba falla si se rompe)
Contraste de texto ≥ 4,5:1 (`contraste.mjs`, y `contrastem.mjs` a 360 px); objetivo táctil mínimo y letra ≥ 11 px (`movil.mjs` en 5 anchos 320–430, `movil-lectura.mjs` con 47 estados y apaisado); nada cortado ni palabras partidas; ventanas y avisos siempre enteros dentro del área visible, también con teclado abierto (`ventanas-visibles.mjs`); barredor de ventanas (`ventanas-todas.mjs`); app entera en es/ca/en sin claves sin traducir (`traducciones.mjs`, `claves-sin-traducir.mjs`); movimiento solo bajo `prefers-reduced-motion:no-preference`; zoom desbloqueado desde el 14/09.

## Abierto (conocido)
- **GG-040/041:** el contraste a 360 px con datos llenos tiene elementos por debajo de 4,5:1 (la prueba lo señala en rojo y no se oculta).
- **Lectores de pantalla:** no hay prueba automática con un lector real; las etiquetas `aria` en iconos sueltos se cubren con `data-tip`/`aria-label` en las pantallas rediseñadas, pero no hay barrido global. Pendiente: recorrido con axe-core/lector sobre las pantallas principales (requiere instalar una dependencia de pruebas; no se hizo de noche para no alterar el entorno de la batería).
- **Navegación por teclado:** el menú de acciones (⋯) y el tour sí; el resto de modales no están auditados.
- **iPhone/iPad reales:** hay prueba de las trampas conocidas (`apple.mjs`) pero ningún aparato real.

## Qué hace falta de una persona
El barrido pantalla a pantalla (F10) con el dueño: lo que miden las pruebas es solo lo que se les ha enseñado a medir (lección del vídeo en un móvil real del 16/11).
