# Infraestructura y despliegues (F07)

Estado: **AUDITADO desde el repositorio (solo lectura)** · 3/12/2026. Lo que exige entrar en Cloudflare, DNS, Hetzner o GitHub Settings queda marcado como «pendiente del dueño»: no se ha tocado ni inspeccionado nada fuera del repositorio.

## Qué hay y de dónde sale (verificado)
| Pieza | Dónde vive | Cómo se publica |
|---|---|---|
| App de gestión | `app.gastrogoan.com` · Cloudflare Pages · `deploy/app/public` | merge a `main` → Pages. `sw.js` y `version.json` (29 bytes) en el mismo sitio |
| Web de reservas | `reservas.gastrogoan.com` · **servidor propio Hetzner (Caddy)**, respaldo Pages · `deploy/reservas/public` | el servidor se baja `main` cada 5 min (`gg-actualizar.sh`); no hay SSH |
| Panel de admin | `admin.gastrogoan.com` · Pages · `deploy/admin/public` | `deploy/actualizar.sh` copia `generador-licencias.html` como `app.html` |
| Web comercial | `deploy/web/public` | Pages |
| Pagos | Worker de Cloudflare `gastro` · `worker/pagos-worker.js` | **se pega a mano** en Cloudflare; el fichero del repositorio no cambia nada hasta entonces |
| Pedidos externos | `worker/pedidos-externos-worker.js` | NO desplegado (solo hará falta para delivery) |
| Copia de la plataforma | GitHub Actions · `copia-plataforma.yml` (02:17 UTC) | automática, cifrada |
| Vigilancia | `vigilancia.yml` (diaria) y `vigilante-reservas.yml` (cada 5 min) | GitHub Actions |
| Pruebas | `pruebas.yml` en cada push y PR | GitHub Actions |

## Cabeceras (comprobadas con un navegador real, test/csp.mjs)
Las cuatro copias de la política de contenido (3 `_headers` + Caddyfile) son coherentes; `test/csp.mjs` obliga a que Caddy y `_headers` de reservas sean idénticos y regenera `cloud-init.yaml`. HSTS 1 año, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` en app y panel (reservas se puede incrustar a propósito). `script-src` lleva `'unsafe-inline'` por diseño (el JS va dentro del HTML): la CSP corta lo externo, no el XSS inline (por eso el XSS se corrigió en el código: GG-062).
- **3/12 (GG-087):** `script-src` y `frame-src` admiten `*.firebaseio.com` y `*.firebasedatabase.app` para el respaldo «long-polling» del SDK. Con `'unsafe-inline'` ya presente no abre nada nuevo a un XSS. Comprobado con el service worker activo y la cabecera real en 2.ª y 3.ª carga (`test/dos-cargas.mjs`).
- ⚠️ **El servidor de Hetzner sigue con la CSP anterior** hasta que se recree con el nuevo `cloud-init.yaml` (no hay SSH). Efecto: solo falta el respaldo long-polling en reservas; nada se rompe. Pendiente del dueño, cuando convenga.

## Riesgos de infraestructura abiertos
- **GG-047 (P1) puntos únicos de fallo:** una cuenta de Cloudflare, una de GitHub, un proyecto Firebase de plataforma y UN servidor de reservas. Mitigación existente: vigilante cada 5 min y copia nocturna. Pendiente: segundo servidor en otro proveedor, 2FA en las cuentas (no verificable desde el repositorio).
- **Worker de pagos pegado a mano:** nada garantiza que lo desplegado coincida con `worker/pagos-worker.js`. Pendiente: comprobar con el dueño (F08).
- **Repositorio público (decisión del dueño, 3/12: se mantiene):** contiene `generador-licencias.html`. Sin credenciales de administrador no emite licencias, pero se publica el modelo. Regla: nunca subir `ingenieria/` ni pruebas de ataque a `main`.
- **Límites declarados:** no se ha visto la configuración real de Cloudflare (reglas de caché, WAF, DNSSEC, 2FA), ni los secretos del Worker, ni la consola de Hetzner/Firebase. Eso exige acceso del dueño (T-011).
