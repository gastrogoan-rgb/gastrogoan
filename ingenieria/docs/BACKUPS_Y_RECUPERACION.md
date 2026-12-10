# Copias de seguridad y recuperación (F09)

Estado a 10/12/2026: **PLATAFORMA con copia diaria cifrada y restauración probada en emulador; NEGOCIOS con copia diaria en su propia nube (publicada el 5/12) y copia manual; restauración de un negocio completo SIN prueba automática de punta a punta**. Incidencias: GG-007 (EN VALIDACIÓN), GG-113 (EN REPARACIÓN), GG-002 (APARCADO), GG-110 (EN VALIDACIÓN).

## 1. Plataforma (`plataforma-gastrogoan`: licencias, nombres, cuentas, reclamaciones)
- `.github/workflows/copia-plataforma.yml`: cron `17 2 * * *` (UTC), también manual. Usa `tools/copias/copia-plataforma.mjs` con dos secretos del repositorio: `PLATAFORMA_COPIA_SA` (cuenta de servicio de solo lectura) y `COPIA_CLAVE`. Sin ellos **no falla: emite un aviso y no copia** (se puede estar sin copia sin notarlo).
- La copia se cifra (AES-256-GCM) y se comprime antes de subirse como artefacto de Actions (el repositorio es público). Órdenes del script: `descargar`, `resumen`, `cifrar`, `descifrar`, `restaurar-prueba` (solo contra emulador local: el script se niega si `FIREBASE_DATABASE_EMULATOR_HOST` no es local).
- Cada ejecución restaura la copia en un emulador y exige la línea «restauración comprobada: idéntica». Evidencia registrada en GG-007: ejecución real nº 3 el 2/12, artefacto de 5 MB (antes 75 MB). Pendiente de esa incidencia: descifrar y restaurar «en frío» un artefacto ya guardado.
- La clave de cifrado vive solo en GitHub y en el gestor de contraseñas del dueño; sin ella la copia no se abre.

## 2. Datos de cada negocio
- **En el aparato:** IndexedDB por negocio y copia manual `downloadFullBackup` / `handleRestoreBackupFile` / `confirmRestoreBackup` (`js/app.js:9234-9311`), con recordatorio (`checkBackupReminder`, por negocio).
- **Copia diaria en la nube del propio negocio (T-026, DT-027):** `ggCopiaNubeDelDia` (`js/core.js`). Solo con nube PROPIA configurada, solo propietario, un intento al día por aparato; JSON gzip+base64 en `…/backups/{fecha}` más índice `backupsIdx`; se conservan 7 (`COPIAS_NUBE_DIAS`). Se descarga desde Mi Negocio → Datos (`ggCopiaNubeDescargar`) y se vuelve a ella con «Restaurar copia de seguridad». Coste para GastroGoan: cero.
- **Límite (GG-113):** por encima de 7.000.000 caracteres base64 (`COPIAS_NUBE_MAX_B64`) la copia se OMITE. El código actual lo apunta en el aparato y lo avisa en la campana y en Mi Negocio (`ggCopiaNubeOmitida`, `avisoCopiaNubeOmitida` en `js/finance.js`); antes solo salía un `console.warn`. Esa mejora pertenece a la tanda 5, en rama y **pendiente de batería** según GG-113: no consta publicada (`deploy/app/public/version.json` = 10/12 09:39, tanda 3).
- Prueba: `test/copia-nube-diaria.mjs` (existe; no se ha leído ni ejecutado en esta revisión).
- Archivar datos antiguos exige haber descargado copia y solo borra ejercicios cerrados (GG-020 REPARADO); GG-111 (EN REPARACIÓN) corrige que la fecha propuesta dejaba gastos sin ventas.
- «Quitar negocio de este dispositivo» ya no borra si hay cambios sin subir (GG-110, EN VALIDACIÓN).

## 3. Recuperación de acceso
La cuenta del propietario es usuario + PIN (ruta secreta `ownerAuth/{authKey}`). Si se pierden PIN y aparatos: el paso 3 del generador reemite la cuenta y los negocios se recuperan volviendo a canjear sus códigos (`codeClaims` guarda el id estable del dueño). Documentado en `CLAUDE.md`; **sin prueba automática de punta a punta con un negocio con datos**.

## Qué NO existe o NO se ha verificado
- Prueba «aparato A completo → copia → aparato B vacío → restaurar → mismo estado» (`sync-escenarios.mjs` compara estados pero no hace volcado ni restauración).
- Que cada cliente conserve de verdad sus copias: viven en SU Firebase; no se ven desde aquí. RPO/RTO sin definir (el campo `backups` de `estado.json` propone 24 h para la plataforma y 4 h de RTO).
- Que los secretos de la copia estén hoy configurados en GitHub ni el resultado de la última ejecución nocturna: no se ha consultado.
- GG-002: lo que un cliente real creó durante el fallo de sincronización (GG-001) solo existe en su aparato; aparcado a petición del dueño. Desde aquí no hay recuperación posible.

## Incoherencia detectada en la versión anterior
Decía que la copia programada por negocio «NO existe todavía» y proponía una semanal cifrada con frase. Lo que se implementó el 5/12 es otra cosa: copia diaria comprimida (gzip+base64, NO cifrada), dentro de la nube del propio negocio (la protege la propia Firebase del cliente).
