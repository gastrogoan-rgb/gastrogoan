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

---

# PARTE B. Puesta a punto completa (nuevo, 30/11)

Son dos trabajos distintos. La parte A (servidor y dominios) no depende de la parte B, y se hace antes o después según el orden de abajo.

## Normas
1. Todo lo que aparece en la app funciona, desde cambiar el PIN hasta el cierre de caja.
2. Cada función se prueba y se marca como verificada en un checklist.
3. Cada acción queda sincronizada en la nube y se ve igual en cualquier dispositivo.
4. Se repasan la app, el admin y la web de reservas en su totalidad.
5. El código de la app no se toca en el reset: solo se borran cuentas de prueba y accesos.

## Fase 0 (lunes o martes): copia y decisiones
- Copia de `ownerAuth`, `ownerNames`, `codeClaims` e `issuedCodes` de la plataforma.
- Copia del repositorio y de las reglas actuales.
- Anotar los datos del cliente que se da de alta de nuevo: usuario, email, teléfono y códigos de sus negocios.
- Decisiones tuyas: qué cuentas se borran (todas las de prueba) y qué pasa con el PIN offline viejo.

## Fase 1 (miércoles mañana): borrado controlado
- Borrar las cuentas de prueba desde el admin (botón **Borrar cuenta**), incluida la del cliente, que se vuelve a dar de alta después.
- Comprobar en la plataforma que no queda ninguna cuenta de prueba.
- Reset de los aparatos de prueba (datos locales y sesiones).

## Fase 2: barrido por pantallas (tú pruebas, yo guío)
- Lista de cada pantalla de la app, el admin y la web de reservas.
- Cada botón, pestaña, ventana y confirmación, probado en móvil, tablet y PC.
- Por cada una: ¿funciona?, ¿se ve bien?, ¿se sincroniza al otro aparato?
- Lo que falle se apunta, se arregla antes de seguir y se vuelve a probar.

## Fase 3: acceso completo (lo más delicado)
- Alta de cuenta nueva, entrada con usuario y PIN, cambio de PIN.
- Recuperación por email: enlace, PIN nuevo, y que el PIN viejo deje de valer en todos los aparatos.
- Canje de códigos de negocio y de empleados.
- Alta del cliente de nuevo, con el email del alta.

## Fase 4: sincronización
- Cada acción en un aparato debe aparecer en los demás.
- Yo lo compruebo con el emulador de dos aparatos; tú lo compruebas en tus dispositivos.

## Fase 5: publicación y cierre
- Un solo sello de versión para todo, después de pasar todas las fases.
- Checklist firmado por ti antes de empezar a vender.

## Pendientes que hay que decidir
1. Un PIN viejo que sigue valiendo en un aparato sin conexión: ¿se deja así o se fuerza conexión tras X días?
2. Confirmar que el enlace de email funciona de extremo a extremo (hoy falla con un error que aún no hemos leído).

## Pendiente nuevo (30/11): cuentas y negocios duplicados
- Síntoma: al entrar con la misma cuenta en dispositivos distintos se crean cuentas o negocios nuevos en vez de reutilizar los existentes.
- Revisar: qué se escribe al entrar desde un aparato sin datos (alta de negocio, `ownerAuth/.../businesses`, `codeClaims`), y por qué no se reconoce el negocio ya existente.
- Criterio: entrar con la misma cuenta en dos aparatos nunca crea cuentas ni negocios nuevos; el negocio se reconoce por su código.

## Pendiente nuevo (30/11): web de reservas caída
- Ver si la caída es del servidor de Hetzner o de la red.
- Plan de vuelta a Cloudflare Pages si el servidor no responde (registro DNS de `reservas`).

## Pendiente nuevo (30/11, noche): 40.409 cuentas anónimas en la plataforma en un día
- Visto por el dueño en Firebase › Authentication › Users (proyecto `plataforma-gastrogoan`): 40.409 usuarios, todos anónimos, creados el 30/11.
- Normal sería de decenas a cientos. Hipótesis a descartar: robots sobre la web de reservas (cada visita inicia sesión anónima), un bucle que crea una cuenta en cada carga, o abuso de la clave pública de la API.
- A mirar: de dónde vienen (IP, hora), si el navegador conserva la sesión (si no puede guardarla, crea una nueva cada vez), y si conviene limitarlo (App Check, o no iniciar sesión hasta que haga falta).
- No es un acceso a las cuentas de los dueños: las rutas de cuenta no se pueden listar y cada cuenta se calcula con usuario y PIN.

## Pendiente nuevo (30/11, noche): acceso de administrador
- El dueño no puede entrar al panel de admin (`auth/invalid-credential`). Restablecer la contraseña desde Firebase › Authentication › Users (buscar por correo) y comprobar si el navegador rellena una antigua.


## PENDIENTE PRIORITARIO (2/12): que la sincronización no falle nunca (norma Nº 1 de CLAUDE.md)
1. **Aviso rojo** cuando la nube lleve unos minutos sin sincronizar: «tus datos NO se están guardando en la nube», visible en la cabecera y en la campana. Hoy un cliente puede trabajar semanas sin enterarse.
2. **Prueba de las dos cargas**: cargar la app dos veces, con el service worker activo y la cabecera real, y comprobar que Firebase carga y los datos suben. Es el hueco que dejó pasar el fallo.
3. **Botón «Diagnóstico»** que copie en texto lo técnico del aparato (versión, SDK, service worker, red, negocios, configuración de nube, últimos errores), sin datos personales.
4. **Cliente `mikarmagastronomia`**: recuperar lo que puso en su ordenador (15 empleados: 6 cocina y 9 sala; en la nube solo hay 4 de cocina). Que recargue SIN borrar nada y que haga una copia de seguridad. Verificar después cuántos hay en su nube.
5. **Selector que no enseñe un hueco vacío** antes de traer el negocio real (origen de los duplicados «Negocio» / «Mi negocio»).
6. **Probar la sincronización desde fuera de España** (otra red y otro país) con un navegador con el service worker ya instalado.
7. **40.409 cuentas anónimas en un día**: investigar de dónde vienen.

## PENDIENTE: entender la app de punta a punta
El dueño necesita entender por qué pasa lo que pasa. Preparar un documento corto «cómo funciona GastroGoan por dentro» con: dónde vive cada dato (aparato, nube del negocio, plataforma), qué pasa al entrar en un aparato nuevo, qué hace el service worker, y cómo se ve un fallo de sincronización en pantalla.

## PENDIENTE (2/12): negocios duplicados que se crean solos — lo que ya sabemos
- **Reproducido en un navegador limpio** con la cuenta del cliente: al entrar, la app tiene un único hueco vacío («Mi negocio», sin código) y el negocio real (`NQSBH9TM`) **no está hasta que `syncOwnerBusinessList()` termina**. El selector se pinta antes (`enterAsOwner`, js/core.js) y el dueño pulsa el hueco vacío: le sale el asistente de configuración o la licencia.
- El negocio real, al traerse de la lista de la cuenta, se llama **«Negocio»** (la lista guarda `name:""` porque el nombre vive en la nube del negocio, no en la cuenta). De ahí «Negocio» + «Mi negocio».
- **Arreglo previsto:** (1) en un aparato con cuenta que tiene negocios, esperar a la sincronización de la lista antes de enseñar el selector; (2) no dejar ni enseñar el hueco vacío por defecto cuando la cuenta ya tiene negocios (borrarlo si está sin licencia y sin datos); (3) poner el nombre real al hidratar el negocio y reescribirlo en la lista de la cuenta; (4) prueba con un aparato nuevo que compruebe que el selector solo enseña los negocios reales.
- Ya corregido: si el código ya está en el aparato y es del mismo dueño, la pantalla de licencia abre ese negocio en vez de rechazarlo (30/11).
- Además, el dueño tiene en curso **«una masacre de la app»**: revisión pantalla a pantalla para arreglarlo todo (ver el plan del miércoles, partes A y B).
