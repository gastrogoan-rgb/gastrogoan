// La app DE VERDAD, dentro de la web: coge la que está publicada (deploy/app/public), le pone el restaurante de ejemplo (demo/) y le corta la red.
// ⚠️ connect-src 'none': no habla con ninguna nube. Ni gasta, ni toca datos de nadie, ni sale nada de quien la prueba. No quitarlo.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),R=path.join(D,'..'),l=f=>fs.readFileSync(path.join(R,f),'utf8');
let h=l('deploy/app/public/index.html');/* lo que saca de la app (correo, pagos) pasa por demo-limites.js */{const n0=h.length;h=h.replace(/(?:window\.)?location\.href\s*=(?!=)/g,'window.__fuera=');if(h.length===n0)throw new Error('demo: no encuentro las salidas de la app')}/* sin guardarse en el móvil: la página lo prohíbe y dejaba un error en la consola */h=h.replace("navigator.serviceWorker.register('sw.js')",'Promise.resolve()');const i=h.lastIndexOf('</body>'),V=(h.match(/GG_BUILD = '([^']*)'/)||[])[1];
h=h.slice(0,i)+'<script>\n'+l('demo/datos-ggburger.js')+'\n'+l('demo/sembrar.js')+'\n'+l('web-cero/demo-web.js')+'\n'+l('web-cero/demo-limites.js')+'\n</script>\n'+h.slice(i);
const csp=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'; manifest-src data:"><meta name="robots" content="noindex">`;
/* antes que nada: idioma de la web, sin historial propio (si no, «Volver» de la web andaría por dentro de la app), sin mover la página de fuera al enfocar y sin abrir nada */
const antes=`<script>(()=>{try{localStorage.setItem('gastrogoan_lang',(new URLSearchParams(location.search).get('l')||'es'))}catch(e){}
history.pushState=history.replaceState=()=>{};history.back=history.forward=history.go=()=>{};window.fetch=()=>Promise.reject(new Error('sin red'));window.print=()=>{};window.alert=()=>{};
const fo=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(o){return fo.call(this,{...(o||{}),preventScroll:true})};
Element.prototype.scrollIntoView=function(o){let p=this.parentElement;while(p&&!(p.scrollHeight>p.clientHeight+2&&/auto|scroll/.test(getComputedStyle(p).overflowY)))p=p.parentElement;const a=this.getBoundingClientRect(),r=p?p.getBoundingClientRect():{top:0,height:innerHeight},d=o&&o.block==='start'?a.top-r.top-12:a.top+a.height/2-r.top-r.height/2;(p||window).scrollBy(0,d)}})()</script>`;
h=h.replace(/<script src="https:\/\/www\.gstatic\.com\/firebasejs[^>]*><\/script>\s*/g,'');
const n=h.search(/<head[^>]*>/i),e=h.indexOf('>',n)+1;h=h.slice(0,e)+csp+antes+h.slice(e);
fs.mkdirSync(path.join(D,'demo'),{recursive:true});fs.writeFileSync(path.join(D,'demo/index.html'),h);console.log('app dentro de la web · versión '+V+' · '+(h.length/1048576).toFixed(1)+' MB');
