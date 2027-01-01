# GastroGoan — contexto para Claude

App de gestión para restaurantes, **100% cliente**, que se vende por licencia a hosteleros.
Se entrega como **dos archivos HTML sueltos** que el cliente abre desde `gastrogoan.com`.

> 📌 **Lo pendiente vive en `docs/PENDIENTE-MAESTRO.md`** (un solo sitio, con quién hace cada cosa). Antes de empezar una sesión, léelo; al terminar, actualízalo. Para vender: `docs/CHECKLIST-LUNES.md`. Para que el dueño entienda y proteja el sistema: `docs/GUIA-PARA-EL-DUENO.md`.

> 🃏 **Las cartas de El Pase (lo que se está haciendo desde el 1/01/2027): `docs/el-pase/LEEME.md`.** Cómo va, cómo se trabaja y cómo abrir el paquete cifrado, también desde otra cuenta de Claude. El paquete se abre en la carpeta temporal, nunca dentro del repositorio.

> 📋 **Plan de trabajo de la app dictado por el dueño el 12/12/2026: `docs/PLAN-DE-TRABAJO-APP.md`** (guardado, sin ejecutar; arranca cuando el dueño lo diga). Trae el prompt de trabajo, la lista por bloques y el filtro de cierre. Normas nuevas que salen de él, ya vigentes:
> - **El TPV es el módulo que MÁS se usa** y se diseña para un servicio muy ajetreado (pocos toques, lo urgente destaca solo, nada obliga a entrar a mirar). Ante la duda de diseño en el TPV gana la rapidez de servicio.
> - **Todo lo que se hace o se ve en pantalla debe poder hacerse/verse también por ticket impreso** (pedidos, marchar, agotado, avisos cocina↔sala, anulaciones…).
> - **El idioma es de cada aparato** (nunca se sincroniza) y **el nombre del negocio sale de Mi Negocio** y es el mismo en todos los sitios.
> - **Donde haya mucha información, un buscador**, no un listado entero.

---

## La meta, y lo que obliga

**5.000 licencias vendidas.** No es una cifra decorativa: es el criterio con el
que se decide cualquier duda de arquitectura.

De ahí sale una regla que no se negocia:

> **Nada puede costarle dinero al dueño de GastroGoan por cada cliente que
> vende.** Ni tráfico, ni conexiones, ni base de datos, ni llamadas a ninguna
> IA. Si un recurso crece con el número de licencias, tiene que pagarlo el
> negocio que lo usa, desde su propia cuenta.

Es lo que ya hace la nube (cada negocio, su Firebase) y la clave de I+D (cada
negocio, la suya). Cualquier cosa nueva se mide contra esto **antes** de
construirla: a 5.000 clientes, un céntimo por cliente y mes son 50 € al mes que
no estaban en el plan.

⚠️ **Sin pagos recurrentes.** Es una decisión del dueño, no una preferencia:
las soluciones que empiezan por "sube al plan de pago" están descartadas
mientras haya alternativa técnica.

### Dónde se publica

**Cloudflare Pages** (dos proyectos, desde este repositorio). Ver
`deploy/README.md` para la configuración exacta.

Se eligió por una razón que a 5.000 licencias es decisiva: **ancho de banda
ilimitado** para contenido estático, y **500 publicaciones al mes**.

Lo que se descartó y por qué:
- **Netlify** (donde estaba): en 2026 va por créditos — 300 al mes, 15 por
  publicación (o sea **20 publicaciones**) y 20 por GB (**15 GB como mucho**).
  Ya congeló la app dos semanas una vez. Con 5.000 negocios harían falta unos
  270 GB/mes. No da ni pagando el plan Pro.
- **Render** (el paso intermedio): 5 GB/mes. Da para unos 20-70 negocios.
- **Cloudflare Workers** (primer intento): para asignarle un dominio propio
  exige el dominio ENTERO en Cloudflare, nameservers incluidos, y el
  registrador (entonces Canva) no lo permite. **Desde entonces el registrador es Cloudflare** (confirmado por el dueño el 26/11), así que el dominio ya está entero en su DNS. **Pages sí acepta un subdominio con un
  simple CNAME desde el DNS de fuera** — esa es toda la diferencia, y es lo
  que desbloqueó la mudanza.

---

## NORMA Nº 1 (30/11, dicha por el dueño): la sincronización funciona desde cualquier sitio

**Lo que un negocio hace en un aparato se ve igual en cualquier otro, esté donde esté (Madrid, Londres, Dubái), con cualquier navegador y a cualquier hora.** Es la prioridad por encima de cualquier novedad: una función nueva que no sincroniza vale menos que una vieja que sí.

Por qué está aquí: el 25/11 se añadió la CSP, y desde la **segunda carga** de la app (cuando el service worker ya controla la página) el SDK de Firebase dejó de cargarse. Un cliente trabajó días en su ordenador —puso 15 empleados— y solo 4 llegaron a la nube; nadie lo supo. Ninguna prueba abría la app dos veces con el service worker activo, y en incógnito (sin service worker) todo iba bien, así que el fallo solo existía para quien ya era cliente. El aviso que veía el cliente («falta de conexión», nube pidiendo configurarla a mano, negocio vacío) no decía la causa.

Reglas que salen de ahí:
1. **Todo cambio en `sw.js`, en las cabeceras (`deploy/*/public/_headers`, `servidor/fase1/Caddyfile`), en el SDK de Firebase o en el arranque de la nube se prueba con la app abierta DOS VECES**, con el service worker controlando la página y con la cabecera real. Cargarla una vez no demuestra nada.
2. **El service worker NO intercepta nada que no sea de su dominio** (`sw.js`, salida temprana). `test/sw-externo.mjs` lo vigila.
3. **Si la nube no sincroniza, la app lo dice en rojo y bien visible**, no solo en un rincón de Mi Negocio (pendiente de hacer).
4. **Nunca se aconseja al cliente borrar los datos del navegador sin comprobar antes que están en la nube**: lo que solo existe en un aparato se pierde.
5. **Se prueba en varias redes y navegadores**, no solo en el entorno de pruebas. Que funcione en Opera y no en Chrome es un fallo, no una rareza.
6. **El aviso de «falta de conexión» lleva su línea de diagnóstico** (`[sdk · sw · red · v · err]`): sin ella, se pierden días adivinando.
7. Bloqueos de operador (LaLiga) son un problema distinto: afectan a quien sirve páginas desde Cloudflare, no a la sincronización con Firebase (Google).

## El espejo público vive en la nube de CADA negocio

Lo que lee `reservagastrogoan.html` (carta, aforo, reservas que entran) estaba
en la Firebase compartida de la plataforma. No escala, y el techo llega mucho
antes de lo que parece: el plan gratuito da **100 conexiones simultáneas**, y
una conexión es **una pestaña abierta**. Con el espejo compartido, cada app de
gestión y cada cliente mirando la carta ocupaban una conexión del MISMO
proyecto — a partir de unos 50-100 negocios, la web de reservas falla para
todos a la vez, un viernes por la noche.

- `getPublicMirrorApp()` devuelve la nube del negocio (que ya está conectada:
  **no abre ninguna conexión nueva**) o la compartida como respaldo.
- La web pública pregunta por REST (`consultarPlataforma`) en qué nube está
  ese negocio: **una petición HTTP no abre socket**, así que no gasta
  conexiones ni crea cuentas anónimas. Solo si eso falla usa el SDK.
- En la plataforma queda únicamente una guía mínima: `publicLookup/{publicId}`
  y `publicSlugs/{slug}`, ambas de lectura abierta. No son secretos.

⚠️ **Nadie se muda hasta que su nube lo demuestra.** `comprobarEspejoEnNubePropia()`
escribe de prueba en los nodos que las reglas VIEJAS no tenían; solo si
funciona publica la guía. Un negocio con reglas antiguas sigue en la
compartida y se muda solo cuando su dueño las actualice. Los textos para pegar
están en `reglas/`.

---

## El programa se guarda, los datos vuelan

La app pesa 4 MB. El service worker la servía pidiéndola SIEMPRE a la red: un
negocio abriéndola 20 veces al día son 2,4 GB al mes de un solo cliente.

Ahora `sw.js` sirve la copia guardada (arranque instantáneo, cero tráfico) y
lo que se consulta es `version.json`: **29 bytes**. Si hay versión nueva y la
app se acaba de abrir sin que nadie haya tocado nada, **se actualiza sola**;
si se está trabajando (modal abierto, algo escrito, ya hubo un toque), avisa
con una barra y decide el hostelero. El botón "Actualizar" de la cabecera
fuerza la comprobación saltándose el ciclo de 6 h.

⚠️ Esto NO afecta a los datos: suben en 0,8 s (`CLOUD_SYNC_DELAY`) y bajan al
instante por bloques. Lo que se cachea es el programa.

---

## Arquitectura

**No hay backend propio.** Todo corre en el navegador:

- **Datos locales**: IndexedDB (`idbGet`/`idbSet`, clave `gastrogoan_data_v1`), objeto global `DB`.
- **Nube por negocio**: cada negocio configura **su propio proyecto Firebase gratuito** (`DB.business.ownFirebase = {apiKey, databaseURL}`). No hay nube compartida: así el coste de cada negocio es suyo. **Este paso es obligatorio** en la configuración inicial (`showFirebaseSetupGate`).
- **Firebase compartido de la plataforma** (`plataforma-gastrogoan`, `PLATFORM_FIREBASE_CONFIG`): se usa solo para dos cosas — la lista de códigos de licencia emitidos (`gastrogoan/issuedCodes`) y el espejo público de reservas/pedidos (`gastrogoan/public/...`).

### Build

`bash build.sh` concatena CSS + JS dentro de `index.html` y genera `dist/`:

```
js/core.js  i18n.js  ui.js  tablas-oficiales.js  finance.js  recipes.js  menu.js
   tpv.js  operations.js  hr.js  idr.js  polish.js  app.js   ← en este orden
```

**Nunca editar `dist/` a mano** — se regenera. Editar `js/*.js` y `css/styles.css`, luego `bash build.sh`.

`dist/` está en `.gitignore` (no se commitea, pero sí se entrega al cliente).

### Los dos entregables

| Archivo | Qué es | Quién lo usa |
|---|---|---|
| `dist/index.html` | La app de gestión completa (~3,6 MB, autocontenida) | El hostelero y su personal |
| `dist/reservagastrogoan.html` | Web pública de reservas y pedidos | **Clientes finales del restaurante** |
| `generador-licencias.html` | Emite códigos de licencia | **Solo el dueño de GastroGoan — PRIVADO, nunca publicar** |

---

## Licencias y acceso

**La identidad del dueño y la licencia de un negocio son cosas separadas.** El cliente compra una **cuenta** (usuario + PIN) y, dentro de ella, va canjeando un **código de negocio** por cada local. Ambos se emiten con `generador-licencias.html` (requiere iniciar sesión como admin `gastrogoan@gmail.com` — sin eso ni la cuenta ni el código sirven).

Los dos pasos del generador son **independientes**: a un cliente que ya tiene cuenta y compra otro local se le genera **solo un código** (paso 2). El botón **"¿Ya tiene cuenta?"** consulta `ownerNames` para no equivocarse al vender.

### Cuenta de propietario (usuario + PIN)

- El nombre se **normaliza** con `ggOwnerUser()`: minúsculas, sin acentos ni espacios (`Casa Paco` → `casapaco`). Así nadie se queda fuera por escribirlo distinto.
- El generador **reserva el nombre** de forma atómica en `gastrogoan/ownerNames/{usuario}`; si ya existe propone `casapaco2`. La colisión se resuelve **al emitir**, no en la cara del cliente.
- ⚠️ **El PIN no se guarda en ningún sitio, ni hasheado.** Lo que se guarda es un nodo cuya **ruta** se deriva de usuario+PIN: `ggOwnerAuthKey()` → `gastrogoan/ownerAuth/{authKey}`. Entrar = leer esa ruta y ver si existe. Sin el PIN no se puede ni construir, y las reglas solo dan lectura a nivel de `$authKey` (nunca del padre), así que tampoco se puede listar para ir probando.
- De ese mismo nodo cuelga `businesses/{tenantId}` = la lista de negocios del dueño, que es lo que hace que aparezcan solos en cualquier dispositivo (`syncOwnerBusinessList()`).
- El login guarda `{user, authKey, pinHash}` en `gastrogoan_owner_login`. Solo la primera vez en cada dispositivo hace falta internet; después se valida contra `pinHash` en local.
- **Cambiar el PIN vale en todos los dispositivos** (`changeOwnerAccessPin`): como la ruta se deriva del PIN, cambiarlo **muda el nodo entero** a la ruta nueva, con la lista de negocios dentro. Se crea el nodo nuevo **antes** de borrar el viejo a propósito: si se corta a mitad, lo que queda es el PIN antiguo funcionando, nunca un cliente sin ningún PIN válido. Exige internet.
- ⚠️ **`ggOwnerId(user)` es el identificador ESTABLE del dueño** (solo del usuario, no del PIN) y es lo que se guarda en `codeClaims`. Usar el `authKey` ahí sería un error grave: al cambiar el PIN el dueño se quedaría bloqueado de su **propio** negocio con un "ese código ya está en uso en otra cuenta".

### Código de negocio

- 8 caracteres, registrado en `gastrogoan/issuedCodes`. **Ya no lleva contraseña**: se calculaba a partir del propio código con un algoritmo que viaja en el JS del cliente, así que no demostraba nada.
- `ggBizTenantId(code)` deriva el `tenantId`. `getPublicId()` deriva el id público (reservas) del tenantId.
- Canjear exige **internet**: `redeemBusinessCode()` devuelve `{lic, reason}` con `reason` ∈ `offline` | `unknown` | `claimed`.
- **Un código pertenece a un solo dueño**: se reserva de forma atómica en `gastrogoan/codeClaims/{code}`, guardando el `ggOwnerId`. El mismo dueño sí puede volver a canjear el suyo (reinstalación, o tras cambiar de PIN).
- **Revocación**: `checkLicenseRevocation()` lee `revoked-licenses.json` de GitHub. Es *fail-open* a propósito (sin internet no bloquea a nadie) y asíncrona, no bloquea el arranque.
- **No hay código maestro** (`GGGG` se quitó el 25/12 por orden del dueño: quien lo supiera se quedaba con la cuenta). Un PIN olvidado se recupera así y solo así: **propietario**, «¿Olvidaste tu PIN?» → enlace a su email (`ownerOlvidePin` → `ggEmailAlVolver`); **empleado**, se lo restablece el propietario (`resetEmployeePin`, a 1234).
- **El email de la cuenta** vive en `ownerLinked/{authKey}`=uid y `ownerByUid/{uid}`=authKey. Cambiar el PIN muda la cuenta de ruta y `ggEmailSeguirMudanza` intenta llevar el email detrás; con las reglas de hoy la nube lo rechaza y queda en `reconfirmar` (con `reglas/propuesta-plataforma-email.json` pegada, sigue solo). `ownerEmailEstado()` = `vinculado` | `sin` | `reconfirmar` | null; mientras falte, insiste en la campana, el selector y Mi Negocio (`ggVincularEmail`, que pide el PIN).
- ⚠️ **Los correos son un bien escaso**: el plan gratuito de Firebase deja 5 enlaces de acceso al DÍA para toda la plataforma. Nada de reenvíos automáticos; `ggEnlaceNoEnviado` distingue el cupo agotado.
- **Dueño sin email que olvida el PIN**: `ownerSinSalidaAyuda` le dice que escriba a GastroGoan; en el generador, carpeta del cliente → «🔑 Nuevo PIN» (`resetOwnerPinFor`) crea la cuenta nueva CON sus negocios y borra las anteriores que conozca. Si él había cambiado el PIN, la ruta vieja la borra su propio aparato al entrar con el nuevo (`ownerAbsorberCuentaAnterior`).

### Tablas oficiales por año (25/12)
- **Todo dato de boletín vive en `js/tablas-oficiales.js`**, en `TABLAS_OFICIALES[año]`: salario mínimo, tipos y bases de cotización, solidaridad, contrato corto, retención de nóminas, módulos y su reducción. Se lee con `tablaOficial(dato, año)` → `{v, de}` (`de` = año del que sale). Nunca una cifra oficial suelta en otro fichero ni una constante con el año en el nombre fuera de ahí.
- **Solo lo publicado, con fuente y código BOE en el comentario. Nada proyectado.** Lo que falta en un año usa el último y `avisoTablasTxt(grupo, año)` lo nombra. Procedimiento: `docs/TABLAS-OFICIALES.md`.
- **Cada cálculo recibe el AÑO del mes que calcula** (`calcularModulos(año)`, `ssTiposContrato(contrato, año)`, `retencionIrpfTrabajador(..., {año})`, `irpfDificil(año, trimestre)`, `pf130Tipo(año)`), no el del reloj: los meses de 2026 no pueden cambiar de cifra en enero.
- **Nóminas guardadas** (`GE.nominasAlDia`, al entrar en Económico y en la foto periódica): pasan solas a las tablas del año, dejan en `g.porAnio` los porcentajes del año anterior (los usan las horas extra de aquellos meses) y una foto en `fijosLog` con la fecha en que entra el cambio. No tocan meses cerrados ni porcentajes puestos a mano. Al cargar un dato más, subir `rev` del año.
- **Modelo 130 desde 2027**: 19 % o 20 % según las ventas de dos años antes: lo escrito en Mi Negocio (`DB.business.ventasPorAnio`), si no lo que tenga la app, si no 20 % y se dice. **2026** es especial (RDL 43/2026): difícil justificación 10 %/3.000 € y módulos 10 %, en los pagos fraccionados solo el 4.º trimestre.
- Prueba: `test/tablas-oficiales.mjs` (cifras hechas a mano).

### Freno a los intentos de PIN (25/12)

- ⚠️ **Todo campo que pida un PIN existente pasa por `pinProbar(o)`** (`core.js`, «FRENO A LOS INTENTOS DE PIN»), que comprueba, cuenta y pinta la espera. No compares un PIN por tu cuenta: `test/pin-freno.mjs` lee el código y da rojo si aparece un `<input type="password">` sin él. Cada campo declara un `PIN_CAMPO_*` (`campo`, `boton`, `ids`, `comprobar`).
- 5 fallos seguidos → 30 s; cada fallo más dobla (tope 5 min); acertar lo pone a cero. Vive en `localStorage` (`gastrogoan_pin_freno`), **por persona y aparato**, no viaja a la nube. Se guarda lo que QUEDA, no la hora de fin: cambiar el reloj no alarga la espera.
- «Sin internet» no cuenta como fallo (`neutro`). En los campos que aceptan el PIN propio o el del negocio, el fallo cuenta contra los dos y acertar el propio NO perdona los del negocio.
- `resetEmployeePin` quita la espera de esa persona en el aparato donde se restablece. Límite conocido: no frena a quien use las herramientas del navegador en ese aparato.

### Sesión

`getAccessSession()` → `{type: 'owner'|'employee', employeeId, area, ts}`.
⚠️ **El campo es `type`, NO `role`.** (Error cometido varias veces.)

- **Gestión (Gestión Económica y Mi Negocio) es exclusiva del propietario.** No hay PIN alternativo — se eliminó a propósito. Un empleado ve `denyGestionAccess()`.
- `requestBusinessPinAction(...)` es un mecanismo **distinto y vigente** para confirmar acciones sensibles (anular venta, borrar empleado…). No confundir con el PIN de Gestión eliminado.

#### Los seis modos de estar dentro

Propietario, empleado de cocina, empleado de cocina CON edición, y los mismos
tres de sala. **"Es repartidor" NO es un séptimo modo**: es una casilla de la
ficha que mete al empleado en el reparto automático de pedidos a domicilio, y
ve exactamente lo mismo que cualquier otro de sala.

Dos clases de CSS, y ahí está casi todo el lío:

| Clase | Quién la ve | Para qué |
|---|---|---|
| `.owner-only` | propietario **o** empleado con `canUnlockEdit` | turnos y stock **de su área** |
| `.owner-strict` | **solo** propietario de verdad | todo lo que toca a OTRO compañero: su ficha, su PIN, sus vacaciones |

⚠️ **Decisión tomada (1/09), no volver a replantearla:** un jefe de cocina o
de sala con edición **gestiona turnos, no personal**. En Personal solo ve su
propia tarjeta (ahí están el teléfono, el email y el PIN de los compañeros);
en Día y Semana ve al equipo entero y sí puede tocar sus turnos. Visto desde
fuera parece incoherente —y por eso hay una nota en Personal que lo explica—,
pero es lo que el dueño quiere.

⚠️ **Un permiso que se niega EN SILENCIO se lee como una app rota.**
`saveEmployee` hacía `return` a secas: se rellenaba el formulario, se pulsaba
Guardar y no pasaba nada. El dueño lo contó como "no me deja editar los
empleados" — no era que no le dejara, era que no se lo explicaba. Cualquier
guard nuevo que pueda alcanzarse desde algo VISIBLE tiene que avisar y decir
qué sí se puede hacer. Los guards de segunda barrera (botón ya oculto, solo
alcanzables desde la consola) sí pueden callar.

Todo esto lo fija `test/permisos.mjs`, que recorre los seis modos. Las otras
34 pruebas corren como propietario, o sea en el único modo donde ningún
permiso puede fallar.

### Varios negocios en un dispositivo (slots)

- Cada negocio = un *slot* con su propia IndexedDB (`slotIdbName(id)`) y su propia licencia (`slotLicenseKey(id)`).
- `DB` y `DB.license` reflejan **solo el slot activo**.
- Una cuenta recién creada **no tiene ningún negocio**: `ownerHasAnyBusiness()` es false y el selector se pinta vacío, con un botón de canjear (`redeemFirstBusiness()`), que canjea dentro del hueco que ya existe en vez de crear otro al lado.
- **Diseño previsto**: entras con tu cuenta, canjeas tu primer negocio y **desde el botón "Negocios" añades los demás**:
  - `addNewBusiness()` → "Nuevo independiente": negocio aparte, vacío, con su propia nube.
  - `addSucursal(parentId)` → "Abrir sucursal": copia carta/recetas/ingredientes/proveedores/protocolos del padre; **no** copia mesas, empleados ni datos operativos; **hereda la nube del padre**.
  - Ambos requieren **otra licencia** (otra venta).

### Hash de PIN/contraseña

`hashPin(pin, salt)` → formato `H2:` con **8.000 rondas** (encarece la fuerza bruta).
`pinMatchesHash(pin, hash, salt)` verifica **tanto `H2:` como el antiguo `H:`** (compatibilidad — no romper el acceso de negocios ya activos).
⚠️ La sal depende de qué se valida: para el PIN de un **empleado** es el **código de su negocio** (al validar uno de *otro* negocio hay que pasar el código de ESE negocio); para el PIN local del **propietario** es su **nombre de usuario**.

#### Hash H3 (PBKDF2-SHA256, 25/11, hallazgo 4 de la auditoría de seguridad) — `test/pin-h3.mjs`

`H2` (FNV-1a de 32 bits × 8.000) se rompe en milisegundos. `H3` = `H3:<iteraciones>:<sal>:<hash>`, PBKDF2-SHA256 de WebCrypto con sal ALEATORIA por hash y el contexto (código del negocio o usuario) mezclado; las iteraciones (`PIN_H3_ITER`, 210.000) viajan dentro del hash, así que subirlas no rompe lo guardado. Primitivas en js/core.js junto a `hashPin`: `hashPinH3`, `pinH3Coincide`, `pinH3Mejorar`, `pinH3Anotar`, `pinCoincideAsync`.
- ⚠️ **`ggOwnerAuthKey`/`authKey` NO se toca**: es la RUTA de la cuenta en la nube; cambiar su derivación dejaría fuera a todos los dueños. H3 solo refuerza los hashes que se COMPARAN: `pinHash` local del dueño, `pin` de cada empleado y `pin` del negocio.
- **Migración perezosa y compatible.** El H3 va en un campo APARTE (`pin3`+`pin3De` junto a `pin`; `pinHash3`+`pinHash3De` junto a `pinHash`) y el H2 **se queda**: un aparato con la versión vieja (los hashes de empleados viajan por la nube) sigue entrando. Se calcula al validar con éxito un PIN con hash `H:`/`H2:`; si hay H3 **vigente** decide solo él; sin WebCrypto o sin H3, camino de siempre.
- ⚠️ **`pin3De` = el H2 con el que nació el H3.** Si un aparato viejo cambia el PIN (escribe `pin` nuevo y no toca `pin3`), `pin3De !== pin` y ese H3 se IGNORA (si no, valdría el PIN antiguo y se rechazaría el nuevo). Cambiar un PIN en esta versión escribe los dos (`pinH3Anotar`); resetear a 1234 borra el H3.
- Validaciones que ya prefieren H3 (async): acceso del dueño (`verifyOwnerLoginAsync`), acceso de empleado (`findEmployeeMatchAsync`), PIN del negocio (`pinDeNegocioCoincideAsync`: acciones sensibles, edición de fichajes), fichar/área/«Mi puesto» (`pinMatchesEmployeeOrBusinessAsync`). Las versiones síncronas se conservan.
- ⚠️ **Sitios que SIGUEN siendo síncronos y solo conocen H2** (barreras internas de segunda línea, reciben un PIN ya validado por el modal): `accionSensibleAutorizada` (js/tpv.js; llamada desde las `really*` de finance, hr, operations y tpv), `pinMatchesEmployeeOrBusiness`, `verifyOwnerLogin`, `findEmployeeMatch`, `pinDeNegocioCoincide` (también en el «¿mismo PIN?» de `changeOwnerPin`). Son el bloqueo para retirar el H2.
- **Retirar el H2 (NO hecho; hace falta una versión posterior):** (1) pasar a async o a «PIN ya validado por el modal» los sitios síncronos de arriba; (2) que ≥ 60 días después de publicar H3 los aparatos activos ya lo tengan (el service worker actualiza solo, pero hay que poder MEDIRLO: un indicador en Mi Negocio con cuántos empleados tienen `pin3` vigente, y una bandera de negocio `pinSoloH3` que fija el propietario cuando todos lo tienen); (3) con la bandera, los PIN NUEVOS se guardan solo como H3 y los antiguos pierden su H2 cuando su H3 es vigente. Mientras tanto, **quien lea la nube sigue pudiendo romper el H2**: H3 mejora la verificación y el destino, pero la ganancia real al descubierto llega con el paso 3.
- **Aviso de PIN corto** (`avisoPinCorto`, js/finance.js, id `pinCorto`): el PIN del dueño no se guarda, así que su longitud solo se conoce al teclearlo; `ownerPinCortoAnotar` lo apunta por aparato (`gastrogoan_owner_pin_corto`). Informativo, `ocultable` (el «Visto» lo apaga en ese aparato), solo propietario, con «Ver» → «Cambiar contraseña».

---

## Reglas de Firebase (proyecto `plataforma-gastrogoan`)

Publicadas y verificadas con una reserva real. Copia de referencia en `database.rules.propuesta.json`.

- `issuedCodes/$code`: lectura por cualquiera autenticado, escritura **solo** `gastrogoan@gmail.com`.
- `ownerNames/$user`: igual — la reserva de nombres solo la escribe el generador.
- `ownerAuth/$authKey`: lectura solo **a nivel de `$authKey`** (nunca del padre: si no, se podría listar y probar). El cliente puede crear un nodo **solo en una ruta libre** y borrar uno existente — es lo que permite mudar la cuenta al cambiar el PIN — y se le exige que el `user` sea un nombre ya vendido (existe en `ownerNames`), para que nadie llene la base de cuentas inventadas.
- `codeClaims/$code`: cualquiera autenticado puede reservarlo **si está libre** (`!data.exists()`); solo el admin puede liberarlo.
- `public/$publicId/requests/$id`: exige `type` (`reserva`|`pedido`|`nps_response`) y `createdAt`; no se puede sobrescribir una existente.
- `public/$publicId/aforoHold` y `pedidosHold`: solo números 0–500 (impide manipular el aforo saltándose la app).

⚠️ Los campos reales de una solicitud son **`type` y `createdAt`** (en inglés), no `tipo`/`creadoEn`.

**Limitación conocida y documentada** (ver `ANALISIS_GENERAL.md`, Bloque 8): `tenants/$tenantId` solo exige `auth != null`, así que el código de licencia funciona como contraseña permanente no revocable de los datos de ese negocio. Resolverlo requiere una Cloud Function + custom claims y el plan Blaze. **Decisión tomada: no hacerlo por ahora**, riesgo bajo.

---

## Convenciones de trabajo

- **⚠️ NORMA OBLIGATORIA (dicha por el dueño el 31/12): PRIMERO SE PIENSA Y SE LE ENSEÑA, Y SOLO CON SU OK SE HACE.** Ante cualquier encargo: se analiza, se le escribe en el chat qué se haría, qué se quita, qué se añade y por qué (corto, con un argumento en contra), y se espera su visto bueno. Sin su ok no se toca nada: ni código, ni se sube. Mirar y leer para poder proponer sí se puede. Con su ok, se hace entero, probado y publicado, sin volver a preguntar por cada detalle.
- **NORMA DE LA CABEZA DEL CLIENTE (dicha por el dueño el 24/12, para la web y todo lo que venda): primero que nos ENTIENDA, después que nos quiera COMPRAR.** Antes de diseñar nada se escribe, en orden, qué se está preguntando el cliente (¿qué es?, ¿es para mí?, ¿qué pasa si digo que sí?, ¿qué gano?, ¿cuánto cuesta?, ¿y si no funciona?, ¿qué hago ahora?) y cada pantalla contesta UNA. Se le habla de tú, narrando lo que le va a pasar a él, en orden de calendario. Ninguna metáfora va antes de la explicación directa. Y si hace falta una foto o un objeto, **se le pide al dueño con el texto listo para ChatGPT**: prefiere crearlo bien a que se haga mal.
- **NORMA DE LA INTERFAZ DE EL PASE (dicha por el dueño el 31/12, «no quiero tenerlo que repetir»): lenguaje visual de Kosno aplicado a GastroGoan, minimalista y perfeccionista.** Negro casi puro (`#050505`), tinta hueso, botones de píldora con filo fino que se invierten al pasar, pestañas en mayúsculas con su número en color, línea corta y rótulo sobre el titular, titular grande en dos tonos (tinta y gris). De GastroGoan: la letra (Schibsted Grotesk), el logotipo «gastrogoan.» y el verde claro `#a5c4ac` donde Kosno pone el dorado. Antes de enseñar una pantalla se mira en ordenador, tablet y móvil y se corrige; se hace SOLO lo que él pide en cada paso. No repetir los fallos de Kosno: gris pequeño que no se lee, cabecera que pisa el texto. El código y el método no van a este repositorio (es público).
- **NORMA DE LAS CARTAS DE EL PASE (dicha por el dueño el 1/01/2027): cada carta abre con su OBJETIVO**, lo primero que se lee y en una frase con verbo: qué se consigue con ella. Debajo, con qué se sale y cómo se comprueba. Vale para las que ya están y para las que vengan. Un punto que no empuje el objetivo de su carta, sobra.
- **NORMA DE LA APLICACIÓN EN EL PASE (dicha por el dueño el 1/01/2027): «no solo se quede en letra, sino en qué hacemos con la información que tenemos; eso es lo más importante».** Cada punto de cada carta termina en algo que se puede hacer: qué se hace según lo que haya salido (con quién y cuándo), el texto o la pieza ya lista para usar con los datos del negocio, y a dónde va ese dato después. Lo que no quepa en los 30 días pasa al mantenimiento, no se pierde. Vale para las que ya están y para las que vengan. Y a él no se le discute una carta por larga ni por el número de puntos.
- **NORMA DEL PANEL DE ADMIN (dicha por el dueño el 12/11): todo lo que se trabaje del panel de admin va en `admin.gastrogoan.com`, que es donde está todo.** Nada de dejarlo en un fichero suelto que no se publica. Qué fichero edita cada parte: licencias, altas y cobros → `generador-licencias.html` (se publica como `app.html`); portada del panel y Plan 360° → `admin-panel/index.html` y `admin-panel/plan360.html`. Después de CUALQUIER cambio: `bash deploy/actualizar.sh`, commit y merge a `main`, y decirle al dueño qué ver y en qué sección. Un cambio de admin no está hecho hasta que se ve en el dominio.
- **Idioma**: todo en español — mensajes de commit, comentarios de código, conversación.
- **Comentarios**: explican **por qué**, no qué. Suelen documentar el bug que motivó el código.
- **i18n**: 3 idiomas (`es`, `ca`, `en`) en `js/i18n.js`. Toda cadena nueva va en los tres. `t('clave')` para UI, `gl({es,ca,en})` para prosa larga.
  Tres cosas que la auditoría del 1/09 dejó claras y conviene no volver a
  descubrir:
  - **Un dato guardado no se traduce; se traduce al mostrarlo.** El valor
    que va a la base es SIEMPRE el nombre en castellano (clave estable con
    la que se agrupa y se ordena) y se pinta con un `…Label()`:
    `allergenLabel`, `ingredientCategoryLabel`, `businessTypeLabel`.
  - **La excepción son los 275 artículos del catálogo de materia prima.**
    Ahí se traduce en la SIEMBRA (`buildBaseIngredientsSeed`), no al pintar,
    porque el nombre del ingrediente es dato editable del negocio: en cuanto
    lo renombran es suyo, y el albarán del proveedor tiene que salir en el
    idioma en que el hostelero lo lee. Efecto conocido: un negocio creado en
    castellano que después cambia a inglés conserva su catálogo en
    castellano — que es lo correcto, porque a esas alturas ya lo ha tocado.
  - **Las fechas no se escriben a mano.** `localeActual()` (js/i18n.js) da el
    locale del idioma activo. Había quince `toLocaleDateString('es-ES')`
    sueltos, y por eso la semana de Horarios decía "31 ago – 6 sept" con la
    app en inglés. Ninguna prueba lo veía: `idiomas.mjs` mide la CAJA (que el
    texto no se desborde), no el IDIOMA.
- **Escapado**: `escapeHtml()` en **todo** dato de usuario que entre en HTML. Verificado sin huecos.
- **Objetivo táctil mínimo**: 44×44 px. Ojo con dos trampas ya pisadas:
  las reglas de pantallas MÁS pequeñas encogían los botones aún más
  (34-36 px), y varios tamaños estaban escritos a mano en el HTML, donde
  ninguna regla de CSS los alcanza.
- **En un móvil tiene que verse igual de bien que en un PC** (13/09). El
  dueño lo dijo así: *"lo que deba estar en una misma fila que esté, y si
  debe saltar que se vea bien; nada cortado ni fuera de lugar"*. Cinco
  reglas, y las cinco salieron de fallos reales:
  - **Se prueba en CINCO anchos: 320, 360, 390, 412 y 430.** El 360 es el
    más común en Android y **no se probaba** — por ahí se coló todo. Lo mide
    `test/movil.mjs`, con datos de un negocio lleno (con cuatro filas cabe
    cualquier cosa) y también **con los modales abiertos**, que es donde se
    escribe y lo que ninguna auditoría miraba.
  - **Una palabra NUNCA se parte**, y N palabras no deberían necesitar más
    de N renglones. "Hamburguesas" salía en tres líneas dentro de 40 px.
  - **Nada de letra por debajo de 11 px.** Y los tamaños no se escriben a
    mano: para eso está `.txt-xs`. Había 36 `style="font-size:10.5px"`
    sueltos en el JS, donde ninguna regla de CSS los alcanzaba — la misma
    trampa de los objetivos táctiles, dos líneas más arriba.
  - **Las tiras de pestañas envuelven, no se arrastran.** Siete pestañas en
    Gestión Económica no caben en 360 px: envolviendo se ven todas; con
    scroll horizontal, la fila se queda cortada a media palabra y nadie
    descubre que existe CAPEX.
  - **Las reglas de móvil van TODAS juntas** al final de `css/styles.css`,
    no como excepción metida en cada pantalla. Arreglar la causa arregla
    veinte pantallas, y la pantalla que se escriba mañana nace bien.

  ⚠️ Al medir líneas de texto, se cuentan con un `Range` sobre el nodo
  (`getClientRects()` da un rectángulo por línea). Dividir la altura del
  elemento entre su `line-height` cuenta el PADDING: un botón de 44 px
  "tenía" tres líneas siempre, y la primera versión de la prueba dio
  doscientos falsos positivos.
- **NORMA DE ESPACIOS MUERTOS (dicha por el dueño el 7/11)**: en toda la app
  sobraban huecos. Antes de dar una pantalla por buena, mirar si hay una fila
  que lleva SOLA un botón (o un título, o una cifra) con todo el ancho vacío
  al lado, columnas que dejan un vacío entre dos controles, o tarjetas
  estiradas hasta la altura de la vecina. Se arregla así, por este orden:
  1) **subir la acción a una fila que ya existe** (el «Nueva carta» a la fila
  de las pestañas; el «Nueva sección» a la del buscador), 2) dejar que el
  campo importante crezca y ocupe el hueco (el nombre de la carta), 3) agrupar
  en rejilla lo que es del mismo tipo. No vale arreglarlo achicando el
  contenido ni quitando aire por los cuatro lados (la norma de aire del TPV
  sigue mandando): se quita el HUECO, no el respiro. Hecho en Oferta
  (cartas y menús, lista y editor). Al rediseñar otra pantalla, pasar esta
  revisión antes de capturarla.
- **Contraste mínimo del texto**: 4,5:1 (3:1 si es grande). `--muted` es el
  gris de TODO el texto secundario y aparece 150+ veces por pantalla: si se
  toca, comprobar contra los cuatro fondos de la app (blanco, `#FAF8F4`,
  `#F1EFE9`, `#F4F4F4`). Lo verifica `test/contraste.mjs`.

### Un linter por fichero NO entiende esta app (probado el 16/09)

Se probó **anti-slop** (reglas de Oxlint). **No se adopta, y no por pereza:**

- **752 de sus 1.017 avisos eran falsos.** Dice que `localeActual`, `gl`,
  `setLang`… "no se usan nunca". Y es normal: `build.sh` **concatena los once
  ficheros** dentro de un solo HTML, así que cualquier función declarada en
  `i18n.js` y usada en `app.js` le parece muerta. Un linter que mira fichero
  a fichero se equivoca con esta arquitectura por definición.
- **247 avisos eran la regla `no-runtime-typeof`**, que pide no usar `typeof`
  y "parsear en la frontera de entrada". Es doctrina de código tipado; aquí,
  con IndexedDB y JSON fusionado desde la nube, `typeof x === 'string'` es la
  comprobación correcta y necesaria.
- **Los 3 avisos de `<\/script>` son un ERROR del linter.** Pide quitar la
  barra invertida de `<\/script>` dentro de las plantillas que generan las
  ventanas de impresión. Si se quita, `</script>` **cierra el script de
  fuera** y revienta la impresión. El aviso automático pedía romper la app.
- **`oxlint` además no se puede instalar aquí**: arrastra `vite-plus →
  vitest → webdriverio`, que exige `puppeteer-core <= 24.x`, y el repositorio
  necesita la 25.x para las 84 pruebas de navegador.

De las 1.017, **una sola era de verdad**: `[...DB.sales.filter(...)]` en
`tpv.js` copiaba dos veces el mismo array. Corregida.

⚠️ La moraleja no es "los linters no sirven": es que **aquí un aviso
automático hay que comprobarlo antes de hacerle caso**, y arreglar 1.017 de
golpe habría roto la impresión de tickets sin que ninguna prueba lo viera.

### El plugin de diseño MEJORA lo que hay, no lo cambia

`.claude/settings.json` carga **ui-ux-pro-max** (paletas, tipografías,
jerarquía) en cualquier sesión de este repositorio. Está para afinar, no para
rediseñar:

> ⚠️ **El sistema de diseño de GastroGoan manda siempre.** Los cuatro fondos,
> `--muted` y su contraste, los 44×44 px de objetivo táctil, `.txt-xs` y las
> reglas de móvil al final del CSS son decisiones tomadas, casi todas a raíz
> de un fallo real. Si el plugin propone otra paleta, otros tamaños o mover
> las reglas de sitio, **gana lo que ya existe**.

El motivo no es gusto: `test/contraste.mjs`, `test/movil.mjs` y
`test/visual-audit.mjs` miden precisamente eso. Una sugerencia aceptada a la
ligera tumba la batería y cuesta media tarde entender por qué.

---

## Libro de marca (Plan 360º) — tarea pendiente de repetir por negocio

**Cuando el dueño diga "hazme el libro de marca de [negocio]", es ESTO:**
él pasa las respuestas del Cuestionario en profundidad (botón "Ver /
copiar todo" del panel del coach, más fotos si las hay) → Claude rellena la
plantilla con respuestas y **conclusiones** (sin preguntas) → entrega un PDF
→ el coach lo sube en Recursos → Libro de marca → "Subir PDF" (máx. 15 MB) y
lo envía. Sin PDF subido, el negocio no ve nada.

Todo está en `tools/libro-marca/` (léase su README antes de empezar):
`generar.mjs` hace la plantilla de 39 páginas y **aborta si alguna de las
323 preguntas del cuestionario no tiene sitio** (`cobertura.mjs`). Eso lo
exigió el dueño: tiene que entrar TODO, con más espacio para lo importante
(páginas de diseño) y lo operativo en las fichas detalladas.

⚠️ Costó muchas vueltas llegar aquí. Lo que el dueño rechazó, para no
repetirlo: un resumen que se salte cosas, la lista plana de pregunta +
respuesta, un editor tipo Word, y cualquier diseño que "huela a IA"
(tipografías inventadas, tarjetas con borde de color, chips por todas
partes). Tipografía y paleta: siempre las de GastroGoan.

## Plan 360°: lo escriben DOS, contra una nube que borra lo vacío (28/09)

Auditoría completa del 28/09 (panel del coach + app del negocio): 37 fallos,
casi todos de dos causas. Conviene tenerlas presentes al tocar cualquier cosa
del Plan 360:

- **Firebase no guarda `[]`, `{}` ni `null`.** Un día de trabajo sin tareas
  volvía de la nube SIN `tasks` y la pantalla entera se quedaba en blanco (en
  la app y en el panel). Se reponen al llegar: `plan360RepararVacios`
  (js/core.js, también en `applyRemoteBlock('business')`) y
  `plan360RepararVaciosCoach` (panel).
- **El bloque `business` lo escriben el coach y el negocio.**
  - La app lo fusiona **a tres bandas** (`fusion3`, contra
    `lastSyncedSnapshot.business`): lo que el negocio cambió sin subir se
    queda, lo del coach entra, y si los dos tocaron el mismo dato gana la nube.
  - El panel guarda con `update()` **solo las claves `plan360*`**, nunca el
    negocio entero con `set()`.
  - El panel reconoce su propio eco con `plan360Huella` (compara como lo
    devuelve Firebase, sin lo vacío). Sin eso, cada guardado parecía un cambio
    de fuera y te sacaba al calendario. Si el negocio cambia algo mientras el
    coach edita, sale un aviso, no un redibujado.
- **El PDF del Libro de marca vive en `db/plan360LibroPdf`**, no dentro de
  `business` (viajaba entero con cada cambio y, pasado ~7 MB, Firebase
  rechazaba TODOS los guardados). Tope: 7 MB.
- Tareas por **id**, no por posición. Claves de Firebase sin `. # $ / [ ]`
  (`plan360ClaveFirebase`). Nada de `blob:` en lo que se guarda.
- Prueba permanente: `test/plan360.mjs`.

⚠️ **Las reglas de Firebase no admiten claves `"//"`.** Desde el 14/09 las
tres copias llevaban comentarios así y el emulador oficial las rechazaba
(«Expected '{'»), así que la batería del emulador no arrancaba. Las
explicaciones están ahora en `reglas/NOTAS.md`.

## Mantenimiento: el mes del gestor, después del Plan 360 (29/09)

Servicio de 75 € + IVA al mes (precio fijado el 6/10; el Plan 360, 950 € + IVA): un mes tipo de cuatro lunes (1º y 3º por WhatsApp, 2º
y 4º por videollamada) donde el coach va soltando **entregas suyas** y
**tareas para el negocio**. Las tareas son el plus: el hostelero ve que hay
alguien encima.

- Vive en `plan360Mant.meses['AAAA-MM'].semanas.sN.items[id]`. **Todo
  objetos con clave, nunca listas** (la fusión a tres bandas no se pisa por
  posición) y semanas `s1…s5` (Firebase convierte `{"1":…}` en lista).
- Catálogo de ~200 actividades con icono en `MANT_GADGETS`
  (admin-panel/plan360.html). ⚠️ Sus iconos se pintan en la app como DATO:
  por eso `tools/recortar-iconos.py` rastrea también ese fichero. Escribir
  siempre el nombre entero (`'ti-glass'`), nunca armado.
- `meses` de cada actividad = cuándo se sugiere en «Este mes toca».
- El negocio marca sus tareas, contesta en cada una (`respuesta`) y ve «Lo
  que llevamos juntos». Las tareas de la semana salen en el Panel de Control.
- «Mi semana» (lista de clientes del panel) lee SOLO `plan360Mant` de cada
  nube y se desconecta (`goOffline`) al terminar.
- La plantilla del coach está en `gastrogoan/coachConfig` de la plataforma
  (solo admin). ⚠️ Necesita las reglas nuevas publicadas; sin ellas se
  guarda solo en el navegador y lo avisa.

### Plan 360 y mantenimiento, separados (6/10)

Son dos servicios distintos y el panel los trata así:
- **Servicio activo** de cada cliente: `p360Fase(b)` → `360` | `mant` |
  `piensa` | `fin`. Manda `plan360Servicio.fase` si existe (lo fija el coach
  con el selector, o la app al aceptar el mantenimiento en el cierre); si no,
  se deduce de la fecha de inicio, la respuesta del cierre y si hay meses.
- El cliente se abre en su servicio activo, con dos pestañas arriba.
- **«Mi agenda»** (antes «Mi semana»): lunes a domingo con los dos servicios
  (días presenciales, reuniones, cierre del día 28, lunes de mantenimiento,
  entregas, «volver a hablar») y la lista de clientes agrupada por servicio.
  Lee solo seis claves `plan360*` de cada nube, nunca el negocio entero.
- Cada mes de mantenimiento tiene **objetivo** (`mes.objetivo`) y **cierre**
  (`mes.cierre = {bien, mal, siguiente, objetivo, ts}`); el siguiente pasa
  solo a ser el objetivo del mes que viene. El negocio ve los dos en su app.
- La agenda pinta HOY lo que no puede depender de la memoria: mes de
  mantenimiento sin preparar, mes anterior sin cerrar, Plan 360 terminado
  sin respuesta y «volver a hablar» vencido. Una fase fijada a mano cede si
  el negocio contesta después (`respondidoEn`) o si es «360» pasado el día 28.
- El cierre compara el Día 1 con el último mes COMPLETO, nunca el mes en curso.
- **Cuota, renovación y baja** (7/10) en `plan360Servicio`: `cobros['AAAA-MM']
  = {ts, importe}`, `cuota` (75 por defecto), `mantHasta` y `baja`. La agenda
  avisa de la cuota sin cobrar desde el día 5 y de la renovación, y suma lo
  cobrado y lo pendiente del mes. La app solo FUSIONA en `plan360Servicio`.
- ⚠️ **El coach sube `plan360Mant` por diferencias, elemento a elemento**
  (`mantDiferencias` contra `mantBase`, lo último leído o subido). Mandarlo
  entero borraba el tick o la respuesta que el negocio pusiera entre medias.
- Prueba: `test/plan360-fases.mjs`.

### Números del negocio para el coach (6/10)

- La app calcula cada mes un resumen pequeño (`plan360KpisMes`, js/finance.js)
  con las MISMAS funciones que su Cuenta de Resultados y lo deja en
  `business.plan360Kpis` = `{meses:{'AAAA-MM':…}, dia1:{…}, ts}`: ventas,
  tickets, ticket medio, food cost, personal, resultado, punto de
  equilibrio, canales, mermas, NPS y tres alertas (subida de proveedor,
  plato con peor food cost, día más flojo). Solo si el negocio está en el
  Plan 360 o en mantenimiento, cada 10 min como mucho y sin guardar si no
  cambia nada. `dia1` (mes anterior al inicio) se guarda una vez.
- ⚠️ `plan360Kpis` lo escribe SOLO la app: el panel lo excluye de
  `esClavePlan360` para no devolver una copia vieja ni tomarlo por un
  cambio del negocio.
- Panel: informe del mes en Mantenimiento (frente al mes anterior y al de
  hace un año, alertas, «Copiar para WhatsApp», «Añadir como Reporte del
  mes»), cierre «Día 1 → hoy» con botón para pasarlo a los KPIs del cierre,
  y en «Mi semana» las cifras de cada cliente y el aviso «llámale» si lleva
  14 días sin marcar tareas. App: marcador «En números» con lo ganado en
  euros al mes.
- Prueba: `test/kpis-coach.mjs`.

## Pagos online: solo Stripe (desde el 30/09)

**Redsys se quitó entero.** Su aviso de «pagado» dependía de cómo configurara
el banco cada TPV, con el comercio de pruebas genérico no llegaba nunca, y hay
un problema conocido entre los avisos de Redsys y Cloudflare. Decisión del
dueño: solo Stripe. No volver a replantearlo sin un motivo nuevo.

- **Stripe Connect (Accounts v2, panel completo, comisiones a su cargo), cobro
  directo**. ⚠️ Las cuentas se crean con la API **v2** (`/v2/core/accounts`):
  Stripe rechaza la v1 en integraciones nuevas y no se puede reactivar. Cada restaurante
  conecta SU cuenta («Conectar con Stripe», Mi Negocio); el dinero es suyo y
  la comisión la paga él. A GastroGoan no le cuesta nada.
- El Worker (`worker/pagos-worker.js`, ver su README) **se publica pegándolo a
  mano en Cloudflare**: tocar el fichero no cambia nada hasta entonces. Solo
  guarda qué cuenta de Stripe es de qué negocio (`private/{publicId}/stripe`).
- **Los precios de la web pública los pone el negocio, no el navegador**
  (`revisarPreciosPedidoPublico`, `senalReservaPropia`): antes llegaba una
  hamburguesa a 0,01 € y se cobraba 0,01 €, también en efectivo.
- **Pagar de menos no confirma nada** (`aplicarPagoConfirmado`).
- **La confirmación se PREGUNTA** (`comprobarPagosTarjeta`): el Worker la deja,
  tras verificar la firma de Stripe, en `gastrogoan/pagos/{publicId}/{ref}` y la
  app pregunta por REST mientras tenga cobros a medias. ⚠️ El buzón de cada
  negocio NO acepta `pago_confirmado` a propósito: si lo aceptara, cualquier
  comensal se declararía pagado desde la consola.
- Al volver de pagar, el cliente cae en el seguimiento de su pedido o en
  «Gestionar mi reserva».
- ⚠️ Necesita las reglas de la plataforma con `pagos` y `coachConfig`.

Pruebas: `test/pagos-worker.mjs` y `test/pagos-app.mjs`.

## La Cuenta de Resultados es la del gestor (motor fiscal, 5/10)

Lo que cambia según la forma del negocio (Mi Negocio → forma jurídica y
régimen) vive en el **motor fiscal** de `js/finance.js`, y lo usan la
Cuenta de Resultados, Tesorería y el Panel. Estructura del Plan General
Contable: cifra de negocios → aprovisionamientos → personal → otros gastos
→ EBITDA → amortización → resultado de explotación → intereses → antes de
impuestos → impuesto → resultado del ejercicio.

- **El impuesto va por AÑO**, no mes a mes: tipo efectivo del año ×
  beneficio acumulado, menos pérdidas de años anteriores (sociedad sin
  límite, persona física 4 años). Un mes puede salir con impuesto negativo:
  es lo provisionado de más que se devuelve.
- **Autónomo y CB: escala del IRPF por tramos** (`irpfActividad`), con el
  mínimo personal y el 5% de difícil justificación (máx. 2.000 €). Su
  "sueldo" (`gfEsRetribucionTitular`) **no es gasto**: sale debajo del
  resultado. La cuota de autónomos sí es gasto. En una sociedad, la nómina
  del administrador sí es gasto.
- **Inversiones: gasto = amortización + intereses**, nunca la cuota del
  préstamo (que es caja y va en Tesorería). Coeficientes de la tabla del IS
  o de la de estimación directa (`AMORT_TIPOS`); ≤300 € va entero a gasto.
- **Módulos**: el IVA y el IRPF salen de `calcularModulos`, no de lo vendido.
- **Pagos a cuenta en Tesorería**: 130 (20% acumulado), 131 (módulos), 202
  (18% del último IS, abril/octubre/diciembre).
- **Nóminas**: contrato indefinido/temporal pone la SS de 2026 (`SS_2026`,
  revisar cada enero: el MEI sube hasta 2029) y 14 pagas devengan ×14/12.
- Retenciones de gastos fijos: alquiler → 115; profesionales → 111.
- Envío a domicilio al 10% (accesorio de la comida). Señales: el IVA se
  devenga al cobrarlas (`geAjustarSenalesIva`).

- **Enviar al gestor** (botón Exportar, desde el 5/10): paquete por periodo
  (mes, trimestre, año o fechas) → un ZIP con un Excel real
  (`construirXlsx`, js/core.js; una hoja por libro, cifras como números),
  los mismos libros en `csv/`, las fotos de las facturas del periodo en
  `facturas/` (cada línea de recibidas cita su archivo) y un `LEEME.txt`.
  Emitidas con columnas de libro registro: F2 (tickets en asiento resumen
  por día, serie y TIPO), F1 (factura completa con cliente), R5
  (rectificativa en su fecha). "Enviar" usa Web Share con el ZIP adjunto;
  si no se puede, descarga + mailto. Prueba: `test/paquete-gestor.mjs`.
- **Libros sueltos** (anteriores, siguen dentro del paquete): libro de ingresos
  (asiento resumen por día y tipo), libro de gastos (con nº de factura y NIF
  del proveedor, que se recuerda por proveedor), bienes de inversión,
  resumen del año (303/390, 111/190, 115/180, pagos a cuenta, 347) y
  registro de jornada del mes. ⚠️ La app NO es una gestoría: ordena los
  datos de forma objetiva; presentar lo hace el gestor.
- **Registro de jornada**: borrar un empleado ya NO borra sus fichajes (4
  años, art. 34.9 ET); un fichaje corregido guarda la hora original.
- **Web de reservas**: aviso de privacidad con responsable, NIF (si el dueño
  lo publica en Mi Negocio → `legalPublico`), base legal y AEPD.
- **Facturas (RD 1619/2012)**: TODO ticket es factura simplificada con
  número, en una serie POR APARATO (`serieDispositivo`, art. 6.2) para que
  dos tablets sin conexión nunca repitan: `T26K4P-000123` (ticket),
  `F…` (factura completa con nombre/NIF/domicilio del cliente, dice a qué
  ticket sustituye), `R…` (rectificativa al anular una venta cobrada). El
  NIF del negocio sale siempre en el ticket (obligatorio). VeriFactu lo
  hará una empresa externa en diciembre, encima de esta numeración.

- **Revisión de una gestoría (5/10)**, todo aplicado:
  - Anulación = rectificativa: la venta cuenta en su mes y la rectificativa
    resta en el suyo (`geAjustarAnulaciones`), nunca se reescribe un
    trimestre presentado.
  - Gasto fijo periódico: el GASTO se reparte, el IVA va entero al mes de la
    factura (`mesPago`, `gfPagaEnMes`). `fijosLog` guarda la foto de los
    gastos (`items`): libro de gastos y 347 usan la de ESE mes.
  - 347 con gastos fijos (proveedor + NIF) y clientes con factura completa.
    202: abril, octubre y diciembre.
  - Módulos: año que se mira; IVA de inversiones DESPUÉS de la cuota
    mínima.
  - Existencias (`DB.ge.existencias`, foto automática del stock o recuento
    a mano) → variación en la Cuenta de Resultados.
  - Plataformas: `isp` (factura desde la UE, inversión del sujeto pasivo) y
    `facturaReal` (no estimar la comisión).
  - Autónomo: simplificada/normal, reducción art. 32.2.3, deducción del 130.
    Sociedad sin tipo puesto → el legal; cooperativa 20%.
  - Obras según años de contrato, vehículo con IVA al 50%, tope 25.000 €.
  - Otros ingresos (subvención, máquinas, alquiler de espacio), autoconsumo
    del titular (merma «Consumo propio»), comidas del personal, vales regalo
    (univalente/polivalente) y renta atribuida de la CB (184).
  - Nómina con bases de cotización 2026 (Orden PJC/297/2026: máx. 5.101,20,
    mín. por grupo y jornada), solidaridad y contratos < 30 días (33,62 €).
    ⚠️ Revisar cada año con la Orden nueva.
  - Dividendos (sociedad): no son gasto; retención 19% → modelo 123.
  - Módulos: minoración por empleo POR TRAMOS (texto del BOE, fase 2.ª a),
    más 0,40 por incremento de plantilla.

- **Revisión de uso (5/10, noche)**: signo y color en TODOS los subtotales
  de la Cuenta de Resultados (un EBITDA negativo salía en positivo); sin
  gastos fijos en meses futuros ni antes del primer dato del negocio
  (`geMesConActividad`); aviso rojo si falta la forma jurídica y lista
  «Para que tus números salgan bien» (`renderChecklist`); botón «Mi sueldo
  (titular)»; mes de factura obligatorio en gastos no mensuales; calendario
  de pagos a Hacienda en Tesorería (`renderCalendarioFiscal`); «Inversiones»
  en vez de CAPEX.

Prueba: `test/auditoria-contable.mjs`, con las cuentas hechas a mano.

## Lo de la tanda del 7/10 (frente a la competencia: Alexia Rest y compañía)

- **Impresión sin Bluetooth**: modo Navegador/AirPrint (iframe con `@page`
  80/58 mm) por impresora y por aparato (localStorage); caída avisada si el
  Bluetooth falla. Tarjeta propia en Mi Negocio. Prueba `test/impresion.mjs`.
- **Leer factura con foto/PDF** (Gastos Variables, `lf.*`) y **factura dentro
  del pedido** (`pf.*`, `o.factura`): la IA del negocio lee, la app CUADRA
  (sumas, IVA, línea a línea contra el pedido) y nada se guarda sin revisión.
  Precios por `aplicarPrecioAlbaran` (historial y aviso). Lo recibido no se
  pisa: las diferencias se anotan. Pruebas `leer-facturas.mjs`, `factura-pedido.mjs`.
- **Carta por QR en la mesa** (`pedido_mesa`, `pago_mesa`, `mesaQr/{token}`):
  token por mesa rotable, precios de la carta propia, pago parcial no cierra.
  Desactivado por defecto. ⚠️ Necesita las reglas nuevas en la nube del
  negocio que lo active (y las de la plataforma). Prueba `qr-mesa.mjs`.
- **Visión global de mis negocios** (selector): lee los slots propios en solo
  lectura, sin cambiar el activo ni disparar guardados. `vision-global.mjs`.
- **Asistente de IA en Mi Negocio** (la clave sigue en localStorage, nunca en
  la nube), paso opcional en el alta y **«Pregúntale a tus números»**: la app
  calcula, el modelo solo explica. `preguntale.mjs`.
- ⚠️ Mi Negocio va en dos columnas: una tarjeta `mn-grid-full` o mal colocada
  deja huecos y tumba `revision-12-09.mjs`.

## Diseño (27/10): «Nórdico afinado» + «Comanda» — REVERTIDO el 28/10

⚠️ **El dueño pidió volver a la app original (la del 9/10).** El rediseño entero (iconos finos, menú lateral, movimiento, selector de idioma, `test/diseno-total.mjs`) vive en la rama `diseno-nordico-comanda`. Los cambios de diseño se harán a partir de ahora uno a uno, guiados por el dueño, y se publican cada 3-4. Lo de abajo describe lo que había en esa rama.


Elegidas entre cinco propuestas (https://claude.ai/artifact/N1GNS33J75CtqnTZ4WKBj1). Misma marca de siempre.
- **Nórdico afinado (toda la app)**: capa al final de `css/styles.css`, justo antes de las reglas de móvil:
  esquinas rectas, cifras y etiquetas en IBM Plex Mono (`--mono`), KPI en una sola franja (`:has(> .kpi)`),
  cabeceras de tabla en mono. Todo `font-family:monospace` suelto se sustituyó por `var(--mono)`.
- **Comanda (donde se sirve y lo impreso)**: en `#view-tpv` y `#view-comandascocina` las tarjetas son tique
  (borde dentado, separadores de puntos, títulos en mono mayúsculas); la cuenta de la web de reservas
  (`#cart-summary`) también. Impresos: tique/factura en IBM Plex Mono, informes (`printReportWindow`),
  vale regalo, QR de mesa y contrato con Schibsted Grotesk + mono; acento por defecto el oliva (antes un
  marrón que no era de la marca).
- **Segunda pasada, la radical (27/10 noche)** — la primera era tan sutil que no se veía. Ahora, también en
  `css/styles.css` (capa «SEGUNDA PASADA»): barra superior de TINTA con raya oliva; cada pantalla abre con
  título grande + subtítulo mono mayúsculas + raya gruesa de tinta; toda `.card`/tabla/KPI lleva raya de
  tinta arriba; botones con borde de tinta que se INVIERTEN al pasar; fichas del inicio y módulos que se
  invierten (tinta/crema); la venta del día del Panel es el titular (`.dash-hero`, mono 84 px); pestañas y
  títulos de ventana en mono mayúsculas. ⚠️ `innerText` respeta `text-transform`: una prueba que busque un
  título de ventana debe comparar en minúsculas (pasó con aviso-cancelar-pedido.mjs).
- **Iconos y selector de idioma (27/10)**: todos los iconos pasan por máscaras CSS de trazo fino (1,8; 1,1 en
  módulos/carpetas) generadas por `tools/generar-iconos-gg.py` → `css/iconos-gg.css` (build.sh lo mete tras el
  subconjunto de Tabler; un icono que no esté ahí sigue saliendo con la fuente). Los colores de JS/CSS/reservas se
  llevaron a la paleta de marca y los del personal salen de `EMPLOYEE_COLOR_CHOICES`. El idioma ya no son banderas:
  desplegable ES/CA/EN (`LANG_CODES`, `LANG_NAMES`; `toggleLangDd` en reservas). Paneles de admin con su capa compacta.
  Prueba permanente: `test/diseno-total.mjs`. ⚠️ `innerText` devuelve MAYÚSCULAS donde hay `text-transform`: comparar en minúsculas.
- Pendiente: la web comercial (`deploy/web/public`) y los PDF/Excel generados fuera de la app (libro de marca,
  documentos de venta), que ya usan la tipografía y la paleta de la marca.
- ⚠️ Un entorno nuevo necesita `pip install fonttools brotli` (el build recorta los iconos) y un enlace
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` al Chromium disponible para las pruebas.

## Rediseño pantalla a pantalla (29-30/10): cómo se hace y qué hay hecho

El dueño guía una pantalla cada vez. Hechas: **Comandas Cocina, Oferta Gastronómica, I+D, Proveedores, Mega Lista, Escandallo, Fichas Técnicas, Pedidos, Stock, Personal (con su Calendario), Distribución del Trabajo («Mi puesto»), Plan de Limpieza e I+D de Sala** — con eso, **la carpeta Cocina está entera con el diseño nuevo**.
La orden de fondo, dicha tras ver que se tocaba solo la pantalla principal: **cuando se rediseña una pantalla se
abre CADA botón, pestaña, modal y confirmación que cuelga de ella** (la prueba `test/subpantallas.mjs` lo exige).

- **Botones**: `btn btn-fino` (caja visible de 28 px, zona de toque de 40-44), `is-on` verde, `is-off` rojo, `is-lim` ámbar.
  Los hace solo `ggAfinarBotones` (js/ui.js) en cualquier vista listada en `GG_VISTAS_NUEVAS` y en los modales que
  llevan `ds-nuevo`: **al migrar una pantalla se añade su `view-…` a esa lista**. `openModal` pone `ds-nuevo` si la vista
  activa está en la lista o el HTML lleva `class="idr-modal"`. ⚠️ El botón fino pinta su caja con `::before`: una prueba
  de contraste debe leer el fondo de ahí (`contraste.mjs` ya lo hace).
- **Guarda de cambios sin guardar** (`ggRegistrarEditor`…): editores de carta y menú, y cualquier `navigate` los respeta.
- **NORMA DE MÓVIL: lo denso se pliega** (dicho por el dueño el 30/10). Una fila con nombre, precio, proveedor, IVA,
  alérgenos y botones es un muro de texto en 360 px: se ve **nombre y precio** y el resto cuelga de un toque.
  Marcado: la fila lleva `plegable` + `data-pl` único, lo escondido `pl-extra`, y un `pl-chev` (`ggTogglePlegable`,
  `ggSiPlegada`, `ggPlegableAbierta` en js/ui.js; el estado sobrevive a repintar). En PC todo sigue a la vista.
  Un estado que importa (agotado, raciones, falta el IVA) se ve aunque la fila esté plegada. **Hecho en**: Mega Lista y
  las filas de plato/opción de Oferta. **Descartado a propósito**: los tickets de Comandas (es lo que se opera y no
  debe costar un toque más), las tarjetas de Proveedores (ya son nombre + tres botones). Al rediseñar una pantalla
  nueva, plantearse esto antes de maquetarla. Prueba: `test/plegables.mjs`.
- **NORMA: editar y eliminar van dentro de un botón de tres puntos** (dicho por el dueño el 30/10). No se ponen dos
  botones sueltos en cada fila: `ggMenuAcciones([{icono, texto, fn, peligro, owner}])` (js/ui.js) pinta el «⋯» y
  `ggAbrirMenuAcciones` despliega UN menú flotante (fuera de la fila, para que ningún `overflow` lo recorte; se cierra con
  un toque fuera, Escape o scroll; flechas y Enter; 44 px por acción). `owner:true` esconde la acción a quien no puede
  editar, y si lo son todas desaparece el botón. Los demás botones de la fila (la `i` de la ficha, Disponible…) no se
  tocan. Hecho en Proveedores, Mega Lista, Oferta (cartas, menús, secciones, grupos, platos, opciones y sus extras), I+D
  (carpetas y trabajos) y las carpetas de Mega Lista/Stock/Escandallo/Fichas (`botonesDeCarpeta`). **Toda pantalla que se
  rediseñe lo lleva.** Prueba: `test/menu-acciones.mjs`.
- **Escandallo = una sola HOJA** (30/10): crear, ver y editar un plato es la MISMA pantalla (`esPintarHoja`, js/recipes.js).
  Antes un plato nuevo se montaba en un modal estrecho y el existente se veía en otra ficha: el dueño pidió la ancha
  como única. `openRecipeModal(id, forceBase)` conserva el nombre pero abre la hoja; los ids (`recipe-name`,
  `recipe-price-base`…) son los de siempre. Los números se recalculan al teclear (`esRecalcular`, solo toca textos, nunca
  repinta: el cursor no salta); un único «Guardar» (`saveRecipe()` devuelve true/false y se queda en la hoja, ya con id);
  sin guardar al salir → pregunta (`ggRegistrarEditor('escandallo')`). La lista son tarjetas (`es-plato`), no filas, y las
  carpetas reutilizan las de Mega Lista (`ml-carpeta`): **un nombre nunca se parte a media palabra** (`overflow-wrap:break-word`,
  columnas de mínimo 260 px). Ingredientes plegables en móvil. Prueba: `test/escandallo.mjs`.
- **Ficha técnica = un documento para cocinar** (30/10), en la misma pantalla donde se crea y se edita (como la hoja de
  Escandallo): `renderFichaModal` (conserva el nombre) pinta una página con foto y datos, **ingredientes a la izquierda
  (escalados por la «producción», que se guarda sola y no cuenta como cambio) y paso a paso a la derecha**. Cada paso lleva
  opcionalmente `min`, `temp` y `aviso` («ojo», el punto crítico) en `ficha.pasosDet`, **un array alineado con `pasos`**:
  `pasos` sigue siendo una lista de textos (I+D y lo antiguo la escriben así), así que quitar o mover un paso mueve los dos.
  Sin permiso de editar se ve como documento (sin campos). El impreso (`printFicha`) va a dos columnas con casillas para
  la mise en place y SIN iconos de fuente (la ventana de impresión no los carga). Prueba: `test/fichas.mjs`.
- **Selector de periodo común** (30/10): `ggPeriodoHtml({anio, mes, cb, datos, anual})` (js/ui.js) es un solo control
  «‹ octubre 2026 ▾ ›»: las flechas van de mes en mes y, al abrirlo, el año con sus doce meses y **cuántos registros hay
  en cada uno** (`datos` = {'AAAA-MM': n}), más «todo el año» (`mes` null) y «este mes». Quien lo usa guarda `anio` y `mes`
  y le pasa una función global `cb(anio, mes)` que repinta. Lo estrena el Historial de Pedidos; **es el que deben llevar
  Gestión Económica y el resto de pantallas con año y mes** (hoy aún usan las doce píldoras `month-pill`).
- **Pedidos** (30/10): «Realizar pedido» es una lista de la compra (`pc-art`: stock, precio y cantidad con − y +; filtros
  «bajo mínimo» y «con cantidad»; resumen en vivo con envío y avisos), ya NO hay modal (`openOrderModal` abre la pestaña).
  **«Sugerir por déficit»** (`sugerirPorDeficit`): falta = mínimo − stock − lo que ya viene de camino (pedidos ENVIADOS
  sin recibir, `pcEnCamino`), redondeado hacia arriba al envase (`packQty`), y avisa de cuántos sugiere, cuántos ya vienen
  y cuántos no tienen mínimo en Stock. Enviar por WhatsApp solo con móvil (`whatsappDeTelefono`), email con correo; sin
  datos de contacto el botón se desactiva y dice por qué; «Guardar borrador» e imprimir (hoja con casillas de recibido y
  SIN precios). Cada pedido es una hoja (`renderPedidoDetail`): estado en tres pasos, líneas con ✓/✗, precio de albarán y
  nota (plegables en móvil), control APPCC, albarán y factura. Prueba: `test/pedidos.mjs`.
- **Stock** (30/10): una fila = un producto (`stFilaHtml`, js/finance.js): nombre con su estado («Falta 3 L», «en camino», «sin mínimo»),
  cantidad con − / + y, plegados en móvil, el mínimo y el menú ⋯ (merma de ESE producto, su historial, Mega Lista / Escandallo, editar
  y borrar una elaboración manual). **El − / + no guarda en cada toque**: espera 0,7 s tras el último y guarda UNA vez (`stPend`),
  si no el Historial anotaba un ajuste por cada pulsación. Escribir la cantidad a mano guarda al momento (`stEscribir`) y anula lo
  pendiente. Arriba, un resumen de cuatro cifras (productos, elaboraciones, **bajo mínimo** —pulsarlo filtra— y valor del stock, solo
  propietario) y el número de alertas en cada pestaña. Las carpetas dicen cuántos están bajo mínimo y dentro lo que pide atención va
  primero. «Pedir lo que falta» solo sale con alertas y lleva a Pedidos. Mermas (informe) e Historial viven en el ⋯ de la cabecera,
  «Anotar merma» sigue a la vista. En PC y tablet (>760 px) las filas son tarjetas **de dos en dos**; en móvil, una. Cada casilla lleva su rótulo («ACTUAL · kg», «MÍNIMO · kg»)
  y **el mínimo va BLOQUEADO (gris, `readonly`) hasta pulsar el lápiz** (`stMinEditar`; Enter o salir lo guarda y vuelve a bloquear, Esc cancela);
  sin permiso de edición no hay lápiz sino un candado y el campo es `disabled`. ⚠️ El orden de los `<input>` de cada fila es mínimo, cantidad (lo usa `stock-empleados.mjs`); la
  posición visual la ponen `order` y las áreas de la rejilla. Un empleado sin edición cuenta existencias (− / +) pero no toca el mínimo. Prueba: `test/stock.mjs`.
- **Personal** (31/10, pestaña «Personal» de Horarios, `renderHorariosPersonal`): arriba un resumen de cuatro cifras (plantilla, trabajando ahora,
  esperan respuesta, clima) y «Requiere tu atención» con cada cambio de turno / vacaciones / jornada larga y sus botones (`teamPulseData`,
  `prResumenHtml`, `prAtencionHtml`; solo propietario). Cada empleado es una tarjeta (`pr-card`): avatar con iniciales y aro del color del
  empleado (el color va en el aro porque ni el blanco ni el negro se leen sobre los 30 colores), estado de fichaje y, al pie, iconos
  de acción. ⚠️ **Todo icono suelto lleva su rótulo** (`data-tip`, CSS global `[data-tip]` al pasar el ratón o enfocar con teclado; sirve
  también de `aria-label`; **sin `title` nativo**, que duplicaría el globo). En táctil no hay «pasar por encima»: ahí manda el `aria-label`. Editar ficha y
  eliminar van en el ⋯ (`ggMenuAcciones` con `estricto:true` = `.owner-strict`, no `.owner-only`: un jefe de cocina con edición no gestiona a
  un compañero). La ficha, el formulario (secciones, colores seleccionables, permisos como opciones) y el selector de horario siguen el diseño nuevo.
  Prueba: `test/personal.mjs` (⚠️ para probar `:hover` en headless hay que lanzar Chromium con `--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4`).
- **Distribución del Trabajo = «Mi puesto»** (31/10, js/app.js, sección «MI PUESTO»): el panel de cada empleado. Arriba **Hoy** (su turno, si está
  fichado, «3 de 7 hechas» con barra), la **tira de la semana** (siete días con su turno y lo hecho; pulsar uno cambia la lista de abajo) y el aviso
  de atrasadas. Abajo, la lista del día (casillas de 44 px; plantilla semanal, tarea puntual, limpieza y promos juntas, salen de `distTareasDelDia`,
  la MISMA función que cuenta el «1/3» de la tira y el resumen del equipo) y, al lado, **a su cargo** (platos → su ficha, con alérgenos; zonas en Sala),
  **manual del puesto**, próximos turnos, nota para el siguiente turno y accesos rápidos. El propietario ve primero el equipo (hoy hecho, atrasadas,
  manual sin leer) y entra en cada panel con los mandos de repartir.
  ⚠️ **Un empleado SOLO ve su panel**: `distPuedeVer(id)` es la puerta única (`openDistEmployee`, `openDistEmployeeAuthed`, `renderDistribucion`, y todas las
  escrituras pasan por `distDatosActuales()`, que devuelve null si no toca). Antes solo se filtraba la lista: un id guardado de otra sesión o un
  `openDistEmployee(otro)` enseñaba el trabajo ajeno. A un compañero no se entra ni con su PIN. Imprimir también se limita a lo suyo.
  **Manual del puesto** (`d.manual = {items:[{id,tipo,titulo,texto}], version}` y `d.manualLeido = {version, ts}`): lo escribe SOLO el propietario (obligaciones,
  responsabilidades, normas, consejos; plantilla por área); cada cambio sube la versión y el empleado vuelve a ver «por leer» hasta confirmar. Se
  imprime con casilla de firma. Firebase no guarda `[]`: `getDistEmpData` repone `manual.items`. Prueba: `test/mi-puesto.mjs`.
  **2.ª pasada (31/10, tras usarlo el dueño)**: «a su cargo» y «manual» son **botones** (`.dp-tile`), no listas que crecen: «a su cargo» abre UNA ventana
  (`openDistCargo`) con todos los platos y **elaboraciones** (`d.elabs`) como botones y, al elegir uno, **su receta se lee ahí mismo** (alérgenos, ingredientes a la
  producción de la ficha, paso a paso con minutos/temperatura/«ojo») sin ir a la ficha técnica y volver; el propietario asigna y quita desde esa ventana
  (`#dist-plato-sel` mezcla `plato:`/`elab:`). La columna derecha se quedó en botones + próximos turnos + nota para que no se alargue más que la lista del día;
  **Accesos rápidos se quitó a propósito**. **Cada tarea dice quién la puso** (`.dp-origen`: «Puesta por el jefe» en tinta, «Puesta por mí» en verde con la fila clara;
  el propietario ve «por ti» / «por Ana»). **Marcar es directo; DESMARCAR pregunta** (`dpConfirmarDesmarcar`, también en limpieza y promos). Las cuentas «hechas / total»
  van **en verde si está todo hecho y en rojo si queda algo de un día pasado** (`dpEstadoCuenta`).
- **Calendario de Horarios** (31/10, js/hr.js, `renderHorariosDia/Semana/Mes`): **Día** = resumen (trabajan, horas, descansan, sin turno), **línea de horas** con una barra por empleado (el
  partido, en dos tramos) y «personal por hora» para ver si el turno de comidas va corto; **Semana** = tabla con totales y «trabajan» por día en PC y **una tarjeta por empleado** en móvil;
  **Mes** = rejilla con el selector de periodo común (`ggPeriodoHtml`, cuenta los turnos de cada mes) y «días sin nadie». Sigue siendo VISTA: un turno nuevo se asigna desde la ficha del
  empleado, nunca desde una casilla vacía. Prueba: `test/calendario.mjs`.
- **Plan de Limpieza** (31/10, js/app.js): **arriba, siempre, el estado de hoy** (`limpiezaEstadoHoy`: apertura, cierre, tareas hechas, temperaturas fuera de rango, mantenimiento vencido; cada cifra
  lleva a su pestaña y se repinta sola con `lpRefrescarResumen`). Protocolos con pasos editables en su sitio (subir/bajar/quitar en el ⋯) y el cumplimiento de los últimos tres días
  (es lo que se conserva); tareas en día/semana/mes; **temperaturas con una tarjeta por equipo** (última lectura, fuera de rango, «sin lectura hoy»; pulsarla prepara el formulario);
  alérgenos con buscador y «platos SIN un alérgeno»; mantenimiento en tarjetas. Un empleado sin edición sigue pudiendo anotar temperaturas pero no borrar. Prueba: `test/limpieza.mjs`.
- **I+D de Sala** (31/10, js/idr.js): el asistente vive también en la carpeta Sala, con LO SUYO. `idrArea()` = la carpeta en la que estás, y todo se filtra y se marca con ella:
  **ADN propio** (`DB.idr.adnSala`, campos de barra: tipo de local, bebida insignia, coste de bebida objetivo…; el de Cocina sigue en `DB.idr.adn`), **reglamento propio**
  (`IDR_REGLAS_SALA`: equilibrio, técnicas, hielo y copa, sin alcohol, maridaje; y `IDR_PROPORCIONES_SALA`), ingredientes, carta de bebidas, elaboraciones, ventas de bebida,
  **creaciones y carpetas marcadas con `area`**. Tipos de Sala: cóctel o bebida (el flujo de plato, escrito para UNA copa), preparación de barra (el de elaboración base),
  **maridajes** (nuevo, `renderIdrMaridaje`) y carta de bebidas; sin menús. Cocina no cambia. El maridaje es lo único que LEE la otra área (la carta de la cocina, con sus
  ingredientes y alérgenos) y no escribe nada en ella; cada bebida se casa con lo que el local ya tiene y, si es un cóctel que falta, se puede crear desde ahí.
  ⚠️ Hay 14 sitios donde el módulo decía `'cocina'` a mano: se cambiaron por `idrArea()`; al añadir uno nuevo, no escribir el área en literal. Prueba: `test/idr-sala.mjs`.
- **Sala adaptada a Sala** (1/11, `test/sala-adaptada.mjs`): Sala nació como copia de Cocina y hablaba de platos, raciones, ingredientes y «food cost»
  donde una barra habla de bebidas, copas, productos y coste de bebida. Mecanismo: `tA(clave)` (js/i18n.js) devuelve `clave.sala` si existe y
  estás en Sala, y `aplicarPalabrasDeArea` (la llama `renderView`) hace lo mismo con los `data-i18n` fijos del HTML — **solo toca los que tienen
  variante** y los restaura al volver a Cocina. Para adaptar un texto: añadir `clave.sala` en los tres idiomas y, si se pinta desde JS, usar `tA`.
  Hecho: Mega Lista («productos»), Escandallo (aviso «1 copa o bebida», «Coste de bebida», «Preparaciones»), Fichas, Stock («Productos» /
  «Preparaciones», singular/plural), alérgenos («por bebida»), higiene de manos, equipos de temperatura sugeridos (cámara de cerveza, botellero,
  máquina de hielo…). **Mermas por área** (`mermaMotivos()`): Sala ofrece «rotura de botella o cristalería» e «invitación» y no «sobreproducción»;
  las claves son estables, el historial de las dos sigue legible. ⚠️ **Fuga corregida: `DB.ingredientCategories` es UNA lista para las dos áreas**
  (la siembra del catálogo la llena con nombres de ambas) y se veía entera en cada una; ahora `ingredientCategoriesPropias()` enseña solo las que
  usa algún producto del área (una que nadie usa aún se ve en las dos). Al añadir una pantalla compartida nueva, añadirla a la prueba.
  «Ingrediente» se queda en el escandallo: en un cóctel es la palabra correcta.
- **Promoción** (1/11, js/app.js sección PROMOCIÓN, `test/promocion.mjs`): seis pestañas pintadas desde `promoTabsHtml` (Día, Semana, Mes, **Novedades**, Clientes, Ideas),
  franja de cifras (`pmResumenHtml`), tarjeta común `.pm-card` con menú ⋯ (editar, duplicar al día siguiente, eliminar) y la ventana de la acción por secciones.
  Mes con `ggPeriodoHtml` (`promoMesCb`), Ideas con buscador. Fallos que salieron al revisarla entera y conviene no repetir:
  · **Desde Sala solo se podían rebajar BEBIDAS** (`getAllDishNames` filtraba por área y `getDishPlatoIdForName` solo miraba las cartas de bebida): un restaurante no podía
    rebajar una hamburguesa. Ahora `promoDishOptions()` ofrece platos Y bebidas (separados) y el enlace al id del plato busca en todas las cartas.
  · **WhatsApp abría `wa.me/612345678`** sin prefijo de país (no abre ningún chat): ahora `whatsappDeTelefono`, y un fijo no abre.
  · **Una promo semanal no podía terminar**: campo `hasta` (opcional) respetado por `promoOccursOn`, que también usan el TPV y el espejo público.
  Una acción con descuento tiene «Anunciar a clientes» (`promoAnunciar`), que la lleva a Novedades ya escrita.
- **Novedades** (1/11, **js/novedades.js**, pestaña de Promoción, solo propietario/edición, `test/novedades.mjs`): enviar novedades comerciales por email y WhatsApp.
  ⚠️ **Regla de la casa: no hay servidor de correo ni API de WhatsApp** (costaría por cliente): el mensaje sale del correo y del WhatsApp DEL NEGOCIO, y la app prepara todo.
  · **Audiencia** (`nvCalcular`): todos, habituales, nuevos, inactivos, en riesgo, cumpleaños del mes, mejores clientes (20 % por gasto del año), código postal, elegir uno a uno;
    siempre sin quien retiró el consentimiento, con exclusiones a mano y las cifras de email válido / móvil real (no fijos).
  · **Temas** (`NV_TEMAS`, 11, es/ca/en): rellenan asunto, titular, texto, oferta y botón. Lo que va entre `[corchetes]` hay que rellenarlo y **se avisa antes de copiar/enviar**.
  · **El email** (`nvEmailHtml`): tablas y estilos en línea, 600 px, botón a prueba de Outlook, texto de previsualización, pie con la **baja** (LSSI) y el responsable; todo escapado.
    Texto plano (`nvEmailTexto`) para mailto y `.eml` (`nvConstruirEml`: borrador con logo por `cid:`, copia oculta, abre en Outlook de escritorio/Apple Mail/Thunderbird).
  · **Enviar = una GUÍA paso a paso** (pedido por el dueño el 1/11): **Email** → abrir correo (Gmail/Outlook/mailto) · copiar asunto · copiar destinatarios (a **CCO**, por lotes de 25/50/100)
    · copiar el mensaje con diseño · fotos/vídeos/archivos (opcional) · enviar y marcar el lote. **WhatsApp** → crear **lista de difusión** en el móvil · tener a los clientes en la agenda
    (descarga `.vcf`, `nvConstruirVcf`) · añadirlos y copiar el nombre de la lista (lotes de hasta 256, el tope de WhatsApp) · copiar el mensaje (sin nombre) · adjuntos · enviar y marcar.
    Cada paso copia lo suyo y se marca «hecho» (`nvGuia`, solo de la pantalla). Alternativa «Uno a uno» (mailto de texto / `wa.me` con el nombre de cada cliente).
    ⚠️ La difusión solo llega a quien tiene el número del negocio guardado: la guía lo dice.
  · **Historial** (`DB.novedades`, sincroniza y lleva lápida; `enviados:{clienteId:{em,wa}}`), «Usar como base» y **«Registrar una baja»** (quien responde BAJA pierde el consentimiento).
  · Pendiente conocido: el email no lleva imagen subida desde la app (solo enlace https) porque Gmail bloquea las imágenes incrustadas; el logo sí va (en el `.eml` por `cid:`).
- **Clientes** (1/11, **js/clientes.js**, `test/clientes.mjs`): la lista son **tarjetas** (`.cl-grid`, 2-3 por fila, nadie mueve nada de lado) con filtros en fichas con su cuenta, orden y
  buscador que no pierde el foco. **Tocar una tarjeta abre la FICHA entera** (`openClientModal`, ventana ancha `xl`): a la izquierda lo que se edita (notas = campo grande que crece), a la derecha
  lo que ya se sabe (visitas, gasto, puntos, reservas próximas, vales). **El historial es una PANTALLA propia** dentro de Clientes (`clientesPantalla` = lista · historial · vales, con su «Volver»,
  `clIr`/`clVolver`), no una ventana encima de otra; `openClientHistoryModal` sigue existiendo y lleva allí. `renderClientes()` es el punto de entrada y reparte según la pantalla.
  · **Vales regalo** (mismas funciones públicas de antes + `valeEstado`, `valeSaldo`…): **caducidad** (1 año por defecto, o sin ella), estados **pendiente · canje parcial · canjeado · caducado · anulado**
    (calculados, no guardados salvo `redeemed`/`anulado`), **canje parcial** con su historial (`canjes:[{fecha,importe,nota}]`; los antiguos con solo `redeemed` se leen igual: `valeCanjes`),
    «Emitir» (ventana) y «Historial de vales» (pantalla con cifras, filtros y buscador). **Pasan por la contabilidad**: cada vale crea su asiento en `DB.ge.vales` (`valeId`; importe → **polivalente**,
    experiencia con precio e IVA → **univalente**, que ya entra en el libro y en el IVA del mes), el canje lo actualiza (`canjeParcial`, `canjeFecha`) y `geValeVivo()` deja fuera lo caducado de «dinero por
    adelantado». **No se borra un vale emitido: se ANULA** (solo sin canjes y con el mes abierto; quita su asiento); borrar solo vale para un anulado. Los vales de antes (sin asiento) se anotan con un
    botón (`valesRegistrarAntiguos`); los de experiencia antiguos no tenían importe y se dejan fuera a propósito. Fusionar clientes mueve sus vales; el olvido RGPD borra su nombre de los vales.
    **El TPV ya acepta un vale como forma de pago (8/11)**: ver «TPV · tanda del 8/11». También se sigue pudiendo canjear a mano desde esta pantalla.
- **Reservas** (1/11, **js/reservas.js**, `test/reservas.mjs`): cifras del día (reservas, comensales, han llegado, por confirmar), cada reserva con su **acción principal a la vista** (Confirmar / Ha llegado /
  Deshacer no-show) y el resto en el ⋯; filtros con su cuenta; turnos con barra de aforo; **Semana y Mes con el diseño de Promoción** (`pm-sem`, `pm-mes`, `ggPeriodoHtml` → `reservasMesCb`);
  «Imprimir el día» (hoja de sala con casilla de llegada); solicitudes de la web y recordatorios de mañana en **filas compactas** (antes empujaban la lista del día). Las reglas no cambian:
  confirmar exige mesa asignada (si no, abre la reserva), aforo por turno, lista de espera, señal.
- **Pedidos · recepción que verifica y lista por letra (8/11, `test/pedidos.mjs`)**: en la hoja de un pedido ENVIADO cada línea lleva la casilla **«Pedido» fija** (ya no se edita ni en modo
  edición) y la casilla **«Recibido» vacía**: verde si coincide con lo pedido, roja si no (`pdRecibidoVivo` mientras se teclea, sin repintar; `setRecepcionQty` al terminar). **Lo que se apunta es lo
  que suma al stock y al gasto** (3 de 5 kg = 3 kg; antes el tick daba por llegado el pedido entero y la cruz, nada). El tick = «llegó todo» (rellena la casilla), la cruz = «no llegó» (0).
  `line.recibidoQty` es la casilla; `recibidoCheck` se deriva de ella (`pdRecibidoDe` lee también los pedidos de antes). ⚠️ `setRecepcionQty` NO repinta la hoja mientras llega la mercancía
  (`pdPintarLinea`): si repintara, tabular de una casilla a la siguiente perdería el foco y lo escrito. «Marcar recibido» con líneas sin apuntar pregunta antes (`changePedidoEstado` es `async`).
  **Realizar pedido ya no vuelca todo el proveedor**: sin buscar ni elegir letra solo se ve lo que llevas y una pista; hay índice **A–Z** (`pcAlfabetoHtml`, `orderLetra`; las letras sin artículos,
  desactivadas; `#` para lo que no empieza por letra) y el chip «Todos» enseña la lista entera (`orderFiltro`: '' = índice · 'todos' · 'bajo' · 'con').
  **El control APPCC de recepción ya verifica algo**: con líneas que no coinciden (`pdDiferencias`) avisa en vivo, propone «Coincide con el albarán: NO CONFORME» y `savePedidoRecepcion` (async) pregunta antes de guardarlo como conforme.
- **Clientes · filtros y Promoción › Clientes (8/11, `test/clientes-filtros.mjs`)**: los nueve filtros en este orden: Nuevos · VIP · **Recurrentes** · **Ocasionales** · En riesgo · Inactivos · Con alergias ·
  No-shows · Sin permiso (la tarjeta y la ficha enseñan la etiqueta Recurrente u Ocasional: `clSegmentoChip`). Recurrente = misma regla que «Habituales» de Novedades (`clEsRecurrente`: 2 visitas en 30 d, 6 en el año o ≥7 puntos); ocasional = tiene visitas y no es recurrente.
  ⚠️ **Promoción › Clientes miraba el campo «último contacto» de la ficha** (que se rellena a mano al escribir al cliente) para «Visitas recientes» e «Inactivos»: la primera salía siempre vacía y la
  segunda listaba a todo el mundo. Ahora usan la **última visita real** (`computeClientStatsIndexed().recency`): recientes = de ayer a hace 3 días (para pedir reseña), inactivos = más de 60 días o ninguna visita
  (igual que el filtro de Clientes).
- **Reservas · ajustes del 8/11** (`test/reservas-ajustes.mjs`): un solo «Nueva reserva» en el día vacío (el del hueco sobraba: ya está en la barra); **horas de 15 en 15**
  (`getReservationTimeSlots`, antes 30) y **margen de cierre configurable** (`DB.business.reservaMargenCierreMin`, 30 por defecto, 0 = hasta la hora de cierre; Mi Negocio → Operativa →
  «Última reserva antes del cierre»; la lee también la web pública: `slotsDelDia`). ⚠️ `reservaDuracionMin` NO estaba en `CAMPOS_PUBLICOS_DEL_NEGOCIO` y la web siempre usaba 90 min: ya sí.
  **Sin «⋯» en PC y tablet** (>760 px): las acciones van sueltas con su rótulo (`.rv-acc-sueltas`); en móvil, el «⋯» (`.rv-acc-menu`); se pintan las dos y el CSS enseña una. Semana: chips de una línea
  con elipsis (el nombre entero en `title`), tope de 6 y «Ver las N restantes».
- **TPV rehecho desde cero** (1/11, **js/tpv-sala.js**, `test/tpv.mjs`): pensado para un servicio con volumen y móvil/tablet primero.
  · **Franja corta arriba** (`tpvBarraHtml`): 4 cifras (en móvil solo «Ventas hoy» y «En cocina»; las otras dos viven en la ventana de ventas) + botones **Cartas** (un chip que cuenta las activas y abre `openCartasActivasModal`; las dos cajas de «cartas y menús activos» ya no existen) · Lista de espera · Cerrar caja (`#tpv-close-cash-btn`) · Anulaciones · Marcar agotado · Historial de arqueos (· Cajón si hay), **los seis en una rejilla de tres columnas** (`.tp-botonera`; el dueño rechazó el «⋯» y los botones desiguales). En móvil las etiquetas se acortan (`.tp-largo`/`.tp-corto`). Objetivo medido: la primera mesa se ve sin bajar en PC y a menos de 580 px en 360.
  · **Mesas = fichas** (`renderMesaCard`, `.tp-mesa.is-libre|tomando|cocina|servida|ocupada`): barra de color a la izquierda, tiempo (aviso a los 60 min, urgente a los 120), total en mono, personas, camarero y avisos (QR, incidencia, nuevo, mesa fría, pagado online). **Filtros con su cuenta** (Todas · Libres · Ocupadas · Servidas · Mis mesas), zonas (un toque en la zona activa la desmarca), buscador «Ir a mesa…» y modo caos (una lista por antigüedad). `tpvEstadoMesa` es la única que decide el estado. Los ids `#tpv-mesas-section` y `#tpv-togo-section` y el objetivo del tour `.tp-mesa` no se tocan.
  · **Tomar nota** (`renderTableOrderModal`): cabecera con «Cambiar de mesa» **primero y visible** (decisión del 9/09, lo fija `sala-cabecera-mesa.mjs`) y el nombre como `<h3>` hijo directo. Carta a un lado y **comanda siempre a la vista** al otro (en móvil, una a la vez a pantalla completa con una barra «Comanda · total» en el pie). Fichas de carpeta y de plato **con cuántos lleva ya la mesa (×N) y su «−»**; buscador de platos; comanda con − / cantidad / + por línea, estado, nota **destacada** y precio. **Notas rápidas** (`TPV_NOTAS_RAPIDAS`, 10 frases en es/ca/en) en la ventana de notas de línea: un toque las añade o quita.
  · ⚠️ **Un `style="background…;color:#fff"` en un botón del TPV lo deja ILEGIBLE**: `ggAfinarBotones` añade `btn-fino` (la caja se pinta en `::before`) y el texto blanco cae sobre blanco. Usar `btn-primary` (→ olive), `is-lim` o `is-off`. Y la regla de móvil de toda la app fija **todo `.btn` a 36,5 px con `!important`**: los botones de servicio (Marchar, Cobrar, Aceptar/Rechazar…) la vencen con otro `!important` en el bloque de móvil del TPV.
  · **Para llevar y delivery** (`renderTpvToGo`, `.tp-ped`): una ficha por pedido (tipo, hora, cliente, dirección, total, pago, repartidor); pendientes de la web con Aceptar/Rechazar de 52 px.
  · **NORMA DE AIRE (dicha por el dueño el 1/11)**: todo bloque tiene espacio **por sus cuatro lados**. `.modal-body` lleva `padding:4px 6px 18px` con margen negativo (el contenido no pega con el pie ni se recortan los bordes y aros de foco), el pie se separa con un filete y un velo al fondo del cuerpo indica que hay más (`mask-image`). La comanda a pantalla completa pone ese aire en cada columna con scroll (`.tp-or-col`). Lo vigila `tpv.mjs` (6 anchos × 6 ventanas).
  · El vale regalo se acepta como forma de pago desde el 8/11 (ver «TPV · tanda del 8/11»).
- **Gestión Económica, 1.ª tanda** (6/11, js/hr.js, `test/economia-ventas.mjs`): `view-economia` en `GG_VISTAS_NUEVAS`; pestañas en mono que envuelven; tarjetas `.ge-section`. **Ventas** = periodo con `ggPeriodoHtml` (`setVentasPeriodo`), filtro de canal (Todos · Mesa · Take away · Delivery) que **manda sobre todo lo de la pantalla** (cifras, curva, tabla del día, propinas): dentro de un canal solo se ve ese canal; el global es «Todos». Desglose por tipo con barra apilada, leyenda que filtra y fila **Total**. **Los vales regalo ya no salen en Ventas** (se emiten y canjean desde Clientes; su asiento sigue en `DB.ge.vales`; el TPV ya los acepta como pago desde el 8/11). Variables y Tesorería usan también el selector común (`gePeriodoVariables`, `gePeriodoTes`). El aviso «gastos no mensuales sin mes de factura» lleva ya a la ficha del primero (`GE.irPrimeroSinMesPago`). **Gastos Fijos** (6/11, `test/economia-fijos.mjs`): cada gasto es una fila `.gf-fila` con chips (periodicidad, IVA, nómina automática, titular, avisos «Falta el IVA» / «Sin mes de factura»), importe mensual y menú ⋯ (editar, **duplicar**, eliminar); el detalle (proveedor, base + IVA, próximo pago, notas) es `pl-extra` y se pliega en móvil. Arriba, «A dónde va cada euro» (barra apilada) y «Próximos pagos que no son mensuales» (`gfRenderResumen`); la ficha va por secciones (`.gf-mh`). **Gastos Variables** (6/11, `test/economia-variables.mjs`): cada compra es una fila `gvFila` (mismas clases `.gf-fila`/`.gf-chip` que Fijos) con chips (fecha, IVA, factura, «Pedidos recibidos» + «Bloqueado») y menú ⋯ (**ver factura**, **anular**; el motivo y el PIN de siempre); encabezado por categoría con su subtotal; arriba, reparto por categoría (barra apilada) y «Dónde más compras» (`gvRenderResumen`), existencias en una nota, gasto hormiga en ámbar, facturas sin asignar en miniaturas con ⋯. Los anulados se tachan, siguen en los libros y **también obedecen al buscador**. ⚠️ Tres tests miran el HTML de `#gv-list` (candado `ti-lock`, `anularGV(id)`/`anularGVGroup` y `line-through`): no quitarlos al retocar las filas. **Tesorería** (6/11, `test/economia-tesoreria.mjs`): el reparto objetivo (Personal / Fijos / Variables / Otros / Beneficio) va SIEMPRE en **enteros que suman 100** (`distEnteros`, método del mayor resto; `distFijar` para cambiar uno y repartir el resto; `distPctActual` lee un reparto antiguo con decimales ya redondo; el objetivo de food cost es el mismo número y también entero). El % se edita **en la propia fila** (`#te-pct-…`, `onchange`, nunca `oninput`), hay plantillas orientativas del sector (`DIST_PLANTILLAS`) y avisos si personal + variables (coste primo) pasa del 65 % o el beneficio objetivo baja del 5 %. **Objetivo cumplido = cantidad en verde con tick; fuera = rojo con cruz** (`teEstado`; gasto: pasarse es cruz; beneficio: quedarse corto es cruz). Reservas agrupadas en «Dinero que no es tuyo»: IVA del trimestre, IRPF de nóminas (111), alquileres (115), dividendos (123), pago a cuenta (130/131/202) y, solo informativo, el impuesto sobre beneficios acumulado del año; el total «Para Hacienda» NO incluye ese último. ⚠️ Un `.val` de un KPI se reescribe al animar las cifras (`polish.js`) y se lleva cualquier icono dentro: el coste primo usa `.te-valor`. Los tests de Tesorería buscan `#te-rows .te-row` y el `span:last-child` de cada fila: no meter `<span>` dentro de las celdas ni nada detrás de la celda «Real».
  **Conciliación bancaria** (`js/operations.js`): lo esperado = tarjeta de los cierres de caja del rango + lo cobrado y aún sin cerrar (`cardBreakdownInRange`, sin contar dos veces las ventas viejas sin `cierreId`); casilla de comisiones descontadas; ✓ si la diferencia es ≤ 1 € (`BANK_REC_TOLERANCIA`), ✗ si no, con la causa probable (solo habla de comisión si la diferencia es ≤ 5 %); cambiar las fechas NO repinta la ventana (antes borraba lo escrito); propone empezar donde acabó la anterior y terminar AYER; avisa si las fechas se pisan con otra. El historial no se borra. Junto al botón sale «Conciliado hasta…» o «Sin conciliar todavía». Es manual (no hay integración bancaria: costaría por cliente).
  **Punto de equilibrio** (6/11, `test/economia-equilibrio.mjs`): todas las cuentas salen de UNA función pura, `peCalcular` (la usan el resultado, el gráfico, las palancas «¿y si…?» y la lista de escenarios, así no se contradicen). Costes fijos = personal + gastos fijos + cuotas de préstamos e inversiones (caja); otros costes variables (comisión del datáfono, plataformas) se suman al food cost; margen de seguridad, resultado estimado y cubiertos para el beneficio objetivo de Tesorería (`distPctActual().ben`). El food cost es EL MISMO número que el reparto de Tesorería y se sincroniza al terminar de editar (`peFoodCostCambia`, `onchange`), no a cada tecla. «Usar datos del último mes» cuenta **cubiertos** (suma de `pax`; sin pax, una venta = un cubierto) y los días con ventas. Los escenarios se comparan en una lista con ⋯ para eliminar. ⚠️ `peUseRealData` lo vigila `email-reservas.mjs` (ticket SIN IVA).
  **Inversiones** (6/11, `test/economia-inversiones.mjs`): cada inversión es una tarjeta `.gf-fila.cx-fila` (chips de tipo, estado de pago y financiación; total con IVA; menú ⋯ editar/duplicar/eliminar) con su detalle plegable (`.cx-det`: fecha, base, IVA, amortización y % anual, **valor hoy** = base amortizable − amortizado, cuota, última cuota, deuda e intereses) y barra de cuotas pagadas. Arriba cinco cifras de la cartera entera (invertido, valor hoy, deuda, cuotas de cada mes y hasta cuándo, amortización del mes) y filtros con su cuenta (todas / financiadas / por pagar / pagadas). El aviso de «cuotas acabadas y sin marcar pagado» sigue. La ficha va por secciones.
  **Cuenta de Resultados** (6/11, `test/economia-resultados.mjs`): barra de periodo + chips; **gráfica = curva** (`renderCdrGrafica`, pestañas neto / antes de impuestos / ventas) con el resultado del mes en el titular y en un globo al pasar el ratón (`dashSerieHtml(..., {tooltip:true})`, atributo `data-v`); solo dibuja los meses ya llegados. Las notas largas viven detrás de **«¿Cómo se calcula?»** (`cdrComoSeCalcula`, con la explicación de la forma jurídica de ESE negocio) y del `?` de cada fila (`cdrAyuda`: intereses —con el HORNO del propio negocio partido en intereses y devolución—, EBITDA, antes de impuestos, IVA 303, retenciones 111/115). A la vista solo quedan los avisos que piden una acción (sugerencia de tipo de sociedad, comuneros que faltan, forma jurídica sin fijar).
  **Auditoría fiscal** (`docs/CONTINUIDAD-ECONOMICO.md`, `test/fiscal-independiente.mjs`): ⚠️ `irpfActividad`: las reducciones de **6.498 €** y de **1.620 €** son ALTERNATIVAS (AEAT, Manual de Renta 2025), no se suman; la de 1.620 € se mira con las rentas TOTALES (actividad + otras) < 12.000 €. El IS de una sociedad sin tipo puesto a mano es la cuota EXACTA por tramos del año calculado (`impuestoSociedades`), no un % «sugerido» con los números de hoy. `TIPOS_IS` tiene 2025-2029 verificados con la AEAT (micro 21/22 · 19/21 · 17/20 desde 2027; reducida 24-23-22-21-20); ⚠️ los de COOPERATIVA siguen sin verificar. Las cifras de esa prueba están hechas A MANO: si falla, no se «arregla» copiando lo que sale.
  **Forma jurídica y régimen FIJADOS** (`test/fiscal-fijado.mjs`): los pone quien da el alta en `generador-licencias.html` (nueva licencia o botón «⚖ Fiscal» de cada licencia) → `issuedCodes/{código}` → `lic.fiscal` al canjear. `aplicarFiscalDeLicencia()` (js/finance.js, la llama `fiscalPerfil()` y `renderMiNegocio`) los vuelca a `DB.business` y pone `fiscalFijado`; en Mi Negocio salen BLOQUEADOS con «Comprobar cambios» (`refrescarFiscalDeLicencia`). **Desde el 8/11 NADIE los edita en Mi Negocio, ni un negocio antiguo sin nada fijado**: los selectores salen siempre bloqueados y, si falta, un aviso dice que lo fija GastroGoan (decisión del dueño: «lo tengo que poner yo al dar de alta»).
  **Motor fiscal** (`js/motor-fiscal.js`, `test/fiscal-motor.mjs`): UNA fuente para las reglas con su fuente, referencia, vigencia, territorio y estado (`FISCAL_REGLAS`: verificada / revisada / pendiente — si no se puede verificar NO se presenta como certeza), las escalas del IRPF por territorio (Cataluña = estatal + autonómica 2025 verificada con la AEAT; el resto, escala general de referencia con aviso), `fiscalTrazaAnual` (el impuesto paso a paso + fiabilidad alta/media/baja con sus motivos), `fiscalPrevision` (303, 111, 115, 123, 130/131/202 y el impuesto del ejercicio con estado estimado/devengado/plazo pasado/presentado/pagado; lo marca el usuario en `DB.ge.obligaciones` con el importe REAL para comparar con lo previsto) y `fiscalSimular` (simulación, nunca mezclada con la previsión). `irpfActividadDetalle` es la única implementación del IRPF del autónomo. ⚠️ Un fichero JS nuevo = cuatro sitios (build.sh, index.html, estatico.mjs, apple.mjs): ya hecho para este.
  **Deducibilidad** (`deducPct`, `deducRevisar`, `geAjusteFiscalMes`): cada gasto fijo/variable lleva «¿Es deducible?» (sí / parcial con % / no / pendiente). El resultado CONTABLE cuenta todo; la base fiscal suma la parte no deducible; su IVA no se deduce. La app no decide qué es deducible.
  **Beneficio y caja** (pestaña `bc`, `renderBC`, `test/beneficio-caja.mjs`): puente del resultado neto a la caja estimada con las cifras ya auditadas; «dinero disponible de verdad» con el saldo que escribe el usuario; liquidez a 30/60/90 días con lo CONFIRMADO aparte de lo ESTIMADO. Es una estimación: no ve el banco.
  **Comunidades autónomas** (6/11, `IRPF_ESCALAS_AUTONOMICAS` en js/motor-fiscal.js): las 15 de régimen común están cargadas con la escala 2025 de la AEAT (Manual de Renta 2025, «Gravamen autonómico»), más Ceuta y Melilla (escala supletoria del art. 65). Cada fila es `[desde, tipo]` y la regla `IRPF-ESC-<ID>` se genera de la misma tabla. ⚠️ El texto de la página de la AEAT no dice si la base de cada fila es el principio o el final del tramo: se comprobó con la columna «cuota íntegra» (Asturias: 12.450 × 9 % = 1.120,50). La prueba de `fiscal-motor.mjs` repite esas cuotas. **Navarra y País Vasco (foral)** van con su escala (`IRPF_ESCALAS_FORALES`, País Vasco = la de Gipuzkoa) pero copiada de webs de terceros: no se pudo abrir ninguna fuente oficial, así que las reglas están «pendiente de verificar» y la fiabilidad es MEDIA (a petición del dueño, ninguna comunidad sale en baja). En foral el mínimo, las reducciones y las deducciones son las forales y aquí se usan las estatales como aproximación. **Contrastar con Hacienda Foral antes de decir «verificada».** Límites declarados (los mínimos autonómicos se cargaron el 18/11, ver más abajo): en Ceuta/Melilla no se aplica la deducción del art. 68.4. Las claves del territorio viven en TRES sitios: `FISCAL_TERRITORIOS` (motor), `TERRITORIOS_FISCALES` (generador-licencias.html) y el select de Mi Negocio (usa `fiscalTerritoriosLista()`).
  **Módulos** rediseñado (6/11): tarjetas con cabecera, campos agrupados (`.gf-mh`), y el comparativo dice cuál sale mejor. Manual y tour de Gestión Económica al día (Beneficio y caja, previsión, simulador, deducibilidad, comunidad fijada).
  **Cooperativas** (6/11): tipos verificados con la tabla de la AEAT (Manual de Sociedades 2025) para 2025-2028 y la bonificación del 50 % (Ley 20/1990 art. 34.2). ⚠️ La app llevaba 16/18 % en 2025 y era un error: son 18/19 % (microempresa), 20 % (reducida dimensión), 12 % (nueva creación). 2029 se deriva de la regla «tipo general − 3 puntos, máx. 20 %». Límite declarado: se supone fiscalmente protegida y NO se separan los resultados extracooperativos (al tipo del art. 29.1); fiabilidad MEDIA con ese aviso.
  **La forma jurídica es obligatoria** (decisión del dueño, 6/11): el generador ya no deja «sin fijar» ni al emitir una licencia ni en «⚖ Fiscal». «Sin forma → fiabilidad baja» solo queda como red de seguridad para negocios antiguos aún sin fijar.
  **Pendientes del motor cerrados el 18/11** (`test/fiscal-pendientes.mjs`, cuentas hechas a mano; fuentes: AEAT y BOE consultadas ese día):
  · **5 % de difícil justificación DENTRO del 130** (`pfDificilJustificacion`, js/finance.js): las instrucciones oficiales del 130 lo incluyen en la casilla 02 en la modalidad simplificada. Se calcula sobre el rendimiento ACUMULADO del año (5 %, tope 2.000 € AL AÑO, no por trimestre; en una CB el tope es de cada comunero sobre su parte). Antes el 130 pagaba el 20 % del rendimiento entero. `IRPF-DIFICIL-5` y `PF-130` pasan a «verificada». Límite: el tope no sabe de otras actividades del titular.
  · **Mínimo personal y familiar AUTONÓMICO** (`IRPF_MINIMOS_AUTONOMICOS`, `irpfMinimosTerritorio`, `motorIrpfCuotaNeta`): el estatal se descuenta de la cuota ESTATAL y el autonómico de la AUTONÓMICA (cada mitad con su mínimo y sin bajar de cero). Con importes propios: Andalucía, Asturias (desde 2025), Baleares (5.550 €, 6.105 € solo si el titular tiene más de 65 años: la app no sabe la edad y lo avisa), Canarias, Galicia, Madrid y C. Valenciana; CyL, Cataluña, La Rioja y «el resto de Comunidades» usan los estatales (lo dice la AEAT: «al no haber ejercido esa competencia»). Foral: sigue el estatal como aproximación (fiabilidad MEDIA). No se contemplan ascendientes, discapacidad ni complementos por edad.
  · **IVA: no aplica / fuera de alcance** (reglas `IVA-RECARGO-EQUIV`, `IVA-PRORRATA`, `IVA-SIMPLIFICADO`, `IVA-CRITERIO-CAJA`, estados `noaplica` y `fuera`, no entran en ningún cálculo ni bajan la fiabilidad): el **recargo de equivalencia** es solo de comerciantes minoristas que revenden sin transformar, un restaurante elabora: NO aplica (la AEAT no nombra la hostelería: es deducción de su definición). **Prorrata**: solo con operaciones sin derecho a deducir (alquiler de viviendas, financieras…), no hay caso real en hostelería: no se implementa. **IVA simplificado**: va ligado a los módulos (renunciar a uno es renunciar al otro) y ya está en la opción «módulos». **Criterio de caja**: a un restaurante, que cobra al momento y paga después, solo le retrasaría la deducción, y la app no guarda la fecha de pago de cada factura: no se ofrece.
  · **Ejercicio 2024** (escalas y tipos verificados; `IRPF_ESCALAS_AUTONOMICAS_2024`, `IRPF_ESCALA_CATALUNA_2024`, `TIPOS_IS[2024]`, `irpfActividadDetalle(…, {año})`): la AEAT publica en 2024 la MISMA escala estatal, la de Ceuta/Melilla y las de 12 comunidades que en 2025; cambian solo Asturias, Canarias y Cataluña (cargadas aparte, con su regla `…-2024`) y el mínimo de Asturias (en 2024, el estatal). IS 2024: microempresa 23 % plano, reducida dimensión 25 %, nueva creación 15 %. El 5 %/2.000 € de 2024 también está verificado. Cooperativa 2024: 20 % para todo (tabla de la AEAT, incluida la nueva creación sin contrastar con la ley): fiabilidad MEDIA.
  **Cerrado en la segunda tanda del 18/11** (`test/fiscal-pendientes.mjs`, secciones 6-8; detalle en `docs/CONTINUIDAD-ECONOMICO.md`):
  · **130, minoración 100/75/50/25 €**: verificada en el texto consolidado del BOE (RIRPF art. 110.1.a y 110.3.c) y en las instrucciones del 130 (casilla 13): se resta en CADA pago (trimestre), lo que supere lo que toca pagar pasa a los siguientes del año, y a los pagos anteriores se les resta lo que se habría pagado SIN minoración. La fórmula que ya tenía la app es la misma; no se tocó el código, solo se probó a mano (también el remanente).
  · **Navarra**: escala 2025 y mínimo personal **VERIFICADOS** con Hacienda Foral de Navarra (Manual teórico «Renta y Patrimonio 2025»); el mínimo es una DEDUCCIÓN DE LA CUOTA (1.084 € +150 € si rentas ≤ 30.000 €; descendientes 483/512/732/981/1.111/1.286 €), reglas `IRPF-ESC-NAVARRA` e `IRPF-MIN-NAVARRA`. Fiabilidad sigue MEDIA (reducciones de la actividad y deducciones forales aproximadas con las estatales; sin el +40 % de descendientes ni menores de 3 años).
  · **Ejercicio 2023** cargado y verificado con el Manual práctico de Renta 2023 y de Sociedades 2023 (PDF oficial AEAT): escalas autonómicas (propias de 2023: Baleares, Canarias, Cantabria, La Rioja; Cataluña y Asturias como 2024; el resto como 2025), mínimos (Canarias y Asturias estatales en 2023), IS 2023 (25 % / 23 % micro / 15 % nueva creación / cooperativa protegida 20 %). ⚠️ **En 2023 la difícil justificación fue el 7 %** (tope 2.000 €), no el 5 % (`irpfDificilPct`, regla `IRPF-DIFICIL-7`; se aplica también al 130 de 2023 sin haber abierto su instrucción de ese año). La regla `ANTES-2025` es ahora `ANTES-2023` (hasta 2022-12-31, fiabilidad BAJA).
  **Sigue PENDIENTE**: ejercicios **2022 y anteriores**; **País Vasco foral** (27/11: la escala 2025 de la app está COMPROBADA en origen con Álava y Gipuzkoa —tablas oficiales con su columna de cuota íntegra, que repite `test/fiscal-motor.mjs`—; falta Bizkaia, cuya web dio error 503, así que la regla sigue «pendiente»; la de 2026 —deflactada un 2 %— no se carga; y NO hay «mínimo personal» foral: es una minoración de cuota de 1.583 € por declaración más deducciones por descendientes/ascendientes/discapacidad/edad, que la app no aplica); Navarra en ejercicios distintos de 2025; resultados extracooperativos (25 %); mínimos de ascendientes, discapacidad y mayores de 65; tope de 2.000 € compartido entre varias actividades.

  **Pendientes del gestor, tanda del 26/11** (lo que se podía cerrar sin el gestor; prueba `test/fiscal-nomina-extras.mjs` y `test/fiscal-349-347.mjs`, cuentas hechas a mano):
  · **Horas extra y pluses** (aplicado, con aviso): por empleado y mes, en la ficha PERSONAL (`g.extrasMes['AAAA-MM']`; solo nómina automática y nunca el titular de un autónomo). `GE.nominaExtrasMes` (js/hr.js): las extras que cotizan suben la base de cotización con el tope de 5.101,20 €; lo que pasa del tope solo paga solidaridad; el IRPF va al tipo de la nómina (aproximación). Entran en el coste del mes (`geTotalFijosNetoForMonth`, `geTotalPersonalNetoForMonth`) y en el 111 (`geIrpfMensualForMonth`). Sin decidir con el gestor: qué pluses cotizan (la app cuenta como cotizable lo que se marque «cotiza» y, si hay duda, lo prudente), las horas de fuerza mayor y el IRPF exacto de un mes con extras.
  · **Finiquito/liquidación de temporales: DESCARTADO por decisión del dueño (26/11), es trabajo de gestoría.** No se implementa ni se pregunta al gestor.
  · **Modelo 349** (aplicado): `hoja349` en el paquete del gestor, con las compras a proveedores cuyo NIF-IVA tiene prefijo de otro país de la UE (`nifPrefijoUE`; España fuera; Grecia = EL). Base sin IVA por trimestre. Sin NIF no se supone el país: se avisa. El umbral y las casillas los confirma el gestor (la hoja incluye bienes y servicios: la app no los distingue).
  · **Comisiones de delivery en el 347** (aplicado): cada plataforma es un «proveedor» con su NIF (campo nuevo en Mi Negocio → Plataformas). Con ISP cuenta la base; con factura real de la plataforma en Gastos Variables no se cuenta dos veces. Plataformas sin NIF se avisan en la hoja de avisos.
  · **Módulos** (aviso, sin cifra nueva): la app NO tiene tope de exclusión (las cifras de 250.000 / 125.000 € son de prensa, no del BOE, y no se meten sin fuente). Ahora avisa de que el límite lo comprueba el gestor y de que las subvenciones no entran en el rendimiento de módulos (`calcularModulos` no las lee).
- **Plan 360, Visión global y «Herramientas»/«Legal»** (6/11): ⚠️ **«Herramientas» y «Legal» NO son pantallas, son capítulos del manual** (`herramientas`, `legal` en js/manual.js); no hay `view-herramientas` ni `view-legal`. Las funciones de «Herramientas» viven en otros sitios: Visión global (botón del selector de negocios, `openVisionGlobal`/`renderVisionGlobal` en js/core.js), «Pregúntale a tus números» (`abrirPreguntaNumeros`, js/idr.js) y el Asistente de IA (Mi Negocio). Con eso, **el diseño nuevo está en TODAS las pantallas de la app**. Plan 360 ya llevaba el estilo; se añadió `view-plan360` a `GG_VISTAS_NUEVAS` y los estados de tarea del día son ámbar (pendiente) / verde (hecha) / rojo (no hecha). Visión global ya no tiene estilos sueltos: clases `.vg-*` (conservan los ids que lee `test/vision-global.mjs`: `vg-total`, `vg-total-netas`, `.vg-negocio`, `.vg-netas`, `.vg-sin-datos`). El capítulo Legal se contrastó con la app: los doce rótulos que cita existen.
- **Web pública 2.0** (6/11, `reservagastrogoan.html`, `test/web-publica-pasos.mjs`, semilla compartida `test/_semilla-publica.mjs`): reservas y pedidos **por pasos** (`wzState`, `wzIr`, `wzValidar`; reservar = Cuándo → Tus datos → Confirmar; pedir = Elige → Tus datos → Confirmar). ⚠️ **Los campos, sus ids y `submitReserva()`/`submitOrder()` son los de siempre**: los pasos solo muestran u ocultan secciones, así que ninguna regla de negocio cambió. Si un envío falla por un campo de un paso anterior, `markFieldInvalid()` → `wzMostrarCampo()` devuelve al cliente a ese paso. `wzValidarDatosPedido` repite (sin reservar franja) las comprobaciones de `submitOrder` para avisar antes: obligatorios, email, horario, cierre de cocina, antelación y código postal fuera de zona (con radio configurado la geocodificación sigue siendo del envío).
  · **Cabecera que se adapta al logo** (`ggTonoLogo`): estaba SIEMPRE negra y un logo negro —y hasta el nombre, `--brand2` = tinta sobre tinta— desaparecían. Se mide el logo en un canvas: oscuro → franja clara; claro → franja de tinta (`hd-oscuro`); si el navegador no deja medirlo (imagen de otro dominio) → tinta con placa blanca (`hd-placa`). El idioma va en la esquina para que la cabecera sea compacta. La cabecera enseña dirección, horario, teléfono (enlace `tel:`) y email (enlace `mailto:`); la barra Reservar · Take Away · Delivery va centrada.
  · **Menús y Carta son dos vistas** (`menuModoActual`, `menuSetModo`, selector `.seg`): Menús = una tarjeta por menú; al tocarla se abre en una hoja (`abrirHoja`, `.is-sheet`) con todos sus apartados numerados, el suplemento y el total en el botón. Carta = carpetas con el nº de platos y lo que ya llevas, buscador que cruza toda la carta (`menuBuscar`, actualiza solo `#menu-results` para no perder el foco) y cabecera fija para volver. Cada plato lleva «Añadir» → − n + (`dishCtlHtml`, `dishCtlRefreshAll` se llama desde `renderCartSummary`: **toda mutación del carrito pasa por ahí**).
  · **El botón «Continuar» del pedido** dice lo que falta (vacío, mínimo) y lleva el total (`wzNavActualizar`); en PC y tablet va una sola columna centrada (≥768 px, 640 px): un resumen lateral «Tu pedido»/«Revisa y confirma» se probó y se QUITÓ a petición del dueño, porque el resumen ya está al final de la hoja y repetirlo no aportaba. **Horas con un toque** (`updateOrderSlots`): los huecos reales del día (horario + antelación + cierre de cocina), «Cuanto antes» primero.
  · ⚠️ **El aviso del email mentía**: decía «Te mandaremos aquí la confirmación y el enlace…» pero la app NO envía correos al cliente (EmailJS se quitó el 7/09; lo que hay es el seguimiento en vivo y «Accede a tu reserva»). Ahora dice para qué sirve de verdad (encontrar la reserva y que el restaurante pueda escribir). `test/web-publica-pasos.mjs` lo vigila. Regla de la casa: **no prometer en la web pública nada que la app no haga.**
  · **Efectos** (6/11, bloque «EFECTOS» del CSS): todo lo que se mueve va dentro de `@media (prefers-reduced-motion:no-preference)` (lo vigila la prueba). Transición entre pasos con dirección (`wzState.dir` → `data-dir="fw|bk"`, entra por el lado al que se va) y contenido en cascada; progreso que se rellena con ✓; etiqueta «Paso N de 3»; el control del plato «salta» al añadir, la línea se resalta y el botón «Continuar» late. ⚠️ **El deslizamiento lateral hacía asomar scroll horizontal en 320 px mientras duraba**: se recorta con `.wrap{overflow-x:clip}`; no quitarlo. No animar `.cl-l` ni `#menu-results>.dish`: se repintan en cada pulsación/tecla y parpadearían.
  · **Entrada y pedido (6/11, 2.ª tanda)**: ⚠️ **ya NO hay pestañas.** Con varios servicios el cliente ELIGE al entrar (`renderServicios`: una tarjeta por servicio); con uno solo entra directo; el QR de mesa entra directo en «Pedir en mesa». Dentro, `serviceBarHtml` (chip del servicio + «Cambiar» → `volverAServicios`, que avisa si ya llevaba algo). **Cada plato es UNA tarjeta que es el botón** (`.dc`, 2 por fila en móvil y 3 desde 600 px; `dishTap`): tocar añade, la cantidad va en la esquina y el «−» solo aparece con cantidad; `dishCtlRefreshAll` actualiza las tarjetas EN SU SITIO (no recrea el botón: se conserva el foco). La **bandeja «Tu selección»** (`#wz-tray`, `trayActualizar`, se pinta desde `wzNavActualizar` → toda mutación del carrito la actualiza) va pegada abajo en el paso «Elige» y se despliega con − n + para ajustar sin salir de la carta. Carpetas de la carta pequeñas (3 por fila). **Descripción del plato**: se escribe en la **Ficha técnica** («Descripción en carta», `ficha.descripcionCarta`, 140 letras) y la ven el cliente (tarjeta del plato) y el camarero (ⓘ del TPV, `renderDishInfoModalHtml`); `platoDescripcion(p)` (js/menu.js) manda la ficha y, en un plato manual sin receta, el propio `p.descripcion` (botón «Descripción» de Oferta, solo en esos); `cartasParaElEspejo()` publica la carta con la descripción ya resuelta SIN tocar `DB.cartas`. Prueba: `test/descripcion-plato.mjs`.
  · **Subpantallas** revisadas (error, saturación, elegir local, encuesta NPS, «Accede a tu reserva», seguimiento del pedido, gestión/edición/cancelación de la reserva, pago, pedido en mesa, privacidad). ⚠️ **Esta web NO carga la fuente de iconos de la app**: un `<i class="ti ti-…">` sale como una caja vacía (la pantalla de saturación llevaba uno, y un emoji); la prueba exige cero `class="ti ti-`. `--amber` no existe en esta página: el icono de aviso es `var(--red)`.
  · Los textos nuevos son `I18N_WZ` (claves `wz.*`, es/ca/en); la prueba exige que existan en los tres. `renderTabContentPreservingForm` ya se usa también al cambiar de idioma (antes se vaciaba lo escrito). Un cliente que en `setTipCustom` escribía la propina «Otra» solo podía poner UNA cifra (el resumen se repintaba y perdía el foco): arreglado.
- **Manual de uso + tour guiado rehechos** (2/11, **js/manual.js**, `test/manual.mjs`): `MANUAL_CHAPTERS` (25 capítulos, `{id, area, title, content}` en es/ca/en, con HTML) vive ahora en su fichero, ya no en app.js. Áreas del índice: Empezar · Cocina · Sala · Gestión · Ayuda (`MANUAL_AREAS`). Diseño: índice agrupado por áreas (en móvil, un botón con el capítulo actual que despliega la lista), capítulo en columna de 780 px con «En este capítulo» (saltos a cada `<h4>`), buscador que filtra capítulos y **marca lo encontrado** (`mark.mnl-hl`), anterior/siguiente e imprimir. Clases `.mnl-*`; las de contenido (`.manual-step`, `.manual-tip`, `.manual-warning`, tablas) siguen siendo las de siempre. `openManualAt(id)` abre un capítulo concreto. ⚠️ **Al cambiar una pantalla hay que cambiar su capítulo en LOS TRES idiomas**, con los nombres de botones tal cual los ve el usuario (la prueba exige los mismos `<h4>` en los tres). Los capítulos los escribieron agentes contra el código; **conviene que el dueño los lea** (hay un puñado de textos de la app que no cuadran con ellos, ver la lista que dejó la sesión del 2/11).
  · **Tour** (`TOUR_STEPS`, js/ui.js): 48 pasos con textos nuevos en los tres idiomas (`tour.sN.*` en i18n.js). `target` puede ser **una lista de selectores** (el primero que exista y se vea); sin objetivo se resalta el primer bloque de contenido de la pantalla, no la pantalla entera. Teclado: ← → y Escape. El Centro de ayuda (`HELP_FAQS`, js/ui.js) **sigue con textos viejos** (habla de «Carta», de añadir notas con extras…): pendiente de repasar.
- **Manual: portada de cinco botones y tour que no tapa (8/11, pedido del dueño)**: al entrar al manual SOLO se ven los cinco botones (Empezar · Cocina · Sala · Gestión · Ayuda, `.mnl-area`, con su descripción y cuántos temas
  tiene); pulsar uno enseña los temas del grupo (`.mnl-tema`: título + una frase, `MANUAL_RESUMEN`) y pulsar un tema lo lee. Tres niveles con estado `manualArea` / `manualChapter` (-1 = ninguno); «atrás» sube un nivel;
  cada vez que se entra al manual sale la portada (`manualAlEntrar`), salvo `openManualAt(id)`, que abre directo (`manualDirecto`). Anterior/siguiente se mueven DENTRO del grupo. El buscador (arriba, discreto) sustituye
  la portada por la lista de temas que contienen el texto, de cualquier grupo, y marca lo encontrado al abrir uno. ⚠️ Un tema nuevo necesita su frase en `MANUAL_RESUMEN` (es/ca/en).
  **Tour** (`tourPositionUI`, js/ui.js): la burbuja NO puede tapar lo explicado. PC/tablet: va a la derecha, izquierda, debajo o encima, el primer sitio donde cabe sin solaparse (flecha en ese lado); si lo explicado es
  enorme se ACOPLA a un lateral (`.tour-bubble-dock`) y el foco se recorta. Móvil (<640 px): hoja inferior (`.tour-bubble-sheet`, dos botones de 48 px) y antes de pintar el foco se desplaza lo explicado a la franja
  libre de arriba (`tourScrollTarget`); el foco se recorta por donde empieza la hoja. La prueba (`test/manual.mjs`) mide el solape burbuja/foco en los 48 pasos a 1280 y 390.
- **Barredor de ventanas** (`test/ventanas-todas.mjs`, 8/11): pulsa los botones de cada pantalla (y los de dentro de cada ventana y los menús ⋯), mide cada ventana que se abre (cortado, palabras partidas, letra < 11 px, toque
  < 36 px, campos < 16 px en móvil) y, con `SHOTS=<carpeta>`, la fotografía. `ANCHO=360 node test/ventanas-todas.mjs`. Salieron: el modal de mermas usaba `form-group` (clase que no existe: etiquetas en línea) y cinco botones
  de WhatsApp con `style="background:…;color:#fff"` (la trampa de `btn-fino`: texto blanco sobre blanco) en recordatorio de reserva, aviso de reserva, premio de fidelidad, aviso de pedido del TPV y el de core.js.
- **Panel de Control** (2/11, js/finance.js `renderDashboard`, `test/panel.mjs`): tarjetas con el diseño nuevo (`view-dashboard` en `GG_VISTAS_NUEVAS`). **Los gráficos de barras ya no existen**: `dashSerieHtml(serie, opts)` pinta cualquier serie como curva con área (SVG que se estira + puntos, etiquetas y meses en HTML encima, así el texto no se deforma ni hace scroll lateral; cada punto es un botón de 44 px que pone su cifra en el titular, `dashSerieVer`). Ventas, gastos y resultado del año son UNA tarjeta con pestañas (`dashTrendPintar`, el mes en curso va marcado como parcial); las ventas por hora usan la misma función con «Hora punta».
- ⚠️ **WhatsApp siempre por `whatsappDeTelefono`**: `wa.me/612345678` (sin prefijo de país) no abre ningún chat y estaba en media docena de sitios (recordatorios y avisos de reserva, premio de
  fidelidad, aviso de pedido del TPV, Promoción, lista de Clientes). Un fijo avisa y no abre nada. Al escribir un `wa.me` nuevo, usar el helper.
- ⚠️ **Un fichero JS nuevo se da de alta en CUATRO sitios**: `build.sh`, las etiquetas `<script>` de `index.html` (las usan las pruebas que cargan el HTML de desarrollo, p. ej. `apple.mjs`),
  y la lista de `test/estatico.mjs` y de `test/apple.mjs`. Olvidar `index.html` no rompe `dist/` pero sí esas pruebas.
- **Cambios de precio** (30/10, `openSubidasPrecioModal` / `abrirCambiosPrecio('suben'|'bajan')`): el precio de un producto
  cambia por tres vías —Mega Lista, «precio albarán» al recibir, o factura leída por la IA— y cada cambio queda en
  `DB.preciosHistorial`. La ventana tiene dos pestañas (suben / bajan, con su impacto o ahorro al mes) y, por cada subida,
  **qué le hace a cada plato** (`platosAfectadosPorPrecio`: coste con el precio de antes y de ahora, también por elaboraciones
  base) y **el PVP que mantiene el food cost objetivo** (`geFoodCostObjPct`; coste ÷ objetivo, con IVA, a 10 céntimos).
  «Aplicar» (`aplicarPvpSugerido`) lo propone y pide confirmación; nunca se cambia solo. También cambia el precio en las
  cartas donde está el plato, para que el TPV no se quede con el viejo. Prueba: `test/cambios-precio.mjs`.
- **Catálogo de iconos de comida** (462 desde el 7/11, antes 224; entran a Oferta, Mega Lista y Escandallo por el mismo selector):
  `tools/iconos-comida-lista.txt` → `generar-iconos-comida.mjs`. Orígenes: `t:` Tabler, `l:` Lucide, `p:` Phosphor (de trazo, los de
  siempre) y **`f:` Fluent Emoji High Contrast (MIT), `m:` Material Symbols y `c:` Mingcute (Apache-2.0)**, que son glifos RELLENOS
  (se envuelven en `<g fill=currentColor stroke=none>`). El generador necesita los paquetes npm descomprimidos (`@tabler/icons`,
  `lucide-static`, `@phosphor-icons/core`, `@iconify-json/{fluent-emoji-high-contrast,material-symbols,mingcute}`) y, para que pese la
  mitad, `SVGO=<node_modules/svgo>` (`npm i svgo@3` aparte). ⚠️ Con las versiones de hoy de Lucide/Tabler faltaban nombres: se usó
  la última de cada una (y una mezcla de versiones de Lucide). ⚠️ **No recortar decimales de un path con una expresión regular**: los
  paths minificados pegan números sin separador («5.04.5» son dos) y redondear el primero los fundía y estropeaba 100 iconos; de eso
  se encarga SVGO. Peso: el catálogo pasó de 83 a 269 KB (28 → 95 KB comprimido), también dentro de `reservagastrogoan.html`.
  `ICONOS_PALABRAS` (js/iconos-comida-uso.js) lleva primero lo específico (sushi, ramen, taco, paella, fondue…).
  El uso (`iconoSeccionHtml`, `iconoSelectorHtml`) va en `js/iconos-comida-uso.js` y `menu.js`, y se copia a `reservagastrogoan.html`.
  Lo guardado: `ic:<clave>`, `ic:none` o un emoji antiguo (se sigue viendo).
- **Oferta**: lo vivo (agotado, raciones) es estado de servicio y manda sobre el borrador al guardar (`ocCopiarVivo`).
- **Comandas**: un vale nuevo cuando la mesa pide otra vez a los 8 min de que el actual tenga comida disparada; modo
  caos por mesas; pase; incidencias; todo el camino de avanzar platos pasa por `avanzarLineasCocina`.
- **I+D**: tres proveedores de IA (Gemini, Claude, ChatGPT) en la tabla `IDR_PROVEEDORES`; la clave sigue en
  `localStorage`. Los tres aceptan el preflight CORS desde el dominio, pero **nunca se han probado con una clave real**.
- **Proveedores**: la tarjeta es el nombre + ficha / editar / eliminar; todo lo demás vive en la ficha. **WhatsApp solo
  con móviles** (`whatsappDeTelefono`: 6/7 en España, con prefijo 34 para `wa.me`; un fijo avisa y no abre nada).
- **Mega Lista**: el precio de compra es **sin IVA** y el IVA va justo al lado (lista y formulario); «por revisar»
  (sin precio / IVA / proveedor), IVA en línea y por carpeta, cálculo en vivo (coste por unidad y con IVA).
- Pruebas que siguen el diseño nuevo: `oferta`, `vales-cocina`, `iconos-comida`, `ia-proveedores`, `subpantallas`,
  `proveedores`, `megalista`, `plegables`, `menu-acciones`, `escandallo`, `fichas`, `pedidos`. ✅ `acceso-alta.mjs` ya pasa (7/11): el selector de idioma de la entrada vuelve a 44 px en móvil y tablet.

## Mi Negocio · ronda del 8/11 (`test/mi-negocio-ronda.mjs`)

- **Reservas por grupo desmarcable**: `saveBusiness` releía el campo del número (aún en pantalla) y volvía a dejar `reservaConfirmManualDesde` en ≥1 justo después de que la casilla lo pusiera a 0. Ahora **manda la casilla**.
- **Plano de sala y mesas configuradas = UN bloque**: crear zona (nombre, nº, botón en una fila) y debajo las mesas en rejilla (`.mn-mesas-grid`, 3 por fila en PC, 1 en móvil), cada mesa con su rótulo «Plazas» dentro. Se quitó la cabecera suelta de «plazas por mesa».
- **Horario especial** (`DB.business.horariosEspeciales = [{id, desde, hasta, motivo, abierto, modo:'turnos', turnos:[{ini,fin}]}]`, también en `CAMPOS_PUBLICOS_DEL_NEGOCIO`): mismo formato que un día de la semana, así que TODO lo que lee el horario lo respeta. `horarioEspecialDe`/`horarioDiaDe` (js/menu.js) y `getTurnosForDate` (app y `reservagastrogoan.html`); el aviso de última hora del TPV y el cierre de caja usan `horarioDiaDe(hoy)`. **Un cierre (`diasCerrados`) siempre gana.** Dos especiales no pueden solaparse.
- **IVA del ticket ya no es «uno solo»**: cada plato/bebida/menú lleva su `ivaPct` (Oferta/Escandallo) y el ticket y la contabilidad ya desglosaban por tipo; el campo de Mi Negocio es solo el **IVA por defecto** de lo que no trae el suyo, con uno para comida (`ticket.ivaPct`) y otro opcional para bebidas (`ticket.ivaBebidasPct`) vía `ivaPorDefectoDe(line)` (js/tpv.js; `ivaVentasPct(line)` en hr.js la usa). Encima, un resumen de los tipos reales de tus productos (`ivaResumenProductosHtml`). ⚠️ La app NO decide qué IVA toca a una bebida alcohólica: eso lo fija el negocio con su gestor.
- **Impresoras y pantallas** (`renderComandaPrintCard`): una línea de estado (`comandaEstadoHtml`: pantalla / sin impresora activa / Bluetooth sin emparejar → sale por el navegador), una tarjeta por impresora con campos rotulados y estado, atajos «Impresora de cocina / de barra / otra» y borrar en el ⋯.
- **Reparto SOLO por códigos postales (8/11, pedido del dueño)**: se quitó el radio (y su geocodificación con Nominatim, y `pendienteVerificar` de la web). `checkDeliveryZone(p, cp)` (reservagastrogoan.html) es síncrona en la práctica: dentro de `p.cpList` pasa, fuera NO deja hacer el pedido, sin lista no restringe (Mi Negocio avisa en ámbar). Lo que entra, se confirma solo. La app **vuelve a comprobar el código postal** al recibir un pedido (`zonaDeRepartoDePedido`, js/core.js): si alguien se salta la web, fuera de la lista no entra solo (`fueraDeZona` + `pendienteVerificarZona`, aviso rojo en el TPV). Guardar Mi Negocio pone `radiusKm=0` y borra lat/lng antiguos.

## «Atrás» en toda la app y Panel de Control v2 (8/11)

- **Atrás** (js/ui.js, `ggRuta*`, `test/atras.mjs`): `navigate()` solo escribía `location.hash` y NADIE escuchaba el «atrás»: cambiaba la dirección y la pantalla se quedaba. Ahora cada pantalla —y cada «página» dentro de una pantalla— es una entrada del historial (`history.pushState`, estado `{gg, i, v, f}`); `popstate` reabre esa pantalla (`navigate(v, false, {historia:true, id})`) con su carpeta, su pestaña y su scroll. Lo recordado vive en memoria por id de entrada (`ggRutaSub`, `ggRutaScroll`), no en el historial: tras recargar solo vuelve la pantalla. **Pestañas y filtros NO añaden entradas**; una «página» sí: se marca con `ggRutaPagina(() => cambiar el estado)` (hecho en detalle de pedido, historial/vales de clientes y los tres niveles del manual). Una pantalla nueva con pestañas recordables se da de alta en `GG_RUTA_PROV` (`guardar`/`restaurar`). ⚠️ Pendiente: la hoja de Escandallo/Fichas y las ventanas (modales) NO son entradas del historial; «atrás» desde ellas sale de la pantalla.
- **Panel de Control v2** (js/panel.js —fichero NUEVO: build.sh, index.html, estatico.mjs y apple.mjs—, `test/panel-v2.mjs`): orden pedido por el dueño: **punto de equilibrio destacado** (con las cifras REALES del mes: costes fijos = ventas netas − variables − resultado de la Cuenta de Resultados; equilibrio = fijos / (1 − % variable); ritmo, previsión, tickets/día y gráfica acumulada frente a la recta del equilibrio) → **Hoy — Atención** → **Reservas, Ventas, Gastos y Resultado** (cada uno con la cifra de HOY y una gráfica de un punto por día, Semana|Mes, flechas y selector de año/mes, tooltip por día, comparación con el periodo anterior, media y mejor día) → Evolución del año → **Análisis de ventas + picos** (el mapa de calor sigue el mes elegido) → **Clientela** (con/sin ficha, edad media, matriz 2×2 frecuencia × gasto por visita, canal, comida/cena, entre semana/finde) → Análisis de Platos. El resultado de un día = ventas SIN IVA − gastos del día (`geGastosTotalForRange`, con la parte diaria de personal y fijos); el oficial del mes es el de la Cuenta de Resultados y se enseña debajo. `dashSerieHtml` admite `p.txt` (texto ya formateado) para series que no son dinero. Atención ampliada: pedidos de la web por aceptar, reservas por confirmar, incidencias abiertas, temperaturas fuera de rango, cambios de turno/vacaciones por aprobar, pedidos a proveedor por recibir y cumpleaños de hoy.

## Gestión Económica · auditoría del 8/11 (chat, ayuda, gestor, Pregúntale, franjas, previsión)

- **Chat interno**: lo propio no cuenta como «sin leer» y el canal abierto cuenta cero (`updateChatBadge`); `sendChatMessage` lo marca leído. Ayuda (`HELP_FAQS`) al día. Prueba: `test/chat-ayuda.mjs`.
- **Enviar al gestor**: el paquete lleva además las hojas «IVA por tipo (303)» (`hojaIvaPorTipo`) y «Avisos» (`hojaAvisos`); «Cuota deducible» aplica `deducPct` (gastos variables y fijos); **no** lista facturas de meses futuros ni de antes del primer dato (`geMesConActividad`). Cuentas a mano en `test/paquete-gestor.mjs`.
- **Pregúntale a tus números** (`iaNumContexto`, js/idr.js): el contexto lleva 12 meses, 45 días, punto de equilibrio, impuestos y modelos (`fiscalPrevision`/`fiscalTrazaAnual`), inversiones, gastos fijos, proveedores, clientela agregada (sin datos personales) y glosario; 8 preguntas sugeridas. El modelo solo EXPLICA cifras que calcula la app.
- **Gestión ya no salta arriba** al repintar: `scrollActiveTabIntoView` hacía `scrollIntoView` vertical y `tab()` llamaba siempre a `scrollContentToTop()`. Ahora solo se mueve en horizontal y solo se sube al CAMBIAR de pestaña. Prueba: `test/gestion-scroll.mjs`.
- **Distribución de tesorería sin plantillas**: se quitó `DIST_PLANTILLAS`/`#te-plantilla` (cada negocio pone sus %).
- ⚠️ **Franjas oscuras de la Cuenta de Resultados** (`tr.total`, `tr.total.neto`): las columnas de trimestre y año llevaban `style="background:rgba(0,0,0,.05)"` EN LÍNEA, que gana a cualquier regla: la fila Total se veía con la primera celda negra y el resto gris claro, con el verde vivo y el salmón (pensados para tinta) ilegibles. Ahora son clases `.col-q`/`.col-y` con su variante oscura. **Nunca un fondo en línea en una celda que puede ir en una fila `total`.** El «Resultado neto» es más alto (padding 17 px, letra 1,2 em, filetes de 3 px verde/salmón). Prueba: `test/economia-resultados.mjs` (mide fondo y texto de cada celda).
- **Previsión de tesorería = UNA sola cuenta** (`bcPrevisionCaja`, js/hr.js): Tesorería y «Previsión de liquidez» de Beneficio y caja la comparten. Entra = ritmo medio de CAJA de los 3 últimos meses con actividad (no el resultado contable); sale = modelos pendientes (`obligacionesPendientes`: trimestre en curso + el anterior mientras su plazo siga por delante: el 4T vence el 20/30 de enero) y pagos periódicos con fecha. ⚠️ Los gastos fijos NO mensuales se reparten en el resultado y además se restan enteros el día que vencen: al ritmo se le DEVUELVE su parte mensual (`gfMonthlyImporte`) o se descontaban dos veces. Sin saldo anotado enseña la variación; con saldo, el saldo previsto. No incluye el impuesto anual (Sociedades en julio, Renta en junio) salvo pagos a cuenta: lo dice la tarjeta. «Dinero disponible» también usa `obligacionesPendientes`. Prueba: `test/ge-prevision-caja.mjs` (cuentas a mano).
- Verificado sin cambios (con sus pruebas a mano): Cerrar mes (`cierres`, sincroniza como lista de nombres), Conciliación bancaria (esperado = cierres + cobrado sin cerrar; ✓ si ≤ 1 €), «Dinero que no es tuyo», calendario de pagos a Hacienda, Beneficio y caja (el puente suma/resta cada concepto con el signo correcto), Punto de equilibrio (`peCalcular`), cotización 2026 (`SS_2026`: 32,15 / 33,35 % empresa, 6,50 / 6,55 % trabajador). Escalas y tipos del IS verificados el 6/11 (ver Auditoría fiscal).
- Límite declarado de la conciliación: una venta con tarjeta anulada DESPUÉS de cerrar la caja sigue contando en el esperado del cierre; el banco devolverá ese importe en otra fecha.

## Web de reservas y pedidos · tanda del 8/11 (norma de confirmación, entrada, menú por pasos, «i»)

⚠️ **NORMA DEL DUEÑO (8/11), la más importante de la web pública: si hay sitio (y tiempo, en un pedido), la reserva o el pedido se ejecuta SOLO, sin que nadie confirme nada.** Solo se pide confirmación a mano para un **grupo** (≥ `reservaConfirmManualDesde`, que además la web ni deja reservar) y mientras una **señal / pago con tarjeta** no esté confirmada por el banco. Los avisos de «reserva nueva / pedido nuevo» del TPV son otra cosa y se mantienen.
- **Reserva**: la web ya reserva mesa y aforo de forma atómica; si lo consigue (o el negocio no tiene mesas configuradas) enseña «confirmada» de inmediato (`reservaOptimista`, `resRecienEnviada.status`). La app decide lo mismo al recibirla (js/core.js): ahora también confirma sola si el negocio **no tiene ninguna mesa configurada** (antes se quedaba «pendiente» para siempre: el «te lo han de confirmar» que vio el dueño), respetando el aforo del turno.
- **Pedido**: dentro de zona y con el pago ya resuelto (efectivo / tarjeta en persona) la web enseña «Pedido confirmado» de inmediato (`pedidoOptimista`); la app lo acepta sola como siempre (`acceptOnlineOrder`).
- **Entrada** (`renderServicios`): titular grande, estado de apertura calculado del horario («Abierto ahora · hasta las 23:30», `estadoAperturaHoy`), mosaicos `.svc-tile` con icono, datos útiles (`metaServicio`: tiempo, mínimo, envío) y flecha; el primero va relleno con el color de marca. La dirección de la cabecera abre **Google Maps** (el enlace `gmaps` del negocio si es una URL; si no, una búsqueda con la dirección). Los colores del negocio (`brandColor`, `brandColor2`) ya se aplican a toda la web (`aplicarColoresMarca`, con oscurecido automático hasta el contraste mínimo).
- **Menú por pasos** (`openMenuModal`, `menuStepIr`, `menuOpcionElegida`): un apartado cada vez (primeros → segundos → postres); elegir avanza solo a los 260 ms, «Atrás» corrige, el último botón dice «Añadir · total» con suplementos. Se pintan todos los apartados y se muestra uno (`confirmAddMenuFromModal` lee los radios de todos).
- **«i» en todos los platos y opciones de menú** (`dishInfo`, `optInfo`, `infoPlatoHtml`): descripción y alérgenos; sin alérgenos declarados lo dice, y recuerda avisar de una alergia grave. En una opción de menú se despliega bajo la opción (no se puede abrir otra hoja encima sin perder lo elegido).
- **Tarjeta de plato compacta** (`renderMenuDishesHtml`): un botón `.dc-main` cubre la tarjeta y lo demás se pinta encima con una rejilla propia (nombre + «i» / precio + «−» y «×N»): la cantidad ya no se solapa con el plato de al lado.
- **Hora de recogida/entrega**: sin campo manual (`#o-time` es `hidden`); solo huecos viables (`updateOrderSlots`, todos, no 8), «Cuanto antes» primero, y mensaje si no queda ninguno. El margen «última reserva antes del cierre» se aplica a **cada turno** del día (`slotsDelDia`), así que vale también para turno partido.
- Cabecera con filete de marca y datos como fichas (solo en la entrada y en pantallas anchas: en móvil, dentro del pedido, sigue compacta).
- Pruebas: `test/web-publica-pasos.mjs` (menú por pasos, «i», hora sin campo, norma de confirmación).
- **Efectos «gran cadena» (9/11, 2.ª pasada)**: la entrada lleva una **banda de marca a pantalla completa** (`.hero-top`, sale del contenedor con `box-shadow`+`clip-path` y `.wrap:has(.svc-hero){overflow-x:visible}`: el recorte lateral del `.wrap` es para las transiciones de los pasos y aquí no hay ninguna) con **iconos fantasma de las propias secciones de la carta del negocio** (`heroIconosHtml`), titular que entra con tracking, mosaicos con **foco que sigue al puntero** (`--mx/--my`) y **botón «Continuar» con brillo**. Al añadir un plato, un punto **vuela a la bandeja** (`volarAlCarrito`, Web Animations), la tarjeta destella (`.flash`) y el contador rebota (`.tray-n.bump`). Al ver una reserva o pedido confirmado sale **confeti** una vez por referencia (`confetiCelebra`). Todo respeta `prefers-reduced-motion` (JS: se comprueba con `matchMedia`; CSS: dentro de `no-preference`). Ya no hay ficha «primera» rellena: el color de marca vive en la banda.
  **3.ª pasada (9/11)**: indicador de pasos con **círculos numerados** (el hecho lleva tick, el actual crece; ⚠️ el texto del círculo hecho se oculta con `color:transparent`, NUNCA con `font-size:0`: la prueba de letra < 11 px lo cuenta), fichas de datos del servicio que fluyen (`.chips`), horas con elevación al pasar y la elegida en verde de marca, tarjetas de menú que se elevan, degradado sobre la barra inferior fija y barra superior de 4 px de marca en cada paso.

## Cierre de pendientes del 9/11 (liquidación anual, subpantallas de la web, reloj simulado)

- **Previsión de tesorería con la liquidación anual** (`liquidacionAnualPendiente`, js/hr.js, dentro de `obligacionesPendientes`): el pago grande del año —Impuesto de Sociedades (modelo 200, hasta el 25/07) o Renta (modelo 100, hasta el 30/06)— entra en «Previsión de tesorería» y en «Previsión de liquidez» mientras su plazo siga por delante. Importe = impuesto del ejercicio cerrado (`fiscalTrazaAnual(año-1).impuestoAnual`) − lo ya pagado a cuenta (202/130/131 de ese año); si sale a devolver no resta. ⚠️ Es una ESTIMACIÓN (no descuenta retenciones soportadas ni deducciones que solo conoce el gestor) y la tarjeta lo dice. «Dinero disponible» solo la cuenta si vence en 30 días. Marcar `fiscalClave(año, 3, '200'|'100')` como pagado la quita. Prueba con cuentas a mano (IS micro 19.300 €): `test/ge-prevision-caja.mjs`.
- **Web pública, subpantallas**: «Cocina a tope» con icono, texto y botón de llamar; encuesta NPS con botones grandes (rojo del 0 al 6, verde del 7 al 10); el botón del último paso dice **«Confirmar mi reserva» / «Confirmar pedido»** (ya no «Enviar solicitud»: la norma es que se confirma sola); el color SECUNDARIO de la marca tiñe los pasos hechos y las flechas de la entrada. Manual (capítulo «Reservas y Pedidos Online», nuevo apartado «Pedir y reservar: lo que verá tu cliente, paso a paso») y Ayuda (pregunta «reserva no se confirma») al día en los tres idiomas.
- **Pruebas con OTRA fecha y hora** (`test/_reloj.mjs`): precarga que desplaza `Date` en cada página de Chromium sin tocar ninguna prueba: `GG_FECHA=2026-11-15T23:30 NODE_OPTIONS="--import $PWD/test/_reloj.mjs" bash test/todo.sh`. Es lo que caza las pruebas que solo pasan a ciertas horas o días (un lunes fallaron «Mi puesto» y el Panel; por la noche, el calendario de reservas). No cambia el reloj del servidor ni el de Node.

## Vídeo en un móvil real (16/11): lo que las pruebas NO cazaban

El dueño grabó 18 min de la app en un Android real y salieron 100+ fallos que `movil.mjs` no veía. Detalle en `reports/video-movil/` (RESUMEN, notas por tramo y PENDIENTES). **Norma del dueño: lo pendiente se hace entero; la vista en móvil es prioridad.** Normas nuevas, cada una nació de un fallo real:
- **Una fila de «nombre + chips + importe + botones» usa `.gg-fila` / `.gg-fila-nombre` / `.gg-fila-extra`** (al final de `css/styles.css`): en ≤520 px el nombre ocupa la primera línea y lo demás pasa debajo. El nombre se quedaba en 40-100 px y se partía a mitad de palabra. **Prohibido `word-break:break-all` y `overflow-wrap:anywhere`** salvo en URLs y códigos.
- **Toda tabla de más de tres columnas en móvil** pasa a tarjetas (`.table-cards`, con el rótulo de cada celda en su propia línea) o lleva scroll con la primera columna fija (`.tbl-scroll`). Tesorería, Cuenta de Resultados y Ventas por día se cortaban por el borde y se montaban las cifras. **Los alérgenos nunca se recortan.**
- **Nunca texto de relleno visible al cliente** («(Contenido pendiente de definir)» salía 25 veces en el Plan 360º). Una tarea sin contenido no se pinta ni cuenta (`plan360TareaReal`).
- **Las pruebas de móvil deben usar datos reales y textos LARGOS**: nombres de negocio de 20 letras, tablas con ventas de verdad, mesas con 8.000 minutos, tareas atrasadas de muchos días. Con cuatro filas de ejemplo cabe todo.
- **Campos de importe y cantidad: `inputmode="decimal"`** (salía el teclado de letras).
- **Tiempos largos legibles** («hace 2 d», nunca «8662'»); **fechas con `fechaImpresaLegible`**, nunca `2026-11-11`; plurales con el mecanismo de i18n («1 plato»).
- **Un solo «Volver»** (`common.back`) en toda la app; un aviso (`.toast`) nunca tapa un botón principal ni se enseña vacío.
- **Pestañas/filtros largos**: `.gg-pest-col` + `ggPestColapsables` (en móvil, la opción marcada y «Más»). Ayudas largas: `.gg-ayuda` tras un «?».
- **Los mensajes automáticos del chat** (`sys`) se componen en el idioma de quien los lee, no el de quien los genera.
- **Cada cierto tiempo, grabar un vídeo de la app en un móvil real** y revisarlo tramo a tramo (10 s): las pruebas miden lo que se les ha enseñado a medir.

## Barrido de toda la app y `CONTROL_CALIDAD/` (7/11, noche)

El dueño pidió revisar **toda** la app, no solo las pantallas elegidas, con el prompt maestro. Se hizo SIN cambiar la identidad
(el rediseño total sigue revertido): se capturó cada pantalla con el negocio de prueba lleno, a 390 y 1280 px, y se corrigió lo que
estaba mal. `CONTROL_CALIDAD/` guarda inventario, seguimiento por página (con la cobertura REAL de cada métrica), incidencias,
pruebas, sistema de diseño, continuidad e informe. **Léelo antes de volver a auditar: dice qué NO se ha mirado.**
- ⚠️ **Lo marcado o elegido va en verde oliva, nunca en negro** (pestañas, selectores, horas). Había negro en Gestión Económica y en
  controles de la web pública. Al pasar el ratón: fondo crema + borde verde. Sin raya negra gruesa sobre cada tarjeta ni barras de acento.
- ⚠️ **Un módulo nuevo en una carpeta necesita sus textos `module.<carpeta>.<id>.name/.desc` en es, ca y en**: el de I+D de Sala salía
  como `module.sala.idr.name`. Lo vigila `test/claves-sin-traducir.mjs` (todas las vistas × 3 idiomas).
- Franjas de cifras en móvil: con celdas impares la última ocupa la fila entera (`.st-resumen`, `.grid-N:has(> .kpi)`).
- En Gestión Económica las pestañas van ANTES del aviso y la lista de pendientes (`.ck-det`, plegada en móvil).
- ⚠️ Para capturar `home` hay que quitar `#app-splash`; si no, sale la pantalla de carga.
- `movil.mjs` ahora incluye `idr`, `idr-sala` y `plan360`.
- Decisiones del dueño abiertas: `landing.html` y `catalogo.html` (identidad antigua, no se publican) y los emojis de los paneles privados.

## Vista móvil revisada de verdad, en cinco anchos (7/11)

El dueño dijo que la vista móvil era «lo peor de la app». Se capturó cada pantalla y cada pestaña interna, **desplazándola entera**, a 320,
360 y 390 px (y la prueba nueva mide 320, 360, 390, 412 y 430). Lo que salió y conviene no repetir:
- ⚠️ **Todo campo (`input`, `select`, `textarea`) a 16 px o más en móvil.** Con 13 px, Safari de iPhone AMPLÍA toda la página al tocarlo y
  no vuelve solo. Lo cumple la regla del final de `styles.css`; no escribir `font-size` menor en un campo.
- ⚠️ **`movil.mjs` solo mira la PRIMERA pestaña de cada pantalla.** Lo que cuelga de una pestaña (Temperaturas, Calendario, Elaboraciones,
  Novedades…) no se veía. `test/movil-lectura.mjs` recorre 47 estados (con sus pestañas) + 7 ventanas × 5 anchos y exige: campos ≥16 px,
  ningún texto aplastado en una columna de letras y nada cortado por el borde (**por la izquierda nunca se perdona**, aunque esté dentro de
  un scroll; por la derecha sí). Está en `todo.sh` (P163) y se comprobó que falla sin los arreglos.
- **Mi Negocio es un acordeón en móvil** (`mnAcordeonAplicar`, `mnToggle`, `mnAbrirDe`): 16.854 px → 2.103 px plegado. Lo abierto se guarda en
  `MN_ABIERTOS` porque guardar repinta todo. **Cualquier salto a un campo de Mi Negocio desde otra pantalla tiene que llamar a `mnAbrirDe(el)`
  antes de `scrollIntoView`/`focus`** (si no, el campo está oculto). El índice «Ir a:» es un desplegable en móvil (`.mn-indice-sel`).
- **Secciones plegables en móvil** (`.gg-plegable`, `ggAccPreparar`/`ggAccAlternar` en js/ui.js, 7/11): el Panel de Control y Tesorería medían
  14.047 y 5.164 px. Una sección con `class="gg-plegable"` (y su h3/h4/`.ge-sec-head` como cabecera directa) enseña solo la cabecera en móvil;
  `data-acc-abierto="1"` = abierta de partida. El estado se recuerda por clave porque estas pantallas se repintan enteras. Un `MutationObserver`
  la prepara cuando aparece contenido nuevo. En PC no hace nada. Para plegar otra pantalla basta con añadir la clase.
- **Carpetas (`.ml-carpetas`: Mega Lista, Stock, Escandallo, Fichas) van de dos en dos en móvil**, con icono y ⋯ arriba y el nombre debajo.
- `movil-lectura.mjs` mide también **dos tamaños horizontales** (568×320 y 667×375) y 15 ventanas.
- Una regla con MENOS especificidad pierde contra `… > *{grid-area:auto}`: en Tesorería dejó el texto en una columna de 13 px. Al mandar algo
  a otra fila de una rejilla, comprobar que la regla gana.
- Los `td` de una tabla convertida en tarjetas (`.table-cards`) heredan anchos de escritorio (`width:1%`): hay que poner `width:auto`.
- ⚠️ **Mi hoja de contacto reducía las capturas y me hizo creer que un ticket de Comandas era estrecho (era el 88 %).** Medir con números
  antes de afirmar un defecto de tamaño.

## Tanda del 7/11 (tarde): Comandas Cocina, Fichas, Escandallo, Proveedores, Oferta

- **Comandas Cocina** (js/tpv.js, `test/comandas-cocina.mjs`): **el nombre del bloque ES el botón** (`button.kt-cn.avanza`
  → `cycleGroupEstado`): un toque avanza todo el bloque y cada plato sigue avanzando solo. **Ya no existe el botón grande de pase
  (`.kt-big`)**, ni en los tickets ni en el modo caos (ahí el nombre de la ronda es el botón). Cocina = solo cocina:
  `esLineaDeBebida(line)` (marca `bebida` o plato de una carta de SALA) filtra TODO lo que pinta esta pantalla, también las
  alergias (las de un mojito se colaban en el aviso). Diseño calmado: sin tintes de curso, sin animaciones (anillos, latidos,
  franja corriendo) y **borde de 2 px por comanda**; el estado se lee en la etiqueta y en una raya fina a la izquierda.
- **Fichas técnicas**: los pasos se LEEN por defecto y cada uno tiene su lápiz (`fichaPasosEdit`, `fiPasoEditar/Listo`; un paso
  nuevo o vacío se abre solo, y mover/quitar pasos corrige los índices); **ya no hay temperatura por paso** (ni al editar, ni al
  guardar, ni en el impreso ni en «Mi puesto»); los **alérgenos van arriba**, bajo la cabecera.
- **Escandallo**: food cost junto al PVP (rejilla de 2 columnas) con el objetivo del negocio debajo (`geFoodCostObjPct`); el
  semáforo (hoja y tarjetas) se mide contra ese objetivo, ya no contra un 28/35 fijo.
- **Proveedores**: chip «Todos (N)» primero en los filtros. ⚠️ **El envío de un pedido llegaba a Gastos SIN IVA** (y el total del
  pedido no lo llevaba): ahora el importe se entiende sin IVA, hay «IVA del envío» en la ficha (`envioIva`, 21 % por defecto,
  `providerShippingIvaPct`), el gasto lleva `iva` y `envio:true`, y el total suma el IVA. Prueba: `test/envio-gastos.mjs`.
- **Oferta**: importar del Escandallo = **primero carpetas, luego platos** (`importEscAbrirCarpeta`; lo marcado vive en
  `importEscChecked`; el buscador cruza todo); las opciones de menú salen agrupadas por carpeta (`<optgroup>`). Prueba:
  `test/oferta-importar.mjs`. Y la **norma de espacios muertos** (arriba, en Convenciones).

## Tanda del 7/11 (noche): Pedidos, Stock, Personal, Distribución, APPCC y repaso de Cocina

- **Pedidos** (`renderPedidoResultsList`): ⚠️ el historial parecía no moverse al cambiar de mes/año porque lo pendiente (borrador y enviado)
  sale SIEMPRE y era lo único que había. Ahora son DOS bloques: «Pendientes de recibir» (sin periodo) y «Recibidos · <periodo>» con su
  cuenta, su total y un vacío explícito. Sin proveedor elegido, «Realizar pedido» enseña una tarjeta por proveedor con cuántos artículos
  están bajo mínimo (`pcProveedoresRapidosHtml`). Prueba: `test/pedidos.mjs`.
- **Stock**: con el mínimo cubierto la tarjeta es VERDE y dice «+N sobre el mínimo» / «En el mínimo» (`.st-fila.is-ok`, `.st-tag.ok`); sin mínimo
  no se pinta nada (decisión anterior). En ≥1180 px nombre y controles van en UNA fila; en tablet siguen apilados pero juntos.
- **Rótulos de iconos** (`data-tip`): además del ratón, en táctil salen **manteniendo el dedo 450 ms** (js/ui.js, clase `tip-on`); esa pulsación
  larga NO ejecuta la acción. Personal: el estado (fuera de servicio…) va junto al nombre (una fila menos por tarjeta).
- **Distribución**: las tareas del jefe dicen SIEMPRE «Puesta por el jefe» (antes «por ti» al propietario); las del empleado, «por mí» / «por <nombre>».
- **APPCC → Alérgenos** (`getAllDishAllergens`): una ficha con `bebidaTipo` o una carta «Bebidas…» sin campo `area` cuentan como Sala.
- **Espacios muertos aplicados**: Limpieza › Mantenimiento (título junto a «Añadir equipo»), I+D (carpetas y tipos en una sola fila), Personal.
- Manual de Stock, Pedidos y Personal al día en los tres idiomas.

## TPV · tanda del 8/11 (comanda, mesas, recogido)

- **Comanda en DOS pestañas en todos los tamaños** (`.tp-or-pestana`: «Tomar nota» | «Pedido · N · total»). Una mesa con pedido ya empezado abre en
  «Pedido»; una vacía, en «Tomar nota» (`openTableOrder`). Ya no hay barra inferior ni columna lateral. **Cada línea del pedido va en UNA fila**
  (cantidad, nombre, precio y un «⋯» con nota / marchar / quitar: `.tp-ac-mas`). Lo pide el dueño: «ver la nota con el mínimo scroll».
- **Rondas** (`comandaRondas`, `.tp-ronda`): lo marchado se agrupa por vale («Pedido 1 · hora»…) y lo de comida que se acaba de apuntar sin marchar va aparte,
  «Añadido ahora · por marchar». Con una sola ronda no hay cabeceras. ⚠️ `groupOrderItemsByTanda` ya NO esconde una línea cuya tanda no esté en `order.tandas`.
- **Camarero BLOQUEADO** (candado, `.tp-chip-fijo`): es quien inició sesión; solo el propietario puede reasignarlo.
- **Alérgenos de la mesa**: los 14 como botones (`promptTableAllergens`, `order.tableAllergenList` + `tableAllergenNote`; `tableAllergensTexto(order)` es lo que
  leen el vale impreso y las pantallas de cocina).
- **Fusión de mesas**: ya no pierde los alérgenos, renumera los vales (cocina ve dos tickets, no uno mezclado), suma incidencias y cliente. Cambiar de mesa deja
  `mesaAnterior` (cocina ve «antes: Mesa 4» 45 min) y avisa por el chat de Sala. Parte de cuenta en efectivo valida lo entregado.
- ⚠️ **«RECOGIDO» LO MARCA COCINA** (8/11, revierte la decisión del 1/10): con un bloque «Listo en el pase», su nombre en el ticket pasa a ser el botón
  (`marcarTandaRecogida`; cada plato también, `markLineRecogida`; el panel «En el pase» del modo caos tiene «Recogido»). Sala solo ve «Listo en el pase» y
  **ya no hay «Marchar vale»**: se marcha por grupo o por plato. `checkComandaCierre` ignora también las bebidas sin marca.
- **Impresión auditada (8/11, `test/tpv-impresion.mjs`)**: con «Imprimir» en Mi Negocio (`comandas.modo==='impresion'`) **todo lo que sale solo también se imprime**:
  primer grupo de la mesa, para llevar, bebidas y pedido web aceptado (`encolarImpresionMarchada`: espera 2,5 s desde el último y saca UN vale; antes solo imprimía «Marchar» a mano, así que la barra no recibía NINGUNA bebida). Anular
  algo ya marchado imprime «ANULADO · mesa» en la impresora que toca (`printAnulacionIfEnabled`). **El ticket de cliente** (`printTicket` sin factura) sale por el rollo del aparato
  (`imprimirRollo`: térmica emparejada o `printViaBrowser` con el ancho 58/80 mm); antes abría `window.open`, que bloquean las tablets. La factura completa sigue en A4. **«Cuenta»**
  (`printCuenta`, botón de la impresora en la cabecera del Pedido): la cuenta antes de cobrar, sin número ni IVA y con «no es una factura».
- **Vale regalo como forma de pago** (8/11, `test/tpv-vale.mjs`): en la pestaña «Cuenta completa» del cobro, campo «Vale regalo (código)» + «Aplicar» (`aplicarValeEnCobro`; el código se
  normaliza: sin guiones ni mayúsculas). Solo vales **de importe** vivos (pendiente o parcial); caducado / anulado / canjeado / de experiencia se rechazan con su aviso. `order.valeRegalo={valeId}` y el importe se
  recalcula SIEMPRE del saldo vivo recortado a lo que queda por pagar (`valeAplicadoEnCobro`, dentro de `computeFinalTotal` → `valeAplicado`). Al cobrar: la venta lleva una pata `{metodoPago:'Vale'}` en `pagos`,
  `sale.valeId` y `sale.valeImporte`; el canje queda apuntado en el vale con `venta` (`canjearValeEnCobro`, js/clientes.js) y en su asiento de `DB.ge.vales`. Si cubre toda la cuenta, la venta es «Vale» y no pide
  efectivo ni tarjeta. **Anular la venta devuelve el saldo** (`devolverValeDeVenta`). El cierre de caja lo cuenta en «Otro»: no entra en el efectivo ni en la tarjeta esperadas. **También al dividir la cuenta** (`aplicarValeEnParte`, `part.valeId/valeImporte`): cada parte tiene su campo de vale; un mismo vale reparte su saldo entre las partes (`valeReservadoEnSplit`) y **solo se gasta al cerrar la cuenta entera** (`finalizeSplitOrder`; cancelar el reparto no toca el vale). La venta lleva `valesUsados` y `devolverValeDeVenta` los devuelve todos.
- Pruebas: `test/tpv-comanda.mjs`, `test/tpv-mesas-cobros.mjs`, `test/comandas-cocina.mjs`.

## El «login raro» que sale solo: PIN de área SOBRE la entrada (7/11)

El dueño abrió `app.gastrogoan.com/#promocion` tras muchas horas sin usarla y salió, a la vez, la entrada con «Tu sesión se cerró porque llevaba
muchas horas sin usarse» **y encima el PIN de «Sala»**. Causa (`js/app.js`, arranque): `navigate(hash)` corría ANTES que la pantalla de entrada
(que sale 1,8 s después). Sin sesión, `isOperationalAreaLocked` → `requestFichaGate` abría su ventana, y la entrada se pintaba debajo.
- ⚠️ **Sin sesión válida, el arranque NO navega a la dirección guardada** (`initial = 'home'`) y `showAccessSelectScreen` cierra cualquier ventana
  abierta y borra `areaGatePendingView`. Tras identificarse se llega a Inicio. Con sesión viva, la dirección guardada sigue funcionando.
- La sesión del propietario caduca a las **8 h** sin tocar la app (`ACCESS_INACTIVITY_OWNER_MS`); es a propósito (aparato perdido).
- **El cartel «Tu sesión se cerró porque llevaba muchas horas sin usarse…» se QUITÓ a petición del dueño (7/11)**: la sesión sigue caducando igual, pero la entrada sale sin aviso.
  `accesoAvisoCierreHtml` solo conserva el del empleado desactivado. No volver a ponerlo sin que lo pida.
- ⚠️ **Publicación por tandas: el dueño pidió (7/11) subir a `main` solo cada 4 o 5 cambios**, no cada uno. Entre medias se commitea y se sube la RAMA, sin `deploy/actualizar.sh` ni merge.
- Prueba: `test/acceso-caducado.mjs` (P164): 4 arranques (caducada/sin sesión × Sala/Cocina) + el caso de sesión viva. Falla sin el arreglo.
- ⚠️ En pruebas, ir a la MISMA URL con otro `#hash` NO recarga la página: pasar por `about:blank` para forzar un arranque real.

## Entrada, selector y frase del día (28-29/10)

Cambios guiados pantalla a pantalla por el dueño, partiendo SIEMPRE de la base que ya tenía aprobada
(lo dijo claro: «mejora la base, no la cambies»; un rediseño a dos mitades se descartó al momento).
- **Fondo de entrada** (`--entry-bg`, css/styles.css): luz cálida desde arriba + grano finísimo de papel,
  sin cuadrícula ni resplandores (la cuadrícula «se veía a km que era IA»). Carga, acceso, selector y asistentes.
- **Acceso**: logo gg a la izquierda, del alto exacto de nombre + kit (`--bh`, `--bgap`, `--bkit`); el nombre es el
  logotipo ORIGINAL de gastrogoan.com (`.gg-wordmark`: «gastro» 400, «goan» 600, punto verde).
  Movimiento (todo con «reducir movimiento» apagado): las gg flotan (`gg-flotar`, también en el selector), la
  frase entra la última, brillo al pasar por Propietarios, luz de lámpara que respira y negocios escalonados. Propietarios en el verde de la marca; «Acceso Empleados · Áreas de cocina y sala»; respuesta
  al pasar y al pulsar; al pie, la **frase del día** y la fecha.
- **Barra superior de la app** (29/10): sin «Kit de gestión»; el logo gg + el nombre del negocio (o el logotipo
  «gastrogoan.» si no hay) quedan solos. TODOS los botones (idioma, Negocios, Actualizar, Ayuda, Cerrar sesión)
  con el aspecto del selector de idioma (caja con filete, mono, blanco); el de chat, en verde de la marca.
  Las medidas mínimas de toque de móvil no se tocan. La prueba de traducciones acepta «gastro» y «goan» (la marca).
- **Inicio** (29/10): cabecera «diario» (día a la izquierda en mono, pregunta en Schibsted 300) y tres áreas SOLO con
  icono y nombre: Cocina en blanco, Sala en verde, Gestión en tinta. Sin cifras (viven en el Panel). **Página fija,
  sin scroll** en cualquier tamaño: las tarjetas se reparten el alto que sobra (tope 400 px, 168 en móvil) y el
  sello de versión queda abajo. Se mide con scrollHeight de `#content`; el `padding-bottom` de 92 px del móvil
  se anula aquí con `:has()` y `!important`.
- **Selector de negocios**: no hay tope de negocios por cuenta. Hasta 5 se ven todos; desde 6, buscador y
  lista con desplazamiento propio. Cambiar contraseña / Salir como botones (`.bs-footbtn`).
- **Frase del día** (`js/frases.js`, en build.sh tras i18n.js), fija bajo la tarjeta de acceso, sin caja:
  fecha, la frase (Schibsted) y el autor debajo (mono, verde). **TODAS llevan autor** (lo exigió el dueño:
  «no me sirve que no tenga autor»): hoy son 294 (75 comprobadas en Wikiquote con su fuente, 163 aportadas
  por el dueño) y se repiten en ciclo (`fraseDelDia`). Para llegar a 365 distintas faltan 71 CON autor.
  ⚠️ No añadir frases con nombre de un chef sin fuente: una cita inventada en una app que se vende es un
  riesgo de imagen. Nada de serifa: se probó y se descartó.

## Seguridad rápida (9/10, tras una revisión externa)

- **Cabeceras** en `deploy/{app,admin,reservas}/public/_headers` (nosniff, referrer, HSTS; la app y
  el panel no se pueden incrustar; la web de reservas SÍ, porque el restaurante la puede meter en su
  web). **La CSP está hecha (25/11)** en los tres `_headers` (y copiada idéntica en el Caddyfile del servidor de reservas, que `test/csp.mjs` obliga a mantener igual). ⚠️ Lleva `'unsafe-inline'` en script y estilo A PROPÓSITO: la app lleva el JS y el CSS dentro del HTML; quitarlo exigiría partir los ficheros. Al añadir un host externo (otra CDN, otro API) hay que añadirlo a `connect-src`/`img-src` en las tres copias, o la función falla en silencio en producción.
- **La clave de VeriFactu vive en el aparato** (`verifactuKeyLS`, localStorage), no en `DB.business`:
  igual que la clave de la IA. Hay que ponerla en cada tablet que facture.
- **PIN del PROPIETARIO: 6-12 letras o números** (antes 4 dígitos: 10.000 intentos bastaban, la ruta de la
  cuenta se deriva de usuario + PIN y Firebase no limita intentos). El PIN de empleado sigue en 4 dígitos
  (es local). Los PIN de 4 dígitos ya existentes siguen valiendo hasta que se cambien.
- La cabecera muestra «Nube conectada · hace N s» (`lastSyncOkAt`): última subida confirmada.
- `npm test` ya lanza TODA la batería (`npm run test:smoke` para solo el humo). Dependabot mensual.
- ⚠️ **Pendiente grande**: todo es sesión ANÓNIMA, y `public/$id/requests` (reservas con nombre y
  teléfono) se puede LEER con solo conocer el publicId. Arreglo previsto sin coste: que la app del negocio
  entre con correo y contraseña de Firebase y que las reglas exijan `sign_in_provider != 'anonymous'` para
  leer; la web pública queda anónima y solo escribe. Migrar a los negocios ya dados de alta con el emulador.

## El módulo de I+D (`js/idr.js`)

Un asistente de cocina que crea **elaboraciones base, platos, menús y cartas**
con los ingredientes, los precios y el criterio de ESE negocio. Es la última
capa de la app y se trata igual de bien que el resto.

### Cómo funciona por dentro

- **La clave del proveedor de IA la pone cada negocio** y vive en
  `localStorage` (`gastrogoan_idr_key`), **nunca en `DB.business`**: ese bloque
  se sincroniza con la nube del negocio y cualquier empleado podría leerla.
  Google (Gemini) y Anthropic (Claude), llamados directamente desde el
  navegador. A GastroGoan no le cuesta nada.
- **Tope de 500 consultas al día por dispositivo**, para que nada se desboque.
- **El ADN gastronómico es REQUISITO**: sin cocina, nivel y público no se
  empieza nada. Sin eso el asistente propone cocina de folleto, y una
  propuesta genérica no solo no sirve: quema la confianza en la herramienta.
- **El encargo va antes que la conversación**: precio sin IVA, food cost
  objetivo y —en menú y carta— la estructura (cuántos bloques, cómo se llaman
  y cuántos platos lleva cada uno). Nada viene por defecto: la estructura de
  su carta la decide el hostelero, no nosotros. Ese encargo viaja en TODAS las
  consultas marcado como intocable.
- **No hay guion de pasos.** Lo hubo, y se cayó en cuanto el dueño probó a
  hacer una ensalada (no lleva salsa) y un helado (no lleva guarnición). Ahora
  lleva la conversación el asistente, con el marco de oficio de `IDR_REGLAS`.
- **Las recetas se escriben para UNA ración**, que es como se escandalla un
  plato de carta.
- **Los números los pone la app, no el modelo**: casa los ingredientes con los
  suyos, convierte las unidades y calcula el coste con sus precios. Un plato
  puede engancharse a una elaboración base suya (`{type:'base'}`) y el coste
  se encadena solo.
- **La app juzga lo que propone** (`idrValidarPlato` / `idrRevisarConjunto`) y
  lo que falla vuelve al modelo para que lo corrija antes de que el cocinero
  lo vea.

### Trampas ya pisadas aquí (no repetirlas)

| Síntoma | Causa real |
|---|---|
| "Pregunto y no contesta nunca", sin ningún error | La nube devolvía el bloque `idr` mientras el asistente pensaba y **sustituía la creación entera**, conversación incluida. La respuesta llegaba a un objeto que ya no estaba en `DB`. Solo pasa con la nube conectada: ninguna prueba local lo veía. Ver `fusionarCreacionIdr` y el `cVivo` de `idrEnviarInterno`. |
| El botón se queda en "Pensando…" para siempre | Un fallo al repintar dejaba la pantalla igual, sin aviso. Todo lo que espera está envuelto, y **un turno no puede terminar sin respuesta en el hilo**. |
| Respuesta vacía del modelo | Los modelos que razonan (gemini-3.6-flash) gastan el presupuesto de tokens pensando y devuelven un candidato SIN TEXTO. Se reintenta una vez con el triple de margen. |
| 120 kg de queso en una ficha | El modelo contesta en gramos y el negocio compra en kg. `idrConvertirCantidad`. |
| Avisos de equipamiento falsos | El campo del ADN es una descripción, no un inventario: **solo se puede afirmar lo que NIEGA** ("sin Roner"). Avisar de que no tiene plancha porque no la escribió enseña a ignorar todos los avisos. |
| El food cost solo se miraba por exceso | Un plato al 5% con objetivo del 30% es dinero sobre la mesa o media receta que falta. Y **un menú se cuesta ENTERO por comensal**, no pase a pase. |

### La simulación

`test/simulacion/` corre los cuatro flujos con un bistró catalán completo (28
ingredientes con precios, ADN entero) **sin necesitar ninguna clave**: las
respuestas del asistente están escritas a mano en `respuestas.json`. De ahí
salieron tres fallos que ninguna prueba unitaria veía. Al tocar el módulo,
correrla y comparar `salida/estado.json`.

---

### Antes de dar algo por terminado

```bash
node -c js/<fichero>.js       # sintaxis
node test/smoke.test.mjs      # cálculos de dinero/IVA, stock, recetas
node test/audit-active.mjs    # regresiones de sincronización
node test/cuentas.mjs         # aislamiento entre cuentas — lo que NO puede fallar nunca
node test/sin-salida.mjs      # que ninguna pantalla del alta sea un callejón sin salida
node test/idr.mjs             # el módulo de I+D, 85 casos
node test/permisos.mjs        # los 6 modos de sesión (empleado, edición, reparto)
python3 -m http.server 8950 & node test/traducciones.mjs  # la app entera en es/ca/en, 41 pantallas
python3 -m http.server 8950 & node test/movil.mjs          # 5 anchos de móvil (320-430), vistas Y modales
python3 -m http.server 8950 & node test/visual-audit.mjs   # nada se desborda en 6 tamaños × 25 vistas
python3 -m http.server 8950 & node test/click-audit.mjs    # pulsa los 274 botones visibles de las 31 pantallas
node test/simulacion/correr.mjs  # el I+D entero con un negocio real (ver su README)
bash test/emulador/run.sh     # DOS dispositivos contra un Firebase de verdad (emulador oficial),
                              #  incluido bucle-sync.mjs: que la app no se pase la vida subiendo
bash build.sh                 # regenerar dist/
```

O las 87 de una vez, en paralelo (son independientes; encadenarlas solo
servía para esperar):

```bash
bash test/todo.sh
```

⚠️ **Un solo fallo está aceptado a conciencia**: *"visual real en PC, tablet
y movil"* avisa de los botones compactos de Comandas Cocina (91×25 px, por
debajo del mínimo táctil). Los pidió así el dueño el 9/09 para que no ocupen
media pantalla en hora punta. Desde el 14/09 **sale en amarillo (🟡) y NO
tumba la batería**: se declara con `acepta` en vez de `espera`, diciendo por
qué. Se toleraba de memoria, y eso vale con una persona mirando, pero no con
una comprobación automática — un rojo permanente enseña a no mirar ninguno.
Cualquier OTRO fallo sigue siendo un fallo de verdad, y `todo.sh` sale con 0
solo si no hay ninguno.

**Desde el 14/09 la batería corre sola en cada push y cada pull request**
(`.github/workflows/pruebas.yml`). Antes `npm test` solo lanzaba el humo y
las 87 se pedían a mano, así que una regresión podía llegar a `main` —y de
ahí a Cloudflare— sin que nada la parase. Es gratis: Actions no tiene límite
en repositorios públicos y no crece con las licencias vendidas.

⚠️ Las 84 pruebas de navegador llevan la ruta de Chromium **escrita a mano**
(`/opt/pw-browsers/chromium-1194/...`). El workflow **crea esa misma ruta**
apuntando al Chromium de Playwright en vez de editar 84 ficheros.

Luego commit + `git push -u origin <rama>`. Borrar siempre los scripts de prueba temporales.

### Rama

Trabajo en `claude/beautiful-dijkstra-58bru6`. No abrir PR salvo petición explícita.

### Publicar: un cambio no está hecho hasta que se VE en el dominio

**Cloudflare Pages publica desde `main`, no desde la rama de trabajo.** Un
arreglo que se queda en la rama no llega al dueño: parece que no se ha hecho
nada, y se pierde la tarde diagnosticando un bug ya corregido (pasó el
30/08, cuando el hosting todavía era Render).

Por eso, cada vez que se toque el código, la tanda entera es:

```bash
bash build.sh            # regenerar dist/
bash deploy/actualizar.sh   # copiar dist/ dentro de deploy/  ← si no, se publica lo viejo
git commit && git push -u origin claude/beautiful-dijkstra-58bru6
git checkout main && git merge --no-ff claude/beautiful-dijkstra-58bru6 && git push origin main
git checkout claude/beautiful-dijkstra-58bru6
```

⚠️ `--ff-only` falla en cuanto `main` tiene un commit de fusión propio (o
sea, casi siempre): usar `--no-ff`, que además deja en el historial de qué
tanda salió cada cosa.

Y decirle al dueño **qué sello de versión tiene que ver** (`GG_BUILD`, abajo en
la app, en hora de Madrid). Si ve otro, no está mirando el cambio: no tiene
sentido pedirle que pruebe nada todavía.

---

## Pruebas (Puppeteer) — trampas ya conocidas

**Chromium**: `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`, con `--no-sandbox`. Servir con `python3 -m http.server <puerto>`. Los `.mjs` deben crearse **dentro del repo** (ahí está `puppeteer-core`).

Semilla mínima para entrar sin pasar por la configuración inicial:

```js
Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'}; // si no, aparece el asistente de nube
localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
localStorage.setItem('gastrogoan_owner_login','1');
localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
localStorage.setItem('gastrogoan_owner_pass_prompted','1');
```

⚠️ **NUNCA escribir en la Firebase de producción.** Para probar `reservagastrogoan.html`: bloquear la red de Firebase/gstatic e inyectar `DB` a mano imitando lo que haría `loadBusinessInfo()`.

### Falsos positivos ya investigados — no volver a "descubrirlos"

| Síntoma | Realidad |
|---|---|
| KPI muestra un número que no cuadra | `animateKpiNumbers()` (js/polish.js) anima 600 ms. Leer el DOM antes hace ver cifras intermedias. Esperar ~1,2 s. |
| "La app tarda 6,5 s en cargar" | Artefacto de `waitUntil:'networkidle0'`: espera al fetch de licencias revocadas. El arranque real son ~38 ms. |
| Crash al sembrar datos | Casi siempre **nombres de campo inventados** en la semilla. Verificar la estructura real con grep antes. |
| `DB` es `null` a media prueba | `setViewport({isMobile:true})` **recarga la página** y borra el estado inyectado. Re-sembrar después. |
| Abriendo el HTML como archivo local aparecen datos raros | `file://` y `content://` comparten `localStorage` entre archivos: se ven datos de pruebas anteriores. **Nada de esto le pasa a un cliente que entra por gastrogoan.com.** Probar siempre servido por HTTP. |

### El hueco que dejó pasar dos bugs a producción

Las pruebas corren **en local, sin Firebase**, así que solo cubrían "¿funciona
la app?" y no "¿qué pasa cuando la nube contesta?". Por ahí se colaron dos
fallos que solo aparecen con la nube conectada de verdad:

- **El selector de idioma no hacía nada.** El idioma vivía en `DB.business`,
  que se sincroniza; la recarga de `setLang` cortaba el guardado y la nube
  devolvía el idioma viejo. Ahora vive en `localStorage` (es de cada
  dispositivo, no del negocio).
- **Distribución del Trabajo se quedaba congelada.** Al borrarse un empleado
  en otro dispositivo, `mergeStockField` dejaba su clave puesta valiendo
  `undefined`, y recorrer el mapa reventaba antes de dibujar nada — los
  botones parecían muertos. Afectaba igual a `shifts`, `chatPinned` y
  `shiftHandoffNotes`, que usan esa misma fusión.

### Lo borrado no vuelve: las lápidas

`mergeArraysById` fusiona quedándose con **todo** lo que hay en los dos lados.
Eso está bien para no perder trabajo hecho a la vez en dos sitios, pero
significa que **cualquier cosa borrada aquí vuelve** en cuanto sincroniza un
aparato que todavía la tenía — el móvil que pasó el día apagado. Llevaba ahí
desde siempre y solo se ve con dos aparatos de verdad; lo destapó el emulador
el 1/09.

Lo que faltaba era memoria. La foto de lo último enviado (`lastSyncedSnapshot`)
no basta: en cuanto se sube el borrado, esa foto ya no contiene el elemento y
se pierde el rastro. Ahora se anota en `DB.borrados` =
`{"<bloque>:<clave>": cuándo}`, que viaja como un bloque más y **se suma**
entre aparatos en vez de pisarse (`mergeLapidas`).

- ⚠️ **La lápida se anota SOLA al subir** (`anotarLapidas`, dentro de
  `flushCloudSync`), comparando lo que se va a enviar con lo último enviado.
  A propósito: la app tiene decenas de funciones de borrado y bastaría olvidar
  una para que ese borrado se siguiera deshaciendo, sin que nadie se entere.
- Solo en `ARRAYS_CON_LAPIDA` — donde una resurrección se VE y molesta. Las
  ventas y las comandas no se borran, se anulan.
- **Caducan a los 60 días**, y volver a crear algo con la misma clave quita su
  lápida: si no, una carpeta borrada dejaría su nombre inutilizado para
  siempre.

**Al tocar cualquier cosa que se sincronice, simular la respuesta de la nube**
(`applyRemoteBlock` / `mergeStockField` a mano) y no darlo por bueno solo
porque funcione en local. Los dos casos tienen ya prueba permanente en
`test/audit-active.mjs`, bloque H.

Y mejor todavía, sin simular nada: `bash test/emulador/run.sh` levanta el
**emulador oficial de Firebase** y abre **dos navegadores reales** contra
él. Es el único sitio donde se ve lo que de verdad hace la nube — ahí se
descubrió, por ejemplo, que **Firebase no guarda objetos vacíos**, que es
la raíz del bug de Distribución del Trabajo. Ver `test/emulador/README.md`.

---

## Estado actual (13 sep 2026)

**Veredicto: PUBLICADO Y VENDIBLE — y ahora también en un móvil.** Circuito
completo verificado en producción (ver más abajo). Análisis completo en
`ANALISIS_GENERAL.md` (8 bloques). Lo único que falta ya no es técnico: es
vender la primera licencia a alguien que no sea el dueño.

Verificado con pruebas reales, no solo revisión de código: concurrencia genuina en reservas (20 simultáneas contra aforo 10), volumen realista (500 clientes / 10.000 ventas), inyección XSS, responsive en 3 idiomas × 5 resoluciones × 18 módulos, y una auditoría ciega por una sesión de IA independiente (7,5/10 antes de corregir su hallazgo del hash débil).

### Hecho (14 ago 2026)

- **Reglas de Firebase publicadas** con los nodos del modelo de cuentas (`ownerNames`, `ownerAuth`, `codeClaims`) y con `tenantLookup`, sin el cual **ningún empleado podía entrar desde un dispositivo nuevo**.
- **Alta completa verificada contra la plataforma real**, servida por HTTP: crear cuenta y código en el generador → entrar con usuario+PIN → canjear el código → negocio dado de alta.
- **Campos personalizados de Stripe configurados**: cada venta llega ya con la respuesta de si el cliente es nuevo o repite.
- **Documentos rehechos** con el sistema de diseño real (`build_docs.py`, un solo generador para los cuatro PDF).
- **Acceso de empleado verificado** contra la plataforma real desde un dispositivo que no conocía el negocio (nombre + PIN + código). Con esto, todo el modelo de acceso -propietario y empleado- está probado de punta a punta.
- **Configuración de la nube probada** como cliente nuevo, de principio a fin. Era el paso que se daba por más frágil: el único del alta donde un cliente podía atascarse.

### Publicado y verificado en producción (24 ago 2026)

La app vive en **dos sitios de Netlify** bajo el dominio (gestionado por
Netlify DNS, así que los subdominios se crean solos):

| Sitio | Contenido | Quién entra |
|---|---|---|
| `app.gastrogoan.com` | `index.html` + `sw.js` | El hostelero y su personal |
| `reservas.gastrogoan.com` | `reservagastrogoan.html` + `fonts/` + `_redirects` | Clientes del restaurante |

`gastrogoan.com` a secas sigue siendo la web comercial, intacta.

⚠️ **Al canjear una licencia**, el enlace público NO se deduce de dónde esté
abierta la app: se dice en `PUBLIC_RESERVAS_BASE` (js/core.js). Con los dos
sitios separados, deducirlo generaba `app.gastrogoan.com/reservagastrogoan.html`
— que no existe, y el QR de todos los clientes daba error.

⚠️ **Cada negocio tiene que autorizar los dos dominios en SU PROPIO proyecto
de Firebase** (Authentication → Settings → Dominios autorizados). No basta con
autorizarlos en `plataforma-gastrogoan`: la app se autentica contra la nube del
negocio. Firebase solo trae `localhost` y los suyos de fábrica. Es el paso 4 de
`FIREBASE_GATE_STEPS` — sin él, el alta termina bien y la nube falla al final.

Verificado de punta a punta el 24 de agosto, por el dueño, sobre el dominio real:

- Alta completa desde cero con una cuenta nueva (**~10 min** con soltura,
  ~20 min alguien sin nociones — el tiempo que promete la guía).
- Indicador de nube en verde.
- **Sincronización real entre tablet y móvil**, con una reserva de verdad
  entrando por la web pública y apareciendo en el panel.
- **Un pago de prueba con Redsys, correcto** (Redsys se sustituyó por Stripe el 30/09).

Con esto, todo el circuito de venta está probado: cuenta → código →
alta → nube → panel → web pública → reserva → cobro.

### Hecho el 31 de agosto de 2026

Un día entero de fallos encontrados **por el dueño usando la app**, no por las
pruebas. Merece la pena leerlo antes de tocar nada de esto:

- **Una cuenta nueva podía heredar el negocio del cliente anterior.** Los
  negocios dados de alta antes de que existiera el `ownerId` se adjudicaban
  *a quien estuviera delante* al arrancar. Si el primero en entrar tras
  actualizar era una cuenta recién creada — justo lo que pasa dando de alta a
  un cliente en un aparato que ya se usó — esa cuenta se quedaba con sus
  ventas, sus proveedores y sus nóminas. Ahora la adjudicación ocurre **una
  sola vez por dispositivo** y solo desde el arranque (`SLOTS_MIGRATED_LS`).
- **El aspa del selector de negocios metía dentro del negocio ajeno.** Solo
  hay aspa si el negocio abierto detrás es tuyo.
- **El selector vacío no tenía ninguna salida**: una cuenta nueva se quedaba
  atrapada y solo salía recargando la página. Ahora hay "Salir y entrar con
  otra cuenta", también junto a "Cambiar mi contraseña".
- **El indicador de nube se quedaba clavado en "Guardando…"** — y lo hacía
  precisamente cuando ya estaba todo guardado: si al ir a subir no había
  ningún bloque distinto, la app se iba sin devolverlo a "conectada".
- Todo el módulo de I+D, reescrito (ver su sección).

Pruebas nuevas permanentes: `test/cuentas.mjs` (13 casos de aislamiento entre
cuentas), `test/sin-salida.mjs` (callejones sin salida del alta),
`test/simulacion/` y `test/idr.mjs` (81 casos). La batería pasa de 25 a 27.

### Verificado el 1 de septiembre de 2026

- **El aislamiento entre cuentas EN LA NUBE**, por el dueño, con dos cuentas
  reales en dos aparatos: la plataforma le devuelve a cada una sus negocios y
  no los del otro. Era el único hueco que quedaba del modelo de cuentas — los
  14 casos de `test/cuentas.mjs` cubren el dispositivo, pero corren sin nube.
- **La app entera en los tres idiomas** (`test/traducciones.mjs`, 41 pantallas
  × es/ca/en). Ver la sección de i18n en las convenciones.

### Hecho el 12 y 13 de septiembre de 2026

Dos días de fallos encontrados **por el dueño usando la app**, otra vez. El
patrón se repite y conviene no olvidarlo: lo que rompe la app no lo
encuentran las pruebas, lo encuentra alguien trabajando con ella.

- **La app en un móvil de verdad.** Lo dijo sin rodeos: *"está muy dejada,
  se ve feo, fuera de sitio, saltos de línea apiñados"*. Se midió antes de
  tocar nada: **más de 500 hallazgos** en cinco anchos, que eran **cuatro
  causas** repetidas (letra de 10,5 px escrita a mano, palabras partidas,
  pestañas que había que arrastrar, gráficos cortados). Ahora cero, con
  `test/movil.mjs` vigilando. Ver las reglas en las convenciones.
- **Modo caos también en Cocina**: una sola lista con lo pendiente, el que
  más lleva esperando arriba. El hermano del de Sala.
- **Cuenta de Resultados: se elige año Y periodo** (mes o trimestre). Antes
  la cabecera daba siempre el mes en curso: al retroceder de año, la tabla
  enseñaba 2025 y la cabecera los números de este septiembre.
- **"En riesgo" en Clientes ya no se lo lleva quien vino ayer.** Era
  `dias_sin_venir > intervalo_medio * 2` sin ningún suelo: quien viene a
  diario tiene un intervalo de 0,4 días, así que con UN día sin aparecer ya
  pasaba del doble. Había clientes con MIL visitas marcados como perdidos.
  Ahora exige además 30 días de histórico y 14 de ausencia. **Un aviso que
  no lleva a ninguna acción enseña a ignorar todos los demás** — el mismo
  criterio que ya valía para los avisos de equipamiento del I+D.
- **Cancelar es del dueño, o de un empleado con permiso de editar.** Da
  igual qué se cancele: reserva, pedido online, venta, lista de espera. Iban
  cada una por su lado —unas pedían el PIN del negocio, cancelar una reserva
  confirmada era un "¿seguro?" y ya— y el PIN **no es un permiso**: lo acaba
  sabiendo cualquiera del equipo. Todas pasan por `puedeCancelar()`.
- **Nada registrado se modifica**: los pedidos a proveedor recibidos ya no
  se borran (solo "Deshacer recepción"), y el historial entra por el mes en
  curso con selector de año y mes. Archivar datos antiguos se lleva también
  los pedidos, que se quedaron fuera desde siempre.
- **El vídeo de venta, hecho** (ver abajo, el punto 0 ya no está pendiente).

### El vídeo de demo (13/09)

Grabado por el dueño sobre el dominio real y montado aquí. `video/`:

| Archivo | Para qué |
|---|---|
| `montar-demo-final.mjs` | El montaje entero: portada, recorrido y cierre |
| `rotulos.mjs` | Rótulos y pantallas, dibujados con Chromium y la tipografía real |
| `musica.mjs` | La música, sintetizada con código |

- La grabación entera son **380 MB y no cabe de una pieza**: llega partida
  en trozos y el montador los empalma.
- `VELOCIDAD = 1` da la versión larga (7m16s, la que quiso entregar);
  `2.6` da la corta de tres minutos.
- **El PIN va emborronado.** No basta con el campo (que tapa los dígitos con
  puntos): **el teclado de la tablet ilumina la tecla pulsada**, así que el
  PIN se leía fotograma a fotograma. Se tapan las dos zonas.
- **La música se sintetiza, no se descarga**: el vídeo es uso comercial y la
  música "gratis" de internet casi nunca lo permite sin licencia.
- ⚠️ Para comprobar dónde cae un rótulo, **fotogramas SUELTOS con `-ss`**.
  El filtro `fps=1/N` de una hoja de contactos coge el del CENTRO del
  intervalo, así que viene desplazada y parece que los rótulos van por
  detrás del contenido. Ya costó dos vueltas.

### Hecho el 14 de septiembre de 2026 — auditoría externa

Una IA independiente revisó el repositorio (que es **público**) y sacó cinco
hallazgos. Tres eran reales y se han corregido; dos no lo eran tanto:

- **El espejo público se podía bloquear desde fuera, y eso sí era grave.**
  Con el `publicId` (va en el QR, es público a propósito) y una sesión
  anónima, cualquiera podía escribir **500 en `aforoHold`** de cada turno de
  cada día: el negocio aparece COMPLETO para siempre y no entra ni una
  reserva. Ahora **una escritura no puede subir el contador más de 40**, que
  sobra para la mesa más grande y es cortísimo para un ataque. La app solo
  suma los comensales de UNA reserva, así que no la roza.
- **`orderStatus` y `reservationStatus` no tenían NINGUNA validación** en
  las reglas de cada negocio (sí en las de la plataforma): se escribía
  cualquier cosa, con un token de un solo carácter. Ahora el token debe
  medir 12+ y el cuerpo tiene que ser `{status, updatedAt}`. Esto **no lo
  vio el auditor** y era peor que lo que sí señaló.
- **El token salía de `Math.random()`**, predecible en algunos navegadores.
  Ahora `crypto.getRandomValues`, con respaldo para navegadores viejos.
- **Zoom desbloqueado** (`user-scalable=no` fuera). En una app llena de
  cifras de dinero, quien ve poco no podía acercarlas; iOS lo ignora desde
  hace años, así que solo penalizaba a Android.
- **VeriFactu**: el texto decía *"ya está técnicamente preparado"*. No lo
  está. Ahora dice que está en desarrollo y que **no sirve para cumplir**.
  El auditor lo llamó "bloqueante legal": no lo es mientras no se venda como
  funcional, pero la frase era una promesa que había que poder cumplir.

⚠️ **Las reglas viven en TRES sitios y la prueba exige que sean idénticas**:
`FIREBASE_RULES_JSON` (js/core.js, lo que copia el asistente del alta),
`reglas/reglas-de-cada-negocio.json` y `reglas/reglas-de-la-plataforma.json`.
Tocar una sola hace que `test/reglas.mjs` cante. Es a propósito: si se
separan, un cliente nuevo pega unas reglas flojas y nadie se entera.

⚠️ **Endurecer las reglas no basta con publicarlas aquí.** Cada negocio ya
dado de alta tiene las VIEJAS en su propio proyecto de Firebase: hasta que
su dueño no pegue las nuevas, sigue expuesto. El aviso de reglas
desactualizadas ya existe en la app.

Dos hallazgos **no se tocan**, y conviene no volver a replantearlos:
- *"Una licencia conocida se puede reclamar antes que su comprador"*: cierto,
  pero hay que **conocer** el código de 8 caracteres, `codeClaims` no se
  puede listar, y tú puedes liberarlo desde el generador. Es Bajo, no Alto.
- *"La licencia es credencial permanente del tenant"*: es la limitación ya
  documentada en `ANALISIS_GENERAL.md` (bloque 8). Arreglarla pide Cloud
  Function + plan Blaze, o sea pagos recurrentes. Decisión tomada: no.

Prueba nueva permanente: `test/endurecido-publico.mjs` (25 casos). La
batería pasa de 85 a 87.

**La fuente de iconos, recortada (800 KB → 53 KB).** La misma auditoría dijo
*"el HTML pesa 4,8 MB con caché de revalidación, partidlo en módulos"*. Las
dos premisas eran falsas —el service worker es *cache-first* (sirve la copia
guardada y solo pide `version.json`, 29 bytes) y Cloudflare comprime, así que
por la red iban 1,8 MB, no 4,8— pero **la primera carga sí pesaba**, y la
causa no era el fichero único (que ES el producto: dos HTML sueltos).

Era `css/tabler-icons.min.css`: **5.147 iconos, de los que la app usa 264**.
Y no se notaba en ninguna medida de compresión porque la fuente viaja como
**woff2 en base64, que ya viene comprimido**: gzip no podía tocarlo, así que
esos ~600 KB eran **un tercio de todo lo que se descarga la primera vez**.

Ahora `build.sh` llama a `tools/recortar-iconos.py`. **Primera descarga real:
1,8 MB → 1,3 MB**, sin partir el fichero ni tocar la arquitectura.

⚠️ El juego completo (`css/tabler-icons.min.css`) **sigue siendo la fuente de
la verdad y no se toca**: el recorte se genera en `build/` (ignorado por git,
como `dist/`). Así un icono nuevo entra solo en la siguiente compilación, sin
que nadie tenga que acordarse.

⚠️ **Los iconos que se arman en tiempo de ejecución no los ve el rastreador**
y van a mano en `DINAMICOS` (hoy: `sunrise`, `sunset`, `chevron-up`,
`history`). Si se añade otro `ti-${...}`, hay que apuntarlo ahí. Lo vigilan
`test/iconos.mjs` (8 casos) y una comprobación dentro del propio recortador:
un icono perdido no falla, sale como un **cuadradito vacío** en una pantalla
concreta, y solo lo ve quien abra esa pantalla.

⚠️ **`todo.sh` tiene DOS listas**: la de `lanzar` y la de `espera`. Añadir
solo la primera deja la prueba corriendo **sin que nadie mire su resultado** —
pasó con P86 el 14/09 y no lo canta nada. Al añadir una prueba, comprobar que
su nombre SALE en la tanda.

⚠️ **El repositorio es PÚBLICO y `generador-licencias.html` está dentro.**
No se pueden emitir licencias sin la contraseña de Firebase del admin (las
reglas solo dejan escribir a `gastrogoan@gmail.com`, y el `apiKey` no es un
secreto), así que no hay puerta abierta — pero sí se regala el plano del
modelo de licencias. Decisión del dueño pendiente.

### Pendiente

0. **Vender.** Es lo único que falta de verdad: la app está publicada, el
   móvil arreglado, el vídeo hecho y los documentos listos. Objetivo
   acordado: **15-20 licencias el primer mes a 100 €/año**, sin presupuesto
   de publicidad. El paso que está bloqueado es la lista de prospección —
   hace falta que el dueño diga la ZONA para sacar los negocios y montar el
   guion de contacto.
1. **Probar el I+D con un modelo de verdad.** Todo lo verificado son los
   circuitos: en la simulación el asistente lo escribía una IA haciendo de
   modelo, no el proveedor del cliente. Que Gemini conteste con ese criterio
   está sin comprobar, y es lo que decide si el módulo vale. Hace falta una
   clave de Google (gratuita) y media hora. Es la herramienta que más vende
   y la que peor queda si falla delante de un cliente.
2. *(Recomendado, no urgente)* auditoría de seguridad por un humano externo
   antes de manejar pagos de forma continuada.
3. iPhone/iPad: las trampas conocidas de Safari están cerradas y hay prueba
   (`test/apple.mjs`), pero **sigue sin probarse en un aparato de verdad**.
4. La impresora térmica y el cajón con el hardware delante.
5. **Un servicio real, con un cliente al que se pueda llamar.** Es lo que de
   verdad encuentra fallos: de los cinco del 24 de agosto, cuatro los encontró
   el dueño usando la app; y los cuatro del 31 de agosto, todos.

> La cuenta de prueba `pruebamia` **se deja a propósito**: sirve para verificar el alta completa tras cualquier cambio en el acceso, sin gastar un código real ni tocar datos de un cliente. Conviene marcarla como prueba en el registro de ventas del generador para no contarla como venta al revisar el CSV.

### Limitaciones asumidas conscientemente

- Sesión falsificable desde las devtools (inherente a no tener servidor). El modelo de seguridad asume que el dispositivo del negocio es de confianza, como cualquier TPV offline-first.
- `tenants/$tenantId` sin identidad revocable (ver arriba).


## Rendimiento, chat y campana de avisos (12/11)

- **Por qué se trababa** (medido con 19.600 ventas y CPU ×4): `sales` es el 98 % de los datos y cada cobro sube y baja la lista ENTERA; al recibirla, `applyRemoteBlock` la pasaba a texto 4 veces (3,1 s congelada). Ahora `sonIgualesRapido` + saltar la 2.ª pasada (1,5 s), guardado local coalescido (`guardarLocalDB`: el primero al instante, las ráfagas en uno; se vuelca al ocultar/cerrar), `activeSales` con caché SOLO durante un repintado (`conVentasEnCache`), peso de la DB diferido, y el espejo público ya no reenvía lo igual ni repasa candados de fechas pasadas.
  ⚠️ **Pendiente de fondo**: partir `sales` por meses en la nube (cada ticket sigue enviando todo el historial). Pide prueba con el emulador de dos aparatos. `canonicalStringify` ya está cerca del suelo en JS puro: no gastar tiempo en reescribirla (se probaron 3 variantes).
- **Chat** (`test/chat-avisos.mjs`): el contador se recalcula al llegar datos de la nube (`chatAlLlegarDeLaNube`), lo nuevo sale con aro y «Nuevo», y `markChatRead` usa el mensaje más tardío (relojes adelantados).
- **Campana de avisos** (js/panel.js, «AVISOS»; `test/avisos-campana.mjs`): la lista sale de `avisosDeLaApp()` (js/finance.js), la MISMA del Panel. Se calculan, no se guardan: desaparecen al resolverse. Vacaciones y cambios de turno salen uno a uno con Aceptar/Rechazar. Solo los informativos (`ocultable`) se marcan «Visto» (localStorage por aparato). El empleado no ve `soloDueno`. Un aviso nuevo se añade a `avisosDeLaApp()` con su icono en `META`.
- **Avisos al empleado y mesas a cargo (12/11, `test/avisos-empleado.mjs`)**: la campana avisa al empleado de la respuesta a SUS vacaciones/cambios de turno (`decidedAt`, 14 días, «Visto») y de los mensajes directos (`dm:<id>`, dueño ↔ empleado; se apagan al abrir el chat: `markChatRead` llama a `avisosProgramar`).
  ⚠️ **Decisión del dueño sobre mesas: NADIE queda bloqueado.** Un camarero ve TODAS las mesas y puede abrirlas y ayudar (María toma nota, Pedro trae las bebidas); solo sale un aviso suave «Esta mesa la lleva María». Lo asignado sirve para «Mis mesas» (filtro del TPV, en el que arranca un camarero con mesas asignadas). No volver a plantear «solo las suyas / solo editar las suyas».
  El rango de Distribución ya no es texto libre: `DB.workDistribution[emp].mesas` = ids de mesas del plano; se eligen por zona entera o mesa a mesa (`distToggleZona`, `distToggleMesa`, `distRangoLabels`); el texto antiguo (`rangos`) se conserva y se puede borrar. Una mesa puede repartirse a dos camareros (el selector avisa «también Pedro»).

## Ventas una a una en la nube (26/11, `js/ventas-nube.js`, `test/rendimiento-cobro.mjs`, `test/emulador/ventas-nube.mjs`)
Medido (CPU x4, 20.000 ventas): cada cobro subía las 20.000 ventas (12,7 MB; flush 1,3 s) y cada OTRO aparato las recibía enteras (2,8 s congelado). Ahora, con la bandera `DB.business.ventasPorMes` encendida, cada venta es un nodo `tenants/{id}/ventas/{id}` (HERMANO de `db`: los aparatos con la versión vieja ni lo ven) y un cobro sube ~0,5 KB (flush ~100 ms; recibir una venta ~30 ms). `DB.sales` sigue siendo UNA lista; no hacen falta reglas nuevas.
- ⚠️ **Bandera APAGADA en todo negocio existente.** La enciende el propietario en Mi Negocio → Datos («Guardar las ventas una a una»; sube todo, comprueba que no falta ninguna y SOLO entonces enciende; reversible con «Volver al sistema anterior»). Se enciende sola solo en un negocio NUEVO (nube recién creada y sin ventas). Motivo: un aparato con la versión vieja sigue escribiendo/leyendo `db/sales` y no ve `ventas`; la tarjeta cuenta los aparatos que ya tienen la versión nueva (`aparatos/{deviceId}`).
- Se ESCUCHAN SIEMPRE los dos sitios: con la bandera encendida lo que llegue por `db/sales` (aparato viejo) solo AÑADE lo que falte (`vnLegacyEntrante`) y avisa; con ella apagada lo de `ventas` se funde igual. `db/sales` NO se borra al migrar. Límite: un aparato viejo que MODIFICA una venta ya migrada pierde contra `ventas`.
- Lápidas: se anotan contra lo que la nube de ventas tiene (`vnIdsParaLapidas`) y solo se borra de la nube lo que tiene lápida. Una venta de hace más de 3 días que se modifica sube con el barrido lento (`vnBarridoLento`, cada venta como mucho una vez por minuto), no al instante.
- `guardarLocalDB`: la primera copia a IndexedDB espera al fotograma siguiente (antes bloqueaba el hilo justo antes de pintar el ticket: 446 → ~100 ms con CPU x4).
- **Dos cobros de la MISMA mesa en dos aparatos se conservan los dos (26/11, decisión del dueño, `test/cobro-misma-mesa.mjs`)**: la venta sigue llevando `id: order.id`, pero si dos ventas con el mismo id son OTRO cobro (distinto `createdAt` Y distinto total, forma de pago o importes) la fusión (`mergeVentas`, js/core.js) y `vnProcesar`/`vnLegacyEntrante` (js/ventas-nube.js) las conservan: la más antigua guarda el id y la otra pasa a `id~createdAt` (igual en todos los aparatos, así no se vuelve a duplicar). Una venta MODIFICADA (anulada, cierre, factura) conserva su `createdAt` y sigue siendo la misma; dos ventas idénticas se siguen fundiendo; un pedido online rehecho al recogerlo (`pagoOnlineAnticipado`) se sustituye como siempre. `avisarSiCobroDuplicado` agrupa por id base (`ventaIdBase`) y anota `cobro_duplicado` (crítico, con `ref`) más un aviso, una sola vez. Sin migración ni cambio del formato guardado. `test/emulador/cobro.mjs` 1 y 1b pasan (el caso 3, reserva en el panel, sigue en rojo por otra causa).
- Pendiente: el arranque sigue bajando `db/sales` entero mientras exista (red de seguridad); y la copia a IndexedDB sigue siendo de la base entera (~80 ms reales con 20.000 ventas). `test/emulador/run-ventas.sh` corre la prueba de emulador en puertos propios (9100/9199/8961) para no chocar con `run.sh`. `test/emulador/cobro.mjs` NO está en run.sh.

## SINCRONIZACIÓN ENTRE APARATOS: la norma más importante (12/11)

El dueño lo dijo así: *«un negocio abierto en un móvil y configurado tiene que verse EXACTAMENTE igual en cualquier otro aparato, ningún fallo de nube vale»*. Con un iPhone (pasa en CUALQUIER aparato nuevo) vio: un negocio borrado que seguía en el selector, la petición de configurar nube y TPV virtual, y el asistente inicial de un negocio ya hecho.
- **Los asistentes se decidían mirando `DB.business` del aparato, que en uno nuevo está VACÍO** antes de que baje la nube. Ahora, antes de cualquier asistente, `negocioNecesitaHidratar()` (solo si el aparato NUNCA configuró ese negocio: sin `netlifySetupDone` o sin nube) pregunta a la nube (`consultarNubeDelNegocio`: tenantLookup + banderas) y trae las banderas (`aplicarNegocioDeLaNube`). Si no puede comprobarlo: «No se ha podido comprobar» + Reintentar, y NO enseña ningún asistente. Sin SDK de Firebase cargado no bloquea (sigue como antes).
  ⚠️ **Un aparato que YA tiene el negocio configurado abre SIEMPRE, con o sin internet**: no se le exige nada más (ni tour ni «conexiones externas»). Un restaurante sin wifi no puede quedarse en «comprobando…».
- **La lista de negocios de la cuenta** (`gastrogoan/ownerAuth/{authKey}/businesses`) usa **lápidas** (`deleted:true`, no se quita el nodo) y una **cola de reintentos** (`OWNER_LIST_OUTBOX_LS`, `vaciarOwnerListOutbox`): cada alta/baja se apunta antes de intentarse y solo sale cuando la nube la confirma. Se reintenta al arrancar, al volver la conexión y al sincronizar la lista. `syncOwnerBusinessList` quita lo borrado en otro aparato (salvo el negocio abierto) y se vuelve a mirar al abrir el selector. Volver a canjear el código lo reactiva.
  ⚠️ El cerrojo de la cola se quedaba puesto para siempre si se salía antes de crear la promesa asíncrona: la prueba lo cazó.
- «Cambia el PIN de la compra» lo recuerda la cuenta (`pinCambiado`, lo pone `changeOwnerAccessPin`), no cada aparato.
- Pruebas: `test/sync-negocios.mjs` (nube de la plataforma simulada, aparatos en contextos SEPARADOS: en el mismo contexto comparten localStorage y no son dos aparatos) y **`test/emulador/aparato-nuevo.mjs`** (Firebase de verdad con las reglas REALES de plataforma y negocio, app abierta desde un dominio real `app.test`, tablet + dos aparatos nuevos). `SOLO=aparato-nuevo.mjs bash test/emulador/run.sh` corre una sola.
- Pendiente aparte: `tenantLookup` permite a cualquier sesión sobrescribir la referencia de nube de otro negocio (regla de la plataforma); y «Copia de seguridad» (recordatorio diario) sigue siendo por aparato.

## Cuenta de Resultados › «Lo que te queda de verdad» (12/11)
Bloque APARTE bajo la tabla (`renderCdrReal`, js/hr.js; `#cdr-real`): resultado del periodo + desgaste − cuotas que devuelven el préstamo − inversiones pagadas al contado. El resultado oficial NO se toca. Mismas funciones que «Beneficio y caja» (`bcMesDatos`); no incluye IVA, impuestos pendientes, almacén, retirada del titular ni dividendos (lo dice detrás de «¿Cómo se calcula?», porque la norma es que las explicaciones largas no van a la vista). Cada línea se redondea y el total es la suma de lo que se ve. Prueba: `test/economia-real.mjs`.

## Panel de admin: alta de cliente paso a paso (12/11)
`generador-licencias.html` tiene **«📋 Alta paso a paso»** por cliente (`openAlta`, `altaPasos`): seis bloques — panel, el cliente entra, Firebase (obligatorio), TPV virtual/Stripe (opcional), demo de la app y cierre. Lo que el panel detecta (cuenta, contacto, código, forma jurídica, enlace, próximo cobro) se marca solo (`auto`); el resto lo marca el dueño y se guarda en `alta` de la licencia (o de la cuenta si aún no hay) dentro de `adminSalesLog`. Pastilla «Alta N/M» en la carpeta. ⚠️ Un paso nuevo con `auto` en su definición se trata como automático; sin esa clave, es manual. Prueba: `test/alta-generador.mjs`.
**Asistente «Actualizar mis reglas»** (js/core.js, `REGLAS_PASOS`): seis pasos con la portada de Firebase, aviso de qué cuenta/proyecto y comprobación automática. Pruebas: `reglas-asistente.mjs` (simulada) y `test/emulador/reglas-asistente.mjs` (contra emulador; su última pasada no concluyó).

⚠️ **Dónde se publica el panel de admin (12/11)**: `admin.gastrogoan.com/app.html` es **`generador-licencias.html` copiado por `deploy/actualizar.sh`** (única fuente; `admin-panel/app.html` ya no existe). Hubo DOS copias y la publicada se quedó vieja: el dueño no veía la forma jurídica obligatoria, el enlace de reservas fijado ni el alta paso a paso. Todo lo nuevo del panel va en `generador-licencias.html` y **se publica con `bash deploy/actualizar.sh` + merge a main** (la prueba `alta-generador.mjs` falla si `deploy/admin/public/app.html` no coincide). `index.html` y `plan360.html` sí viven en `admin-panel/`.

## Imprimibles y descargables (12/11, pedido del dueño: «todo lo que se descarga va a ser visible en algún lado y debe estar presentable»)

- ⚠️ **Toda ventana de impresión pasa por `ggEsperarYImprimir(win)`** (js/ui.js): espera a que las imágenes estén decodificadas y a las fuentes (tope 6 s) y SOLO entonces imprime. Antes se imprimía nada más escribir el HTML y la foto de la ficha salía en blanco (un `data:` de varios MB). No volver a poner `window.onload=…print()` ni `win.print()` a pelo.
- Las fuentes de marca se piden a la propia app (`ggFuentesImpresionCss()`, carpeta `fonts/`), no a Google. Cada ventana lleva una barra «Imprimir / Guardar PDF» (`ggBarraImpresionHtml`, `GG_BARRA_IMPRESION_CSS`) que NO sale en el papel.
- **El papel se aprovecha**: márgenes de 12 mm, la fecha de generación va en el margen de la página (`@bottom-left`), no en un pie que cueste una hoja entera. Ficha técnica = ingredientes a todo ancho (2 columnas de texto) y debajo el paso a paso a todo ancho, alérgenos arriba, foto de 50 mm; cabe en una hoja. Lo mismo en pantalla (`.fi-cuerpo` en una columna, `.fi-ings` en rejilla).
- Una **fecha impresa se lee como fecha** (`fechaImpresaLegible`, `ticketFechaLegible`), nunca `2026-11-10`. Con logo no se repite el nombre del local (`printReportHeaderHtml`). Un color de marca oscuro no se usa sobre negro: `ggAcentoSobreOscuro`.
- Protocolos y listas de comprobación: `printChecklistHtml` (casillas, fecha, responsable, iniciales, observaciones y firma). El vale regalo es apaisado y ocupa la hoja.
- **Banco**: `test/impresos.mjs` (en `todo.sh`, P190) genera 22 documentos con un negocio lleno, los abre en la ventana real de impresión y los pasa a PDF A4 (`IMPRESOS_OUT`, por defecto `/tmp/claude-0/impresos`), comprobando fotos, fuentes, desbordes y nº de hojas. **Al tocar un impreso, mirar su PNG** (`pdftoppm`), no solo el test. Los tickets en rollo salen por un iframe (`#gg-print-frame`), no por una ventana: el banco recoge su HTML.
- Pendiente: el QR de las mesas depende de `api.qrserver.com` (externo; sin internet no sale). Los tests antiguos que simulan `window.open` con una ventana falsa necesitan que `ggEsperarYImprimir` tolere un `document` sin `images` (ya lo hace).
- Descargables que no son hoja: CSV (BOM, `;`, coma decimal), Excel (`construirXlsx`: cabecera con estilo, anchos, panel fijo, filtro, ajuste a una hoja) y ZIP del gestor ya estaban bien; `.eml` y `.vcf` los cubre `test/novedades.mjs`.

## QR de autopedido: «este código QR ya no es válido» (12/11)
- La web lee `mesaQr/{token}` en la nube; si el nodo no está, decía eso. **Con todo en orden la cadena funciona** (`test/emulador/qr-mesa-nube.mjs`, contra Firebase de verdad con las reglas reales: activar → token → nube → web lee; mesa nueva tras activar; QR mostrado o impreso al momento). Por eso la causa real es una condición del negocio (reglas antiguas que rechazan escribir `mesaQr`, un QR impreso con un token que ya no es el de la mesa, o un aparato que no llegó a publicar).
- **Mi Negocio › «Comprobar que los QR funcionan»** (`comprobarQrMesas`, js/core.js): lee cada nodo en la nube, PUBLICA el que falte y lo confirma; si la nube lo rechaza, dice que son reglas antiguas y abre el asistente. La web ya no dice «no válido» de golpe: explica el caso y se actualiza sola si el QR aparece (el oyente sigue vivo). Quien entra por el QR de una mesa ya no ve el botón «Cambiar» (`serviceBarHtml`).
- Pendiente de decidir: guardar los tokens anteriores de una mesa como alias, para que un QR impreso con un token que se perdió al sincronizar entre aparatos siga valiendo (hoy `mergeArraysById` deja ganar a la nube el objeto entero).

## QR propios, sin servicio externo (12/11)
- ⚠️ **Todos los QR de la app se dibujan en `js/qr.js` (`GGQR`), ya NO se piden a `api.qrserver.com`.** El del ticket (reseña de Google, VeriFactu), los de las mesas y el del enlace de reservas salían ROTOS si ese servicio fallaba o no había internet, sobre un papel ya impreso. `qrImagenUrl(texto, px)` (js/core.js) devuelve un `data:image/png`; módulo de píxeles entero (bordes nítidos al imprimir) y zona de silencio de 4 módulos. ISO 18004, modo byte (UTF-8), nivel M, versiones 1-40.
- ⚠️ **Un QR que se ve bien pero no se lee es el peor fallo**: `test/qr-local.mjs` (P191) los DECODIFICA con jsQR (devDependency) en los dos extremos de CADA una de las 40 versiones, con acentos/emoji y varios tamaños; `test/impresos.mjs` decodifica el QR del ticket real. No pegar tablas a ojo: se comprueba decodificando.
- Un fichero JS nuevo = cuatro sitios (aquí `qr.js` va justo tras `core.js`).
- Mi Negocio › enlace de Google: el QR del ticket abre lo que se pegue ahí. Lo mejor es el enlace «Pedir reseñas» de Google Business (acaba en `/review`): abre directamente la ventana de escribir la reseña. El texto de ayuda lo dice en los tres idiomas.

## Carta por QR: el negocio elige cómo se cobra (12/11, `test/qr-mesa.mjs`)
- ⚠️ **Ya NO hay botón de pagar la cuenta desde el móvil** (`pagarCuentaMesaQr`, quitado de la web) y **NO hay forma de cobro por defecto** (decisión del dueño). En Mi Negocio → QR auto pedido, **«Cómo cobras lo pedido por QR»** son dos casillas, `DB.business.qrMesa.cobroLocal` (en el local, al camarero) y `cobroTarjeta` (con Stripe al hacer el pedido); se marca una o las dos y **no se puede activar el QR sin haber elegido** (`saveQrMesaConfig`; tampoco quitar la última con el QR activo). La tarjeta no se puede marcar sin Stripe conectado.
- Un negocio que ya tenía el QR activo antes de esta elección (`qrMesaConfig().sinElegir`) sigue cobrando en el local —no se le rompe el servicio— y la tarjeta le enseña un aviso rojo pidiendo elegir. El valor antiguo `cobro:'mesa'|'pedido'` se sigue leyendo.
- **Tarjeta** (`qrMesaTarjetaDisponible()`, en app y web: marcada Y Stripe conectado): la web pide el pago al Worker ANTES de registrar el pedido (`payWithCard`, `pagoAlPedir:true` + `clientRef`) y el botón dice «Pagar y enviar pedido · 24,00 €». La app (`recibirPedidoMesaQr`) lo deja `estado:'esperando-pago'` con `totalEsperado` **recalculado con la carta del negocio** y no lo mete en cocina hasta que Stripe confirma (`aplicarPagoPedidoMesaQr`, desde `aplicarPagoConfirmado`). Entonces entra SOLO (aunque «lo acepta el camarero»), con las líneas `pagadoOnline` (el cobro de la mesa las descuenta; la mesa NO se cierra sola).
- **Con las dos marcadas** (`qrMesaHayEleccion()`) la web enseña «¿Cómo quieres pagar?» (tarjeta ahora / en el local, por defecto tarjeta; `mesaQrElegirPago`). Elegir el local es un pedido normal. Con SOLO tarjeta, un pedido que llega sin pagar (página antigua o consola) queda `sinPago` para el camarero y **nunca** entra solo en cocina, ni con «directo a cocina». Si solo está la tarjeta y falta Stripe, el QR cobra en el local (`qrMesaLocalDisponible`).
- Pagó de MENOS → no entra: queda `pendiente` con `pagoInsuficiente` (aviso en la tarjeta de sala) y lo pagado va a «Pagos sin pedido». Pagó de MÁS → entra y el sobrante va a «Pagos sin pedido» (nunca propina).
- El aviso `pago_mesa` y `aplicarPagoMesaQr` siguen en la app para las páginas antiguas aún abiertas. No hacen falta reglas nuevas.

## NORMA: ventanas y avisos SIEMPRE enteros (13/11, `test/ventanas-visibles.mjs`)
El dueño: *«las ventanas se quedan comidas y no se ve el recuadro entero centrado; el botón negro de aviso, igual. Eso no puede pasar y hay que vigilarlo»*.
- **Todo se mide contra el área VISIBLE, no contra la pantalla grande.** `ggSincronizarAreaVisible()` (js/ui.js) publica `--vvh` (alto visible), `--vvt` (desplazamiento) y `--vvb` (lo que tapa por abajo: teclado, barras del navegador) desde `visualViewport`. La capa de ventanas (`.modal-overlay`) ocupa exactamente eso, `.modal` nunca pasa de `--vvh` (con 16 px de aire en PC; hoja pegada abajo en móvil), y el aviso negro (`.toast`) va a `--vvb + 24 px`. Es el bloque «NORMA» al final de `css/styles.css`: una ventana o aviso nuevo **no tiene que hacer nada**, nace bien.
- **Cualquier menú o desplegable flotante** (`.mn-menu`: ⋯ y selector de periodo) lleva tope de altura y scroll propio y se recoloca si no cabe: un menú con 14 acciones se salía por abajo en pantallas bajas (apaisado).
- La prueba mide **9 tamaños** (320×568 a 1280×720, con apaisados), 5 ventanas (corta, larga, ancha, con tabla ancha y la comanda), 4 avisos (con y sin ventana abierta), los desplegables (campana, ayuda, chat, ⋯, periodo) y el caso del **teclado abierto**. ⚠️ En la prueba NO se usa `setViewport({isMobile:true})`: recarga la página y borra lo sembrado.

## «Hay cambios sin guardar» en TODA la app (13/11, `test/sin-guardar.mjs`, `test/web-salida.mjs`)
Pedido del dueño: *«que cubra todos los sitios, en cualquier lado que pase»*. Antes solo avisaban las pantallas registradas a mano (Escandallo, Fichas, cartas y menús). Ahora hay UNA regla común (js/ui.js, `ggG*`): **si el usuario TOCÓ un campo y en ese formulario hay un botón de guardar, hay cambios sin guardar.**
- Solo cuenta lo que hace una PERSONA (eventos de confianza): lo que rellena el código no. El valor de partida se apunta justo antes del primer cambio: volver al original deja el formulario limpio.
- Ventana: su botón principal es el de guardar. Fuera de una ventana: un botón `save…()`/`guardar…()` del mismo bloque (tarjeta, formulario o sección); sin botón de guardar no se avisa (ajustes que se aplican solos, filtros). Fuera: búsquedas, contraseñas/PIN, campos con `onchange="save…"`, chat, comanda del TPV, `[data-gg-libre]`. Forzar un formulario: `data-gg-form`.
- Salidas: cerrar la ventana (X, Cancelar, tocar fuera), cambiar de pantalla, volver, cambiar de negocio, cerrar sesión, cerrar o recargar la pestaña. Tres botones: **Seguir editando · Salir sin guardar · Guardar y salir** (este pulsa el botón de guardar tal cual, con sus validaciones; si no guarda, no sale).
- ⚠️ **Sobre una ventana abierta el aviso va en su PROPIA capa (`#gg-salida-sobre`)**: abrirlo con `openModal` sustituía el formulario y «Seguir editando» perdía lo escrito. `ggRespondeSalida` decide por lo que hay en pantalla, no por una bandera.
- Pedidos (a proveedor): «Realizar pedido» con cantidades puestas es un editor registrado (`pedido-nuevo`): el aviso ofrece guardarlo como BORRADOR; cambiar de pestaña también pregunta.
- Web pública de pedidos: con platos en el carrito o datos tecleados, el navegador avisa al cerrar o recargar (`yendoAPagar` evita el aviso al saltar a Stripe).
- Mi Negocio ya guarda cada campo al salir de él (`onchange="saveBusiness(true)"`); el aviso cubre los campos de tarjetas con botón «Guardar».
- ⚠️ En la prueba NO usar `page.keyboard.type` para escribir (a veces no llega): `sendCharacter` tras `focus()`/`select()`.

## Para llevar y delivery «sublimes» (13-14/11, js/entregas.js, `test/entregas.mjs`; plan en `reports/Delivery y take away sublimes.md`)
Todo a coste cero por licencia (marcas de tiempo, estados y el navegador del cliente; nada de SMS ni API de WhatsApp). Textos nuevos con `gl({es,ca,en})`; en la web, `I18N_ENT` (claves `ent.*` y `track.*encamino`).
- **Hecho**: alarma persistente (cada 8 s mientras haya pedidos web o reservas por atender, título de la pestaña, vibración) + «Activar sonido» (cualquier toque desbloquea el audio) + Wake Lock en TPV/Cocina; **modo ocupado** `+10/15/20 min` y **pausa por canal** con caducidad (`pedidos.ocupadoHasta`, `pausaTakeawayHasta/pausaDeliveryHasta`, la web compara con su reloj); estado **«En camino»** (botón «Salgo», `entregaEstado='encamino'`, `entregaSalidaAt`) y llegada estimada con el tiempo REAL del código postal si hay ≥5 entregas (`tiempoRepartoCp`, sale de `sale.tiempos`); **hora como ventana** (`pedidos.ventanaMin`) y aviso de retraso en el seguimiento; **programados** se lanzan a `hora − preparación − margen (+ reparto)` (`margenDeMarchaMs`; `pedidos.prepMin/margenMin/repartoMin` en Mi Negocio); **mínimo revalidado** al recibir (`bajoMinimo`: no entra solo); comanda impresa con canal·nombre·ventana·Nº (`entTituloComanda`) y **etiquetas de bolsa** + **lista de empaquetado** (`order.empaq`, avisa antes de «Salgo»); **vista del repartidor** (`entAbrirRepartidor`: Salgo/Entregado de 56 px, Maps y Waze); **monedero** del repartidor con liquidación a ciegas (`business.repartoMonederos`, aviso no bloqueante en el cierre de caja); **pedido por teléfono** en el TPV (`entNuevoPedidoTelefono`, `origenTelefono`); **analítica de tiempos** (botón «Tiempos»); web: repetir último pedido y datos recordados (localStorage), «te faltan X € para el envío gratis», filtro de alérgenos, instrucciones de entrega/recogida, aviso legal (art. 103 TRLGDCU: **no verificado contra el BOE**, revisar), Notification API con la página abierta; «Ya estoy aquí / a 5 min», cancelar y «¿algo ha ido mal?» por el nuevo tipo de buzón **`pedido_aviso`**; PIN de entrega visible al cliente.
- ⚠️ **`pedido_aviso` necesita las reglas nuevas** en cada nube de negocio (las 3 copias ya las llevan). Con las viejas la web dice «llama al restaurante».
- ⚠️ `sale.tiempos` es lo único que sobrevive a la purga diaria de pedidos pagados: la analítica sale de ahí.
- **NO hecho todavía** (queda del plan): tablero de «listos» en TV, kit de captación (QR con `?origen=` y flyer), códigos promocionales/vales en el pedido online y compensación por retraso, tarifa/mínimo por zona, bote de propinas, carga real de cocina en la hora estimada, foto de entrega, y toda la Fase 3 (escalonar platos, autopausa, Bizum/Apple Pay, pedido en grupo, fidelización al pagar). La alarma no avisa de reloj desajustado.

### Tanda del 14/11 (veracidad, ruta del repartidor y lo que faltaba del plan)
- **Veracidad del seguimiento (pedido del dueño: «que el tiempo estimado y el proceso sean veraces»; `test/entregas-veracidad.mjs`)**: cada estado y cada hora salen de un hecho real. `computePublicOrderStatus`: «preparando» solo si un cocinero lo empezó (un plato en cola es «aceptado»); un pedido de SOLO bebidas llega a «listo» (antes se quedaba en «aceptado»); `llegadaEstimadaPedido` solo con dato real (tiempo de reparto puesto por el negocio o mediana de ≥5 entregas de ese código postal) — sin dato, la web dice «salió a las…» y no inventa hora. **Un solo tiempo estimado** en la web (`etaPedidoMin`: preparación + carga + modo ocupado + reparto): el chip, el aviso del carrito y el hueco «Cuanto antes» ya no se contradicen. **Latido** (`info/appVistaTs`, cada 2 min, `entLatido`): si la app lleva >15 min sin abrirse, la web NO da el pedido por confirmado (`pedidoOptimista` exige `appVistaFresca()`), no usa la carga de cocina y avisa de que nadie está mirando.
- **Repartidor**: «Siguiente parada» y «Ruta completa» (Google Maps con todas las paradas por hora prometida, sin reordenar: `buildRouteMapsUrl(…, {respetarOrden:true})`). **Sin mapa en vivo del repartidor para el cliente, a propósito**: el navegador deja de enviar posición al cambiar de app y geolocalizar a un empleado exige consentimiento expreso (art. 90 LOPDGDD). Si algún día se hace: opt-in por reparto, apagado por defecto, solo distancia aproximada, borrado al entregar.
- **Zonas de envío con tarifa propia** (`pedidos.zonas`, `condicionesDeEnvio`: la web y la app usan las MISMAS reglas), **códigos promocionales** (`pedidos.codigos`, públicos; la app valida y cuenta usos: `entAplicarCodigo`; en la web `descuentoDeCodigo`), **compensación por retraso** (código de un solo uso preparado al entregar tarde, se manda por WhatsApp a mano), **autopausa** (`pedidos.autopausaN`), **bote de propinas**, **orden de cocina** con los minutos de las fichas, **foto de entrega** (480 px, en pedido y venta), **aviso de reloj desajustado**, **kit de captación** (`?origen=`, flyer para la bolsa), **tablero de listos** para una pantalla del local (`?listos=1`, solo números) y **compartir la cesta** por enlace (versión ligera del pedido en grupo).
- **Bizum / Apple Pay / Google Pay**: el Worker NO fija `payment_method_types`, así que Stripe enseña los métodos que el restaurante tenga activos en SU cuenta. Bizum con Connect v2 sigue sin verificarse.
- **Sigue sin hacerse**: fidelización visible al pagar (el programa es por visitas y habría que leer la ficha del cliente en público), pedido en grupo con pagos repartidos (pide estado compartido y reglas nuevas), mapa en vivo.


## Fichajes, alarma de pedidos y lo de las tandas 6-9 (17-18/12)

- **Fichajes** (`js/fichajes.js`, pestaña «Fichajes» de Horarios, solo propietario): `fichCalcular` detecta sin fichar, sin salida, tarde, menos, extra, sin turno y corregido; corregir/añadir pasa por `fichAplicar` (motivo obligatorio, `original`/`historial` como rastro). **Un mes cerrado en Tesorería NO se corrige** (`geIsDateClosed`). El empleado pide «Me olvidé de fichar» (`DB.fichajeSolicitudes`) y la campana avisa al dueño, además de los fichajes sin fichar/sin salida de los últimos 3 días (`fichInc`). Descarga Excel/CSV para nóminas. Un fichaje abierto > 16 h no suma horas. Clases CSS `fj-*` (no `fi-*`, que es la ficha técnica). Prueba: `test/fichajes-incidencias.mjs`.
- **Alarma de pedidos pendientes** (`js/entregas.js`, `ENT_ALARMA_FASES`): 8 s el primer minuto y medio, 60 s hasta los 15 min, luego silencio; banner de texto con Ver/Silenciar. Un cliente la oyó como «sirena» que no paraba.
- **Promociones**: rango de fechas y días, descuento %, € fijo, precio fijo o gratis (`promoTieneDescuento` acepta una promo con solo `menuItemPlatoId`: las antiguas siguen rebajando). El 2×1 / 3×2 se ofrece solo en el TPV (ver más abajo).
- **Promoción «Lleva N, paga M» (2×1, 3×2…, 18/12, `test/promo-nxm.mjs`)**: `descTipo:'nxm'` con `nxmN`/`nxmM`; en el TPV **y en la web pública** (`test/promo-nxm-web.mjs`): la web enseña y suma con `cartNxMAhorro`/`cartSubtotal` (todos los totales del carrito pasan por `cartSubtotal`), y la APP decide al recibir el pedido (`aplicarNxMPedidoPublico`, dentro de `revisarPreciosPedidoPublico`: las unidades regaladas llegan como líneas de precio 0, así el total de la app coincide con el que cobró la web). La línea lleva `line.nxm` y su precio NORMAL; de cada N unidades se regalan N−M, las más baratas. Tres tiempos para no tocar las rutas de edición: mientras se toma nota `orderTotal` resta `tpvNxMAhorro`; al cobrar (`openPaymentModal`, `finalizeCharge`, `finalizeSplitOrder`) `tpvNxMMaterializar` pasa las unidades regaladas a una línea aparte de precio 0 (`nxmGratis`), así ticket, IVA, stock y venta ven lo cobrado; al volver a la comanda (`renderTableOrderModal`) `tpvNxMDesmaterializar` lo deshace. Sin líneas `nxm` no hace nada. **Combos** (`descTipo:'combo'`, `comboPlatos` 2-4 platos de carta + `comboPrecio`; `test/promo-combo.mjs`): cada conjunto completo se cobra al precio del combo; el descuento se REPARTE entre las unidades (`comboCalcular`, js/core.js; copia idéntica en reservagastrogoan.html) para que el IVA de cada línea siga siendo el suyo, con las unidades más baratas y sin subir nunca un precio. En el TPV se materializa al cobrar (`tpvComboMaterializar`), en la web se suma en `cartSubtotal` y la app lo decide al recibir (`aplicarComboPedidoPublico`). Los platos con 2×1 no entran en combos. Descuento por primer pedido: descartado (se usan los códigos promocionales de Mi Negocio → Pedidos).
- **Web de pedidos «mucho movimiento» (18/12)**: la guía de la plataforma se guarda 10 min en el aparato del cliente; si el negocio cambió de nube (demo rehecha) la web se quedaba en ese aviso hasta borrar datos. `reintentarSinCachePlataforma` borra esa copia y recarga UNA vez (marca en sessionStorage); el aviso lleva «Detalle técnico». Prueba `test/web-saturacion-cache.mjs`.
- **Avisos**: ningún «Ver» puede quedarse mudo (`avisoActuar`: si ya estás en esa pantalla avisa y sube; un aviso solo informativo no lleva botón). Prueba `test/avisos-destinos.mjs`.
- **Revisión independiente de cobros/reservas (18/12 noche, `test/revision-cobros-reservas.mjs`)**: un pedido web con líneas que NO están en la carta ya no entra solo (queda pendiente) y nunca con precio negativo; una promo solo rebaja el precio aceptado si está vigente ahora (`promoVigenteAhora`); una señal que se confirma con la reserva ya cancelada se marca para devolver; modificar la reserva desde la web a más personas no se autoconfirma si la señal nueva es mayor. **Producción → stock**: una tarea de producción de una elaboración base suma a su stock al marcarla hecha SOLO si la unidad coincide (`distProdStockAjustar`); desmarcar lo resta.
- **Producción en Distribución del trabajo (18/12, `test/distribucion-produccion.mjs`)**: una tarea puede llevar `prod = {tipo:'plato'|'elab'|'menu', nombre, cant, unidad}` (botón «Producción» junto a «Añadir», `openDistProduccion`/`saveDistProduccion`): sale como una tarea más (misma cuenta hechas/total) con la cantidad y un botón «Receta» (`distProdVerReceta`), y el propietario imprime la «Hoja de producción» del día (`printHojaProduccion`). ⚠️ En el modelo, `d.produccion[día]` es la plantilla SEMANAL de tareas escritas (el nombre engaña) y `d.tareasUnicas[fecha]` las puntuales; no toca el stock.
- ⚠️ **Pruebas con horas fijas** (21:00…): un pedido programado a más de 35 min es «lejano» y no sale en Repartos; las pruebas fijan `esPedidoProgramadoLejano = () => false` para no depender de la hora a la que corren (fallaban pasada la medianoche).
- Tandas 6-9: fichas con conservación y ficha de elaboración base; Escandallo con cantidad bruta y orden; pedido agrupado por categorías; TPV con doble toque, anulaciones por día, lista de espera con cronómetro, agotado que avisa, mesa que avisa sola; delivery con pestañas Pedido · Empaquetado · Reparto, etiquetas de bolsa y rutas sugeridas; pantalla de listos para verla desde lejos.

## Bloqueos de LaLiga a Cloudflare (15/11)

En los partidos algunos operadores españoles bloquean IP de Cloudflare y caen webs legítimas (permiso judicial hasta junio de 2027). Al dueño le pasó un sábado: la web de reservas no abría.
- **La app del hostelero ya aguanta**: `sw.js` sirve la copia guardada y los datos viven en IndexedDB. Lo demuestra `test/sw-app-offline.mjs` (con el service worker instalado y sin red, recarga y carga `DB`). ⚠️ El service worker se desactiva en `localhost` a propósito: las pruebas usan `127.0.0.2`.
- **La web de reservas guarda su copia en el móvil del cliente** (`sw-reservas.js`, registrado en `reservagastrogoan.html`; HTML bajo `'/'` con actualización en segundo plano; Firebase nunca pasa por él). Solo ayuda a quien ya la abrió antes: **un cliente nuevo durante un bloqueo sigue sin poder entrar**. `test/sw-reservas.mjs`. Un fichero de este tipo se copia en `build.sh` y `deploy/actualizar.sh`.
- **Descartado**: VPN dentro de la app (una web no puede crearla), plan de Route 53 con failover DNS (de pago, y el dominio está registrado en Cloudflare, que obliga a su DNS), «apagar el proxy» (Pages no tiene IP propia).
- **Pendiente, sin decidir**: probar en un partido real si la dirección `*.pages.dev` de cada proyecto se libra del bloqueo (gratis) y, si no, un servidor con IP propia (Oracle Always Free, o uno de pago). Apuntar día, hora y operador de cada fallo.

## LaLiga: la web de reservas YA va desde un servidor con IP propia (25/11, noche)

- **`reservas.gastrogoan.com` apunta a un servidor de Hetzner (Helsinki, CPX02, ~6 €/mes, IP `5.222.2.92`; **recreado el 26/11, ver abajo: IP actual `5.222.10.11`**)**, registro **A en «solo DNS» (nube gris)**, TTL 1 min. Probado por el dueño desde su tablet: carga con candado y **dos reservas de prueba llegaron a la app**. NO hay segundo servidor todavía.
- **Cómo se publica:** el servidor se baja solo, cada 5 minutos, `deploy/reservas/public` de `main` de GitHub (`gg-actualizar`, sin llaves: el repositorio es público y solo lo lee). O sea que **publicar en `main` con `deploy/actualizar.sh` actualiza a la vez Cloudflare Pages y este servidor**. Si la versión llega rota (sin `index.html`) o GitHub falla, NO se toca lo publicado; se guardan las 3 últimas versiones.
- **No hay acceso SSH** (puerto 22 cerrado, sin llaves). Si hace falta tocarlo: borrar y crear otro con `servidor/fase1/cloud-init.yaml` (generado por `generar-cloud-init.py` desde los ficheros de esa carpeta; lo pega el dueño en «User data» con Ubuntu 24.04). La consola de Hetzner (`>_`) enseña lo que hace el arranque (`GG-ARRANQUE:`).
- ⚠️ **El primer intento falló** (Docker + Ubuntu 26.04: un paquete con otro nombre y no instaló nada). El arranque actual NO usa Docker ni depende de nombres de paquetes: solo `curl git ufw ca-certificates unattended-upgrades` y Caddy 2.8.4 descargado con comprobación SHA-512.
- ⚠️ **Marcha atrás:** el dominio se desconectó del proyecto de Pages (`gastrogoan-reservas`) y Cloudflare borró el CNAME. Para volver: borrar el registro A y, en Pages → Dominios personalizados, «Configurar un dominio personalizado» → `reservas.gastrogoan.com` (Cloudflare recrea el CNAME solo). Tarda unos minutos.
- ⚠️ **El certificado de un dominio nuevo se pide al arrancar Caddy:** si el DNS aún no apuntaba, reintenta con esperas largas. Tras cambiar el DNS hay que **reiniciar el servidor** (Hetzner → Power) para que lo pida al momento.
- **Lo que NO está resuelto:** el pago con tarjeta (Worker de Stripe) sigue en Cloudflare: en un bloqueo, un cliente nuevo ve la reserva pero no paga la señal. La app, el panel y la web comercial siguen en Cloudflare (fase 2). **Falta probarlo en un partido real** con datos móviles de una operadora que bloquee. Un único servidor es punto único de fallo: poner vigilancia gratuita (UptimeRobot) y valorar el segundo (otro proveedor).
- Guía completa: `docs/LALIGA-PUESTA-A-PUNTO.md`.
- **Segundo servidor con conmutación PREPARADO, NO puesto en marcha (10/12, GG-120)**: `docs/SEGUNDO-SERVIDOR-FAILOVER.md` + `servidor/fase2/` (cloud-init del segundo servidor generado con el MISMO `generar-cloud-init.py`, ahora con `--proveedor/--par/--salida`; sin argumentos sigue dando el cloud-init de la fase 1 byte a byte). Dos registros A solo cubren «el servidor rechaza la conexión»: colgado, 503 o web rota NO saltan al otro (medido en `test/failover-dns.mjs`); para eso hay un vigilante del DNS OPCIONAL (`dns-vigilante-worker.js`, Worker con Cron gratuito, necesita un token de DNS: decisión del dueño). Certificado con dos servidores: cada uno reenvía al otro los desafíos de Let's Encrypt que no conoce (`--par`, probado con Caddy real pero NO con Let's Encrypt real). El servidor 1 actual NO lleva el reenvío (se creó antes). Un segundo Hetzner son ~5,49 €/mes (pago recurrente nuevo); Oracle Always Free es 0 € con riesgos (sin probar el arranque allí).
- **Prueba de carga (10/12, GG-121)**: `docs/PRUEBA-DE-CARGA.md`, `tools/carga/` (`modelo.mjs` aritmética; `carga.mjs` + `run.sh` contra el emulador en puertos 9560-9571; solo a mano, no está en `todo.sh`). Resultado: a escala pequeña cero errores; el cuello de botella más probable NO es la plataforma sino la descarga mensual de 10 GB de cada negocio (15 aparatos × lo que baja cada uno al abrir) y, después, las 100 conexiones de la plataforma (se llenan con el 1,7 % de negocios en reglas antiguas). Hipótesis por verificar en un negocio real: el arranque en frío baja `db` y `ventas` enteros.

## Seguridad y operación del 26/11 (auditoría, Workers, servidor de reservas) — publicado con sello 26/11/2026 15:33

Costes y límites por cliente: `docs/PREVISION-DE-COSTES.md`. RGPD: `docs/RGPD-REGISTRO-DE-ACTIVIDADES.md` y `docs/RGPD-CONTRATO-ENCARGADO.md` (borradores, los revisa el abogado). Pedido en grupo (solo diseño, sin código): `docs/PEDIDO-EN-GRUPO-DISENO.md`.

- **Filtro de bots de la web de reservas** (`wzFiltroBot`, reservagastrogoan.html): un campo trampa (`.gg-miel`, fuera de pantalla, NO `display:none`, sin tabulador y oculto a lectores de pantalla) y un mínimo de 3 s (`WZ_MIN_MS`) desde que se abre el formulario. Quien va rápido de verdad (autorrelleno, «repetir último pedido») no se rechaza: espera el resto y se envía solo. ⚠️ **Turnstile/reCAPTCHA se descartaron a propósito**: las reglas de Firebase no pueden exigir un captcha, haría falta un Worker de Cloudflare intermedio y justo eso es lo que el servidor propio evita (LaLiga). No es una defensa contra un atacante que lo sepa: solo sube su coste.
- **Aforo con autocuración** (`repararHoldsAtacados` / `holdsDecidirReparacion`, js/core.js): mientras la app del negocio esté abierta, cada 10 min revisa `aforoHold`, `pedidosHold` y `mesaHold` desde ayer; un candado que no baja en 8 min (`HOLDS_GRACIA_MS`) no lo justifica ninguna reserva y se borra. Los ataques notables salen en la campana (`aforoAtacado`, «Visto»). Con la app cerrada no hay quien repare, por eso además van las reglas:
  · **Regla de `aforoHold`: una escritura no puede subir el contador más de `reservaConfirmManualDesde − 1`** (la reserva más grande que la web deja hacer sin confirmar a mano; sin ese dato, 50). La primera escritura de un turno vale hasta ese tope; las siguientes, hasta lo que ya había + el tope. ⚠️ Ese valor viaja en `info/business` del espejo: si se cambia la forma de publicarlo, la regla vuelve al tope de 50. Las tres copias de reglas siguen idénticas (`test/reglas.mjs`); prueba de emulador `test/emulador/holds-atacados.mjs`.
- **`PUENTE_CLAVE` es obligatoria** en `worker/pedidos-externos-worker.js` (mínimo 16 caracteres, cabecera `x-puente-clave`): sin ella el Worker contesta 503 y no acepta nada. Antes, con solo el `publicId` (impreso en el QR) se inyectaban pedidos falsos con el nombre de Glovo o Uber.
- **El Worker de pagos exige la cuenta del dueño** (`ownerAuthKey` en el cuerpo, comprobada contra `ownerAuth`/`codeClaims`) para conectar, desconectar y consultar Stripe; ver `worker/README.md`. `tenantLookup` ya no se puede apuntar a otra nube (reglas, 25/11).
- **El Worker `gastro` estaba conectado a GitHub** (Configuración → Compilaciones): en cada publicación en `main` Cloudflare lo redesplegaba como «solo activos estáticos» y **borraba el código de pagos y sus claves** (`/stripe/estado` daba 404). ⚠️ Ahora es un **Worker NUEVO sin Git**, con el código pegado a mano y las claves puestas otra vez. **Las claves viven SOLO en Cloudflare + el gestor de contraseñas del dueño**, nunca en el repositorio. Si un día se quiere publicar desde Git: `wrangler.jsonc` propio apuntando a `worker/pagos-worker.js`, sin activos y con `keep_vars`.
- **Cuenta de servicio de Firebase** (`FIREBASE_SERVICE_ACCOUNT`) en los dos Workers (`pagos-worker.js`, `pedidos-externos-worker.js`): JWT RS256 firmado con WebCrypto → token de Google compartido entre llamadas y cacheado hasta 2 min antes de caducar. Sustituye al «Database secret», obsoleto en Firebase; `FIREBASE_DB_SECRET` queda solo como respaldo si no hay cuenta de servicio. Prueba: `test/pagos-worker-cuenta-servicio.mjs`. ⚠️ La clave privada se pega entera como SECRETO; nunca en el chat ni en un fichero. **El Worker de pedidos externos NO está desplegado** (solo hace falta para delivery: Glovo/Uber/Just Eat); cuando se despliegue lleva su propia `PUENTE_CLAVE` y su cuenta de servicio.
- **Servidor de Hetzner de la web de reservas RECREADO (26/11): IP `5.222.10.11`**; el viejo (`5.222.2.92`) se borró. El registro A de `reservas` apunta a la IP nueva (nube gris, TTL 1 min). Se creó con `servidor/fase1/cloud-init.yaml`, como siempre. La CSP del `Caddyfile` es idéntica a la de `deploy/reservas/public/_headers`. Cómo recrearlo: `docs/GUIA-PARA-EL-DUENO.md`.
- **Favicon de reservas = archivo real** (`favicon.ico` y `favicon.png` en `deploy/reservas/public`, copiados por `build.sh` y `deploy/actualizar.sh`): el navegador pide `/favicon.ico` aunque la página lleve el icono incrustado y el `try_files` del Caddyfile devolvía la página entera.
- ⚠️ **Trampa de pruebas: las fechas relativas deben quedarse dentro del mes.** A final de mes, «dentro de 5 días» cae en el mes siguiente y el historial de pedidos (que filtra por mes) no lo enseña: la prueba falla por la fecha, no por la app. `test/pedidos.mjs` recorta `f(d)` al último/primer día del mes; hacer igual en cualquier prueba nueva.
- **Pruebas del emulador (26/11)**: `cobro.mjs` ahora sale con código 1 si algo falla, espera a `dbReadyPromise`, vacía con el token de administrador del emulador (con las reglas reales la raíz está cerrada y el DELETE daba 401 sin que se notara) y da por avisada la copia de seguridad (la ventana «Copia de seguridad» bloquea el repintado remoto, a propósito). ✅ **Resuelto y comprobado el 25/12 (`cobro.mjs` 4/4: quedan las dos ventas y se avisa del duplicado); lo que sigue es historia.** Hallazgo del 26/11: dos aparatos cobrando la MISMA mesa crean dos ventas con el mismo `id` (= el del pedido); `mergeArraysById` las funde en UNA y la otra se pierde en silencio, y `avisarSiCobroDuplicado` (que busca ids repetidos) no puede saltar jamás. Los casos 1 y 1b de `cobro.mjs` salen en rojo por eso. Comprobado de nuevo el 26/11 (noche) con el emulador: `cobro.mjs` 2 de 4 en rojo (esos dos, `exit 1`), `aparato-nuevo.mjs` 9/9 y `qr-mesa-nube.mjs` 7/7 en verde, repetidas dos veces.

## Web comercial: REVERTIDO el rediseño (16/11), se trabaja página a página con el dueño

El 15/11 se rehízo toda la web comercial de golpe y al dueño **no le gustó en absoluto**: «es mejor cuando te superviso el trabajo». Se restauró `deploy/web/public` tal cual estaba (commit `a152bda`: las páginas empaquetadas de antes + `gracias.html`) y se quitó `test/web-comercial.mjs` de la batería.
- ⚠️ **No volver a rediseñar la web por la noche y en bloque.** Ahora: una página cada vez, el dueño supervisa y aprueba cada cambio antes de publicar.
- `tools/web/` (generador, `web.css`, `web.js`, `contenido.mjs`) se conserva solo como material por si el dueño quiere recuperar alguna pieza; no se publica.
- Las páginas antiguas aún enseñan el precio viejo (100 €) y el enlace de pago antiguo (`aFa6oGeSK44jaFw1mvdwc01`); el vigente es `https://buy.stripe.com/bJebJ0cKCfN19Bsc19dwc03` (300 € + IVA el primer año, 240 € + IVA después). Se corrige con el dueño, página a página.

## Pendiente (16/11): sacar la web de reservas —y más adelante TODO— de las IP de Cloudflare

Conclusión tras hablar con el soporte de Cloudflare y buscar: el bloqueo de LaLiga es **por IP**, no por DNS ni por registrador. En el plan gratuito no hay IP dedicada (solo Enterprise/BYOIP, descartado: pago recurrente). Cambiar de registrador (IONOS…) no sirve; WARP/VPN tampoco (lo tendría que instalar el comensal; una web no puede crear una VPN).
- **Solución prevista**: VPS con IP propia (Hetzner ~5 €/mes u Oracle Always Free), Caddy con HTTPS, y `reservas.gastrogoan.com` como registro A en **nube gris** (solo DNS) en Cloudflare. Mejor aún, dos servidores en proveedores distintos con dos registros A. Antes de contratar, mirar la IP en `hayahora.futbol` y probar en un sábado de partido. No está garantizado que LaLiga no la bloquee.
- **Fase 1**: solo `reservagastrogoan.html` + `fonts/` + `sw-reservas.js`. **Fase 2 (pendiente, «en un tiempo X», decisión del dueño)**: migrar TODO (app de gestión, web comercial, panel de admin). Ojo: el Worker de pagos de Stripe vive en Cloudflare y habría que valorar moverlo; Firebase es de Google (no comprobado si se ve afectado). Un solo servidor es punto único de fallo.
- Aún no se ha contratado nada. Espera la respuesta del amigo informático del dueño.
- **Kit preparado en `servidor/` (16/11), SIN usar ni contratar nada**: `Caddyfile` (reservas, app, admin, web y pagos con las mismas cabeceras que los `_headers`), `docker-compose.yml`, `pagos/servidor.mjs` (adaptador que corre `worker/pagos-worker.js` en Node sin tocarlo; probado en local: 404, CORS, firma de Stripe mala y buena), `pagos.env.ejemplo` y `publicar.sh` (rsync a un servidor). **No probado**: el Caddyfile (no hay Caddy aquí) ni el despliegue real. Si se usa, cambiar el webhook de Stripe a `https://pagos.gastrogoan.com/stripe/webhook` y `PAGOS_WORKER_URL` (js/core.js) con respaldo al `workers.dev`. Firebase NO se puede mover (es de Google, y la regla es que cada negocio use el suyo). El dueño lo consulta con un informático de confianza antes de decidir.

### Web comercial terminada (16/11) — cómo se regenera
Inicio, Asesoría, App y Le Petit Comité rehechas sección a sección con el dueño (es/ca/en). **Se regenera TODO con `bash tools/web-parche/todo.sh`** (inicio → asesoria → app → eventos → seo). ⚠️ `seo.py` va el último: los generadores parten de git (`a152bda`) y dejarían las páginas interiores sin título. Las interiores son «bundles» (la página se monta con JavaScript): los datos de Google van en el `<head>` de fuera Y en el de la plantilla. Hay `sitemap.xml`, `robots.txt` e imágenes para compartir en `img/og-*.jpg` (`tools/web-parche/og.mjs`). Contacto siempre con mensaje ya escrito; compra con el enlace vigente de Stripe.
- **Legal** (`tools/web-parche/legal.py`, 16/11): aviso legal, privacidad y cookies, condiciones de compra de la App (es/ca/en), enlazadas desde una «i» junto al logo del pie de TODAS las páginas (`legal.info_html`; `seo.py` la pega al último logo de las interiores), sin barra aparte. Titular: autónomo; Le Petit Comité es del mismo titular. La App se cobra como suscripción anual de Stripe (240 € + IVA al año, más 60 € + IVA de instalación solo el primer año: 300 € + IVA el primer pago) y los pagos NO son reembolsables. La web no usa cookies (por eso no hay banner): no meter nada que las ponga sin revisar la política. Stripe → condiciones del servicio = `/condiciones` y casilla de aceptación obligatoria en el enlace de pago. ⚠️ Texto de partida, pendiente de revisión por un abogado.
- **Asesoría › tras la ruta 360** (`tools/web-parche/asesoria_plan.py`): «¿Te suena alguna?» (las seis áreas: hoy → con el Plan 360º, en tu bolsillo / en tu vida, botón «Me pasa» que viaja en el WhatsApp), «Lo que ganas tú» y el Plan 360º con formato real (2 días presenciales + 4 semanas de seguimiento online y presencial + cierre con sus números) y precio (950 € + IVA; mantenimiento 75 € + IVA/mes). «Hoy» va SUBRAYADO, nunca tachado (no se leía). Ruta 360 → ¿Te suena? → Lo que ganas → Plan es UN recorrido unido por `.gg-union`, con tamaños acordes al resto de la web, y «Aperturas» va al final, bajo el precio. ⚠️ Sin cifras de resultados inventadas. Contadores y animaciones guardan su estado en el script, no en el elemento: la página se monta dos veces y una copia a medias se quedaba congelada («3.357 €»).

### Nada que «huela a IA» en la web comercial (17/11, pedido del dueño)
Revisión entera de la web y quitado (bloque «Fuera lo que huele a plantilla de IA» en `tools/web-parche/volver.py`, que va en todas las interiores): brillos que barren los botones, botones que laten, flechas que empujan solas, iconos que flotan, resplandores de color, tarjetas que se inclinan y luz que sigue al ratón, etiquetas con una raya a cada lado (ahora: el punto verde del logotipo delante), frases-eslogan en tríada («Un método. Seis áreas. Ningún ángulo muerto.», «Sin trucos. Sin letra pequeña.») e incisos entre rayas largas (`seo.py` los pasa a paréntesis). ⚠️ No volver a meter nada de eso. Lo que SÍ es de GastroGoan y se queda: la rueda que gira, la máquina de escribir, el flotar del retrato, la luz de lámpara de la portada y la flecha que avanza al pasar el ratón.
Le Petit Comité: los MISMOS ocho menús de ejemplo en es/ca/en (`tools/web-parche/eventos_menus.py`, pestañas 4 + 4).

### Guía de diseño de la web comercial (16/11): «que se vea como la app»
Colores: tinta `#1C1A17`, oliva `#4A5D4E` (único acento; lo marcado/elegido, nunca negro), crema `#FAF8F4`, blanco para tarjetas, línea `#E7E2D9`, texto secundario `#716C65`, cuerpo `#3D3A34`. Tipografía: Schibsted Grotesk (titulares 600, tracking apretado, y el texto corrido) + IBM Plex Mono en mayúsculas con espaciado para etiquetas, números, rótulos Y las descripciones cortas bajo los títulos (decisión del dueño, 16/11: «el mono forma parte de la tipografía de GastroGoan»); nunca serifa. Letra ≥ 11 px, objetivo táctil ≥ 44 px, esquinas 3 px, filetes finos sin sombras fuertes, aire por los cuatro lados y sin espacios muertos. Botón principal en tinta que pasa a oliva; hover = barra/filete verde, flecha que avanza. Movimiento corto, solo dentro de `prefers-reduced-motion:no-preference`. Tamaños fluidos con `clamp()`. Probar en 320-1920 px y en es/ca/en. La portada (`tools/web-parche/inicio.py` → `index.html`, `ca-inici.html`, `en-home.html`) es el modelo. Se trabaja UNA página cada vez, el dueño supervisa y no se publica sin su visto bueno.

## Pedidos de Glovo, Uber Eats y Just Eat: dónde estamos (17/11)

Informe completo: `reports/Integración delivery plataformas GastroGoan.md` (y sus notas en `research_notes/`). Resumen de lo decidido:
- **Separar SERVICIO y DATOS.** Servicio: el restaurante sigue con la tablet/impresora de la plataforma; varias pantallas (tablet de Glovo en delivery, TPV en sala, Comandas en cocina). Datos: que GastroGoan sepa ventas, comisión, IVA y, si se puede, platos.
- **Deliveroo se fue de España en 2021**: no se integra. Las tres que importan: Glovo (la primera), Uber Eats, Just Eat.
- **Descartado**: capturar el ticket impreso, leer la web de la plataforma, reenviar notificaciones (frágil o contra sus términos); Deliverect (pide servidor y ~100 locales).
- **Uber Eats y Just Eat**: acuerdo comercial/NDA, una sola dirección de webhook por integrador → exigen pieza central (Worker compartido, ~5 €/mes en total al crecer, repercutible en la licencia). Uber exige 99 % de pedidos bien.
- **Glovo (Partner API v2, documento que pasó el dueño el 17/11)**: las claves (`client_id`/`client_secret`, OAuth client_credentials, token de 2 h) las GENERA EL PROPIO NEGOCIO en su Partner Portal → Todos los ajustes → «Shop Integrations Plugin»; hay sandbox (`sandbox.partner.deliveryhero.io`, credenciales aparte, autoservicio); hay webhook (HMAC) Y consulta `GET /v2/chains/{chain}/vendors/{vendor}/orders` (60 días) → se puede hacer **por negocio y sin pieza central** (como la nube). Estados: ACCEPTED (+accepted_for), READY_FOR_PICKUP, DISPATCHED; cerrar local / tiempo extra (`Manage Outlet`). Datos del cliente llegan enmascarados. **No trae la comisión.** ⚠️ Ese documento es de **Q-Commerce** (tiendas): falta confirmar que un restaurante en España tiene ese plugin.
- **Alternativas sin permisos**: importar la liquidación de cada plataforma (gratis para todos; da ventas/comisión/IVA, no platos) y HubRise (35 €+IVA/mes por local, lo paga el restaurante; API usable desde el navegador).
- **Fallos detectados en la app, SIN corregir**: `recibirPedidoPlataforma` guarda nombre/teléfono/dirección del cliente de la plataforma (los contratos lo limitan: no crear ficha de cliente y borrar al entregar); la comisión de Mi Negocio podría no aplicarse a pedidos que entran por el puente (probar de punta a punta).
- **Esperando al dueño**: (1) captura de su Partner Portal de Glovo buscando «Shop Integrations Plugin»; (2) si existe, credenciales de SANDBOX (nunca las de producción en el chat); (3) respuesta de Glovo a «¿el Partner API está disponible para restaurantes en España?»; (4) solicitudes de integrador a Uber Eats y Just Eat cuando toque; (5) ficheros reales de liquidación para el importador.

## Ventas de plataformas apuntadas a mano en el cierre de caja (25/11, `test/cierre-plataformas.mjs`)
Hoy NO hay integración con Glovo/Uber Eats/Just Eat. Mi Negocio → Plataformas define comisión, IVA de la comisión, `isp`, `facturaReal` y, nuevos, `ivaVentaPct` (IVA de LA VENTA: '' = el del negocio) y `activa` (si sale en el cierre). Al cerrar caja se apunta lo vendido HOY por cada una (bruto con IVA + pedidos opcionales) → UNA venta por plataforma y día (`registerPlatformSettlementSale`, js/operations.js): `tipo:'delivery'`, `origen:'plataforma-manual'`, `metodoPago:'Plataforma'`, `sinFichaCliente`, mismo `sale.plataforma` y `comisionPlataforma` que `applyDeliveryCommission`, así todo lo de aguas abajo (IVA, comisiones, libros, `isp`, `facturaReal`) funciona sin cambios.
- ⚠️ NO es efectivo ni tarjeta ni ticket: `getSalesForClosure` y `cardBreakdownInRange` la excluyen por origen (`esVentaPlataformaManual`), no se numera (serie T) ni va a VeriFactu, y el libro de emitidas la lleva en su propio asiento resumen por plataforma y tipo (no mezclada con los F2 de tickets).
- Apuntar otra vez el mismo día CORRIGE en el sitio (`correcciones[]`); anular = `requestCancelSale` (rectificativa). Un día con comida y bebida a distinto IVA no se parte con una sola cifra (límite declarado: se elige el tipo dominante).
- `ventaNTickets(s)`: un asiento cuenta `pedidosN` tickets (Panel, KPIs del coach). `platosStats` los excluye (no son un plato).

## Tanda autónoma del 17/11 (noche): qué se hizo y qué queda
- Hecho: pedidos de plataforma enlazados con la plataforma de Mi Negocio (comisión) y SIN teléfono ni dirección del cliente (`sinFichaCliente`); QR de mesa con **alias** (`qrAlias`, `qrRotadoEn`: el token perdido al sincronizar sigue valiendo, rotar lo invalida); aviso de copia de seguridad **por negocio** (`DB.business.backupAvisoDia`); borrados `landing.html` y `catalogo.html`; 16 frases nuevas con obra y referencia (254 en total; 294 tras la tanda del 18/11).
- ⚠️ **«Atrás» que cierra ventanas (18/11, hecho con otro enfoque):** el primer intento (una entrada de historial por ventana, en `openModal`/`closeModal`) rompía `test/sin-guardar.mjs` y se retiró. Ahora NO se toca `openModal`/`closeModal`: en `popstate`, si hay una ventana abierta, se vuelve a poner la entrada de la pantalla (`pushState`) y se cierra la ventana por el mismo camino que tocar fuera (que pregunta si hay cambios sin guardar). Pruebas en `test/atras.mjs`. No volver a añadir historial dentro de `openModal`.
- **Seguridad de las reservas (18/11, HECHO con cifrado, sin tocar reglas):** el buzón `public/$id/requests` se puede leer con solo conocer el publicId, y las solicitudes esperan ahí mientras la app está cerrada. Ahora la web CIFRA nombre, teléfono, email, dirección y notas (`CAMPOS_PRIVADOS_SOLICITUD`) con la clave PÚBLICA del negocio (RSA-OAEP 2048 + AES-GCM, WebCrypto) en `pushSolicitud`/`cifrarSolicitud` (reservagastrogoan.html) y solo la app, que guarda la privada (`DB.business.reqPriv`, nunca en `CAMPOS_PUBLICOS`), las abre (`descifrarSolicitud`, `ggDescifrando` envuelve el oyente en js/core.js). La pública sale en `info` (`reqPub`, `negocioParaElEspejoPublico`). Sirve también a negocios con reglas viejas: sin clave publicada (app antigua) o sin WebCrypto la web envía en claro como siempre. Límites: una solicitud ya en el buzón se queda en claro hasta que se procese; si un aparato no tiene aún la clave privada (otro la generó) la solicitud se deja SIN tocar y se reintenta; alguien que reescriba `info.reqPub` desvía solicitudes nuevas hasta que la app republique (ya podía escribir `info`). Prueba: `test/solicitudes-cifradas.mjs`. Un mensaje de `pedido_aviso`, cancelar y modificar no llevan datos personales y no se cifran.
- **Generador en repo público:** la única forma de ocultarlo es hacer el repositorio privado (Ajustes de GitHub, lo hace el dueño). Ojo: en privado, GitHub Actions pasa a 2.000 min/mes gratis y la batería completa en cada push los gastaría.
- **Frases del día:** 357 (faltan 8 para 365; +35 y +63 el 18/11, todas con obra y referencia en Wikiquote); solo con obra y referencia que se pueda comprobar. No se añaden de memoria si hay duda: las 8 que faltan se dejaron fuera por no poder comprobarlas.

## Normas del 18/11 (rondas de capturas del dueño en un Android real) — NO deshacer

Plan y estado punto a punto en `reports/plan-sala-gestion-18-11.md`. Cada una salió de algo que el dueño vio mal:
- **No hay botón «Más» en las tiras de pestañas/filtros** (`ggPestColapsables` ya solo retira botones viejos): las pestañas envuelven y se ven TODAS. Gestión Económica las pone en rejilla de 2 columnas.
- **Comanda del TPV estilo PDA** (`renderTableOrderModal`, js/tpv-sala.js): título «Mesa N · X pers.» centrado; debajo, pequeños y juntos, «Cambiar de mesa» y «Alérgenos» (`.tp-or-acciones-cab`); NO se pinta el camarero ni «Propietario» (solo se ve en la vista general de mesas; sin camarero asignado sale un botón para asignarlo). Las alergias NO se repiten en un recuadro (`mesaAlergiasTexto`); en cocina el aviso es un `<details>` discreto.
- **Botones pequeños por encargo del dueño** en la comanda (cabecera, líneas −/+/⋯, bandeja): el mínimo táctil de `test/movil.mjs` baja a 28 px SOLO ahí.
- **Una línea por plato** (cantidad · nombre · precio); un menú de la web llega como «Menú (Grupo: opción…)» y `tpvLineaNombreHtml` no repite el nombre. **Tomar nota**: cartas/menús en UN desplegable (`#tp-sel-carta`) y «Tu selección» (`tpvBandejaHtml`) pegada abajo con − n +.
- **Repintar la comanda conserva el scroll** (antes «marchar» subía arriba): `test/tpv-scroll.mjs`. Si se toca el repintado de otra pantalla con acciones (marchar, avanzar…), conservar el scroll igual.
- **Anulaciones y arqueos** se abren en el mes en curso con `ggPeriodoHtml` (`tpvHistFiltra`).
- **Reservas del día**: filas `<details>` plegables (hora · nombre · personas); semana con «+» pequeño en los días vacíos.
- **Textarea de toda la app**: sin tirador y con auto-alto (delegación en js/ui.js). **«?» de ayuda** = botón de 28 px junto a su rótulo. **Lupa de buscadores**: regla común. **Una línea nunca lleva SOLO un lápiz/«⋯»/botón.** Pasos editables (Higiene, protocolos): texto fijo y «Editar» en el «⋯».
- **«Fiabilidad» NO se enseña en ningún sitio** (tarjeta de impuestos, traza, manual, contexto de IA). El motor sigue calculando `T.nivel` por dentro; no volver a pintarlo.
- **Un campo de Mi Negocio no puede «no hacer nada»**: la tarjeta Pedidos guarda cada campo al salir (`savePedidosConfig` por delegación) y zonas/códigos muestran una vista previa de cómo los entiende la app (`entPreviewHtml`).
- **Dos agentes tocando la misma cabecera dejan reglas duplicadas** (pasó en Oferta: dos soluciones para `.oc-sec-cab` y se rompió): antes de fusionar, buscar selectores repetidos.
- **Web pública**: flechas SVG (el glifo «→» no se centra), menús = título + precio + «i», sin «Evitar alérgenos».
- **Pedido del TPV (18/11, 3.ª ronda)**: ya NO hay rondas ni cabeceras de ronda, solo una lista (`renderOrderComandaPanel`); en «Tomar nota» las secciones son **solo texto** (sin emoji, botón pequeño) y en la carta va SIEMPRE primero lo que es carta y debajo los menús (nunca carta · menú · carta). La cabecera de cada tanda lleva «Marchar» corto. La cantidad de un plato no puede inflar su tarjeta.
- **APPCC › Alérgenos por secciones**: se entra en una sección (como la carta) y se ve cada plato con lo que lleva o «Sin alérgenos declarados»; la lista plana solo sale al buscar/filtrar (`lpAlergEntrar`, `lpAlergSecciones`). El texto es de Sala/Cocina (bebida/plato).
- **Scroll global** (js/polish.js): un `scrollContentToTop()` dentro de un repintado cuenta como navegar (no se restaura el scroll); las funciones `render…` envueltas conservan su `toString()` original (pruebas que leen su código).
- Fiscal (agente, 18/11): 130 con minoración verificada, Navarra verificada, ejercicio 2023 cargado (difícil justificación al 7 %); ver «Sigue PENDIENTE» arriba.
- **Cambio de contraseña (25/11, `test/cambio-contrasena.mjs`)**: el PIN de la cuenta del dueño se guarda hasheado en CADA aparato (`gastrogoan_owner_login.pinHash`) para entrar sin internet. Al cambiarlo en uno, la nube muda la cuenta a la ruta nueva y borra la vieja, pero los demás aparatos **daban por buena la antigua para siempre**. Ahora, con internet, `confirmOwnerAccess` comprueba (`ownerLoginSigueVigente`, 3 s) que la cuenta sigue en la ruta de ese PIN; si no, borra la copia local y pide el nuevo («se cambió en otro aparato»). Al abrir la app con la sesión iniciada pasa lo mismo (`comprobarVigenciaDelAcceso`). **Sin internet NO se bloquea a nadie** (null = no se sabe). Si el borrado de la ruta antigua falla, se apunta (`OWNER_OLD_AUTHKEYS_LS`) y se reintenta (`limpiarCuentasAntiguasPendientes`). **Empleado**: el acceso validaba contra la copia LOCAL del negocio (anticuada, y en un negocio no abierto no se actualiza nunca): ahora, con internet, manda la lista de empleados de la nube (`empleadosFrescosDeLaNube`, 4 s, solo `…/db/employees`); sin internet, la copia local.
- ⚠️ El plugin de privacidad bloquea comandos de shell que lean ficheros que contienen el correo del dueño junto a datos de clientes (js/ui.js, a veces js/app.js y el propio CLAUDE.md): usar Read/Grep/Edit en su lugar.


## Tanda del 19/12 (publicada, sello 19/12/2026 02:54)

- ⚠️ **«Ventas una a una» ya NO es manual**: desde el 3/12 es el único modo y se activa solo (`vnAutoActivar`, js/ventas-nube.js, ~9 s tras abrir, sesión de propietario y nube conectada). La tarjeta de Mi Negocio y la nota del 26/11 sobre la bandera apagada están obsoletas.
- **Plataforma de Firebase (medido 19/12)**: 9/100 conexiones, 91 MB (88,7 MB eran 43.894 espejos de prueba creados por tests antes del 10/12; el dueño borró 40.169 con la herramienta «Limpiar espejos de prueba» del generador; quedan ~3.700 «Bar»/«Casa Manolo…» para una segunda pasada), 1,87 GB de descargas en 18 días (lecturas del Worker a `ownerAuth`). Las reglas de la plataforma llevan `.read` solo-admin en `issuedCodes`, `tenantLookup`, `publicSlugs`, `publicLookup` (la herramienta de limpieza lista). `reglas/propuesta-plataforma-candada.json` = reglas con `info.write` solo si el nodo ya existe.
- **Worker de pagos**: 13,1k invocaciones/día, CPU P99 ~6-7 ms (límite 10). `Access-Control-Max-Age: 86400` para ahorrar preflights.
- **Web pública**: se desconecta de Firebase tras 2 min oculta / 10 min quieta (`ocio*`, reservagastrogoan.html) para no gastar conexiones de la nube del negocio.
- **Alta**: segundo paso «Elige tu plan de Firebase» (gratis o pago por uso) en `FIREBASE_GATE_STEPS`.
- **Avisos**: campana avisa si el aparato usa una nube distinta a la publicada (`avisoNubeDistinta`).
- **TPV botonera**: rótulos cortos y sin iconos entre 1181 y 1499 px; `test/tpv.mjs` mide hasta 1876 px.
- **Revisión independiente**: promo cupo por unidad, `promoVigenteAhora`, línea no verificada no entra sola, señal ya cancelada se marca para devolver, producción → stock (`distProdStockAjustar`), vales (canje con venta no se deshace), fiscal (1.620 € en módulos, 130 con pérdidas ⇒ 100 €). Pendiente del gestor: la reducción de 6.498 € (probablemente solo autónomo con un cliente/dependiente).
- **Seguimiento de nuevos clientes**: `docs/SEGUIMIENTO-NUEVOS-CLIENTES.md`.
- **Juntar mesas solas (rama `claude/juntar-mesas`, SIN publicar)**: sin mesa del tamaño pedido, la web junta dos libres de la misma zona (`mesasExtra`, `reservaMesaIds`, `mesasJuntablesLibres`).

## Auditoría completa (25/12, rama `claude/auditoria-app-2512`): lo que NO se puede volver a romper

- **Ningún bloque se sube a ciegas** (`subirBloqueComprobando`, js/core.js): cada bloque va en una transacción que comprueba que la nube sigue como se esperaba; si otro aparato la cambió, primero se funde. Antes la tablet que volvía de un corte deshacía lo de las demás. Un bloque nuevo hereda esto solo si pasa por `flushCloudSync`: **nada de `update()`/`set()` directos sobre `tenants/{id}/db`**.
- **Contadores** (stock, raciones de carta y menú, elaboraciones, puntos, usos de promo): se SUMAN las diferencias de cada aparato, no gana el último. Lo que se corta a mitad de subida se aclara con acuses y firmas (`acuses/{bloque}/{aparato}`, huecos `m0`-`m59`) para no descontar cero ni dos veces. Cada **pestaña** firma con su número (`idFirmante`).
- **Volver tras un corte** (`insistirSinRed`): Firebase espacia sus intentos hasta 5 min (y con la pestaña detrás de otra, desde el primero). La app insiste cada 10 s mientras no hay conexión. No quitarlo pensando que Firebase ya lo hace.
- **Guardado local** (`idbSet`, `volcarLocalDB`): `tx.commit()` y volcado al ocultar/cerrar; con el disco lleno (`tx.onabort`) avisa y sigue. Editar y recargar al instante NO puede perder nada (`test/recarga-inmediata.mjs`).
- **Cierre de caja de madrugada**: la noche entera (cobros, descuentos, anulaciones y lo de Glovo/Uber) va al día que acaba, también con un día de descanso por medio (`getSalesForClosure`).
- **Panel**: un periodo a medias se compara con los MISMOS días (u horas) del anterior, nunca con el entero. El food cost del Panel pesa por euros vendidos y es «de tus recetas»; el de Punto de equilibrio es compras ÷ ventas: son dos cifras y cada una lleva su apellido.
- **Tablas oficiales**: ver «Tablas oficiales por año (25/12)». Donde un año no tiene un dato publicado, la app usa el último y lo nombra (`avisoTablasTxt`).
- **Texto**: `fmtMoney`/`fmtNum`/`fmtPct1` (miles con punto desde 1.000, nunca «-0,00»), `haceDias`, `fechaParaCliente` para lo que lee un cliente. `data-i18n-aria` y `data-i18n-title` para etiquetas de `index.html`.
- **La batería estaba ciega a algunos rojos**: `espera()` daba por buena una prueba que imprimía «❌» en un caso si luego decía «✅ Sin errores». Ya no: cualquier línea «❌» la tumba.
- **La semana empieza en lunes**: lo que mira «esta semana» tiene que pensar qué pasa el lunes con lo del domingo (`distResumenSemana`). Para cazarlo, correr la batería con `GG_FECHA` en lunes.
- **Selector de negocio en móvil**: nombre junto a la flecha y la papelera; si su palabra más larga no cabe o pasa de 36 letras (`bs-largo`), el nombre se queda la línea entera. Las dos cosas las pidió el dueño o las vigila una prueba (`video-movil-global`, `remates-auditoria`).
- Pruebas: `remates-auditoria`, `dinero-azar`, `ano-nuevo`, `recarga-inmediata` (en `todo.sh`) y `test/emulador/subida-comprobada.mjs` (varios aparatos con cortes de red de verdad; correrla SIEMPRE que se toque la sincronización).

## Segunda vuelta de la auditoría (25/12): más reglas que NO se pueden volver a romper

**Medianoche.** Un restaurante cierra a la 1. Nada puede preguntar «¿es de hoy?» con `date === todayStr()` a secas si se usa de noche.
- `diaDeCajaAnterior` (caja y movimientos de efectivo), `entJornada` (reparto y monedero: antes de las 6:00 es la noche de ayer), `tramosDeHoyEnMinutos` (turnos que pasan de las 00:00, minutos por encima de 1440). La página pública repite las mismas reglas.
- Días en hora LOCAL (`todayStr`, `diaLocalDe`, `addDaysStr`), nunca `toISOString().slice(0,10)`. Lo que lee un cliente, con `fechaParaCliente`.

**Dinero: una sola cifra por concepto.**
- «Ventas» = `activeSales()` (sin anuladas) + `ventaFacturada(s)` (sin propina, decisión del 18/12). Sin IVA: `ventaSinIva(s)`. Número de tickets: `ventaNTickets(s)` (lo apuntado de una plataforma vale por sus pedidos). No sumes `s.total` a mano.
- Juntar mesas y dividir cuenta conservan señal, pagos por QR y pagos por móvil: lo ya pagado nunca se vuelve a pedir (`test/tpv-juntar-dividir.mjs`).
- **Entradas y salidas de efectivo** (`DB.cashMoves`, `movimientosCajaPendientes`): explican el cajón, NO son gasto ni ingreso. Llevan `cierreId` como las ventas y van copiadas dentro del cierre (`closure.movimientos`).
- Compras: el total de un pedido recibido es histórico (no cambia si sube el precio) y corregirlo no toca un mes cerrado.

**Comanda y cocina.** Añadir o quitar una unidad pasa siempre por el mismo camino, da igual desde dónde se toque (menús, 2×1, pagado online, hora feliz, cupo, raciones). Cambiar la unidad de un ingrediente convierte escandallo, stock e historial.

**Alérgenos: una sola cuenta.** Carta pública, comanda, TPV y lista de la inspección beben de la misma función; un plato SIN datos nunca se presenta como seguro (`test/alergenos-todas.mjs`).

**Sincronización (además de lo de arriba).**
- Un cambio que llega de otro aparato no repinta encima de lo que se está escribiendo (`ggConLoEscrito`, filas a medias con `data-gg-a-medias`). Una pantalla nueva con campos lo hereda si se repinta por el camino común.
- Listas dentro de un bloque (`ge`, `limpieza`, `idr`): se funden por id y con lápida (`mergeBloqueConListas`, `NESTED_ARRAYS_CON_LAPIDA`). **Una lista nueva que se pueda borrar tiene que entrar en `MERGEABLE_ARRAYS` y en `ARRAYS_CON_LAPIDA` (o en la anidada)**: si no, lo borrado vuelve desde la otra tablet.
- Restaurar de la papelera o recrear algo con el mismo nombre quita su lápida. «Restaurar copia» funde (`copiaFundir`): recupera lo borrado y lo roto sin pisar lo posterior, el PIN ni la nube.
- Tras sincronizar, los objetos de `DB` son OTROS: no guardes una referencia entre dos toques, guarda el id y vuelve a buscar.
- Los `id` son números y llegan como TEXTO desde un `onclick`: compara con `String()` en los dos lados. En las pruebas usa ids numéricos (con textos se escondió que la producción no sumaba al stock).

**Página pública.** Si el pago o el envío falla, se suelta la mesa apartada (`apartadoAhora`, `soltarLoApartado`) y se puede reintentar (`pagoIntentoGuardar`). «Modificar mi reserva» pasa por el mismo horario que una nueva.

**Personal.** Un fichaje sin salida de más de 16 h es un olvido (`fichajeOlvidado`): ni bloquea la entrada siguiente ni suma horas. El turno partido compara cada mitad con la suya. El horario fijo no pisa vacaciones aprobadas.

**Permiso para publicidad.** Un cliente nuevo nace SIN `marketingConsent`; no se vuelve a premarcar. La web pública no lo pide.

**Pruebas de esta vuelta** (en `todo.sh`): `tpv-unidades`, `tpv-juntar-dividir`, `compras-historico`, `cocina-unidades`, `alergenos-todas`, `reservas-clientes-fino`, `turnos-medianoche`, `fichajes-limpieza-fino`, `turnos-vacaciones-fino`, `reparto-telefono-fino`, `ventas-coherentes`, `escribir-con-nube`, `restaurar-copia`, `mi-negocio-mesas-logo`, `mi-negocio-zonas-codigos`, `web-pago-fallido`, `caja-movimientos`. Con emulador: `run-borrar-en-dos.sh`, `run-recuperar-borrado.sh`.

- **Repuesto de la web de reservas** (`worker/repuesto-reservas-worker.js`, `docs/REPUESTO-RESERVAS.md`): solo cambia `proxied` del registro A, nunca borra ni crea registros. No volver al CNAME de Pages (error 522 si el dominio no está dado de alta). Prueba: `test/repuesto-reservas.mjs`.
- **⚠️ A `main` se sube SOLO con `tools/subir-a-main.sh "mensaje" fichero...`** (26/12). El servidor de reservas en marcha borra la versión en uso si `deploy/reservas/public/` no cambia en varias publicaciones seguidas (404 real el 26/12; lo tapó el repuesto). El guion renueva `version-servidor.txt` en cada subida. Al publicar la app entera, incluir ese paso igual. Deja de hacer falta cuando se recree el servidor con `servidor/fase1/cloud-init.yaml`, ya corregido.

## Informes de personal (1/01/2027, `js/informes-personal.js`, `test/informes-personal.mjs`)

Ficha del empleado → «Informe de horas»; Personal o Fichajes → «Informes» (horas y pluses, vacaciones, bajas, puntualidad, una hoja por empleado); Fichajes → «Pluses y festivos». Por mes, trimestre, año o fechas; papel/PDF y Excel.
- **Una sola cuenta**: todo sale de `fichCalcular(anio, mes, todos, {dias, emps})` (js/fichajes.js). Nunca calcules horas aparte para un informe.
- **Los precios de los pluses nacen vacíos** (`DB.business.pluses`): los fija el convenio de cada sitio y la app no propone ninguna cifra. Sin precio, las horas se cuentan pero no valen euros. La noche es 22:00-6:00 (art. 36 ET) y se puede cambiar.
- **De más y de menos no se compensan.** Domingo y festivo van por la hora real del reloj (`criterio:'real'`) o por el día en que empieza el turno (`'inicio'`); un festivo en domingo cuenta una vez, como festivo.
- **El papel del empleado dice «Baja», nunca el tipo** (dato de salud), y lleva solo horas salvo que el dueño marque los euros. El empleado saca el suyo, sin euros.
- **«Pasar a la nómina» sustituye** lo del mes en `g.extrasMes` (conserva `plusNoCot`) y no toca un mes cerrado.
- **Vacaciones**: cuentan las aprobadas ∪ los días V puestos a mano en el calendario (`vacacionesDias`), sin contar dos veces.
- **Festivos** en `FESTIVOS_OFICIALES` (js/tablas-oficiales.js), 2026 y 2027 del BOE; los locales los añade el negocio (`DB.business.festivos`). Cargar el año siguiente cada octubre o noviembre: `docs/TABLAS-OFICIALES.md`.

## El Pase ↔ la app (31/12, `js/pase-datos.js`)

El Pase (antes Plan 360) tiene interfaz propia, `el-pase.pages.dev`. Orden del dueño: **el máximo de casillas se rellena solo desde la app**; a mano, solo lo que la app no puede saber.
- **La app deja un resumen en `tenants/{id}/pase/app`** (hermano de `db`: sin reglas nuevas, sin coste para GastroGoan, los aparatos viejos ni lo ven) y la interfaz escribe SOLO en `pase/tu`. Cada rama la escribe uno.
- **Mismas funciones que la app, nunca una cuenta aparte.** Una cifra nueva para El Pase se saca de donde ya la calcula la app.
- **Un campo que falta es «no se sabe», nunca un 0.** Nada de clientes (ni nombres ni teléfonos); del equipo, solo quién está de vacaciones, nunca una baja.
- Solo en negocios con El Pase (`paseActivo`), solo lo que cambia, y **en pasos cortos con descanso** (`pasePasos`, dentro de `conVentasEnCache`): con 20.000 ventas, hecho de una vez, paraba la pantalla 1,4 s.
- Se abre desde Gestión → Plan 360° → «Abrir El Pase»: la llave va detrás de `#`, no llega a ningún servidor, y la interfaz la quita de la dirección. Tras 8 h sin usarla se cierra, como la app.
- ⚠️ **El código de la interfaz y el método NO van en claro en este repositorio (es público)**: solo cifrados, en `docs/el-pase/`, y la llave la tiene el dueño. Si se activa la puerta por aparato (`accesos/{id}/activo`), hay que darle su llave a la interfaz o dejará de leer.
- En Firebase, claves `d0`…`d6` y no `0`…`6`: los números los convierte en lista.
- Pruebas: `test/pase-datos.mjs` (en `todo.sh`) y `VN_TEST=pase-nube.mjs bash test/emulador/run-ventas.sh` (con `PASE_WEB=<carpeta>` prueba también la interfaz).
