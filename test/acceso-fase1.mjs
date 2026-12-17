// Tanda del 5/12, fase 1 (DT-016 a DT-018): «Cambiar contraseña» pide el PIN actual (GGGG no), PIN corto obligatorio de cambiar, y conexión obligatoria tras 7 días
// con aviso desde el día 5 y entrada de emergencia. Nadie se queda fuera: sin conexión siempre hay una salida. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 4000));   // deja pasar el arranque (la pantalla de acceso cierra cualquier ventana abierta)
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const DIA = 86400000;
await caso('Estados de conexión: 3 días ok, 5-6 aviso, 7 o más caducado, y la emergencia de 24 h lo deja pasar', async () => {
  const r = await pag.evaluate((DIA) => {
    const est = d => { localStorage.setItem(OWNER_VERIF_LS, String(Date.now() - d * DIA - 1000)); localStorage.removeItem(OWNER_EMERG_LS); return ownerConexionEstado().estado; };
    const out = {d3: est(3), d5: est(5), d6: est(6), d7: est(7), d30: est(30)};
    ownerEmergenciaActivar(); out.emerg = ownerConexionEstado().estado;
    localStorage.setItem(OWNER_EMERG_LS, String(Date.now() - 1000)); out.emergPasada = ownerConexionEstado().estado;
    localStorage.removeItem(OWNER_VERIF_LS); out.sinMarca = ownerConexionEstado().estado;   // aparato recién actualizado: empieza hoy
    ownerMarcarVerificado(); out.tras = ownerConexionEstado().estado;
    return out;
  }, DIA);
  assert.deepEqual(r, {d3: 'ok', d5: 'aviso', d6: 'aviso', d7: 'caducado', d30: 'caducado', emerg: 'ok', emergPasada: 'caducado', sinMarca: 'ok', tras: 'ok'});
});
await caso('Un PIN de 6 o más no abre nada; uno corto abre el cambio obligatorio SIN botón de cerrar y con «Cerrar sesión»', async () => {
  const r = await pag.evaluate(async () => {
    setOwnerLogin('casapaco', 'AK'.repeat(10), '1234');
    const largo = await ownerExigirPinLargo('abc123');
    let resuelto = null; ownerExigirPinLargo('1234').then(v => { resuelto = v; });
    await new Promise(r => setTimeout(r, 200));
    const modal = document.querySelector('.modal-overlay.active, .modal-overlay');
    const txt = modal ? modal.innerText : '';
    const tieneX = !!(modal && modal.querySelector('.modal-close'));
    ownerPinObligatorioSalir(false); await new Promise(r => setTimeout(r, 100));
    return {largo, corto: txt.slice(0, 120), tieneX, resuelto};
  });
  assert.equal(r.largo, true); assert.ok(/demasiado corto|too short|massa curt/i.test(r.corto), r.corto); assert.equal(r.tieneX, false); assert.equal(r.resuelto, false);
});
await caso('Sin conexión el PIN corto no deja a nadie fuera: aparece «Entrar sin conexión» y resuelve true', async () => {
  const r = await pag.evaluate(async () => {
    Object.defineProperty(navigator, 'onLine', {value: false, configurable: true});
    let resuelto = null; ownerExigirPinLargo('1234').then(v => { resuelto = v; });
    await new Promise(r => setTimeout(r, 400));
    const b = document.getElementById('owner-pin-skip-btn'); const visible = !!(b && b.style.display !== 'none');
    if(b) b.click(); await new Promise(r => setTimeout(r, 100));
    Object.defineProperty(navigator, 'onLine', {value: true, configurable: true});
    return {visible, resuelto};
  });
  assert.equal(r.visible, true, JSON.stringify(r)); assert.equal(r.resuelto, true, JSON.stringify(r));
});
await caso('Cambiar contraseña pide el PIN actual: con uno equivocado no cambia nada; con el bueno sí', async () => {
  const r = await pag.evaluate(async () => {
    setOwnerLogin('casapaco', 'AK'.repeat(10), 'secreto77');
    let llamadas = 0; const orig = window.changeOwnerAccessPin; window.changeOwnerAccessPin = async () => { llamadas++; return {ok: true}; };
    promptChangeOwnerPassword(); await new Promise(r => setTimeout(r, 200));
    const pideActual = !!document.getElementById('owner-cur-pass');
    const f = (id, v) => { document.getElementById(id).value = v; };
    f('owner-cur-pass', 'equivocado'); f('owner-new-pass-1', 'nuevo1234'); f('owner-new-pass-2', 'nuevo1234');
    await confirmChangeOwnerPassword(); const tras1 = llamadas;
    f('owner-cur-pass', 'secreto77'); await confirmChangeOwnerPassword(); const tras2 = llamadas;
    window.changeOwnerAccessPin = orig;
    return {pideActual, tras1, tras2};
  });
  assert.equal(r.pideActual, true); assert.equal(r.tras1, 0); assert.equal(r.tras2, 1);
});
await caso('En el alta (primer cambio) NO se pide el PIN actual: acaba de teclearlo', async () => {
  const r = await pag.evaluate(async () => { closeModal(); promptChangeOwnerPassword(true); await new Promise(r => setTimeout(r, 200)); const v = !!document.getElementById('owner-cur-pass'); closeModal(); return v; });
  assert.equal(r, false);
});
await caso('GGGG sigue sin pedir el PIN actual (el código existe para quien no lo recuerda)', async () => {
  const s = await pag.evaluate(() => confirmOwnerAccessInterno.toString());
  const i = s.indexOf('MASTER_RESET_CODE'); const j = s.indexOf('changeOwnerAccessPin', i);
  assert.ok(i > 0 && j > i && !/owner-cur-pass|PIN actual/.test(s.slice(i, j)));
});
await caso('Con 8 días sin comprobar y sin conexión: si rechaza la emergencia no entra; si la acepta entra y queda anotada', async () => {
  const r = await pag.evaluate(async (DIA) => {
    setOwnerLogin('casapaco', 'AK'.repeat(10), 'secreto77');
    localStorage.setItem(OWNER_VERIF_LS, String(Date.now() - 8 * DIA)); localStorage.removeItem(OWNER_EMERG_LS);
    window.ownerLoginSigueVigente = async () => null;   // sin internet
    let entro = 0; window.enterAsOwner = () => { entro++; };
    document.body.insertAdjacentHTML('beforeend', '<input id="acc-owner-user" value="casapaco"><input id="acc-owner-pin" value="secreto77"><div id="acc-owner-error"></div>');
    window.confirmModal = async () => false; await confirmOwnerAccess(); const rechaza = entro;
    window.confirmModal = async () => true; await confirmOwnerAccess(); const acepta = entro;
    return {rechaza, acepta, emerg: Number(localStorage.getItem(OWNER_EMERG_LS)) > Date.now()};
  }, DIA);
  assert.equal(r.rechaza, 0); assert.equal(r.acepta, 1); assert.equal(r.emerg, true);
});
await caso('Con internet (la nube confirma la cuenta) entra sin avisos aunque hayan pasado 30 días, y se apunta la comprobación', async () => {
  const r = await pag.evaluate(async (DIA) => {
    localStorage.setItem(OWNER_VERIF_LS, String(Date.now() - 30 * DIA)); localStorage.removeItem(OWNER_EMERG_LS);
    window.ownerLoginSigueVigente = async () => { ownerMarcarVerificado(); return true; };
    let entro = 0; window.enterAsOwner = () => { entro++; }; let preguntas = 0; window.confirmModal = async () => { preguntas++; return false; };
    await confirmOwnerAccess();
    return {entro, preguntas, estado: ownerConexionEstado().estado};
  }, DIA);
  assert.equal(r.entro, 1); assert.equal(r.preguntas, 0); assert.equal(r.estado, 'ok');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del acceso del propietario fase 1 pasaron');
process.exit(fallos ? 1 : 0);
