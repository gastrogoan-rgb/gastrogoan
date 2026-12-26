# Acceso de propietario con email (plan, 30/11/2026)

Estado: PLAN. No publicado. Se trabaja en la rama de trabajo y se prueba con el emulador antes de tocar producción.

## Qué queremos
- Entrar como hasta ahora: usuario + PIN.
- Poder recuperar el acceso sin depender de un aparato: email + enlace.
- Las cuentas actuales se migran una sola vez, sin ayuda nuestra.

## Cómo
1. **Email en la cuenta.** La primera vez que entra un propietario, la app le pide su email (una vez). Se guarda en la cuenta de la plataforma.
2. **Olvidé el PIN.** En la pantalla de acceso: «¿Olvidaste tu PIN?» → pone su email → le llega un enlace.
3. **Enlace.** Abre la app, que comprueba que el enlace es suyo y le deja poner un PIN nuevo (6 a 12 letras o números). Ese PIN vale en todos sus aparatos.
4. **Cuentas actuales.** Entran con usuario y PIN, y la app les pide el email (paso 1).

## Qué NO cambia
- Usuario + PIN para entrar.
- Canje de códigos de negocio.
- Los datos de cada negocio (están en su nube).

## Riesgos y cómo se controlan
- Un cambio en el acceso afecta a todos los dueños: se prueba antes con el emulador, con un cliente existente y uno nuevo.
- Si algo falla, se vuelve al acceso anterior (el PIN sigue funcionando).
- Nada se publica hasta que el dueño lo revisa.

## Pasos
1. Diseño exacto del enlace y de la pantalla de PIN nuevo.
2. Cambio en la app y en la plataforma, en la rama de trabajo.
3. Pruebas de emulador: cuenta antigua, cuenta nueva, olvido de PIN, enlace caducado.
4. Revisión del dueño.
5. Publicación.

## Diseño técnico (30/11)
- **Proveedor:** Firebase Auth «enlace por email» (sin contraseña) en el proyecto `plataforma-gastrogoan`. Requiere que el dueño lo active en la consola.
- **Vínculo:** `gastrogoan/ownerByUid/{uid}` = `authKey` de la cuenta. Solo lo lee ese uid. Y `ownerAuth/{authKey}/uid` = uid.
- **Sin índice público de emails:** nadie puede buscar cuentas por email.
- **Recuperar:** email → enlace → sesión con ese uid → lectura de `ownerByUid/{uid}` → PIN nuevo → la cuenta se muda a la ruta nueva (como hoy, `changeOwnerAccessPin`).
- **Migración:** cuenta antigua → usuario + PIN → pone email → enlace → se escribe el vínculo.
- **Reglas:** hay que cambiarlas en las cuatro copias (`FIREBASE_RULES_JSON`, `reglas/*.json`, `database.rules.propuesta.json`) y `test/reglas.mjs` debe seguir en verde.

## Decisiones que necesito del dueño
1. En Firebase Console del proyecto `plataforma-gastrogoan` → Authentication → Sign-in method → activar **Email/Password** y **Email link (passwordless)**.
2. Confirmar que `app.gastrogoan.com` está en Dominios autorizados de ese proyecto.

## Estado 30/11 (tarde)
- Hecho en la rama de trabajo: reglas `ownerByUid` y `ownerLinked` (dos ficheros de reglas de la plataforma), «¿Olvidaste tu PIN?», envío y vuelta del enlace, vinculación de cuentas antiguas, textos en es/ca/en.
- Prueba de emulador `test/emulador/acceso-email.mjs`: 7 de 7 en verde. Regresión en verde: smoke, reglas, cambio de contraseña, PIN H3, traducciones, GGGG.
- **Pendiente de publicar:** pegar en la consola de Firebase las reglas de la plataforma (`reglas/reglas-de-la-plataforma.json`) y luego publicar la app.
- Pendiente de decidir: la copia de la regla en `database.rules.propuesta.json` (es de referencia).

## Estado 30/11 (noche): enlace desde el alta
- El alta del generador pide el email del propietario (campo «Email del propietario») y manda el enlace de acceso a la app con la clave de la cuenta en la URL (`?acceso=email&vincular=<authKey>&email=<email>`). Si falla, el alta sigue y se reenvía desde la ficha («✉️ Reenviar enlace de acceso»).
- La app liga la cuenta con esa URL sin pendiente local, y solo si la clave existe en `ownerAuth` (una cuenta que ya cambió de PIN no se liga).
- Límite: si el cliente cambió el PIN dentro de la app, el panel no conoce la clave nueva; el enlace antiguo avisa de que ya no sirve y la app pide el email una vez (`ggOfrecerVincularEmail`).
- Prueba: `test/emulador/acceso-email.mjs` casos 4 y 5.

## Estado 25/12: sin código maestro, el email es LA vía
- El dueño mandó quitar `GGGG`. Al hacerlo se encontraron, contra Firebase de verdad, tres callejones sin salida que `GGGG` tapaba, y se arreglaron: (1) cambiar el PIN dejaba el email apuntando a una cuenta que ya no existe; (2) «Reenviar enlace» del generador mandaba enlaces muertos si el cliente había cambiado el PIN; (3) «Nuevo PIN» creaba una cuenta VACÍA, dejaba vivo el PIN anterior y ni siquiera tenía botón en el panel.
- Prueba: `test/emulador/recuperacion-acceso.mjs` (con las reglas de hoy y con la propuesta) y el caso del empleado en `test/emulador/aparato-nuevo.mjs`.
- **Tope de correos:** el plan gratuito (Spark) de Firebase permite 5 «enlaces por email» al día para todo el proyecto; en el de pago (Blaze) son 25.000. Fuente: https://firebase.google.com/docs/auth/limits (consultado el 25/12/2026).
