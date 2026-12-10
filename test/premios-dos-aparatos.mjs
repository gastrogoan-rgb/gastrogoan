// GG-053 (resto): premios de fidelidad (`loyaltyRewards`) editados a la vez en dos aparatos, uno de ellos sin red.
// Un aparato = una página con la nube SIMULADA y las funciones reales de fusión (`applyRemoteBlock`), como test/sync-tanda3.mjs.
//  · Con la foto de lo último sincronizado: los dos premios nuevos se conservan, sin duplicar, en AMBOS aparatos.
//  · SIN esa foto (arranque, recarga sin red): antes la nube sustituía la lista entera y el premio de aquí se perdía sin aviso.
//    Ahora los premios se UNEN y, en cartas/menús activos (que no se pueden unir), lo que se pierde se anota en el aviso de descartes.
// Puerto: PUERTO=9131 (por defecto 8950, el de la batería). Sirve dist/ (hay que haber corrido build.sh).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function pagina(){
  const pag = await navegador.newPage();
  await pag.setRequestInterception(true);
  pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  pag.on('pageerror', e => console.log('   pageerror:', String(e.message).slice(0, 140)));
  await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
  await new Promise(r => setTimeout(r, 1500));
  await pag.evaluate(async () => { await dbReadyPromise; });
  await new Promise(r => setTimeout(r, 800));
  return pag;
}
const pag = await pagina();
const ordenados = a => a.slice().sort();
await caso('Dos aparatos sin red añaden premios distintos: tras intercambiar, los dos tienen los dos, sin duplicar', async () => {
  const r = await pag.evaluate(() => {
    const base = ['Postre gratis', 'Entrante gratis'];
    // La nube arranca con la base. A y B (sin red) añaden cada uno el suyo (y los dos añaden además el MISMO «Café»).
    const A = base.concat(['Premio de A', 'Café']), B = base.concat(['Premio de B', 'Café']);
    // B sube primero: la nube pasa a ser B. A recibe B con su foto de la base.
    lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)};
    DB.loyaltyRewards = A.slice();
    applyRemoteBlock('loyaltyRewards', B.slice());
    const aTras = DB.loyaltyRewards.slice();
    // A sube lo fusionado; B (que seguía en B) recibe la nube con su propia foto (la base).
    lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)};
    DB.loyaltyRewards = B.slice();
    applyRemoteBlock('loyaltyRewards', aTras.slice());
    return {aTras, bTras: DB.loyaltyRewards.slice()};
  });
  const todos = ['Café', 'Entrante gratis', 'Postre gratis', 'Premio de A', 'Premio de B'];
  assert.deepEqual(ordenados(r.aTras), todos, 'A perdió algo: ' + JSON.stringify(r));
  assert.deepEqual(ordenados(r.bTras), todos, 'B perdió algo: ' + JSON.stringify(r));
});
await caso('SIN foto de lo último sincronizado: el premio añadido aquí no se pierde (se unen), sin duplicar', async () => {
  const r = await pag.evaluate(() => {
    lastSyncedSnapshot = {};
    DB.loyaltyRewards = ['Postre gratis', 'Premio de A', 'Café'];
    applyRemoteBlock('loyaltyRewards', ['Postre gratis', 'Premio de B', 'Café']);
    return DB.loyaltyRewards.slice();
  });
  assert.deepEqual(ordenados(r), ['Café', 'Postre gratis', 'Premio de A', 'Premio de B'], JSON.stringify(r));
});
await caso('SIN foto, en cartas activas (no se pueden unir): manda la nube y lo que se pierde queda anotado en el aviso de descartes', async () => {
  const r = await pag.evaluate(() => {
    try{ localStorage.removeItem(lsClaveDeNegocio(DESCARTES_LS)); }catch(e){}
    lastSyncedSnapshot = {};
    DB.activeCartaIds = ['carta-a', 'carta-b'];
    applyRemoteBlock('activeCartaIds', ['carta-a']);
    const est = descartesLeer();
    return {lista: DB.activeCartaIds.slice(), n: est.porBloque.activeCartaIds || 0, item: est.items[0] || null};
  });
  assert.deepEqual(r.lista, ['carta-a'], JSON.stringify(r));
  assert.equal(r.n, 1, 'no se anotó el descarte: ' + JSON.stringify(r));
  assert.ok(r.item && r.item.campos.some(c => /carta-b/.test(c.perdido)), JSON.stringify(r.item));
});
await caso('Con foto, lo quitado aquí no vuelve y una baja de la nube entra (lo ya cubierto sigue igual)', async () => {
  const r = await pag.evaluate(() => {
    const base = ['Postre gratis', 'Entrante gratis'];
    lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)}; DB.loyaltyRewards = ['Postre gratis'];
    applyRemoteBlock('loyaltyRewards', base.concat(['Café']));
    return DB.loyaltyRewards.slice();
  });
  assert.deepEqual(r, ['Postre gratis', 'Café']);
});
await caso('La etiqueta del aviso de descartes existe en los tres idiomas', async () => {
  const r = await pag.evaluate(() => ['es', 'ca', 'en'].map(l => { const a = I18N[l]; return a && a['descartes.bloque.loyaltyRewards']; }));
  assert.ok(r.every(Boolean), JSON.stringify(r));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de premios en dos aparatos pasaron');
process.exit(fallos ? 1 : 0);
