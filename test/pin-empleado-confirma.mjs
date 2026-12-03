// 3/12 (decisión del dueño): el personal con permiso confirma las acciones delicadas con SU PROPIO PIN; el PIN del negocio se mantiene; el de otro compañero NO vale. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const montar = (sesion) => pag.evaluate(async (sesion) => {
  const cod = 'PINTEST1'; localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: cod, tenantId: ggBizTenantId(cod)})); DB.license = {code: cod, tenantId: ggBizTenantId(cod)};
  DB.business.pin = hashPin('9999', cod); DB.business.pinSet = true;
  DB.employees = [{id: 1, name: 'Ana', area: 'sala', active: true, pin: hashPin('4321', cod)}, {id: 2, name: 'Luis', area: 'sala', active: true, pin: hashPin('1111', cod)}];
  localStorage.setItem('gastrogoan_access_session', JSON.stringify(sesion.tipo === 'owner' ? {type: 'owner', ts: Date.now()} : {type: 'employee', employeeId: 1, ts: Date.now()}));
  window.__ejecutado = []; window.showToast = m => window.__ejecutado.push('toast:' + m);
}, sesion);
const probar = (pin) => pag.evaluate(async (pin) => {
  window.__ejecutado = [];
  await requestBusinessPinAction('Anular', 'Anular algo', p => window.__ejecutado.push('accion:' + p));
  const campo = document.getElementById('biz-pin-action-input'); if(!campo){ return {modal: false, ejecutado: window.__ejecutado.slice()}; }
  campo.value = pin; await confirmBusinessPinAction(); closeModal();
  return {modal: true, ejecutado: window.__ejecutado.filter(x => x.startsWith('accion')), rechazo: window.__ejecutado.some(x => x.startsWith('toast'))};
}, pin);
await caso('Empleado con sesión (Ana): con SU PROPIO PIN la acción se ejecuta', async () => { await montar({tipo: 'emp'}); const r = await probar('4321'); assert.equal(r.modal, true); assert.deepEqual(r.ejecutado, ['accion:4321']); });
await caso('Empleado: con el PIN del NEGOCIO también (clave de apoyo)', async () => { const r = await probar('9999'); assert.deepEqual(r.ejecutado, ['accion:9999']); });
await caso('Empleado: con el PIN de OTRO compañero (Luis) NO vale, ni con uno inventado', async () => {
  const r1 = await probar('1111'), r2 = await probar('0000'); assert.deepEqual(r1.ejecutado, []); assert.equal(r1.rechazo, true); assert.deepEqual(r2.ejecutado, []);
});
await caso('Las barreras internas (accionSensibleAutorizada) siguen la misma regla: su PIN y el del negocio sí; el de otro, no', async () => {
  const r = await pag.evaluate(() => [accionSensibleAutorizada('4321'), accionSensibleAutorizada('9999'), accionSensibleAutorizada('1111'), accionSensibleAutorizada('0000')]);
  assert.deepEqual(r, [true, true, false, false]);
});
await caso('Propietario: sin PIN, solo un «¿seguro?» (como siempre)', async () => {
  await montar({tipo: 'owner'});
  const r = await pag.evaluate(async () => { document.body.classList.add('owner-session'); window.confirmModal = async () => true; window.__ejecutado = []; await requestBusinessPinAction('Anular', 'x', p => window.__ejecutado.push('accion:' + p)); return {campo: !!document.getElementById('biz-pin-action-input'), e: window.__ejecutado.slice()}; });
  assert.equal(r.campo, false); assert.deepEqual(r.e, ['accion:null']); await pag.evaluate(() => document.body.classList.remove('owner-session'));
});
await caso('Empleado dado de baja (inactivo): su PIN deja de valer; sin sesión de empleado identificada solo vale el del negocio', async () => {
  await montar({tipo: 'emp'});
  await pag.evaluate(() => { DB.employees[0].active = false; });
  const r = await pag.evaluate(() => [accionSensibleAutorizada('4321'), accionSensibleAutorizada('9999')]);
  assert.deepEqual(r, [false, true]);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del PIN propio del empleado pasaron');
process.exit(fallos ? 1 : 0);
