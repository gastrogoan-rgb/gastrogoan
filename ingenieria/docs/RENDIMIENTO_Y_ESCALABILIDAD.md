# Rendimiento y escalabilidad (F11)

Estado: **DIAGNÓSTICO CON LO EXISTENTE; sin carga real nueva** · 3/12/2026. No se han generado cargas sintéticas nuevas de noche para no falsear la batería que corría en paralelo; lo ya medido está en el repositorio y se cita con su prueba. Límites declarados al final.

## Lo medido (con su prueba) y dónde está el techo
| Pregunta | Resultado conocido | Prueba / fuente |
|---|---|---|
| ¿Cobrar con 20.000 ventas se cuelga? | SÍ antes: cada cobro subía las 20.000 ventas (12,7 MB, flush 1,3 s con CPU ×4) y los otros aparatos las recibían enteras (2,8 s congelados). Con «ventas una a una» sube ~0,5 KB (flush ~100 ms) | `test/rendimiento-cobro.mjs`, `test/emulador/ventas-nube.mjs`, `js/ventas-nube.js` |
| ¿Con 5.000 negocios aguanta sin coste por licencia? | El techo no es el tráfico, son las **100 conexiones simultáneas** del plan gratuito de Firebase: por eso el espejo público vive en la nube de CADA negocio y la web pregunta por REST (sin socket) | `test/escala.mjs`, `docs/PREVISION-DE-COSTES.md` |
| ¿La web pública con una carta grande? | 120 platos, 8 secciones, alérgenos y menús en móvil, 320 px y tablet | `test/publica-volumen.mjs` |
| ¿Primera carga y peso? | La app pesa ~7,8 MB sin comprimir; por la red ~1,3 MB tras recortar la fuente de iconos (800 KB → 53 KB); el service worker sirve la copia y solo consulta `version.json` (29 bytes) | `build.sh`, `tools/recortar-iconos.py`, `test/iconos.mjs` |

## Riesgos de escala abiertos (de esta auditoría)
1. **Bloques enteros (GG-083 / C2):** un bloque editable (ingredientes, carta, empleados, clientes…) viaja entero en cada subida. Con negocios grandes el coste crece con el tamaño del bloque y, peor, aumenta la ventana de pisadas entre aparatos. Solución prevista: sincronizar por registro, empezando por los bloques más grandes (precedente probado: ventas).
2. **Listas sin tope (GG-068):** `npsScores`, `unmatchedOnlinePayments`, `reservations`, `chatMessages` solo se podan por herramienta manual («Archivar», ahora limitada a ejercicios cerrados). Con años de uso crecen sin límite. **Decisión de diseño pendiente:** un tope automático borra datos (y con fusión por unión resucitan); lo seguro es medir primero el crecimiento real por negocio y avisar al dueño (campana) antes que recortar.
3. **Todas las claves de `DB` viajan a la nube (GG-054):** además de seguridad, es peso: un aparato nuevo baja el negocio entero.
4. **Un solo servidor de reservas (GG-047):** capacidad de Caddy sirviendo estáticos: muy alta; el riesgo es de disponibilidad, no de carga.
5. **Copia a IndexedDB de la base entera (~80 ms reales con 20.000 ventas):** sigue siendo de toda la base; pendiente de partir por bloques.

## Qué NO se ha medido (declarado)
Carga concurrente real contra Firebase con muchos negocios a la vez (no reproducible sin coste); móviles de gama baja reales (solo CPU ×4 simulada); redes lentas reales; memoria tras días de uso continuo en un TPV.
