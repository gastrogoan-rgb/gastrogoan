# Testing y validación (F16)

Estado a 10/12/2026: **batería amplia y con CI; no ejecutada en esta revisión**. Todo lo que sigue sobre qué prueba existe se ha comprobado con `ls`/`grep`; los resultados de pasar/fallar son los registrados en `estado.json` y en `CLAUDE.md`, no los de hoy.

## Qué hay
- `test/*.mjs`: 320 ficheros (6 son ayudas con prefijo `_`). `bash test/todo.sh` (= `npm test`) lanza **308 pruebas en paralelo** (`lanzar`) y las vigila con 307 `espera` + 1 `acepta`. ⚠️ Doble lista: añadir una prueba solo a `lanzar` la deja corriendo sin que nadie mire su resultado. Fuera de `todo.sh` quedan 7 pruebas sueltas (`carrera-sync-generico`, `cobertura`, `revision-movil`, `revision-movil-web`, `servicio`, `teclado`, `ventanas-todas`).
- `acepta` es el único fallo tolerado a conciencia (botones compactos de Comandas Cocina, 91×25 px, pedidos por el dueño el 9/09): sale en 🟡 y no tumba la batería. Cualquier otro ❌ pone `exit 1`.
- `test/emulador/`: 25 ficheros `.mjs` y 7 `.sh` (`run.sh`, `topes-reglas.sh` y cinco `run-*.sh`). `bash test/emulador/run.sh` levanta el emulador oficial de Firebase con las reglas REALES (`reglas/`) y dos navegadores. `run-aislamiento.sh`, `run-suplantacion.sh`, `run-sync-escenarios.sh` (escenarios de sincronización S1-S9 y T3-N1..N5), `run-capacidad-dueno.sh` y `run-ventas.sh` demuestran ataques y escenarios concretos; `topes-reglas.sh` es lo único del emulador que lanza `todo.sh` (línea 318).
- CI: `.github/workflows/pruebas.yml` ejecuta en cada push y PR `node -c` de `js/*.js`, `bash build.sh` y `bash test/todo.sh` (límite 30 min). No instala Java ni `firebase-tools`, así que **casi ninguna prueba de emulador corre en CI** (GG-045, EN ANÁLISIS). Sí corren las de navegador, con el Chromium de Playwright enlazado a la ruta que esperan los ficheros (`/opt/pw-browsers/chromium-1194/...`).
- Reloj simulado: `GG_FECHA=2026-11-15T23:30 NODE_OPTIONS="--import $PWD/test/_reloj.mjs" bash test/todo.sh` caza pruebas que dependen de la hora o el día.

## Fallos conocidos y registrados (no se ocultan)
- **GG-040:** `demo` y `fiscal-motor` fallan según la fecha (pasan con `GG_FECHA=2026-11-15`); `panel-v2` y `avisos-campana` esperan valores fijos. Estado EN ANÁLISIS desde el 2/12; no consta que se hayan corregido.
- `plan360-sync` (emulador): falla con y sin los arreglos (GG-085). `espejo-sesion.mjs` inestable (GG-088). `puesta a punto` y Manual/Tour fallan a veces bajo carga (GG-084, GG-089).
- Cuántas fallan **hoy** no se ha medido. El recuento «~280 ✅ y 4 fallos» de la versión anterior es del 3/12; la batería ha crecido a 308.

## Regla de oro de las tandas de reparación
Cada reparación lleva una prueba que **falla sin el arreglo** (se comprueba con `git checkout <commit>~1 -- js/…`), y solo se publica con batería y emulador sin fallos nuevos; si toca dinero o sincronización, con escenario de dos aparatos. Un `cc.mjs set … estado=VALIDADO` solo exige que el campo `evidencia` no esté vacío: la regla la cumple quien reparó, no la herramienta.

## Trampas aprendidas
Emulador zombi que se reutiliza (matar antes de cada `run.sh`); `setLang`/`setViewport({isMobile:true})` recargan la página y borran lo sembrado; mirar las líneas ✅/❌ y no solo «ERRORES JS»; `evaluate()` convierte una promesa rechazada en «gestionada» (usar un `<script>`); no editar ficheros ni hacer `git stash` mientras corre la batería; las fechas relativas deben quedarse dentro del mes; el entorno de trabajo se reinicia cada hora y mata procesos largos (lanzar la batería justo después del reinicio); ir a la misma URL con otro `#hash` no recarga.

## Lo que NO cubre ninguna prueba (declarado)
Hardware (impresora térmica, cajón), iPhone/iPad reales, redes de operador bloqueadas, Stripe real, reglas **desplegadas** en proyectos Firebase reales (las pruebas usan las del repositorio), el Worker de pagos desplegado, la nube de cada cliente, carga con muchos negocios a la vez, lectores de pantalla. Las pruebas miden lo que se les ha enseñado a medir: F10 (barrido pantalla a pantalla con el dueño) y F18 (revisión independiente) siguen siendo necesarios.
