// T8 (17/12): filtrar clientes por CÓDIGO POSTAL y por EDAD (sumados al filtro de arriba) y usar esos mismos segmentos en Novedades.
// Hoy = fecha del sistema. Fechas de nacimiento relativas a hoy para que la prueba no caduque:
//   Ana  CP 08001, nacida hace 22 años + 3 meses → 22 (Menos de 25)     · Bea  CP 08001, hace 30 años → 30 (25 a 34)
//   Carla CP 08002, hace 40 años → 40 (35 a 44)                        · Dani CP 08002, sin fecha → sin dato
//   Eva  CP 08001, año futuro (2999) → sin dato (no se inventa una edad) · Fran CP 08003, hace 70 años → 70 (55 o más), sin permiso de marketing
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'CLISEG001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true;
  const nac = (anios, meses = 0) => { const d = new Date(); d.setFullYear(d.getFullYear() - anios); d.setMonth(d.getMonth() - meses); return dateStr(d); };
  const C = (id, name, cp, cumpleanos, extra) => ({id, name, phone:'600000' + String(id).padStart(3, '0'), email: name.toLowerCase() + '@x.es', cp, cumpleanos, notes:'', allergies:'', points:0, ...extra});
  DB.clients = [C(1,'Ana','08001', nac(22, 3)), C(2,'Bea','08001', nac(30)), C(3,'Carla','08002', nac(40)), C(4,'Dani','08002',''), C(5,'Eva','08001','2999-01-01'), C(6,'Fran','08003', nac(70), {marketingConsent:false})];
  DB.sales = []; saveDB(); currentFolder = 'sala'; clientesFiltro = ''; clientesCp = ''; clientesEdad = ''; clientesBusca = ''; clientesPantalla = 'lista'; navigate('clientes');
});
await esperar(600);
const fijar = async (cp, edad) => { await page.evaluate((cp, edad) => { clSetCp(cp); clSetEdad(edad); }, cp, edad); await esperar(250); return page.evaluate(() => [...document.querySelectorAll('#clientes-content .cl-grid .cl-card-nom b')].map(b => b.textContent.trim())); };

await caso('La edad sale de la fecha de nacimiento: 22 · 30 · 40 · sin dato (vacío y año futuro) · 70', async () => {
  const r = await page.evaluate(() => DB.clients.map(c => clEdadDe(c)));
  assert.deepEqual(r, [22, 30, 40, null, null, 70]);
});
await caso('Los dos desplegables están en la cabecera con su cuenta, y cada código postal sale una vez', async () => {
  const r = await page.evaluate(() => ({cp: [...document.querySelectorAll('#clientes-cp option')].map(o => o.textContent.trim()), ed: [...document.querySelectorAll('#clientes-edad option')].map(o => o.textContent.trim())}));
  assert.deepEqual(r.cp, ['Cualquier código postal', '08001 (3)', '08002 (2)', '08003 (1)']);
  assert.deepEqual(r.ed.map(x => x.replace(/\s*\(\d+\)$/, '')), ['Cualquier edad', 'Menos de 25', '25 a 34', '35 a 44', '45 a 54', '55 o más', 'Sin fecha de nacimiento']);
  assert.deepEqual(r.ed.map(x => (/\((\d+)\)$/.exec(x) || [])[1]), [undefined, '1', '1', '1', '0', '1', '2']);
});
await caso('Filtrar por código postal: 08001 → Ana, Bea y Eva', async () => {
  const r = await fijar('08001', '');
  assert.deepEqual(r.map(x => x).sort(), ['Ana', 'Bea', 'Eva'], JSON.stringify(r));
});
await caso('Filtrar por edad: «25 a 34» → solo Bea; «Sin fecha» → Dani y Eva', async () => {
  let r = await fijar('', '25'); assert.deepEqual(r.map(x => x), ['Bea'], JSON.stringify(r));
  r = await fijar('', 'sin'); assert.deepEqual(r.map(x => x).sort(), ['Dani', 'Eva'], JSON.stringify(r));
});
await caso('Los dos a la vez se SUMAN (y): 08001 y «Menos de 25» → solo Ana; 08002 y «25 a 34» → nadie', async () => {
  let r = await fijar('08001', 'u25'); assert.deepEqual(r.map(x => x), ['Ana'], JSON.stringify(r));
  r = await fijar('08002', '25'); assert.deepEqual(r, [], JSON.stringify(r));
});
await caso('Se suman también al filtro de arriba («Sin permiso de marketing» + 08003 → Fran)', async () => {
  await page.evaluate(() => clSetFiltro('noconsent')); 
  const r = await fijar('08003', '');
  assert.deepEqual(r.map(x => x), ['Fran'], JSON.stringify(r));
  await page.evaluate(() => clSetFiltro(''));
});
await caso('«Enviar novedad a este grupo» abre Novedades con el segmento puesto (código postal y edad), y con dos segmentos pide elegir uno', async () => {
  await fijar('08001', '');
  const r = await page.evaluate(() => { clEnviarNovedadASegmento(); return {tipo: nvC().seg.tipo, cp: nvC().seg.cp}; });
  assert.deepEqual(r, {tipo:'cp', cp:'08001'});
  await page.evaluate(() => { navigate('clientes'); });
  await fijar('', '35');
  const e = await page.evaluate(() => { clEnviarNovedadASegmento(); return {tipo: nvC().seg.tipo, edad: nvC().seg.edad}; });
  assert.deepEqual(e, {tipo:'edad', edad:'35'});
  await page.evaluate(() => navigate('clientes')); await fijar('08001', '25');
  const dos = await page.evaluate(() => { const antes = nvC().seg.tipo; clEnviarNovedadASegmento(); return {igual: nvC().seg.tipo === antes, toast: document.querySelector('.toast')?.innerText || ''}; });
  assert.ok(dos.igual && /solo un segmento/i.test(dos.toast), JSON.stringify(dos));
});
await caso('Novedades: «Por edad» calcula la audiencia con el mismo criterio y deja fuera a quien no aceptó novedades', async () => {
  const r = await page.evaluate(() => {
    const base = nvCampanaVacia();
    const calc = (edad) => nvCalcular({...base, seg: {tipo:'edad', cp:'', edad}, incluidos: [], excluidos: []}).destinatarios.map(x => x.name).sort();
    return {u25: calc('u25'), t55: calc('55'), nada: calc(''), todos: nvCalcular({...base, seg:{tipo:'todos', cp:''}, incluidos:[], excluidos:[]}).destinatarios.length};
  });
  assert.deepEqual(r.u25, ['Ana']); assert.deepEqual(r.t55, [], 'Fran (70) no aceptó novedades: fuera'); assert.deepEqual(r.nada, []); assert.equal(r.todos, 5);
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
