// EL PASE contra un Firebase de verdad (emulador, con las reglas REALES de cada negocio):
//   la app deja su resumen → la interfaz lo lee → la interfaz apunta algo → otro aparato lo ve → un corte de red no pierde nada.
// VN_TEST=pase-nube.mjs bash test/emulador/run-ventas.sh
// La interfaz no está en este repositorio (es público): sin PASE_WEB=<carpeta de la interfaz ya compilada, con salida.mjs> solo se prueba la parte de la app.
import puppeteer from 'puppeteer-core';
import http from 'node:http';
const PDB = process.env.VN_DB || '9000', PAUTH = process.env.VN_AUTH || '9099', PWEB = process.env.VN_WEB || '8951', SDKD = process.env.VN_DB ? '__sdk_vn' : '__sdk';
const DBURL = `http://127.0.0.1:${PDB}/?ns=demo-gastrogoan`, NUBE = 'https://prueba-default-rtdb.firebaseio.com';
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const res = []; const ok = (n, c, d) => { res.push(!!c); console.log((c ? '✅' : '❌') + ' ' + n + (d ? '  → ' + d : '')); };
const H = {Authorization: 'Bearer owner'}, w = ms => new Promise(r => setTimeout(r, ms));
const lee = async r => (await fetch(`http://127.0.0.1:${PDB}/${r}.json?ns=demo-gastrogoan`, {headers: H})).json();
const hasta = async (f, ms = 9000) => { const t = Date.now(); let v; do{ v = await f().catch(() => null); if(v) return v; await w(300); }while(Date.now() - t < ms); return v; };
for(const ns of ['demo-gastrogoan', 'demo-plataforma']) await fetch(`http://127.0.0.1:${PDB}/.json?ns=${ns}`, {method: 'DELETE', headers: H});

/* ═══ La app ═══ */
async function app(code, conPase){
  const page = await (await browser.createBrowserContext()).newPage(); await page.setCacheEnabled(false);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', q => { const m = q.url().match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/); q.continue(m ? {url: `http://localhost:${PWEB}/${SDKD}/` + m[1]} : {}); });
  await page.evaluateOnNewDocument(p => { const iv = setInterval(() => { try{ if(typeof PLATFORM_FIREBASE_CONFIG !== 'undefined'){ PLATFORM_FIREBASE_CONFIG.databaseURL = `http://127.0.0.1:${p}/?ns=demo-plataforma`; clearInterval(iv); } }catch(e){} }, 5); setTimeout(() => clearInterval(iv), 4000); }, PDB);
  await page.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await page.evaluate(async ({code, dburl, conPase}) => {
    await dbReadyPromise;
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'jefe', authKey: 'k', pinHash: 'h'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    Object.assign(DB.business, {name: 'Casa Prueba', netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true, ownFirebase: {apiKey: 'fake', databaseURL: dburl}});
    if(conPase) Object.assign(DB.business, {plan360: true, plan360StartDate: addDaysStr(todayStr(), -10)});
    await saveDB();
  }, {code, dburl: DBURL, conPase});
  for(let i = 0; i < 6; i++){
    await page.reload({waitUntil: 'domcontentloaded'});
    if(await hasta(() => page.evaluate(() => typeof cloudRef !== 'undefined' && !!cloudRef && socketConnected && !!lastSyncedSnapshot), 13000)) break;
  }
  await page.evaluate(() => { ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove()); });
  return {page, errs, t: await page.evaluate(() => getTenantId())};
}
const A = await app('PASENUBE1', true);
await A.page.evaluate(async () => {
  const ayer = addDaysStr(todayStr(), -1);
  DB.sales = [{id: 'v1', date: ayer, createdAt: new Date(ayer + 'T14:10:00').toISOString(), total: 88, subtotal: 80, tipo: 'mesa', pax: 4, metodoPago: 'Efectivo', pagos: [], items: [{name: 'Arroz', price: 22, qty: 4, ivaPct: 10, costeUnitario: 6}]}];
  await saveDB();
});
const n1 = await hasta(() => A.page.evaluate(() => paseSubir(true)));
const R = `gastrogoan/tenants/${A.t}/pase`, ayer = await A.page.evaluate(() => addDaysStr(todayStr(), -1)), hoy = await A.page.evaluate(() => todayStr());
let nube = await lee(R + '/app');
ok('La app deja su resumen con las reglas reales del negocio', n1 > 0 && nube && nube.i && nube.i.n === 'Casa Prueba' && nube.d[ayer].v === 80 && nube.d[ayer].g === 4, `${n1} rutas, ayer ${nube && nube.d && nube.d[ayer] && nube.d[ayer].v} €`);
const n2 = await A.page.evaluate(() => paseSubir(true));
ok('Si no ha cambiado nada, solo renueva la hora', n2 === 1, `${n2} ruta`);
await A.page.evaluate(async a => { DB.sales.push({...DB.sales[0], id: 'v2', total: 22, items: [{...DB.sales[0].items[0], qty: 1}], pax: 1}); await saveDB(); paseUltimo = 0; paseUltimoTodo = Date.now(); }, ayer);
const n3 = await A.page.evaluate(() => paseSubir()); nube = await lee(R + '/app');
ok('Una venta más sube solo ese día', n3 === 2 && nube.d[ayer].v === 100, `${n3} rutas, ayer ${nube.d[ayer].v} €`);
const antes = JSON.stringify((await lee(`gastrogoan/tenants/${A.t}/db`)) || {}).includes('"pase"');
ok('No ensucia los datos de la app: va aparte de db', !antes);
const B = await app('SINPASE01', false);
const nb = await B.page.evaluate(() => paseSubir(true));
ok('Un negocio sin El Pase no escribe nada', nb === false && (await lee(`gastrogoan/tenants/${B.t}/pase`)) === null);

/* ═══ La interfaz ═══ */
if(process.env.PASE_WEB){
  const web = (await import(process.env.PASE_WEB + '/salida.mjs')).default;
  const sv = http.createServer(async (q, s) => { const x = await web.fetch(new Request('http://x' + q.url, {method: q.method})); s.writeHead(x.status, Object.fromEntries(x.headers)); s.end(Buffer.from(await x.arrayBuffer())); });
  await new Promise(r => sv.listen(0, r)); const U = `http://localhost:${sv.address().port}`;
  const enlace = await A.page.evaluate(n => { const x = DB.business.ownFirebase; DB.business.ownFirebase = {apiKey: 'clave-de-mentira-para-la-prueba', databaseURL: n}; const e = paseEnlace(); DB.business.ownFirebase = x; return e; }, NUBE);
  const llave = '#' + enlace.split('#')[1];
  async function pase(){
    const page = await (await browser.createBrowserContext()).newPage(); const errs = [], D = {page, errs, red: true}; page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if(m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
    await page.setRequestInterception(true);
    page.on('request', q => {
      const u = q.url();
      if(!/firebaseio|googleapis/.test(u)) return q.continue();
      if(process.env.VN_DEBUG) console.log('   [red]', q.method(), u.slice(0, 110));
      if(!D.red) return q.abort();
      if(u.startsWith(NUBE)) return q.continue({url: u.replace(NUBE, `http://127.0.0.1:${PDB}`) + '&ns=demo-gastrogoan'});
      q.continue({url: u.replace('https://', `http://127.0.0.1:${PAUTH}/`)});
    });
    return D;
  }
  const P = await pase(), Q = await pase();
  await P.page.goto(U + '/' + llave, {waitUntil: 'load'});
  ok('La llave se quita de la dirección al momento', (await P.page.evaluate(() => location.href)) === U + '/');
  ok('Lee lo que dejó la app', await hasta(() => P.page.evaluate(a => EP.nube.app.d && EP.nube.app.d[a] && EP.nube.app.d[a].v === 100 && EP.nube.nombre() === 'Casa Prueba', ayer)));
  await P.page.evaluate(h => { const a = EP.nube.lee('agenda') || {items: {}, notas: {}}; a.items = a.items || {}; a.items.t1 = {t: 'Llamar al gestor', k: 'tarea', d: h}; EP.nube.guarda('agenda', a); }, hoy);
  ok('Lo apuntado llega a la nube del negocio', await hasta(async () => ((await lee(R + '/tu/agenda/items/t1')) || {}).t === 'Llamar al gestor'));
  await Q.page.goto(U + '/' + llave, {waitUntil: 'load'});
  ok('Otro aparato lo ve', await hasta(() => Q.page.evaluate(() => ((EP.nube.lee('agenda') || {}).items || {}).t1)));
  Q.red = false;
  await Q.page.evaluate(h => { const a = EP.nube.lee('agenda'); a.items.t2 = {t: 'Apuntado sin conexión', k: 'tarea', d: h}; EP.nube.guarda('agenda', a); }, hoy); await w(800);
  await P.page.evaluate(h => { const a = EP.nube.lee('agenda'); a.items.t3 = {t: 'Mientras el otro estaba sin red', k: 'tarea', d: h}; delete a.items.t1; EP.nube.guarda('agenda', a); }, hoy); await w(800);
  ok('Sin conexión no se pierde lo apuntado, y se sabe que falta por subir', await Q.page.evaluate(() => EP.nube.estado().pendiente === 1 && !!EP.nube.lee('agenda').items.t2));
  Q.red = true; await Q.page.evaluate(() => EP.nube.ya()); await w(1500); await P.page.evaluate(() => EP.nube.ya()); await w(800);
  const [a, b] = await Promise.all([P, Q].map(d => d.page.evaluate(() => Object.keys(EP.nube.lee('agenda').items).sort().join())));
  ok('Al volver, los dos aparatos tienen lo mismo y lo borrado no vuelve', a === 't2,t3' && b === 't2,t3', `${a} / ${b}`);
  // Un papel de 1,5 MB subido en uno se abre idéntico en el otro, y al borrarlo no queda en la nube
  if(await P.page.evaluate(() => !!EP.archivo)){
    const sha = `async b => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await b.arrayBuffer()))].join()`;
    const h1 = await P.page.evaluate(`(async () => { const u = new Uint8Array(1.5e6); for(let i = 0; i < u.length; i += 65536) crypto.getRandomValues(u.subarray(i, Math.min(u.length, i + 65536))); u.set([37, 80, 68, 70]); const b = new Blob([u], {type: 'application/pdf'}), o = EP.docs.lee(); await EP.archivo.pon('doc1', b); o.f.doc1 = {t: 'Papel de prueba', k: 'otro', g: 'otros', x: 'pdf', z: b.size, f: '2027-01-01', c: 1}; EP.nube.guarda('docs', o); EP.archivo.empuja(); return (${sha})(b); })()`);
    ok('Un archivo sube a la nube del negocio, a trozos', await hasta(async () => ((await lee(R + '/tu/docs/f/doc1')) || {}).up === 3 && Object.keys((await lee(R + '/archivos/doc1')) || {}).length === 3));
    await Q.page.evaluate(() => EP.nube.ya()); await w(800);
    ok('Y el otro aparato abre el mismo', h1 === await Q.page.evaluate(`(async () => (${sha})(await EP.archivo.trae('doc1', EP.docs.uno('doc1'))))()`));
    await P.page.evaluate(() => { const o = EP.docs.lee(); delete o.f.doc1; EP.nube.guarda('docs', o); EP.archivo.borra('doc1'); const k = Object.keys(localStorage).find(x => x.startsWith('elpase.borra')), b = JSON.parse(localStorage.getItem(k)); for(const i in b) b[i] -= 7e4; localStorage.setItem(k, JSON.stringify(b)); EP.archivo.empuja(); });
    ok('Al quitarlo, no queda en la nube', await hasta(async () => !(await lee(R + '/archivos/doc1')) && !(await lee(R + '/tu/docs/f/doc1'))));
  }
  await Q.page.reload({waitUntil: 'load'}); await w(1200);
  ok('Al recargar sigue conectado, sin volver a abrirlo desde la app', await Q.page.evaluate(() => EP.nube.conectada() && EP.nube.nombre() === 'Casa Prueba'));
  await Q.page.evaluate(() => { localStorage.setItem('elpase.visto.v1', String(Date.now() - 9 * 36e5)); }); await Q.page.reload({waitUntil: 'load'}); await w(500);
  ok('Tras 8 horas sin usarlo se cierra y no deja nada del negocio en el aparato', await Q.page.evaluate(() => !EP.nube.conectada() && EP.nube.cerrada() && EP.nube.lee('agenda') == null && !/gestor|Casa Prueba|conexi/.test(JSON.stringify({...localStorage}))));
  await Q.page.goto('about:blank'); await Q.page.goto(U + '/' + llave, {waitUntil: 'load'});
  ok('Y se vuelve a abrir desde la app con todo', await hasta(() => Q.page.evaluate(() => EP.nube.conectada() && !EP.nube.cerrada() && !!((EP.nube.lee('agenda') || {}).items || {}).t2)));
  ok('Un enlace roto no rompe nada', await (async () => { const Z = await pase(); await Z.page.goto(U + '/#abre=esto-no-es-una-llave', {waitUntil: 'load'}); await w(400); return !(await Z.page.evaluate(() => EP.nube.conectada())) && !Z.errs.length; })());
  ok('Sin errores en la interfaz', !P.errs.length && !Q.errs.length, [...P.errs, ...Q.errs].slice(0, 3).join(' | '));
  sv.close();
}else console.log('   (sin PASE_WEB: la interfaz no se ha probado)');
ok('Sin errores en la app', !A.errs.length && !B.errs.length, [...A.errs, ...B.errs].slice(0, 3).join(' | '));
await browser.close();
const mal = res.filter(x => !x).length;
console.log(`\n${res.length - mal} de ${res.length}`); process.exit(mal ? 1 : 0);
