# Firebase y sincronización (F04–F05)

Estado: **AUDITADO + REPARACIONES PUBLICADAS** · 3/12/2026.

## Modelo (verificado con el emulador y las reglas reales)
Cada negocio sincroniza por BLOQUES (`tenants/{id}/db/<bloque>`) con su propia Firebase. Las ventas van una a una (`ventas-nube.js`, bandera por negocio). Fusión: por id (`mergeArraysById`), a tres bandas contra `lastSyncedSnapshot` (`fusion3`, `preferLocalWhenRemoteStale`), con lápidas (`ARRAYS_CON_LAPIDA`) y piezas específicas (stock, ventas, cierres, vales).

## Reparado y publicado (con prueba que falla sin el arreglo)
| Incidencia | Qué | Prueba |
|---|---|---|
| GG-049/052 | La foto base de sincronización sobrevive a un reinicio (IndexedDB) | `test/emulador/sync-escenarios.mjs` |
| GG-057/058 | `saveDB` informa del resultado; un fallo de fusión no se traga | `test/guardado-fiable.mjs` |
| GG-051/056 | Aviso rojo/ámbar si la nube no sincroniza, diagnóstico, reintento del SDK | `test/aviso-nube.mjs` |
| GG-024 | El cierre de mes guarda cuándo se cerró; aviso de ventas posteriores; dos aparatos convergen | `test/cierre-mes-fecha.mjs` + S8 |
| GG-034 | Vales regalo fusionados por id con canjes unidos (antes el saldo se recuperaba) | `test/vales-dos-aparatos.mjs` + **S9** (sin el arreglo: saldo 80 en vez de 50) |
| GG-037 | La comisión de un pago con tarjeta no se duplica entre dos tablets | `test/pago-dos-tablets.mjs` |
| GG-031 | El precio del Escandallo llega al TPV sin abrir la Oferta | `test/precio-escandallo-tpv.mjs` |

## Abierto (P0/P1 de sincronización)
- **GG-083** un aparato que vuelve de estar offline sube el bloque ENTERO y pisa cambios de OTROS registros (diseño C2: sincronizar por registro, con bandera por negocio, empezando por los bloques de más riesgo; precedente probado: ventas una a una). **Necesita autorización explícita antes de escribir código** (C2 está pendiente tras C1).
- **GG-053** bloques sin fusión (giftVouchers ya resuelto; quedan `loyaltyRewards`, `activeCartaIds`, `stockLog`, `personalLog`…).
- **GG-082** `DB.business` no se fusiona a tres bandas al arrancar.
- **GG-063/064** oyentes duplicados tras reconexión y solicitud pública sin reenganche; **GG-055/059** guardado ante fallo de lectura y candado del cierre de caja.
- **GG-054** todas las claves de `DB` viajan a la nube (un empleado descarga el negocio entero, incluidos hashes de PIN): solo se cierra con identidad (C1).

## Escenarios obligatorios (§12.1) cubiertos por `sync-escenarios.mjs` (dos aparatos reales + emulador + proxy que corta la red)
S1 offline/online, S2 registros distintos, S3 mismo registro, S4 creación/borrado concurrente, S5, S6, S7, S8 (cierre de mes), S9 (vale regalo). Cada resultado se imprime como «RIESGO confirmado» o «CONTROL ok».
