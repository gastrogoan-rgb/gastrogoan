# Continuidad de trabajo

Estado: **AL DÍA** · actualizado 12/12/2026 15:35 (Madrid) · TRABAJO AUTÓNOMO EN CURSO (disparador horario activo)

## Dónde estamos (verificado)
- **En producción (comprobado con curl):** hotfix XSS app (GG-062) y web pública; **A1** foto base de sincronización persistente (GG-049/052, sello 03/12 02:46); **A2** guardado fiable (GG-057/058, sello 03/12 03:21). Copia diaria de la plataforma cifrada y restaurada en emulador (GG-007).
- **A3 PUBLICADO (sello 03:58 UTC+? ver version.json), A3b hecho (test/dos-cargas.mjs; hallazgo GG-087 long-polling vs CSP, a decidir) y A4 parcial PUBLICADO (GG-065 importes, GG-022 cierre con ventas de ayer, GG-060 promesas; sello 03/12 06:11). A4 resto y A5 PUBLICADOS (sello 06:53 UTC del 3/12: GG-066, 026, 017, 018, 020, 023). Quedan: GG-024 (exige guardar la fecha de cierre de mes: decisión), GG-021 (plazo APPCC: pregunta legal), GG-068, A6, T-016.** (histórico: A3 (aviso rojo/ámbar de no-sincronización, campana, diagnóstico, reintento del SDK; GG-051/056) escrita y probada (`test/aviso-nube.mjs` 13 ✅; falla sin el arreglo), commit en la rama, SIN publicar.** Su batería completa se lanzó a las ~03:25; falta su resultado, luego la suite de emulador.
- **Diagnóstico:** F01-F05 auditadas/en validación, F06 a medias. Plan de reparación en `PLAN_DE_REPARACION.md`; diseño de reglas e identidad en `DISENO_REGLAS_Y_IDENTIDAD.md` (SIN aplicar).
- **Incidencias:** ~88; P0 abiertos: GG-015 (suplantación de dueño, exige reglas), GG-076 (cifrado anulable, exige identidad), GG-001 (service worker, en validación). GG-002 (cliente Mikarma) APARCADO por el dueño.
- **Fallos conocidos de la batería (no son nuevos):** demo y fiscal-motor (dependen de la fecha), panel-v2, campana de avisos, contraste a 360 px (GG-040/041); `puesta` es inestable bajo carga. En `test/emulador/run.sh`: `plan360-sync` (falla igual sin los arreglos).
- **TRAMPAS APRENDIDAS (leer antes de repetir pruebas de emulador):** (1) Un emulador zombi de una ejecución cortada se REUTILIZA y arrastra datos: antes de cada `run.sh` hacer `pkill -f firebase-database-emulator; pkill -f "firebase emulators"`. (2) `setLang()` y `setViewport` recargan la página y borran lo sembrado. (3) Mirar SIEMPRE las líneas ✅/❌, no solo «ERRORES JS». (4) Para comparar con/sin un arreglo, `git checkout <commit>~1 -- js/...` (un `git stash` no sirve si ya está commiteado). (5) `git stash`/checkout de ficheros mientras corre una batería falsea sus resultados.

## ÚLTIMO (12/12 15:35 Madrid): REVISIÓN DE ESTADO REAL. Sin cambios de código; nada nuevo que publicar en la app (producción = sello 11/12 20:45).
- Cerradas en el panel con su prueba (ya estaban en `main`): GG-050, GG-067, GG-111, GG-112, GG-114. GG-113 queda a falta de que el dueño pegue el Worker de pagos (`limpiarPagosViejos`).
- Los «4 fallos conocidos» de la batería (fiscal-motor, panel-v2, campana, contraste) PASAN el 12/12 (dependían de la fecha); no hay fallos conocidos hoy salvo `plan360-sync` en el emulador.
- C2 (sincronización por registro) NO se hace: decisión del dueño del 10/12 (M-013), se avisa de los cambios descartados. GG-080/081/083/115 quedan como riesgo aceptado y documentado.
- A6, GG-021 y GG-024 ya estaban publicados el 3/12: el texto del disparador horario («ORDEN: A6…») está DESFASADO; no hay nada que rehacer.
- Lo que queda NO depende del ingeniero: pegar reglas B1 (~18/12, `reglas/NOTAS.md` «C1/B»), pegar el Worker de pagos, GG-117 (entrada de emergencia, decisión), GG-118/GG-036 (VeriFactu, empresa externa), GG-006 (repositorio privado), GG-027 (push de pago: decisión de coste), reembolso de 0,55 €, barrido pantalla a pantalla (T-014) con el dueño.
- Disparador horario `trig_01EuysErV9je2VviswKXedhT`: sigue activo; pausarlo requiere confirmación del dueño.

## ANTERIOR (6/12 00:15 Madrid): PUBLICADO sello 00:07: GG-036 (segundo ticket por lo añadido). Siguiente: C2 (último, con emulador de 2-3 aparatos y bandera); 2.º servidor el 9/12; revisar «Plataforma» del admin con el dueño.
## ANTERIOR (5/12 23:10 Madrid): PUBLICADO sello 22:07: herramienta «Plataforma» del admin (GG-042) y copia diaria en la nube del negocio (T-026). Siguiente: GG-036 (dos tickets), C2 al final, 2.º servidor el 9/12.
## ANTERIOR (5/12 22:10 Madrid): PUBLICADO sello 21:07: fase 1 (PIN actual al cambiar, PIN 6+ obligatorio, conexión a los 7 días con emergencia), GG-028, GG-025, GG-068, GG-074, GG-039, GG-061, GG-041, GG-043. Plan en PLAN_TANDA_5_DICIEMBRE.md. Siguiente: herramienta admin para medir/limpiar plataforma (GG-042), copias por negocio (T-026), GG-036, C2 (último), 2.º servidor el 9/12.
## ANTERIOR (4/12 17:10 Madrid): PUBLICADO sello 17:06: negocios duplicados (reconocer por código/licencia/tenantId, una sola lectura de la lista, registro de creaciones en el diagnóstico). Pendiente: confirmar con el dueño si deja de salir «uno de más» (si no, pedir Copiar diagnóstico).
## ANTERIOR (4/12 16:10 Madrid): PUBLICADO sello 16:07: autocuración del nombre del negocio, empleado de baja (ficha, bloqueos, coste estimado con meses cerrados congelados), GG-097. Siguiente: negocios duplicados «uno de más» (reconocer por código/tenant/licencia + registro de creaciones en el diagnóstico).
## ANTERIOR (4/12 10:35 Madrid): GG-097 reparado en la rama (solo prueba). GG-068 DIFERIDO: topar listas puede perder datos, propuesta de solo medir y avisar a la espera del dueño. Siguiente: A6 resto, T-016.
## ANTERIOR (4/12 09:10 Madrid): GG-035 PUBLICADO (sello 09:06). GG-097 sigue abierto (prueba dependiente de la hora). Siguiente: GG-068, A6 resto, T-016.
## ANTERIOR (4/12 01:00 Madrid): GG-035 reparado en la rama, NO publicado (b11 bloqueado por GG-097, prueba dependiente de la hora). Reintentar publicar de día con publicar-b11.sh.
## ANTERIOR (3/12 23:10 Madrid): publicado sello 23:09: GG-082 (business a tres bandas al arrancar) y GG-003 (selector sin hueco fantasma). Siguiente: GG-035, GG-068, A6 resto, T-016.
## ANTERIOR (3/12 22:10 Madrid): publicado hasta el sello 22:08: PIN propio del empleado, ventas una a una como único modo, oyentes sin duplicar (GG-063), reenganche de solicitudes (GG-064), candado del cierre (GG-059), lectura local fallida (GG-055), historiales fusionados (GG-053). Siguiente: GG-082 (DB.business al arrancar a tres bandas), GG-035 (cuenta dividida), GG-068 (medir listas), A6 resto (GG-074, GG-050 con la tanda de reglas), T-016; GG-036 sigue DIFERIDO; C2 solo con autorización.

## Anterior (3/12 20:20 Madrid): publicado hasta el sello 20:10 (tarjeta Pedidos, GG-094). En la rama, pendiente de publicar: PIN propio del empleado (GG-095) y ventas una a una como único modo (GG-096). GG-036 DIFERIDO (ver su evidencia). Siguiente: tanda de sincronización abierta (GG-055, 059, 063, 064, 053, 082) y A6 resto; luego C2 con autorización. TRAMPA: el entorno se reinicia cada hora en el minuto :33 y mata procesos largos: lanzar batería+emulador justo DESPUÉS del :35.

## Anterior (3/12 17:45 Madrid): publicado el sello 17:43 (GG-032, 090-093, C1 cifrado aparte). Cola siguiente, ya decidida con el dueño: 1) tarjeta Pedidos (CP por filas, códigos promocionales por filas, nuevo orden), 2) PIN: personal con permiso confirma con su PROPIO PIN y se MANTIENE el PIN de negocio (DT-014 anulada), 3) ventas una a una como único modo (DT-015), 4) GG-036 (conservar el ticket y cobrar lo añadido aparte). TRAMPA NUEVA: los procesos largos mueren cuando el entorno se reinicia (cada hora, con el aviso horario): lanzar batería+emulador justo tras el reinicio y vigilarlos en el mismo turno.

## Estado anterior (3/12 11:40 Madrid)
- **En producción (sello 03/12 11:39):** A1-A5 completas, A6 parcial (GG-027 push apagado, GG-087 CSP), GG-021 (APPCC 12 meses), GG-024 (fecha de cierre de mes), GG-031/034/037/038 (precio, vales, comisión, señal), C1 en la app (`ggReclamarPropiedad`, sin efecto hasta que haya reglas nuevas).
- **Sin publicar a propósito:** reglas de Firebase B1/B2 y las candidatas de C1 (`test/emulador/reglas-candidatas-capacidad.mjs`, probadas con `run-capacidad-dueno.sh`, 14 casos). Las pega el dueño.
- **Documentos con contenido real:** F06–F09, F11, F12, F16, F17 (informe NO emitido), F18 y diseño de reglas/identidad. Pendiente de rellenar: ninguno vacío; `AUDITORIA_GENERAL.md` e `INVENTARIO_FUNCIONAL.md` se revisarán al cerrar.
- **Decisiones del dueño (DT-006…DT-010):** identidad opción (c), APPCC a 12 meses, cierre de mes con fecha, push y CSP a criterio del ingeniero, repositorio público.
- **Fallos conocidos de la batería:** fiscal-motor, panel-v2, campana, contraste 360 (GG-040/041). Emulador: `plan360-sync` (previo) y `espejo-sesion.mjs` inestable (GG-088, falla también sobre el código de `main` anterior).

## COLA (en este orden; cada punto cierra con prueba, batería, emulador, registro en el panel)
1. **C1, resto:** decidir con el dueño separar `info` (lo sensible solo propietario, lo operativo abierto); generar el texto final de reglas B1/B2/C1 con instrucciones paso a paso para pegarlas; que la app escriba `movedFrom` en `changeOwnerAccessPin` (B1, una semana antes de pegar la regla).
2. **Dinero abierto:** GG-033 (anular línea pagada online), GG-035 (cuenta dividida), GG-036 (VeriFactu al rehacer venta online), GG-032 (QR antiguo `?mesa=`: decisión de producto, rompe QR ya impresos).
3. **Sincronización abierta:** GG-055, GG-059, GG-063, GG-064, GG-053, GG-082; C2 (GG-083) solo con autorización.
4. **A6 resto:** GG-074 (39 funciones sin usar; el modo ocupado/pausa de canal se confirma en F10), GG-068 (medir antes de recortar), GG-050 (regla de `saturationEvents`, va en B2), T-016.
5. **GG-088:** estabilizar `test/emulador/espejo-sesion.mjs`.
6. **Diagnóstico sin dueño:** F10/F18/F08 real exigen al dueño o a terceros.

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
