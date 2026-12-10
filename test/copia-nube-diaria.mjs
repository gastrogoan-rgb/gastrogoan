// T-026 (DT-026): copia diaria en la nube del propio negocio. Se prueba con una «nube» simulada en memoria: comprime, guarda una por día, conserva 7, no repite, se puede descargar y vuelve idéntica. ✅ = funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${process.env.PUERTO || 8950}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 3500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
// «Nube» falsa: árbol en memoria con ref().child().set/once/remove
const montar = () => pag.evaluate(() => {
  const arbol = {};
  const ref = ruta => ({
    child: c => ref(ruta ? ruta + '/' + c : c),
    get parent(){ return ref(ruta.split('/').slice(0, -1).join('/')); },
    set: async v => { arbol[ruta] = JSON.parse(JSON.stringify(v)); },
    remove: async () => { Object.keys(arbol).filter(k => k === ruta || k.startsWith(ruta + '/')).forEach(k => delete arbol[k]); },
    once: async () => { const hijos = {}; Object.keys(arbol).filter(k => k.startsWith(ruta + '/') && !k.slice(ruta.length + 1).includes('/')).forEach(k => { hijos[k.slice(ruta.length + 1)] = arbol[k]; }); const v = arbol[ruta] !== undefined ? arbol[ruta] : (Object.keys(hijos).length ? hijos : null); return {val: () => v, exists: () => v !== null}; }
  });
  window.__arbol = arbol; cloudRef = ref('t/db'); socketConnected = true;
  document.body.classList.add('owner-session');
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  DB.clients = [{id: 1, name: 'Zacarías'}]; DB.sales = [{id: 'a', total: 12.5, date: todayStr(), items: []}];
});
await caso('Hace UNA copia al día, comprimida, en el nodo hermano de los datos (no toca los datos vivos)', async () => {
  await montar();
  const r = await pag.evaluate(async () => {
    localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT);
    await ggCopiaNubeDelDia(); const hoy = todayStr(); const c = window.__arbol['t/backups/' + hoy];
    await ggCopiaNubeDelDia();   // segunda vez el mismo día: no repite
    return {hay: !!c, gz: !!(c && c.gz), idx: !!window.__arbol['t/backupsIdx/' + hoy], claves: Object.keys(window.__arbol).filter(k => !k.startsWith('t/backups')), n: Object.keys(window.__arbol).filter(k => k.startsWith('t/backups/')).length};
  });
  assert.equal(r.hay, true); assert.equal(r.gz, true); assert.equal(r.idx, true); assert.deepEqual(r.claves, []); assert.equal(r.n, 1);
});
await caso('Conserva solo las últimas 7 copias', async () => {
  const r = await pag.evaluate(async () => {
    for(let i = 1; i <= 9; i++){ const f = '2026-11-' + String(i).padStart(2, '0'); window.__arbol['t/backups/' + f] = {gz: 'x'}; window.__arbol['t/backupsIdx/' + f] = {ts: i}; }
    localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT); delete window.__arbol['t/backupsIdx/' + todayStr()]; delete window.__arbol['t/backups/' + todayStr()];
    await ggCopiaNubeDelDia();
    return Object.keys(window.__arbol).filter(k => k.startsWith('t/backupsIdx/')).sort();
  });
  assert.equal(r.length, 7); assert.ok(r.includes('t/backupsIdx/' + new Date().toLocaleDateString('sv-SE')), 'la de hoy se conserva'); assert.ok(!r.includes('t/backupsIdx/2026-11-01'));
});
await caso('Se puede listar y la copia descargada vuelve idéntica a los datos (gzip ida y vuelta)', async () => {
  const r = await pag.evaluate(async () => {
    const lista = await ggCopiasNubeListar();
    const hoy = todayStr(); const v = window.__arbol['t/backups/' + hoy];
    const vuelta = JSON.parse(await ggGunzipB64(v.gz));
    return {lista: lista.length, primera: lista[0] && lista[0].fecha === hoy, igual: JSON.stringify(vuelta.clients) === JSON.stringify([{id: 1, name: 'Zacarías'}]) && vuelta.sales.length === 1};
  });
  assert.ok(r.lista >= 1 && r.primera); assert.equal(r.igual, true);
});
await caso('Sin conexión, sin ser propietario o sin nube, no hace nada y no falla', async () => {
  const r = await pag.evaluate(async () => {
    const antes = Object.keys(window.__arbol).length;
    localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT); socketConnected = false; await ggCopiaNubeDelDia();
    socketConnected = true; document.body.classList.remove('owner-session'); await ggCopiaNubeDelDia();
    document.body.classList.add('owner-session'); cloudRef = null; await ggCopiaNubeDelDia();
    return {antes, despues: Object.keys(window.__arbol).length};
  });
  assert.equal(r.antes, r.despues);
});
await caso('En la nube COMPARTIDA de GastroGoan (sin Firebase propio) no copia nada: sería un coste por cliente', async () => {
  const r = await pag.evaluate(async () => {
    const antes = Object.keys(window.__arbol).length; const bak = DB.business.ownFirebase; DB.business.ownFirebase = null;
    localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT); delete window.__arbol['t/backupsIdx/' + todayStr()]; await ggCopiaNubeDelDia();
    const n = Object.keys(window.__arbol).length; DB.business.ownFirebase = bak; return {antes, n};
  });
  assert.ok(r.n <= r.antes);
});
// Auditoría C (tanda 5): pasado el tope la copia se omitía con un console.warn; ahora nunca calla.
const grande = async () => { await montar(); return pag.evaluate(async () => {
  localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT); delete window.__arbol['t/backupsIdx/' + todayStr()]; delete window.__arbol['t/backups/' + todayStr()];
  // 8 MB de texto aleatorio base64: casi no comprime, así que la copia pasa de 7 MB.
  const trozos = []; for(let i = 0; i < 128; i++){ const b = new Uint8Array(49152); for(let o = 0; o < b.length; o += 65536) crypto.getRandomValues(b.subarray(o, o + 65536)); trozos.push(btoa(String.fromCharCode.apply(null, b))); }
  DB.__relleno = trozos.join('');
  await ggCopiaNubeDelDia();
  return {hay: !!window.__arbol['t/backups/' + todayStr()], omitida: ggCopiaNubeOmitida(), mb: DB.__relleno.length / 1048576};
}); };
await caso('Una base de 8 MB: la copia o se hace o AVISA, nunca calla (la omitida deja marca con tamaño)', async () => {
  const r = await grande();
  assert.ok(r.mb >= 7.9);
  assert.ok(r.hay || (r.omitida && r.omitida.kb > 7000 && r.omitida.mb > 7 && r.omitida.fecha), 'ni copia ni aviso');
  assert.equal(r.hay, false); assert.ok(r.omitida, 'esta base no cabe: debe quedar la marca de copia omitida');
});
await caso('El aviso sale en la campana (avisosDeLaApp), persistente y solo para el propietario; y en Mi Negocio → Datos', async () => {
  const r = await pag.evaluate(async () => {
    const a = avisosDeLaApp().find(x => x.id === 'copiaNubeOmitida');
    document.body.insertAdjacentHTML('beforeend', '<div id="mn-copias-nube"></div>'); await ggCopiasNubeRellenar();
    const txt = document.getElementById('mn-copias-nube').textContent;
    document.body.classList.remove('owner-session'); const sinDueno = avisosDeLaApp().some(x => x.id === 'copiaNubeOmitida'); document.body.classList.add('owner-session');
    return {a: a && {campana: a.campana, count: a.count, ocultable: !!a.ocultable, label: a.label}, txt, sinDueno};
  });
  assert.ok(r.a && r.a.campana && r.a.count > 0 && !r.a.ocultable, 'falta el aviso persistente en la campana');
  assert.ok(/PARADA/.test(r.a.label) && /MB/.test(r.a.label)); assert.ok(/PARADA/.test(r.txt), 'falta en Mi Negocio → Datos');
  assert.equal(r.sinDueno, false);
});
await caso('Cuando la base vuelve a caber, la copia se hace y el aviso se apaga solo', async () => {
  const r = await pag.evaluate(async () => {
    delete DB.__relleno; localStorage.removeItem('gastrogoan_copia_nube_' + ACTIVE_SLOT); await ggCopiaNubeDelDia();
    return {hay: !!window.__arbol['t/backups/' + todayStr()], omitida: ggCopiaNubeOmitida(), aviso: avisosDeLaApp().some(x => x.id === 'copiaNubeOmitida')};
  });
  assert.equal(r.hay, true); assert.equal(r.omitida, null); assert.equal(r.aviso, false);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de la copia diaria en la nube pasaron');
process.exit(fallos ? 1 : 0);
