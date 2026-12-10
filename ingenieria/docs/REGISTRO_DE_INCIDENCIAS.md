# Registro de incidencias (F13)

Estado: **VIVO — 118 incidencias (GG-001 a GG-118) a 10/12/2026**. Documento actualizado el 10/12/2026.

## Dónde vive y cómo se usa
- Única fuente: `ingenieria/datos/estado.json`, colección `incidencias`. No se mantiene ninguna lista paralela en Markdown (dos versiones acabarían contradiciéndose; de hecho ya hay una desactualizada, ver «Límites»).
- Se escribe SOLO con `node ingenieria/cc.mjs add|set incidencias …` (valida gravedad P0-P3 y estados; cada cambio queda en `ingenieria/datos/actividad.jsonl`).
- Se lee con `node ingenieria/cc.mjs estado` (resumen) y `node ingenieria/cc.mjs informe` (Markdown completo en `ingenieria/informes/estado-AAAA-MM-DD.md`). `cc.mjs snapshot` genera `ingenieria/app/datos.json`, lo que pinta el Control Center.
- Campos de cada incidencia: `titulo`, `descripcion`, `gravedad`, `modulo`, `archivos`, `evidencia`, `causa`, `riesgo`, `solucionPrevista`, `solucionAplicada`, `pruebas`, `estado`.

## Gravedades y estados
P0 crítico (pérdida de datos, acceso no autorizado, exposición grave, pagos, operaciones esenciales imposibles) · P1 alto · P2 medio · P3 bajo.
Estados válidos (`ESTADOS` en `ingenieria/lib.mjs`): EN ANÁLISIS · CON INCIDENCIAS · EN REPARACIÓN · REPARADO · EN VALIDACIÓN · VALIDADO (más NO INICIADO, AUDITADO y BLOQUEADO).
⚠️ **REPARADO no es VALIDADO.** REPARADO = arreglo publicado o en rama con su prueba; VALIDADO = además comprobado por el dueño o en uso real. A 10/12 solo **1 de 118** (GG-014, el propio panel) está VALIDADO.

## Recuento a 10/12/2026 (calculado sobre `estado.json`)
| Gravedad | Abiertas (todo menos REPARADO/VALIDADO) | REPARADO |
|---|---|---|
| P0 | 6: GG-001, 002, 098, 099 (EN VALIDACIÓN); GG-015, 076 (CON INCIDENCIAS) | 3 (GG-049, 062, 075) |
| P1 | 19 | 31 |
| P2 | 30 | 15 |
| P3 | 10 | 3 |
Ojo con GG-075: figura REPARADO pero la auditoría del 9/12 demostró un residuo (ids de carta sin escapar) que se registró como GG-099 (P0, EN VALIDACIÓN).

## Regla de cierre
`cc.mjs` **rechaza `VALIDADO` si el campo `evidencia` está vacío** (función `validar` de `cc.mjs`); NO comprueba que la evidencia sea cierta ni que la prueba citada pase. Por eso la regla real es: la evidencia nombra una prueba (`test/...`) que **falla sin el arreglo** y se ha ejecutado. Eso lo garantiza la disciplina de la tanda, no la herramienta.

## Qué NO está verificado / límites
- El texto `meta.veredicto` de `estado.json` (y la cabecera del informe generado) está **desactualizado**: sigue diciendo que GG-049 es P0 abierto, cuando su incidencia figura REPARADO desde el 3/12. Hay que reescribirlo con `cc.mjs`.
- El informe `informe` muestra las fases F07-F12 y F16-F19 como «NO INICIADO» aunque existen documentos con contenido (este mismo conjunto de docs). Las fases no se han actualizado con `cc.mjs`.
- Muchas incidencias de infraestructura (GG-044/045/046/047) son HIPÓTESIS sobre consolas externas (Cloudflare, GitHub, Hetzner) que no se han podido inspeccionar.
- GG-002 (datos de un cliente real sin recuperar) está APARCADO por decisión del dueño (2/12); sigue contando como P0.
