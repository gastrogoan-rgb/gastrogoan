# Continuidad de trabajo

Estado: **EN CURSO** · actualizado 3/12/2026 09:10 (Madrid) · NOCHE TERMINADA, disparador desactivado

## Dónde estamos (verificado)
- **En producción (comprobado con curl):** hotfix XSS app (GG-062) y web pública; **A1** foto base de sincronización persistente (GG-049/052, sello 03/12 02:46); **A2** guardado fiable (GG-057/058, sello 03/12 03:21). Copia diaria de la plataforma cifrada y restaurada en emulador (GG-007).
- **A3 PUBLICADO (sello 03:58 UTC+? ver version.json), A3b hecho (test/dos-cargas.mjs; hallazgo GG-087 long-polling vs CSP, a decidir) y A4 parcial PUBLICADO (GG-065 importes, GG-022 cierre con ventas de ayer, GG-060 promesas; sello 03/12 06:11). A4 resto y A5 PUBLICADOS (sello 06:53 UTC del 3/12: GG-066, 026, 017, 018, 020, 023). Quedan: GG-024 (exige guardar la fecha de cierre de mes: decisión), GG-021 (plazo APPCC: pregunta legal), GG-068, A6, T-016.** (histórico: A3 (aviso rojo/ámbar de no-sincronización, campana, diagnóstico, reintento del SDK; GG-051/056) escrita y probada (`test/aviso-nube.mjs` 13 ✅; falla sin el arreglo), commit en la rama, SIN publicar.** Su batería completa se lanzó a las ~03:25; falta su resultado, luego la suite de emulador.
- **Diagnóstico:** F01-F05 auditadas/en validación, F06 a medias. Plan de reparación en `PLAN_DE_REPARACION.md`; diseño de reglas e identidad en `DISENO_REGLAS_Y_IDENTIDAD.md` (SIN aplicar).
- **Incidencias:** ~88; P0 abiertos: GG-015 (suplantación de dueño, exige reglas), GG-076 (cifrado anulable, exige identidad), GG-001 (service worker, en validación). GG-002 (cliente Mikarma) APARCADO por el dueño.
- **Fallos conocidos de la batería (no son nuevos):** demo y fiscal-motor (dependen de la fecha), panel-v2, campana de avisos, contraste a 360 px (GG-040/041); `puesta` es inestable bajo carga. En `test/emulador/run.sh`: `plan360-sync` (falla igual sin los arreglos).
- **TRAMPAS APRENDIDAS (leer antes de repetir pruebas de emulador):** (1) Un emulador zombi de una ejecución cortada se REUTILIZA y arrastra datos: antes de cada `run.sh` hacer `pkill -f firebase-database-emulator; pkill -f "firebase emulators"`. (2) `setLang()` y `setViewport` recargan la página y borran lo sembrado. (3) Mirar SIEMPRE las líneas ✅/❌, no solo «ERRORES JS». (4) Para comparar con/sin un arreglo, `git checkout <commit>~1 -- js/...` (un `git stash` no sirve si ya está commiteado). (5) `git stash`/checkout de ficheros mientras corre una batería falsea sus resultados.

## COLA DE LA NOCHE (en este orden; cada punto cierra con prueba, batería y registro en el panel)
1. **Resultado de la batería de A3** → si solo salen los fallos conocidos: suite `bash test/emulador/run.sh` (con emulador limpio) → si solo falla `plan360-sync`: publicar A3. Método: `bash deploy/actualizar.sh`; commit en la rama; rama temporal desde `origin/main` con `git checkout <rama> -- <ficheros de código> deploy <tests>` y `git push origin <tmp>:main`. **Nunca subir `ingenieria/` ni pruebas de ataque a `main`** (repositorio público). Comprobar el sello con curl. Registrar en el panel y reparar GG-051/056 con su evidencia.
2. **A3b: prueba de las dos cargas** con service worker activo y la cabecera real (T-009; regla 1 de la norma nº 1): servir `dist/` con `deploy/app/public/_headers` desde un host que no sea localhost (127.0.0.2), cargar dos veces, comprobar que el SDK sigue cargando y que el service worker no intercepta lo ajeno. Si la red del entorno no llega a gstatic, declararlo en la prueba y no inventar resultado.
3. **A4** dinero y fechas con cuentas hechas a mano: lectura de importes con punto de miles (GG-065, `leerImporteCierre` y hr.js/recipes.js), cierre de caja por día comercial (GG-022), cierre de mes que protege ventas nuevas (GG-024), cuenta por comensal y pago mixto al céntimo (GG-066/068), fechas locales en conciliación/motor fiscal/I+D (GG-026), candado del cierre (GG-060).
4. **A5** datos que no se pierden por diseño: archivar solo ejercicios cerrados (GG-020), APPCC no se borra sin exportar (GG-021), empleado no cambia la nube (GG-017), sucursal no hereda la identidad pública (GG-018), registro de jornada anota quién (GG-023). **A6** higiene (GG-074, GG-027, GG-050).
5. **Diagnóstico pendiente sin necesitar al dueño:** F11 pruebas de carga locales con datos sintéticos (con límites declarados), F12 accesibilidad automatizada, F07 lo visible desde el repositorio, F09 diseño de la copia por negocio.
6. **Preparar, SIN aplicar:** texto de reglas B1/B2 con pruebas antes/después; C1/C2 ya diseñados (esperan decisión del dueño). Documentos finales de `ingenieria/docs/` al día.

## LÍMITES (no se hace de noche, sin el dueño despierto)
- No se tocan las reglas de Firebase en producción (las pega el dueño). No se toca ningún secreto. Sin pagos reales ni Stripe real.
- No se empieza C1 ni C2 en código (exigen autorización). Nada destructivo ni sobre datos de clientes.
- Solo se publica en `main` lo que haya pasado: batería sin fallos nuevos, suite de emulador completa sin fallos nuevos y, si toca dinero o sincronización, los escenarios de dos aparatos. Si algo no cuadra: NO publicar y dejarlo en el panel como mensaje al dueño.
- Si la hora de Madrid pasa de las 09:00 del 3/12, parar y dejar resumen; desactivar el disparador horario (`update_trigger enabled=false`, id `trig_01EuysErV9je2VviswKXedhT`).

## Para el dueño por la mañana
Abrir el Control Center (https://claude.ai/artifact/72uEwLA7uf4Axq49ZpkBgC): pestaña Resumen y Comunicación. Decisiones que le esperan: identidad por negocio (empezar por lo que cierra los críticos sin tocar a los empleados), pegar reglas de Firebase en su momento, repositorio privado, revisión independiente, barrido de pantallas.

## Al empezar una sesión
`git status`, `git log --oneline -8`, `node ingenieria/cc.mjs estado`, leer respuestas del panel (ArtifactData list `respuestas`), `node ingenieria/diagnostico.mjs`. No dar por hecho lo escrito: comprobar.

## Al terminar una sesión
Actualizar este fichero, `cc.mjs snapshot`, publicar el panel, commit y push de la rama.
