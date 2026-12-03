# Stripe y pagos (F08)

Estado: **AUDITADO desde el repositorio; sin pruebas con Stripe real** · 3/12/2026. No se ha hecho ningún pago ni se ha tocado ninguna clave.

## Cómo funciona (verificado en `worker/README.md`, `worker/pagos-worker.js` y las pruebas)
Stripe Connect (Accounts v2), cobro directo: el dinero va a la cuenta de cada restaurante y la comisión la paga él; a GastroGoan no le cuesta nada. El Worker solo guarda qué cuenta es de qué negocio y comprueba la **firma** del webhook; deja el pago en `gastrogoan/pagos/{publicId}/{ref}` y la app lo PREGUNTA (`comprobarPagosTarjeta`). El buzón de cada negocio no acepta `pago_confirmado` a propósito. El Worker exige la cuenta del dueño (`ownerAuthKey`) para conectar/desconectar.
Los precios los fija la app, no el navegador (`revisarPreciosPedidoPublico`, `senalReservaPropia`); pagar de menos no confirma nada (`aplicarPagoConfirmado`).

## Pruebas existentes
`test/pagos-worker.mjs`, `test/pagos-app.mjs`, `test/pagos-worker-cuenta-servicio.mjs`, `test/qr-mesa.mjs`. Nuevo (3/12): `test/pago-dos-tablets.mjs` (GG-037: la comisión de un pago ya no se duplica entre dos tablets: id derivado de la referencia).

## Abierto
- **GG-033** anular una línea pagada online borra ese dinero sin rastro de devolución; **GG-038** la señal de una reserva cancelada no se marca para devolver; **GG-036** rehacer una venta online numerada elimina su envío a VeriFactu y numera otra; **GG-035** cuenta dividida (las partes cobradas no son venta hasta la última). Verificados por lectura; cada uno pide reproducirse con prueba antes de tocarlo (dinero).
- **Worker pegado a mano:** comprobar con el dueño que lo desplegado coincide con el repositorio, y que las claves viven solo en Cloudflare + su gestor de contraseñas.
- **Pruebas en modo test de Stripe (T-012):** requieren una clave de pruebas puesta por el dueño por el formulario seguro, nunca por chat. Mientras no exista, la parte real de Stripe queda SIN verificar y así se declara.
- VeriFactu: en desarrollo, la app NO debe venderse como cumplidora (la frase ya se corrigió el 14/09).
