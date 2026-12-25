// La app DE VERDAD, dentro de la web: coge la que está publicada (deploy/app/public), le pone el restaurante de ejemplo (demo/) y le corta la red.
// ⚠️ connect-src 'none': no habla con ninguna nube. Ni gasta, ni toca datos de nadie, ni sale nada de quien la prueba. No quitarlo.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),R=path.join(D,'..'),l=f=>fs.readFileSync(path.join(R,f),'utf8');
let h=l('deploy/app/public/index.html');const i=h.lastIndexOf('</body>'),V=(h.match(/GG_BUILD = '([^']*)'/)||[])[1];
h=h.slice(0,i)+'<script>\n'+l('demo/datos-ggburger.js')+'\n'+l('demo/sembrar.js')+'\n'+l('web-cero/demo-web.js')+'\n</script>\n'+h.slice(i);
const csp=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'"><meta name="robots" content="noindex">`;
const n=h.search(/<head[^>]*>/i),e=h.indexOf('>',n)+1;h=h.slice(0,e)+csp+h.slice(e);
fs.mkdirSync(path.join(D,'demo'),{recursive:true});fs.writeFileSync(path.join(D,'demo/index.html'),h);console.log('app dentro de la web · versión '+V+' · '+(h.length/1048576).toFixed(1)+' MB');
