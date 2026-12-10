# Segundo servidor de la web de reservas, con conmutación automática (GG-120)

> **Estado (10/12/2026): PREPARADO, NO PUESTO EN MARCHA.** Todo lo de esta guía está en `servidor/fase2/` y probado en local (`test/failover-dns.mjs`). No se ha creado ningún servidor, no se ha tocado el DNS y no se ha gastado nada. Lo que NO se ha podido probar desde aquí (Let's Encrypt real, Oracle, la API de Cloudflare, el tiempo de reintento de los navegadores de móvil) está marcado como **no verificado** y tiene su comprobación en los pasos.

**El problema de hoy:** `reservas.gastrogoan.com` es UN registro A a UN servidor de Hetzner (`5.222.10.11`). Si cae, la vuelta a Cloudflare Pages es manual (hay que borrar el A y volver a conectar el dominio) y mientras tanto un cliente nuevo no puede reservar.

**Lo que se prepara:** un segundo servidor, otro registro A y (opcional) un vigilante que quite del DNS al que falle.

---

## 1. Qué consigue y qué NO (leer esto antes que nada)

Dos registros A **no son un balanceador con vigilancia**. El navegador recibe las dos IP y elige una; solo si la conexión **se rechaza o no se establece** prueba la otra. Medido en la prueba (con `curl`, que reintenta igual que un navegador; los navegadores de móvil **no se han medido**):

| Qué le pasa al servidor 1 | ¿El cliente salta al servidor 2 solo? | Cobertura |
|---|---|---|
| Apagado / puerto cerrado (rechaza la conexión) | **Sí**, al instante | Dos registros A |
| Apagado y la red descarta los paquetes (lo típico de un servidor «borrado» o «apagado» en el proveedor) | **Sí, pero tarda** (el navegador espera a que venza el tiempo de conexión; de unos segundos a más de un minuto según el navegador: **no verificado**) | Dos registros A (con retraso) / el vigilante lo quita en ~2 min |
| Acepta la conexión y **no contesta** (colgado) | **No** | Solo el vigilante |
| Contesta **503** o cualquier error | **No** | Solo el vigilante |
| Contesta **200 pero la web está rota** (p. ej. una página por defecto) | **No** | Solo el vigilante |
| Caen **los dos** | No hay servidor | El service worker (`sw-reservas.js`) abre la web a quien ya la había visitado; un cliente nuevo no entra |

Más límites, dichos sin adornos:

- **Un cliente reparte al azar entre los dos servidores** (el orden de las respuestas DNS rota). Si uno está «medio roto» (sirve una versión vieja, por ejemplo), la mitad de los clientes lo ven. Por eso la vigilancia (apartado 8) mira **los dos por separado**.
- Los dos servidores se actualizan solos cada 5 minutos de `main`, pero **no a la vez**: durante unos minutos pueden servir versiones distintas. Es inocuo (el service worker ya convive con eso).
- **El pago con tarjeta de la señal sigue dependiendo del Worker de Stripe en Cloudflare** (apartado 9). Este segundo servidor no lo arregla.
- Un segundo servidor **del mismo proveedor** protege de un fallo de máquina o de centro de datos, **no** de un problema de la cuenta ni de que se bloquee todo el rango de ese proveedor. Otro proveedor protege más.
- Esto **no es balanceo de carga**: no se necesita (la web pesa 230 KB comprimida y 20 TB de tráfico incluido sobran para 5.000 licencias, ver `docs/PREVISION-DE-COSTES.md`). Es solo disponibilidad.

## 2. Qué contratar (decisión del dueño) y cuánto cuesta

> Tu norma es **«sin pagos recurrentes salvo lo ya existente»** y la regla de oro es que nada cueste dinero por cada cliente. Un segundo servidor **no crece con los clientes** (es un coste fijo), pero **sí es un pago recurrente nuevo** si es de pago: decídelo tú.

| Opción | Coste | Protege de | Riesgos / pegas |
|---|---|---|---|
| **A. Oracle Cloud «Always Free»** (otro proveedor) | **0 €** (es gratis mientras la cuenta siga siendo «Free Tier» y no hayas contratado nada de pago) | Fallo de Hetzner, de su rango de IP y de su cuenta | **No verificado hoy** (condiciones de Oracle, míralas de nuevo antes de contratar): pide tarjeta para verificar la cuenta; la capacidad gratuita a veces «no está disponible» en la región que elijas; Oracle **puede reclamar instancias gratuitas con muy poco uso** o cerrar una cuenta sin avisar (hay muchos relatos); la región se elige una vez. Si lo pierde, volvemos a la situación de hoy (un servidor), **no a algo peor**. Nunca probado con este arranque (ver nota abajo). |
| **B. Segundo Hetzner en otra ubicación** (Falkenstein o Núremberg; el actual está en Helsinki) | ≈ **5,49 €/mes + IVA** (precio del CPX02 en `docs/PREVISION-DE-COSTES.md`, **comprobar el precio el día que lo crees**) | Fallo de máquina o de centro de datos | **Pago recurrente nuevo.** Mismo proveedor: si te cierran la cuenta o bloquean su rango, caen los dos. Es exactamente el arranque ya probado (cero sorpresas). |
| **C. Otro proveedor de pago** (Scaleway, OVH, DigitalOcean…) | unos 4-6 €/mes | Todo lo anterior | Pago recurrente y un arranque que habría que adaptar. No se ha preparado. |
| **D. No contratar nada** | 0 € | — | Sigue la marcha atrás manual a Cloudflare Pages (`docs/LALIGA-PUESTA-A-PUNTO.md`). |

**Recomendación:** empezar por **A (Oracle, gratis)**: cumple tu norma y aporta un proveedor distinto. Si Oracle da problemas de capacidad o de cuenta, pasar a **B** y decidir entonces si el pago merece la pena. En ambos casos el resto de la guía es igual; solo cambia qué fichero se pega:

- Oracle → `servidor/fase2/cloud-init-servidor2-oracle.yaml`
- Hetzner → `servidor/fase2/cloud-init-servidor2-hetzner.yaml`

*Nota sobre Oracle:* el arranque es el mismo que el de Hetzner (sin Docker, Caddy verificado por huella, **sirve para arm64**, que es lo que da Oracle gratis). Cambian dos cosas: la dirección de prueba pregunta su IP a un servicio externo (`api.ipify.org`) porque Oracle no la da por metadatos, y se abren los puertos 80 y 443 en el cortafuegos del propio servidor. **Además hay que abrirlos en la «Security List» de la red de Oracle** (paso 2b). Todo esto es lo que dice la documentación de Oracle, **no probado en una máquina de Oracle**: la consola de arranque dirá dónde se para si algo falla.

## 3. Qué hay preparado

| Fichero | Para qué |
|---|---|
| `servidor/fase1/generar-cloud-init.py` | El generador de siempre, ahora con `--proveedor`, `--par`, `--salida`. **Sin argumentos genera exactamente el mismo `cloud-init.yaml` de la fase 1** (lo vigila la prueba). |
| `servidor/fase2/generar.py` | Genera los tres de abajo. |
| `servidor/fase2/cloud-init-servidor2-oracle.yaml` / `…-hetzner.yaml` | El texto que se pega en «User data» del **segundo** servidor. |
| `servidor/fase2/cloud-init-servidor1-con-par.yaml` | Para cuando algún día **recrees el servidor 1** (el actual no lleva el reenvío de certificados; ver apartado 5). |
| `servidor/fase2/dns-vigilante-worker.js` | **Opcional.** Worker de Cloudflare que quita del DNS al servidor que falla (apartado 8). |
| `test/failover-dns.mjs` | La prueba. |

Si se cambia algo de `servidor/fase1/` (Caddyfile, arranque…), se vuelve a ejecutar `python3 servidor/fase1/generar-cloud-init.py && python3 servidor/fase2/generar.py` y la prueba avisa si alguien se olvida.

## 4. Puesta en marcha, paso a paso

Hazlo **en un momento tranquilo** (martes por la mañana, nunca en servicio ni en partido). Total: ~1 hora, con esperas.

### Paso 0 · Los nombres «par» (Cloudflare → DNS)
Crea dos registros **solo DNS (nube gris)**, TTL 1 min:
- `par1.reservas` → A → `5.222.10.11` (el servidor de hoy)
- `par2.reservas` → A → *(la IP del segundo, en cuanto la tengas)*

Sirven para que cada servidor sepa a quién reenviar los desafíos del certificado (apartado 5). Si un servidor cambia de IP, solo cambias su registro `parN`.

### Paso 1 · Crear el servidor 2
- **Oracle:** cuenta nueva, región (idealmente Madrid o Fráncfort), forma `VM.Standard.A1.Flex` (1-2 núcleos, 6-12 GB; es lo gratuito) o `VM.Standard.E2.1.Micro`, imagen **Ubuntu 24.04**, red pública con IP pública, **sin** claves SSH que subir (puede pedirte una: genera una y no la uses), y en «Mostrar opciones avanzadas → Scripts de inicialización» pega `cloud-init-servidor2-oracle.yaml`. *(Los nombres de los menús los cambia Oracle: no verificado.)*
- **Hetzner:** igual que la primera vez (`docs/LALIGA-PUESTA-A-PUNTO.md`, paso 2), pero eligiendo **otra ubicación** y pegando `cloud-init-servidor2-hetzner.yaml`.

**2b · Solo Oracle:** en la red virtual (VCN → Subnet → Security List) añade dos reglas de entrada desde `0.0.0.0/0`: TCP 80 y TCP 443 (y UDP 443).

Mira la consola del servidor: debe salir `GG-ARRANQUE: LISTO` con su dirección de prueba `https://x-x-x-x.sslip.io`. Mira esa IP en hayahora.futbol, como la primera vez. Apunta la IP y ponla en `par2.reservas`.

### Paso 2 · Probarlo SIN tocar el DNS de verdad
Abre `https://x-x-x-x.sslip.io` (la dirección de prueba del servidor 2) desde el móvil, haz una reserva de prueba y el enlace corto. Si funciona aquí, el servidor está bien.

### Paso 3 · Primera emisión del certificado de `reservas.gastrogoan.com` en el servidor 2
Let's Encrypt comprueba el dominio llegando desde fuera **a una de las IP del registro**. Hoy solo apunta al servidor 1, así que el 2 no puede demostrar que el dominio es suyo. Se hace con una **ventana controlada** (5-10 min):
1. En Cloudflare, cambia el registro A de `reservas` para que apunte **solo a la IP del servidor 2** (borra el de la IP del 1; apúntala).
2. Reinicia el servidor 2 (consola del proveedor → reiniciar; hace que Caddy pida el certificado ya, sin esperar su espera entre reintentos).
3. A los 2-3 minutos abre `https://reservas.gastrogoan.com`: debe cargar con candado **servido por el servidor 2**. Haz una reserva de prueba.
4. **Añade otra vez el registro A del servidor 1.** Ahora hay **dos registros A** (TTL 60 s, nube gris).

Si el paso 3 no carga: vuelve a poner solo la IP del servidor 1 (se recupera en 1-2 min) y mira la consola del servidor 2.

### Paso 4 · Probar de verdad apagando uno (obligatorio antes de fiarse)
1. Con los dos A puestos, desde el móvil **con datos** (no wifi): abre la web y comprueba que funciona.
2. En la consola de Hetzner/Oracle, **apaga (Power off) el servidor 1**. Abre la web en el móvil: **mide cuánto tarda** en cargar (apúntalo: es el dato que no teníamos) y haz una reserva de prueba. Pruébalo en Chrome **y** Safari si puedes.
3. Enciéndelo y comprueba que vuelve a servir. Repite apagando el 2.
4. Desde un ordenador, comprobar cada servidor por separado: `curl -sI --resolve reservas.gastrogoan.com:443:IP_DEL_SERVIDOR https://reservas.gastrogoan.com/` (debe dar `HTTP/2 200`).

Si en el paso 2 la web tarda más de unos segundos, **eso es lo normal de dos registros A sin vigilante**; el vigilante (apartado 8) lo reduce a ~1-2 minutos y es la razón de que sea recomendable.

## 5. El certificado con dos servidores (la parte delicada)

Cada servidor tiene **su propio** certificado de Let's Encrypt para `reservas.gastrogoan.com` (no comparten nada: ni claves ni almacenamiento, no hay secretos). El problema: cuando uno renueva (Caddy lo hace solo, ~30 días antes de que caduque), Let's Encrypt comprueba llegando a **una** de las dos IP, y si cae en el otro servidor, este no conoce ese desafío y la comprobación falla.

**La solución preparada** (`--par` en el generador, probada con Caddy real en `test/failover-dns.mjs`): cada servidor reenvía al otro, por HTTP, los desafíos que no reconoce (`/.well-known/acme-challenge/…`); una cabecera `X-GG-Par` impide que se reenvíen en bucle. Sin llaves y sin pagar nada.

- El **servidor 2** ya lo lleva desde que se crea.
- El **servidor 1 de hoy NO**: se creó antes. No hace falta recrearlo ahora: **sus renovaciones funcionan por reintentos** (Caddy reintenta durante semanas y cada intento llega al azar a uno de los dos servidores; el 2 sí le reenvía lo que no conozca). La renovación del certificado del 2, en cambio, depende de que el desafío caiga en él o de que el 1 la reenvíe: **sin reenvío en el 1, ~la mitad de los intentos fallan, pero hay muchos intentos.** Aun así, **la próxima vez que recrees el servidor 1, usa `cloud-init-servidor1-con-par.yaml`** y queda simétrico.
- **No verificado con Let's Encrypt real**: lo comprobado es el reenvío, la protección contra bucles y la subida a https (con Caddy 2.8.4 real y certificados locales). Dos cosas del Caddy real habrá que mirarlas el primer día: que el desafío propio lo atiende Caddy **antes** de las reglas del Caddyfile (así está documentado, pero no lo hemos visto con Let's Encrypt), y cuánto aguanta Let's Encrypt de intentos fallidos seguidos (límite público: 5 fallos por hora y dominio; Caddy espera entre reintentos).
- **Cómo vigilarlo sin entrar en los servidores**: cada mes, comprueba cuándo caduca el certificado de **cada** servidor:
  `echo | openssl s_client -connect IP:443 -servername reservas.gastrogoan.com 2>/dev/null | openssl x509 -noout -enddate`
  Los certificados duran 90 días y se renuevan a los 60. **Si alguno marca menos de 20 días, recrea ese servidor** (3 minutos; con el mismo cloud-init, no se pierde nada porque los datos viven en Firebase): el servidor nuevo pide su certificado limpio. Pon un aviso en el calendario cada 30 días.

## 6. Qué pasa con el pago con tarjeta (Worker de Stripe)
**Nada cambia.** El pago de la señal sigue siendo una llamada de la web al Worker `gastro` en Cloudflare (`connect-src … https://gastro.gastrogoan.workers.dev` en la CSP). Si el problema es un bloqueo de LaLiga a Cloudflare, el cliente nuevo ve la reserva (servida desde los servidores propios) pero no puede pagar la señal; con un servidor caído (que es lo que cubre esta guía) **sí** puede, porque el Worker no depende de nuestros servidores. Mover el Worker (`servidor/pagos/`) es la fase 2 aparte y exige cambiar el webhook de Stripe: no se toca aquí.

## 7. Vigilancia gratuita (UptimeRobot)
Con dos servidores **una avería ya no se nota desde fuera** (la web sigue abriendo), así que hay que enterarse por otro lado. Crea monitores HTTP(s) **por cada servidor, no solo por el nombre**:
- `https://reservas.gastrogoan.com` (lo que ve el cliente)
- `https://x-x-x-x.sslip.io` del servidor 1 y `https://y-y-y-y.sslip.io` del 2 (cada uno por su IP, para saber cuál es)
- Tipo «palabra clave» si el plan lo permite, buscando un texto que solo tiene la web real (p. ej. `renderApp`), para cazar una página por defecto con 200.
- Aviso por correo. *(Plan gratuito, intervalo de 5 minutos y número de monitores: no verificado hoy.)*

## 8. Capa 2 opcional: el vigilante del DNS (`dns-vigilante-worker.js`)
Cubre lo que los dos registros A no cubren (servidor colgado, con errores o con la web rota) y recorta el retraso del servidor apagado. Cada minuto sondea los dos servidores (3 intentos) y deja en el DNS solo los registros de los que responden. **Reglas de seguridad que lleva**: nunca deja el nombre sin registros (si no responde ninguno, no toca nada y repone los que falten), solo toca registros A de ese nombre y de esas IP, y no mueve nada por un fallo suelto. Es gratis (Worker con «Cron Trigger») y no sirve tráfico de nadie.

**Contrapartida, que debes decidir tú:** necesita un **token de la API de Cloudflare con permiso de editar el DNS** de `gastrogoan.com`, guardado como secreto en ese Worker. Quien lo robara podría cambiar el DNS. Se limita a «Zona · DNS · Editar» sobre una sola zona, no es la clave global, y se guarda como «Secreto» del Worker (nunca en el repositorio ni en el chat). **Recomendación:** activarlo **después** de que los dos registros A lleven unas semanas funcionando.

Pasos (Cloudflare → Workers y Pages → Crear → Worker, nombre `gg-dns-vigilante`):
1. Pega el contenido de `servidor/fase2/dns-vigilante-worker.js`.
2. Ajustes → Variables: `ZONE_ID` (Cloudflare → tu dominio → panel derecho), `NOMBRE` = `reservas.gastrogoan.com`, `SERVIDORES` = `[{"ip":"IP1","sonda":"https://x-x-x-x.sslip.io/"},{"ip":"IP2","sonda":"https://y-y-y-y.sslip.io/"}]`.
3. Perfil → Tokens de API → plantilla «Editar DNS de zona» limitada a `gastrogoan.com` → cópialo **solo** al secreto `CF_API_TOKEN` del Worker.
4. Disparadores → Cron → `* * * * *`.
5. Probar: apaga el servidor 1 (paso 4 de arriba), espera 2 minutos y mira en Cloudflare → DNS que el registro de su IP ha desaparecido; enciéndelo y comprueba que vuelve. Revisa los registros del Worker (`vigilante DNS: {...}`).

**Lo que está probado y lo que no:** la lógica de decisión y la sonda (`test/failover-dns.mjs`, 7 casos incluidos el de «no responde ninguno»). **La llamada real a la API de Cloudflare no se ha ejecutado desde aquí**: hay que verla funcionar una vez (paso 5). Las sondas salen de Cloudflare; si algún día Cloudflare no alcanza a tus servidores pero los clientes sí, el vigilante creerá que ambos fallan y, por la regla de seguridad, **no tocará nada** (peor caso = como sin vigilante).

## 9. Marcha atrás
- Quitar el servidor 2 del DNS: borra su registro A (se nota en 1-2 min). El servidor 1 sigue como hoy.
- Si el DNS se estropea del todo: la marcha atrás a Cloudflare Pages de `docs/LALIGA-PUESTA-A-PUNTO.md` sigue valiendo.
- Parar el vigilante: desactiva su Cron (no deja nada a medias; los registros se quedan como estén, así que **mira el DNS después**).

## 10. Resumen de costes
| Pieza | Coste |
|---|---|
| Servidor 2, opción A (Oracle Always Free) | 0 € (no verificado: condiciones de Oracle) |
| Servidor 2, opción B (Hetzner) | ≈ 5,49 €/mes + IVA — **recurrente nuevo, decisión tuya** |
| Registros DNS extra (`par1`, `par2`, segundo A) | 0 € |
| Vigilante del DNS (Worker + Cron) | 0 € (plan gratuito) |
| UptimeRobot | 0 € (plan gratuito, no verificado hoy) |
| Crece con las licencias | **No** (coste fijo) |

## 11. Lo que queda por comprobar de verdad (antes de dar esto por bueno)
1. Primera emisión y primera renovación del certificado en el servidor 2 con Let's Encrypt real (apartado 5).
2. Cuánto tarda cada navegador de móvil en saltar al otro servidor con uno apagado (paso 4.2).
3. Que el arranque de Oracle funciona con ese cloud-init (arm64, cortafuegos, dirección de prueba).
4. La llamada real del vigilante a la API de Cloudflare (apartado 8, paso 5).
5. Probar todo en un partido real, como el servidor 1.
