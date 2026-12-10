# Rendimiento y escalabilidad (F11)

Estado a 10/12/2026: **diagnóstico con lo ya medido; sin carga real nueva**. No se han generado cargas sintéticas en esta revisión ni se han ejecutado las pruebas citadas. Regla de partida (`CLAUDE.md`): nada puede costar dinero a GastroGoan por cada licencia; lo que crece con los clientes lo paga cada negocio desde su Firebase/Stripe.

## Lo medido antes (con su prueba) y dónde está el techo
| Pregunta | Resultado conocido (fuente: `CLAUDE.md` e incidencias; no repetido hoy) | Prueba / código |
|---|---|---|
| ¿Cobrar con 20.000 ventas se cuelga? | Antes sí: cada cobro subía las 20.000 ventas (12,7 MB, flush 1,3 s con CPU ×4) y los otros aparatos las recibían enteras (2,8 s congelados). Con ventas una a una sube ~0,5 KB (flush ~100 ms). Es el único modo desde el 3/12 (DT-015) | `test/rendimiento-cobro.mjs`, `test/emulador/ventas-nube.mjs`, `js/ventas-nube.js` |
| ¿5.000 negocios sin coste por licencia? | El techo no es el tráfico sino las **100 conexiones simultáneas** del plan gratuito de Firebase (una pestaña = una conexión): por eso el espejo público vive en la nube de CADA negocio y la web pública pregunta por REST (`consultarPlataforma`, sin socket) | `test/escala.mjs`, `docs/PREVISION-DE-COSTES.md` |
| ¿Web pública con carta grande? | 120 platos, 8 secciones, alérgenos y menús en 320 px y tablet | `test/publica-volumen.mjs` |
| ¿Peso de la primera carga? | `deploy/app/public/index.html` mide hoy 8.267.481 bytes sin comprimir (la cifra de 7,8 MB de la versión anterior y las de 3,6-4 MB de `CLAUDE.md` están desfasadas). Se recortó la fuente de iconos (800 KB → 53 KB, `tools/recortar-iconos.py`, `test/iconos.mjs`); el service worker sirve la copia y solo consulta `version.json` (29 bytes). **Bytes transferidos hoy: no medidos** (la cifra de ~1,3 MB es del 14/09) | `build.sh`, `sw.js` |

## Riesgos de escala abiertos (estado a 10/12)
1. **Bloques enteros (GG-083, CON INCIDENCIAS):** un bloque editable (ingredientes, carta, empleados, clientes…) viaja entero en cada subida; con negocios grandes crece el coste y la ventana de pisadas entre aparatos. Decisión del dueño (10/12): no reescribir la fusión por registro; se avisará de los descartes (ver FIREBASE_Y_SINCRONIZACION.md). La versión anterior de esta ficha lo daba como solución prevista.
2. **Listas sin tope (GG-068, EN VALIDACIÓN):** `npsScores`, `unmatchedOnlinePayments`, `reservations`, `chatMessages` y otras crecen sin límite. **Ya no es solo manual**: `ggMedirListas`/`ggListasGrandes` (`js/core.js:8029`, `GG_UMBRAL_LISTA`: p. ej. 150.000 ventas, 40.000 comandas, 20.000 por defecto) miden y la campana avisa sin borrar nada (DT-019; `test/medir-listas.mjs` según `todo.sh`). Recortar automáticamente sigue descartado: borraría datos y con fusión por unión resucitarían.
3. **Todas las claves de `DB` viajan a la nube (GG-054):** un aparato nuevo baja el negocio entero.
4. **Copia a IndexedDB de la base entera** (~80 ms con 20.000 ventas, medido el 26/11): pendiente de partir por bloques.
5. **Copia diaria en la nube del negocio (GG-113):** se omite por encima de 7 MB base64 (`COPIAS_NUBE_MAX_B64`); el aviso persistente está en rama y pendiente de batería.
6. **La plataforma compartida pesaba 75 MB con 37.750 nodos en `public/` (GG-042, EN VALIDACIÓN):** de las 40.409 cuentas anónimas de un día (GG-008) y del espejo antiguo. Existe la herramienta «Plataforma» del panel de admin (medir, descargar copia, borrar migrados); **falta que el dueño la ejecute** (no consta). La web de reservas abre una sesión anónima por visita aunque solo mire la carta (GG-077, EN ANÁLISIS) y desde la tanda 5 cachea 10 min la guía de la plataforma y el estado de Stripe (GG-113, pendiente de batería).
7. **Un solo servidor de reservas (GG-047):** servir estáticos con Caddy sobra; el riesgo es de disponibilidad, no de carga.

## Qué NO se ha medido
Carga concurrente real contra Firebase con muchos negocios a la vez (no reproducible sin coste); móviles de gama baja reales (solo CPU ×4 simulada); redes lentas reales; memoria tras días de uso continuo en un TPV; tamaño real de datos de ningún cliente de pago; el límite de 100 conexiones es el del plan gratuito según `CLAUDE.md`, no consultado en la consola.
