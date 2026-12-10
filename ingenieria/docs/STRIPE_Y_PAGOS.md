# Stripe y pagos (F08)

Estado a 10/12/2026: **AUDITADO desde el repositorio; SIN ninguna prueba contra Stripe real** (ni modo test). No se ha hecho ningún pago ni se ha tocado ninguna clave. T-012 (auditar el Worker en modo de pruebas) sigue NO INICIADO.

## Cómo funciona (comprobado en `worker/pagos-worker.js` y `js/core.js`)
- **Modelo:** Stripe Connect con cuentas v2 (`stripeV2`, `/v2/core/accounts`), cobro directo. Cada restaurante conecta SU cuenta; el dinero y la comisión de Stripe son suyos. A GastroGoan no le cuesta nada. Redsys se quitó entero el 30/09.
- **Rutas del Worker** (`pagos-worker.js:546-550`): `POST /stripe/conectar`, `GET|POST /stripe/estado`, `POST /stripe/desconectar`, `POST /stripe/pagar`, `POST /stripe/webhook`. Conectar, estado y desconectar exigen la cuenta del dueño (`ownerAuthKey` comprobado contra `ownerAuth`/`codeClaims` en `esDuenoDelNegocio`, `negocioDesdePeticion`). `/stripe/pagar` es público a propósito (lo usa el comensal): valida `publicId`, importe 0,50-3.000 € y que las URL de vuelta sean de orígenes permitidos (`ORIGENES_WEB`).
- **Webhook** (`handleWebhook`): verifica la firma (`firmaStripeValida`, secreto `STRIPE_WEBHOOK_SECRET`); solo trata `checkout.session.completed` y `checkout.session.async_payment_succeeded` con `payment_status === 'paid'`; exige que `evento.account` coincida con la cuenta guardada del negocio; lee la comisión real (`balance_transaction.fee`) y apunta el pago con `registrarPago` en `gastrogoan/pagos/{publicId}/{ref}`. Un segundo aviso con la misma referencia no hace nada.
- **La app PREGUNTA, el Worker no empuja:** `comprobarPagosTarjeta` (`js/core.js`) consulta esa ruta por REST mientras haya cobros a medias; el buzón de cada negocio no acepta `pago_confirmado`, para que un comensal no se declare pagado desde la consola.
- **El Worker solo guarda qué cuenta es de qué negocio** (`private/{publicId}/stripe`) más un rastro `pagosLog`; desde la tanda 5 `limpiarPagosViejos` borra pagos de más de 30 días (`pagos-worker.js:163`, usada en líneas 463 y 480; GG-113).
- **Los precios los fija la app, no el navegador:** `revisarPreciosPedidoPublico` y `senalReservaPropia` (`js/core.js`); pagar de menos no confirma (`aplicarPagoConfirmado`; QR de mesa: `aplicarPagoPedidoMesaQr`).
- **Credencial hacia Firebase:** cuenta de servicio (JWT RS256, `tokenDeGoogle`), con `FIREBASE_DB_SECRET` solo de respaldo.

## Pruebas que existen
`test/pagos-worker.mjs`, `test/pagos-app.mjs`, `test/pagos-worker-cuenta-servicio.mjs`, `test/qr-mesa.mjs`, `test/qr-mesa-stripe.mjs`, `test/pago-dos-tablets.mjs` (GG-037: la comisión no se duplica entre tablets). Son pruebas con Stripe simulado; ninguna habla con la API real. En esta revisión no se han ejecutado.

## Estado de las incidencias de dinero (según `estado.json`, 10/12)
- REPARADOS: GG-033 (línea pagada online anulada deja rastro, `js/tpv.js:3945`), GG-035 (cuenta dividida: la venta nace al cobrar la última parte, `js/operations.js:197`), GG-037, GG-038 (señal de reserva cancelada marcada para devolver, `marcarSenalParaDevolver`, `js/core.js:8994`).
- EN VALIDACIÓN (publicados el 10/12 a las 01:36, sin cierre): GG-036 y GG-102 (venta online ya numerada: lo añadido o la propina va en un segundo ticket, `test/ticket-complemento.mjs`), GG-101 (cuenta dividida bloqueada con partes cobradas, `test/cierre-cuenta-dividida.mjs`), GG-103 (tope y devolución de vales), GG-104 (código promocional con envío), GG-105 (céntimos de reparto e IVA).
- **GG-078 (CON INCIDENCIAS):** el webhook ignora reembolsos y disputas (no hay tratamiento de `charge.refunded` ni `charge.dispute.*`; comprobado por grep), descarta en silencio un segundo pago con la misma referencia y devuelve 200 si la cuenta no coincide; `/stripe/pagar` no tiene límite de uso.
- **GG-118 / GG-067 (abiertos):** VeriFactu: el número de ticket puede consumirlo el aparato que pierde la fusión; base + cuota no siempre suman el total. La app **no debe venderse como cumplidora** de VeriFactu (frase corregida el 14/09).

## Qué NO se ha verificado
- Que el Worker DESPLEGADO coincida con `worker/pagos-worker.js` (se pega a mano en Cloudflare, GG-044), ni dónde viven hoy las claves (solo deberían estar en Cloudflare y en el gestor del dueño).
- Cualquier flujo real: alta de cuenta v2, Checkout, webhook firmado de verdad, Bizum/Apple Pay/Google Pay (el Worker no fija `payment_method_types`; Bizum con Connect v2 sigue sin verificarse). Hace falta una clave de pruebas puesta por el dueño por el formulario seguro, nunca por chat.
- Si los cambios de la tanda 5 al Worker (`limpiarPagosViejos`) están desplegados: el repositorio los tiene, el Worker solo cambia cuando el dueño lo pega.
- Si `FIREBASE_DB_SECRET` ya se borró de Cloudflare (pendiente del dueño en `docs/PENDIENTE-MAESTRO.md`, estado a 27/11).
- El Worker `pedidos-externos-worker.js` NO está desplegado; su `PUENTE_CLAVE` es obligatoria según `CLAUDE.md` (GG-019 sigue «EN ANÁLISIS»: sin verificar contra el código).
