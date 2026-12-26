// GastroGoan · REPUESTO AUTOMÁTICO DE LA WEB DE RESERVAS (26/12/2026). Puesta en marcha paso a paso: docs/REPUESTO-RESERVAS.md
//
// Hace dos cosas:
//  1. Cada minuto (Cron) mira si el servidor de reservas responde. Si falla 3 veces seguidas, enciende la «nube naranja» de reservas.gastrogoan.com:
//     desde ese momento las visitas pasan por ESTE Worker, que sirve la misma web desde Cloudflare Pages. Cuando el servidor vuelve, la apaga.
//  2. En su dirección workers.dev contesta 200 si todo va bien y 503 si algo falla o se está con el repuesto: ahí apunta UptimeRobot, que avisa al dueño.
//
// Por qué así y no cambiando el registro a un CNAME de Pages (lo que hacía tools/vigilante): Pages contesta error 522 si el dominio no está dado de alta en
// el proyecto, y darlo de alta exige que el DNS ya apunte allí. Aquí solo cambia UN campo (`proxied`) del mismo registro: nunca se borra nada.
//
// REGLAS (no quitar): no se cambia nada si el repuesto tampoco responde, ni si hay un número de registros distinto de uno, ni por un fallo suelto.
// Se vuelve al servidor solo si lleva 10 minutos con el repuesto (que no vaya y venga) y responde 3 veces seguidas.
//
// Configuración: ZONE_ID (texto) · CF_API_TOKEN (SECRETO; solo «Zona · DNS · Editar» de gastrogoan.com) · PAUSA = si → solo mira, no cambia nada.
// Ruta: reservas.gastrogoan.com/*   ·   Cron: * * * * *

const NOMBRE = 'reservas.gastrogoan.com';
const REPUESTO = 'https://gastrogoan-reservas.pages.dev';
const API = 'https://api.cloudflare.com/client/v4';
const SONDAS = 3, ESPERA_MS = 10000, TIMEOUT_MS = 8000, MIN_REPUESTO_MS = 10 * 60000, TAM_MINIMO = 10000;
const dormir = ms => new Promise(r => setTimeout(r, ms));

async function responde(url){
  try{
    const r = await fetch(url, {redirect: 'manual', headers: {'cache-control': 'no-cache'}, signal: AbortSignal.timeout(TIMEOUT_MS)});
    if(r.status !== 200) return false;
    const t = await r.text();
    return t.length >= TAM_MINIMO && t.includes('GastroGoan');   // la web de verdad, no una página de error que contesta 200
  }catch(e){ return false; }
}
// ¿Todas bien, todas mal o a medias? A medias no se toca nada.
async function sondear(url, esperar){
  let bien = 0;
  for(let i = 0; i < SONDAS; i++){
    if(await responde(url)) bien++;
    if(bien && bien !== i + 1) return 'dudoso';
    if(i < SONDAS - 1) await esperar(ESPERA_MS);
  }
  return bien === SONDAS ? 'bien' : bien === 0 ? 'mal' : 'dudoso';
}
async function cf(env, metodo, ruta, cuerpo){
  const r = await fetch(API + ruta, {method: metodo, headers: {authorization: 'Bearer ' + env.CF_API_TOKEN, 'content-type': 'application/json'},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: AbortSignal.timeout(TIMEOUT_MS)});
  const j = await r.json().catch(() => ({}));
  if(!r.ok || j.success !== true) throw new Error('Cloudflare contesta ' + r.status);
  return j.result;
}
async function registro(env){
  if(!env.CF_API_TOKEN || !env.ZONE_ID) throw new Error('Faltan CF_API_TOKEN o ZONE_ID');
  const l = (await cf(env, 'GET', `/zones/${env.ZONE_ID}/dns_records?name=${NOMBRE}`)).filter(r => r.name === NOMBRE && ['A', 'AAAA', 'CNAME'].includes(r.type));
  if(l.length !== 1 || l[0].type !== 'A') throw new Error('Se esperaba un solo registro A de ' + NOMBRE);
  return l[0];
}
// Con la nube naranja el dominio lo contesta este Worker: el servidor se mira por su dirección de prueba, que no pasa por el dominio.
const urlServidor = reg => reg.proxied ? `https://${reg.content.replace(/\./g, '-')}.sslip.io/` : `https://${NOMBRE}/`;

async function vigilar(env){
  const esperar = ms => dormir(env.ESPERA_MS != null ? Number(env.ESPERA_MS) : ms), ahora = Date.now();   // ESPERA_MS: solo para las pruebas
  const reg = await registro(env);
  const s = await sondear(urlServidor(reg), esperar);
  let hacer = null;
  if(!reg.proxied && s === 'mal') hacer = (await responde(REPUESTO + '/')) ? true : null;
  if(reg.proxied && s === 'bien' && ahora - Date.parse(reg.modified_on) >= MIN_REPUESTO_MS) hacer = false;
  const pausa = env.PAUSA === 'si';
  // El TTL va siempre con el cambio: con proxy es «automático» (1) y, al quitarlo, se quedaba así (5 minutos). A 60 s el próximo salto llega antes a los clientes.
  if(hacer !== null && !pausa) await cf(env, 'PATCH', `/zones/${env.ZONE_ID}/dns_records/${reg.id}`, {proxied: hacer, ttl: hacer ? 1 : 60});
  console.log('repuesto reservas:', JSON.stringify({servidor: s, conRepuesto: reg.proxied, cambio: hacer, pausa}));
  return {servidor: s, cambio: hacer, pausa};
}

let cache = null;   // un minuto: la dirección es pública y no debe gastar la API de Cloudflare
async function estado(env){
  if(cache && Date.now() - cache.t < 60000) return cache.v;
  let v;
  try{
    const reg = await registro(env);
    const [servidor, repuesto] = await Promise.all([responde(urlServidor(reg)), responde(REPUESTO + '/')]);
    v = {ok: servidor && repuesto && !reg.proxied && env.PAUSA !== 'si', sirviendo: reg.proxied ? 'repuesto' : 'servidor', servidor, repuesto, pausa: env.PAUSA === 'si'};
  }catch(e){ v = {ok: false, error: String(e.message || e).slice(0, 120)}; }
  cache = {t: Date.now(), v};
  return v;
}
async function servirRepuesto(req, url){
  if(req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', {status: 405});
  const r = await fetch(REPUESTO + url.pathname + url.search, {method: req.method, headers: req.headers, redirect: 'manual'});
  const h = new Headers(r.headers);
  h.set('x-servido-por', 'repuesto');
  const loc = h.get('location');
  if(loc && loc.startsWith(REPUESTO)) h.set('location', loc.slice(REPUESTO.length) || '/');   // que nadie acabe en la dirección pages.dev
  // Los enlaces de los negocios (/casapaco) no son un fichero: Pages manda la web correcta pero con código 404. El servidor contesta 200, y sin eso
  // WhatsApp y algunos navegadores de dentro de otras apps pueden dar el enlace por roto.
  const esLaWeb = r.status === 404 && /text\/html/i.test(h.get('content-type') || '');
  return new Response(r.body, {status: esLaWeb ? 200 : r.status, headers: h});
}

export default {
  async fetch(req, env){
    const url = new URL(req.url);
    if(url.hostname === NOMBRE) return servirRepuesto(req, url);
    const v = await estado(env);
    return new Response(JSON.stringify(v), {status: v.ok ? 200 : 503, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});
  },
  async scheduled(_e, env, ctx){ ctx.waitUntil(vigilar(env)); },
};
