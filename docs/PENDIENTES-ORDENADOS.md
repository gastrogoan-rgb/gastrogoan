# Pendientes ordenados (2/12/2026)

Lista única, contrastada con `docs/PLAN-MIERCOLES.md` y `docs/PENDIENTE-MAESTRO.md`. Se marca aquí al ir cerrando.
Quién: **Yo** = Claude · **Tú** = el dueño · **Juntos**.

## 1. Urgente: cliente `mikarmagastronomia`
- [ ] **Tú** · Recargar su PC principal SIN borrar nada y hacer la copia de seguridad (no usar «Restaurar»).
- [ ] **Yo** · Verificar en su nube cuántos empleados llegan (esperados: 6 cocina + 9 sala; hoy 4 de cocina).
- [ ] **Juntos** · Darle de alta de nuevo tras el reset, con su email.

## 2. Norma nº 1: la sincronización funciona desde cualquier sitio
- [ ] **Yo** · Aviso rojo si la nube lleva unos minutos sin sincronizar (cabecera y campana).
- [ ] **Yo** · Prueba de las dos cargas (service worker activo + cabecera real).
- [ ] **Yo** · Botón «Diagnóstico» que copie el estado del aparato en texto.
- [ ] **Juntos** · Probar la sincronización desde fuera de España con el service worker ya instalado.

## 3. Acceso y cuentas
- [ ] **Yo** · Negocios duplicados («Negocio» / «Mi negocio»): esperar a la sincronización antes del selector; sin hueco vacío si la cuenta tiene negocios; nombre real al hidratar; prueba con aparato nuevo.
- [ ] **Juntos** · Enlace de email de punta a punta (cambio de PIN y vincular email); leer el error que falla hoy.
- [ ] **Yo** · Comprobar que el email del alta del generador se envía.
- [ ] **Tú** · Decidir: PIN viejo en aparatos sin conexión (dejarlo o forzar conexión tras X días).
- [ ] **Yo** · Que el PIN viejo deje de valer en todos los aparatos tras cambiarlo.
- [ ] **Tú** · Firebase Auth: activar «Enlace de email» y confirmar `app.gastrogoan.com` en dominios autorizados.
- [ ] **Yo** · Confirmar que el acceso de administrador quedó bien.

## 4. Infraestructura
- [ ] **Yo** · Causa del 404 del servidor de Hetzner (recrear con cloud-init si hace falta).
- [ ] **Yo** · 40.409 cuentas anónimas en un día: de dónde vienen y si hay que limitarlo.
- [ ] **Yo** · Batería de GitHub: `plan360-panel-auditoria` y `topes-reglas.sh` en rojo (pasan en local).
- [ ] **Juntos** · Segundo servidor (el de Hetzner es punto único de fallo) y prueba en un partido real.

## 5. Plan del miércoles
- [ ] **Tú** · Antes: paneles de Cloudflare, Stripe y Hetzner a mano; sin pagos a medias; hora sin partido; revisar MX de gastrogoan.com.
- [ ] **Yo** · Copia previa: `ownerAuth`, `ownerNames`, `codeClaims`, `issuedCodes`, repositorio y reglas.
- [ ] **Juntos** · Parte A: web comercial a Hetzner (con vuelta atrás).
- [ ] **Juntos** · Parte A: Worker de pagos a `pagos.gastrogoan.com` (webhook nuevo, cobro real de 0,50 € y reembolso, el antiguo sigue una semana).
- [ ] **Juntos** · Parte B, fase 1: borrar cuentas de prueba desde el admin y resetear aparatos.
- [ ] **Juntos** · Parte B, fase 2: barrido pantalla a pantalla (app, admin y web de reservas; móvil, tablet y PC).
- [ ] **Juntos** · Parte B, fase 3: acceso completo (alta, entrada, cambio de PIN, recuperación por email, canje de códigos).
- [ ] **Juntos** · Parte B, fase 4: sincronización entre aparatos.
- [ ] **Juntos** · Parte B, fase 5: un solo sello de versión y checklist firmado.

## 6. Para vender (decisiones y gestiones tuyas)
- [ ] **Tú** · Pegar en Firebase las reglas del pedido en grupo (negocio y plataforma).
- [ ] **Tú** · Stripe: devolver el cobro de prueba de 0,55 € y revisar la comisión.
- [ ] **Tú** · Borrar el secreto `FIREBASE_DB_SECRET` de Cloudflare.
- [ ] **Tú** · Abogado: condiciones, privacidad, contratos del Plan 360 y mantenimiento (y traducción), encargado y RGPD.
- [ ] **Tú** · Elegir 2 o 3 primeros clientes a los que llamar cada día.
- [ ] **Tú** · Escribir tu DNI en «Mis datos de coach».
- [ ] **Tú** · Comprobar el enlace de Stripe de la App y que la web diga 300 € + IVA el primer año.
- [ ] **Tú** · Verificar el precio del tríptico (300/240 € + IVA) antes de imprimir.
- [ ] **Tú** · Soporte: WhatsApp, horario y qué hacer si un cliente pierde el PIN.
- [ ] **Tú** · Copia maestra fuera de nuestras cuentas, segunda persona con acceso de emergencia y códigos de recuperación impresos.
- [ ] **Tú** · Practicar una vez la marcha atrás en Cloudflare Pages.
- [ ] **Tú** · Enviar el email y el dossier al informático.
- [ ] **Tú** · Segunda IA revisando el repositorio.
- [ ] **Tú** · Decidir: ¿repositorio privado? (revocación de licencias, servidor de Hetzner y minutos de Actions).

## 7. Calidad y robustez
- [ ] **Tú→Yo** · Cobro que se cuelga: decirme cuántas ventas llevabas y qué pulsabas.
- [ ] **Yo** · Cobro doble de la misma mesa: repetir `test/emulador/cobro.mjs` (y caso 3, reserva que aparece sola).
- [ ] **Yo** · Repasado global de fallos de copias viejas (empleados, licencia, web pública, ajustes por aparato).
- [ ] **Yo** · Herramientas automáticas: gitleaks, Semgrep, `npm audit`.
- [ ] **Yo** · Cobertura del barredor de ventanas (inicio 0, Mega Lista 1 de 5, I+D 1 de 7).
- [ ] **Yo** · PIN del cliente en claro en `adminSalesLog` del generador.
- [ ] **Juntos** · Plan de continuidad (copias con restauración probada, accesos de respaldo, marcha atrás, guías al día).
- [ ] **Tú** · Activar «ventas una a una» en negocios con muchas ventas cuando todos sus aparatos estén actualizados.
- [ ] **Yo** · Documento «cómo funciona GastroGoan por dentro».

## 8. Más adelante (fuera de esta tanda)
- I+D probado con una clave real de IA.
- Hardware: impresora térmica, cajón, iPhone e iPad.
- Liquidaciones de Glovo, Uber Eats y Just Eat; pedir acceso a sus API.
- Cobro automático del Plan 360º con Stripe.
- VeriFactu (aún no sirve).
- Fiscal: País Vasco foral, ejercicios ≤ 2022, resultados extracooperativos.
- Emojis del generador; repetir el vídeo en un Android real.
- Primer servicio real con un cliente.
