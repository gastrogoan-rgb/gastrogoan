# Plan de reparación

Estado: **EN ANÁLISIS** · se completa en F14 (después del diagnóstico F03-F12). Esta es la ESTRUCTURA acordada el 2/12/2026; el orden fino de cada arreglo se fija cuando termine el diagnóstico.

## Reglas
1. Nada se repara antes de terminar el diagnóstico (F03-F12). Excepción: lo que ya está dañando a un cliente real.
2. Se resuelve la causa común, no cada síntoma.
3. Ciclo de cada arreglo: prueba que reproduce el fallo (en rojo) → arreglo → prueba en verde → batería completa sin regresiones → publicación por tandas → sello de versión → panel.
4. Las reglas de Firebase las pega el dueño: se agrupan en tandas.
5. Orden por gravedad: P0, P1, P2, P3.

## Grupos por causa común (con lo visto hasta el 2/12)
1. **Identidad y permisos en Firebase:** GG-004, GG-015, GG-029, GG-017, GG-018, GG-019, GG-054 y las reglas de `tenantLookup`/`publicLookup`. Solución de fondo a diseñar sin planes de pago.
2. **Sincronización y pérdida de datos:** GG-001/002, GG-049, GG-051, GG-052, GG-053, GG-055, GG-056, GG-030, GG-013.
3. **Dinero, fiscal y fechas:** GG-022, GG-024, GG-025, GG-026, GG-033 a GG-038.
4. **Datos que se pierden por diseño:** GG-020, GG-021.
5. **Operación y continuidad:** GG-007, GG-042, GG-043 a GG-048, GG-012.
6. **Pruebas y deuda de documentación:** GG-040, GG-041, GG-045, GG-048.

## Decisiones ya tomadas por el dueño
- DT-003: exigir conexión si un aparato lleva más de 7 días sin comprobar la cuenta (GG-010).
- DT-004: fases en orden estricto.
