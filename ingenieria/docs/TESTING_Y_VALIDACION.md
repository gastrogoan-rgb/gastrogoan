# Testing y validación (F16)

Estado: **BATERÍA ESTABLE; cobertura declarada** · 3/12/2026.

## Qué se ejecuta
- `bash test/todo.sh`: la batería completa en paralelo (cada prueba con su explicación y dos listas, `lanzar` y `espera`: añadir solo una deja la prueba sin vigilar). Al 3/12 imprime ~280 resultados ✅ y **4 fallos conocidos y registrados** (no se ocultan): *fiscal-motor* (depende de la fecha), *panel-v2*, *campana de avisos* y *contraste a 360 px* (GG-040/041).
- `bash test/emulador/run.sh`: emulador oficial de Firebase con las reglas REALES y dos navegadores (163 ✅; falla solo `plan360-sync`, preexistente, que falla igual sin los arreglos).
- Pruebas de diseño/auditoría FUERA de la batería a propósito: `run-aislamiento.sh`, `run-suplantacion.sh`, `run-sync-escenarios.sh` (S1–S9), `run-capacidad-dueno.sh`. Demuestran ataques y escenarios; no deben fallar el CI.
- CI: `.github/workflows/pruebas.yml` en cada push y PR.

## Regla de oro de esta auditoría
Cada reparación lleva una prueba que **falla sin el arreglo** (se comprueba), y solo se publica con la batería sin fallos nuevos y el emulador completo sin fallos nuevos; si toca dinero o sincronización, con escenario de dos aparatos. La herramienta (`cc.mjs`) impide marcar VALIDADO sin evidencia.

## Trampas aprendidas (para no repetirlas)
Emulador zombi que se reutiliza (matar antes); `setLang`/`setViewport` recargan la página; mirar las líneas ✅/❌ y no solo «ERRORES JS»; `evaluate()` hace que el navegador dé una promesa rechazada por gestionada (usar un `<script>`); no editar ficheros mientras corre la batería; `isGestionLocked` envuelve la API de Gestión Económica (sembrar sesión de propietario).

## Lo que NO cubre ninguna prueba (declarado)
Hardware (impresora térmica, cajón), iPhone/iPad reales, redes de operador bloqueadas, Stripe real, la nube de cada cliente real, rendimiento con muchos negocios a la vez, accesibilidad con lector de pantalla. F10 (barrido pantalla a pantalla con el dueño) y F18 (revisión independiente) siguen siendo necesarios: las pruebas miden lo que se les ha enseñado a medir.
