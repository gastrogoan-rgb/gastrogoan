# Plan de reparación

Estado: **EN VALIDACIÓN** · fase F14 · actualizado 2/12/2026

Plan único de las reparaciones (fase 15), ordenado por dependencias y gravedad. Sale de 83 incidencias (80 abiertas: 5 P0, 40 P1, 29 P2, 6 P3) agrupadas por causa común, no una a una.

## Reglas de ejecución (no se negocian)
1. **Ciclo de cada arreglo:** prueba que reproduce el fallo (en rojo) → arreglo → prueba en verde → batería completa sin regresiones → publicación → sello de versión → panel. Sin prueba no hay «reparado».
2. **Lo que toca el núcleo de la sincronización o del dinero** pasa además por las pruebas de emulador de dos aparatos.
3. **Las reglas de Firebase las pega el dueño**: se agrupan en tandas pequeñas, con el texto exacto y la prueba de emulador antes y después.
4. **Solo código y despliegue suben a `main`**; el panel de auditoría no (el repositorio es público).
5. Un arreglo nunca cambia la identidad visual ni el comportamiento que el negocio ya usa sin que esté dicho.

## Tanda A · Solo la app, sin tocar reglas (empieza ya)
Criterio de cierre de la tanda: batería completa sin fallos nuevos + escenarios de dos aparatos + sello publicado.

| Paso | Qué | Incidencias | Prueba que lo cierra |
|---|---|---|---|
| A1 | **Publicar la foto base persistente** (ya hecho en la rama, en validación) | GG-049, GG-052 | `sync-escenarios.mjs`: los casos RIESGO pasan a ❌ |
| A2 | **Fiabilidad de guardado y de entrada de datos:** saveDB propaga el fallo; el borrado de una solicitud espera un guardado que de verdad funcionó; una solicitud que falla libera su reclamo; el oyente de solicitudes se vuelve a enganchar; applyRemoteBlock y vnProcesar no se tragan errores | GG-057, GG-030, GG-064, GG-058, GG-061 | Pruebas nuevas que fuerzan el fallo de IndexedDB y de la fusión |
| A3 | **Norma nº 1 visible:** aviso ROJO en cabecera y campana cuando la nube no sincroniza; reintento sin SDK; botón «Diagnóstico» con la línea `[sdk · sw · red · v · err]` | GG-051, GG-056, T-009 | Prueba de las dos cargas con service worker y cabecera real (la que falta desde el 30/11) |
| A4 | **Dinero y fechas:** lectura de importes con punto de miles; cierre de caja por día comercial; cierre de mes que protege las ventas nuevas; cuenta por comensal y pago mixto al céntimo; fechas locales en conciliación, motor fiscal e I+D | GG-065, GG-022, GG-024, GG-025, GG-066, GG-067, GG-068, GG-026, GG-060 | `auditoria-contable.mjs` ampliada con cuentas hechas a mano |
| A5 | **Datos que no se pierden por diseño:** archivar solo ejercicios cerrados; APPCC no se borra sin exportar; empleado no puede cambiar la nube; sucursal no hereda la identidad pública; el registro de jornada anota quién | GG-020, GG-021, GG-017, GG-018, GG-023 | Pruebas por cada una (hoy ninguna cubre `addSucursal`, `saveEditedFichaje`) |
| A6 | **Higiene:** funciones sin usar, push de Netlify muerto, aviso de saturación | GG-074, GG-027, GG-050 | Análisis de código (`analisis-codigo.mjs`) sin candidatas |

## Tanda B · Reglas de Firebase (las pega el dueño)
Prerrequisito: A2. Se prueba ANTES y DESPUÉS con `aislamiento-reglas.mjs` y `suplantacion-reglas.mjs` (las pruebas de ataque pasan a ❌).

| Paso | Qué | Incidencias |
|---|---|---|
| B1 | `ownerAuth`: un nodo nuevo solo puede nacer «mudándose» desde el anterior del mismo usuario (o por el administrador) | GG-015, GG-016, GG-079 |
| B2 | `.validate` por campo en el buzón (tipos y longitudes), regla para `saturationEvents`, tope en `coaching360` | GG-062 (capa 3), GG-050, GG-072 |
| B3 | `publicLookup`, `publicSlugs`, `tenantLookup`, `ownerLinked`: que no los pueda fijar quien no sea el dueño | GG-069, GG-070, GG-071 |
| B4 | `orderStatus`/`reservationStatus` no listables | GG-073 |

## Tanda C · Estructural (se diseña y se pide autorización antes de empezar)
1. **Identidad por negocio** (el cambio grande). Hoy el código de licencia da acceso a todos los datos (GG-004) y la ficha pública y la clave de cifrado las puede reescribir cualquiera (GG-029, GG-076). Solución de fondo: que el dueño tenga una identidad real (correo) en la nube de SU negocio, que las reglas la exijan para escribir lo sensible y que la clave de cifrado de las solicitudes vaya firmada. Sin planes de pago ni servidor propio. Migración sin dejar fuera a ningún negocio existente. Resuelve GG-004, GG-015 (de fondo), GG-019, GG-076, GG-029.
2. **Sincronización por registro** en los bloques editables (ingredientes, carta, empleados…) en lugar de subir el bloque entero. Resuelve GG-083, GG-053, GG-082 y deja los conflictos avisados en vez de silenciosos (GG-080, GG-081).

## Tanda D · Operación y continuidad
Copia de los datos de cada negocio, pruebas de emulador en la integración continua, vigilancia de admin/pagos/servidor, segundo servidor de reservas, Worker de pagos (reembolsos, disputas, pagos repetidos, límite de peticiones), CSP sin `unsafe-inline`, documentación al día. Incidencias: GG-007, GG-042 a GG-048, GG-045, GG-078, GG-012.

## Decisiones ya tomadas por el dueño
- DT-003: exigir conexión si un aparato lleva más de 7 días sin comprobar la cuenta (GG-010) → va en la tanda A3/A5.
- DT-004: fases en orden estricto, con excepciones documentadas.
- Adelantos autorizados: XSS (GG-062 y su gemelo en la web pública).

## Qué NO se puede cerrar sin otra persona
Revisión técnica independiente (F18), asesoramiento legal y de protección de datos, y el barrido de pantallas con el dueño (F10).
