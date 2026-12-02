# Arquitectura técnica real de GastroGoan

Estado: **EN VALIDACIÓN** · fase F02 · 2/12/2026

Reconstruida leyendo el código y los ficheros del repositorio (dos lectores independientes y comprobación puntual de Claude). Lo marcado HIPÓTESIS no se ha ejecutado ni demostrado; se demuestra en F04-F05. Las referencias son fichero:línea.

## 1. Piezas

| Pieza | Qué es | Dónde vive |
|---|---|---|
| App de gestión | UN solo `<script>` (27 ficheros `js/` concatenados por `build.sh`) dentro de `dist/index.html` (~8 MB) | `app.gastrogoan.com` (Cloudflare Pages, carpeta `deploy/app/public`) |
| Web pública | `reservagastrogoan.html` (reservas, pedidos, pago, seguimiento) | `reservas.gastrogoan.com`: servidor Hetzner (producción) + Cloudflare Pages (respaldo) |
| Panel de admin | `generador-licencias.html` publicado como `app.html`; panel del coach `admin-panel/` | `admin.gastrogoan.com` (Pages) |
| Web comercial | `deploy/web/public` | `gastrogoan.com` (hosting no documentado en el repositorio) |
| Datos del aparato | objeto global `DB` ⇄ IndexedDB `gastrogoan_db[_slot]`; sesión, login, slots y licencia en localStorage | navegador |
| Nube del negocio | Firebase Realtime Database PROPIO de cada hostelero | `tenants/{id}/db/<bloque>`, `ventas/`, `aparatos/`, `public/{publicId}/…` |
| Plataforma | Firebase `plataforma-gastrogoan` compartido | licencias, cuentas, reclamaciones, guías, coach, pagos |
| Workers | `pagos-worker.js` (Stripe, desplegado) y `pedidos-externos-worker.js` (no desplegado) | Cloudflare Workers, pegados a mano |
| Service workers | `sw.js` (app) y `sw-reservas.js` (web pública) | navegador |

## 2. Arranque (orden real)

1. Guion temprano: pregunta por `version.json` (29 bytes) antes de cargar el JS; si hay versión nueva y nadie ha tocado nada, recarga sola (`build.sh:62-78`).
2. SDK de Firebase desde gstatic (script síncrono) y el script único de la app.
3. Service worker en `window.load` (`core.js:14441`); ignora todo lo que no sea de su origen (`sw.js:35`) y sirve el documento desde caché (`sw.js:63`).
4. `core.js`: `ACTIVE_SLOT` → `IDB_NAME` → `DB = defaultData()` y `loadDB()` (lectura de IndexedDB).
5. `DOMContentLoaded` (`app.js:10574`): espera `dbReadyPromise`, caduca sesiones (8 h propietario, 12 h empleado), arranca `initCloud()`, `syncPublicMirror()`, `initPublicRequestsListener()` **antes** de mirar quién es el usuario.
6. Splash de 1,8 s; después empleado (`resumeEmployeeSession`), propietario (`continuePendingOwnerSetup`, con `negocioNecesitaHidratar` en aparatos nuevos) o pantalla de entrada.
7. Nube: `initCloud` resuelve la configuración del negocio (propia o `tenantLookup`), inicia sesión anónima, `once('value')` de `tenants/{id}/db`; si está vacía reclama `initClaim` y sube todo; si no, `mergeRemoteIntoLocal` y listeners.

| Si falla… | Comportamiento |
|---|---|
| Sin red | El service worker sirve la copia; la app funciona con IndexedDB |
| Sin SDK de Firebase | `initCloud` marca error y **no reintenta** hasta recargar (GG-051) |
| IndexedDB ilegible | `loadDB` devuelve datos por defecto y avisa; HIPÓTESIS: un guardado posterior los sobrescribe (GG-055) |
| Sesión caducada | Se limpia y sale la entrada; sin red no se echa a nadie |
| Plataforma caída | Un aparato ya configurado abre siempre; uno nuevo no encuentra su nube |

## 3. Modelo de datos

- **Todas** las claves de `DB` viajan a la nube (`flushCloudSync` recorre `Object.keys(DB)`); no existe una clave «solo local». Solo es local lo que está en localStorage, la foto `lastSyncedSnapshot` (memoria) e IndexedDB.
- Estrategias de fusión: por id (gana la nube entera si el id coincide), por delta (stock de cartas, menús, elaboraciones, promos, clientes), mapas planos (`mergeStockField`), tres bandas (`business`), lista de nombres (categorías), lápidas (`ARRAYS_CON_LAPIDA`, caducan a 60 días), ventas (`mergeVentas` o una a una).
- **Sustitución entera por la nube** (sin rama de fusión): `activeCartaIds`, `activeMenuIds`, `loyaltyRewards`, `giftVouchers`, `stockLog`, `personalLog`, `facturasSueltas`, `unmatchedOnlinePayments`, `paymentAmountMismatches`, `nextId`, `license` (GG-053).
- Nube del negocio: solo hay reglas para `tenants/$tenantId` (**lectura y escritura a cualquier sesión con `auth != null`**) y `public/…`.
- Plataforma: `tenants`, `publicLookup`, `public`, `publicSlugs`, `tenantLookup`, `coaching360`, `issuedCodes`, `revokedCodes`, `ownerNames`, `ownerAuth`, `ownerByUid`, `ownerLinked`, `codeClaims`, `adminSalesLog`, `coachConfig`, `pagos`, y `private/{publicId}/stripe` (solo el Worker).

## 4. Escritura y lectura entre aparatos

**Escritura:** `saveDB()` → IndexedDB (primer guardado al siguiente fotograma; ráfagas cada 250 ms; se vuelca al ocultar la pestaña) y `scheduleCloudSync` (800 ms) → `flushCloudSync`: lápidas, diferencia contra `lastSyncedSnapshot`, `update()` por bloque; fallo → reintento de 15 s a 5 min. La cola de pendientes **es esa diferencia y vive solo en memoria**. Candados: `initClaim`, `cashClosureLock` (20 s, fail-open sin red), `_claimedAt` para solicitudes públicas.

**Lectura:** listeners `child_*` → `applyRemoteBlock` (descarta el eco propio, fusiona, `preferLocalWhenRemoteStale`, `quitarResucitados`, re-sube si hay diferencias). Los conflictos se resuelven «gana la nube» y solo dejan un rastro crítico en `auditLog`; no hay aviso en pantalla.

**Riesgos de pérdida identificados:** GG-049 (comprobado), GG-052, GG-053, GG-030 y los de GG-036. Todos se demuestran o descartan en F05.

## 5. Identidad y autorización

| Capa | Quién es | Dónde se hace cumplir |
|---|---|---|
| Sesión local | `{type, employeeId, area, slotId}` | Solo cliente (falsificable; asumido) |
| Propietario | `authKey` derivado de usuario+PIN (ruta de la cuenta) | Reglas: leer `ownerAuth/{authKey}`; **GG-015: cualquiera puede crear una ruta con un usuario existente** |
| PIN de empleado y del negocio | Hashes dentro de `DB` | Solo cliente |
| Firebase anónimo | Una cuenta por navegador y proyecto | Reglas: casi todo `auth != null` |
| Admin | Correo del propietario de GastroGoan | Reglas |
| Workers | Cuenta de servicio / `ownerAuthKey` / `PUENTE_CLAVE` | Servidor |

Consecuencia: **el `tenantId` (derivado del código de licencia) es una contraseña permanente de los datos de un negocio** (GG-004). El propio empleado descarga el negocio entero al acceder (GG-054).

## 6. Despliegue y servicios externos

- `build.sh` → `dist/`; `deploy/actualizar.sh` copia a `deploy/*/public`; Cloudflare Pages publica desde `main` sin build; el servidor de Hetzner baja `deploy/reservas/public` de `main` cada 5 min. Workers y reglas de Firebase se pegan a mano (GG-044).
- CSP: idéntica en app, admin y reservas en lo esencial; `servidor/fase1/Caddyfile` coincide con la de reservas (`test/csp.mjs`). La web comercial no tiene cabeceras en el repositorio (GG-043).
- Dependencias en tiempo de ejecución: Firebase (plataforma y cada negocio), gstatic (SDK), Worker de pagos/Stripe, GitHub raw (revocadas, fail-open), Google (traducción, no oficial), Nominatim/Zippopotam (con respaldo), proveedores de IA con clave del cliente, QR local, fuentes locales.
- CI: `pruebas.yml` (batería en cada push, sin emulador de Firebase), `vigilancia.yml` (diaria), `vigilante-reservas.yml` (cada 5 min, conmuta DNS), `copia-plataforma.yml` (diaria, cifrada).

## 7. Diagrama

```
 Aparato (navegador): JS único ── SW (caché, ignora lo ajeno)
   DB (memoria) ⇄ IndexedDB (250 ms)     localStorage: sesión, login, slots, licencia
        │ flushCloudSync (800 ms) / listeners child_*
        ▼
 Nube del negocio (Firebase PROPIO): tenants/{id}/db/<bloque>, ventas/, aparatos/, initClaim, cashClosureLock
                                     public/{publicId}/info | requests | aforoHold | orderStatus | mesaQr …
        ▲ solicitudes anónimas (cifradas)             ▲ REST sin socket
 Web pública (reservagastrogoan.html) ───────────── Plataforma (plataforma-gastrogoan)
        │ POST pagos                                  tenantLookup, publicLookup, ownerAuth, codeClaims…
        ▼                                                      ▲
 Worker de pagos (Stripe) ── cuenta de servicio ──────────────┘
```

## 8. Puntos únicos de fallo

Cuenta de Cloudflare (DNS, registrador, Pages, Workers, secretos), un solo servidor de reservas sin SSH, un repositorio público controlado por una cuenta, un solo proyecto de plataforma (cae todo a la vez; ya pesa 75 MB, GG-042), Workers y reglas sin versionado (GG-044), y un script único donde un error de sintaxis mata la app (el diagnóstico lo vigila).

## 9. Discrepancias CLAUDE.md ↔ código

Listadas en `INVENTARIO_FUNCIONAL.md` (19) y en la incidencia GG-048. Las más importantes: el orden del build (27 ficheros, no 12), la plataforma guarda mucho más que «licencias y espejo», `sales`/`tpvOrders`/`cashClosures` SÍ tienen lápida, las reglas propuestas `database.rules.propuesta.json` ya no son copia de las reales, y el peso real de la app es ~8 MB.
