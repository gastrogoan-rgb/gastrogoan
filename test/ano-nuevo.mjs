// NOCHEVIEJA (25/12, auditoría): la app se queda abierta y cambia el año con el servicio en marcha. Reloj fijado en la página.
// Se cobra a las 23:50 y a las 00:15 por la ventana de cobro de verdad: cada venta en su día, números de ticket sin repetir ni saltar, y las dos en el
// mismo cierre. Y en el año nuevo las pantallas con tablas oficiales de otro año lo avisan, y el índice de inicio de actividad (módulos) corre un año.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900});
await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__ir = iso => { window.__off = new R(iso).getTime() - R.now(); }; window.__ir('2026-12-31T23:50:00');
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'ANO001', tenantId: ggBizTenantId('ANO001')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_backup_reminder_day', '2026-12-31');
});
await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
await p.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {}; window.openCashDrawerOnSale = () => {}; window.confirmModal = async () => true;
  DB.sales = []; DB.cashClosures = []; DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Salón', plazas: 4}];
});
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const cobra = id => p.evaluate(id => {
  DB.tpvOrders = [{id, tableId: 1, tipo: 'mesa', status: 'abierta', pax: 2, tandas: [], createdAt: new Date().toISOString(), items: [{lineId: 'l' + id, name: 'Menú', price: 45, qty: 2, ivaPct: 10, estado: 'entregado', marchada: 2}]}];
  openPaymentModal(id); document.getElementById('payment-method').value = 'Tarjeta'; finalizeCharge(id);
  const v = DB.sales[DB.sales.length - 1]; closeModal(); return v && {fecha: v.date, num: v.ticketNum, total: v.total};
}, id);
const a = await cobra(101), b = await cobra(102);
await p.evaluate(() => window.__ir('2027-01-01T00:15:00'));
const c = await cobra(103), d = await cobra(104);
await caso('Cada venta lleva su día: 31/12 antes de las 12 y 1/1 después', () => assert.deepEqual([a.fecha, b.fecha, c.fecha, d.fecha], ['2026-12-31', '2026-12-31', '2027-01-01', '2027-01-01']));
await caso('Cuatro tickets, cuatro números distintos', () => assert.equal(new Set([a.num, b.num, c.num, d.num]).size, 4, [a.num, b.num, c.num, d.num].join(' ')));
await caso('Dentro de cada año la numeración es correlativa', () => { const n = x => +x.num.split('-').pop(); assert.equal(n(b), n(a) + 1); assert.equal(n(d), n(c) + 1); });
await caso('El cierre de las 00:15 recoge las cuatro (360 €)', async () => assert.equal(await p.evaluate(() => computeClosureTotals(getSalesForClosure()).total), 360));
await caso('En la Gestión de 2027 la facturación de enero es la de enero, no la de la noche entera', async () => assert.deepEqual(await p.evaluate(() => [geFacturacionNetaMes(2026, 11), geFacturacionNetaMes(2027, 0)].map(x => Math.round(x * 100) / 100)), [163.64, 163.64]));
const modulos = async iso => p.evaluate(iso => {
  window.__ir(iso); DB.business.formaJuridica = 'autonomo'; DB.business.regimenFiscal = 'modulos';
  currentFolder = 'gestion'; navigate('economia'); GE.tab('modulos');
  return {aviso: (document.querySelector('#ge-modulos .gg-aviso-tablas') || {}).innerText || ''};
}, iso);
const m26 = await modulos('2026-12-31T12:00:00'), m27 = await modulos('2027-01-01T12:00:00');
// Los módulos de 2027 ya están publicados y cargados (Orden HAC/1161/2026): el aviso vuelve en 2028 mientras no se carguen los de ese año.
const m28 = await modulos('2028-01-01T12:00:00');
await caso('Módulos: en 2026 y 2027 sin aviso (sus tablas están); en 2028 dice que son las de 2027', () => { assert.equal(m26.aviso, ''); assert.equal(m27.aviso, ''); assert.match(m28.aviso, /para 2028: las cuantías de los módulos.*\(de 2027\)/); });
const nomina = iso => p.evaluate(iso => { window.__ir(iso); return typeof GE.avisoTablas === 'function' ? GE.avisoTablas('nomina') : null; }, iso);
await caso('Nómina: en 2027 nombra solo lo que falta por publicar (la Orden de cotización), no el salario mínimo, que ya está', async () => { assert.equal(await nomina('2026-06-01T12:00:00'), ''); const n = await nomina('2027-01-02T12:00:00'); assert.match(n, /base máxima de cotización.*\(de 2026\)/); assert.doesNotMatch(n, /salario mínimo/); });
const indice = (iso, ini) => p.evaluate((iso, ini) => { window.__ir(iso); return GE.indiceInicio(ini); }, iso, ini);
await caso('Índice de inicio de actividad: 0,80 el primer año, 0,90 el segundo y nada después, también en 2027', async () => assert.deepEqual([
  await indice('2026-06-01T12:00:00', '2026'), await indice('2026-06-01T12:00:00', '2025'), await indice('2026-06-01T12:00:00', '2024'),
  await indice('2027-06-01T12:00:00', '2027'), await indice('2027-06-01T12:00:00', '2026'), await indice('2027-06-01T12:00:00', '2025')], [0.8, 0.9, 1, 0.8, 0.9, 1]));
await caso('Sin errores de JavaScript', () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ el cambio de año no rompe nada');
process.exit(fallos ? 1 : 0);
