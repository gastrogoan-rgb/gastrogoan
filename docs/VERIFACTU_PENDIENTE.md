# VeriFactu — estado y pendientes

Última actualización: **16/09/2026**.

> 25/12/2026: el RDL 43/2026 (BOE-A-2026-24701) aplaza la obligación de VERI*FACTU al **6/10/2028** (leído a través del buscador; confirmarlo en el BOE).

## ⚠️ 16/09/2026 — Estado actual, en una tabla

**El código está terminado.** Lo que falta son seis cosas y cuatro son del
dueño. El orden importa: el punto 1 bloquea todos los demás.

| # | Qué falta | Quién | Bloquea |
|---|---|---|---|
| 1 | **Contratar la cuenta de pago de Invocash** | Dueño | ⛔ todo |
| 2 | Probar una venta real y ver el PDF con sello y QR (hoy sale "FACTURA NO VÁLIDA") | Dueño | firmar |
| 3 | Esquema de versión del módulo fiscal (ver abajo) | Código | firmar |
| 4 | Revisión del gestor + decidir autónomo o sociedad | Dueño + gestor | activar |
| 5 | Dejar el PDF firmado en `legal/declaracion-responsable.pdf` | Dueño → publicar | activar |
| 6 | Quitar el badge de "vista previa" | Código | — |

### Hecho el 16/09

- **El enlace a la Declaración Responsable ya no es un campo por negocio.**
  Estaba en `DB.business.verifactu.ownDeclarationUrl`, editable por cada
  hostelero. No tenía sentido —es el mismo documento para los 5.000, y el
  hostelero no tiene ese PDF ni sabe qué es— y al quedarse en blanco, que
  habría pasado siempre, la app incumplía uno de los seis puntos del
  CheckPoint: poder llegar al documento desde el propio programa. Ahora es
  `DECLARACION_RESPONSABLE_URL` en `js/core.js`.
- **Carpeta `legal/`** en la raíz: lo que se deje ahí lo publica
  `deploy/actualizar.sh` en `app.gastrogoan.com/legal/`. Ver `legal/README.md`.
- **Borrador de la Declaración Responsable escrito** (Drive: "Declaración
  Responsable VeriFactu — BORRADOR"). Con los datos del productor, los ocho
  puntos a declarar y el apartado del proveedor pendiente de rellenar.
- **Condiciones de Licencia v1.1** (Drive), con la cláusula 9 partida en dos:
  9.1 protege hoy (módulo en vista previa, no activo) y 9.2 describe cómo
  funcionará al activarse —cuenta propia con el proveedor, envío que no se
  puede desactivar, incidencias a cargo del cliente—, aceptado desde ya.

### ⚠️ Problema sin resolver: la versión declarada

La Declaración Responsable se hace sobre **una versión concreta**. Y aquí se
publica varias veces por semana: cada `deploy/actualizar.sh` genera un
`GG_BUILD` nuevo. Declarar "versión 1.0" no se sostiene.

Propuesta pendiente de implementar:
- Una **versión propia del módulo fiscal** (`Módulo de Facturación v1.0`) que
  solo cambie cuando se toque el módulo, no en cada despliegue.
- Que **se vea en la app**, junto al enlace a la declaración.
- Y dejar escrito **qué cambio obliga a re-declarar**: el registro de
  facturación, el encadenamiento, el QR o el envío.

### ⚠️ Decisión legal pendiente, antes de firmar

Firmar la Declaración Responsable como **autónomo** significa responder con
el patrimonio personal ante Hacienda, y esa responsabilidad **se multiplica
por cada cliente que use el sistema**. Preguntar al gestor si conviene
constituir una sociedad ANTES de firmar. Es una decisión que se toma antes,
no después.

---

## ⚠️ 10/08/2026 — Invocash cambió de API, ya corregido

La integración que estaba "confirmada" el 31/07/2026 apuntaba a un esquema
de Invocash que **ya no es el vigente** (endpoint fijo `app.verifactuapi.es`,
cabecera `Authorization: Bearer`, campos AEAT en crudo tipo `IDEmisorFactura`).
Se probó en vivo esa noche con una cuenta real de Invocash y daba siempre
`401 Token inválido` — no era la cuenta ni la clave, era que su API había
cambiado de sitio y de forma.

**Confirmado en vivo (HTTP 200, factura creada de verdad) el 10/08/2026:**
- La URL **no es fija**: cada negocio tiene su propio dominio de Invocash
  (el mismo del panel, ej. `tunegocio.invo.cash`). Base real:
  `https://{dominio}/api`. Por eso ahora `DB.business.verifactu.domain` es un
  campo nuevo en Mi Negocio → VeriFactu, solo para el proveedor `verifactuapi`.
- Cabecera de autenticación: **`X-API-Key: <clave>`**, no `Authorization: Bearer`
  (ese formato es para el login de usuario del panel web, no para
  integraciones de terceros — su documentación lo distingue como dos
  esquemas de auth distintos: `bearerAuth` vs `apiKey`).
- Endpoint de creación: `POST /invoices` (no `/api/alta-registro-facturacion`).
- Esquema del payload: propio de Invocash, no los nombres de campo oficiales
  de la AEAT (`due`, `comments`, `verifactu_issuer_territory`, `simplified`,
  `lines[]` con `tax_base`/`tax_pctge`/`tax_amount` ya calculados por
  nosotros — la API no los calcula).

**Segundo paso ya confirmado también (mismo día, un rato después)**:
`POST /invoice/{id}/validate` (sin body) — valida la factura y le asigna
número definitivo. Probado en vivo: HTTP 200, `"validated":true`,
`"invoicenumber":"TICKET-2026-000002"`, estado pasa a `ISSUED`. ⚠️ Su propia
documentación avisa de que este endpoint **solo se puede llamar una vez por
factura** — no reintentar automáticamente si falla, se quedaría la factura
en un estado raro. Ya implementado en `submitSaleToVerifactuApi()`.

**PDF con QR: confirmado el endpoint, pero solo funciona de verdad con
cuenta de pago.** `GET /invoice/{id}` (singular) funciona; `GET
/invoices/{id}` (plural) da error 500 — no usar el plural para consultar
por id. Para el PDF: `POST /invoice/{id}/generatePdf` es solo para
borradores sin validar (según su documentación, si se llama sobre una
factura ya validada **borra el QR y la integridad del documento** — no
usar nunca sobre una factura validada). El correcto para facturas ya
validadas es `GET /invoice/{id}/downloadPdf`, confirmado en vivo el
10/08/2026: HTTP 200, pero el PDF no viene como binario directo, viene
dentro de un JSON (`{"success":true,"data":"<base64 del PDF>"}`). Ya
implementado en `submitSaleToVerifactuApi()`: se descarga y se guarda en
`sale.verifactu.pdfBase64`.

**El PDF real descargado (factura #3, cuenta trial) no lleva QR.** Trae
bien grande el aviso **"FACTURA NO VÁLIDA, VERSIÓN DE PRUEBA"** en vez del
sello de VeriFactu. No es un fallo de código: encaja con lo que avisaba el
email de bienvenida de Invocash — con cuenta de prueba se puede probar todo
el flujo de la API (crear, validar, descargar PDF) pero no se genera el
sello/QR real ante la AEAT. Para eso hace falta contratar la cuenta de pago
real de Invocash (ver punto 2 de "Pendiente antes de activar en
producción" más abajo). `verifactu_status`/`verifactu_log` también
seguían vacíos tras validar en esta cuenta trial — puede que solo se
rellenen con cuenta de pago, sin confirmar todavía porque no se pudo
probar con una.

**Resumen de lo que YA funciona de verdad contra su API real** (probado en
vivo, no solo contra la documentación): crear factura, validarla, y
descargar su PDF. Solo falta la cuenta de pago para obtener el sello/QR
real — el resto del flujo de código está terminado.

## Estado actual (resto, sin cambios desde el 31/07)

El código de integración con VeriFactu **ya está implementado**, pero
la app lo muestra como "Vista previa / borrador" (`mn.verifactu.draftBadge` en
`js/i18n.js`) porque VeriFactu todavía no es obligatorio. No hay que tocar la
lógica de envío cuando llegue el momento — solo activar y rellenar lo que
falta más abajo (y completar el paso de validación pendiente de arriba).

### Ya hecho (código)

- **Envío a la API**: `submitSaleToVerifactuApi()` en `js/tpv.js` — creación
  de factura confirmada en vivo el 10/08/2026 (ver aviso arriba). Falta el
  paso de validación/envío a la AEAT.
- **Cola de reintentos**: `processVerifactuQueue()` — si falla el envío
  (sin conexión, error del proveedor), la venta queda `pending` y se
  reintenta solo cada `VERIFACTU_RETRY_MS`, sin bloquear el cobro ni la
  impresión del ticket.
- **Configuración por negocio**: `renderVerifactuConfigCard()` /
  `saveVerifactuConfig()` en `js/app.js` (dentro de Mi Negocio) — cada
  negocio pega su propia clave de API de su propia cuenta con el proveedor.
- **Exclusivamente VERI*FACTU**: una vez un negocio activa el envío y lo
  guarda, `DB.business.verifactu.lockedOnce = true` y ya no se puede
  desactivar (ni desde la UI ni forzando la función).
- **Incidencias visibles**: modal `openVerifactuPendingModal()` que lista
  fecha, importe y motivo del fallo de cada venta pendiente de confirmar.
- **Enlaces a Declaraciones Responsables**: campos
  `DB.business.verifactu.ownDeclarationUrl` / `providerDeclarationUrl`,
  editables desde la misma tarjeta — hoy están vacíos ("en trámite").

## Pendiente antes de activar VeriFactu en producción

1. **Declaración Responsable propia (fabricante)** — legal, no de código.
   Hay que redactarla y que la firme el administrador de GastroGoan con
   ayuda de un gestor/abogado. Pendiente de decidir con ellos si el sistema
   se declara "exclusivamente VERI*FACTU" (ya implementado así en el código,
   ver arriba) o de otra forma.
2. **Contrato cerrado con el proveedor final** (Invocash / VeriFactuAPI u
   otro): que manden la propuesta económica, se firmen las condiciones
   particulares, y que cada uno de los negocios que usan GastroGoan se dé de
   alta con su propia cuenta/API key en la plataforma del proveedor.
3. **Rellenar los dos enlaces de Declaraciones Responsables** ya preparados
   en la tarjeta de configuración (`ownDeclarationUrl` /
   `providerDeclarationUrl`), en cuanto estén firmadas y accesibles.
4. **Prueba real en el entorno de test del proveedor** (marcado como
   "TEST/Prod" en su panel) con un negocio piloto antes de activarlo con
   clientes reales — para confirmar en vivo que el envío, el hash y el QR
   funcionan tal cual con datos reales, no solo contra la documentación.
5. **Decidir el modelo de precio**: si cada negocio paga directamente al
   proveedor (parece ser el planteamiento actual, confirmado con Claudia de
   Invocash) o si se incluye de algún modo en la cuota de GastroGoan.
6. **Quitar el badge de "Vista previa/borrador"** una vez todo lo anterior
   esté resuelto (`mn.verifactu.draftBadge` / `draftNotice` en
   `js/i18n.js`, usado en `renderVerifactuConfigCard()` en `js/app.js`).

## Documentación de referencia ya revisada

Todos estos documentos de Invocash (carpeta de Drive "Documentacion_tecnica")
ya fueron leídos y contrastados contra el código:

- Declaración Responsable de VerifactuAPI/Invocash (18/02/2025) — en regla.
- Acuerdo de Colaboración Social de Invocash con la AEAT — confirma que
  están habilitados para actuar en representación de terceros ante Hacienda.
- CheckPoint de cumplimiento VeriFactu (los 6 puntos que exigen: bloqueo de
  borrador, inmutabilidad tras validar, envío automático, gestión de
  errores/incidencia, QR obligatorio, acceso a declaraciones responsables) —
  los puntos de código que faltaban (incidencia visible, enlaces a
  declaraciones) ya están implementados; los que son puramente de proceso de
  negocio (declaración propia, contrato) siguen en la lista de arriba.
- Condiciones generales de contratación de Invocash.
- Documentación del Cliente .exe (VBA) — no aplica a GastroGoan, usamos su
  API REST directamente.

Ojo: el CheckPoint menciona una fecha límite "28 de julio de 2025" que ya
pasó cuando se revisó este documento — pendiente de confirmar con Invocash
si es una plantilla desactualizada o si aplica un plazo real distinto.
