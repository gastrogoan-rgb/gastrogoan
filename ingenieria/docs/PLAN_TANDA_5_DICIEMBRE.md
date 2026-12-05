# Plan de la tanda del 5/12 (decisiones DT-016 a DT-028)

**Norma superior (DT-027):** lo que se cambia se prueba y no rompe nada. Cada bloque: prueba que falla sin el arreglo → batería completa → emulador → solo se publica si no hay fallos nuevos. Si algo no cuadra, no se publica y se deja aviso en el panel.

## Orden y por qué
| Fase | Qué | Riesgo | Cómo se comprueba |
|---|---|---|---|
| 1 | **Acceso del propietario**: «Cambiar contraseña» pide el PIN actual (GGGG NO) · PIN de 6+ obligatorio con aviso previo · conexión obligatoria tras 7 días con aviso desde el 5 y salida de emergencia | Alto (puede dejar a alguien fuera) | `cuentas`, `cambio-contrasena`, `acceso-*`, reloj simulado, y una cuenta de 4 dígitos que debe poder entrar y cambiar |
| 2 | **Datos y cuentas**: medir listas (GG-068) · IA sin retribución del titular (GG-028) · IVA por ticket (GG-025) · código sin usar (GG-074) | Medio (IVA toca libros) | `auditoria-contable`, `fiscal-independiente`, `paquete-gestor`, batería completa |
| 3 | **Operación**: guion de limpieza de la plataforma (GG-042) · copias por negocio (T-026) · guía «plan B» del servidor | Bajo | simulación contra el emulador; no hay credenciales de producción aquí |
| 4 | **GG-036**: ticket original + segundo ticket por lo añadido | Alto (dinero, VeriFactu) | pruebas de dinero con dos tickets, stock, comisión; se coordina con la empresa de VeriFactu |
| 5 | **C2**: sincronización por registro | Muy alto | emulador con dos y tres aparatos; detrás de bandera; solo si mejora |
| — | Miércoles 9/12: segundo servidor de reservas | — | — |

## Pregunta del dueño: «si el servidor se cae, ¿vuelve a Cloudflare directo?»
**No, no hay vuelta automática.** `reservas.gastrogoan.com` es un registro A «solo DNS» (nube gris, TTL 1 min) hacia el servidor de Hetzner. Si el servidor cae, la web de reservas no abre hasta que alguien cambie el DNS. El proyecto de Cloudflare Pages `gastrogoan-reservas` sigue existiendo y se actualiza solo con cada publicación en `main`, así que el «plan B» es posible en minutos:
1. Cloudflare → DNS → borrar el registro A de `reservas`.
2. Pages → `gastrogoan-reservas` → Dominios personalizados → añadir `reservas.gastrogoan.com` (Cloudflare recrea el CNAME).
3. Tarda unos minutos. Para volver a Hetzner, el camino inverso.
Es lo que protege de una CAÍDA; pero Cloudflare es justo lo que algunos operadores bloquean en los partidos, así que en un partido no vale como plan B.
**Lo que sí ayuda ya (gratis):** un vigilante externo (UptimeRobot) que avise al móvil en cuanto el servidor no conteste, para decidir en minutos. **Lo que lo resuelve de verdad (miércoles):** un segundo servidor con dos registros A: el navegador prueba el otro si uno no contesta.

## Estado a 6/12 (00:30 Madrid)
Publicado (sello 06/12 00:07): fase 1 (acceso), GG-028, GG-025, GG-068, GG-074, GG-039/061/041/043, GG-042 (herramienta «Plataforma» del admin), T-026 (copia diaria en la nube del negocio), GG-036 (segundo ticket).

## C2 (sincronización por registro): recomendación de NO empezarla ahora (DT-025: «solo si mejora y sin romper nada»)
- Lo que arregla: dos aparatos que editan el MISMO registro a la vez (campos distintos o iguales) y un borrado frente a una edición (GG-080, GG-081, GG-083; escenarios S3 y S4e del emulador). Hoy gana un registro entero y el otro cambio se pierde SIN avisar.
- Frecuencia real: baja. Hace falta que dos personas toquen el mismo ingrediente/plato/empleado en la misma ventana. Los cobros, reservas, ventas, vales, stock, historiales y el bloque del negocio ya se fusionan bien (a tres bandas o por diferencias).
- Coste/riesgo: toca el núcleo de la sincronización de TODOS los bloques editables; un fallo ahí sería peor que lo que arregla.
- Alternativa barata y segura que sí mejora: AVISAR cuando un cambio se descarta (toast + entrada en la auditoría), sin cambiar cómo se fusiona. Reduce lo grave (la pérdida SILENCIOSA) con poco riesgo. Propuesta: hacer esto y dejar C2 para cuando haya un caso real.
