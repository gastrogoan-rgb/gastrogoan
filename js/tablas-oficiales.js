/* ============================================================
   TABLAS OFICIALES POR AÑO (25/12/2026)
   ============================================================
   TODO lo que publica un boletín y cambia de año en año vive AQUÍ: salario mínimo, cotizaciones, retención de las nóminas, módulos, difícil justificación y
   pago fraccionado. Cada mes se calcula con las tablas de SU año: los de 2026 no cambian de cifra al llegar enero.

   ⚠️ Regla de la casa: solo se carga lo PUBLICADO (o lo que fija una ley ya en vigor), con su fuente. Nada proyectado ni «lo que dicen que va a salir».
   Un dato que no está en su año usa el último publicado, y la pantalla lo nombra (`avisoTablasTxt`).
   Cómo cargar lo que falte: docs/TABLAS-OFICIALES.md. Prueba: test/tablas-oficiales.mjs (cifras hechas a mano).
   Los tipos del Impuesto de Sociedades (TIPOS_IS, js/finance.js) y las escalas del IRPF (js/motor-fiscal.js) ya iban por año y siguen allí.

   Consultado el 25/12/2026 a través del buscador (boe.es, agenciatributaria.gob.es y seg-social.es no se abren desde el taller): antes de fiarse de una
   cifra nueva, abrir el enlace del BOE. */

/* Módulos: rendimiento anual por unidad (IRPF) y cuota devengada anual por unidad (IVA simplificado): dos tablas DISTINTAS aunque compartan los módulos.
   Orden HAC/1425/2025 (BOE-A-2025-25272), contrastada con el texto del BOE. La Orden HAC/1161/2026 (BOE 5/11/2026, BOE-A-2026-23174) mantiene para 2027 las
   mismas cuantías: por eso los dos años apuntan a la misma tabla. */
const MODULOS_2026 = {
  '671.4': { nombre:'Restaurantes de dos tenedores',
    irpf:{asalariado:3709.88, noAsalariado:17434.55, kw:201.55, mesa:585.77, maqA:1077.06, maqB:3810.65},
    iva:{empleado:2993.81, kw:150.57, mesa:168.29, maqA:239.15, maqB:841.46}, excesoIrpf:51617.08, cuotaMinimaIvaPct:13, ingresoPct:4 },
  '671.5': { nombre:'Restaurantes de un tenedor',
    irpf:{asalariado:3602.80, noAsalariado:16174.82, kw:125.97, mesa:220.45, maqA:1077.06, maqB:3810.65},
    iva:{empleado:2400.36, kw:70.86, mesa:124.00, maqA:239.15, maqB:841.46}, excesoIrpf:38081.38, cuotaMinimaIvaPct:20, ingresoPct:6 },
  '672': { nombre:'Cafeterías',
    irpf:{asalariado:1448.68, noAsalariado:13743.56, kw:478.69, mesa:377.92, maqA:957.39, maqB:3747.67},
    iva:{empleado:2356.07, kw:124.00, mesa:70.86, maqA:221.43, maqB:832.60}, excesoIrpf:39070.26, cuotaMinimaIvaPct:13, ingresoPct:4 },
  '673.1': { nombre:'Cafés y bares de categoría especial',
    irpf:{asalariado:4056.30, noAsalariado:15538.66, kw:321.23, mesa:233.04, barra:371.62, maqA:957.39, maqB:2903.66},
    iva:{empleado:3294.97, kw:69.09, mesa:60.23, barra:77.95, maqA:221.43, maqB:655.45}, excesoIrpf:30586.03, cuotaMinimaIvaPct:6, ingresoPct:2 },
  '673.2': { nombre:'Otros cafés y bares',
    irpf:{asalariado:1643.93, noAsalariado:11413.08, kw:94.48, mesa:119.67, barra:163.76, maqA:806.23, maqB:2947.75},
    iva:{empleado:2577.52, kw:47.83, mesa:56.69, barra:62.89, maqA:177.15, maqB:655.45}, excesoIrpf:19084.78, cuotaMinimaIvaPct:6, ingresoPct:2 },
  '676': { nombre:'Chocolaterías, heladerías y horchaterías',
    irpf:{asalariado:2418.67, noAsalariado:20016.97, kw:541.68, mesa:220.45, maqA:806.23, maqB:0},
    iva:{empleado:3817.55, kw:141.72, mesa:46.05, maqA:177.15, maqB:0}, excesoIrpf:25528.25, cuotaMinimaIvaPct:20, ingresoPct:6 },
};

const TABLAS_OFICIALES = {
  2026: {
    smiMes: 1221,        // € al mes en 14 pagas, jornada completa. El convenio provincial suele estar por encima: esto solo avisa del suelo legal.
    // Tipos sobre la base (Orden PJC/297/2026). Empresa: contingencias comunes 23,60 + desempleo (5,50 indefinido / 6,70 temporal) + FOGASA 0,20 + FP 0,60 +
    // MEI 0,75 + accidentes de hostelería (CNAE 56: 0,80 IT + 0,70 IMS). Trabajador: 4,70 + desempleo (1,55 / 1,60) + FP 0,10 + MEI 0,15.
    ssTipos: {indefinido: {empresa: 32.15, trabajador: 6.50}, temporal: {empresa: 33.35, trabajador: 6.55}},
    // Orden PJC/297/2026: techo y suelo de la base (€/mes; el suelo, por grupo de cotización y proporcional a la jornada).
    baseMax: 5101.20,
    baseMin: {1: 1989.30, 2: 1649.70, 3: 1435.20, resto: 1424.40},
    // Cotización de solidaridad (art. 19 bis LGSS), parte de la EMPRESA: hasta un 10 % por encima del techo, hasta un 50 % y el resto (total 1,15 / 1,25 / 1,46 %).
    solidaridad: [[0.10, 0.96], [0.50, 1.04], [Infinity, 1.22]],
    contratoCorto: 33.62,   // € más por cada contrato de menos de 30 días al terminar (art. 151 LGSS)
    // Retención de las nóminas: algoritmo de la AEAT de 2026 (versión del 10/09/2026). Límite sin retención en situación 3, con 0 / 1 / 2 o más hijos.
    retencion: {limites: [15876, 16342, 16867], minoracion: null},
    modulos: MODULOS_2026,
    // RDL 43/2026, de 24 de noviembre (BOE 25/11/2026, BOE-A-2026-24701; AEAT, BOLINFORM_RDL_43_2026): SOLO en 2026 la reducción general de módulos sube del 5 al
    // 10 %. En los pagos fraccionados se tiene en cuenta desde el del 4.º trimestre (`pagos: 0.05` es lo que valía en los tres primeros, ya presentados).
    modulosReduccion: {anual: 0.10, pagos: 0.05},
  },
  2027: {
    rev: 1,              // súbelo en uno cada vez que se cargue otro dato de 2027: las nóminas ya guardadas se vuelven a calcular (GE.nominasAlDia)
    smiMes: 1286,        // RD 1013/2026, de 18 de noviembre (BOE 19/11/2026, BOE-A-2026-24189): 18.004 € al año.
    // Cambia el MEI: 1,00 % en 2027 (0,83 empresa + 0,17 trabajador; era 0,75 + 0,15), que ya fija la disp. trans. 43.ª de la LGSS (RDL 2/2023, BOE-A-2023-6967).
    // El resto de tipos sigue vigente: el RDL 46/2026 (BOE 16/12/2026, BOE-A-2026-26373) prorroga las normas de cotización hasta que salga la Orden de 2027.
    ssTipos: {indefinido: {empresa: 32.23, trabajador: 6.52}, temporal: {empresa: 33.43, trabajador: 6.57}},
    // Solidaridad de 2027: 1,38 / 1,50 / 1,75 % (disp. trans. 42.ª LGSS), repartida como las contingencias comunes (23,60 de 28,30 la empresa).
    solidaridad: [[0.10, 1.15], [0.50, 1.25], [Infinity, 1.46]],
    // RDL 38/2026, de 17 de noviembre (BOE 18/11/2026, BOE-A-2026-24120), nuevo art. 85.3 RIRPF: la cuota baja 1.033,58 € hasta 18.004 € de sueldo, y 0,20 € menos por
    // euro de más hasta desaparecer. Los límites de 0 y 1 hijo son los del algoritmo de la AEAT de 2027; el de 2 o más no se ha podido leer, pero con esta rebaja
    // no decide ninguna retención (comprobado en test/tablas-oficiales.mjs moviéndolo 1.000 € arriba y abajo).
    retencion: {limites: [15876, 16342, 16867], minoracion: {importe: 1033.58, hasta: 18004, baja: 0.20}},
    modulos: MODULOS_2026,                              // Orden HAC/1161/2026: mismas cuantías
    modulosReduccion: {anual: 0.05, pagos: 0.05},       // Orden HAC/1161/2026: vuelve el 5 %
    // ⏳ SIN PUBLICAR a 25/12/2026 (Orden de cotización de 2027): baseMax, baseMin y contratoCorto. Hay un proyecto con cifras, pero un proyecto no es una norma.
  },
};

// Qué es cada dato anual, para nombrarlo en pantalla. `grupo` dice en qué pantallas pesa.
const TABLAS_DATOS = {
  smiMes:        {grupo: 'nomina',  txt: () => gl({es:'el salario mínimo', ca:'el salari mínim', en:'the minimum wage'})},
  ssTipos:       {grupo: 'nomina',  txt: () => gl({es:'los porcentajes de cotización', ca:'els percentatges de cotització', en:'the contribution rates'})},
  baseMax:       {grupo: 'nomina',  txt: () => gl({es:'la base máxima de cotización', ca:'la base màxima de cotització', en:'the maximum contribution base'})},
  baseMin:       {grupo: 'nomina',  txt: () => gl({es:'las bases mínimas de cada grupo', ca:'les bases mínimes de cada grup', en:'the minimum bases for each group'})},
  solidaridad:   {grupo: 'nomina',  txt: () => gl({es:'la cotización de solidaridad', ca:'la cotització de solidaritat', en:'the solidarity contribution'})},
  contratoCorto: {grupo: 'nomina',  txt: () => gl({es:'el recargo de los contratos de menos de 30 días', ca:'el recàrrec dels contractes de menys de 30 dies', en:'the surcharge on contracts under 30 days'})},
  retencion:     {grupo: 'nomina',  txt: () => gl({es:'la retención de IRPF de las nóminas', ca:'la retenció d\'IRPF de les nòmines', en:'the payroll income-tax withholding'})},
  modulos:       {grupo: 'modulos', txt: () => gl({es:'las cuantías de los módulos', ca:'les quanties dels mòduls', en:'the module amounts'})},
  modulosReduccion: {grupo: 'modulos', txt: () => gl({es:'la reducción general de módulos', ca:'la reducció general de mòduls', en:'the general module reduction'})},
};

// Un dato en un año: {v: el valor, de: el año del que sale}. Si ese año no lo tiene, el último publicado antes (y para años anteriores a la primera tabla, la primera).
function tablaOficial(dato, año){
  const a = parseInt(año) || new Date().getFullYear();
  let de = null;
  Object.keys(TABLAS_OFICIALES).map(Number).sort((x, y) => x - y).forEach(y => { if(TABLAS_OFICIALES[y][dato] !== undefined && (de === null || y <= a)) de = y; });
  return {v: TABLAS_OFICIALES[de][dato], de};
}
// Los datos de un grupo ('nomina' | 'modulos') que en ese año siguen siendo de otro anterior.
function tablasPendientes(grupo, año){
  const a = parseInt(año) || new Date().getFullYear();
  return Object.keys(TABLAS_DATOS).filter(d => TABLAS_DATOS[d].grupo === grupo && tablaOficial(d, a).de < a);
}
function tablasLista(arr){ return arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + gl({es:' y ', ca:' i ', en:' and '}) + arr[arr.length - 1]; }
/* Lo que ve el usuario: '' si todo es de su año; si no, QUÉ dato exacto sigue siendo del año anterior (antes decía «las cotizaciones y el salario mínimo de 2026»,
   aunque el salario mínimo ya se supiera). */
function avisoTablasTxt(grupo, año){
  const a = parseInt(año) || new Date().getFullYear(), faltan = tablasPendientes(grupo, a);
  if(!faltan.length) return '';
  const total = Object.keys(TABLAS_DATOS).filter(d => TABLAS_DATOS[d].grupo === grupo).length;
  const porAño = {}; faltan.forEach(d => { const de = tablaOficial(d, a).de; (porAño[de] = porAño[de] || []).push(TABLAS_DATOS[d].txt()); });
  const lista = Object.keys(porAño).map(de => tablasLista(porAño[de]) + ' (' + gl({es:'de ', ca:'de ', en:'from '}) + de + ')').join('; ');
  return gl({es:`Aún no se ha publicado o no está en la app, para ${a}: ${lista}. `, ca:`Encara no s'ha publicat o no és a l'app, per a ${a}: ${lista}. `, en:`Not published yet, or not in the app, for ${a}: ${lista}. `})
    + (faltan.length < total ? gl({es:`El resto ya es de ${a}. `, ca:`La resta ja és de ${a}. `, en:`The rest is already for ${a}. `}) : '')
    + gl({es:'Confírmalo con tu gestoría.', ca:'Confirma-ho amb la teva gestoria.', en:'Check it with your accountant.'});
}

/* ---------- Reglas del IRPF que cambian con el ejercicio ---------- */
/* Provisiones y gastos de difícil justificación (estimación directa SIMPLIFICADA, art. 30.2.4.ª RIRPF): 5 % del rendimiento neto positivo con tope de 2.000 €.
     · 2023: 7 % (disp. adic. 56.ª LIRPF; Manual práctico de Renta 2023), mismo tope.
     · 2026: 10 % con tope de 3.000 € (RDL 43/2026, BOE-A-2026-24701). En los pagos fraccionados, solo «para cuantificar […] el correspondiente al cuarto
       trimestre de 2026»: los tres primeros se presentaron con el 5 % y así se quedan. En 2027 vuelve el 5 % / 2.000 €.
     · Ceuta: 15 % en 2026 según la AEAT; la app no lo distingue de Melilla (lo dice la regla IRPF-DIFICIL-10). */
function irpfDificil(año, trimestre){
  if(año === 2023) return {pct: 0.07, tope: 2000};
  if(año === 2026 && (trimestre == null || trimestre === 3)) return {pct: 0.10, tope: 3000};
  return {pct: 0.05, tope: 2000};
}
/* Modelo 130 (art. 110 RIRPF): 20 %. Desde 2027, 19 % si la cifra de negocios fue inferior a 250.000 € en «el último período impositivo cuyo plazo de presentación
   de declaración hubiera finalizado con anterioridad al inicio del plazo del primer pago fraccionado del año» (RDL 43/2026; AEAT): para 2027, el ejercicio 2025. También
   19 % si aquel año no había actividad. Sin saber la cifra, 20 % (apartar de más es mejor que quedarse corto) y se dice qué falta. */
const PF130_REDUCIDO = {desde: 2027, pct: 0.19, limite: 250000, sinObligacion: 85000};
function pf130Tipo(año){
  if(año < PF130_REDUCIDO.desde) return {pct: 0.20, ref: null, ventas: null, porque: ''};
  const ref = año - 2, b = DB.business || {}, r = (pct, porque, ventas) => ({pct, ref, ventas: ventas == null ? null : ventas, porque});
  const escrito = parseFloat((b.ventasPorAnio || {})[ref]);
  if(escrito >= 0) return r(escrito < PF130_REDUCIDO.limite ? PF130_REDUCIDO.pct : 0.20, 'escrito', escrito);
  const alta = parseInt(b.anyo);
  if(alta > ref) return r(PF130_REDUCIDO.pct, 'nuevo', 0);
  let suma = 0, meses = 0;
  for(let m = 0; m < 12; m++){ const v = geFacturacionNetaMes(ref, m); if(v > 0){ suma += v; meses++; } }
  if(meses){ const anual = suma / meses * 12; return r(anual < PF130_REDUCIDO.limite ? PF130_REDUCIDO.pct : 0.20, 'app', anual); }
  return r(0.20, 'sin', null);
}
function pf130Porque(año){
  const x = pf130Tipo(año); if(!x.porque) return '';
  const eur = n => fmtDecimales(n, 0, 0) + '\u00A0€', lim = eur(PF130_REDUCIDO.limite), v = x.ventas != null ? eur(x.ventas) : '', y = x.ref;
  if(x.porque === 'sin') return gl({es:`Al 20 % porque no sé cuánto facturaste en ${y}: si fue menos de ${lim}, es el 19 %. Apúntalo en Mi Negocio.`, ca:`Al 20 % perquè no sé quant vas facturar el ${y}: si va ser menys de ${lim}, és el 19 %. Apunta-ho a El Meu Negoci.`, en:`At 20 % because the ${y} sales are unknown: under ${lim} it is 19 %. Enter them in My Business.`});
  if(x.porque === 'nuevo') return gl({es:`Al 19 %: en ${y} el negocio aún no había empezado.`, ca:`Al 19 %: el ${y} el negoci encara no havia començat.`, en:`At 19 %: the business had not started in ${y}.`});
  const base = x.pct < 0.20 ? gl({es:`Al 19 %: en ${y} facturaste ${v}, menos de ${lim}.`, ca:`Al 19 %: el ${y} vas facturar ${v}, menys de ${lim}.`, en:`At 19 %: ${y} sales were ${v}, under ${lim}.`})
    : gl({es:`Al 20 %: en ${y} facturaste ${v}, que llega a ${lim}.`, ca:`Al 20 %: el ${y} vas facturar ${v}, que arriba a ${lim}.`, en:`At 20 %: ${y} sales were ${v}, which reaches ${lim}.`});
  return base + (x.ventas < PF130_REDUCIDO.sinObligacion ? ' ' + gl({es:`Si además Hacienda te devolvió todos los pagos fraccionados de ${y}, ya no tienes que presentarlo: pregúntaselo a tu gestoría.`, ca:`Si a més Hisenda et va tornar tots els pagaments fraccionats del ${y}, ja no l'has de presentar: pregunta-ho a la teva gestoria.`, en:`If the tax office also refunded all your ${y} instalments, you no longer have to file it: ask your accountant.`}) : '');
}
