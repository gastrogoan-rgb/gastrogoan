# Prueba de cobro con Stripe en MODO DE PRUEBAS (10/12/2026)

Objetivo: reproducir con la API de Stripe lo que hace `worker/pagos-worker.js` (cobro directo en la cuenta conectada del restaurante), medir la comisión real, ver quién la paga, probar devoluciones y un rechazo, y comparar con lo que suponen el Worker y la app.

Reglas seguidas: todo en modo de pruebas (`livemode=false` comprobado antes y después), sin tocar cuentas conectadas (ni crear ni borrar), sin tocar los 3 cobros del 30/09, sin cambiar código, sin commits, sin Firebase y sin Cloudflare. La clave la inyecta el proxy; no aparece en este documento.

Para no disparar nada en el Worker publicado, todo lo creado lleva `metadata.publicId = pruebaapi1210` (un negocio que no existe): aunque llegara un aviso, el Worker no encuentra cuenta enlazada (`leerCfgStripe`) y no escribe en Firebase. Además ninguna sesión de Checkout se llegó a pagar (se caducaron), así que no hubo `checkout.session.completed`, que es el único evento al que está suscrito el webhook.

Cuenta conectada usada: `acct_1ULVTKCaxIgeewe3` (charges_enabled=true).

---

## 1. Comprobación de modo

| Llamada | Cuenta | Resultado |
|---|---|---|
| `GET /v1/balance` | plataforma | `livemode: false`. Disponible 0 €, pendiente 0 € |
| `GET /v1/balance` | acct_1ULVTKCaxIgeewe3 | `livemode: false`. Disponible 129,83 € (de los 3 cobros del 30/09), pendiente 0 € |

## 2. Tipo de las cuentas conectadas (¿son v2?)

| Llamada | Resultado |
|---|---|
| `GET /v1/accounts/acct_1ULVTKCaxIgeewe3` | `type: standard`, país ES, moneda eur, `controller.fees.payer = account`, `controller.losses.payments = stripe`, `stripe_dashboard.type = full`, `controller.type = application` |
| `GET /v2/core/accounts/acct_1ULVTKCaxIgeewe3?include=configuration.merchant&include=requirements` (Stripe-Version `2026-06-24.preview`, la del Worker) | Responde bien como cuenta v2: `dashboard: full`, `applied_configurations: [merchant]`, `card_payments.status = active` |
| `GET /v2/core/accounts/acct_1ULVTKCaxIgeewe3?include=defaults&include=identity` | `defaults.currency = eur`, `locales = [es-ES]`, `responsibilities.fees_collector = stripe`, `losses_collector = stripe`, `metadata = {publicId: 0y0iuhj, tenantId: …}`, identidad ES individual, creada 30/09/2026 21:55 UTC |

Conclusión: es una cuenta creada con Accounts v2 tal como hace `handleConectar` (mismos `defaults` y `metadata`). La API v1 la ve como `standard` con controlador; es normal. `cuentaCobra()` (que mira `configuration.merchant.capabilities.card_payments.status === 'active'`) daría `true`.

Las otras tres cuentas (solo lectura):

| Cuenta | v1 `type` | `fees.payer` | Panel | v2 configuraciones | metadata | charges_enabled |
|---|---|---|---|---|---|---|
| acct_1ULUlxCaxIdEjstl | standard | account | full | merchant | vacía | false |
| acct_1ULUhqCaxIzqpIvf | standard | account | full | customer, merchant | vacía | false |
| acct_1ULUhqCaxIEKKhWV | none | **application** | **express** | customer, merchant | vacía | false |

Ninguna de las tres tiene `publicId` en metadata: no las creó el Worker (ver «Cosas raras»).

## 3. Checkout Session, igual que `/stripe/pagar`

`POST /v1/checkout/sessions` con cabecera `Stripe-Account: acct_1ULVTKCaxIgeewe3` y exactamente los parámetros del Worker: `mode=payment`, `locale=auto`, una línea con `price_data` (`currency=eur`, `unit_amount` en céntimos, `product_data.name`), `success_url`/`cancel_url` en `https://reservas.gastrogoan.com/...`, `client_reference_id = orderRef`, `metadata {publicId, orderRef}` y `payment_intent_data.metadata {publicId, orderRef}`. Sin `payment_method_types` y sin `application_fee_amount` (como el Worker).

| Sesión | Concepto | Importe | Estado al crear | payment_intent al crear | Métodos ofrecidos |
|---|---|---|---|---|---|
| cs_test_a05qfynPjBgvXVUMytCcsu3e… | Pedido para llevar | 1250 (12,50 €) | open / unpaid | **null** | card, bancontact, eps, ideal, klarna, link, mb_way, revolut_pay, pay_by_bank, amazon_pay |
| cs_test_a0hwTsFAG2x8HBkTCfIZ2Iv… | Señal de reserva | 1000 (10,00 €) | open / unpaid | **null** | los mismos |

- Caducan solas a las 24 h (`expires_at`), como era de esperar sin `expiraMin`.
- No se pueden pagar sin navegador. Al terminar se caducaron a mano: `POST /v1/checkout/sessions/{id}/expire` (las dos → `expired`, sin PaymentIntent).
- Diferencia con el pago real: en Checkout el PaymentIntent no existe hasta que el cliente paga; el Worker no lo necesita antes (lo lee en el webhook desde `s.payment_intent`), así que no hay problema.

## 4. PaymentIntent equivalente (pagado con tarjeta de prueba)

`POST /v1/payment_intents` con `Stripe-Account: acct_1ULVTKCaxIgeewe3`, `amount` en céntimos, `currency=eur`, `confirm=true`, `automatic_payment_methods[enabled]=true` y `allow_redirects=never`, mismos metadatos `{publicId, orderRef}`. Es lo que Checkout crea por debajo, menos la página de pago.

Después, para la comisión, la MISMA consulta que hace el webhook del Worker: `GET /v1/payment_intents/{id}?expand[]=latest_charge.balance_transaction` en la cuenta conectada.

| PaymentIntent | Cargo | Tarjeta | Importe | Estado | Comisión (fee) | fee_details | Neto | application_fee |
|---|---|---|---|---|---|---|---|---|
| pi_3Ul8g3CaxIgeewe31wr8FlZR (pedido) | ch_3Ul8g3CaxIgeewe31JYw6Pfs | `pm_card_visa` (Visa EE. UU.) | 12,50 € | succeeded | 0,64 € | 1 × `stripe_fee` 64 | 11,86 € | ninguna |
| pi_3Ul8g4CaxIgeewe31lqRDxGt (señal) | ch_3Ul8g4CaxIgeewe31NPDbSoa | `pm_card_visa` (Visa EE. UU.) | 10,00 € | succeeded | 0,57 € | 1 × `stripe_fee` 57 | 9,43 € | ninguna |
| pi_3Ul8gMCaxIgeewe30tGk0xeb (pedido, tarjeta española) | ch_3Ul8gMCaxIgeewe30wRDccnf | `pm_card_es` (Visa ES) | 12,50 € | succeeded | 0,44 € | 1 × `stripe_fee` 44 | 12,06 € | ninguna |

- La tarjeta española cobra 1,5 % + 0,25 € (12,50 × 1,5 % = 0,1875 + 0,25 = 0,44 €). Es la tarifa estándar de tarjeta europea.
- `pm_card_visa` es una tarjeta de EE. UU.: sale más cara (unos 3,1-3,2 % + 0,25 €). Los 3 cobros del 30/09 también se hicieron con tarjeta de EE. UU. (4242…) y tienen comisiones de 1,64-1,73 € sobre 43-47 €. **La comisión real con clientes españoles será bastante menor que la vista en las pruebas.**
- En los cargos, `application = ca_VMD6tMDNm7LCmn8FAQ9dllVYBCRK4iPc` (la plataforma GastroGoan, por hacer el cobro con su clave), pero `application_fee_amount = null` y `fee_details` solo lleva `stripe_fee`.
- `balance_transaction.status = pending` (disponible en unos días); el saldo pendiente de la cuenta conectada subió de 0 a 15,85 € tras todo (11,86 − 12,50 + 9,43 − 5,00 + 12,06 = 15,85 €, cuadra).

### ¿Quién paga la comisión?

- Saldo de la plataforma antes y después: disponible 0 €, pendiente 0 €. No cambió.
- `GET /v1/application_fees` en la plataforma: solo la misma comisión de antes (ver «Cosas raras»), ninguna nueva.
- `GET /v1/balance_transactions` de la plataforma: solo dos movimientos, ambos del 30/09 (los de esa comisión de demostración). Ninguno de hoy.

**Conclusión: la comisión la paga la cuenta del restaurante y la plataforma no paga nada ni recibe nada.** Coincide con lo que dice CLAUDE.md y con `fees_collector: stripe` / `fees.payer: account`.

## 5. Devoluciones (solo sobre cobros creados hoy)

`POST /v1/refunds` en la cuenta conectada.

| Devolución | Sobre | Importe devuelto | Estado | Movimiento | fee del movimiento | ¿Devuelve la comisión? |
|---|---|---|---|---|---|---|
| re_3Ul8g3CaxIgeewe31dK42Cpk (total) | pi_3Ul8g3… (12,50 €) | 12,50 € | succeeded | txn_3Ul8g3CaxIgeewe31uBPGe70, `refund`, −12,50 € | 0 | **No**. La comisión de 0,64 € se queda en Stripe |
| re_3Ul8g4CaxIgeewe31OR2mwaz (parcial) | pi_3Ul8g4… (10,00 €) | 5,00 € | succeeded | txn_3Ul8g4CaxIgeewe31BdGb9Dl, `refund`, −5,00 € | 0 | **No**. Tampoco la parte proporcional |

Estado de los cargos después: el del pedido `refunded: true, amount_refunded: 1250`; el de la señal `refunded: false, amount_refunded: 500`.

Resultado económico para el restaurante: devolver un pedido de 12,50 € le cuesta 0,64 € (cobró 11,86 € netos y devolvió 12,50 €). A GastroGoan, nada.

## 6. Caso de fallo: tarjeta rechazada

`POST /v1/payment_intents` con `payment_method=pm_card_chargeDeclined`, 12,50 €, `confirm=true`.

- HTTP de error con `type: card_error`, `code: card_declined`, `decline_code: generic_decline`, `message: "Your card was declined."`.
- Se crea igual el PaymentIntent `pi_3Ul8g5CaxIgeewe319uf8DrU` en estado `requires_payment_method` y un cargo fallido `ch_3Ul8g5CaxIgeewe318iqi0Qk` (`status: failed`, sin movimiento ni comisión).
- En Checkout esto lo ve el cliente en la página de Stripe y puede reintentar; no llega ningún `checkout.session.completed`, así que el Worker no apunta nada. Correcto.

Prueba extra: `POST /v1/payment_intents` de 0,40 € sin confirmar → Stripe lo CREÓ (`pi_3Ul8gwCaxIgeewe30JhommLy`, `requires_payment_method`) sin quejarse del mínimo. Se canceló en el acto (`POST /v1/payment_intents/{id}/cancel` → `canceled`). El Worker ya rechaza importes < 0,50 € antes de llamar a Stripe.

## 7. Webhook configurado en la plataforma (solo lectura)

`GET /v1/webhook_endpoints`: uno solo, `https://gastro.gastrogoan.workers.dev/stripe/webhook`, `enabled`, versión de API `2026-05-27.dahlia`, eventos: **solo `checkout.session.completed`**.

Eventos generados hoy en la cuenta conectada (`GET /v1/events` con Stripe-Account): `charge.succeeded`, `payment_intent.succeeded`, `charge.updated`, `refund.created`, `charge.refunded`, `refund.updated`, `charge.refund.updated`, `checkout.session.expired` ×2, `payment_intent.created`, `payment_intent.canceled`. Ninguno es `checkout.session.completed`, así que el Worker no recibió nada que procesar.

## 8. Comparación con el código

| Lo que supone el código | Lo visto | ¿Cuadra? |
|---|---|---|
| Importes en céntimos (`Math.round(amount*100)`), moneda `eur` | Stripe trabaja en céntimos y `eur` | Sí |
| `metadata {publicId, orderRef}` en la sesión y en el PaymentIntent | Se guardan en los dos y vuelven en el webhook (`s.metadata`) | Sí |
| `client_reference_id = claveRefPago(ref)` | Se guarda tal cual | Sí |
| Pagado = `payment_status === 'paid'` en `checkout.session.completed`; importe = `amount_total/100` | Así lo hacen las 3 sesiones del 30/09 (`complete / paid`, `amount_total` = cargo) | Sí |
| Comisión = `latest_charge.balance_transaction.fee / 100` | `fee` da la comisión correcta (64, 57, 44 céntimos). Si algún día hubiera `application_fee`, `fee` la incluiría sumada | Sí, con un matiz de tiempo (ver «Cosas raras») |
| Sin `application_fee_amount`: GastroGoan no cobra ni paga | Ninguna `application_fee` nueva; saldo de la plataforma intacto | Sí |
| Sin `payment_method_types`: se ofrecen los métodos del restaurante | Se ofrecen 10 métodos; **no aparece Bizum**; aparecen Klarna, MB WAY, iDEAL, Bancontact, EPS, Pay by Bank, Revolut Pay, Amazon Pay | Sí, pero ver «Cosas raras» |
| Cuentas v2, `fees_collector: stripe`, `losses_collector: stripe`, panel completo | Así es acct_1ULVTKCaxIgeewe3 | Sí |
| Devoluciones: la app no las hace; el negocio las hace en su panel de Stripe | No hay ninguna llamada a `/refunds` en el código | Sí (es lo previsto) |

## 9. Tabla resumen de comisiones

| Operación | Tarjeta | Importe | Comisión Stripe | % efectivo | Neto restaurante | application_fee | Paga GastroGoan |
|---|---|---|---|---|---|---|---|
| Pedido 12,50 € | Visa EE. UU. | 12,50 € | 0,64 € | 5,1 % | 11,86 € | 0 | 0 € |
| Señal 10,00 € | Visa EE. UU. | 10,00 € | 0,57 € | 5,7 % | 9,43 € | 0 | 0 € |
| Pedido 12,50 € | Visa España | 12,50 € | 0,44 € | 3,5 % | 12,06 € | 0 | 0 € |
| Devolución total del pedido | - | −12,50 € | 0 (no se devuelve la de 0,64 €) | - | −12,50 € | - | 0 € |
| Devolución parcial de la señal | - | −5,00 € | 0 (no se devuelve nada de los 0,57 €) | - | −5,00 € | - | 0 € |
| Tarjeta rechazada | pm_card_chargeDeclined | 12,50 € | 0 | - | 0 | - | 0 € |
| Referencia: 3 cobros del 30/09 (no tocados) | Visa EE. UU. | 44,11 / 43,75 / 46,97 € | 1,64 / 1,63 / 1,73 € | ~3,7 % | - | 0 | 0 € |

Con importes pequeños, los 0,25 € fijos pesan mucho: una tarjeta española en un pedido de 12,50 € cuesta un 3,5 %; en uno de 40 €, un 2,1 %.

## Objetos creados hoy (todos en modo de pruebas, cuenta acct_1ULVTKCaxIgeewe3)

- Sesiones: cs_test_a05qfynPjBgvXVUMytCcsu3e2jc5sPOh5KPWnurPuKQHTrIycRiv6CCRd1 y cs_test_a0hwTsFAG2x8HBkTCfIZ2IvujGyU3b5UHtvx2tblXFPWEh5pSByKKf5rHv (caducadas).
- PaymentIntents: pi_3Ul8g3CaxIgeewe31wr8FlZR (devuelto entero), pi_3Ul8g4CaxIgeewe31lqRDxGt (devuelto 5 €), pi_3Ul8gMCaxIgeewe30tGk0xeb (cobrado, sin devolver), pi_3Ul8g5CaxIgeewe319uf8DrU (rechazado), pi_3Ul8gwCaxIgeewe30JhommLy (cancelado).
- Devoluciones: re_3Ul8g3CaxIgeewe31dK42Cpk, re_3Ul8g4CaxIgeewe31OR2mwaz.

---

## Cosas raras

1. **La plataforma GastroGoan SÍ cobró una vez una `application_fee` (3,00 €) el 30/09, y luego la sacó en un pago (payout de −3,00 €).** Es `fee_1ULUi5CaxIzqpIvf8u2Svq7M`, sobre el cargo `ch_3ULUi2CaxIzqpIvf1KX6QcMI` (100 € en acct_1ULUhqCaxIzqpIvf) con la descripción «Test payment automatically created to show how payments appear on your platform». Es el pago de demostración que crea Stripe solo al activar Connect, no algo del código. No es un coste (es un ingreso de prueba), pero quien mire el historial de la plataforma verá una comisión y un pago que no salen de GastroGoan.
2. **Una de las cuentas conectadas de prueba (acct_1ULUhqCaxIEKKhWV) tiene `fees.payer = application` y panel Express**: en ella las comisiones de Stripe las pagaría la PLATAFORMA. Hoy no cobra (`charges_enabled=false`) y no la creó el Worker (sin metadata `publicId`; parece de las que crea Stripe en la demostración, junto con acct_1ULUhqCaxIzqpIvf, creadas en el mismo segundo). Riesgo: si por error se enlazara a un negocio en `gastrogoan/private/{publicId}/stripe`, GastroGoan pagaría las comisiones de ese negocio. Recomendable borrarla (o al menos no usarla) desde el panel de Stripe en modo pruebas. Y vigilar que en modo real no exista ninguna así.
3. **El webhook solo está suscrito a `checkout.session.completed`**, no a `checkout.session.async_payment_succeeded`, aunque el Worker lo maneja y el README lo pide «si se activa Bizum». La cuenta del restaurante ya ofrece métodos como Pay by Bank, Klarna, iDEAL, Bancontact o EPS. Si alguno resulta ser de pago diferido, la sesión llega como `completed` con `payment_status = unpaid` (el Worker la ignora) y el «pagado» posterior nunca llegaría: el cliente habría pagado y la app no lo sabría (acabaría en «Pagos sin pedido» o ni eso). Conviene añadir ese evento al webhook ya, sin esperar a Bizum.
4. **Bizum no aparece** entre los métodos de la cuenta conectada (sí card, bancontact, eps, ideal, klarna, link, mb_way, revolut_pay, pay_by_bank, amazon_pay). CLAUDE.md y el comentario del Worker mencionan Bizum como si fuera a salir solo; con esta cuenta, no sale. También salen métodos poco útiles para un restaurante español (iDEAL, EPS, Bancontact, MB WAY), que el restaurante tendría que desactivar en su panel si no los quiere.
5. **Justo después de cobrar, `balance_transaction` puede ser null.** Al confirmar el PaymentIntent con `expand[]=latest_charge.balance_transaction`, la respuesta traía `balance_transaction: null`; al volver a pedirlo segundos después ya estaba. El webhook del Worker hace exactamente esa consulta al recibir `checkout.session.completed`: si llega muy rápido, `comision` saldrá `null` y la app pondrá una estimación (está previsto y no rompe nada, pero la comisión «real» puede no ser real en algunos pagos). Un reintento corto en el Worker lo arreglaría.
6. **Las devoluciones no devuelven la comisión de Stripe**, ni la total ni la parcial. Cancelar un pedido pagado de 12,50 € le cuesta al restaurante 0,64 € (o 0,44 € con tarjeta española). No le cuesta nada a GastroGoan, pero el manual dice «devuelve la señal desde tu panel de Stripe» sin avisar de que la comisión se pierde, y la app no anota esa pérdida como gasto (la comisión se apuntó al cobrar y la venta se anula).
7. **Las comisiones vistas en pruebas están infladas** porque las tarjetas de prueba por defecto (4242 / `pm_card_visa`) son de EE. UU. (~3,1-3,2 % + 0,25 €). Con tarjeta española es 1,5 % + 0,25 €. Si alguien saca conclusiones de coste a partir de los cobros de prueba del 30/09, se equivocará al alza. Para probar costes, usar `pm_card_es` (o la 4000 0072 4000 0007).
8. **Stripe deja crear un PaymentIntent de 0,40 €** (por debajo de su mínimo de 0,50 €) sin error al crearlo; el fallo llegaría al confirmar. No afecta al Worker, que ya corta por debajo de 0,50 €, pero confirma que ese filtro del Worker es necesario.
9. **Versiones de API distintas**: el webhook está en `2026-05-27.dahlia`, el Worker llama a v2 con `2026-06-24.preview` y a v1 sin fijar versión (usa la de la cuenta). Hoy todo funciona, pero un cambio de versión por defecto en la cuenta podría cambiar la forma de la respuesta de v1 (por ejemplo, el expand de `latest_charge.balance_transaction`) sin tocar el código. Valorar fijar `Stripe-Version` también en las llamadas v1.
10. En los cargos aparece `application = ca_VMD6…` (la plataforma) aunque no haya ninguna comisión de aplicación: es lo normal por crear el cobro con la clave de la plataforma, no implica coste. Lo apunto porque a primera vista parece lo contrario.

## Acciones posteriores (10/12, con el visto bueno del dueño)

Todo en modo de pruebas (`livemode=false` comprobado antes).

- **Cuenta `acct_1ULUhqCaxIEKKhWV` cerrada** (la de comisiones a cargo de la plataforma, panel Express). `DELETE /v1/accounts` no vale para una cuenta v2: hay que usar `POST /v2/core/accounts/{id}/close` indicando sus configuraciones (`applied_configurations: ["customer","merchant"]`). Ya no aparece en la lista; quedan tres cuentas, todas con `fees.payer = account`.
- **Webhook de pruebas** (`we_1ULUrPCaxIGl5FP4ydnhfOsp`, `https://gastro.gastrogoan.workers.dev/stripe/webhook`): añadido `checkout.session.async_payment_succeeded` junto a `checkout.session.completed`. El Worker ya trataba ese evento (`worker/pagos-worker.js`, línea 518); solo faltaba la suscripción en Stripe. El Worker no se ha tocado.
- **Pendiente en modo REAL:** el webhook de modo real no se puede ver ni cambiar con la clave de pruebas. Hay que comprobar en Stripe (modo real → Desarrolladores → Webhooks) que también escucha `checkout.session.async_payment_succeeded`, y no hay que olvidar que en modo real puede haber otra cuenta conectada con la comisión a cargo de la plataforma.
