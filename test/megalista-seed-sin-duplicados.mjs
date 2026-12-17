// T5·c (17/12, GG-123): el catálogo base que reciben las licencias nuevas NO trae productos repetidos, en ningún idioma ni
// área, ni aun comparando sin tildes/plurales/paréntesis; los ids de la siembra son estables (dos aparatos que siembran por
// separado generan los mismos y la fusión no duplica); y la detección de duplicados de Mega Lista encuentra uno a propósito.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
for(const lang of ['es', 'ca', 'en']){
  await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
  await page.evaluate(l => localStorage.setItem('gastrogoan_lang', l), lang);
  await page.reload({waitUntil:'domcontentloaded'}); await esperar(1500);
  await caso(`Catálogo base en «${lang}»: sin repetidos dentro de cada área ni entre las dos (mismo nombre laxo + unidad)`, async () => {
    const r = await page.evaluate(() => {
      const todo = [], dentro = [];
      for(const area of ['cocina', 'sala']){
        const seed = buildBaseIngredientsSeed(area, 1).ingredients;
        todo.push(...seed.map(i => ({...i, area})));
        const m = {}; seed.forEach(i => { const k = ingNombreClave(i.name, true) + '|' + i.unit; (m[k] = m[k] || []).push(i.name); });
        dentro.push(...Object.values(m).filter(v => v.length > 1).map(v => area + ':' + v.join(' = ')));
      }
      return {n: todo.length, dentro, grupos: megalistaDuplicados(todo).map(g => g.map(i => i.area + ':' + i.name))};
    });
    assert.ok(r.n > 250, 'el catálogo está completo: ' + r.n);
    assert.deepEqual(r.dentro, [], JSON.stringify(r.dentro));
    assert.deepEqual(r.grupos, [], JSON.stringify(r.grupos));
  });
}
await caso('Los ids de la siembra son estables: sembrar dos veces da los mismos ids (la fusión de dos aparatos no los duplica)', async () => {
  const r = await page.evaluate(() => {
    const a = buildBaseIngredientsSeed('cocina', 1).ingredients.map(i => i.id), b = buildBaseIngredientsSeed('cocina', 999).ingredients.map(i => i.id);
    const s = buildBaseIngredientsSeed('sala', 1).ingredients.map(i => i.id);
    return {igual: JSON.stringify(a) === JSON.stringify(b), choque: a.filter(x => s.includes(x)).length, unicos: new Set(a).size === a.length};
  });
  assert.deepEqual(r, {igual: true, choque: 0, unicos: true}, JSON.stringify(r));
});
await caso('Un duplicado metido a mano («Tomate (lata)» y «Tomates», misma unidad) sí lo detecta la Mega Lista', async () => {
  const r = await page.evaluate(() => megalistaDuplicados([{id:1, name:'Tomate (lata)', unit:'kg', area:'cocina'}, {id:2, name:'Tomates', unit:'kg', area:'cocina'}, {id:3, name:'Tomate', unit:'L', area:'cocina'}]).map(g => g.map(i => i.id)));
  assert.equal(r.length, 1); assert.deepEqual([...r[0]].sort(), [1, 2]);
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
