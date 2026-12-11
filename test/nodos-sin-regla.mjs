// GG-050: la web pública y la app no pueden escribir/leer nodos de public/{id}/ que las reglas
// de cada negocio no declaran (se rechazan en silencio: función muerta que parece existir).
// El aviso de saturación escribía en saturationEvents, sin regla: se quitó entero.
import fs from 'node:fs';
import assert from 'node:assert/strict';
let fallos = 0;
function caso(n, fn){ try{ fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const reglas = JSON.parse(fs.readFileSync('reglas/reglas-de-cada-negocio.json', 'utf8'));
let publicas = null;
(function buscar(o){ if(o && typeof o === 'object') for(const [k, v] of Object.entries(o)){ if(k === 'public' && v && typeof v === 'object'){ publicas = Object.keys(v['$publicId'] || v); } else buscar(v); } })(reglas);
const web = fs.readFileSync('reservagastrogoan.html', 'utf8');
const app = fs.readFileSync('js/core.js', 'utf8');
caso('Las reglas de cada negocio declaran el bloque public/{id}', () => assert.ok(publicas && publicas.includes('requests')));
caso('Todo nodo de public/{id}/ que usa la web pública tiene regla', () => {
  const usados = new Set([...web.matchAll(/publicId\s*\+\s*'\/([A-Za-z]+)/g)].map(m => m[1]));
  const sin = [...usados].filter(n => !publicas.includes(n));
  assert.deepEqual(sin, [], 'sin regla: ' + sin.join(', '));
});
caso('Todo nodo de public/{id}/ que usa la app tiene regla', () => {
  const usados = new Set([...app.matchAll(/'gastrogoan\/public\/'\s*\+\s*\w+\s*\+\s*'\/([A-Za-z]+)/g)].map(m => m[1]));
  const sin = [...usados].filter(n => !publicas.includes(n));
  assert.deepEqual(sin, [], 'sin regla: ' + sin.join(', '));
});
caso('El aviso de saturación muerto ya no existe (ni escritura, ni lectura, ni aviso)', () => {
  for(const [n, t] of [['web', web], ['core', app]]) assert.ok(!/saturationEvents|anotarPosibleSaturacion|comprobarSaturacionPublica/.test(t.replace(/\/\*[\s\S]*?\*\//g, '')), n);
});
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de nodos sin regla pasaron');
process.exit(fallos ? 1 : 0);
