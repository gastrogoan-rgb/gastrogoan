// Tanda 4 (fiscal y contable, auditoría A4): archivar sin pérdida ficticia (H1), bajas con la foto del mes (B1), hoja Personal del gestor (B2),
// 111 ajustado por bajas (B3), vencimiento del 202 (H2) y horas extra de un mes cerrado (N2). Cuentas HECHAS A MANO (comentadas en cada caso).
// Fecha fija: 9/12/2026 (así el 202 de diciembre está a 11 días y marzo es un mes pasado sin cerrar).
process.env.TZ = 'Europe/Madrid'; process.env.GG_FECHA = '2026-12-09T10:00:00';
await import('./_reloj.mjs');
const {default: puppeteer} = await import('puppeteer-core');
const assert = (await import('node:assert/strict')).default;
const PUERTO = process.env.PUERTO || '8950';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await pag.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({ts: Date.now(), type: 'owner'}));
}, 'FISTD401');
await pag.reload({waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
await pag.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true, name: 'Bar T4', formaJuridica: 'sociedad', regimenFiscal: 'directa', fiscalFijado: true});
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  window.saveDB = () => Promise.resolve(true);
});
let ok = 0, fallos = 0;
async function caso(n, fn){ try{ await fn(); ok++; console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const redondea = v => Math.round(v * 100) / 100;

// ---------- Bajas: nómina 1.500 € + SS 480 € = 1.980 €/mes, IRPF 150 €; el día de nómina son 50 € (1.500 / 30) ----------
const prepararBajas = (tipo, fotoNueva) => pag.evaluate((tipo, fotoNueva) => {
  DB.ge.cierres = []; DB.ge.bajasCierre = {}; DB.sales = []; DB.ge.variables = []; DB.ge.capex = [];
  const g = {id: 1, nombre: 'NÓMINA X', categoria: 'PERSONAL', importe: 1980, periodicidadMeses: 1, autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480, irpfMensual: 150, employeeId: 9};
  DB.ge.fijos = [g];
  const baja = {id: 'b', desde: '2026-03-01', hasta: '2026-03-31', tipo, complemento: 0};
  DB.employees = [{id: 9, name: 'X', area: 'sala', active: true, bajas: [baja]}];
  const item = {id: 1, nombre: 'NÓMINA X', importe: 1980, iva: 0, periodicidadMeses: 1, c: 'PERSONAL'};
  if(fotoNueva) Object.assign(item, {employeeId: 9, autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480, irpfMensual: 150});
  DB.ge.fijosLog = [{fecha: '2026-01-10', totalNeto: 1980, totalGross: 1980, personalNeto: 1980, gfNeto: 0, irpfMensual: 150, ret115: 0, retProf111: 0, retribTitular: 0, items: [item]}];
}, tipo, fotoNueva);
const subeSueldoEnSeptiembre = () => pag.evaluate(() => {
  const g = DB.ge.fijos[0]; Object.assign(g, {sueldoBruto: 2500, ssEmpresa: 800, importe: 3300, irpfMensual: 250});
  DB.ge.fijosLog.push({fecha: '2026-09-01', totalNeto: 3300, totalGross: 3300, personalNeto: 3300, gfNeto: 0, irpfMensual: 250, ret115: 0, retProf111: 0, retribTitular: 0,
    items: [{id: 1, nombre: 'NÓMINA X', importe: 3300, iva: 0, periodicidadMeses: 1, c: 'PERSONAL', employeeId: 9, autoCalc: true, sueldoBruto: 2500, pagas: 12, ssEmpresa: 800, irpfMensual: 250}]});
});
const marzo = () => pag.evaluate(() => ({personal: geTotalPersonalNetoForMonth(2026, 2), i111: geModelo111ForMonth(2026, 2), ajuste: geBajasAjusteMes(2026, 2)}));

await caso('B1: excedencia en marzo (mes abierto) y sube el sueldo en septiembre: personal de marzo = 1.980 − 1.980 = 0 (no −1.320)', async () => {
  await prepararBajas('excedencia', false); assert.equal((await marzo()).personal, 0);
  await subeSueldoEnSeptiembre();
  const r = await marzo();
  // Foto de enero (1.980 €, sin bruto): la nómina de hoy (3.300) se escala a lo que valía entonces → bruto 1.500 + SS 480 → ajuste −1.980.
  assert.equal(redondea(r.ajuste), -1980); assert.equal(redondea(r.personal), 0);
});
await caso('B1: con la foto nueva (lleva bruto y SS) y la nómina BORRADA después, marzo sigue en 0 (antes volvía a 1.980)', async () => {
  await prepararBajas('excedencia', true); await subeSueldoEnSeptiembre();
  await pag.evaluate(() => { DB.ge.fijos = []; });
  const r = await marzo(); assert.equal(redondea(r.ajuste), -1980); assert.equal(redondea(r.personal), 0);
});
await caso('B3: excedencia todo marzo → el 111 de marzo es 0 (no 150)', async () => {
  await prepararBajas('excedencia', true); assert.equal(redondea((await marzo()).i111), 0);
});
await caso('B3: nacimiento y cuidado todo marzo → 111 = 0', async () => {
  await prepararBajas('maternidad', true); assert.equal(redondea((await marzo()).i111), 0);
});
await caso('B3: enfermedad común todo marzo (31 d): paga la empresa 12 d (días 4-15) × 60 % × 50 = 360; retención 150 × 360/1.500 = 36; coste 1.980 − 1.140 = 840', async () => {
  await prepararBajas('enfermedad', true); const r = await marzo();
  assert.equal(redondea(r.i111), 36); assert.equal(redondea(r.personal), 840);
});
await caso('B3: un mes CERRADO no mueve su 111 aunque se borre la baja después (congelado en bajasCierre.i)', async () => {
  await prepararBajas('excedencia', true);
  const r = await pag.evaluate(() => {
    const aj = geBajasAjusteMesVivo(2026, 2), irpf = geBajasIrpfAjusteMesVivo(2026, 2);
    DB.ge.cierres = ['2026-03']; DB.ge.bajasCierre = {'2026-03': {v: aj, i: irpf, ts: '2026-04-02T10:00:00Z'}};
    DB.employees[0].bajas = [];
    return {i111: geModelo111ForMonth(2026, 2), personal: geTotalPersonalNetoForMonth(2026, 2)};
  });
  assert.equal(redondea(r.i111), 0); assert.equal(redondea(r.personal), 0);
});
await caso('B2: la hoja «Personal» del gestor lleva el ajuste por bajas, cuadra con «Resultados» y su bruto/SS salen de la foto del mes', async () => {
  await prepararBajas('excedencia', false); await subeSueldoEnSeptiembre();
  const r = await pag.evaluate(() => {
    const per = {desde: '2026-03-01', hasta: '2026-03-31', nombre: 'marzo 2026', etiqueta: 'x'};
    const hP = GE.hojaPersonal(per), hR = GE.hojaResultados(per);
    const filas = hP.filas.slice(3);
    const suma = filas.reduce((s, f) => s + (typeof f[6] === 'number' ? f[6] : 0), 0);
    const nomina = filas[0], ajuste = filas.find(f => /baj/i.test(String(f[1])));
    const res = (hR.filas.find(f => f && /ersonal/.test(String(f[0]))) || [])[1];
    return {suma, res, bruto: nomina[3], ss: nomina[4], ajuste: ajuste ? ajuste[6] : null};
  });
  assert.equal(redondea(r.bruto), 1500); assert.equal(redondea(r.ss), 480);   // antes: 2.500 y 800 (el gasto de hoy)
  assert.equal(redondea(r.ajuste), -1980); assert.equal(Math.abs(redondea(r.suma)), 0); assert.equal(Math.abs(redondea(r.res)), 0);
});

// ---------- 202 y archivado: sociedad micro; 2025 y 2026 (hasta noviembre) con 20 ventas de 1.000 € netos al mes, compras 6.000 € y alquiler 10.000 € ----------
await pag.evaluate(() => {
  Object.assign(DB.business, {anyo: 2015, incnAnterior: 240000}); delete DB.business.archivadoHasta;
  DB.ge.config = DB.ge.config || {}; delete DB.ge.config.pctImpuestoBeneficio;
  DB.sales = []; DB.ge.variables = []; DB.employees = []; DB.ge.cierres = []; DB.ge.capex = []; DB.ge.obligaciones = {}; DB.ge.bajasCierre = {};
  DB.ge.fijos = [{id: 88, nombre: 'ALQUILER', categoria: 'ALQUILER', importe: 10000, iva: 21, periodicidadMeses: 1}];
  DB.ge.fijosLog = [{fecha: '2025-01-01', totalNeto: 10000, totalGross: 12100, personalNeto: 0, gfNeto: 10000, irpfMensual: 0, ret115: 0, retProf111: 0, retribTitular: 0, items: [{id: 88, nombre: 'ALQUILER', importe: 10000, iva: 21, periodicidadMeses: 1, c: 'ALQUILER', deducPct: 100}]}];
  const venta = (fecha, base) => ({id: 'v' + fecha, date: fecha, createdAt: fecha + 'T12:00:00', total: Math.round(base * 1.10 * 100) / 100, status: 'pagada', metodoPago: 'Tarjeta', items: [{name: 'x', price: Math.round(base * 1.10 * 100) / 100, qty: 1, ivaPct: 10}]});
  for(const y of [2025, 2026]) for(let m = 1; m <= 12; m++){
    if(y === 2026 && m === 12) continue;
    for(let k = 1; k <= 20; k++) DB.sales.push(venta(`${y}-${String(m).padStart(2, '0')}-${String(k).padStart(2, '0')}`, 1000));
    DB.ge.variables.push({id: `g${y}${m}`, fecha: `${y}-${String(m).padStart(2, '0')}-05`, mes: m - 1, año: y, importe: 6000, iva: 10, categoria: 'MATERIA PRIMA', proveedor: 'P'});
  }
});
const foto = () => pag.evaluate(() => ({
  base2025: Math.round([0,1,2,3,4,5,6,7,8,9,10,11].reduce((s, m) => s + GE.resultadoAntesImpMes(m, 2025), 0)),
  perdidas2026: Math.round(GE.perdidasCompensables(2026)),
  p202T4: GE.pagoACuentaTrimestre(11, 2026),
}));
// Cuenta a mano: 2025 = 12 × (20.000 − 6.000 − 10.000) = 48.000; micro 2025 → 48.000 × 21 % = 10.080; 202 = 18 % × 10.080 = 1.814,40 por pago, dos en T4 = 3.628,80.
await caso('H1 (base): sin archivar, base 2025 = 48.000 y el 202 de T4 = 3.628,80', async () => {
  const f = await foto(); assert.equal(f.base2025, 48000); assert.equal(f.perdidas2026, 0); assert.equal(redondea(f.p202T4.importe), 3628.8);
});
await caso('H1: el tope de archivado en diciembre de 2026 es el 1/1/2025 (el año 2025 hace falta para el 202 y el tipo del IS)', async () => {
  const r = await pag.evaluate(() => [dataMaintenanceMax(), dataMaintenanceCutoff() <= dataMaintenanceMax()]);
  assert.equal(r[0], '2025-01-01'); assert.ok(r[1]);
});
await caso('H1: archivar con la fecha que PROPONE el recordatorio, o con una dentro de 2025, no borra nada y el 202 sigue en 3.628,80', async () => {
  const r = await pag.evaluate(async () => {
    const avisos = []; const t0 = window.showToast; window.showToast = m => avisos.push(m);
    const c0 = window.confirmModal, d0 = window.downloadJSON; window.confirmModal = async () => true; window.downloadJSON = async () => {};
    const antes = DB.sales.length;
    const inp = document.createElement('input'); inp.id = 'mn-archive-before'; document.body.appendChild(inp);
    try{ for(const v of [dataMaintenanceCutoff(), '2025-12-08', '2026-01-01']){ inp.value = v; await archiveOldData(); } }
    finally { window.showToast = t0; window.confirmModal = c0; window.downloadJSON = d0; inp.remove(); }
    return {antes, despues: DB.sales.length, avisos, marca: DB.business.archivadoHasta || null};
  });
  assert.equal(r.despues, r.antes, JSON.stringify(r.avisos)); assert.equal(r.marca, null);
  const f = await foto(); assert.equal(redondea(f.p202T4.importe), 3628.8); assert.equal(f.perdidas2026, 0);
  assert.ok(r.avisos.some(a => /2025-01-01/.test(a) && /202/.test(a)), 'el aviso debe decir por qué: ' + JSON.stringify(r.avisos));
});
await caso('H1: archivar lo permitido (antes de 2025) anota archivadoHasta; un año con ventas archivadas NO cuenta como pérdida (2024: gastos 10.000 €/mes y una venta suelta)', async () => {
  const r = await pag.evaluate(async () => {
    DB.sales.push({id: 'v2024a', date: '2024-03-10', createdAt: '2024-03-10T12:00:00', total: 11, status: 'pagada', metodoPago: 'Tarjeta', items: [{name: 'x', price: 11, qty: 1, ivaPct: 10}]});
    DB.ge.fijosLog[0].fecha = '2024-01-01';   // el alquiler existe desde 2024
    delete DB.business.archivadoHasta;
    const sinMarca = Math.round(GE.perdidasCompensables(2026));
    const c0 = window.confirmModal, d0 = window.downloadJSON, t0 = window.showToast; window.confirmModal = async () => true; window.downloadJSON = async () => {}; window.showToast = () => {};
    const inp = document.createElement('input'); inp.id = 'mn-archive-before'; inp.value = '2025-01-01'; document.body.appendChild(inp);
    try{ await archiveOldData(); } finally { window.confirmModal = c0; window.downloadJSON = d0; window.showToast = t0; inp.remove(); }
    const marca = DB.business.archivadoHasta || null;
    // Una venta suelta de 2024 que llega después (otro aparato, archivo anterior a esta versión): el año 2024 sigue marcado como archivado.
    DB.sales.push({id: 'v2024b', date: '2024-12-20', createdAt: '2024-12-20T12:00:00', total: 11, status: 'pagada', metodoPago: 'Tarjeta', items: [{name: 'x', price: 11, qty: 1, ivaPct: 10}]});
    return {sinMarca, marca};
  });
  await new Promise(r => setTimeout(r, 80));   // la caché de los cálculos fiscales dura hasta el siguiente tick
  r.conMarca = await pag.evaluate(() => Math.round(GE.perdidasCompensables(2026)));
  assert.ok(r.sinMarca > 50000, 'sin la marca 2024 parecería una pérdida enorme: ' + r.sinMarca);
  assert.equal(r.marca, '2025-01-01'); assert.equal(r.conMarca, 0);
});
await caso('H2: el 202 de T4 vence el 20/12/2026, está «devengado» y entra en pendientes y en la previsión de caja a 30 días con 1.814,40 € (el pago de diciembre)', async () => {
  await pag.evaluate(() => { delete DB.business.archivadoHasta; DB.sales = DB.sales.filter(s => s.date >= '2025-01-01'); });
  const r = await pag.evaluate(() => {
    const r2 = v => Math.round(v * 100) / 100;
    const f = fiscalPrevision(2026, 3).filas.find(x => x.modelo === '202');
    const todas = GE.obligacionesPendientes(new Date());
    const pend = todas.filter(x => x.modelo === '202');
    const sin202 = todas.filter(x => x.modelo !== '202' && x.fecha && x.fecha <= new Date(Date.now() + 30 * 864e5)).reduce((s, x) => s + x.importe, 0);
    const prev = GE.bcPrevisionCaja(null, new Date());
    return {fila: f && {importe: f.importe, vence: f.vence, estado: f.estado, dias: f.dias}, pend: pend.map(p => [r2(p.importe), p.vence, !!p.fecha]), conf30: prev.filas[0].conf, sin202};
  });
  assert.equal(r.fila.vence, '20/12/2026'); assert.equal(r.fila.estado, 'devengado'); assert.ok(r.fila.dias >= 0);
  assert.deepEqual(r.pend, [[1814.4, '20/12/2026', true]]);
  assert.equal(redondea(r.conf30 - r.sin202), 1814.4);
});
await caso('H2: el 202 de abril de 2027 (T2) vence el 20/04 y antes del plazo está «estimado»', async () => {
  const r = await pag.evaluate(() => { const f = fiscalPrevision(2027, 1).filas.find(x => x.modelo === '202'); return f && {vence: f.vence, estado: f.estado}; });
  assert.deepEqual(r, {vence: '20/04/2027', estado: 'estimado'});
});

// ---------- N2: horas extra de un mes cerrado ----------
await caso('N2: no se pueden cambiar las horas extra de un mes CERRADO (sí las de uno abierto)', async () => {
  const r = await pag.evaluate(() => {
    DB.ge.fijos = [{id: 990010, nombre: 'EXTRAS', categoria: 'PERSONAL', importe: 1800, periodicidadMeses: 1, autoCalc: true, esTitular: false,
      sueldoBruto: 1500, sueldoNeto: 1200, pagas: 12, irpfPct: 15, ssTrabPct: 6.5, ssPct: 32.15, grupo: 7, jornada: 100, extrasMes: {'2026-01': {horas: 5, precioHora: 10, plusCot: 0, plusNoCot: 0}}}];
    DB.ge.cierres = ['2026-01'];
    const avisos = []; const t0 = window.showToast; window.showToast = m => avisos.push(m);
    const poner = (mes, h) => { GE.editGF(990010); document.getElementById('gf-ex-mes').value = mes; GE.gfExtrasCargarMes(); document.getElementById('gf-ex-horas').value = h; document.getElementById('gf-ex-precio').value = '10'; GE.saveGF(); };
    poner('2026-01', '40');   // mes cerrado: rechazado
    const cerrado = DB.ge.fijos.find(x => x.id === 990010).extrasMes['2026-01'].horas;
    const avisoCerrado = avisos.length;
    poner('2026-03', '8');    // mes abierto: vale
    const abierto = DB.ge.fijos.find(x => x.id === 990010).extrasMes['2026-03'];
    window.showToast = t0; DB.ge.cierres = [];
    return {cerrado, avisoCerrado, abierto};
  });
  assert.equal(r.cerrado, 5); assert.ok(r.avisoCerrado >= 1); assert.deepEqual(r.abierto, {horas: 8, precioHora: 10, plusCot: 0, plusNoCot: 0});
});

console.log(fallos ? `\n${fallos} fallo(s) de ${ok + fallos}` : `\nTanda 4 fiscal: los ${ok} casos pasaron`);
await navegador.close();
process.exit(fallos ? 1 : 0);
