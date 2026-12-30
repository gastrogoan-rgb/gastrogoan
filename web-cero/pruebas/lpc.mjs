// Le Petit Comité: entrar de verdad, los vídeos, las puertas, el catálogo, el mensaje de WhatsApp y llamar, salir y volver. uso: lpc.mjs pc|m|t [idioma]   (t = móvil tumbado)
import {createRequire} from 'node:module';
const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const mo=process.argv[2],m=mo!=='pc',L=process.argv[3]||'es',P=process.env.PUERTO||8950;
const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],headless:true});
const p=await b.newPage();
let mal=0;const o=[],di=(t,ok=true)=>{if(!ok)mal++;o.push((ok?'· ':'✗ ')+t)};
p.on('pageerror',e=>di('ERROR '+e.message,false));
p.on('requestfailed',r=>{if(!/\.(mp4|webm)$/.test(r.url()))di('FALLA '+r.url().slice(-60),false)}); // un vídeo que se deja de ver corta su descarga: es lo normal
p.on('response',r=>r.status()>=400&&di('HTTP '+r.status()+' '+r.url().slice(-60),false));
await p.setViewport(mo==='m'?{width:390,height:780,isMobile:true,hasTouch:true}:mo==='t'?{width:844,height:390,isMobile:true,hasTouch:true}:{width:1280,height:720});
await p.goto(`http://localhost:${P}/web-cero/`+(L==='es'?'':L+'/'));
const z=t=>new Promise(r=>setTimeout(r,t)),pulsa=async e=>m?e.tap():e.click(),ev=(f,...a)=>p.evaluate(f,...a),toca=async(x,y)=>m?p.touchscreen.tap(x,y):p.mouse.click(x,y);
const fin=()=>p.waitForFunction("document.getElementById('logo').style.pointerEvents==='auto'",{timeout:40000});
await fin();await z(500);
const entra=async()=>{const h=await p.$$('.hueco');await pulsa(h[5]);await p.waitForFunction("!document.getElementById('pel').hidden",{timeout:40000});await p.waitForFunction('ggLpL()',{timeout:20000})};
const ve=s=>ev(s=>{const e=document.querySelector(s);if(!e)return'no está';const r=e.getBoundingClientRect(),c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e.contains(c)?'':'TAPADO por '+(c&&(c.id||c.className||c.tagName))},s);
/* llevar la película a un momento, como si se hubiera llegado viéndola */
const a=async(k,mas=0,espera=900)=>{await ev((k,mas)=>{const u=(ggLpA[k]+mas)*.5;let t=0;for(;t<ggPeli.fin;t+=.05){const q=ggPeli.K.find(q=>t<=q[1]);if(q[2]+(q[3]-q[2])*(t-q[0])/Math.max(.001,q[1]-q[0])>=u)break}ggPeli.t=t;ggPeli.on=true;ggPeli.par=false},k,mas);await z(espera)};
const cu=()=>ev(()=>ggLpM());
await entra();await p.waitForFunction('ggPeli.t>.4',{timeout:20000});di('arranca sola',await ev(()=>ggPeli.on));
di('sin la foto de por medio',await ev(()=>getComputedStyle(document.getElementById('secf')).visibility==='hidden'));
await z(1500);di('el primer plano se mueve',await ev(()=>{const v=document.querySelector('#lp video.va');return!!v&&!v.paused&&v.currentTime>0}));
/* los servicios se tocan: la puerta de en medio se abre y la película espera */
await a('s0',-.30,700);{const[x,y]=await ev(()=>[innerWidth/2,innerHeight*.52]);await toca(x,y);await z(1600);di('tocar una puerta la abre',await ev(()=>getComputedStyle(document.querySelectorAll('.lp-pu .lp-t')[1]).visibility==='visible'&&!ggPeli.on))}
{const n=await ev(()=>[...document.querySelectorAll('#lp video')].filter(v=>!v.paused).length);di('vídeos en marcha a la vez: '+n,n<=3)}
/* el catálogo: los nombres, el plato y las flechas */
await a('h0',.40,1800);di('propuesta: '+await cu(),await cu()===0);
if(mo!=='t'){await pulsa((await p.$$('.lp-ta button'))[5]);await z(1600);di('toca un nombre: '+await cu(),await cu()===5&&await ev(()=>document.querySelectorAll('.lp-ta button')[5].getAttribute('aria-pressed')==='true'))}
{const c=await cu(),[x,y]=await ev(i=>{const r=document.querySelectorAll('.lp-pl')[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},c);await toca(x,y);await z(1600);di('toca el plato y pasa: '+await cu(),await cu()===c+1)}
if(mo==='pc'){const c=await cu();await (await p.$$('.lp-fx'))[0].click();await z(1400);di('la flecha vuelve: '+await cu(),await cu()===c-1)}
/* contacto */
await a('z',-.05,2200);
const env=()=>ev(()=>decodeURIComponent(document.querySelector('.lp-env').href.split('text=')[1]).replace(/\n/g,' / ')),e0=await env();di('mensaje de salida: '+e0);
for(let k=0;k<3;k++){await pulsa((await p.$$('.lp-cn button'))[1]);await z(60)}await pulsa((await p.$$('.lp-cn button'))[0]);
await p.select('#lp7o','3');await p.select('#lp7m','4');await p.select('#lp7l','1');await z(600);{const e=await env();di('cambiado: '+e,e!==e0&&/14/.test(e))}
di('la película no se mueve al elegir',await ev(()=>getComputedStyle(document.querySelector('.lp-fo7')).visibility==='visible'));
{const t=await ev(()=>[document.querySelector('.lp-tel').href,document.querySelector('.lp-tel').textContent]);di('llamar: '+t.join(' · '),/^tel:\+34\d{9}$/.test(t[0]))}
for(const s of ['.lp-env','.lp-tel','#lp7o','.lp-cn button:last-of-type']){const r=await ve(s);di(s+' '+(r||'se pulsa'),!r)}
await p.screenshot({path:new URL('./sal/',import.meta.url).pathname+`lpc_${mo}_${L}.png`});
await pulsa(await p.$('#volver'));await fin();di('vuelve a la portada y se esconde',await ev(()=>document.getElementById('lp').hidden));
di('al salir se paran los vídeos',await ev(()=>[...document.querySelectorAll('#lp video')].every(v=>v.paused)));
await z(400);await entra();
di('segunda visita, empieza en '+await ev(()=>ggPeli.t.toFixed(1)),await ev(()=>ggPeli.t<6));
console.log(`${mo} ${L}: ${mal?mal+' MAL':'bien'}\n  `+o.join('\n  '));await b.close();process.exit(mal?1:0);
