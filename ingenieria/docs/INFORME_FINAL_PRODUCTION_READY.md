# Informe final de preparación para producción (F17)

Estado: **NO SE PUEDE EMITIR** · actualizado 3/12/2026. El prompt maestro exige no declarar «listo» sin pruebas; hoy faltan bloqueos que no dependen de ingeniería.

## Veredicto honesto
GastroGoan está **publicado y en uso por un cliente real**, y esta auditoría ha cerrado una parte importante del riesgo de pérdida de datos y de dinero. **No** se declara «listo para producción» a escala (5.000 licencias) mientras sigan abiertos los puntos de abajo.

## Cerrado y publicado (con evidencia en el panel)
Pérdida silenciosa de sincronización con aviso visible (GG-051/056), foto base persistente (GG-049/052), guardado fiable (GG-057/058), XSS en app y web pública (GG-062), importes con punto de miles (GG-065), cierre de caja con ventas de ayer (GG-022), cuenta por comensal al céntimo (GG-066), fechas locales (GG-026), vales regalo en dos aparatos (GG-034), comisión duplicada con dos tablets (GG-037), precio Escandallo→TPV (GG-031), cierre de mes con fecha (GG-024), datos que no se pierden (GG-017/018/020/021/023), push muerto, CSP del respaldo (GG-027/087), copia cifrada de la plataforma restaurada en el emulador (GG-007).

## Bloqueos para declarar «listo» (con quién)
| Bloqueo | Quién |
|---|---|
| Críticos de identidad/acceso GG-004, 015, 019, 029, 076: reglas candidatas probadas, **sin publicar** | El dueño pega las reglas (B1, B2, C1) tras publicar la app y esperar una semana; decisión sobre separar `info` |
| Sincronización por registro (GG-083, 053, 082): sigue habiendo pérdida posible de cambios concurrentes en el mismo bloque | Ingeniería (C2), con autorización y bandera por negocio |
| Dinero: GG-033, 035, 036, 038 sin reproducir ni reparar | Ingeniería, con pruebas |
| Stripe real en modo pruebas (F08) | El dueño pone una clave de pruebas por formulario seguro |
| Revisión independiente (F18) y asesor legal (RGPD, VeriFactu, APPCC) | Terceros |
| Barrido pantalla a pantalla (F10) | Dueño + ingeniería |
| Puntos únicos de fallo (GG-047), Cloudflare/Hetzner sin inspeccionar | Dueño |
| Rendimiento con carga real (F11), accesibilidad (F12) | Ingeniería (diagnóstico sintético con límites declarados) |

## Fallos conocidos de la batería (no ocultos)
fiscal-motor y demo (dependen de la fecha), panel-v2, campana de avisos, contraste a 360 px (GG-040/041) y `plan360-sync` del emulador. Ninguno es nuevo; ninguno toca dinero ni sincronización.
