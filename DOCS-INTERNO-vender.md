<!--
titulo: Manual interno de venta
subtitulo: Cómo vender GastroGoan, emitir licencias y atender a un cliente
kicker: GastroGoan · Uso interno
-->

> **NO compartas este documento ni los archivos marcados como PRIVADOS con ningún cliente.**
> Quien tenga el generador de licencias puede crear claves gratis.

---

## 1. Qué vendes y a qué precio

- **Producto:** GastroGoan, app de gestión integral para restaurantes (TPV + cocina + sala + reservas + stock + personal + finanzas), en **app.gastrogoan.com**: no se descarga ni se instala nada y sigue funcionando si se cae internet.
- **Precio:** **300 € + IVA el primer año** (240 € de licencia y 60 € de instalación) y **240 € + IVA cada año siguiente**, por local. Se renueva sola con la tarjeta y se cancela cuando se quiera. Sin comisiones. Nunca digas «pago único» ni «para siempre».
- **Argumento de venta:** sustituye 6-7 programas con cuota mensual (TPV, delivery, carta QR, personal, reservas, stock, economía). Pídele que sume lo que paga él: la cuenta hecha con sus facturas convence más que una cifra tuya.
- **Cobro:** enlace de Stripe → `https://buy.stripe.com/bJebJ0cKCfN19Bsc19dwc03`
  - **Decisión del dueño (18/12): cualquier licencia nueva cuesta 300 € + IVA** (240 € de licencia + 60 € de instalación: siempre hay algo que ver o instalar, también en un negocio nuevo de un cliente que ya tiene cuenta). El botón «Comprar licencia» del selector de negocios usa este mismo enlace. El enlace de 240 € (`3cI5kCaCubwL9Bs3uDdwc04`) ya no se usa. Si llega un pago de un cliente que YA tiene cuenta, en el generador es solo el paso 2: un código, sin cuenta nueva.

---

## 2. Prepara Stripe UNA VEZ (antes de la primera venta)

El cliente compra **una cuenta** (usuario + PIN) y, dentro de ella, **un código por cada local**. Quien ya es cliente y abre otro local solo necesita el código.

Para saber cuál es el caso **sin tener que acordarte**, añade dos preguntas al enlace de pago. En Stripe: **Payment links → tu enlace → Editar → Campos personalizados (custom fields)**.

| Tipo | Etiqueta | Opciones |
|---|---|---|
| Desplegable | `¿Ya tienes cuenta de GastroGoan?` | `No, es mi primera licencia` / `Sí, ya tengo cuenta` |
| Texto | `Tu usuario (el que ya tienes, o el que quieres)` | — |

Marca las dos como **obligatorias**. Con eso, cada notificación de cobro te llega ya con la respuesta.

> **Por qué las dos y no solo el usuario:** el nombre de usuario NO identifica a la persona. Dos clientes distintos pueden querer llamarse `casapaco`. La pregunta del desplegable es la que te dice si es alguien nuevo; el usuario es solo el dato con el que trabajas.

---

## 3. Proceso de una venta (paso a paso)

1. **El cliente paga.** En el aviso de Stripe verás sus dos respuestas.
2. **Abre `generador-licencias.html`** (🔑 PRIVADO) e **inicia sesión de administrador** (botón de arriba). Sin eso, nada de lo que generes servirá.
3. **Escribe el usuario que ha puesto, elige qué contestó y pulsa "¿Qué le tengo que dar?"**. Te responde una de estas cinco cosas:

| Te dice | Qué haces |
|---|---|
| ✅ Genera SOLO un código | Solo el paso 2. |
| ✅ Créale la cuenta Y un código | Paso 1 y paso 2. |
| ⚠️ Ya lo cogió otro cliente | Paso 1 igual: se le asignará `casapaco2`. **Dile cuál es su usuario exacto** o no podrá entrar. |
| 🛑 No generes nada todavía | Dice que ya es cliente pero ese usuario no existe: lo habrá escrito distinto. Pregúntale el suyo exacto antes de nada. |
| ⚠️ (sin respuesta de Stripe) | Solo te informa. Decide tú si tu comprador es esa misma persona. |

4. **Genera** lo que te haya dicho y **envíaselo** con el botón de WhatsApp o email.
5. Todo queda apuntado en el **Registro de ventas** del generador. **Descarga el CSV de vez en cuando**: vive solo en ese navegador.

### Si un cliente pierde su PIN

El PIN **no se guarda en ningún sitio**, así que no se puede «consultar». Se recupera así:

| Situación | Qué se hace |
|---|---|
| **Su cuenta tiene email** (lo normal en las altas nuevas) | Nada. Que toque **¿Olvidaste tu PIN?** en la entrada de propietario y abra el enlace. |
| **No tiene email, o cambió el PIN y no lo volvió a confirmar** | Comprueba que es él (que te escriba desde el email o el teléfono de su ficha). En el generador, abre su carpeta → **🔑 Nuevo PIN** y mándaselo. La cuenta nueva ya lleva sus negocios: no tiene que canjear nada. |

- Dile que entre con el PIN nuevo **primero en el aparato que usa siempre**: ahí es donde se cierra del todo la cuenta del PIN anterior si él lo había cambiado (el panel no puede conocerla). Hasta entonces, el PIN olvidado seguiría valiendo.
- Después, que añada su email desde el aviso de la campana.
- **Nunca** des un PIN nuevo a quien escriba desde otro email u otro teléfono: el PIN abre el negocio entero.
- Si sospecha que se lo han **robado** (no que lo haya olvidado) y aún sabe entrar: que cambie la contraseña él mismo (botón Negocios → Cambiar mi contraseña). El PIN robado deja de valer al momento.
- El plan gratuito de Firebase deja enviar **muy pocos enlaces de acceso al día para todos los clientes juntos** (5, según su documentación a 25/12/2026). Si un día das varias altas, el resto sale al día siguiente con «Reenviar enlace».

📋 **Descarga el CSV del registro de ventas de vez en cuando.** Vive solo en el navegador donde generas, y es de donde sacas los códigos del cliente si hay que recuperarle la cuenta.

---

## 3 bis. Cómo funciona la licencia (para que entiendas qué entregas)

- **Cuenta:** un usuario normalizado (`Casa Paco` → `casapaco`) y un PIN de 6 caracteres. Con eso entra desde cualquier dispositivo, y ahí le aparecen todos sus negocios.
- **Código de negocio:** 8 caracteres, uno por local. **No lleva contraseña.** Queda registrado en la plataforma al generarlo; si no existe ahí, no se puede canjear.
- **Un código es de un solo dueño:** en cuanto lo canjea alguien, nadie más puede. Así una licencia no se puede compartir entre dos negocios.
- **El cliente puede cambiar su PIN** cuando quiera, y el nuevo le vale en todos sus dispositivos.
- **Revocación:** añade el `tenantId` a `revoked-licenses.json` y publícalo. Es *fail-open* a propósito: si el archivo no es accesible, la app sigue funcionando para no penalizar a clientes legítimos.

---

## 4. Lo que SÍ se entrega al cliente

| Qué | Para qué |
|---|---|
| **app.gastrogoan.com** | La dirección de la app. No se manda ningún archivo. |
| **Usuario + PIN** | Su cuenta. Solo en su **primera** compra. |
| **Código de negocio** | La licencia de ese local. **Uno por cada local** que compre. |
| **`DOCS-CLIENTE-bienvenida.pdf`** | Bienvenida: qué ha recibido y cómo empezar. |
| **`Guia-puesta-en-marcha-GastroGoan.pdf`** | Los dos pasos del alta, con preguntas frecuentes. |

> **No mandes** `GastroGoan-Primeros-Pasos.pdf`, `tutorial-netlify` ni `tutorial-nube`: son de cuando la app se entregaba como archivo.

> Material de marketing (catálogo, capturas) puedes enseñarlo libremente, pero **no** es parte de la entrega.

---

## 5. Lo que NUNCA se entrega (PRIVADO)

| Archivo | Por qué |
|---|---|
| 🔑 **`generador-licencias.html`** | Permite crear claves válidas gratis. **NUNCA.** |
| **`revoked-licenses.json`** | Control interno de revocaciones. |
| **`build_pdf.py`** | Herramienta interna. |
| **Web comercial** (`deploy/web/public`) | Web de venta (es tuya, no del cliente). `landing.html` y `catalogo.html` se borraron el 17/11: eran de la identidad antigua y no se publicaban. |
| **`build_docs_pdf.py`** | Herramienta interna. |
| **`kit-gastrogoan-PREVIEW.html`** | Versión con licencia/nube **desactivadas**: quien la tenga usaría la app gratis para siempre. Solo para tus demos/capturas. |
| **`kit-gastrogoan-DEMO.html`** | Igual, uso interno. |

---

## 6. Onboarding del cliente (qué verá al abrir la app)

La app guía al cliente con pantallas en orden:

1. **Acceso Propietarios** → entra con su usuario y su PIN. Se le ofrece cambiar el PIN por uno suyo, de 6 a 12 letras o números; el nuevo le vale en todos sus dispositivos.
2. **Pantalla de negocios vacía** → pulsa "Canjear negocio" e introduce su código de 8 caracteres.
3. **Configurar la nube (Firebase)** → **obligatorio**, la app no deja seguir sin ello. Tiene asistente propio, con ocho pasos.
4. **Su web de reservas y pedidos** → ya está hecha: Mi Negocio → Reserva y pedidos online (enlace y QR). **Netlify ya no se usa.**
5. **Tour guiado** dentro de la app.

> ⚠️ El paso 3 es el único donde un cliente se puede atascar de verdad. Si te escribe agobiado, casi seguro es ahí.

---

## 7. Checklist de entrega (copia y pega por cada venta)

```
[ ] Pago de 300 € + IVA recibido
[ ] Mirado en el generador qué le toca (botón "¿Qué le tengo que dar?")
[ ] Cuenta creada -SOLO si es cliente nuevo- y usuario+PIN apuntados
[ ] Código de negocio generado
[ ] Usuario, PIN y código enviados al cliente (WhatsApp/email)
[ ] Dirección de la app enviada (app.gastrogoan.com)
[ ] Bienvenida y guía de puesta en marcha (PDF) enviadas
[ ] Alta hecha juntos, si lo pide: la instalación va incluida
[ ] Venta apuntada en el registro / CSV descargado
```
