# Continuidad de trabajo

Estado: **EN CURSO** · actualizado 3/12/2026 (noche)

## Dónde estamos (verificado)
- **Hecho y publicado en producción:** hotfix XSS app del dueño (GG-062, sello 02/12 23:28) y hotfix XSS web pública (sello 02/12 23:40). Copia diaria de la plataforma cifrada y restaurada en emulador (GG-007, en validación).
- **Auditado / en validación:** F01 inventario, F02 arquitectura, F03 código, F04 Firebase y datos (15 comprobaciones demostradas), F05 sincronización (reproducida por dos vías). F06 seguridad a medias. F13 y F14 hechas (PLAN_DE_REPARACION.md).
- **Incidencias:** 85 registradas; P0 abiertos: GG-015 (suplantación de dueño), GG-076 (cifrado de datos de clientes anulable), GG-001 (service worker, en validación), GG-049 (en validación). GG-002 (cliente Mikarma) APARCADO por el dueño.
- **Arreglo en la rama, NO publicado:** GG-049/GG-052 (foto base de sincronización persistente en IndexedDB) + coherencia del catch del espejo público. Validado: batería 278 ok (5 fallos conocidos + 1 inestable bajo carga), escenarios de dos aparatos (8 casos de pérdida desaparecen), suite de emulador limpia en 2 de 3 pasadas.
- **BLOQUEO ACTUAL para publicar A1:** en la última pasada de `test/emulador/run.sh` falló una comprobación de sync-real («empleado y su ficha llegaron al móvil»: el empleado no llegó, la ficha sí). Pasó en las dos pasadas anteriores con el arreglo. Hay que decidir si es una carrera previa o mía: repetir `SOLO=sync-real.mjs bash test/emulador/run.sh` ≥ 5 veces CON el arreglo y ≥ 5 SIN él (código de antes del commit c6cfe4ee: `git checkout c6cfe4ee~1 -- js/core.js js/app.js && bash build.sh`; restaurar con `git checkout HEAD -- js/core.js js/app.js`). Mirar SIEMPRE las líneas ✅/❌, no solo «ERRORES JS».

## COLA DE LA NOCHE (en este orden; cada punto cierra con prueba, batería y registro en el panel)
1. **Resolver el bloqueo de arriba.** Si es de mi cambio: corregir y repetir. Si es una carrera previa: documentarla (incidencia) y seguir.
2. **Publicar A1** SOLO si: batería sin fallos nuevos + `run.sh` completo en verde + sync-real estable. Método: `bash deploy/actualizar.sh`; commit en la rama; luego rama temporal desde `origin/main` con `git checkout <rama> -- js/core.js js/app.js deploy` (+ tests tocados) y `git push origin <tmp>:main`. **Nunca subir `ingenieria/` ni las pruebas de ataque a `main`** (repositorio público). Comprobar el sello con curl.
3. **A2** fiabilidad de guardado: saveDB propaga fallo; borrar solicitud tras guardado real; liberar reclamo si falla; re-enganchar oyente de solicitudes; try/catch en applyRemoteBlock y vnProcesar (GG-057, GG-030, GG-064, GG-058, GG-061). Pruebas que fuerzan el fallo antes de arreglar.
4. **A3** aviso ROJO de no-sincronización + reintento sin SDK + botón Diagnóstico + prueba de las dos cargas con service worker (GG-051, GG-056).
5. **A4** dinero y fechas con cuentas hechas a mano (GG-065, GG-022, GG-024, GG-025, GG-066 a GG-068, GG-026, GG-060).
6. **A5** datos que no se pierden por diseño (GG-020, GG-021, GG-017, GG-018, GG-023) y **A6** higiene (GG-074, GG-027, GG-050).
7. **Diagnóstico pendiente sin necesitar al dueño:** F11 pruebas de carga locales con datos sintéticos (honestas, con límites declarados), F12 accesibilidad automatizada, F07 lo que se vea desde el repositorio, F09 diseño de la copia por negocio.
8. **Preparar, SIN aplicar:** texto exacto de las reglas de Firebase de la tanda B con sus pruebas antes/después (`aislamiento-reglas.mjs`, `suplantacion-reglas.mjs`); documentos de diseño de C1 (identidad por negocio) y C2 (sincronización por registro); documentos finales de `ingenieria/docs/` al día.

## LÍMITES (no se hace de noche, sin el dueño despierto)
- No se tocan las reglas de Firebase en producción (las pega el dueño). No se rota ni se toca ningún secreto. No se hacen pagos reales ni se usa Stripe real.
- No se empieza C1 ni C2 en código (exigen autorización). No se hace nada destructivo ni en datos de clientes.
- Solo se publica en `main` lo que haya pasado: batería sin fallos nuevos, suite de emulador completa en verde y, si toca dinero o sincronización, los escenarios de dos aparatos. Si algo no cuadra: NO publicar y dejarlo en el panel como mensaje al dueño.
- Si la hora de Madrid pasa de las 09:00 del 3/12, parar y dejar resumen; desactivar el disparador horario.

## Para el dueño por la mañana
Abrir el Control Center (pestaña Resumen y Comunicación). Ahí estará qué se publicó (con sello), qué falló y qué decisiones necesitan su visto bueno (reglas de Firebase, identidad por negocio, repositorio privado, revisión independiente, barrido de pantallas).

## Al empezar una sesión
`git status`, `git log --oneline -8`, `node ingenieria/cc.mjs estado`, leer respuestas del panel (ArtifactData list `respuestas`), `node ingenieria/diagnostico.mjs`. No dar por hecho lo escrito: comprobar.

## Al terminar una sesión
Actualizar este fichero, `cc.mjs snapshot`, publicar el panel, commit y push de la rama.
