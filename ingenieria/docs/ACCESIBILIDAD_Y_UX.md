# Accesibilidad y calidad visual (F12)

Estado a 10/12/2026: **medición automática amplia; accesibilidad real SIN auditar**. Las pruebas miden lo que se les enseñó a medir (lección del vídeo en un móvil real, 16/11): no sustituyen el barrido pantalla a pantalla con el dueño (F10, T-014, sin iniciar).

## Normas de la casa que fijan las pruebas (de `CLAUDE.md`)
Contraste de texto ≥ 4,5:1 (3:1 si es grande) · objetivo táctil ≥ 44×44 px (la comanda del TPV tiene una excepción pedida por el dueño: 28 px) · letra ≥ 11 px (`.txt-xs`) · campos ≥ 16 px en móvil (si no, Safari de iPhone amplía la página) · una palabra nunca se parte · ventanas y avisos enteros dentro del área visible (`--vvh`, `--vvb`, `js/ui.js`) · todo el movimiento dentro de `prefers-reduced-motion:no-preference` · zoom permitido (se quitó `user-scalable=no` el 14/09; `index.html` solo conserva el comentario) · app y web pública completas en es/ca/en.

## Pruebas que lo vigilan (existen en `test/`; salvo la indicada, `test/todo.sh` las lanza)
| Qué | Prueba |
|---|---|
| Contraste a tamaño normal | `contraste.mjs` (espera «contraste suficiente») |
| Contraste a 360 px con datos llenos | `contraste-movil.mjs` (espera «llega a 4,5:1»; GG-041 REPARADO el 5/12) |
| Móvil en 5 anchos (320-430): táctil, letra, cortes | `movil.mjs`; `movil-lectura.mjs` (47 estados + ventanas, también apaisado) |
| Ventanas, avisos y desplegables dentro del área visible, con teclado abierto | `ventanas-visibles.mjs`; barredor `ventanas-todas.mjs` (**NO está en `todo.sh`**: se corre a mano, p. ej. `ANCHO=360 node test/ventanas-todas.mjs`) |
| Traducciones completas | `traducciones.mjs`, `claves-sin-traducir.mjs` |
| Trampas de Safari | `apple.mjs` (simulación, no aparato real) |

## Lo que se ha comprobado que NO hay (lectura de código, 10/12)
- La ventana principal de la app (`#modal-box`, `index.html:784`; `openModal`, `js/ui.js:3119`) no declara `role="dialog"` ni `aria-modal`. Sí lo declaran la capa de «cambios sin guardar» (`gg-salida-sobre`, `js/ui.js:2574`) y la ventana de la web pública (`reservagastrogoan.html:1852`). No se ha verificado si el foco se mueve a la ventana ni si queda atrapado dentro: **sin prueba**.
- Ninguna prueba de accesibilidad automatizada (axe-core u otra): no hay ninguna en `test/` ni en `test/todo.sh`.
- Los iconos sueltos se rotulan con `data-tip`/`aria-label` solo en las pantallas rediseñadas (norma de Personal, 31/10); no hay barrido global.

## Abierto
- Lectores de pantalla (VoiceOver, TalkBack, NVDA): ninguna prueba ni revisión manual registrada.
- Teclado: el menú ⋯ (`ggMenuAcciones`: flechas, Enter, Escape) y el tour sí; el resto de ventanas no están auditadas.
- iPhone/iPad reales: nunca probado en aparato (limitación declarada en `CLAUDE.md`, «Pendiente» 3).
- Decisiones de diseño del dueño sin cerrar: emojis de los paneles privados.

## Incoherencias detectadas en la versión anterior de esta ficha
- Citaba `contrastem.mjs` (no existe; el fichero es `contraste-movil.mjs`).
- Atribuía el contraste a 360 px a «GG-040/041 en rojo». GG-040 trata de pruebas que dependen de la fecha (demo, fiscal-motor, panel-v2, avisos-campana), no de contraste; GG-041 figura REPARADO. Si hoy `contraste-movil.mjs` pasa o falla **no se ha ejecutado en esta revisión**.
