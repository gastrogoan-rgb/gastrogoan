# Copias de seguridad y recuperación (F09)

Estado: **PARCIAL** · 3/12/2026.

## Lo que existe y está probado
- **Plataforma (`plataforma-gastrogoan`):** copia nocturna (`tools/copias/copia-plataforma.mjs`, `.github/workflows/copia-plataforma.yml`, 02:17 UTC), **cifrada**, y **restaurada en el emulador** (GG-007, T-013: restauración de prueba real). Guarda licencias emitidas, reservas de nombres y cuentas (rutas-capacidad).
- **Datos de cada negocio, en el aparato:** IndexedDB local por negocio + copia manual («Copia de seguridad», descarga completa) con recordatorio por negocio. Archivar datos antiguos exige haber descargado antes la copia y solo borra ejercicios cerrados (GG-020, 3/12).
- **Nube de cada negocio:** la propia Firebase del cliente (cada negocio la suya). Con el SDK al día, un aparato nuevo baja todo desde ahí.

## Lo que NO existe todavía (diseño propuesto)
1. **Copia programada por negocio.** La nube de cada negocio es del cliente, y A GASTROGOAN NO LE PUEDE COSTAR NADA por cliente. Propuesta sin coste: que la propia app del negocio genere, 1 vez por semana con la app abierta, un volcado cifrado con una frase del dueño y lo guarde en un fichero descargable + recordatorio (ya hay recordatorio diario por negocio). La restauración se prueba en el emulador en cada versión: abrir la copia en un aparato vacío y comparar con el original.
2. **Restauración probada de un negocio completo** (no solo de la plataforma): prueba automática «aparato A completo → copia → aparato B vacío → restaurar → mismo estado» (`foto` de `sync-escenarios.mjs` ya compara estados; falta el paso de volcado y restauración).
3. **Recuperación de acceso:** la cuenta del propietario depende de usuario+PIN (ruta secreta). Si se pierde el PIN y todos los aparatos, el generador reemite la cuenta (paso 3) y se recuperan los negocios volviendo a canjear códigos. Documentado en CLAUDE.md; sin prueba automática de punta a punta con un negocio con datos.

## Límites declarados
Las copias de la nube de cada cliente no están bajo control de GastroGoan; no se verifican desde aquí. GG-002 (cliente con 4 de 15 empleados en la nube) está APARCADO a petición del dueño.
