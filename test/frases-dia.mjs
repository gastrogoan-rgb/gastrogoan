// Frases del día (js/frases.js): solo del sector gastronómico, con fuente, sin repetir, en los tres idiomas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let fallos = 0;
function caso(nombre, fn){
  try{ const d = fn(); console.log('✅ ' + nombre + (d ? '  → ' + d : '')); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ⤷ ' + e.message); }
}

const src = readFileSync(new URL('../js/frases.js', import.meta.url), 'utf8');
const { FRASES_DIA, fraseDelDia } = new Function(src + '\nreturn {FRASES_DIA, fraseDelDia};')();

// 16/12 (bloque 1): solo gente del sector gastronómico y solo citas con fuente comprobada. Si no llegan a 365, el ciclo se repite.
const NO_SECTOR = ['Shakespeare','Cervantes','Swift','Pope','Goethe','Chesterton','Rabelais','Herrick','Kimmerer','Woolf','Shaw','Tolkien','Wilde','Molière','Dickens','Hemingway','Agustín','Lincoln','Washington','Franklin','Emerson','Thoreau','Séneca','Marco Aurelio','Homero','Hebreos','Gusteau','Batali'];
caso('hay al menos 250 frases', () => { assert.ok(FRASES_DIA.length >= 250, 'son ' + FRASES_DIA.length); return String(FRASES_DIA.length); });
caso('cada frase tiene texto en es, ca y en, autor y fuente', () => {
  FRASES_DIA.forEach((f, i) => { ['es','ca','en','a','f'].forEach(k => assert.ok(String(f[k] || '').trim(), 'falta ' + k + ' en la ' + i)); });
  return 'completas';
});
caso('ninguna frase sin fuente («aportada») ni de fuera del sector', () => {
  FRASES_DIA.forEach(f => {
    assert.ok(!/aportada/i.test(f.f), 'sin fuente: ' + f.a + ' · ' + f.es);
    assert.ok(!NO_SECTOR.some(n => f.a.includes(n)), 'no es del sector: ' + f.a);
  });
  return 'ok';
});
caso('ninguna frase se repite (castellano e inglés)', () => {
  assert.equal(new Set(FRASES_DIA.map(f => f.es)).size, FRASES_DIA.length, 'repetidas en es');
  assert.equal(new Set(FRASES_DIA.map(f => f.en)).size, FRASES_DIA.length, 'repetidas en en');
});
caso('en un año salen todas antes de repetir ninguna', () => {
  const vistas = new Set();
  for(let d = 0; d < FRASES_DIA.length; d++) vistas.add(fraseDelDia(new Date(2026, 0, 1 + d, 12)).es);
  assert.equal(vistas.size, FRASES_DIA.length, 'solo ' + vistas.size + ' distintas');
});

console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ todas las frases del día pasaron');
process.exit(fallos ? 1 : 0);
