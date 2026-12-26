# Repuesto automático de la web de reservas

**Estado 26/12/2026 (13:00): INSTALADO por el dueño** (clave, ruta y Cron puestos; `repuesto-reservas.gastrogoan.workers.dev` contestó `ok:true`) y **probado de verdad**: con la nube naranja, la web servida era idéntica a la publicada y una reserva hecha desde el móvil llegó a la app. A las 13:07 volvió sola al servidor, y UptimeRobot avisó. Gratis, y no crece con los clientes.

**Por confirmar:** que el dueño ha pegado la **v3** del código (los enlaces `/casapaco` contestan 200 en vez de 404, y el TTL vuelve a 1 minuto) y que el registro `reservas` tiene TTL de 1 minuto · borrar `VIGILANTE_ACTIVO` en GitHub (paso 8). Monitor de UptimeRobot: creado, según el dueño.

**Qué hace.** Mira el servidor cada minuto. Si falla tres veces seguidas, pone la web de reservas desde Cloudflare, con los mismos enlaces y QR. Cuando el servidor vuelve, lo devuelve solo (tras 10 minutos). Código: `worker/repuesto-reservas-worker.js`. Prueba: `node test/repuesto-reservas.mjs`.

**Qué no hace.** No sirve durante un partido con Cloudflare bloqueado (para eso, el segundo servidor: `docs/SEGUNDO-SERVIDOR-FAILOVER.md`). Si Cloudflare y el servidor caen a la vez, no hay repuesto.

## Primera avería real: 26/12/2026, 13:11
El servidor dio 404 con la página vacía; el repuesto entró solo y las reservas siguieron. **Causa, reproducida con los commits reales:** `gg-actualizar.sh` guarda 3 versiones, pero `cp -a` les ponía a todas la misma fecha y borraba la que estaba en uso. Seguramente es también el 404 del 30/11 (GG-011). **Arreglado** en `servidor/fase1/` (prueba en `test/failover-dns.mjs`), pero el servidor en marcha sigue con el guion viejo: hasta recrearlo, a `main` se sube con `tools/subir-a-main.sh`.

## Por qué sustituye al vigilante de GitHub
- GitHub debía lanzarlo cada 5 minutos y lo lanza cada 2 a 10 horas (visto en sus ejecuciones del 19 al 26/12).
- Cambia el dominio a un CNAME de Pages. Cloudflare documenta que eso da **error 522** si el dominio no está dado de alta en el proyecto de Pages. No se ha comprobado si lo está.
- Se queda como **segundo aviso**: desde el 26/12 acaba en rojo (correo de GitHub) si la web no responde, si se está con el repuesto o si su clave ha caducado.

## Instalarlo (dueño, en Cloudflare). En un momento tranquilo, nunca con partido
1. **Clave.** Perfil → Tokens de API → Crear → plantilla «Editar DNS de zona» → solo `gastrogoan.com` → Crear y copiar. No la pegues en ningún chat.
2. **Worker.** Workers y Pages → Crear → Worker → nombre `repuesto-reservas` → Implementar → Editar código → borrar todo y pegar `worker/repuesto-reservas-worker.js` → Implementar.
3. **Variables** (Configuración → Variables y secretos): `ZONE_ID`, tipo texto (está en la portada de `gastrogoan.com`, abajo a la derecha) · `CF_API_TOKEN`, tipo **Secreto** (la clave del paso 1).
4. **Ruta** (Configuración → Dominios y rutas → Añadir → Ruta): zona `gastrogoan.com`, ruta `reservas.gastrogoan.com/*`, y en caso de fallo «abierto» (Fail open).
5. **Cron** (Configuración → Eventos desencadenadores → Cron): `* * * * *`.
6. **Comprobar.** Abrir la dirección `repuesto-reservas.….workers.dev`: tiene que decir `"ok":true`. Si no, el propio texto dice qué falta.
7. **Aviso al móvil.** UptimeRobot → nuevo monitor HTTPS a esa dirección, cada 5 minutos, con aviso a correo y móvil.
8. **Quitar el cambio viejo.** GitHub → Settings → Secrets and variables → Actions → Variables → borrar `VIGILANTE_ACTIVO`. Sigue avisando, pero ya no toca el DNS.

## Probarlo sin apagar nada
Cloudflare → DNS → registro `reservas` → encender la nube naranja. Esperar 2 minutos y abrir un enlace de reservas con datos móviles: debe abrir igual. UptimeRobot debe avisar. A los 10-12 minutos la nube se apaga sola. **Si la web no abre, apagar la nube a mano** y dejar el repuesto en pausa.

## Si pasa algo
- **Aviso con `"sirviendo":"repuesto"`:** los clientes reservan con normalidad. Mirar el servidor en Hetzner con calma (reiniciar o recrear: `docs/GUIA-PARA-EL-DUENO.md`).
- **`"servidor":false` y no entra el repuesto:** encender la nube naranja a mano.
- **Pausarlo:** variable `PAUSA` = `si`. **Quitarlo:** apagar la nube, borrar la ruta y el Cron.

## Sin comprobar todavía
La vuelta depende de que `https://5-222-10-11.sslip.io/` siga respondiendo; si no, avisa y se vuelve a mano.
