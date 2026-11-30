# Plan del miércoles: sacar la web comercial, los cobros y la app del bloqueo de LaLiga

Estado a 30/11/2026. Decisión tomada por el dueño: se hace el miércoles en un hueco sin partido.
Modelo recomendado para la ejecución: Sonnet 5.5 (el dueño lo cambia con /model).

## Antes del miércoles (lo hace el dueño)
1. Tener a mano: panel de Cloudflare (DNS), Stripe (webhooks) y consola de Hetzner.
2. Mirar en Stripe si hay pagos a medio confirmar. Si los hay, no tocar nada hasta resolverlos.
3. Elegir hueco sin partido en directo y avisar de la hora.
4. Revisar en Cloudflare que `gastrogoan.com` no tiene registros de correo (MX). Según Google DNS no tiene.

## Lunes o martes (lo hace Claude, sin tocar producción)
- Copia de seguridad: configuración actual del Worker (`worker/pagos-worker.js`), registros DNS de `gastrogoan.com` y el estado de `deploy/`.

## Miércoles, paso 1: web comercial a Hetzner
- Subir `deploy/web/public` al servidor y servirlo con Caddy en una ruta de prueba.
- Comprobar con `curl --resolve` antes de tocar DNS: inicio, `/app`, `/asesoria`, catalán, inglés, imágenes.
- Cambiar el registro A de `gastrogoan.com` y `www` a 5.222.10.11 (nube gris, TTL 1 minuto).
- Verificar con el comprobador de hayahora.futbol que sale "Sin bloqueo".
- Vuelta atrás: restaurar los registros anteriores de Cloudflare Pages.

## Miércoles, paso 2: Worker de pagos a Hetzner (el delicado)
1. Montar `servidor/pagos/servidor.mjs` en `pagos.gastrogoan.com` con Caddy y HTTPS, sin tocar el Worker actual.
2. Probar con un evento de prueba (Stripe CLI, modo test).
3. Crear un webhook nuevo en Stripe apuntando a `pagos.gastrogoan.com`, con su propio secreto. El antiguo se queda activo.
4. Cobro real de 0,50 € con tarjeta propia y reembolso después. Comprobar que el pedido queda pagado en la app.
5. Cambiar `PAGOS_WORKER_URL` en `js/core.js` a `pagos.gastrogoan.com`, con `workers.dev` como respaldo. Publicar la app (`deploy/actualizar.sh`, merge a `main`, comprobar el sello).
6. Desactivar el webhook antiguo solo cuando el nuevo lleve una semana sin fallos.
- Vuelta atrás: volver a `PAGOS_WORKER_URL` anterior y reactivar el webhook antiguo.

## Después: paso 3, app y panel a Hetzner
- Decidir con los datos del comprobador. No se hace el miércoles.
- Pendiente de decidir: segundo servidor, porque Hetzner será el único punto de fallo.

## Lo que queda fuera de nuestro control (no está bloqueado)
Firebase (Google), Stripe, GitHub (origen del código) y Cloudflare como DNS y registrador.

## Lo que NO se hace el miércoles
- Cambios en Firebase o en las reglas.
- Mover la app ni el panel.
