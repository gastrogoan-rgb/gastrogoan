// Junta en una carpeta lo que se publica. uso: node web-cero/salida.mjs <carpeta> vista|dominio      (antes: node web-cero/build.mjs y node web-cero/demo-web.mjs)
//   vista    → gastrogoan-nueva.pages.dev: Google no la indexa
//   dominio  → gastrogoan.com: con mapa, robots y las direcciones de la web anterior llevadas a su sitio
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),[,,S,modo]=process.argv;if(!S||!['vista','dominio'].includes(modo)){console.error('uso: node web-cero/salida.mjs <carpeta> vista|dominio');process.exit(1)}
if(fs.existsSync(S)&&fs.readdirSync(S).length){console.error(`La carpeta ${S} no está vacía: no piso nada.`);process.exit(1)}
fs.mkdirSync(S,{recursive:true});const falta=[];
const LEG=['aviso-legal','privacidad','condiciones','avis-legal','privacitat','condicions','legal-notice','privacy','terms','garantia-el-pase','garantia-del-pase','the-pass-guarantee','gracias','reservado'].map(f=>f+'.html');
for(const f of['index.html','a','ca','en','demo','og','favicon.ico','favicon.svg','favicon.png','icono-180.png',...LEG,...(modo==='dominio'?['sitemap.xml']:[])]){const o=path.join(D,f);if(!fs.existsSync(o)){falta.push(f);continue}fs.cpSync(o,path.join(S,f),{recursive:true})}
if(falta.length){console.error('Falta: '+falta.join(', '));process.exit(1)}
const pon=(f,t)=>fs.writeFileSync(path.join(S,f),t);
/* sin esta página, lo que no existe devolvería la portada como si fuera una foto (y se quedaría guardada) */
pon('404.html','<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>GastroGoan</title><meta http-equiv=refresh content="0;url=/">');
/* el HTML siempre fresco; las fotos llevan su huella en el nombre y se guardan para siempre */
const fresco=['/','/ca/','/en/','/demo/',...LEG.map(f=>'/'+f.slice(0,-5))].map(u=>u+'\n  Cache-Control: no-cache').join('\n');
pon('_headers',`/*\n${modo==='vista'?'  X-Robots-Tag: noindex\n':''}  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n${fresco}\n/a/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
/* las direcciones de la web anterior (Google, enlaces ya mandados) abren su apartado en la nueva */
const V=[['appgastrogoan','/#app'],['asesoria','/#asesoria'],['app','/#app'],['eventos','/#le-petit-comite'],['ca-inici','/ca/'],['ca-assessoria','/ca/#assessoria'],['ca-app','/ca/#app'],['ca-esdeveniments','/ca/#le-petit-comite'],['en-home','/en/'],['en-advisory','/en/#consulting'],['en-app','/en/#app'],['en-events','/en/#le-petit-comite']];
pon('_redirects',V.map(([a,b])=>`/${a} ${b} 301\n/${a}.html ${b} 301`).join('\n')+'\n');
pon('robots.txt',modo==='vista'?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /gracias\nDisallow: /reservado\nDisallow: /demo/\n\nSitemap: https://gastrogoan.com/sitemap.xml\n');
let n=0,b=0;const cuenta=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())cuenta(p);else{n++;b+=fs.statSync(p).size}}};cuenta(S);console.log(`${modo}: ${n} ficheros, ${(b/1048576).toFixed(1)} MB en ${S}`);
