// EL PASE · los iconos de las 32 cartas (Phosphor Icons, licencia MIT) y los adornos del dorso, en un solo JSON. uso: cartas.mjs carpeta_assets_de_phosphor
import fs from 'node:fs';
const F=process.argv[2]+'/fill/',S=new URL('../img/pase/iconos.json',import.meta.url);
const C='lightbulb-filament fork-knife magnet chat-circle-text cooking-pot call-bell heart ruler medal users-three fingerprint coins crown brain handshake files speaker-high tag device-mobile question calendar-x trend-up user-minus stamp chart-line-down truck robot leaf storefront star-half lightning gavel'.split(' ');
const A='chef-hat fork-knife bowl-food pepper cooking-pot'.split(' ');
const d=n=>[...fs.readFileSync(F+n+'-fill.svg','utf8').matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join('');
const o={c:C.map(d),a:A.map(d)};fs.writeFileSync(S,JSON.stringify(o));console.log(C.length,'cartas ·',fs.statSync(S).size,'bytes');
