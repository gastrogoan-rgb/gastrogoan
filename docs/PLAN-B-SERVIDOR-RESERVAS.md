# Plan B: si el servidor de reservas (Hetzner) se cae

**Qué pasa hoy:** `reservas.gastrogoan.com` apunta SOLO al servidor de Hetzner (registro A, «solo DNS», TTL 1 min). **No hay vuelta automática a Cloudflare.** Si el servidor cae, la web de reservas no abre hasta que alguien cambie el DNS. La app de gestión NO depende de ese servidor (vive en `app.gastrogoan.com`, Cloudflare Pages) y los negocios siguen funcionando; lo que falla es que los clientes del restaurante no pueden reservar ni pedir.

## 1. Saber que se ha caído (gratis, 10 minutos)
- Crear una cuenta en UptimeRobot (plan gratuito) y añadir un monitor HTTPS a `https://reservas.gastrogoan.com/` cada 5 minutos con aviso al móvil/correo.
- Tras avisar, comprobar con otro móvil con datos y desde el wifi: si falla en los dos, es el servidor.

## 2. Volver a Cloudflare a mano (5-10 minutos)
1. Cloudflare → `gastrogoan.com` → DNS → borrar el registro **A** de `reservas`.
2. Cloudflare → Workers y Pages → proyecto `gastrogoan-reservas` → Dominios personalizados → «Configurar un dominio personalizado» → `reservas.gastrogoan.com`. Cloudflare recrea el registro CNAME solo.
3. Esperar unos minutos y comprobar que abre. El contenido es el mismo: Pages se actualiza con cada publicación en `main`.
4. Para volver al servidor: quitar el dominio del proyecto de Pages y recrear el registro A (nube gris) con la IP del servidor.

⚠️ **En un partido de LaLiga esto NO sirve**: algunos operadores bloquean las IP de Cloudflare, que es justo por lo que se montó el servidor propio. Este plan B vale para una CAÍDA, no para un bloqueo.

## 3. Lo que lo resuelve de verdad (miércoles 9/12, DT-023)
Un **segundo servidor** en otro proveedor, con **dos registros A** para `reservas`. Si uno no contesta, el navegador prueba el otro solo. Pasos previstos:
- Crear el servidor con `servidor/fase1/cloud-init.yaml` (el mismo que el primero).
- Añadir su IP como segundo registro A (nube gris, TTL 1 min).
- Probar apagando uno y comprobando que la web sigue abriendo.
- Poner los dos en UptimeRobot.
