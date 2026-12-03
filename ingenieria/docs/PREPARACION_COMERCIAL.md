# Preparación comercial (F18)

Estado: **PARCIAL — solo lo evaluable desde el repositorio** · 3/12/2026. No sustituye asesoría legal ni fiscal.

## Lo que está listo
Circuito de alta probado de punta a punta (cuenta → código → canje → nube → panel → web pública → reserva → cobro); alta paso a paso en el panel de administración; documentos de venta; web comercial por revisar con el dueño página a página; el objetivo comercial acordado son 15-20 licencias el primer mes.

## Condiciones que el dueño debe cumplir antes de vender a escala (de esta auditoría)
1. Pegar las reglas nuevas de Firebase por tandas (B y C1) y verificar a cada negocio ya dado de alta: **hasta que lo hagan, su nube sigue con las reglas viejas**. El aviso de «reglas desactualizadas» ya existe.
2. Decidir la separación de `info` (lo sensible solo del propietario; lo operativo abierto) — ver DISENO_REGLAS_Y_IDENTIDAD.md.
3. Revisión independiente (F18) y asesor legal: RGPD (borradores en `docs/RGPD-*.md`), condiciones de compra, VeriFactu (no vender como cumplidor), plazo APPCC real de su comunidad (hoy 12 meses por decisión del dueño).
4. Recrear el servidor de Hetzner con el `cloud-init.yaml` actual cuando convenga (CSP nueva) y segundo servidor/2FA en las cuentas (GG-047).
5. Coste cero por licencia: se ha mantenido (no se añadió ningún servicio recurrente; el push con la app cerrada se apagó en vez de montar un servidor).

## Riesgos comerciales abiertos
Un solo cliente real encontró fallos que ninguna prueba veía (GG-001; GG-002 aparcado): el siguiente paso es **un servicio real con un cliente al que se pueda llamar**.
