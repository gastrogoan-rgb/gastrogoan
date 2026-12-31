// Plan 360 y mantenimiento, separados (6/10): el servicio activo de cada
// cliente y la agenda del coach. Funciones del panel, sin navegador.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

let ok = 0, fallos = 0;
function caso(nombre, fn){
  try{ fn(); ok++; console.log('✅ ' + nombre); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ' + (e.message || e)); }
}
const html = fs.readFileSync(new URL('../admin-panel/plan360.html', import.meta.url), 'utf8');
const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const trozo = (ini, fin) => js.slice(js.indexOf(ini), js.indexOf(fin, js.indexOf(ini)));
const ctx = {console, Date, remoteBiz: null};
vm.createContext(ctx);
vm.runInContext([
  trozo('function p360TotalDias', 'function plan360DateForDay'),
  trozo('function kpiClaveMes', '\nfunction', ),
  trozo('function kpiNombreMes', '\nfunction'),
  trozo('function mantLunesDelMes', '\nfunction'),
  trozo('function mantFechaItem', '\nfunction'),
  trozo('const P360_FASES', 'function p360CambiarFase'),
  trozo('function p360Fecha(', 'async function renderMiSemana'),
  trozo('function p360CuotaSinCobrar', '\n/*'),   // definida DESPUÉS de renderMiSemana (la agenda y las alertas la comparten)
  trozo('function mantContratoFirmado', '\nfunction'),   // la agenda avisa si el mantenimiento está activo sin su acuerdo firmado
  trozo('function stableJson', '\nfunction'),
  trozo('const MANT_NIVELES', 'function saveRemoteBiz'),
  'const MANT_CUOTA = 75;',
  'this.mantDiferencias = mantDiferencias;',
  'this.p360TotalDias = p360TotalDias; this.p360FechaDiaPrograma = p360FechaDiaPrograma; this.p360DiaDelPrograma = p360DiaDelPrograma;',
  'this.p360Fase = p360Fase; this.p360EventosDia = p360EventosDia; this.p360Fecha = p360Fecha;',
].join('\n'), ctx);
const hace = n => { const d = new Date(); d.setDate(d.getDate() - n); return ctx.p360Fecha(d); };
const hoy = ctx.p360Fecha(new Date());

caso('Día 10 del programa: Plan 360', () => assert.equal(ctx.p360Fase({plan360StartDate: hace(9)}), '360'));
caso('Acepta el mantenimiento: Mantenimiento', () => assert.equal(ctx.p360Fase({plan360StartDate: hace(30), plan360Cierre: {mantenimiento: {respuesta: 'acepta'}}}), 'mant'));
caso('Se lo piensa al acabar el programa', () => assert.equal(ctx.p360Fase({plan360StartDate: hace(34), plan360Cierre: {mantenimiento: {respuesta: 'piensa'}}}), 'piensa'));
caso('Terminado sin respuesta: sin servicio', () => assert.equal(ctx.p360Fase({plan360StartDate: hace(40)}), 'fin'));
caso('«Plan 360» fijado a mano deja de valer al terminar el programa', () => assert.equal(ctx.p360Fase({plan360StartDate: hace(40), plan360Servicio: {fase: '360', cambiado: 1}}), 'fin'));
caso('Si el negocio contesta DESPUÉS de fijarlo el coach, manda su respuesta', () =>
  assert.equal(ctx.p360Fase({plan360StartDate: hace(30), plan360Servicio: {fase: 'fin', cambiado: 1}, plan360Cierre: {mantenimiento: {respuesta: 'acepta', respondidoEn: 2}}}), 'mant'));
const prog = n => Array.from({length: n}, (_, i) => ({day: i + 1, phase: i < 2 ? 'presencial' : 'trabajo'}));
caso('El programa nuevo dura 30 días y uno antiguo de 28 acaba en 28', () => {
  assert.equal(ctx.p360TotalDias({}), 30); assert.equal(ctx.p360TotalDias({plan360Program: prog(30)}), 30); assert.equal(ctx.p360TotalDias({plan360Program: prog(28)}), 28);
  assert.equal(ctx.p360Fase({plan360StartDate: hace(27), plan360Program: prog(28)}), '360');
  assert.equal(ctx.p360Fase({plan360StartDate: hace(28), plan360Program: prog(28)}), 'fin');
  assert.equal(ctx.p360Fase({plan360StartDate: hace(32), plan360Program: prog(30)}), 'fin');
});
caso('Día 1 en viernes: el Día 2 es el lunes, en la fecha y en la cuenta de días', () => {
  const vie = {plan360StartDate: '2027-01-15', plan360Program: prog(30)}, jue = {plan360StartDate: '2027-01-14', plan360Program: prog(30)}, viejo = {plan360StartDate: '2027-01-15', plan360Program: prog(28)};
  assert.deepEqual([1, 2, 3, 30].map(d => ctx.p360FechaDiaPrograma(vie, d)), ['2027-01-15', '2027-01-18', '2027-01-19', '2027-02-15']);
  assert.deepEqual([1, 2, 30].map(d => ctx.p360FechaDiaPrograma(jue, d)), ['2027-01-14', '2027-01-15', '2027-02-12']);
  assert.equal(ctx.p360FechaDiaPrograma(viejo, 2), '2027-01-16', 'un programa antiguo no cambia de fechas');
  assert.deepEqual(['2027-01-15', '2027-01-16', '2027-01-17', '2027-01-18', '2027-02-15'].map(h => ctx.p360DiaDelPrograma(vie, h)), [1, 1, 1, 2, 30]);
  assert.equal(ctx.p360DiaDelPrograma({plan360StartDate: '2027-03-22', plan360Program: prog(30)}, '2027-03-29'), 8, 'el cambio de hora de marzo restaba un día');
});
caso('Un día vacío en el programa no tumba la agenda', () => {
  const ev = ctx.p360EventosDia({fase: '360', hoyStr: hoy, biz: {plan360StartDate: hoy, plan360Program: [null, {day: 1, phase: 'presencial'}]}}, hoy);
  assert.ok(ev.some(e => /presencial/.test(e.t)));
});
caso('«Volver a hablar» vencido sale hoy en rojo', () => {
  const ev = ctx.p360EventosDia({fase: 'piensa', hoyStr: hoy, biz: {plan360Cierre: {mantenimiento: {respuesta: 'piensa', volverAHablarFecha: hace(5)}}}}, hoy);
  assert.ok(ev.some(e => e.alerta && /Vencido/.test(e.t)));
});
caso('Mantenimiento sin el mes preparado: aviso hoy', () => {
  const ev = ctx.p360EventosDia({fase: 'mant', hoyStr: hoy, biz: {plan360Mant: {meses: {}}}}, hoy);
  assert.ok(ev.some(e => /sin preparar/.test(e.t)));
});
caso('El coach sube solo el elemento que ha tocado: el tick del negocio no se pisa', () => {
  const antes = {meses: {'2026-10': {objetivo: 'a', semanas: {s1: {canal: 'whatsapp', items: {x: {titulo: 'X'}, y: {titulo: 'Y'}}}}}}};
  const ahora = JSON.parse(JSON.stringify(antes));
  ahora.meses['2026-10'].semanas.s1.items.x.hecho = true;
  delete ahora.meses['2026-10'].semanas.s1.items.y;
  ahora.meses['2026-10'].objetivo = 'b';
  const d = ctx.mantDiferencias(antes, ahora, 'plan360Mant');
  assert.deepEqual(Object.keys(d).sort(), ['plan360Mant/meses/2026-10/objetivo', 'plan360Mant/meses/2026-10/semanas/s1/items/x', 'plan360Mant/meses/2026-10/semanas/s1/items/y']);
  assert.equal(d['plan360Mant/meses/2026-10/semanas/s1/items/y'], null);
});
caso('Cuota sin cobrar a partir del día 5, y aviso de renovación', () => {
  const d = new Date(); d.setDate(10); const f = ctx.p360Fecha(d), clave = f.slice(0, 7);
  const ev = ctx.p360EventosDia({fase: 'mant', hoyStr: f, biz: {plan360Servicio: {fase: 'mant', mantHasta: clave}, plan360Mant: {meses: {[clave]: {semanas: {s1: {items: {}}}}}}}}, f);
  assert.ok(ev.some(e => /sin cobrar/.test(e.t)), 'falta el cobro');
  assert.ok(ev.some(e => /Renueva/.test(e.t)), 'falta la renovación');
  const ev2 = ctx.p360EventosDia({fase: 'mant', hoyStr: f, biz: {plan360Servicio: {fase: 'mant', cobros: {[clave]: {ts: 1, importe: 75}}}, plan360Mant: {meses: {[clave]: {semanas: {s1: {items: {}}}}}}}}, f);
  assert.ok(!ev2.some(e => /sin cobrar/.test(e.t)));
});
console.log('\n' + '═'.repeat(64) + '\n' + (fallos ? `❌ ${fallos} fallaron` : `✅ los ${ok} casos pasaron`));
process.exit(fallos ? 1 : 0);
