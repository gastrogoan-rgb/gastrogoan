// Le Petit Comité: entrar de verdad, abrir el sobre, seguir, la carta, la invitación, WhatsApp, salir y volver. uso: lpc.mjs pc|m|t [idioma]   (t = móvil tumbado)
import {createRequire} from 'node:module';
const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const mo=process.argv[2],m=mo!=='pc',L=process.argv[3]||'es',P=process.env.PUERTO||8950;
const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader'],headless:true});
const p=await b.newPage();
let mal=0;const o=[],di=(t,ok=true)=>{if(!ok)mal++;o.push((ok?'· ':'✗ ')+t)};
p.on('pageerror',e=>di('ERROR '+e.message,false));
p.on('requestfailed',r=>di('FALLA '+r.url().slice(-60),false));
p.on('response',r=>r.status()>=400&&di('HTTP '+r.status()+' '+r.url().slice(-60),false));
await p.setViewport(mo==='m'?{width:390,height:780,isMobile:true,hasTouch:true}:mo==='t'?{width:844,height:390,isMobile:true,hasTouch:true}:{width:1280,height:720});
await p.goto(`http://localhost:${P}/web-cero/`+(L==='es'?'':L+'/'));
const z=t=>new Promise(r=>setTimeout(r,t)),pulsa=async e=>m?e.tap():e.click(),ev=f=>p.evaluate(f);
const fin=()=>p.waitForFunction("document.getElementById('logo').style.pointerEvents==='auto'",{timeout:40000});
await fin();await z(500);
const entra=async()=>{const h=await p.$$('.hueco');await pulsa(h[5]);await p.waitForFunction("!document.getElementById('pel').hidden",{timeout:40000});await p.waitForFunction('ggLpL()',{timeout:20000})};
const ve=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return'no está';const r=e.getBoundingClientRect(),c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e.contains(c)?'':'TAPADO por '+(c&&(c.id||c.className||c.tagName))},s);
await entra();await p.waitForFunction('ggPeli.t>.4',{timeout:20000});di('arranca sola',await ev(()=>ggPeli.on));
/* va directa al sobre: la foto de la portada no se queda delante */
di('sin la foto de por medio',await ev(()=>getComputedStyle(document.getElementById('secf')).visibility==='hidden'));
/* a las propuestas, con el botón de adelante: sobre, 3 servicios, salsa, mesa, funciona, 4 pasos y la frase */
const der=async(k,t)=>{for(let i=0;i<k;i++){await pulsa((await p.$$('#pel button'))[2]);await z(110)}await z(t)};
const cu=()=>ev(()=>ggLpM());
await der(12,3000);di('doce veces adelante, propuesta: '+await cu(),await cu()===0);
await der(1,2600);di('adelante, propuesta: '+await cu(),await cu()===1);
/* la propia carta: la derecha pasa; en ancho, la izquierda vuelve */
const caja=()=>ev(()=>{const r=document.querySelector('.lp-bk').getBoundingClientRect();return[r.left+r.width*.75,r.top+r.height*.6,r.left+r.width*.2]});
const[x,y,x2]=await caja();
if(m)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
await z(1600);di('toca la carta y pasa: '+await cu(),await cu()===2);
if(mo==='pc'){
  await p.mouse.click(x2,y);await z(1600);di('la izquierda vuelve: '+await cu(),await cu()===1);
  await (await p.$$('.lp-ch button'))[5].click();await z(1800);
  di('toca una pestaña: '+await cu(),await cu()===5&&await ev(()=>document.querySelectorAll('.lp-ch button')[5].getAttribute('aria-pressed')==='true'));
}
await der(20,3600);
const env=()=>ev(()=>decodeURIComponent(document.querySelector('.lp-env').href.split('text=')[1]).replace(/\n/g,' / '));
di('final, invitación de salida: '+await env());
{const f=await p.$$('.lp-fle.de');for(const [i,k] of [[0,2],[1,3],[2,1]])for(let q=0;q<k;q++){await pulsa(f[i]);await z(60)}}
/* y tocando la línea sale la lista del propio aparato */
await p.select('.lp-re:nth-child(4) select','1');await z(900);
di('la lista también vale',await ev(()=>document.querySelector('.lp-re:nth-child(4) .lp-pl').textContent===document.querySelector('.lp-re:nth-child(4) select').selectedOptions[0].textContent));
di('la película no se mueve al elegir',await ev(()=>getComputedStyle(document.querySelector('.lp-env')).visibility==='visible'));
di('cambiada: '+await env());
di('en la tarjeta: '+await ev(()=>[...document.querySelectorAll('.lp-re .lp-pl')].map(e=>e.textContent).join(' · ')));
for(const s of ['.lp-env','.lp-la7','.lp-pi7 a','.lp-re:nth-child(4) .lp-fle.de']){const r=await ve(s);di(s+' '+(r||'se pulsa'),!r)}
await p.screenshot({path:new URL('./sal/',import.meta.url).pathname+`lpc_${mo}_${L}.png`});
await pulsa(await p.$('#volver'));await fin();di('vuelve a la portada y se esconde',await ev(()=>document.getElementById('lp').hidden));
await z(400);await entra();
/* tocar el sobre lo abre sin esperar */
await z(300);if(await ev(()=>getComputedStyle(document.querySelector('.lp-bo')).display!=='none')){await pulsa(await p.$('.lp-bo'));await z(200);di('tocar el sobre lo abre: '+await ev(()=>ggPeli.t.toFixed(1)),await ev(()=>ggPeli.t>1.4))}
di('segunda visita, empieza en '+await ev(()=>ggPeli.t.toFixed(1)),await ev(()=>ggPeli.t<6));
console.log(`${mo} ${L}: ${mal?mal+' MAL':'bien'}\n  `+o.join('\n  '));await b.close();process.exit(mal?1:0);
