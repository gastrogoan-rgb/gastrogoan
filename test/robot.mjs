// EL ROBOT (25/12): toca botones, rellena campos con valores raros y va de pantalla en pantalla AL AZAR, como quien prueba la app a lo loco. Caza lo que ninguna prueba
// escrita a mano prevé: errores de JavaScript, pantallas en blanco, «undefined»/«NaN» a la vista y números rotos en los datos. Con la misma semilla hace lo mismo.
//   node test/robot.mjs                → las tres campañas de la batería (móvil en español, ordenador en catalán, tablet en inglés con el negocio vacío)
//   node test/robot.mjs 107 300 820    → una semilla concreta: semilla, pasos y ancho (IDIOMA=ca|en, VACIO=1)
// Si encuentra algo, imprime los últimos pasos que dio hasta llegar. No guarda nada: el guardado y la nube van desconectados. Puerto: GG_PUERTO (por defecto 8950).
import puppeteer from 'puppeteer-core';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(process.argv.length < 3){
  let mal = 0;
  for(const [semilla, ancho, idioma, vacio] of [['201', '390', 'es', ''], ['202', '1280', 'ca', ''], ['203', '820', 'en', '1']]){
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), semilla, '260', ancho], {env: {...process.env, IDIOMA: idioma, VACIO: vacio}, encoding: 'utf8'});
    process.stdout.write(r.stdout || ''); if(r.status !== 0){ mal++; if(!(r.stdout || '').includes('❌')) console.log('❌ el robot no terminó: ' + String(r.stderr || '').slice(-400)); }
  }
  console.log(mal ? `\n${mal} campaña(s) con hallazgos` : '\n✅ El robot no ha roto nada');
  process.exit(mal ? 1 : 0);
}
const [,, semilla='1', pasos='300', ancho='1280'] = process.argv; const PUERTO = process.env.GG_PUERTO || 8950;
let s = Number(semilla) * 7919 + 13; const azar = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const nav = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox','--js-flags=--max-old-space-size=1500'], headless:true, protocolTimeout: 60000});
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: Number(ancho), height: 900, hasTouch: Number(ancho) < 800, isMobile: Number(ancho) < 800});
const hist = [], hall = new Map(); let paso = 0;
const anota = (tipo, txt) => { const k = tipo + ' · ' + String(txt).replace(/\d{6,}/g, '#').slice(0, 300); if(hall.has(k)){ hall.get(k).n++; return; } hall.set(k, {n: 1, paso, rastro: hist.slice(-7)}); };
p.on('pageerror', e => anota('ERROR JS', (e.message || e) + ' @ ' + String(e.stack || '').split('\n').slice(1, 4).map(x => x.trim().replace(/https?:\/\/[^ )]*\/dist\/index.html/, '')).join(' < ')));
p.on('console', m => { if(m.type() === 'error' && !/ERR_FAILED|Failed to load|net::|firebase|CORS|Firebase/i.test(m.text())) anota('CONSOLA', m.text()); });
await p.setRequestInterception(true); p.on('request', r => /127\.0\.0\.1|^data:|^blob:/.test(r.url()) ? r.continue() : r.abort());
p.on('dialog', d => { anota('DIALOGO NATIVO', d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); });
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'});
await p.evaluate(l => localStorage.setItem('', l), process.env.IDIOMA || 'es');
await p.evaluate(() => { localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'ROBOT001', tenantId: ggBizTenantId('ROBOT001')})); localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts: Date.now()})); });
await p.reload({waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 1800));
await p.evaluate(async (vacio, idioma) => {
  await dbReadyPromise; const x = await (await fetch('/dist/ggburger.json')).json(); const d = x.data || x.db || x.DB || x; if(!vacio) Object.keys(d).forEach(k => { DB[k] = d[k]; });
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  window.saveDB = () => {}; window.requestBusinessPinAction = (a, b, f) => f(); window.isOwnerSession = () => true; try{ editUnlocked = true; }catch(e){} document.body.classList.add('edit-unlocked');
  const falso = () => { const doc = document.implementation.createHTMLDocument(''); return {document: Object.assign(doc, {}), focus(){}, print(){}, close(){}, addEventListener(){}, location: {href:''}, closed: false}; };
  window.open = () => falso(); window.print = () => {}; HTMLAnchorElement.prototype.click = function(){}; const oc = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function(){ if(this.type === 'file') return; return oc.call(this); };
  window.__no = /logout|cerrarSesion|borrarTodo|resetApp|restoreBackup|salirNegocio|eliminarNegocio|location\.|importBackup|switchBusiness|deleteBusiness|factoryReset|cambiarNegocio|openBusinessSelect|goToAccess|volverSelector|lockApp|signOut|exitTo|mostrarAcceso|showAccess|showBusiness/i;
}, process.env.VACIO === '1', process.env.IDIOMA || '');
const VISTAS = await p.evaluate(() => Object.keys(MODULE_FOLDER)); 
const revisa = () => p.evaluate(() => { const m = [...document.querySelectorAll('.modal-overlay, #modal-root, .modal')].filter(x => x.offsetParent !== null || getComputedStyle(x).position === 'fixed'); const zona = [document.querySelector('.view.active'), ...m].filter(Boolean); const mal = []; zona.forEach(z => { const w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())){ const t = n.nodeValue; if(/\bNaN\b|\bundefined\b|\[object Object\]|\bInfinity\b|Invalid Date|\bnull\b/.test(t) && n.parentElement && !['SCRIPT','STYLE'].includes(n.parentElement.tagName)) mal.push((z.id || '') + ': ' + n.parentElement.tagName + '.' + n.parentElement.className + ' «' + t.trim().slice(0, 90) + '»'); } z.querySelectorAll('input').forEach(i => { if(/NaN|undefined|\[object/.test(i.value)) mal.push('INPUT ' + i.id + ' = ' + i.value.slice(0, 40)); }); }); const claves = []; document.querySelectorAll('.view.active *').forEach(e => { if(!e.children.length && /^[a-z]{2,}[0-9]*\.[a-zA-Z.]{3,}$/.test(e.textContent.trim()) && !/\.(com|es|cat|net|org|app|json|csv|pdf)$/.test(e.textContent.trim())) claves.push('CLAVE SIN TRADUCIR ' + e.textContent.trim()); }); return [...new Set([...mal, ...claves])].slice(0, 6); });
const RAROS = ['', '0', '-5', '1e9', '3,5', '0.001', "O'Brien \"x\" <b>", '😀 ñç', '99999999', 'abc', '  ', '2026-02-30', '12', '1.234,56'];
for(paso = 1; paso <= Number(pasos); paso++){
  try{
    if(paso % 25 === 1 || azar() < 0.05){ const v = VISTAS[Math.floor(azar() * VISTAS.length)]; hist.push('IR ' + v);
      for(let k = 0; k < 6; k++){ const hay = await p.evaluate(() => { const s = document.getElementById('gg-salida-sobre'), ov = document.getElementById('modal-overlay'); const b = s ? s.querySelector('.is-off') : ov && ov.classList.contains('active') ? (ov.querySelector('.is-off[onclick*="descartar"]') || ov.querySelector('.modal-close') || [...ov.querySelectorAll('button')].find(x => /cancel|closeModal|resolve/i.test(x.getAttribute('onclick') || ''))) : null; if(b){ b.click(); return 1; } if(ov && ov.classList.contains('active')){ closeModal(); return 2; } return 0; }); if(!hay) break; await new Promise(r => setTimeout(r, 90)); }
      await p.evaluate(v => { currentFolder = MODULE_FOLDER[v]; navigate(v); }, v); await new Promise(r => setTimeout(r, 220)); }
    if(azar() < 0.04){ hist.push('ATRÁS'); await p.evaluate(() => history.back()); await new Promise(r => setTimeout(r, 150)); }
    const r = await p.evaluate((a, b, c, RAROS) => {
      const vis = e => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled; };
      const capas = [...document.querySelectorAll('.modal-overlay, .confirm-overlay, [role=dialog]')].filter(vis); const zona = capas.length ? capas[capas.length - 1] : document.querySelector('.view.active'); if(!zona) return 'sin zona';
      let els = [...zona.querySelectorAll('button, [onclick], select, input:not([type=file]), textarea, summary, a[href^="javascript"]')].filter(vis).filter(e => !window.__no.test((e.getAttribute('onclick') || '') + ' ' + (e.getAttribute('onchange') || '')));
      if(capas.length && a < 0.12){ const x = zona.querySelector('.modal-close'); if(x){ x.click(); return 'CERRAR'; } }
      if(!els.length){ try{ closeModal(); }catch(e){} return 'nada'; }
      const e = els[Math.floor(b * els.length)], nom = (e.id ? '#' + e.id : '') + ' ' + (e.getAttribute('onclick') || e.getAttribute('onchange') || '').slice(0, 90) + ' «' + (e.textContent || e.placeholder || '').trim().slice(0, 30) + '»';
      if(e.tagName === 'SELECT'){ if(!e.options.length) return 'vacío'; const posibles = [...e.options].map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0); if(!posibles.length) return 'vacío'; e.selectedIndex = posibles[Math.floor(c * posibles.length)]; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); return 'SELECT ' + nom.slice(0, 120) + ' = ' + e.value; }
      if(/INPUT|TEXTAREA/.test(e.tagName) && !/checkbox|radio|button|submit/.test(e.type)){ const v = e.type === 'date' ? ['', '2026-02-28', '2020-01-01', '2031-12-31'][Math.floor(c * 4)] : e.type === 'time' ? ['', '00:00', '23:59', '13:30'][Math.floor(c * 4)] : RAROS[Math.floor(c * RAROS.length)]; e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); return 'ESCRIBE ' + nom.slice(0, 120) + ' = ' + v; }
      e.click(); return 'CLIC ' + nom;
    }, azar(), azar(), azar(), RAROS);
    hist.push(r); await new Promise(r => setTimeout(r, 55));
    (await revisa()).forEach(t => anota('PANTALLA', t));
    if(paso % 6 === 0) (await p.evaluate(() => { const mal = [], ve = (o, r, d) => { if(d > 9 || mal.length > 5) return; if(typeof o === 'number'){ if(!isFinite(o)) mal.push(r + ' = ' + o); return; } if(!o || typeof o !== 'object') { if(o === 'NaN' || o === 'undefined') mal.push(r + ' = «' + o + '»'); return; } if(Array.isArray(o)){ o.forEach((x, i) => { if(x === undefined || x === null) { if(!/horario|turnos|franjas/.test(r)) mal.push(r + '[] vacío'); } else ve(x, r + '[]', d + 1); }); return; } Object.keys(o).forEach(k => { if(k === 'undefined' || k === 'NaN' || k === 'null') mal.push(r + ' clave ' + k); ve(o[k], r + '.' + k, d + 1); }); }; ve(DB, 'DB', 0); return [...new Set(mal)]; })).forEach(t => anota('DATO ROTO', t));
    const vivo = await p.evaluate(() => !!document.querySelector('.view.active') || !!document.querySelector('.modal-overlay')); if(!vivo){ anota('PANTALLA EN BLANCO', r); await p.evaluate(() => navigate('home')); }
  }catch(e){ anota('ROBOT', (e.message || '').slice(0, 160)); if(/detached|closed|Target/.test(e.message || '')) break; }
}
await nav.close();
const hallazgos = [...hall.entries()];
console.log(`${hallazgos.length ? '❌' : '✅'} semilla ${semilla} · ${ancho} px · ${process.env.IDIOMA || 'es'}${process.env.VACIO === '1' ? ' · negocio vacío' : ''}: ${paso - 1} pasos, ${hallazgos.length} hallazgo(s)`);
hallazgos.slice(0, 15).forEach(([k, v]) => console.log(`   ⤷ ×${v.n} ${k.slice(0, 320)}\n      paso ${v.paso}; antes: ${v.rastro.join(' → ').slice(0, 500)}`));
process.exit(hallazgos.length ? 1 : 0);
