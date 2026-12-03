# Seguridad y privacidad (F06)

Estado: **EN CURSO — críticos demostrados, reparación parcial** · 3/12/2026.

## Demostrado con el emulador y las reglas REALES (no solo leído)
- **GG-004:** con solo el `tenantId` (derivado del código de licencia) cualquier sesión anónima lee y escribe todos los datos de ese negocio; entre negocios del mismo proyecto no hay aislamiento. Es la limitación ya documentada («no hacerlo por ahora», plan Blaze); la variante sin coste está en C1.
- **GG-015 (P0):** cualquier sesión puede crear una cuenta de propietario con el nombre de otro dueño y pasar la «prueba de dueño» del Worker de pagos. Regla de cierre diseñada (B1, `movedFrom`), SIN aplicar: exige publicar primero la app y esperar una semana.
- **GG-029 / GG-076:** cualquier visitante de la web pública reescribe la ficha pública y la clave de cifrado de las solicitudes (anula el cifrado). **C1 sin correo** lo cierra: reglas candidatas PROBADAS (`test/emulador/capacidad-dueno.mjs`, 14 casos) y la app ya reclama la propiedad (`ggReclamarPropiedad`, tolerante a reglas antiguas). Solo falta que el dueño pegue las reglas y decidir separar `info` (ver DISENO_REGLAS_Y_IDENTIDAD.md).
- **GG-050:** el aviso de saturación no puede funcionar (nodo sin regla). Va en la tanda B.

## Reparado y publicado
XSS en la app y en la web pública (GG-062: escapado + saneado de solicitudes, `test/solicitud-saneada.mjs`, `test/web-publica-saneada.mjs`); sucursal sin identidad pública del padre (GG-018); empleado sin acceso a la nube (GG-017); autor real en correcciones de jornada (GG-023); CSP ampliada solo para el respaldo de Firebase (GG-087); push muerto apagado (GG-027).

## Escaneos hechos
- Secretos en ficheros versionados e historial de git (T-010): 0 secretos; las claves públicas de Firebase (16 ficheros) son públicas por diseño.
- Dependencias: 5 avisos altos, todos en herramientas de prueba (puppeteer, ws, zod), no en lo que se entrega al cliente.
- Cabeceras: `test/csp.mjs` con navegador real.

## Privacidad (RGPD)
Borradores en `docs/RGPD-*.md` (registro de actividades y contrato de encargado), pendientes de abogado. Las solicitudes públicas con datos personales se cifran en la web (RSA-OAEP+AES-GCM, `test/solicitudes-cifradas.mjs`); GG-076 es lo que permite anular ese cifrado hasta cerrar C1. **Reglas de la casa:** nunca datos personales en servicios externos; el correo del dueño no viaja a ningún servicio.

## Abierto
GG-016 (GGGG y «Cambiar contraseña» sin PIN actual), GG-019 (clave única del puente de pedidos externos), GG-079 (PIN de 4 dígitos adivinable: forzar 6-12 + aviso ya existente), GG-054. Revisión humana externa recomendada antes de manejar pagos de forma continuada (F18).
