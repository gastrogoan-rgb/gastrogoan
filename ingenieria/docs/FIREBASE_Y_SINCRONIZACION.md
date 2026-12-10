# Firebase y sincronización (F04–F05)

Estado a 10/12/2026: **modelo auditado con emulador y reglas reales; pérdidas silenciosas más graves reparadas y publicadas (tandas 1-3); queda por diseño la pisada entre aparatos que editan el MISMO bloque (GG-083/080)**. Es la Norma nº 1 del proyecto (`CLAUDE.md`): lo hecho en un aparato debe verse igual en cualquier otro.

## Cómo funciona de verdad (funciones y ficheros comprobados con grep)
- **Dos bases Firebase por negocio, ninguna con coste para GastroGoan:** la nube PROPIA de cada negocio (`DB.business.ownFirebase`; bloques en `tenants/{tenantId}/db/<bloque>`, el espejo público en `gastrogoan/public/{publicId}/…`) y la plataforma compartida (`plataforma-gastrogoan`: licencias, `ownerAuth`, `codeClaims`, `tenantLookup`, `publicLookup`, `publicSlugs`). Todo es sesión anónima de Firebase Auth; las reglas (`reglas/*.json`, idénticas a `FIREBASE_RULES_JSON` de `js/core.js`, vigilado por `test/reglas.mjs`) son la única barrera.
- **Local primero:** `DB` en memoria, copia en IndexedDB (`guardarLocalDB`, volcado también al ocultar la página). Subida con retardo de 0,8 s (`flushCloudSync`, `js/core.js`) por bloques; `anotarLapidas()` (`:7617`) compara con `lastSyncedSnapshot` justo antes de subir.
- **Bajada y fusión:** `applyRemoteBlock` (`:11535`) y `mergeRemoteIntoLocal` (`:11881`). Listas por id con `mergeArraysById`; objetos a tres bandas con `fusion3` (`:11481`) contra la foto de lo último sincronizado; `preferLocalWhenRemoteStale`; piezas específicas (stock, cierres, vales: `mergeValesRegalo`, líneas de comanda: `mergeOrderLines`, ventas).
- **Lápidas** (`DB.borrados`, `ARRAYS_CON_LAPIDA`, `:7504`; `mergeLapidas`, `quitarResucitados`): lo borrado no vuelve; caducan a los 60 días. Hay además lápida por línea de comanda (`lineasQuitadas`).
- **Base persistente (GG-049/052):** la foto de lo último sincronizado se guarda en disco (`cargarBaseSync`, `js/core.js:2620`) para que una edición hecha sin red sobreviva a una recarga y se fusione a tres bandas al arrancar. En `startCloudSync` las lápidas se anotan ANTES de fundir (GG-107).
- **Ventas una a una** (`js/ventas-nube.js`, nodo `tenants/{id}/ventas/{id}`, bandera `DB.business.ventasPorMes`): desde DT-015 (3/12) es el único modo y todo negocio migra solo al abrirse (`vnAutoActivar`). La huella en disco de lo que la nube tenía de cada venta evita que una venta modificada sin subir vuelva a la versión de la nube (`vnProcesar`, GG-106).
- **Aviso visible (GG-051/056):** si la nube no sincroniza, la app lo dice en rojo en la cabecera y en la campana con minutos y diagnóstico (`actualizarAvisoNube`, `NUBE_AVISO_UMBRAL` en `js/core.js`, `ggDiagnosticoTexto`, `ggCopiarDiagnostico`), y reintenta con espera creciente aunque el SDK cargara tarde.
- **Service worker** (`sw.js`): sirve la copia guardada y solo consulta `version.json`; no intercepta dominios externos (`test/sw-externo.mjs`). Un cambio en `sw.js`, cabeceras o arranque de la nube se prueba con la app abierta DOS veces (`test/dos-cargas.mjs`).

## Reparado (REPARADO o EN VALIDACIÓN en `estado.json`; todos con prueba)
GG-049, 052, 053 (historiales y bloques fusionados), 055, 057, 058, 059 (candado del cierre), 063 (oyentes duplicados), 064 y 109 (oyente de solicitudes tras SDK tardío), 082 (`DB.business` a tres bandas al arrancar), 090, 106, 107, 108, 110, y por dinero GG-034 (vales) y GG-037. Pruebas principales: `test/emulador/sync-escenarios.mjs` (S1-S9 y T3-N1..N5), `test/sync-tanda3.mjs`, `test/guardado-fiable.mjs`, `test/aviso-nube.mjs`, `test/vales-dos-aparatos.mjs`, `test/cierre-mes-fecha.mjs`, `test/pago-dos-tablets.mjs`. La tanda 3 (10/12, 09:39) está publicada pero sus incidencias están **EN VALIDACIÓN**, no cerradas.

## Abierto
- **GG-083 (P1), GG-080 (P2), GG-081 (P3), GG-115 (P2):** si dos aparatos editan el mismo registro, o un aparato que vuelve sin conexión sube su bloque entero, el cambio de uno se pierde y nadie se entera (demostrado en `sync-escenarios.mjs` S2/S3). **Decisión del dueño del 10/12 (M-013): NO reescribir la fusión (C2)**; en su lugar avisar de los cambios descartados (aviso + registro). Esa «tanda 6» estaba «en curso» el 10/12: no consta publicada ni se ha revisado su código.
- **GG-054:** todas las claves de `DB` viajan a la nube; solo C1 lo cierra (ver SEGURIDAD_Y_PRIVACIDAD.md).
- **GG-118:** VeriFactu consume número de ticket en el aparato que pierde la fusión.
- **GG-068 (EN VALIDACIÓN):** lo que llega de la nube se aplica sin lista de claves ni comprobación de tipo; solo se mide y se avisa de listas grandes (`ggMedirListas`, `GG_UMBRAL_LISTA`, DT-019).
- Pruebas inestables: `espejo-sesion.mjs` (GG-088), `plan360-sync` (GG-085).

## Qué NO se ha verificado
Nada de esto se ha probado contra la nube de un cliente real ni con más de dos aparatos; el emulador simula Firebase, no su comportamiento de red real. Las reglas desplegadas en cada proyecto pueden diferir de las del repositorio. No se han ejecutado las pruebas en esta revisión. Los escenarios con tres aparatos o con redes lentas reales no existen.

## Incoherencias detectadas en la versión anterior
Daba por abiertas GG-053, GG-055, GG-059, GG-063, GG-064 y GG-082, que `estado.json` ya marca REPARADO, y decía que C2 «necesita autorización»: el 10/12 el dueño decidió no hacerla y avisar de los descartes en su lugar.
