// VENTANAS COMO DIÁLOGO ACCESIBLE (10/12). Toda ventana (`openModal`) debe tener role=dialog, aria-modal, aria-labelledby apuntando a su título,
// recibir el foco al abrir, devolverlo a quien la abrió al cerrar, atrapar Tab y cerrar con Escape por el mismo camino que tocar fuera
// (con «cambios sin guardar» preguntando antes). Se prueba con ventanas reales: oferta, comanda, ficha, vales, un confirm.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO_PRUEBAS || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage(); await page.setViewport({width: 1280, height: 900});
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|nominatim|zippopotam/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/${process.env.PAGINA_PRUEBAS || "dist/index.html"}`, {waitUntil: 'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'ACCES001', tenantId: ggBizTenantId('ACCES001')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0, 10));
});
await page.reload({waitUntil: 'domcontentloaded'}); await w(2000);
await page.evaluate(() => {
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate', 'app-splash'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  DB.providers = [{id: 1, nombre: 'Makro', tel: '600111222', area: 'cocina'}];
  DB.employees = [{id: 5, name: 'Luis', area: 'sala', pin: '', active: true, color: '#DF7039'}];
  DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Salón', plazas: 4}];
  currentFolder = 'cocina'; ownerUnlocked = true; editUnlocked = true; document.body.classList.add('edit-unlocked', 'owner-session');
  // Un botón que hace de «quien abre»: el foco tiene que volver a él.
  const b = document.createElement('button'); b.id = 'abridor'; b.textContent = 'abrir'; b.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:5';
  document.body.appendChild(b);
});
const abierta = () => page.evaluate(() => document.getElementById('modal-overlay').classList.contains('active'));
const tecla = async k => { await page.keyboard.press(k); await w(150); };
const abrir = async js => {
  await page.evaluate(() => { document.getElementById('abridor').focus(); });
  await page.evaluate(js + ';0'); await w(250);
};
const VENTANAS = [
  ['oferta (descripción de plato)', `cartaEdit = {id:1, secciones:[{id:1, platos:[{id:2, name:'Croquetas', price:9}]}]}; openPlatoDescModal(1,2)`],
  ['comanda de mesa', `openTableOrder(1)`],
  ['ficha de proveedor', `openProviderModal(1)`],
  ['ficha de empleado', `openEmployeePersonalCard(5)`],
  ['vales regalo', `openGiftVouchersModal()`],
  ['cartas activas', `openCartasActivasModal()`],
  ['confirm', `window.__c = confirmModal('¿Seguro que quieres seguir?')`]
];
for(const [nombre, js] of VENTANAS){
  await caso(`${nombre}: role, aria-modal, aria-labelledby, foco dentro, Tab atrapado, Escape cierra y el foco vuelve`, async () => {
    await abrir(js);
    assert.ok(await abierta(), 'la ventana no se abrió');
    const a = await page.evaluate(() => {
      const b = document.getElementById('modal-box'), lb = b.getAttribute('aria-labelledby'), t = lb && document.getElementById(lb);
      return {role: b.getAttribute('role'), modal: b.getAttribute('aria-modal'), lb, titulo: t ? t.textContent.trim() : null, dentro: b.contains(document.activeElement)};
    });
    assert.equal(a.role, 'dialog', 'falta role=dialog'); assert.equal(a.modal, 'true', 'falta aria-modal');
    assert.ok(a.lb && a.titulo, 'aria-labelledby no apunta a un título real'); assert.ok(a.dentro, 'el foco no entró en la ventana');
    // Tab atrapado: 40 pulsaciones hacia delante y 40 hacia atrás sin salir nunca.
    for(let i = 0; i < 40; i++){
      await page.keyboard.press('Tab');
      if(!await page.evaluate(() => document.getElementById('modal-box').contains(document.activeElement))) throw new Error('Tab sacó el foco de la ventana (pulsación ' + (i + 1) + ')');
    }
    for(let i = 0; i < 40; i++){
      await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
      if(!await page.evaluate(() => document.getElementById('modal-box').contains(document.activeElement))) throw new Error('Mayús+Tab sacó el foco de la ventana (pulsación ' + (i + 1) + ')');
    }
    await tecla('Escape');
    assert.equal(await abierta(), false, 'Escape no cerró la ventana');
    const vuelve = await page.evaluate(() => document.activeElement && document.activeElement.id);
    assert.equal(vuelve, 'abridor', 'el foco no volvió a quien abrió la ventana (' + vuelve + ')');
    return a.titulo.slice(0, 40);
  });
}
await caso('confirm: Escape lo resuelve como cancelar (la promesa no se queda colgada)', async () => {
  await abrir(`window.__r = 'pendiente'; confirmModal('¿Seguro?').then(v => { window.__r = v; })`);
  await tecla('Escape');
  const r = await page.evaluate(() => window.__r);
  assert.equal(r, false, 'la promesa del confirm no se resolvió con false: ' + r);
});
await caso('CAMBIOS SIN GUARDAR: Escape pregunta, «Seguir editando» conserva lo escrito y el aviso atrapa Tab', async () => {
  await abrir(`openProviderModal(1)`);
  const campo = await page.evaluate(() => { const i = [...document.querySelectorAll('#modal-box input[type=text], #modal-box input:not([type])')].find(x => x.offsetParent); return i && i.id ? '#' + i.id : null; });
  assert.ok(campo, 'no hay campo de texto');
  await page.click(campo); await page.evaluate(s => document.querySelector(s).select(), campo); await page.keyboard.sendCharacter('Cambio de prueba');
  await tecla('Escape');
  assert.equal(await page.evaluate(() => !!document.getElementById('gg-salida-sobre')), true, 'Escape no preguntó por los cambios sin guardar');
  assert.equal(await abierta(), true, 'la ventana se cerró sin preguntar');
  const lab = await page.evaluate(() => { const d = document.getElementById('gg-salida-sobre'); const t = document.getElementById(d.getAttribute('aria-labelledby') || ''); return {titulo: t && t.textContent.trim(), role: d.getAttribute('role')}; });
  assert.equal(lab.role, 'dialog'); assert.ok(lab.titulo, 'el aviso no tiene aria-labelledby válido');
  for(let i = 0; i < 12; i++){
    await page.keyboard.press('Tab');
    if(!await page.evaluate(() => document.getElementById('gg-salida-sobre').contains(document.activeElement))) throw new Error('Tab salió del aviso (' + (i + 1) + ')');
  }
  await tecla('Escape'); // Escape sobre el aviso = Seguir editando
  assert.equal(await page.evaluate(() => !!document.getElementById('gg-salida-sobre')), false, 'Escape no cerró el aviso');
  assert.equal(await abierta(), true, 'la ventana se cerró');
  assert.equal(await page.evaluate(s => document.querySelector(s).value, campo), 'Cambio de prueba', 'se perdió lo escrito');
  assert.equal(await page.evaluate(() => document.getElementById('modal-box').contains(document.activeElement)), true, 'el foco no volvió a la ventana');
  await tecla('Escape'); // otra vez pregunta
  await page.evaluate(() => { const b = [...document.querySelectorAll('#gg-salida-sobre .btn')].find(x => (x.getAttribute('onclick') || '').includes('descartar')); b && b.click(); });
  await w(300);
  assert.equal(await abierta(), false, 'no cerró tras «Salir sin guardar»');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'abridor', 'el foco no volvió a quien abrió');
});
await caso('menú flotante ⋯ dentro de una ventana: Escape cierra el menú y NO la ventana', async () => {
  await abrir(`openProviderModal(1)`);
  await page.evaluate(() => { const m = document.createElement('div'); m.className = 'mn-menu'; m.innerHTML = '<button id="mn-x">x</button>'; document.body.appendChild(m); m.querySelector('button').focus();
    document.addEventListener('keydown', function f(e){ if(e.key === 'Escape'){ m.remove(); document.removeEventListener('keydown', f); } }); });
  await tecla('Escape');
  assert.equal(await abierta(), true, 'Escape cerró la ventana en vez del menú');
  await page.evaluate(() => closeModal());
});
await caso('sin errores de página', async () => { assert.deepEqual(errs, []); });
await browser.close();
console.log(fallos ? `\n${fallos} fallos` : '\nTodas las ventanas son diálogos accesibles');
process.exit(fallos ? 1 : 0);
