// VIGILANTE DE LA WEB DE RESERVAS (30/11). Lo ejecuta GitHub Actions cada 5 minutos (.github/workflows/vigilante-reservas.yml).
//
// Qué hace:
//  · Si el servidor de Hetzner (5.222.10.11) NO responde 3 veces seguidas, apunta reservas.gastrogoan.com a Cloudflare Pages.
//  · Si el servidor vuelve a responder, devuelve el registro a su IP.
//  · No toca ningún otro registro del dominio.
//
// Seguridad:
//  · Por defecto está en SIMULACIÓN (VIGILANTE_ACTIVO=no): solo muestra lo que haría. Se activa con VIGILANTE_ACTIVO=si.
//  · Necesita un token de Cloudflare que SOLO puede editar DNS de esta zona (secreto de GitHub, nunca en el repositorio).
//  · Si la API de Cloudflare no responde, no hace nada.
const CF_BASE = process.env.CF_API_BASE || 'https://api.cloudflare.com/client/v4';
const CF_TOKEN = process.env.CF_API_TOKEN || '';
const CF_ZONE = process.env.CF_ZONE_ID || '';
const ACTIVO = (process.env.VIGILANTE_ACTIVO || 'no') === 'si';
const IP_HETZNER = process.env.IP_HETZNER || '5.222.10.11';
const HOST = 'reservas.gastrogoan.com';
const DESTINO_CLOUDFLARE = process.env.DESTINO_CLOUDFLARE || 'gastrogoan-reservas.pages.dev';
const URL_SALUD = process.env.URL_SALUD || `https://${HOST}/`;
const FALLOS_SEGUIDOS = 3;
const ESPERA_MS = Number(process.env.ESPERA_MS || 60000);

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Responde «sano» si el servidor da 200 y la página tiene contenido de la app (no un 404 ni una página vacía).
async function sano(url){
  try{
    const r = await fetch(url, {redirect: 'follow', signal: AbortSignal.timeout(20000)});
    if(r.status !== 200) return false;
    const t = await r.text();
    return t.length > 2000 && /reservas|reserva|gastrogoan/i.test(t);
  }catch(e){ return false; }
}
// Con el DNS apuntando a Cloudflare, el dominio siempre responde (lo sirve Cloudflare): el servidor se mira por su IP, por HTTPS y mirando
// el CONTENIDO. Antes bastaba con un 308 de redirección, pero el servidor devuelve ese 308 aunque no esté sirviendo la web (30/11: estaba así),
// y el vigilante habría devuelto el dominio a un servidor roto. Se pide por IP con el nombre del dominio como SNI, igual que haría un navegador.
async function vivoPorIP(){
  const https = await import('node:https');
  return new Promise(resolve => {
    const req = https.request({host: IP_HETZNER, servername: HOST, path: '/', method: 'GET', headers: {Host: HOST}, timeout: 20000}, res => {
      let n = 0, t = '';
      res.on('data', d => { n += d.length; if(t.length < 6000) t += d.toString('utf8'); });
      res.on('end', () => resolve(res.statusCode === 200 && n > 2000 && /reservas|reserva|gastrogoan/i.test(t)));
    });
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
    req.end();
  });
}
async function cf(metodo, ruta, cuerpo){
  const r = await fetch(CF_BASE + ruta, {
    method: metodo,
    headers: {Authorization: 'Bearer ' + CF_TOKEN, 'Content-Type': 'application/json'},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const j = await r.json();
  if(!j.success) throw new Error('Cloudflare: ' + JSON.stringify(j.errors || j).slice(0, 200));
  return j.result;
}
async function registro(){
  const lista = await cf('GET', `/zones/${CF_ZONE}/dns_records?name=${HOST}`);
  return lista.find(r => r.name === HOST) || null;
}
async function apuntar(tipo, contenido, idRegistro){
  const cuerpo = {type: tipo, name: HOST, content: contenido, ttl: 60, proxied: false};
  if(idRegistro) return cf('PUT', `/zones/${CF_ZONE}/dns_records/${idRegistro}`, cuerpo);
  return cf('POST', `/zones/${CF_ZONE}/dns_records`, cuerpo);
}

async function main(){
  console.log(`[vigilante] ${new Date().toISOString()} · modo: ${ACTIVO ? 'ACTIVO' : 'SIMULACIÓN'}`);
  if(!CF_TOKEN || !CF_ZONE){ console.log('[vigilante] Falta CF_API_TOKEN o CF_ZONE_ID: no hago nada.'); return; }

  // 1) Estado actual del registro en Cloudflare.
  let reg;
  try{ reg = await registro(); }catch(e){ console.log('::error::[vigilante] No puedo leer el DNS (¿clave caducada?): ' + e.message); process.exitCode = 1; return; }
  const apuntaACloudflare = reg && reg.type === 'CNAME';
  console.log(`[vigilante] registro actual: ${reg ? reg.type + ' ' + reg.content : 'ninguno'}`);

  // 2) ¿Responde el servidor? Tres comprobaciones, separadas un minuto, antes de decidir nada.
  //    Si el DNS apunta a Cloudflare, el servidor se mira por IP; si no, por el dominio.
  const comprobar = apuntaACloudflare ? vivoPorIP : (() => sano(URL_SALUD));
  let fallos = 0;
  for(let i = 0; i < FALLOS_SEGUIDOS; i++){
    if(await comprobar()) { fallos = 0; break; }
    fallos++;
    console.log(`[vigilante] comprobación ${i + 1}: NO responde`);
    if(i < FALLOS_SEGUIDOS - 1) await sleep(ESPERA_MS);
  }
  const servidorCaido = fallos >= FALLOS_SEGUIDOS;
  // En rojo = GitHub manda un correo al dueño (26/12). Antes acababa siempre en verde y nadie se enteraba de una caída.
  const conRepuesto = !!(reg && reg.type === 'A' && reg.proxied);   // lo pone worker/repuesto-reservas-worker.js
  if(reg) console.log(`[vigilante] nube naranja: ${reg.proxied ? 'sí' : 'no'} · ttl ${reg.ttl} · último cambio ${reg.modified_on}`);
  // Con el repuesto puesto el dominio responde siempre: se mira el servidor por su IP y por la dirección de prueba, que es la que usa el repuesto para volver.
  if(conRepuesto){
    const prueba = await fetch(`https://${IP_HETZNER.replace(/\./g, '-')}.sslip.io/`, {signal: AbortSignal.timeout(20000)}).then(async r => `${r.status}, ${(await r.text()).length} letras`).catch(e => 'fallo: ' + ((e.cause && (e.cause.code || e.cause.message)) || e.message));
    console.log(`[vigilante] servidor por su IP: ${await vivoPorIP() ? 'responde bien' : 'NO responde bien'} · dirección de prueba: ${prueba}`);
  }
  if(servidorCaido || apuntaACloudflare || conRepuesto){
    process.exitCode = 1;
    console.log(`::error::Web de reservas: ${servidorCaido ? 'NO responde' : 'funciona con el REPUESTO, el servidor principal ha fallado'}. Qué hacer: docs/REPUESTO-RESERVAS.md`);
  }

  if(servidorCaido && !apuntaACloudflare){
    console.log(`[vigilante] DECISIÓN: el servidor no responde → apuntar a Cloudflare (${DESTINO_CLOUDFLARE})`);
    if(ACTIVO){
      if(reg) await cf('DELETE', `/zones/${CF_ZONE}/dns_records/${reg.id}`);
      await apuntar('CNAME', DESTINO_CLOUDFLARE, null);
      console.log('[vigilante] hecho: reservas apunta a Cloudflare');
    }
    return;
  }

  if(!servidorCaido && apuntaACloudflare){
    // Antes de devolverlo, comprobamos el servidor DIRECTAMENTE por su IP (así no nos engaña Cloudflare).
    console.log('[vigilante] DECISIÓN: el servidor vuelve a responder → devolver el registro a 5.222.10.11');
    if(ACTIVO){
      await cf('DELETE', `/zones/${CF_ZONE}/dns_records/${reg.id}`);
      await apuntar('A', IP_HETZNER, null);
      console.log('[vigilante] hecho: reservas apunta otra vez al servidor');
    }
    return;
  }

  console.log(servidorCaido ? '[vigilante] servidor caído y ya apuntando a Cloudflare: no hay nada que cambiar' : '[vigilante] servidor sano: no hago nada');
}

main().catch(e => { console.log('::error::[vigilante] error: ' + e.message); process.exit(1); });
