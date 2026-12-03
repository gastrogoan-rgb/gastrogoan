# Diseño: reglas de Firebase (tanda B) e identidad por negocio (tanda C1)

Estado: **PROPUESTA — NO APLICADA** · 3/12/2026. Nada de lo de aquí está en producción. Lo que toca reglas lo pega el dueño; lo estructural exige su autorización.

---
## B1 · Cerrar la suplantación de dueño (GG-015, GG-079) con una regla

**Hoy** (`ownerAuth/$authKey .write`): cualquier sesión anónima puede CREAR un nodo en una ruta libre con un `user` que exista en `ownerNames`. Demostrado en el emulador (`test/emulador/suplantacion-reglas.mjs`): sin saber el PIN, el atacante pasa la «prueba de dueño» del Worker de pagos.

**Qué flujos legítimos crean un `ownerAuth` desde el cliente** (hay que seguir permitiéndolos): cambiar el PIN (`changeOwnerAccessPin`: crea el nodo NUEVO copiando el viejo y después borra el viejo), el código GGGG (usa la misma función) y la recuperación por email (lee el `authKey` viejo desde `ownerByUid`). El alta y la reemisión las hace el administrador (generador) y ya pasan por la cláusula de admin.

**Idea:** un nodo nuevo creado por un no-administrador solo es válido si **declara de qué nodo viene (`movedFrom`) y ese nodo existe y es del MISMO usuario**. Para forjarlo hay que conocer el `authKey` actual, que es secreto (derivado del PIN): ya no basta saber el nombre de usuario.

Regla propuesta (sustituye la tercera alternativa del `.write`; las otras dos —admin y borrar— no cambian):

```
!data.exists()
&& newData.hasChild('user')
&& root.child('gastrogoan/ownerNames').child(newData.child('user').val()).exists()
&& newData.hasChild('movedFrom')
&& root.child('gastrogoan/ownerAuth').child(newData.child('movedFrom').val()).child('user').val() === newData.child('user').val()
```

**Orden obligatorio de despliegue (si no, se rompe el cambio de PIN de los dueños con la app antigua):**
1. Publicar PRIMERO la app que escribe `movedFrom` en `changeOwnerAccessPin` (cambio pequeño en `js/core.js`, con su prueba). El service worker actualiza los aparatos en horas.
2. Esperar a que los aparatos activos la tengan (una semana es prudente).
3. Entonces el dueño pega la regla nueva en la consola de la plataforma.
4. Comprobar con `suplantacion-reglas.mjs` (los casos A1-A3 pasan a ❌ = atacante bloqueado) y con `acceso-email.mjs`, `gggg-reset.mjs` y `cambio-contrasena.mjs`.

**Riesgo residual (honesto):** no impide adivinar un PIN de 4 dígitos (GG-079): quien lo adivine conoce el `authKey` y puede mover la cuenta. Eso se cierra forzando PIN largo y, de fondo, con C1.

---
## B2 · `.validate` por campo en el buzón y reglas que faltan (GG-062 capa 3, GG-050, GG-072)
Texto a preparar con sus pruebas en `aislamiento-reglas.mjs`: en `public/$publicId/requests/$requestId`, tipos y longitudes máximas por campo (`people` número 1-99, `date` `YYYY-MM-DD`, `time` `HH:MM`, textos con tope); regla para `saturationEvents` con tope de tamaño; `coaching360` con `name` ≤ 200 y sin permitir a cualquiera. Mismo despliegue: tres copias de reglas idénticas (`test/reglas.mjs`) y pegado por el dueño.

---
## C1 · Identidad por negocio (GG-004, GG-015 de fondo, GG-019, GG-029, GG-076)

**Problema de raíz:** en la nube de cada negocio solo existe `auth != null`. Cualquiera con el `tenantId` (derivado del código de licencia, que ve cualquier empleado) lee y escribe todo; cualquier visitante de la web pública reescribe la ficha pública y la clave de cifrado de los clientes.

**Objetivo:** que las reglas sepan quién es el dueño del negocio y puedan exigirlo para lo sensible, **sin servidor propio, sin planes de pago y sin dejar fuera a ningún negocio actual**.

**Pieza 1 — El dueño con identidad real en SU Firebase.** En el asistente de la nube (ya existe, paso obligatorio) el dueño inicia sesión con correo (enlace por email, gratis). Se guarda `tenants/{id}/owners/{uid} = true`. Las reglas de escritura de lo sensible (`public/$id/info`, claves de cifrado, ajustes de la nube) exigen `root.child('…/owners/'+auth.uid).exists()`.

**Pieza 2 — Clave de cifrado firmada.** `reqPub` (clave pública con la que la web cifra los datos de los clientes) solo escribible por el dueño, y la web la comprueba contra una huella que viaja en el enlace o QR del negocio. Cierra GG-076 (cifrado anulable).

**Pieza 3 — La pregunta abierta: cómo entran los empleados.** Hoy un empleado entra en un aparato nuevo con nombre + PIN + código, **sin el dueño presente**, y usa una sesión anónima. Si `tenants/{id}` pasa a exigir identidad, el empleado necesita una credencial. Opciones, a decidir con el dueño:
- **(a) Capacidad por aparato:** el empleado entra con el código y recibe un token por aparato que el dueño puede revocar. Pro: simple. Contra: el primer acceso exige que algo lo autorice.
- **(b) Credencial derivada del PIN del empleado** guardada hasheada en `tenants/{id}/accesos/`, comprobada por las reglas con una ruta-capacidad (como `ownerAuth`). Pro: sin dueño presente. Contra: hereda la debilidad de los PIN cortos.
- **(c) Dejar a los empleados como están** (lectura/escritura general de datos operativos) y proteger solo lo sensible con la identidad del dueño (Pieza 1 y 2). Pro: no rompe nada, cierra GG-029, GG-076 y GG-015. Contra: GG-004 (el código sigue dando acceso a los datos operativos) queda mitigado, no resuelto.

**Recomendación:** empezar por **(c)** (Piezas 1 y 2): es la parte que cierra los críticos con menos riesgo y se puede probar entera con el emulador. Reservar (a) o (b) para una segunda fase.

**Migración sin dejar fuera a nadie:** al abrir la app, si el dueño no tiene identidad, se le pide una vez (aviso); mientras tanto las reglas antiguas siguen valiendo (dos conjuntos de reglas conviven, el nuevo solo para los nodos sensibles). Un negocio sin identidad queda tan protegido como hoy, nunca peor.

**Necesita decisión del dueño** antes de escribir código: ¿se acepta (c) como primera fase?, ¿el correo del dueño en cada negocio?, ¿qué pasa con negocios sin acceso a su correo?

---
## C2 · Sincronización por registro (GG-083, GG-053, GG-082)
Hoy se sube el bloque entero (`update({ingredients: [...todo]})`), de ahí que un aparato que vuelve pise los cambios de OTROS registros hechos por otro aparato. Diseño: en los bloques editables por id (ingredientes, carta, empleados, clientes…) guardar cada registro como un hijo de la nube (`db/ingredients/{id}`) y subir solo los registros cambiados (diferencia contra la foto base persistente que ya existe desde GG-049). Ya hay un precedente probado: las ventas una a una (`ventas-nube.js`). Se hace bloque a bloque, empezando por los de más riesgo, con bandera de activación por negocio y las pruebas de dos aparatos como criterio (`sync-escenarios.mjs`: S2 «distintos registros» debe pasar a ❌).

---
## C1 · Variante SIN correo (3/12, pedida por el dueño: «que siga como ahora, que es muy cómodo»)

**Hallazgo clave:** las reglas de la nube de un negocio y la cuenta del dueño (`ownerAuth`) viven en PROYECTOS de Firebase distintos, así que una regla del negocio **no puede comprobar** «este usuario es el dueño según la plataforma». La prueba de propiedad tiene que ser un secreto que las reglas del propio negocio sepan comparar.

**Mecanismo propuesto («reclamar por capacidad»):**
1. El dueño ya tiene un secreto que nadie más conoce: el `authKey` derivado de usuario + PIN. De él se deriva `S = SHA-256('owner-cap:' + tenantId + ':' + authKey)` en el aparato, **solo en `localStorage`, nunca en la base** (si estuviera en `tenants/...`, cualquier sesión lo leería).
2. La primera vez que un aparato con la sesión del dueño se abre tras la actualización, escribe `public/{publicId}/ownerKeys/{S} = true` y `public/{publicId}/owners/{su uid} = {k: S}`. Esos nodos no tienen regla de lectura: solo las reglas los ven.
3. Regla de `info` (y de lo sensible): si el negocio **ya tiene** propietarios, solo escribe quien esté en `owners/{auth.uid}`; si no los tiene, queda como hoy (migración sin dejar fuera a nadie). Un segundo aparato del dueño (tras introducir usuario + PIN) deriva el mismo `S` y se da de alta con `owners/{uid} = {k: S}`, que la regla acepta solo si `ownerKeys/{S}` existe.
4. Misma fuerza que la cuenta actual (usuario + PIN); no hay correo ni pasos nuevos para el dueño.

**Tres riesgos que hay que decidir (no los decido de noche):**
- **Tablets de empleado.** Hoy el espejo público (carta, aforo) lo publica CUALQUIER aparato con la app abierta. Si `info` pasa a «solo dueño», un aparato que nunca tuvo sesión de propietario no podrá republicarlo: el espejo se quedaría sin actualizar si solo hay empleados trabajando. Opciones: (i) aceptar que lo publique el aparato donde el dueño entró alguna vez (en la práctica la tablet del local); (ii) separar `info` en dos: lo sensible (clave de cifrado, enlace, ajustes) solo dueño y lo operativo (carta, aforo) abierto como hoy. **Recomiendo (ii).**
- **Primera reclamación.** Hasta que el dueño abra la app nueva, un atacante que conozca el `publicId` podría reclamar primero. Mitigación: la reclamación se hace al primer arranque con sesión de dueño y la ventana es de horas/días; el riesgo no es mayor que el de hoy.
- **PIN corto.** Con el PIN de 4 dígitos (GG-079) el secreto se adivina; hay que forzar el cambio a 6-12.

**Estado (3/12, tarde):** las reglas candidatas están PROBADAS en el emulador (`bash test/emulador/run-capacidad-dueno.sh`, 14 casos ✅: el atacante no reescribe la ficha ni la clave de cifrado, no se da de alta, no lee las capacidades; el propietario y su segundo aparato sí; la web sigue leyendo y escribiendo su buzón; los negocios sin reclamar no cambian; sembrar claves basura no bloquea al dueño). Límite demostrado y aceptado: gana la primera reclamación. NO publicadas: las generaría `reglas-candidatas-capacidad.mjs` sobre las reales. Falta: el código de la app que reclama (tolerante a reglas antiguas) y decidir (ii).

---
## C1 · Estado final del diseño (3/12 tarde) — decisiones del dueño aplicadas
- **Separar la ficha pública (DT-011):** lo OPERATIVO (`info`: carta, aforo, horarios, estado) sigue abierto a cualquier aparato con sesión; lo SENSIBLE (la clave pública de cifrado de las solicitudes, GG-076) vive en su propio nodo **`cifrado`**, que solo escribe un propietario dado de alta (`owners/{uid}`) cuando el negocio ya tiene propietarios; mientras no los tiene, queda como hoy (nadie queda fuera).
- **App (publicada en el sello 03/12 11:39 y siguientes):** `ggReclamarPropiedad` (reclama con la capacidad derivada de usuario+PIN), `ggAsegurarCifradoAparte` (publica la clave en `cifrado` y la quita de `info` SOLO cuando lo ha comprobado; con reglas antiguas sigue en `info`), la web prefiere `cifrado` a `info`.
- **Reglas:** `tools/aplicar-reglas-capacidad.mjs` las inserta en las cuatro copias (`reglas/reglas-de-cada-negocio.json`, `reglas/reglas-de-la-plataforma.json`, `database.rules.propuesta.json`, `FIREBASE_RULES_JSON` de `js/core.js`). Probadas con `bash test/emulador/run-capacidad-dueno.sh` (15 casos). **Las pega el dueño**; ver `GUIA_PEGAR_REGLAS.md`.
- **QR antiguo cerrado (DT-012):** la web ignora `?mesa=<id>` y la app descarta el pedido de mesa sin token (`test/qr-antiguo-cerrado.mjs`).
- **Sin licencias reales (DT-013):** no hay migración de clientes; sigue valiendo no romper datos ni sincronización.
- **Queda abierto de C1:** GG-004 (el código de licencia da acceso a los datos operativos del negocio): mitigado, no resuelto; exigiría empleados con credencial (opciones (a)/(b) de la Pieza 3). GG-015 (suplantación de cuenta de propietario en la PLATAFORMA) se cierra con la regla B1 (`movedFrom`), aún por hacer en la app.
