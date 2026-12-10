# Revisión independiente (F18)

Estado a 10/12/2026: **PAQUETE PREPARADO; REVISIÓN NO REALIZADA**. Nada de lo auditado hasta hoy es una certificación externa: lo hizo el propio equipo de ingeniería (sesiones de IA + el dueño). Esta página dice qué se entregaría a un revisor, qué debe mirar una persona y qué NO se puede afirmar sin ella.

## Qué se entregaría
- Documentación: `ingenieria/docs/*.md` (arquitectura, inventario, plan, diseño de reglas e identidad, este conjunto de fichas) y `ingenieria/datos/estado.json` (118 incidencias con su evidencia; `node ingenieria/cc.mjs informe` lo exporta a Markdown).
- Reproducibles, todos sobre el emulador oficial de Firebase con las reglas reales del repositorio: `bash test/todo.sh` (batería, ~320 ficheros `test/*.mjs`), `bash test/emulador/run.sh` (dos navegadores), y fuera de la batería a propósito `run-aislamiento.sh`, `run-suplantacion.sh`, `run-sync-escenarios.sh`, `run-capacidad-dueno.sh` (cada ataque se demuestra, no se afirma).
- Reglas: `reglas/reglas-de-cada-negocio.json`, `reglas/reglas-de-la-plataforma.json` y la copia embebida `FIREBASE_RULES_JSON` (`js/core.js`); `test/reglas.mjs` obliga a que sean idénticas. Desde el commit `0e4dde71` (3/12) los nodos de identidad por negocio (`owners`, `ownerKeys`, `cifrado`) ya están DENTRO de esos ficheros (`run-capacidad-dueno.sh` los copia tal cual al emulador); el generador de «reglas candidatas» que citan otros documentos ya no existe en el árbol. Qué reglas hay publicadas en cada proyecto Firebase real no se puede comprobar desde el repositorio.
- Informes de la auditoría del 7-9/12 (A1 sincronización, A2 dinero, A3 seguridad, A4 fiscal, C arquitectura, B verificaciones): viven en el directorio de trabajo de la sesión, **no en el repositorio**; sus conclusiones están volcadas como GG-098 a GG-118.

## Qué debe mirar una persona (no automatizable desde el repositorio)
1. Reglas de Firebase **desplegadas** (no solo el JSON del repositorio), antes y después de pegar las nuevas, con datos reales de un negocio.
2. Worker de pagos **desplegado** (se pega a mano; nada prueba que coincida con `worker/pagos-worker.js`, GG-044), sus secretos y la cuenta de servicio.
3. Cloudflare (DNS, caché, WAF, DNSSEC, 2FA), Hetzner y ajustes de GitHub: no se han podido inspeccionar (GG-047, T-011 sin iniciar).
4. Pentest del flujo de cuentas: `ownerAuth`, `codeClaims`, código maestro GGGG, entrada de emergencia de 24 h (GG-015, GG-117).
5. RGPD (borradores en `docs/RGPD-*.md`), condiciones de compra, VeriFactu (la app no debe venderse como cumplidora), plazo APPCC de la comunidad autónoma.
6. Fiscal: las cuentas están hechas a mano por el equipo y verificadas contra AEAT/BOE según `CLAUDE.md`; un gestor colegiado no las ha revisado (hay reglas marcadas «pendiente de verificar», p. ej. País Vasco foral).
7. Accesibilidad con lector de pantalla y dispositivos Apple reales.

## Cómo entra lo que diga el revisor
Cada hallazgo se registra con `cc.mjs add incidencias` con su evidencia; si contradice algo escrito aquí, manda el revisor. Una incidencia no pasa a VALIDADO sin evidencia (la herramienta solo exige que el campo no esté vacío).

## Qué NO se ha verificado
Que alguien externo haya reproducido ninguno de los ataques; que el paquete sea suficiente para un tercero que no conozca el proyecto (no se ha probado a entregarlo).
