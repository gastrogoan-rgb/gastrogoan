// SEGUNDO SERVIDOR CON CONMUTACIÓN (GG-120, docs/SEGUNDO-SERVIDOR-FAILOVER.md). Puertos propios: 9150-9159.
//
// Qué demuestra y, sobre todo, qué NO (la guía lo dice igual): dos registros A cubren «el servidor no acepta conexiones» y nada más.
//   1. El generador: el cloud-init de la fase 1 sale idéntico (nada de lo probado cambió) y los de la fase 2 son válidos, caben en Hetzner,
//      llevan la CSP intacta y el reenvío de desafíos del certificado (y Oracle lo suyo).
//   2. Un cliente REAL (curl con dos direcciones, que reintenta como un navegador) pasa al segundo servidor si el primero rechaza la
//      conexión. Y los tres casos en que NO lo hace (el primero acepta y no contesta, contesta 503, contesta la web rota) — por eso existe el
//      vigilante del DNS, cuya lógica se prueba aquí también (no la llamada a la API de Cloudflare, que no se ha ejecutado).
//   3. El Caddyfile del par: reenvía el desafío al otro servidor, no se queda en bucle y el resto sube a https (con Caddy de verdad, si está).
//   4. Si caen LOS DOS, la web ya visitada sigue abriendo desde la copia del service worker (sw-reservas.js, como test/sw-reservas.mjs),
//      con un Chromium real cuyo «DNS» es un proxy que prueba las dos direcciones en orden.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { spawn, execFile, execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decidir, sondear } from '../servidor/fase2/dns-vigilante-worker.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const w = ms => new Promise(r => setTimeout(r, ms));
let fallos = 0;
const caso = async (n, fn) => { try { const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); } catch (e) { fallos++; console.log('❌ ' + n + '\n   ⤷ ' + String(e.stack || e.message).split('\n').slice(0, 3).join('\n     ')); } };
// ⚠️ curl va ASÍNCRONO: los servidores de la prueba viven en este mismo proceso, y un spawnSync los dejaría sin atender.
const correr = (cmd, args) => new Promise(r => execFile(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 24 }, (e, so) => r({ status: e ? (typeof e.code === 'number' ? e.code : 1) : 0, stdout: so || '' })));
const hijos = [];
const matar = () => { for (const h of hijos) { try { h.kill('SIGKILL'); } catch (e) {} } };
process.on('exit', matar);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-failover-'));

/* ══ 1. El generador ══ */
const gen = (...a) => execFileSync('python3', a, { cwd: RAIZ }).toString();
await caso('La fase 1 NO cambia: regenerarla da exactamente el mismo cloud-init que está publicado', () => {
  const salida = path.join(tmp, 'f1.yaml');
  gen('servidor/fase1/generar-cloud-init.py', '--salida', salida);
  assert.equal(fs.readFileSync(salida, 'utf8'), leer('servidor/fase1/cloud-init.yaml'), 'el generador parametrizado cambió el cloud-init de la fase 1');
});
await caso('Actualizar el servidor 10 veces sin que cambie la web NUNCA borra la versión en uso (404 del 30/11 y del 26/12)', () => {
  const repo = path.join(tmp, 'web'), base = path.join(tmp, 'srv'), pub = path.join(repo, 'deploy/reservas/public');
  const git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=p', '-c', 'user.email=p@p', ...a]).toString().trim();
  fs.mkdirSync(pub, { recursive: true }); fs.writeFileSync(path.join(pub, 'index.html'), 'web'); execFileSync('git', ['init', '-q', '-b', 'main', repo]);
  for (let i = 0; i < 10; i++) {
    fs.writeFileSync(path.join(repo, 'nota.txt'), String(i)); git('add', '-A'); git('commit', '-qm', 'n' + i);
    execFileSync('bash', [path.join(RAIZ, 'servidor/fase1/gg-actualizar.sh')], { env: { ...process.env, GG_BASE: base, GG_REPO: 'file://' + repo }, stdio: 'ignore' });
    assert.ok(fs.existsSync(path.join(base, 'sitios/reservas/index.html')), 'publicación ' + (i + 1) + ': el servidor se queda sin web');
  }
  assert.equal(fs.readdirSync(path.join(base, 'sitios/versiones')).length, 3, 'debe guardar 3 versiones');
});
const F2 = { h: 'servidor/fase2/cloud-init-servidor2-hetzner.yaml', o: 'servidor/fase2/cloud-init-servidor2-oracle.yaml', s1: 'servidor/fase2/cloud-init-servidor1-con-par.yaml' };
await caso('Los cloud-init de la fase 2 están al día con sus fuentes (generar.py los regenera idénticos)', () => {
  const antes = Object.values(F2).map(leer);
  gen('servidor/fase2/generar.py');
  Object.values(F2).forEach((f, i) => assert.equal(leer(f), antes[i], f + ' desactualizado: python3 servidor/fase2/generar.py'));
});
await caso('Son YAML válidos, caben en «user data» de Hetzner (32.768 B), sin llaves ni contraseñas', () => {
  for (const f of Object.values(F2)) {
    const t = leer(f);
    assert.ok(Buffer.byteLength(t) < 32768, f + ' pesa demasiado');
    const r = spawnSync('python3', ['-c', 'import sys,yaml;d=yaml.safe_load(open(sys.argv[1]));assert d["write_files"] and d["runcmd"]', path.join(RAIZ, f)]);
    assert.equal(r.status, 0, f + ' no es un YAML de cloud-config válido: ' + r.stderr);
    assert.ok(!/(PRIVATE KEY|ssh-rsa|ssh-ed25519|password:|passwd:|api[_-]?token|secret)/i.test(t), f + ' lleva algo que parece un secreto');
    assert.ok(t.startsWith('#cloud-config'), f);
  }
});
await caso('La fase 2 solo difiere de la 1 en el bloque del par (Hetzner) y además en la IP de prueba y el firewall (Oracle)', () => {
  const quita = t => t.split('\n');
  const base = quita(leer('servidor/fase1/cloud-init.yaml'));
  const h = quita(leer(F2.h));
  const nuevas = h.filter(l => !base.includes(l));
  assert.ok(nuevas.length > 5 && nuevas.length < 40, 'cambios inesperados: ' + nuevas.length);
  assert.ok(nuevas.some(l => l.includes('reverse_proxy http://par1.reservas.gastrogoan.com:80')), 'el servidor 2 no reenvía al servidor 1');
  assert.ok(nuevas.every(l => !/curl|apt|caddy_|sha512|ufw/.test(l)), 'cambió algo del arranque ya probado: ' + nuevas.filter(l => /curl|apt|caddy_|sha512|ufw/.test(l)).join(' | '));
  const o = quita(leer(F2.o)).filter(l => !h.includes(l));
  assert.ok(o.some(l => l.includes('api.ipify.org')) && o.some(l => l.includes('iptables -I INPUT')), 'Oracle sin su IP de prueba / firewall');
  assert.ok(!leer(F2.h).includes('ipify') && !leer(F2.h).includes('iptables'), 'Hetzner no debe llevar lo de Oracle');
  assert.ok(leer(F2.s1).includes('http://par2.reservas.gastrogoan.com:80'), 'servidor 1 recreado debe reenviar al 2');
});
await caso('La CSP del Caddyfile de la fase 2 es la misma que la de _headers (se genera de la de la fase 1)', () => {
  const csp = leer('deploy/reservas/public/_headers').match(/Content-Security-Policy:\s*(.+)/)[1].trim();
  for (const f of Object.values(F2)) assert.ok(leer(f).includes(csp), f + ' sin la CSP vigente');
});

/* ══ 2. Un cliente con dos direcciones ══ */
// Dos «servidores» en dos direcciones distintas del mismo puerto (todo 127.0.0.0/8 es loopback), como dos IP de proveedores distintos.
const P = 9151, A1 = '127.0.0.2', A2 = '127.0.0.3';
const pagina = '<!doctype html><title>reservas</title>' + '<p>web</p>'.repeat(2500);
function servidor(ip, modo, etiqueta) {
  const sockets = new Set(); const est = { visitas: 0 };
  const s = http.createServer((req, res) => {
    est.visitas++;
    if (modo === 'cuelga') return;                                        // acepta y no contesta nunca
    if (modo === '503') { res.writeHead(503); return res.end('Service Unavailable'); }
    if (modo === 'rota') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<h1>It works</h1>'); }
    res.writeHead(200, { 'content-type': 'text/html', 'x-servidor': etiqueta }); res.end(pagina);
  });
  s.on('connection', c => { sockets.add(c); c.on('close', () => sockets.delete(c)); });
  return new Promise(r => s.listen(P, ip, () => r({ est, cerrar: () => new Promise(f => { sockets.forEach(c => c.destroy()); s.close(f); }) })));
}
const curl = async (maxT = 4) => {
  const r = await correr('curl', ['-s', '-i', '--noproxy', '*', '--max-time', String(maxT), '--connect-timeout', '2', '--resolve', `reservas.prueba:${P}:${A1},${A2}`, `http://reservas.prueba:${P}/`]);
  return { fin: r.status, salida: r.stdout || '' };
};
const quien = o => (o.salida.match(/x-servidor: (\S+)/i) || [])[1];
await caso('Los dos arriba: contesta el primero de la lista', async () => {
  const a = await servidor(A1, 'ok', 'uno'), b = await servidor(A2, 'ok', 'dos');
  try { const o = await curl(); assert.equal(o.fin, 0); assert.equal(quien(o), 'uno'); } finally { await a.cerrar(); await b.cerrar(); }
});
await caso('El primero RECHAZA la conexión (apagado, puerto cerrado): el cliente prueba el segundo y la web abre', async () => {
  const b = await servidor(A2, 'ok', 'dos');
  try { const o = await curl(); assert.equal(o.fin, 0, 'curl no llegó al segundo'); assert.equal(quien(o), 'dos'); assert.match(o.salida, /HTTP\/1\.[01] 200/); } finally { await b.cerrar(); }
});
await caso('Y al revés: cae el segundo y el primero sigue sirviendo', async () => {
  const a = await servidor(A1, 'ok', 'uno');
  try { const o = await curl(); assert.equal(quien(o), 'uno'); } finally { await a.cerrar(); }
});
await caso('Con LOS DOS caídos no hay milagro: el cliente falla (la red de seguridad es el service worker, caso 4)', async () => {
  const o = await curl(); assert.notEqual(o.fin, 0);
});
// Los límites, medidos: dos registros A NO son un balanceador con salud.
for (const [modo, que] of [['cuelga', 'el primero ACEPTA la conexión y no contesta'], ['503', 'el primero contesta 503'], ['rota', 'el primero contesta una web ROTA (200 con otra página)']]) {
  await caso(`LÍMITE: ${que} → el cliente NO salta al segundo (por eso el vigilante del DNS)`, async () => {
    const a = await servidor(A1, modo, 'uno'), b = await servidor(A2, 'ok', 'dos');
    try { const o = await curl(3); assert.ok(a.est.visitas > 0, 'el primero ni se contactó: la prueba no probaría nada'); assert.equal(b.est.visitas, 0, 'sorprendente: el cliente sí saltó; revisar la guía, que dice que no'); assert.notEqual(quien(o), 'dos'); } finally { await a.cerrar(); await b.cerrar(); }
  });
}

/* ══ 2b. El vigilante del DNS (lógica) ══ */
const IP1 = '198.51.100.1', IP2 = '203.0.113.2';
await caso('Vigilante · los dos sanos y los dos registros puestos: no toca nada', () => {
  const d = decidir([IP1, IP2], [IP1, IP2], [{ id: 'a', content: IP1 }, { id: 'b', content: IP2 }]);
  assert.deepEqual([d.borrar, d.crear], [[], []]);
});
await caso('Vigilante · cae uno: se borra SOLO su registro y se conserva el otro', () => {
  const d = decidir([IP1, IP2], [IP2], [{ id: 'a', content: IP1 }, { id: 'b', content: IP2 }]);
  assert.deepEqual([d.borrar, d.crear], [['a'], []]);
});
await caso('Vigilante · vuelve el caído: se le devuelve el registro', () => {
  const d = decidir([IP1, IP2], [IP1, IP2], [{ id: 'b', content: IP2 }]);
  assert.deepEqual([d.borrar, d.crear], [[], [IP1]]);
});
await caso('Vigilante · si NO responde ninguno no borra NADA (falla el sondeo, no los dos servidores) y restaura lo que falte', () => {
  const d = decidir([IP1, IP2], [], [{ id: 'b', content: IP2 }]);
  assert.deepEqual(d.borrar, []); assert.deepEqual(d.crear, [IP1]);
});
await caso('Vigilante · nunca deja el nombre vacío, ni aunque el DNS esté vacío', () => {
  const d = decidir([IP1, IP2], [IP1], []);
  assert.deepEqual(d.crear, [IP1]);
  const v = decidir([IP1, IP2], [], []); assert.deepEqual(v.crear.sort(), [IP1, IP2].sort());
});
await caso('Vigilante · no toca registros que no son suyos (otra IP) y limpia duplicados propios', () => {
  const d = decidir([IP1, IP2], [IP1, IP2], [{ id: 'x', content: '192.0.2.9' }, { id: 'a', content: IP1 }, { id: 'a2', content: IP1 }, { id: 'b', content: IP2 }]);
  assert.deepEqual(d.borrar, ['a2']);
});
await caso('Vigilante · la sonda: 200 con la web entera es sana; 503, página corta y colgado no; un fallo suelto se reintenta', async () => {
  const resp = (status, n) => async () => ({ status, text: async () => 'x'.repeat(n) });
  const sin = () => Promise.resolve();
  assert.equal(await sondear('u', resp(200, 20000), sin), true);
  assert.equal(await sondear('u', resp(503, 20000), sin), false);
  assert.equal(await sondear('u', resp(200, 50), sin), false, 'una página de error corta no es la web');
  let n = 0; const unaVez = async () => { if (n++ === 0) throw new Error('reset'); return { status: 200, text: async () => 'x'.repeat(20000) }; };
  assert.equal(await sondear('u', unaVez, sin), true, 'un fallo suelto no debe dar el servidor por caído');
  let k = 0; const siempre = async () => { k++; throw new Error('timeout'); };
  assert.equal(await sondear('u', siempre, sin), false); assert.equal(k, 3, 'son 3 sondas por pasada');
});

/* ══ 3. El Caddyfile del par, con Caddy de verdad ══ */
const CADDY = [process.env.CADDY_BIN, '/tmp/caddybin/caddy', 'caddy'].filter(Boolean).find(b => spawnSync(b, ['version']).status === 0);
await caso('Caddy valida los Caddyfile de la fase 2 y el par reenvía desafíos sin bucles', async () => {
  if (!CADDY) return 'Caddy no está instalado: solo se comprobó el texto (el reenvío se prueba donde haya Caddy)';
  const cf = leer('servidor/fase1/Caddyfile');
  const yaml = f => { const t = leer(f); const ini = t.indexOf('path: /etc/caddy/Caddyfile'); const cont = t.indexOf('content: |\n', ini) + 11; const fin = t.indexOf('\n  - path:', cont); return t.slice(cont, fin).split('\n').map(l => l.replace(/^      /, '')).join('\n') + '\n'; };
  const dir = path.join(tmp, 'caddy'); fs.mkdirSync(path.join(dir, 'extra'), { recursive: true });
  const sinProxy = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
  const env = { ...sinProxy, XDG_DATA_HOME: path.join(dir, 'data'), XDG_CONFIG_HOME: path.join(dir, 'cfg'), HOME: dir };
  for (const f of Object.values(F2)) {
    const fich = path.join(dir, 'valida.Caddyfile'); fs.writeFileSync(fich, yaml(f));
    const r = spawnSync(CADDY, ['validate', '--config', fich, '--adapter', 'caddyfile'], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(r.status, 0, f + ': ' + (r.stderr || '').slice(-300));
  }
  // El bloque del par con puertos de prueba y certificados locales (sin Let's Encrypt): se prueba el reenvío, no el ACME.
  const bloque = yaml(F2.h).match(/http:\/\/reservas\.gastrogoan\.com \{[\s\S]*?\n\}\n/)[0];
  const conf = (http, par) => `{\n\thttp_port ${http}\n\thttps_port ${http + 100}\n\tlocal_certs\n\tskip_install_trust\n\tadmin off\n\tauto_https disable_redirects\n}\n` + bloque.replace('http://par1.reservas.gastrogoan.com:80', 'http://' + par);
  const lanza = (nombre, http, par) => {
    const fich = path.join(dir, nombre + '.Caddyfile'); fs.writeFileSync(fich, conf(http, par));
    const h = spawn(CADDY, ['run', '--config', fich, '--adapter', 'caddyfile'], { cwd: dir, env: { ...env, XDG_DATA_HOME: path.join(dir, 'data-' + nombre) }, stdio: 'ignore' }); hijos.push(h); return h;
  };
  // «el otro servidor» que SÍ conoce el desafío, y registra lo que le llega
  const vistos = [];
  const par = http.createServer((q, r) => { vistos.push({ url: q.url, par: q.headers['x-gg-par'] }); r.writeHead(200); r.end('RESPUESTA-DEL-DESAFIO'); });
  await new Promise(r => par.listen(9154, '127.0.0.1', r));
  lanza('a', 9152, '127.0.0.1:9154'); lanza('b', 9155, '127.0.0.1:9153'); lanza('c', 9153, '127.0.0.1:9155');   // b y c se apuntan entre sí: prueba del bucle
  await w(3500);
  const pide = async (puerto, ruta, cab = []) => (await correr('curl', ['-s', '-i', '--noproxy', '*', '--max-time', '6', '-H', 'Host: reservas.gastrogoan.com', ...cab, `http://127.0.0.1:${puerto}${ruta}`])).stdout;
  try {
    const d = await pide(9152, '/.well-known/acme-challenge/TOKEN123');
    assert.match(d, /RESPUESTA-DEL-DESAFIO/, 'el desafío no se reenvió al par: ' + d.slice(0, 200));
    assert.equal(vistos.at(-1).par, '1', 'el reenvío debe marcar X-GG-Par');
    assert.equal(vistos.at(-1).url, '/.well-known/acme-challenge/TOKEN123');
    const n = vistos.length;
    const b = await pide(9152, '/.well-known/acme-challenge/TOKEN123', ['-H', 'X-GG-Par: 1']);
    assert.match(b, /HTTP\/1\.1 404/, 'un desafío que ya viene reenviado no se vuelve a reenviar'); assert.equal(vistos.length, n);
    const r = await pide(9152, '/casapaco?x=1');
    assert.match(r, /HTTP\/1\.1 301/); assert.match(r, /location: https:\/\/reservas\.gastrogoan\.com\/casapaco\?x=1/i, 'lo demás de http debe subir a https');
    const t0 = Date.now(); const bucle = await pide(9155, '/.well-known/acme-challenge/NADIE');
    assert.match(bucle, /HTTP\/1\.1 404/, 'dos servidores que no conocen el desafío deben acabar en 404, no en bucle: ' + bucle.slice(0, 120));
    assert.ok(Date.now() - t0 < 5000, 'tardó como un bucle');
  } finally { par.close(); }
  return 'Caddy ' + spawnSync(CADDY, ['version'], { encoding: 'utf8' }).stdout.split(' ')[0];
});

/* ══ 4. Caen los dos: la web ya visitada abre desde el service worker ══ */
const PW = 9158, RUTA_PROXY = 9159;
await caso('Con los DOS servidores caídos, la web ya visitada abre desde la copia del service worker (Chromium real, DNS de dos direcciones)', async () => {
  const intentos = [];
  // «Resolutor» de dos direcciones: el navegador va por este proxy, que prueba A1 y luego A2 como haría con dos registros A.
  const proxy = http.createServer((q, r) => {
    const u = new URL(q.url); const dirs = [A1, A2]; let i = 0;
    const probar = () => {
      if (i >= dirs.length) { intentos.push('todos-caidos'); r.writeHead(502); return r.end('sin servidor'); }
      const ip = dirs[i++];
      const p = http.request({ host: ip, port: PW, path: u.pathname + u.search, method: q.method, headers: { ...q.headers, host: u.host } }, res => { intentos.push(ip + ' ok'); r.writeHead(res.statusCode, res.headers); res.pipe(r); });
      p.setTimeout(2500, () => p.destroy(new Error('timeout')));
      p.on('error', () => { intentos.push(ip + ' fallo'); probar(); });
      p.end();
    };
    probar();
  });
  await new Promise(r => proxy.listen(RUTA_PROXY, '127.0.0.1', r));
  const estatico = ip => { const h = spawn('python3', ['-m', 'http.server', String(PW), '--bind', ip], { cwd: path.join(RAIZ, 'deploy/reservas/public'), stdio: 'ignore' }); hijos.push(h); return h; };
  const s2 = estatico(A2);                                  // el servidor 1 (A1) está caído desde el principio
  await w(1500);
  const browser = await puppeteer.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: 'new',
    args: ['--no-sandbox', `--proxy-server=http://127.0.0.1:${RUTA_PROXY}`, '--proxy-bypass-list=<-loopback>'] });
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', r => /firebase|gstatic|googleapis|stripe|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
    const base = `http://reservas.localhost:${PW}`;
    await page.goto(base + '/?neg=prueba', { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.ok(intentos.includes(A1 + ' fallo') && intentos.includes(A2 + ' ok'), 'el cliente no pasó al segundo servidor: ' + intentos.join(', '));
    await w(3500);
    const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); });
    assert.equal(sw, true, 'el service worker no se instaló');
    const largo = await page.evaluate(() => document.documentElement.outerHTML.length);
    s2.kill('SIGKILL'); await w(800);                       // cae también el segundo: no queda ningún servidor
    intentos.length = 0;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 }); await w(1500);
    const t = await page.evaluate(() => ({ app: !!document.getElementById('app'), js: typeof renderApp === 'function', len: document.documentElement.outerHTML.length }));
    assert.equal(t.app && t.js, true, 'la web no abrió con los dos servidores caídos'); assert.ok(t.len > largo * 0.5);
    await page.goto(base + '/?neg=otro&mesa=abc', { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.equal(await page.evaluate(() => typeof renderApp === 'function'), true, 'otra dirección de la misma web también debe abrir');
    return 'sin red a ningún servidor, abre desde la copia';
  } finally { await browser.close(); proxy.close(); }
});

matar();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fallos ? `\n❌ ${fallos} fallos` : '\n✅ el segundo servidor con conmutación: generador, cliente con dos direcciones, límites, vigilante del DNS, Caddy del par y copia sin red pasaron');
process.exit(fallos ? 1 : 0);
