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
