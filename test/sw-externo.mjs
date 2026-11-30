// El service worker NO debe interceptar lo que no es de su dominio (30/11).
// Interceptaba el SDK de Firebase (gstatic.com) con un fetch propio, que se rige por el `connect-src` de la CSP del propio sw.js. Esa CSP no incluía
// gstatic, así que desde la 2.ª carga (cuando el service worker ya controla la página) el SDK no cargaba: «falta de conexión» al canjear, el asistente de
// nube pidiendo configurarlo a mano y el negocio vacío — solo en el navegador de siempre, nunca en incógnito. Ninguna prueba lo veía.
import assert from 'node:assert/strict';
import fs from 'node:fs';
let fallos = 0;
function caso(n, fn){ try{ fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const sw = fs.readFileSync('sw.js', 'utf8');
caso('sw.js deja pasar lo que no es de su dominio (sin respondWith)', () => {
  const i = sw.indexOf("url.origin !== self.location.origin");
  assert.ok(i > 0, 'falta la salida temprana para otros orígenes');
  const antesDelPrimerRespond = sw.indexOf('respondWith');
  assert.ok(i < antesDelPrimerRespond, 'la salida temprana debe estar ANTES de cualquier respondWith');
});
for(const f of ['deploy/app/public/_headers', 'deploy/admin/public/_headers', 'deploy/reservas/public/_headers', 'servidor/fase1/Caddyfile']){
  caso('connect-src de ' + f + ' permite gstatic (por si algo vuelve a pedirlo desde un worker)', () => {
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(/connect-src 'self' https:\/\/www\.gstatic\.com/.test(s), 'falta https://www.gstatic.com en connect-src');
  });
}
console.log('\n' + (fallos ? `❌ ${fallos} fallaron` : '✅ los 5 casos pasaron'));
process.exit(fallos ? 1 : 0);
