// GG-042 (DT-022): la herramienta de mantenimiento del panel de admin. Estática: sus barandillas tienen que estar siempre. ✅ = presentes.
import fs from 'fs';
import assert from 'node:assert/strict';
const s = fs.readFileSync(new URL('../generador-licencias.html', import.meta.url), 'utf8');
let fallos = 0;
function caso(n, fn){ try{ fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
caso('Hay pestaña «Plataforma» y las tres acciones', () => { for(const x of ['tab-plataforma', 'view-plataforma', 'platMedir()', 'platCopia()', 'platBorrar()']) assert.ok(s.includes(x), 'falta ' + x); });
caso('Medir solo lee (consultas superficiales) y no escribe', () => { const i = s.indexOf('async function platMedir'), j = s.indexOf('async function platCopia'); const b = s.slice(i, j); assert.ok(/shallow/.test(s.slice(s.indexOf('async function platRest'), i)) && !/\.remove\(|\.set\(|\.update\(/.test(b)); });
caso('Borrar exige copia previa y escribir BORRAR, y solo toca los migrados', () => {
  const b = s.slice(s.indexOf('async function platBorrar'), s.indexOf('function doLogout'));
  assert.ok(/copiaHecha/.test(b) && /'BORRAR'/.test(b) && /filter\(f => f\.migrado\)/.test(b));
});
caso('Solo cuenta como migrado un negocio con guía hacia OTRA base de datos', () => { assert.ok(/guia\.databaseURL !== PLATFORM_FIREBASE_CONFIG\.databaseURL/.test(s)); });
if(!fallos) console.log('\n✅ las barandillas del mantenimiento de la plataforma están');
process.exit(fallos ? 1 : 0);
