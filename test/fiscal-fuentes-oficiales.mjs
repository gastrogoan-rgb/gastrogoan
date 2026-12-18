// 18/12 · Dos dudas fiscales resueltas con FUENTE OFICIAL (BOE texto consolidado y AEAT), cuentas hechas a mano:
//  1) Módulos: la reducción de 1.620 € del art. 32.2.3.º LIRPF NO exige estimación directa (rentas ≤ 8.000 → 1.620; hasta 12.000 baja 0,405 por euro).
//  2) Modelo 130: un año anterior en PÉRDIDAS cuenta como «igual o inferior a 9.000 €» (RIRPF art. 110.3.c) → 100 € por pago; sin ningún dato (0) no se supone nada.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 0.02, `${m}: salió ${a}, esperado ${b}`);
const page = await browser.newPage(); await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|nominatim|zippopotam/.test(r.url()) ? r.abort() : r.continue());
await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'FISPEN01', tenantId: ggBizTenantId('FISPEN01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await page.reload({waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 2000));
await page.evaluate(async () => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, cif:'B12345678'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.license = {code:'FISPEN01', tenantId: ggBizTenantId('FISPEN01')};
  currentFolder = 'gestion'; ownerUnlocked = true; navigate('economia'); await new Promise(r => setTimeout(r, 400));
});
// El mismo negocio de siempre: 2025, 12 meses iguales (10.000 base + 1.000 IVA de ventas; alquiler 500 + 21 %; nómina de coste 2.000 con 300 de IRPF)
async function escenario(forma, extra, lic){
  return page.evaluate(async (forma, extra, lic) => {
    const y = new Date().getFullYear() - 1, dd = n => String(n).padStart(2, '0');
    ['formaJuridica','regimenFiscal','comuneros','incnAnterior','anyo','modalidadDirecta','otrasRentasTitular','hijosTitular','inicioActividad20','territorio','fiscalFijado'].forEach(k => delete DB.business[k]);
    Object.assign(DB.business, {formaJuridica:forma, regimenFiscal:'directa', anyo:2010}, extra || {});
    DB.license = {code:'FISPEN01', tenantId: ggBizTenantId('FISPEN01'), ...(lic ? {fiscal: lic} : {})};
    DB.sales = []; for(let m = 1; m <= 12; m++){ const f = `${y}-${dd(m)}-10`; DB.sales.push({id:'v' + m, date:f, createdAt:f + 'T14:00:00', total:11000, tipo:'mesa', metodoPago:'Tarjeta', items:[{name:'P', qty:1, price:11000, ivaPct:10}]}); }
    DB.ge = DB.ge || {}; DB.ge.config = {}; DB.ge.variables = []; DB.ge.capex = []; DB.ge.fijosLog = []; DB.ge.existencias = {}; DB.ge.otrosIngresos = []; DB.ge.vales = []; DB.ge.obligaciones = {};
    DB.ge.fijos = [{id:1, nombre:'ALQUILER', importe:500, periodicidadMeses:1, categoria:'FIJOS', iva:21},
      {id:2, nombre:'ANA', categoria:'PERSONAL', autoCalc:true, sueldoNeto:1300, irpfPct:15, ssTrabPct:6.5, ssPct:32.15, sueldoBruto:1500, ssEmpresa:500, irpfMensual:300, importe:2000, periodicidadMeses:1, iva:0}];
    snapshotGeFijosNeto(); saveDB(); await new Promise(r => setTimeout(r, 30));
  }, forma, extra, lic);
}
const año = () => new Date().getFullYear() - 1;

// Ayuda: IRPF de una actividad con un perfil dado (no deja rastro en DB.business).
const ir = (rend, bz, opts) => page.evaluate((r, bz, o) => { const b = DB.business; const antes = {...b};
  Object.assign(b, {formaJuridica:'autonomo', regimenFiscal:'directa', modalidadDirecta:'simplificada', otrasRentasTitular:0, hijosTitular:0, inicioActividad20:false, territorio:'general'}, bz || {});
  const v = irpfActividad(r, o || {}); Object.keys(b).forEach(k => delete b[k]); Object.assign(b, antes); return v; }, rend, bz, opts);

// ---------- 1) 130 con el 5 % de difícil justificación ----------
await caso('Módulos: rendimiento 10.000 € → reducción 1.620 − 0,405 × 2.000 = 810 → neto 9.190; 8.000 → 6.380; 12.000 → sin reducción; con 2.000 € de otras rentas y 8.000 de actividad → rentas 10.000 → 810 → 7.190', async () => {
  const r = await page.evaluate(() => { const o = x => irpfActividadDetalle(x.rn, {año: 2025, sinDificilJustificacion: true, otrasRentas: x.otras || 0}).neto;
    return [o({rn: 10000}), o({rn: 8000}), o({rn: 12000}), o({rn: 8000, otras: 2000})]; });
  cerca(r[0], 9190, '10.000'); cerca(r[1], 6380, '8.000'); cerca(r[2], 12000, '12.000'); cerca(r[3], 7190, '8.000 + 2.000');
});
await caso('Estimación directa sigue igual (la reducción de rentas bajas en módulos no toca a quien ya tenía la de 6.498 €)', async () => {
  const r = await page.evaluate(() => { const b = DB.business, g = {...b}; Object.assign(b, {modalidadDirecta: 'normal', otrasRentasTitular: 0}); const n = irpfActividadDetalle(10000, {año: 2025}).neto; Object.keys(b).forEach(k => delete b[k]); Object.assign(b, g); return n; });
  cerca(r, 10000 - 6498, 'directa normal 10.000 (6.498 €)');
});
await caso('130 con el año anterior en PÉRDIDAS: 100 € por pago (T1 neto 1.000 → 200 − 100 = 100); sin datos del año anterior no se supone nada (T1 = 200)', async () => {
  const f = conPerdidas => page.evaluate(conPerdidas => { const b = DB.business, g = {...b}; Object.assign(b, {formaJuridica:'autonomo', regimenFiscal:'directa', modalidadDirecta:'normal', territorio:'general'});
    DB.ge.capex = []; DB.ge.variables = []; DB.ge.fijos = []; DB.ge.fijosLog = [];
    DB.sales = [{id:'1', date:'2025-02-10', total:1100, items:[{name:'x', price:1100, qty:1, ivaPct:10}]}];
    if(conPerdidas) DB.ge.variables = [{id:9001, concepto:'Compras', proveedor:'P', categoria:'MATERIA PRIMA', importe:3000, iva:10, fecha:'2024-06-10', mes:5, 'año':2024}];
    const t1 = GE.pagoACuentaTrimestre(2, 2025); Object.keys(b).forEach(k => delete b[k]); Object.assign(b, g); return t1; }, conPerdidas);
  cerca((await f(true)).importe, 100, 'con pérdidas'); cerca((await f(false)).importe, 200, 'sin datos');
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
