# Preparación comercial (F18)

Estado a 10/12/2026: **PARCIAL — solo lo evaluable desde el repositorio y de lo que el dueño ha dicho**. No sustituye asesoría legal ni fiscal. El propio `estado.json` dice «NO preparado para comercialización general» (`meta.veredicto`, cuyo texto está desactualizado; ver INFORME_FINAL_PRODUCTION_READY.md).

## Situación real
- **Cliente real: uno solo, que apenas usa la app; ninguna licencia vendida** (DT-013, dicho por el dueño el 3/12). Todo lo «verificado en producción» sale de ese cliente y de las cuentas de prueba del dueño.
- Circuito de alta recorrido de punta a punta el 24/08 por el dueño (cuenta → código → canje → nube propia → panel → web pública → reserva → cobro de prueba) y repetido en sus partes tras cambios. Alta paso a paso en el panel de administración (`generador-licencias.html`, `openAlta`, `test/alta-generador.mjs`).
- Oferta vigente según `CLAUDE.md`: App 240 € + IVA al año más 60 € + IVA de instalación el primer año (300 € + IVA el primer pago, suscripción anual de Stripe); Plan 360º 950 € + IVA; mantenimiento 75 € + IVA al mes; pagos no reembolsables. Textos legales de la web comercial (aviso, privacidad, cookies, condiciones) escritos como borrador, **pendientes de abogado**.
- Web comercial: reescrita y revertida una vez; se publica página a página con el visto bueno del dueño. Las páginas antiguas pueden mostrar aún el precio y el enlace de pago viejos (según `CLAUDE.md`; no comprobado hoy).
- Coste por licencia: la regla de oro (nada puede costar dinero por cliente) se mantiene en lo revisado: cada negocio usa su Firebase y su Stripe; copias de negocio en su propia nube; push con la app cerrada apagado (GG-027); el servidor de reservas es un coste fijo (~6 €/mes), no por cliente. Cifras en `docs/PREVISION-DE-COSTES.md` (no revisadas aquí).

## Condiciones antes de vender a escala (acciones de otros, no de ingeniería)
1. **Reglas de Firebase por pegar**: las reglas con identidad por negocio (`owners`/`ownerKeys`/`cifrado`) están ya en `reglas/*.json` y en `FIREBASE_RULES_JSON`, pero **cada proyecto Firebase ya dado de alta conserva las viejas hasta que su dueño las pegue**; qué hay desplegado en la plataforma no se puede ver desde aquí. Mientras tanto siguen abiertos GG-004, GG-015, GG-029 y GG-076 (ver SEGURIDAD_Y_PRIVACIDAD.md). Orden previsto para la regla B1: publicar la app, esperar una semana y entonces pegar.
2. Decidir/ejecutar la separación de `info` en sensible/operativo (DT-011 autorizada; `DISENO_REGLAS_Y_IDENTIDAD.md`).
3. Revisión independiente (REVISION_INDEPENDIENTE.md) y asesor legal: RGPD (`docs/RGPD-REGISTRO-DE-ACTIVIDADES.md`, `docs/RGPD-CONTRATO-ENCARGADO.md`, borradores), condiciones de compra, contratos del Plan 360 y del mantenimiento, VeriFactu (**no vender como cumplidora**), plazo APPCC (12 meses por decisión del dueño, DT-007).
4. Disponibilidad: un solo servidor de reservas (GG-047, CON INCIDENCIAS). El 2.º servidor estaba previsto para el 9/12 (DT-024): **no consta hecho**. La verificación en dos pasos en Cloudflare, GitHub y Firebase la activó el dueño (DT-025, 5/12; no verificable desde aquí). El servidor actual sigue con la CSP anterior hasta recrearlo con `servidor/fase1/cloud-init.yaml` (GG-087, efecto menor).
5. Stripe en modo test con una clave puesta por el dueño y comprobar que el Worker desplegado coincide con el repositorio (STRIPE_Y_PAGOS.md).
6. Hardware real: impresora térmica, cajón, iPhone/iPad (sin probar).
7. Un servicio real con un cliente al que se pueda llamar: es lo que más fallos ha encontrado (GG-001; GG-002 aparcado).

## Riesgos comerciales abiertos
P0 sin cerrar: GG-001 y GG-002 (datos de un cliente real), GG-098/099 (XSS corregidos y publicados el 9/12, EN VALIDACIÓN), GG-015 y GG-076 (identidad, exigen reglas). Un fallo de sincronización o de dinero en el primer cliente de pago pesa más que cualquier mejora de funciones: la Norma nº 1 de `CLAUDE.md` es que la sincronización funcione desde cualquier sitio.

## Qué NO se ha verificado
Estado actual de la web comercial en producción, precios publicados, ninguna cifra de ventas ni de clientes más allá de lo dicho por el dueño, y que la guía de alta (`docs/GUIA-PARA-EL-DUENO.md`, `docs/CHECKLIST-LUNES.md`) siga al día tras las tandas de diciembre.

## Incoherencia detectada en la versión anterior
Mencionaba como objetivo «15-20 licencias el primer mes» sin precio; esa cifra de `CLAUDE.md` era a 100 €/año, anterior al precio vigente (300 € + IVA el primer año). El objetivo no se ha revisado con el precio nuevo.
