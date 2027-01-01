// CENTRO DE AYUDA (17/12, plan de trabajo tanda 2): que resuelva las DUDAS GRANDES de un negocio y que todo esté en los tres idiomas.
// Y que no hable de cosas que ya no existen en la app (el «PIN de Gestión» se eliminó a propósito) ni mande a botones que no existen.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const page = await browser.newPage(); await page.setViewport({width:390, height:800});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await page.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'});
await page.waitForFunction(() => typeof HELP_FAQS !== 'undefined' && typeof HELP_TOPIC_GROUPS !== 'undefined', {timeout: 20000});

await caso('Cada pregunta tiene palabras clave y respuesta en es, ca y en', async () => {
  const mal = await page.evaluate(() => { const m = []; HELP_FAQS.forEach((f, k) => ['es','ca','en'].forEach(l => { if(!f.answers[l] || !f.answers[l].trim() || !(f.keywords[l] || []).length) m.push(k + '/' + l); })); return m; });
  assert.deepEqual(mal, []);
});
await caso('Todas las preguntas salen en el índice de temas, y ningún tema apunta a una pregunta que no existe', async () => {
  const r = await page.evaluate(() => { const idx = HELP_TOPIC_GROUPS.flatMap(g => g.items.map(x => x.idx)); return {sinTema: HELP_FAQS.map((_, k) => k).filter(k => !idx.includes(k)), roto: idx.filter(k => !HELP_FAQS[k]), repetidos: idx.filter((k, i) => idx.indexOf(k) !== i)}; });
  assert.deepEqual(r, {sinTema: [], roto: [], repetidos: []});
});
await caso('Están las dudas grandes: empezar, la nube roja, aparato nuevo, sin internet, varios locales, impuestos, anular una venta, perder el PIN', async () => {
  const r = await page.evaluate(() => {
    const buscar = txt => HELP_FAQS.some(f => (f.keywords.es || []).concat(f.keywords.en || []).some(k => k.includes(txt)));
    return ['primer servicio', 'franja roja', 'nuevo aparato', 'sin internet', 'sucursal', 'gestor', 'anular venta', 'pin'].filter(x => !buscar(x));
  });
  assert.deepEqual(r, [], 'faltan: ' + r);
});
// Cada tema del índice tiene que abrir la pregunta que dice (antes todos apuntaban a la anterior): palabra que debe aparecer en las claves de la pregunta.
const ESPERADO = {0:'grupo', 1:'abrir mesa', 2:'reserva', 3:'añadir plato', 4:'extra', 5:'nota', 6:'editar nota', 7:'tanda', 8:'comandas cocina', 9:'cobrar', 10:'take away', 11:'delivery', 12:'pedido online', 13:'cierre de caja',
  14:'carta', 15:'agotado', 16:'configurar extra', 17:'importar', 18:'menu', 19:'crear reserva', 20:'asignar mesa', 21:'llegada', 22:'cliente', 23:'puntos', 24:'mega lista', 25:'ficha tecnica', 26:'stock', 27:'horario del personal', 28:'limpieza',
  29:'promocion', 30:'panel de control', 31:'gestion economica', 32:'pin', 33:'nube', 34:'idioma', 35:'licencia', 36:'tour', 37:'enlace publico', 38:'aforo', 39:'verifactu', 40:'empleado', 41:'reserva no se confirma', 42:'objetivos', 43:'recibo domiciliado', 44:'cambios descartados',
  45:'empezar', 46:'no sincroniza', 47:'nuevo aparato', 48:'sin internet', 49:'varios locales', 50:'impuestos', 51:'anular venta', 52:'informe de horas', 53:'olvido de fichaje'};
await caso('Cada tema del índice abre la pregunta correcta (no la de al lado)', async () => {
  const r = await page.evaluate(esp => { const mal = []; HELP_TOPIC_GROUPS.forEach(g => g.items.forEach(it => { const f = HELP_FAQS[it.idx]; const e = esp[it.idx]; if(!f || !e || !(f.keywords.es || []).some(k => k.includes(e))) mal.push(it.idx + ' «' + it.label.es + '» → ' + (f ? f.keywords.es[0] : 'no existe')); })); return mal; }, ESPERADO);
  assert.deepEqual(r, []);
});
await caso('Nada habla ya del «PIN de Gestión» (se eliminó) ni de cambiar el idioma desde Mi Negocio', async () => {
  const r = await page.evaluate(() => HELP_FAQS.flatMap((f, k) => ['es','ca','en'].filter(l => /PIN de Gesti|Management PIN|PIN de Gestió|idioma[^.]{0,60}desde[^.]{0,20}Mi Negocio|language[^.]{0,60}from[^.]{0,20}My Business/i.test(f.answers[l])).map(l => k + '/' + l)));
  assert.deepEqual(r, []);
});
await caso('La respuesta de perder el PIN cita el botón «¿Olvidaste tu PIN?» tal como se llama en cada idioma', async () => {
  const r = await page.evaluate(() => {
    const f = HELP_FAQS.find(x => (x.keywords.es || []).includes('cambiar pin'));
    const nombre = l => { const d = I18N[l]; return d['access.forgotPinBtn'].replace(/[¿?]/g, ''); };
    return ['es','ca','en'].filter(l => !f.answers[l].replace(/[¿?]/g, '').includes(nombre(l)));
  });
  assert.deepEqual(r, [], 'no cita el botón real en: ' + r);
});
await caso('Los botones de la nube que cita la ayuda existen con ese nombre en cada idioma', async () => {
  const r = await page.evaluate(() => {
    const f = HELP_FAQS.find(x => (x.keywords.es || []).includes('no sincroniza'));
    const claves = ['gate.testCloudNow', 'nube.aviso.reintentar', 'nube.aviso.diagnostico'];
    const falta = [];
    ['es','ca','en'].forEach(l => claves.forEach(c => { const n = I18N[l][c]; if(!n || !f.answers[l].toLowerCase().includes(n.toLowerCase().replace(/[.…]/g, ''))) falta.push(l + ':' + c); }));
    return falta;
  });
  assert.deepEqual(r, [], 'la ayuda no usa el nombre exacto de: ' + r);
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, []));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
