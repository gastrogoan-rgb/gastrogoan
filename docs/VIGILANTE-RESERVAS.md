# Vigilante de la web de reservas

> **26/12/2026: lo sustituye `docs/REPUESTO-RESERVAS.md`.** Este se queda solo para avisar.

Qué hace: cada 5 minutos comprueba `reservas.gastrogoan.com`. Si el servidor de Hetzner (5.222.10.11) no responde tres veces seguidas, apunta el dominio a Cloudflare Pages. Cuando el servidor vuelve, lo devuelve.

Límites: tarda entre 5 y 15 minutos en reaccionar. En días de partido Cloudflare está bloqueado por LaLiga, así que no sirve durante los partidos.

## Puesta en marcha (una vez, lo hace el dueño)
1. En Cloudflare, crear un **token de API** con solo el permiso **Zone → DNS → Edit**, limitado a la zona `gastrogoan.com`.
2. En GitHub, en el repositorio: Settings → Secrets and variables → Actions:
   - Secreto `CF_API_TOKEN`: el token del paso 1.
   - Secreto `CF_ZONE_ID`: el ID de la zona de `gastrogoan.com` (aparece en la página de resumen del dominio en Cloudflare).
3. Empezar en simulación: no crear la variable `VIGILANTE_ACTIVO`. El vigilante solo muestra lo que haría (pestaña Actions del repositorio).
4. Cuando lo veas bien durante una semana, crear la variable `VIGILANTE_ACTIVO` con el valor `si` (Settings → Variables).

## Para desactivarlo
Borrar la variable `VIGILANTE_ACTIVO` (vuelve a simulación) o borrar el token en Cloudflare (lo deja sin efecto).

## Dónde mirar lo que hace
Pestaña **Actions** del repositorio → «Vigilante de reservas» → la última ejecución. Cada decisión queda escrita en el registro.
