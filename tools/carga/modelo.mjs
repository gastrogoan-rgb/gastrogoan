#!/usr/bin/env node
// MODELO DE CARGA (GG-121): «¿aguanta 3.000 licencias con 15 usuarios activos cada una?». Aritmética pura, sin red ni emulador.
// Uso:  node tools/carga/modelo.mjs [--licencias 3000] [--usuarios 15] [--web 20] [--ventas 20000] [--json]
// Cada supuesto es un parámetro y se imprime: lo que no está medido va marcado «SUPUESTO». Las cifras medidas salen del código (CLAUDE.md) o de
// tools/carga/carga.mjs sobre el emulador (docs/PRUEBA-DE-CARGA.md). Los límites de Firebase Spark son los de docs/PREVISION-DE-COSTES.md.
const P = {
  licencias: 3000,
  usuarios: 15,                 // aparatos de la app abiertos a la vez por negocio (cada uno = 1 conexión Realtime Database)
  web: 20,                      // SUPUESTO: clientes de la web pública con la página abierta a la vez en la hora punta de UN negocio (cada uno = 1 conexión)
  pctPico: 0.6,                 // SUPUESTO: fracción de negocios en hora punta a la vez (viernes noche)
  ticketsHoraPico: 120,         // SUPUESTO: cobros/hora de un negocio en pico (2 por minuto)
  ticketsDia: 300,              // SUPUESTO
  reservasHoraPico: 12,
  ventas: 20000,                // ventas guardadas en la nube del negocio (≈7 meses a 100/día; CLAUDE.md)
  bytesVenta: 635,              // MEDIDO en una app real (CLAUDE.md): 12,7 MB / 20.000 ventas (la venta sintética del emulador pesa 555 B)
  bytesCobro: 1441,             // MEDIDO en el emulador: bytes que sube un cobro (venta + mesa + 4 cambios de comanda), tools/carga
  dbKB: 230,                    // MEDIDO en el emulador con el negocio sintético de carga.mjs (recetas, ingredientes, clientes, cartas…); uno real puede ser más
  aperturasDia: 2,              // SUPUESTO: veces al día que cada aparato abre la app (arranque en frío)
  hidrataHistorial: true,       // la app baja TODO `ventas` (y `db`) en cada arranque en frío: lectura del código (js/ventas-nube.js: «el arranque sigue bajando…»). Verificar con kbPorAparato
  visitasWebDia: 60,            // SUPUESTO: visitas/día a la web de reservas de un negocio
  bytesLookup: 118,             // MEDIDO en el emulador: una lectura REST de publicLookup
  cacheWebMin: 10,              // la web cachea 10 min la guía de la plataforma (test/web-cache-plataforma.mjs)
  aperturasPropietarioDia: 2,   // SUPUESTO: aperturas del propietario/día por negocio que consultan la plataforma (vigencia de la cuenta)
  fraccionAperturasUsanPlataforma: 1 / 15,   // SUPUESTO: solo el propietario (1 de 15 aparatos) toca la plataforma al abrir
  pctReglasAntiguas: 0.02,      // SUPUESTO: negocios con reglas viejas = oyente PERMANENTE a la plataforma (js/core.js marcarPlataformaEnUsoPermanente)
  pestanasReglasAntiguas: 2,
  retencionPlataformaSeg: 30,   // PLATAFORMA_ESPERA_ANTES_DE_SOLTAR
  pctAperturasEnHoraPico: 0.2,  // SUPUESTO: parte de las aperturas del día que cae en la hora más cargada
};
const L = { conexiones: 100, descargaMesGB: 10, almacenGB: 1 };   // Spark
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, ''); if (k in P) { P[k] = typeof P[k] === 'boolean' ? args[++i] !== 'false' : Number(args[++i]); } }
const kb = b => b / 1024, mb = b => b / 1048576, gb = b => b / 1073741824;
const f = (n, d = 1) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: d });

/* ── 1. UN negocio (su propia Firebase) ── */
function negocio(ventas, ventasPorMes) {
  const conex = P.usuarios + P.web;
  const hidrataB = P.dbKB * 1024 + (P.hidrataHistorial ? ventas * P.bytesVenta : 0);
  const aperturasDia = P.usuarios * P.aperturasDia;
  // Descarga: (a) hidratación en cada arranque en frío; (b) cada cobro lo reciben los OTROS aparatos.
  const cobroSube = ventasPorMes ? P.bytesCobro : P.bytesCobro + ventas * P.bytesVenta;                // modo antiguo: se sube el bloque `sales` ENTERO
  const cobroBaja = ventasPorMes ? P.bytesCobro : ventas * P.bytesVenta;                                 // y lo reciben entero los demás
  const bajaDia = aperturasDia * hidrataB + P.ticketsDia * cobroBaja * (P.usuarios - 1) + P.visitasWebDia * 12 * 1024;   // las visitas web bajan la «info» (~12 KB)
  return { conex, margenConex: L.conexiones - conex, hidrataMB: mb(hidrataB), subeCobroKB: kb(cobroSube), bajaDiaMB: mb(bajaDia), bajaMesGB: gb(bajaDia * 30),
    pctCuota: gb(bajaDia * 30) / L.descargaMesGB * 100, almacenMB: mb(ventas * P.bytesVenta + P.dbKB * 1024), diasHastaCuota: gb(bajaDia) > 0 ? L.descargaMesGB / gb(bajaDia) : Infinity };
}

/* ── 2. La PLATAFORMA compartida (lo único que suma entre negocios) ── */
function plataforma() {
  const N = P.licencias;
  const kbPorNegocio = 0.7;                                                   // MEDIDO: 2,09 MB sembrados con 3.000 negocios (tools/carga)
  const datosMB = N * kbPorNegocio / 1024;
  const visitas = N * P.visitasWebDia;
  const lecturasDia = visitas * (P.cacheWebMin >= 10 ? 0.5 : 1);               // SUPUESTO: la caché de 10 min evita la mitad de las lecturas
  const descargaMesGB = gb(lecturasDia * P.bytesLookup * 30);
  const aperturasDia = N * P.aperturasPropietarioDia + N * P.usuarios * P.aperturasDia * P.fraccionAperturasUsanPlataforma;
  const llegadasSeg = aperturasDia * P.pctAperturasEnHoraPico / 3600;
  const conexAbiertas = llegadasSeg * P.retencionPlataformaSeg;                 // ley de Little: llegadas × duración
  const permanentes = N * P.pctReglasAntiguas * P.pestanasReglasAntiguas;
  return { datosMB, descargaMesGB, aperturasDia, conexAbiertas, permanentes, conexTotal: conexAbiertas + permanentes,
    pctNegociosAntiguosQueSaturan: L.conexiones / (N * P.pestanasReglasAntiguas) * 100 };
}

const R = { parametros: P, negocio: { sinVentasPorMes: negocio(P.ventas, false), conVentasPorMes: negocio(P.ventas, true), conVentasPorMes_2000: negocio(2000, true), sinVentasPorMes_2000: negocio(2000, false) }, plataforma: plataforma() };
// Sensibilidad de las conexiones de la plataforma: qué pasa si TODAS las aperturas de todos los aparatos la consultan.
R.sensibilidad = [1 / 15, 0.25, 0.5, 1].map(fr => { const s = { ...P, fraccionAperturasUsanPlataforma: fr }; const ap = P.licencias * P.aperturasPropietarioDia + P.licencias * P.usuarios * P.aperturasDia * fr; return { fraccion: fr, conexAbiertas: ap * P.pctAperturasEnHoraPico / 3600 * P.retencionPlataformaSeg }; });
if (process.argv.includes('--json')) { console.log(JSON.stringify(R, null, 2)); process.exit(0); }

const n = R.negocio, pl = R.plataforma;
console.log(`MODELO · ${f(P.licencias, 0)} licencias × ${P.usuarios} aparatos activos · hora punta en el ${f(P.pctPico * 100, 0)} % de negocios\n`);
console.log('— UN negocio (su propia Firebase, plan Spark: 100 conexiones, 10 GB/mes de descarga, 1 GB) —');
console.log(`  conexiones en hora punta: ${P.usuarios} aparatos + ${P.web} clientes web = ${n.sinVentasPorMes.conex} de ${L.conexiones}  (margen ${n.sinVentasPorMes.margenConex}; con ${L.conexiones - P.usuarios} clientes web a la vez se agota)`);
console.log('  ventas guardadas      modo            subida/cobro  hidratación/apertura  descarga/día   descarga/mes   % de 10 GB   días hasta la cuota');
for (const [ventas, k] of [[2000, 'sinVentasPorMes_2000'], [2000, 'conVentasPorMes_2000'], [P.ventas, 'sinVentasPorMes'], [P.ventas, 'conVentasPorMes']]) {
  const x = n[k];
  console.log(`  ${String(f(ventas, 0)).padStart(8)}   ${(k.startsWith('sin') ? 'una lista (antiguo)' : 'una a una (nuevo)').padEnd(19)} ${(f(x.subeCobroKB) + ' KB').padStart(11)}  ${(f(x.hidrataMB) + ' MB').padStart(18)}  ${(f(x.bajaDiaMB, 0) + ' MB').padStart(12)}  ${(f(x.bajaMesGB) + ' GB').padStart(12)}  ${(f(x.pctCuota, 0) + ' %').padStart(10)}  ${f(x.diasHastaCuota, 1).padStart(10)}`);
}
console.log('\n— PLATAFORMA compartida (plataforma-gastrogoan; la paga GastroGoan) —');
console.log(`  datos: ${f(pl.datosMB, 1)} MB de 1.024 MB · lecturas REST de la guía: ${f(pl.descargaMesGB, 2)} GB/mes de 10 GB`);
console.log(`  conexiones simultáneas por aperturas de la app (Little, ${P.retencionPlataformaSeg} s de retención): ${f(pl.conexAbiertas, 0)}  +  permanentes por negocios con reglas antiguas (${f(P.pctReglasAntiguas * 100, 0)} %): ${f(pl.permanentes, 0)}  =  ${f(pl.conexTotal, 0)} de ${L.conexiones}`);
console.log(`  con solo el ${f(pl.pctNegociosAntiguosQueSaturan, 1)} % de los negocios en reglas antiguas (${P.pestanasReglasAntiguas} pestañas) se llena el límite por sí solo`);
console.log('  sensibilidad (¿qué fracción de las aperturas consulta la plataforma?): ' + R.sensibilidad.map(s => `${f(s.fraccion * 100, 0)} % → ${f(s.conexAbiertas, 0)} conexiones`).join(' · '));
