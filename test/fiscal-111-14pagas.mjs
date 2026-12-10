// A4-N1 (auditoría 9/12): el Modelo 111 con empleados de 14 pagas.
// El devengo (`irpfMensual` = bruto de la paga × 14/12 × %) es lineal, pero el 111 se declara por lo RETENIDO al pagar: 12 pagas normales al año y las
// dos extra en junio y diciembre. Cuentas HECHAS A MANO (año 2025, ya pasado, para que no dependa de la fecha de hoy):
//   Empleado A: 1.500 € por paga, 14 pagas, IRPF 10 %.
//     retención por paga = 1.500 × 10 % = 150 ; devengo mensual = 150 × 14/12 = 175.
//     mes normal = 150 ; junio y diciembre = 150 × 2 = 300.
//     T1 = 450 · T2 = 150 + 150 + 300 = 600 · T3 = 450 · T4 = 150 + 150 + 300 = 600 · año = 2.100 (= 12 × 175, el devengo).
//   Empleado B: 1.000 € por paga, 12 pagas, IRPF 20 %: 200 cada mes, sin cambios (600 cada trimestre, 2.400 al año).
// Puerto: PUERTO=9130 (por defecto 8950, el de la batería).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
let ok = 0, fallos = 0;
function caso(n, fn){ try{ fn(); ok++; console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ' + (e.message || e)); } }
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/index.html`, {waitUntil: 'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'F111P14A', tenantId: ggBizTenantId('F111P14A')}));
  localStorage.setItem('gastrogoan_owner_login', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
});
await page.reload({waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 2000));
const r = await page.evaluate(() => {
  const out = {};
  DB.business.formaJuridica = 'sl'; DB.business.regimenFiscal = 'general';
  const por = (y) => { const m = []; for(let i = 0; i < 12; i++) m.push(Math.round(geModelo111ForMonth(y, i) * 100) / 100); return m; };
  const trim = a => [0, 3, 6, 9].map(q => Math.round((a[q] + a[q + 1] + a[q + 2]) * 100) / 100);
  const A = {id: 995001, nombre: 'A 14 PAGAS', categoria: 'PERSONAL', importe: 1750, periodicidadMeses: 1, autoCalc: true, employeeId: 1,
    sueldoBruto: 1500, pagas: 14, ssPct: 32.15, ssTrabPct: 6.5, irpfPct: 10, irpfMensual: 175, ssEmpresa: 0, grupo: 7, jornada: 100, esTitular: false};
  const B = {id: 995002, nombre: 'B 12 PAGAS', categoria: 'PERSONAL', importe: 1000, periodicidadMeses: 1, autoCalc: true, employeeId: 2,
    sueldoBruto: 1000, pagas: 12, ssPct: 32.15, ssTrabPct: 6.5, irpfPct: 20, irpfMensual: 200, ssEmpresa: 0, grupo: 7, jornada: 100, esTitular: false};
  DB.ge.fijosLog = []; DB.ge.cierres = []; DB.ge.bajasCierre = {};
  // Caso 1: solo el empleado de 14 pagas, sin histórico (se usa la configuración de hoy).
  DB.ge.fijos = [A];
  out.soloA = por(2025);
  // Caso 2: 14 pagas + otro de 12 pagas.
  DB.ge.fijos = [A, B];
  out.AyB = por(2025);
  // Caso 3: con el histórico (la foto de enero de 2025 lleva la nómina de A): mismo resultado que sin histórico.
  DB.ge.fijos = [A];
  DB.ge.fijosLog = [{fecha: '2025-01-05', totalNeto: 1750, totalGross: 1750, personalNeto: 1750, gfNeto: 0, irpfMensual: 175, ret115: 0, retProf111: 0, retribTitular: 0,
    items: [{id: 995001, nombre: 'A 14 PAGAS', importe: 1750, iva: 0, periodicidadMeses: 1, c: 'PERSONAL', titular: 0, employeeId: 1, autoCalc: true, sueldoBruto: 1500, pagas: 14, ssEmpresa: 0, mesesActivos: null, irpfMensual: 175}]}];
  out.conLog = por(2025);
  out.ajusteJunio = geIrpfPagasAjusteMes(2025, 5); out.ajusteMarzo = geIrpfPagasAjusteMes(2025, 2);
  DB.ge.fijos = []; DB.ge.fijosLog = [];
  out.trim = {soloA: trim(out.soloA), AyB: trim(out.AyB), conLog: trim(out.conLog)};
  return out;
});
const suma = a => Math.round(a.reduce((s, x) => s + x, 0) * 100) / 100;
caso('14 pagas: mes normal retiene 150 (una paga) y junio y diciembre 300 (paga + extra)', () => {
  assert.deepEqual(r.soloA, [150, 150, 150, 150, 150, 300, 150, 150, 150, 150, 150, 300]);
});
caso('14 pagas: el 111 trimestral sale 450 / 600 / 450 / 600 (no 525 lineal)', () => {
  assert.deepEqual(r.trim.soloA, [450, 600, 450, 600]);
});
caso('14 pagas: el total del año sigue siendo el devengado (12 × 175 = 2.100)', () => { assert.equal(suma(r.soloA), 2100); });
caso('Un empleado de 12 pagas no cambia: 200 cada mes (600 por trimestre) y se suma al de 14', () => {
  assert.deepEqual(r.trim.AyB, [1050, 1200, 1050, 1200]);
  assert.equal(suma(r.AyB), 2100 + 2400);
});
caso('Con el histórico de gastos fijos (foto de enero con la nómina) sale lo mismo', () => {
  assert.deepEqual(r.conLog, r.soloA);
  assert.equal(r.ajusteJunio, 175 * (24 / 14 - 1)); assert.ok(Math.abs(r.ajusteMarzo - 175 * (12 / 14 - 1)) < 1e-9);
});
await browser.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : `\n✅ ${ok} casos del 111 con 14 pagas pasaron`);
process.exit(fallos ? 1 : 0);
