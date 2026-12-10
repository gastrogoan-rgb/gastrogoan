// GastroGoan · VIGILANTE DEL DNS (capa 2 OPCIONAL de la fase 2, docs/SEGUNDO-SERVIDOR-FAILOVER.md).
//
// Qué hace: cada minuto sondea los dos servidores de la web de reservas y deja en el DNS de `reservas.gastrogoan.com` SOLO los registros A
// de los que responden bien. Así, si un servidor cae (o responde roto), en ~1-2 minutos deja de recibir clientes aunque el navegador no
// sepa reintentar; cuando vuelve, se le devuelve el registro. Dos registros A solos (sin esto) cubren «el servidor no acepta conexiones»,
// pero NO «acepta y no contesta» ni «contesta un error»: este vigilante sí.
//
// Es un Worker de Cloudflare con «Cron Trigger» (plan gratuito: sin coste ni por cliente ni al mes). NO sirve tráfico de nadie: solo habla
// con las dos IP y con la API de Cloudflare. Un bloqueo de LaLiga no le afecta (va de servidor a servidor).
//
// REGLAS DE SEGURIDAD (si se toca algo, mantenerlas):
//  1. NUNCA deja el nombre sin ningún registro: si no responde NINGUNO (más probable que falle el propio sondeo que los dos servidores),
//     no se borra nada y se restauran los que falten.
//  2. Solo toca registros A de ese nombre cuya IP esté en la lista configurada. Nada más del DNS.
//  3. Un servidor se da por caído solo si FALLAN las 3 sondas de esta pasada (separadas 4 s): un fallo suelto no mueve el DNS.
//
// Configuración (Cloudflare → Workers → este Worker → Ajustes → Variables):
//   ZONE_ID      id de la zona gastrogoan.com (texto, no secreto)
//   NOMBRE       reservas.gastrogoan.com
//   SERVIDORES   JSON, p. ej. [{"ip":"5.222.10.11","sonda":"https://5-222-10-11.sslip.io/"},{"ip":"203.0.113.7","sonda":"https://203-0-113-7.sslip.io/"}]
//   CF_API_TOKEN SECRETO (tipo «Secreto»): token de la API con SOLO el permiso «Zona · DNS · Editar» sobre la zona gastrogoan.com. Nunca en el repositorio.
// Probada solo la LÓGICA (test/failover-dns.mjs); la llamada real a la API de Cloudflare no se ha ejecutado desde aquí.

const REINTENTOS = 3, ESPERA_ENTRE_SONDAS_MS = 4000, TIMEOUT_SONDA_MS = 6000, TAM_MINIMO_PAGINA = 10000;
const API = 'https://api.cloudflare.com/client/v4';

// Pura (se prueba sin red): qué registros crear y cuáles borrar.
//   configurados: ['ip', ...]  · sanos: ['ip', ...] los que pasaron la sonda  · actuales: [{id, content}] registros A de ese nombre
export function decidir(configurados, sanos, actuales) {
  const conf = new Set(configurados);
  const ok = new Set(sanos.filter(ip => conf.has(ip)));
  // Regla 1: sin ningún servidor sano no se confía en el sondeo; el objetivo es tener TODOS puestos (peor caso = como sin vigilante).
  const deseadas = ok.size ? ok : conf;
  const propios = actuales.filter(r => conf.has(r.content));          // regla 2: solo lo nuestro
  const vistos = new Set(), borrar = [];
  for (const r of propios) {
    if (!deseadas.has(r.content) || vistos.has(r.content)) borrar.push(r.id);  // sobra, o está duplicado
    else vistos.add(r.content);
  }
  const crear = [...deseadas].filter(ip => !vistos.has(ip));
  // Seguro final: tras aplicar, tiene que quedar al menos un registro A nuestro.
  const quedan = vistos.size + crear.length;
  if (quedan < 1) return { borrar: [], crear: [...conf], motivo: 'sin registros: se restauran todos' };
  const motivo = ok.size ? (borrar.length || crear.length ? 'cambio' : 'sin cambios') : 'ningún servidor responde: se dejan todos';
  return { borrar, crear, motivo };
}

export async function sondear(url, fetchFn = fetch, esperar = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 0; i < REINTENTOS; i++) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), TIMEOUT_SONDA_MS);
      const r = await fetchFn(url, { signal: ctl.signal, headers: { 'cache-control': 'no-cache' }, redirect: 'manual' });
      const txt = await r.text(); clearTimeout(t);
      if (r.status === 200 && txt.length >= TAM_MINIMO_PAGINA) return true;   // la web de verdad, no una página de error corta
    } catch (e) { /* cuenta como fallo */ }
    if (i < REINTENTOS - 1) await esperar(ESPERA_ENTRE_SONDAS_MS);
  }
  return false;
}

async function cf(env, metodo, ruta, cuerpo) {
  const r = await fetch(API + ruta, { method: metodo, headers: { authorization: 'Bearer ' + env.CF_API_TOKEN, 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error('Cloudflare API ' + metodo + ' ' + ruta + ' → ' + r.status + ' ' + JSON.stringify(j.errors || ''));
  return j;
}

export async function vigilar(env) {
  const servidores = JSON.parse(env.SERVIDORES);
  const resultados = await Promise.all(servidores.map(async s => [s.ip, await sondear(s.sonda)]));
  const sanos = resultados.filter(([, ok]) => ok).map(([ip]) => ip);
  const lista = await cf(env, 'GET', `/zones/${env.ZONE_ID}/dns_records?type=A&name=${encodeURIComponent(env.NOMBRE)}&per_page=100`);
  const d = decidir(servidores.map(s => s.ip), sanos, lista.result.map(r => ({ id: r.id, content: r.content })));
  // Primero se CREA y luego se borra: nunca hay un instante sin registro.
  for (const ip of d.crear) await cf(env, 'POST', `/zones/${env.ZONE_ID}/dns_records`, { type: 'A', name: env.NOMBRE, content: ip, ttl: 60, proxied: false });
  for (const id of d.borrar) await cf(env, 'DELETE', `/zones/${env.ZONE_ID}/dns_records/${id}`);
  console.log('vigilante DNS:', JSON.stringify({ sanos, crear: d.crear, borrar: d.borrar, motivo: d.motivo }));
  return d;
}

export default { async scheduled(_evento, env, ctx) { ctx.waitUntil(vigilar(env)); } };
