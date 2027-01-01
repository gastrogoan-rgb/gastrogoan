// EL PASE: lo que la app deja en la nube para su interfaz (js/pase-datos.js, 31/12).
// Las cuentas están hechas A MANO (en los comentarios): si algo falla, no se «arregla» copiando lo que sale.
// El reloj de la página se fija en el miércoles 21/10/2026 a las 18:00 para que no dependa del día en que corre.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

let ok = 0, fallos = 0;
async function caso(nombre, fn){
  try{ const d = await fn(); ok++; console.log('✅ ' + nombre + (d ? '  → ' + d : '')); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ' + (e.message || e)); }
}
const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const page = await browser.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.evaluateOnNewDocument(() => {
  const R = Date, dif = new R(2026, 9, 21, 18, 0, 0).getTime() - R.now();
  class F extends R{ constructor(...a){ if(a.length) super(...a); else super(R.now() + dif); } static now(){ return R.now() + dif; } }
  window.Date = F;
});
await page.setRequestInterception(true);
page.on('request', r => /firebase|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/index.html`, {waitUntil: 'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'PASEDATOS', tenantId: ggBizTenantId('PASEDATOS')}));
  localStorage.setItem('gastrogoan_owner_login', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
});
await page.reload({waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 2000));

const r = await page.evaluate(() => {
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  const t = (f, h) => new Date(`${f}T${h}:00`).toISOString();
  const dia = abierto => ({abierto, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '13:00', fin: '16:00'}, {ini: '20:00', fin: '23:30'}]});
  Object.assign(DB.business, {name: 'Casa Prueba', formaJuridica: 'sociedad', plan360: true, plan360StartDate: '2026-10-06', horario: [false, true, true, true, true, true, true].map(dia),
    diasCerrados: [{desde: '2026-12-25', hasta: '2026-12-25', motivo: 'Navidad'}], ownFirebase: {apiKey: 'AIzaFalsa_para_la_prueba', databaseURL: 'https://prueba-default-rtdb.firebaseio.com/'}});
  DB.tables = [{id: 1, name: 'M1', plazas: 4}, {id: 2, name: 'M2', plazas: 2}];
  DB.ingredients = [{id: 10, name: 'Arroz', unit: 'kg', price: 6, area: 'cocina'}];
  DB.recipes = [{id: 1, name: 'Arroz de la casa', category: 'Arroces', price: 22, area: 'cocina', ingredients: [{ingredientId: 10, qty: 1, unit: 'kg'}]}];
  DB.cartas = [{id: 1, name: 'Carta', area: 'cocina', secciones: [{id: 1, name: 'Platos', platos: [{id: 1, name: 'Arroz de la casa', recipeId: 1, price: 22}, {id: 2, name: 'Pan', price: 2}]}]}];
  const L = (name, price, qty, x) => ({name, price, qty, ivaPct: 10, ...x});
  DB.sales = [
    // martes 20: 88 € (80 sin IVA, con receta: coste 4 × 6 = 24), 4 personas, a las 14:10
    {id: 1, date: '2026-10-20', createdAt: t('2026-10-20', '14:10'), total: 88, tipo: 'mesa', pax: 4, clientId: 1, items: [L('Arroz de la casa', 22, 4, {recipeId: 1, costeUnitario: 6})]},
    // 55 € (50 sin IVA) + 5 € de propina, 2 personas, a las 21:30, sin receta
    {id: 2, date: '2026-10-20', createdAt: t('2026-10-20', '21:30'), total: 60, propina: 5, tipo: 'mesa', pax: 2, clientId: 2, items: [L('Vino', 55, 1)]},
    // delivery de una plataforma: 110 € (100 sin IVA), comisión 36,30 con IVA del 21 % = 30 sin IVA
    {id: 3, date: '2026-10-20', createdAt: t('2026-10-20', '21:45'), total: 110, tipo: 'delivery', comisionPlataforma: 36.3, plataforma: {nombre: 'X', ivaPct: 21}, items: [L('Menú para dos', 110, 1)]},
    // 00:40 del miércoles: es la noche del MARTES para los turnos; en ventas del día va al 21, como en el resto de la app
    {id: 4, date: '2026-10-21', createdAt: t('2026-10-21', '00:40'), total: 33, tipo: 'mesa', pax: 2, items: [L('Copas', 33, 1)]},
    // sábado 17: 220 € (200 sin IVA) con receta: coste 10 × 6 = 60
    {id: 5, date: '2026-10-17', createdAt: t('2026-10-17', '14:30'), total: 220, tipo: 'mesa', pax: 10, items: [L('Arroz de la casa', 22, 10, {recipeId: 1, costeUnitario: 6})]},
    {id: 6, date: '2026-10-01', createdAt: t('2026-10-01', '14:30'), total: 22, tipo: 'mesa', pax: 1, clientId: 2, items: [L('Arroz de la casa', 22, 1, {recipeId: 1, costeUnitario: 6})]},
    {id: 7, date: '2026-10-20', status: 'anulada', createdAt: t('2026-10-20', '15:00'), total: 999, items: [L('Anulada', 999, 1)]},
    // por un enlace con origen
    {id: 8, date: '2026-10-18', createdAt: t('2026-10-18', '13:30'), total: 11, tipo: 'takeaway', origenCaptacion: 'ig', items: [L('Bocadillo', 11, 1)]},
  ];
  DB.clients = [{id: 1, name: 'Persona Uno', phone: '600000001'}, {id: 2, name: 'Persona Dos', phone: '600000002'}, {id: 3, name: 'Persona Ocho', phone: '600000003', marketingConsent: false}, {id: 4, name: 'Persona Nueve', phone: '972000000'}, {id: 5, name: 'Persona Diez', email: 'diez@ejemplo.es'}];
  DB.employees = [{id: 5, name: 'Ana', area: 'cocina', active: true}, {id: 6, name: 'Luis', area: 'sala', active: true}];
  DB.ge.variables = [{id: 1, fecha: '2026-10-20', mes: 9, año: 2026, importe: 90, iva: 10, proveedor: 'Pescados', categoria: 'MATERIA PRIMA'}];
  DB.ge.fijos = [{id: 9, nombre: 'ALQUILER', importe: 3100, iva: 21, categoria: 'FIJOS', periodicidadMeses: 1, diaPago: 1}, {id: 11, nombre: 'ANA', importe: 6200, categoria: 'PERSONAL', periodicidadMeses: 1}];
  // por pagar: 100 + 10 % y 200 + 21 % (recibo que aún no ha llegado) = 110 + 242. Fuera: la pagada, la anulada y el recibo que ya pasó
  DB.ge.variables.push({id: 2, fecha: '2026-10-02', mes: 9, año: 2026, importe: 100, iva: 10, proveedor: 'A', fechaPago: '2026-10-30'}, {id: 3, fecha: '2026-10-02', mes: 9, año: 2026, importe: 200, iva: 21, proveedor: 'B', fechaPago: '2026-10-25', formaPago: 'domiciliado'},
    {id: 4, fecha: '2026-10-02', mes: 9, año: 2026, importe: 50, iva: 10, proveedor: 'C', fechaPago: '2026-10-12', pagada: true}, {id: 5, fecha: '2026-10-02', mes: 9, año: 2026, importe: 60, iva: 10, proveedor: 'D', fechaPago: '2026-10-30', anulado: true}, {id: 6, fecha: '2026-10-02', mes: 9, año: 2026, importe: 70, iva: 10, proveedor: 'E', fechaPago: '2026-10-05', formaPago: 'domiciliado'});
  DB.ge.saldoBanco = {importe: 4321.5, fecha: '2026-10-19'};
  DB.ge.fijosLog = []; DB.ge.capex = [];
  DB.fichajes = [{id: 1, employeeId: 5, fecha: '2026-10-20', entrada: t('2026-10-20', '12:00'), salida: t('2026-10-20', '16:00')}, {id: 2, employeeId: 5, fecha: '2026-10-20', entrada: t('2026-10-20', '20:00'), salida: t('2026-10-21', '01:00')}];
  DB.turnos = [{id: 1, employeeId: 6, fecha: '2026-10-22', tipo: 'C', entrada: '12:00', salida: '20:00'}];
  DB.reservations = [
    {id: 1, date: '2026-10-20', time: '14:00', people: 4, status: 'completada', clientName: 'Persona Uno', clientPhone: '600000001'},
    {id: 2, date: '2026-10-20', time: '21:00', people: 2, status: 'no_show', clientName: 'Persona Tres'},
    {id: 3, date: '2026-10-20', time: '21:00', people: 5, status: 'cancelada', clientName: 'Persona Cuatro'},
    {id: 4, date: '2026-10-22', time: '14:00', people: 10, status: 'confirmada', origen: 'publico', referral: 'instagram', createdAt: t('2026-10-20', '10:00'), clientName: 'Persona Cinco'},
    {id: 5, date: '2026-10-22', time: '15:00', people: 2, status: 'pendiente', origen: 'publico', referral: 'returning', createdAt: t('2026-10-20', '11:00'), clientName: 'Persona Seis'},
  ];
  DB.npsScores = [{score: 9, createdAt: t('2026-10-20', '23:00')}, {score: 7, createdAt: t('2026-10-20', '23:10')}];
  DB.moodCheckins = [{id: 1, employeeId: 5, value: 4, weekKey: '2026-10-19', ts: t('2026-10-20', '23:30')}];
  DB.voidLog = [{id: 1, fecha: '2026-10-20', cantidad: 2, estado: 'cocina', plato: 'Arroz'}];
  DB.waitlist = [{id: 1, name: 'Persona Siete', people: 3, status: 'cancelada', createdAt: t('2026-10-20', '14:20')}, {id: 2, people: 2, status: 'sentado', createdAt: t('2026-10-20', '14:20')}];
  DB.mermas = []; DB.promos = []; DB.workDistribution = {};
  DB.vacationRequests = [{id: 1, employeeId: 5, status: 'approved', fromDate: '2026-10-23', toDate: '2026-10-24'}, {id: 2, employeeId: 6, status: 'pending', fromDate: '2026-10-23', toDate: '2026-10-24'}];
  DB.providers = [{id: 1, name: 'Pescados', diasEntrega: ['Martes', 'Viernes'], area: 'cocina'}];
  DB.purchaseOrders = [{id: 1, supplier: 'Pescados', date: '2026-10-21', enviadoEn: '2026-10-21', estado: 'ENVIADO', items: []}];
  const n = paseCalcular(true);
  const plano = JSON.stringify(n);
  const c1 = paseCambios({}, n), igual = paseCambios(JSON.parse(JSON.stringify({d: Object.fromEntries(Object.entries(n.d).map(([k, v]) => [k, paseSinVacios(v)]).filter(x => x[1])), m: paseSinVacios(n.m), p: paseSinVacios(n.p), c: n.c, a: paseSinVacios(n.a), i: n.i})), n);
  // lo que ya no se puede volver a contar se respeta
  const viejo = paseCambios({d: {'2026-10-10': {th: 5, tt: 6, fs: [1, 2], cp: 7, pe: 0, sb: 12}}}, n)['d/2026-10-10'];
  const enlace = paseEnlace();
  const antes = {...DB.business}; delete DB.business.plan360; delete DB.business.plan360StartDate; const apagado = [paseActivo(), paseAccesoHtml()]; Object.assign(DB.business, antes);
  return {n, plano, rutas: Object.keys(c1).length, igual: Object.keys(igual), viejo, enlace, apagado, html: paseAccesoHtml(), dias: Object.keys(n.d).sort(), kpis: plan360KpisMes(2026, 9)};
});
const D = r.n.d, m = D['2026-10-20'];
const cerca = (a, b, q) => assert.ok(Math.abs(a - b) < 0.011, `${q}: sale ${a} y debía ser ${b}`);

await caso('Ventas del día: sin IVA, sin propina y sin la anulada', async () => {
  cerca(m.v, 230, 'ventas'); cerca(m.b, 253, 'con IVA'); assert.equal(m.t, 3); cerca(m.f, 100, 'fuera de la sala');   // 80 + 50 + 100; 88 + 55 + 110
  return `${m.v} € en ${m.t} tickets`;
});
await caso('Comensales y ticket por persona: solo lo de la sala', async () => {
  assert.equal(m.g, 6); cerca(m.bg, 143, 'ventas de la sala');                                                          // 88 + 55
});
await caso('Food cost según receta, y lo que queda solo si casi todo tiene receta', async () => {
  cerca(m.k, 24, 'coste'); cerca(m.kv, 80, 'ventas con receta'); assert.equal(m.q, undefined, 'con el 35 % de las ventas con receta no se puede decir lo que queda');
  cerca(D['2026-10-17'].q, -160, 'lo que queda el 17');                                                                 // 200 − 60 de producto − 200 de equipo − 100 de fijos
});
await caso('Equipo y gastos fijos: los del mes repartidos por días', async () => {
  cerca(m.p, 200, 'equipo'); cerca(m.fi, 100, 'fijos'); cerca(m.x, 90, 'compras'); cerca(m.co, 30, 'comisión sin su IVA');   // 6.200/31, 3.100/31, 36,30/1,21
});
await caso('Turnos: la venta de las 00:40 es de la noche anterior', async () => {
  cerca(m.w.c.v, 80, 'comida'); cerca(m.w.n.v, 180, 'noche'); assert.equal(m.w.n.g, 4); assert.equal(D['2026-10-21'].w, undefined);   // 50 + 100 + 30
  cerca(D['2026-10-21'].v, 30, 'ventas del 21');
});
await caso('Turnos: el equipo se reparte por las horas fichadas y el total no se pierde', async () => {
  cerca(m.h, 9, 'horas'); cerca(m.w.c.p, 1866.67, 'comida'); cerca(m.w.n.p, 2333.33, 'noche');                           // 6.200 × 21/31 ÷ 9 h = 466,67 €/h × 4 y × 5
  cerca(m.w.c.p + m.w.n.p, 4200, 'los 21 días llevados');
});
await caso('Clientes nuevos y los que repiten', async () => { assert.equal(m.nu, 1); assert.equal(m.re, 1); });
await caso('Reservas que vinieron y las que dejaron la mesa vacía (la cancelada no cuenta)', async () => { assert.deepEqual([m.rv, m.rp, m.ns], [1, 4, 1]); });
await caso('Encuesta, ánimo, anulados y gente que se fue sin mesa', async () => { assert.deepEqual(m.en, [16, 2]); assert.deepEqual(m.an, [4, 1]); assert.equal(m.av, 2); assert.equal(m.sm, 3); });
await caso('Cómo nos conocieron: reservas de la web y enlaces con origen; quien ya venía no cuenta', async () => { assert.deepEqual(m.o, {instagram: 1}); assert.deepEqual(D['2026-10-18'].o, {instagram: 1}); });
await caso('Lo que no se sabe no sale: ni mermas, ni tareas, ni un cero inventado', async () => {
  assert.equal(m.me, undefined); assert.equal(m.tt, undefined); assert.equal(D['2026-10-14'].h, undefined); assert.equal(D['2026-10-14'].v, undefined); assert.equal(D['2026-10-14'].en, undefined);
});
await caso('El lunes, que cierra, va marcado como cerrado', async () => { assert.equal(D['2026-10-19'].ce, 1); assert.equal(m.ce, undefined); });
await caso('Hoy: platos de la carta con receta y coste', async () => { assert.deepEqual(D['2026-10-21'].fs, [1, 2]); });
await caso('Hoy: a cuántos clientes puede escribir, lo que queda por pagar y el saldo en el día en que lo anotó', async () => {
  const h = D['2026-10-21']; assert.equal(h.cp, 3, 'dos móviles y un email; fuera quien dijo que no y quien solo dejó un fijo'); cerca(h.pe, 352, 'por pagar'); cerca(D['2026-10-19'].sb, 4321.5, 'saldo'); assert.equal(h.sb, undefined);
});
await caso('No se inventa historia: empieza en el primer dato del negocio', async () => { assert.equal(r.dias[0], '2026-10-01'); assert.equal(r.dias.at(-1), '2026-10-21'); });
await caso('El mes es el de su Cuenta de Resultados, con sus gastos fijos uno a uno y sin nóminas', async () => {
  const M = r.n.m['2026-10']; assert.equal(M.v, r.kpis.netas); assert.equal(M.res, r.kpis.resultado); assert.equal(M.peq, r.kpis.puntoEquilibrio); assert.deepEqual(M.gf, [{n: 'ALQUILER', i: 3100}]);
});
await caso('Platos de los últimos 30 días', async () => {
  const p = r.n.p.find(x => x.n === 'Arroz de la casa'); assert.equal(p.u, 15); cerca(p.v, 300, 'ventas'); cerca(p.k, 90, 'coste'); assert.equal(p.c, 'Arroces');   // 4 + 10 + 1 raciones, 20 € sin IVA y 6 de coste cada una
  assert.equal(r.n.p.find(x => x.n === 'Vino').k, undefined, 'sin receta no hay coste');
});
await caso('El camino del cliente, solo en cuentas', async () => { assert.deepEqual(r.n.c, {una: 1, vuelven: 0, hab: 1, n: 2}); return 'uno vino una vez y el otro ya es habitual'; });
await caso('Agenda: reservas, grupo, reparto, pedido, pago, vacaciones, turnos y cierre', async () => {
  const A = r.n.a;
  assert.deepEqual(A['2026-10-22'].rv, [2, 12]); assert.deepEqual(A['2026-10-22'].gr, [['14:00', 10]]); assert.deepEqual(A['2026-10-22'].tr, [0, 1]);
  assert.deepEqual(A['2026-10-23'].pr, [['Pescados', 'p']]); assert.deepEqual(A['2026-10-27'].pr, [['Pescados', 'd']]);
  assert.deepEqual(A['2026-11-01'].pg, [['ALQUILER', 3751]]);                                                            // 3.100 + 21 %
  assert.deepEqual(A['2026-10-23'].va, ['Ana']); assert.equal(A['2026-10-25'] && A['2026-10-25'].va, undefined);
  assert.equal(A['2026-12-25'].ce, 'Navidad'); assert.equal(A['2026-10-26'].ce, 'Cerrado');
});
await caso('Ficha: nombre, Día 1, plazas y horario', async () => {
  const i = r.n.i; assert.equal(i.n, 'Casa Prueba'); assert.equal(i.ini, '2026-10-06'); assert.equal(i.plazas, 6); assert.deepEqual(i.abre.d2, [['13:00', '16:00'], ['20:00', '23:30']]); assert.equal(i.abre.d1, 'cerrado');
});
await caso('Ningún dato de clientes: ni nombres ni teléfonos', async () => { assert.ok(!/Persona|6000000/.test(r.plano), 'ha salido un dato de cliente'); });
await caso('Solo se sube lo que cambia, y lo que ya no se puede contar se respeta', async () => {
  assert.ok(r.rutas > 10); assert.deepEqual(r.igual, []); assert.deepEqual([r.viejo.th, r.viejo.tt, r.viejo.fs, r.viejo.cp, r.viejo.pe, r.viejo.sb], [5, 6, [1, 2], 7, 0, 12]);
});
await caso('El enlace lleva la llave detrás de la almohadilla y se puede abrir', async () => {
  const [a, b] = r.enlace.split('#abre='); assert.equal(a, 'https://el-pase.pages.dev/'); assert.ok(/^[\w-]+$/.test(b));
  const x = JSON.parse(Buffer.from(b, 'base64url').toString('utf8')); assert.equal(x.d, 'https://prueba-default-rtdb.firebaseio.com'); assert.equal(x.n, 'Casa Prueba'); assert.ok(x.t && x.k);
});
await caso('Un negocio sin El Pase no calcula ni enseña nada', async () => { assert.deepEqual(r.apagado, [false, '']); assert.ok(/Abrir El Pase/.test(r.html)); });
await caso('No para la pantalla: con 20.000 ventas ningún paso pasa de 250 ms', async () => {
  const L = await page.evaluate(() => {
    const base = DB.sales[0]; DB.sales = Array.from({length: 20000}, (_, i) => ({...base, id: 'x' + i, date: addDaysStr('2026-10-21', -(i % 700)), createdAt: base.createdAt}));
    return pasePasos(true, {m: {}}).map(f => { const a = performance.now(); f(); return Math.round(performance.now() - a); });
  });
  assert.ok(Math.max(...L) < 250, `pasos: ${L.join(', ')} ms`); return `el más largo, ${Math.max(...L)} ms`;
});
await caso('Sin errores en la página', async () => { assert.deepEqual(errs, []); });
await browser.close();
console.log(`\n${ok} bien, ${fallos} mal`);
if(!fallos) console.log('✅ Sin errores');
process.exit(fallos ? 1 : 0);
