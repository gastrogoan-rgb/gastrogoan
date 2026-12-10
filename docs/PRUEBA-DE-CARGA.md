# Prueba de carga: «¿aguanta 3.000 licencias con 15 usuarios activos cada una?» (GG-121)

> **Estado (10/12/2026):** modelo y banco **hechos y ejecutados a escala pequeña** (6 y 16 negocios en el emulador). La escala completa **no se ha ejecutado** (ni tendría sentido ejecutarla en un único emulador: ver §6). No se ha tocado ninguna Firebase real, ni se ha gastado nada.
> Ficheros: `tools/carga/modelo.mjs` (aritmética), `tools/carga/carga.mjs` + `tools/carga/run.sh` (banco contra el emulador).

## 1. La arquitectura que hace posible la pregunta

Es lo que dice `CLAUDE.md`, y de ahí sale cómo se mide:

- **Cada negocio tiene SU Firebase** (plan Spark, gratis, pagado por el negocio): sus datos, su espejo público y sus conexiones. 3.000 negocios = 3.000 proyectos independientes. **Lo que cada uno soporta no depende de cuántos haya.** La pregunta «¿3.000?» se parte en dos:
  1. **¿Aguanta UN negocio con 15 aparatos?** (límites Spark por proyecto: 100 conexiones simultáneas, 10 GB/mes de descarga, 1 GB almacenado.)
  2. **¿Aguanta la plataforma compartida** (`plataforma-gastrogoan`, la paga GastroGoan) **con 3.000 negocios colgando?** Solo guarda guía y códigos: `publicLookup`, `publicSlugs`, `tenantLookup`, `issuedCodes`, `codeClaims`, `ownerNames`, `ownerAuth`, `pagos`.
- Servir el programa (Cloudflare Pages, ilimitado) y la web de reservas (Hetzner, 20 TB) no crece con los clientes: fuera de esta prueba (ver `docs/PREVISION-DE-COSTES.md`).

## 2. Qué mide cada pieza

| Pieza | Qué es | Dice |
|---|---|---|
| `node tools/carga/modelo.mjs` | Aritmética con cada supuesto a la vista y parametrizable (`--licencias`, `--usuarios`, `--web`, `--ventas`…). `--json` para máquinas. | Dónde se acaban las cuotas y cuándo. **Es el modelo, no una medición**: lo no medido está marcado `SUPUESTO` en el código. |
| `bash tools/carga/run.sh …` | Levanta el emulador oficial (puertos propios 9560/9561/9570/9571), siembra N negocios con **las reglas REALES** (cada negocio en su espacio de nombres, comprobando que una escritura sin sesión se rechaza), conecta N×M aparatos con el SDK real y sesión anónima + clientes de la web pública, simula la hora punta y mide. Además siembra 3.000 negocios en la plataforma y le lanza lecturas REST. | Errores, latencia de propagación entre aparatos, bytes y tiempo de la hidratación, conexiones por negocio, datos de la plataforma. |

El tráfico simulado por negocio (todo parametrizable, ver cabecera de `carga.mjs`): cada **cobro** (proceso de Poisson, con los 0,8 s de `CLOUD_SYNC_DELAY`) = una venta como nodo propio (`ventas/{id}`, como con «ventas una a una») + estado de mesa + 4 cambios de comanda; los demás aparatos los reciben por sus oyentes; **reservas** de la web (clientes con oyente permanente sobre `public/{id}/info`, que es lo que ocupa conexión) → la tablet principal las lee y confirma (`reservationStatus`, validado por las reglas reales); y **hidratación**: cada aparato baja `db` y `ventas` enteros al arrancar.

## 3. Cómo se ejecuta

```bash
# Pequeña (por defecto: 4 negocios × 15 aparatos, 30 s; 1-3 min):
bash tools/carga/run.sh
# La de este informe:
bash tools/carga/run.sh --negocios 6 --aparatos 15 --web 3 --segundos 45 --ventas-previas 2000 \
     --tickets-hora 900 --reservas-hora 360 --plataforma-negocios 3000 --plataforma-rps 200 --json resultado.json
# Modelo para 3.000 × 15:
node tools/carga/modelo.mjs
```
Necesita Java (emulador) y Node ≥ 22; la primera vez baja `firebase-tools` y el SDK (npm) o reutiliza la caché de `test/emulador/run.sh`. `run.sh` mata sus procesos al terminar. Se ejecuta **solo a mano** (no está en `todo.sh`: tarda y consume memoria).

## 4. Resultados de la escala pequeña (emulador, esta máquina)

**Ojo:** el emulador es un solo proceso Java en memoria; **no impone el límite de 100 conexiones ni las cuotas**, y no tiene la latencia de la red de Google. Los milisegundos **no se pueden prometer**; sirven para ver errores, forma de crecimiento y bytes. Las «conexiones» las cuenta el banco (aparatos + clientes web por negocio).

| | A: 6 negocios × 15 aparatos + 3 web | B: 16 negocios × 15 aparatos + 3 web |
|---|---|---|
| Conexiones totales / por negocio | 108 / 18 | 288 / 18 |
| Cobros / reservas simuladas | 67 / 28 | 164 / 71 |
| **Errores** (permiso denegado, caída, oyente cancelado) | **0** | **0** |
| Cobro → llega a los otros 14 aparatos (ms, p50 / p95 / p99) | 5 / 8 / 23 | 4 / 7 / 14 |
| Cambio de comanda → otros aparatos | 4 / 6 / 8 | 3 / 5 / 8 |
| Reserva en la web → la ve la app | 4 / 5 / 21 | 3 / 5 / 20 |
| Confirmación de la app → la web | 2 / 4 / 5 | 2 / 3 / 5 |
| Escritura confirmada por el servidor | 4,3 / 6,8 / 8,2 | 3,4 / 5,6 / 8,8 |
| Hidratación al abrir, `db` (ms, p50 / p95) | 85 / 358 | 271 / 822 |
| Hidratación al abrir, `ventas` (ms, p50 / p95) | 218 / 665 | 235 / 652 |
| **Datos que baja cada aparato al abrir** | **1.316 KB** (2.000 ventas) | **774 KB** (1.000 ventas) |
| Bytes que sube un cobro (venta + mesa + 4 comandas) | 1.431 B | 1.420 B |
| Memoria del proceso del banco | 1,1 GB | 1,9 GB (≈ 6,6 MB por conexión) |

**Plataforma compartida (3.000 negocios sembrados, REST, 200 peticiones/s durante 10 s):** 2,09 MB de datos en total (**0,7 KB por negocio**; límite 1.024 MB), 2.000 lecturas de `publicLookup`/`pagos` sin ningún error, **118 B por petición**, latencia p50 5 ms / p99 13 ms.

Lectura honesta: **a esta escala nada se rompe ni se degrada con el número de negocios** (de 6 a 16 los tiempos de propagación no crecen; sí crece algo el tiempo de hidratación cuando 240 aparatos arrancan a la vez, que es el emulador compartido). Lo que ocurre dentro de un negocio con 15 aparatos funciona y las reglas reales no estorban a ninguna operación del flujo (cobro, comanda, reserva web, confirmación). **No demuestra** nada sobre los límites de Firebase real; eso lo da el modelo.

## 5. Modelo para 3.000 licencias × 15 aparatos (`node tools/carga/modelo.mjs`)

Supuestos (editables, todos impresos): 20 clientes web a la vez por negocio en pico, 300 cobros/día, 2 aperturas de la app por aparato y día, 60 visitas web/día, 2 % de negocios con reglas antiguas. Medidos: 635 B por venta (app real), 1,4 KB por cobro, 230 KB de `db` (negocio sintético).

**Un negocio (su Firebase, Spark):**

| Ventas guardadas | Cómo se guardan | Sube cada cobro | Baja cada aparato al abrir | Descarga al mes | % de los 10 GB |
|---|---|---|---|---|---|
| 2.000 | una lista (antiguo) | 1,2 MB | 1,4 MB | ~150 GB | **1.500 %** (se acaba en 2 días) |
| 2.000 | una a una (nuevo) | 1,4 KB | 1,4 MB | 1,5 GB | 15 % |
| 20.000 | una lista (antiguo) | 12,4 MB | 12,3 MB | ~1.500 GB | **15.000 %** |
| 20.000 | una a una (nuevo) | 1,4 KB | 12,3 MB | 11 GB | **110 %** (se acaba en ~27 días) |

- **Conexiones por negocio:** 15 aparatos + 20 web = 35 de 100. Cada cliente que mira la web de reservas **ocupa una conexión del negocio** (oyente permanente de `info`): con 85 a la vez, ese negocio se llena y sale la pantalla «Estamos teniendo mucho movimiento».
- **Almacenado:** 20.000 ventas ≈ 12 MB de 1 GB: sobra.

**Plataforma compartida (3.000 negocios):**

- Datos: 2,1 MB de 1 GB. Lecturas REST de la guía: ~0,3 GB/mes de 10 GB. **Sin problema.**
- **Conexiones simultáneas (límite 100), el punto frágil:** por aperturas de la app (ley de Little: llegadas × 30 s de retención) ≈ **20** si solo el propietario consulta la plataforma al abrir; **48 / 85 / 160** si lo hace el 25 % / 50 % / 100 % de las aperturas. Y los negocios con **reglas antiguas** mantienen una conexión **permanente** por pestaña: **con solo el 1,7 % de los 3.000 negocios en esa situación (2 pestañas) se llena el límite por sí solo**; al 2 % supuesto, 120 + 20 = 140 de 100.

## 6. El cuello de botella más probable

Por orden de probabilidad de dar la cara primero:

1. **La descarga mensual de cada negocio (10 GB), por culpa de lo que baja cada aparato al ABRIR la app, multiplicado por 15 aparatos.** Es lo que antes se acaba, y no depende del número de licencias sino de cuántas ventas guarda cada negocio y cuántos aparatos tiene. Con 15 aparatos:
   - el modo antiguo («`sales` como una lista») es inviable con cualquier historial: cada cobro baja la lista entera a 14 aparatos (con 2.000 ventas, 150 GB/mes). **Está apagado por defecto en todo negocio ya existente** (`DB.business.ventasPorMes`, CLAUDE.md): hay que encenderlo.
   - **incluso con las ventas una a una**, el modelo da 110 % de la cuota a 20.000 ventas por la hidratación (12 MB × 15 aparatos × 2 aperturas al día). **Esta es la hipótesis nueva de esta prueba**, derivada de la lectura del código («el arranque sigue bajando `db/sales` entero», `js/ventas-nube.js`) y de lo que mide el banco (`kbPorAparato`: 1,3 MB con 2.000 ventas; crece linealmente). **No verificado en un negocio real**: hay que mirar la gráfica de descarga de un negocio con meses de ventas antes de darla por cierta.
   - Remedios sin coste por cliente: que el arranque en frío no baje el historial (solo lo reciente + diferencias; el aparato ya lo guarda en IndexedDB), archivado anual de ventas (ya existe el aviso), y encender `ventasPorMes` por defecto. Quien se pasa tiene la salida de Blaze, pero eso es **un pago del negocio** (no de GastroGoan).
2. **Las 100 conexiones de la plataforma** (§5): cuesta a GastroGoan, no al negocio, y se llena con una fracción pequeña de negocios con reglas antiguas (1,7 %) o si más aparatos de los previstos consultan la plataforma al abrir. Es lo que `PREVISION-DE-COSTES.md` ya señalaba: aquí queda cuantificado. Medir en producción: gráfica de conexiones de `plataforma-gastrogoan`.
3. **Las 100 conexiones de un negocio** si un viernes llegan ~85 comensales a la vez a la web de reservas de ese local. Poco probable salvo un local muy grande o un enlace viral.

Lo que **no** parece el cuello de botella: escrituras (1,4 KB por cobro; Firebase admite del orden de 1.000/s por base), latencia de propagación, datos de la plataforma (0,7 KB por negocio), lecturas REST de la guía (118 B por visita).

## 7. La escala completa (3.000 × 15 = 45.000 aparatos): cómo y por qué no tiene sentido hacerla de una pieza

- **No cabe en una máquina:** el banco gasta ≈ 6,6 MB por conexión simulada → 45.000 aparatos son ≈ 300 GB de RAM en un proceso Node. Y un único emulador (un proceso Java) no representa a 3.000 proyectos independientes de Google.
- **Se trocea, porque los negocios son independientes:** cada negocio es su propia base, así que la prueba válida es *«K negocios por máquina»* repetida. Ejemplo para 600 negocios (9.000 aparatos, ~60 GB de RAM): `bash tools/carga/run.sh --negocios 600 --aparatos 15 --web 3 --segundos 300 --ventas-previas 2000 --plataforma-negocios 0` en una máquina con 64 GB, y 5 máquinas para los 3.000 (con `CARGA_DB`/`CARGA_AUTH`/`CARGA_HUB`/`CARGA_LOG` distintos si comparten host). Lo que debe verse es que los resultados de §4 **no cambian** al sumar máquinas, que es la definición de «escala por negocio».
- **La plataforma sí es una sola base y es lo único que se prueba entera:** `--negocios 0 --plataforma-negocios 3000 --plataforma-rps 2000 --plataforma-segundos 60`. Para tener en cuenta: las visitas reales previstas son del orden de 4 lecturas/s en pico (3.000 negocios × 60 visitas/día, con caché de 10 min, 15 % en la hora punta), así que 200/s ya es ~50 veces el pico supuesto.
- **Lo que ninguna prueba local da:** el límite de conexiones y la cuota real de Spark, la latencia de Google, y el comportamiento de Firebase con 45.000 sockets. Eso solo se ve **en producción con vigilancia** (consola de Firebase de la plataforma → Uso → Conexiones; y la gráfica de descarga de unos cuantos negocios reales). Antes de vender a escala: apuntar esas dos gráficas en un viernes noche con los primeros 20-50 negocios (ya estaba en `PREVISION-DE-COSTES.md` §5).

## 8. Límites de esta prueba (sin adornos)

- El emulador no impone límites de conexión ni cuota: los «100» y los «10 GB» son del **modelo**, no medidos.
- El negocio sintético es más pequeño que uno real con años de datos (230 KB de `db`; hay negocios que superarán el MB); las ventas sintéticas pesan 555 B (la app real, 635 B).
- No hay navegadores: cada aparato es un cliente del SDK de Node, no la app. No cubre el coste de CPU de la app al recibir datos (medido aparte en `CLAUDE.md`: 2,8 s congelado con 20.000 ventas en modo antiguo).
- El tráfico es de Poisson con los parámetros que se indican; un viernes real puede tener rachas peores (cierres de mesa a la vez, 20 mesas pagando a las 23:30).
- La plataforma se carga solo con **lecturas REST**; las escrituras (canje de código, alta de cuenta, cambio de PIN) son raras y no se simulan. No se ha verificado cómo cuenta Firebase las peticiones REST frente al límite de conexiones.
