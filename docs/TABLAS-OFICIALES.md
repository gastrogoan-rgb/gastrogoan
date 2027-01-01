# Tablas oficiales por año: qué hay cargado y cómo cargar lo que falta

Todo lo que publica un boletín y cambia de año en año vive en **`js/tablas-oficiales.js`**, en un bloque por año (`2026`, `2027`…). Cada mes se calcula con las tablas de SU año, así que cargar un año nuevo no mueve ninguna cifra de los anteriores.

Aparte, porque ya iban por año: tipos del Impuesto de Sociedades (`TIPOS_IS`, `js/finance.js`) y escalas del IRPF (`js/motor-fiscal.js`).

**Regla: solo lo publicado.** Ni proyectos, ni borradores, ni «lo que dicen que saldrá». Lo que falta se queda en su último valor oficial y la pantalla dice cuál es y de qué año.

## Estado a 25/12/2026

> Las webs del BOE, la Agencia Tributaria y la Seguridad Social no se abren desde el taller: estas cifras se leyeron a través del buscador. **Conviene abrir una vez cada enlace del BOE y confirmarlas.** Se busca por el código en `https://www.boe.es/buscar/doc.php?id=<código>`.

| Dato de 2027 | Estado | Fuente |
|---|---|---|
| Salario mínimo: 1.286 €/mes × 14 | Cargado | RD 1013/2026 · BOE-A-2026-24189 |
| MEI: 1,00 % (0,83 empresa + 0,17 trabajador) | Cargado | DT 43.ª LGSS · BOE-A-2023-6967 |
| Cotización de solidaridad: 1,15 / 1,25 / 1,46 % (parte de la empresa) | Cargado. El total (1,38 / 1,50 / 1,75) es de ley; la parte de la empresa sale del reparto legal | DT 42.ª LGSS |
| Retención de las nóminas (rebaja de 1.033,58 €) | Cargado | RDL 38/2026 · BOE-A-2026-24120, y algoritmo de la AEAT |
| Módulos: mismas cuantías que 2026, reducción del 5 % | Cargado | Orden HAC/1161/2026 · BOE-A-2026-23174 |
| Modelo 130 al 19 % por debajo de 250.000 € | Cargado | RDL 43/2026 · BOE-A-2026-24701 |
| **Base máxima de cotización** (`baseMax`) | **Falta**: se usa 5.101,20 € | Orden de cotización 2027, sin publicar |
| **Bases mínimas por grupo** (`baseMin`) | **Falta**: se usan las de 2026 | La misma Orden |
| **Recargo de contratos de menos de 30 días** (`contratoCorto`) | **Falta**: se usa 33,62 € | La misma Orden |
| **Límite de retención con 2 o más hijos** (tercer valor de `retencion.limites`) | No leído en la fuente: se deja el de 2026. Comprobado que moverlo ±1.000 € no cambia ninguna retención | Algoritmo de retenciones 2027, web de la AEAT |
| **Escalas autonómicas del IRPF** | **Falta**: se usan las de 2025. La C. Valenciana ya tiene ley (Ley 5/2026 · BOE-A-2026-19331) y hay que leer sus 11 tramos; Madrid y Andalucía estaban en proyecto | Boletín de cada comunidad y BOE |

**2026 también cambió** (RDL 43/2026): gastos de difícil justificación al 10 % con tope de 3.000 € y reducción de módulos al 10 %. En los pagos fraccionados, solo desde el del 4.º trimestre.

**No se calcula** (lo dice la app): Ceuta (15 % en 2026), la modalidad del 130 por tipo medio y la exoneración del 130 para quien facturó menos de 85.000 € y recuperó todos los pagos fraccionados.

## Cómo cargar un dato

1. Abrir la norma en el BOE. Apuntar número, fecha y código BOE-A.
2. En `js/tablas-oficiales.js`, dentro de su año, rellenar la clave con la fuente en el comentario. En cuanto está, el aviso deja de nombrarla solo.
3. **Subir `rev` en uno** en ese año. Es lo que hace que las nóminas ya guardadas se recalculen al abrir la app; no toca los meses cerrados, ni los años anteriores, ni los porcentajes puestos a mano.
4. En `test/tablas-oficiales.mjs`, poner la cifra esperada **hecha a mano** y quitar el dato de la lista de pendientes.
5. Compilar y pasar `tablas-oficiales`, `ano-nuevo`, `modulos`, `fiscal-independiente`, `fiscal-motor`, `fiscal-rapido`, `fiscal-nomina-extras` y `ge-fijos-irpf`.
6. Actualizar la tabla de arriba y la lista de `docs/PENDIENTE-MAESTRO.md`.

Para un **año nuevo**: añadir su bloque con lo que ya esté publicado y dejar fuera lo demás.

## Cuándo mirar

- **Enero y febrero**: Orden de cotización (Ministerio de Seguridad Social, en el BOE). Suele tener efectos desde el 1 de enero aunque salga después.
- **Noviembre y diciembre**: Orden de módulos, salario mínimo, algoritmo de retenciones y leyes de acompañamiento de las comunidades autónomas.
- **Octubre y noviembre**: la relación de fiestas laborales del año siguiente (Dirección General de Trabajo, en el BOE).

## Festivos (`FESTIVOS_OFICIALES`, al final de `js/tablas-oficiales.js`)

Cargados **2026** (BOE-A-2025-21667) y **2027** (BOE-A-2026-21254): los nacionales y los de cada comunidad. De ahí salen las horas en festivo de los informes de personal.

1. Abrir la Resolución en el BOE y leer **la tabla en el PDF**, no el texto copiado: al copiarlo se pierden las columnas y una fiesta acaba en la comunidad de al lado.
2. Añadir el año con su código. `en:'*'` es para todas; si no, la lista de territorios. `op` marca las que solo valen en una isla o en Ceuta y Melilla: salen apagadas.
3. Contar: cada comunidad tiene que sumar **12** (Canarias, 11 y la de su isla). Las dos fiestas del municipio no vienen en el BOE: las añade cada negocio.
4. Poner el año en `test/informes-personal.mjs` y pasarla.

Si un año no está cargado, la app solo cuenta los festivos que el negocio haya puesto a mano, y lo avisa.
