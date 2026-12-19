# Seguimiento de los primeros clientes (desde enero de 2027)

Plan del dueño (19/12/2026): empezar en 2027 con unas **5 altas al mes** y comprobar, a medida que entran clientes, que todo lo que hay que vigilar está bien. Este documento dice qué mirar y cuándo. Los números marcados «medido» salen de capturas reales del 19/12/2026; los marcados «estimación» no están medidos con clientes de verdad.

La idea de fondo: con tan pocos clientes al mes no hay ningún límite técnico cerca. Lo que se mide ahora es para **encontrar fallos pronto** y para saber en qué momento hace falta tomar una decisión (segundo servidor, plan de pago, etc.).

---

## 1. Por cada cliente nuevo (el día del alta)

1. **Alta paso a paso del generador** completa (los seis bloques) y forma jurídica fijada.
2. **Firebase del cliente**: proyecto creado, reglas pegadas con el asistente, dominios autorizados, y su elección de plan (gratis o pago por uso, paso 2 del asistente).
3. **Dos aparatos a la vez** (tablet y móvil): un cambio en uno se ve en el otro en segundos.
4. **Una venta de prueba** cobrada y vista en el otro aparato. Después, en la consola de Firebase del cliente, comprobar que existe `tenants/<id>/ventas` (las ventas se guardan una a una).
5. **Reserva de prueba desde la web pública** (la entrada llega a la app, se confirma sola con mesa) y, si usa pedidos online, un pedido de prueba.
6. Si usa **Stripe**: cuenta conectada («Activo» en Mi Negocio) y un cobro de prueba con devolución.
7. Si usa **impresora o cajón**: una impresión de prueba.
8. Anotar en una hoja: fecha, cliente, qué se comprobó y qué falló.

## 2. Llamadas de seguimiento a cada cliente

- **A los 7 días:** ¿qué le ha fallado, qué no entiende, qué echa de menos? Preguntar por: sincronización entre aparatos, impresión, cobro con tarjeta, reservas de la web.
- **A los 30 días:** lo mismo, y ¿lo usa todo el personal? ¿Algún aviso en rojo que no entienda?
- Cada fallo repetido en dos clientes pasa a la lista de pendientes con prioridad.

## 3. Cada mes: la salud de la plataforma (10 minutos)

| Qué mirar | Dónde | Hoy (19/12) | Aviso si… |
|---|---|---|---|
| Conexiones de la plataforma (pico) | Firebase `plataforma-gastrogoan` → Realtime Database → Uso | 9 de 100 (medido, solo demos) | pasa de 70 |
| Descargas del mes | mismo sitio, «Descargas» | 1,87 GB en 18 días (medido, inflado por el Worker y las demos) | pasa de 5 GB al mes |
| Almacenamiento | mismo sitio | 89,6 MB, casi todo basura de pruebas (medido) | pasa de 500 MB (o crece sin que entren clientes) |
| Peticiones al Worker de pagos | Cloudflare → Workers y Pages → `gastro` → Métricas | 13.100 al día, 64 % errores 403 (medido, antes de los arreglos) | pasa de 50.000 al día |
| CPU del Worker (P99) | mismo sitio | 5,8–7 ms, picos de unos 9 ms (medido) | pasa de 8 ms de forma estable |
| Errores 403 y 5xx del Worker | mismo sitio, Observabilidad; buscar `403 no_dueno tenant=` | por mirar tras los arreglos | no baja del 10 % |
| Publicaciones de Pages | Cloudflare → Pages | por mirar | se acerca a 400 al mes |
| Servidor de reservas | UptimeRobot / Hetzner | un solo servidor (sin respaldo) | cualquier caída |
| Pruebas y seguridad | GitHub → Actions (Pruebas y Seguridad) | Seguridad: sin ver la primera ejecución | cualquier rojo |
| Licencias cobradas y comisión | Stripe | — | una comisión distinta de la esperada |

## 4. Hitos: cuándo decidir qué

- **Al llegar a 5 clientes** (fin del primer mes): repasar todas las llamadas de seguimiento, vaciar la lista de fallos repetidos, y volver a medir la tabla de arriba para ver si bajaron las descargas y los 403.
- **Al llegar a 20 clientes:** decidir el segundo servidor y el vigilante (LaLiga). Un cliente nuevo que abre la web comercial durante un partido y no carga es una venta perdida.
- **Al llegar a 50 clientes:** mirar si algún negocio se acerca a los límites de su Firebase (locales grandes con QR o varias sucursales) y ofrecerle el plan de pago por uso. Medir la CPU del Worker de nuevo.
- **Antes de pasar de 100:** repetir la tabla entera y decidir el plan de la plataforma.

## 5. Cómo se registra

Una hoja (o este mismo documento, al final) con una fila por revisión: fecha, nº de clientes, lo medido de la tabla, y lo decidido. Lo que se mide por primera vez que no está en la tabla se añade a ella.
