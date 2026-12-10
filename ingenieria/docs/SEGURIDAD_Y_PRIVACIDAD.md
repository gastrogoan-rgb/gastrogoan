# Seguridad y privacidad (F06)

Estado a 10/12/2026: **críticos de identidad DEMOSTRADOS y SIN cerrar (dependen de reglas que pega el dueño); XSS de la auditoría del 9/12 corregidos y publicados, pendientes de cierre; sin revisión externa**. Modelo de amenaza real: la app es 100 % cliente, todo usuario es una sesión anónima de Firebase y las reglas son la única barrera.

## 1. Abiertos y demostrados (con emulador y reglas reales del repositorio)
| Id | Qué | Estado | Por qué sigue abierto |
|---|---|---|---|
| GG-004 (P1) | Con solo el `tenantId` (derivado del código de licencia) cualquier sesión anónima lee y escribe `tenants/{id}`; no hay aislamiento entre negocios del mismo proyecto. `test/emulador/aislamiento-reglas.mjs` | CON INCIDENCIAS | Es la limitación asumida («no hacerlo por ahora», exigiría Cloud Function y plan Blaze). La vía sin coste es C1 (identidad por negocio) |
| GG-015 (P0) | Crear un nodo `ownerAuth` con el usuario de otro dueño y pasar la «prueba de dueño» del Worker de pagos. `suplantacion-reglas.mjs` | CON INCIDENCIAS | La regla B1 (`movedFrom`) está solo en `DISENO_REGLAS_Y_IDENTIDAD.md`: `grep movedFrom` en `js/core.js` y en `reglas/*.json` no encuentra nada. Hay que publicar primero la app, esperar y luego pegar la regla (`reglas-de-la-plataforma.json:182` conserva la regla vieja) |
| GG-029 / GG-076 (P1/P0) | Cualquier visitante reescribe la ficha pública `public/{id}/info` y la clave de cifrado de solicitudes (`reqPub`): anula el cifrado de datos de clientes | CON INCIDENCIAS | Las reglas con `owners`/`ownerKeys`/`cifrado` están en `reglas/*.json` desde el 3/12 y la app reclama la propiedad (`ggReclamarPropiedad`), pero valen solo en los proyectos donde el dueño las pegó. No verificable desde aquí |
| GG-054 (P1) | Todas las claves de `DB` viajan a la nube (`flushCloudSync`); un empleado descarga el negocio entero, con hashes de PIN, antes de validar | CON INCIDENCIAS | Solo se cierra con identidad (C1) |
| GG-069/070/071/072/073 | Nodos de «primer escritor gana» (`publicLookup`, `publicSlugs`, `tenantLookup`, `ownerLinked`) y `coaching360` escribible por cualquiera; `orderStatus` listable | CON INCIDENCIAS / EN ANÁLISIS | Requieren la tanda de reglas B |
| GG-117 (P2) | La entrada de emergencia de 24 h (`ownerEmergenciaActivar`, `js/core.js:235`) se renueva sin tope; el código maestro GGGG toma la cuenta sin PIN en un aparato donde el dueño ya entró | CON INCIDENCIAS | Decisión del dueño (DT-016/018): se mantiene el diseño |
| GG-116 (P2) | CSP con `'unsafe-inline'` (las tres `_headers` lo llevan) y `img-src https:`/`connect-src` a cualquier Firebase: un XSS puede exfiltrar | CON INCIDENCIAS | Exigiría partir el HTML o reglas nuevas |
| GG-078 (P2) | Worker de pagos: `/stripe/pagar` sin límite; webhook sin reembolsos ni disputas | CON INCIDENCIAS | Ver STRIPE_Y_PAGOS.md |
| GG-019 (P1) | Clave única del puente de pedidos externos | EN ANÁLISIS | El Worker no está desplegado. Desde el 25/11 el código exige `PUENTE_CLAVE` de ≥ 16 caracteres (`pedidos-externos-worker.js:144-146`), así que ya no acepta pedidos sin clave; sigue siendo UNA clave compartida por todos los negocios, que es lo que describe la incidencia |

## 2. Reparado
- **XSS app y web pública (GG-062)**, `sanearSolicitudPublica` (`js/core.js`), `test/solicitud-saneada.mjs`, `test/web-publica-saneada.mjs`.
- **9/12, publicados 22:59 (tanda 1), EN VALIDACIÓN:** GG-098 (panel del coach: `jsNum`, `PLAN360_IMG_DATA_RE` en `admin-panel/plan360.html`; `test/plan360-xss.mjs`), GG-099 (web de reservas: `idSeguro`, `reservagastrogoan.html:1221`; GG-075 no estaba cerrada) y GG-100 («Borrar» de Plataforma solo con negocio migrado de verdad; `test/plataforma-admin.mjs`).
- Acceso del propietario (5/12): «Cambiar contraseña» pide el PIN actual (GG-016); PIN ≥ 6 obligatorio al volver a entrar (`ownerExigirPinLargo`, GG-079); conexión obligatoria a los 7 días con aviso desde el día 5 (`OWNER_CONEXION_DIAS`, `js/core.js:222`; `test/acceso-fase1.mjs`).
- Otros: empleado sin acceso a la nube (GG-017), sucursal sin identidad pública del padre (GG-018), autor real de correcciones de jornada (GG-023), «Pregúntale a tus números» sin enviar la retribución del titular (GG-028), push muerto apagado (GG-027), CSP ampliada para el respaldo de Firebase (GG-087), cabeceras de la web comercial (GG-043), PIN propio del empleado para acciones delicadas (GG-095, `test/pin-empleado-confirma.mjs`).
- Hash de PIN H3 (PBKDF2-SHA256, 210.000 iteraciones, `PIN_H3_ITER`, `js/core.js:7841`) coexistiendo con H2 por compatibilidad; ver `CLAUDE.md`.

## 3. Residuos señalados por la auditoría (A3) sin incidencia propia o sin resolver
- PIN de propietario de 6 cifras solo numéricas sigue siendo adivinable por fuerza bruta en línea (10^6 lecturas REST de `ownerAuth/{authKey}`, legible por cualquier sesión). La regla de `ownerAuth` exige solo `$authKey.length >= 16`.
- Un empleado que entra con su PIN en un aparato con otro dueño guardado puede hacer que ese dueño herede el negocio (`registerRemoteBusinessLocally`, `js/core.js`): plausible por lectura, no reproducido.
- GG-062 residual: nombre de línea, extras y notas de pedidos web fuera de carta no pasan por el saneado, aunque los sitios revisados del TPV escapan. `plan360.html:6964` interpola `${day}` sin `jsNum` en `renderOrdenDiaPage`; no se ha comprobado si es alcanzable con un valor hostil.

## 4. Escaneos y privacidad
- Secretos en ficheros e historial git (T-010, VALIDADO): 0. Las claves públicas de Firebase del navegador no son secretos. Dependencias: 5 avisos altos en herramientas de prueba (puppeteer, ws, zod), no en lo entregado (dato del 3/12, no repetido).
- Cabeceras: `deploy/{app,admin,reservas}/public/_headers` y `servidor/fase1/Caddyfile`; `test/csp.mjs` (navegador real) y `test/dos-cargas.mjs`; `test/sw-externo.mjs` vigila que el service worker no toque dominios externos (Norma nº 1).
- RGPD: borradores `docs/RGPD-REGISTRO-DE-ACTIVIDADES.md` y `docs/RGPD-CONTRATO-ENCARGADO.md`, pendientes de abogado. Las solicitudes públicas se cifran en la web (RSA-OAEP + AES-GCM, `cifrarSolicitud`; `test/solicitudes-cifradas.mjs`): protección real solo mientras GG-076 siga sin cerrarse en las reglas. Registro de jornada: no se borra al eliminar un empleado (4 años). Datos personales nunca a servicios externos.
- El generador de licencias está en un repositorio público (GG-006, decisión del dueño 3/12: se mantiene). No emite sin credenciales de administrador; se publica el modelo.

## Qué NO se ha verificado
Qué reglas hay publicadas en cada proyecto Firebase real; que los dos Workers desplegados coincidan con el repositorio; 2FA y ajustes de Cloudflare/GitHub; que las pruebas citadas pasen hoy (no se han ejecutado en esta revisión). Ningún pentest humano.
