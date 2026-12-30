// Le Petit Comité: entrar de verdad, los vídeos, las puertas, el catálogo, el formulario (WhatsApp y correo), salir y volver. uso: lpc.mjs pc|m|t [idioma]   (t = móvil tumbado)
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
/* las ocasiones: se eligen, y «Quiero celebrarlo» llega a la reserva con la ocasión escrita */
await a('o',.80,900);{const bs=await p.$$('.lp-lu button');di('ocasiones: '+bs.length,bs.length===9);await pulsa(bs[5]);await z(1700);const r=await ev(()=>[[...document.querySelectorAll('.lp-lu button')].findIndex(b=>b.getAttribute('aria-pressed')==='true'),document.querySelector('.lp-nu b').textContent,ggPeli.on]);di('elegir aniversario: '+r.join(' · '),r[0]===5&&r[1]==='22'&&!r[2]);
for(const s of ['.lp-qu','.lp-lu button:last-child']){const r=await ve(s);di(s+' '+(r||'se pulsa'),!r)}
await pulsa(await p.$('.lp-qu'));await z(2600);const c=await ev(()=>[document.getElementById('lp71').value,getComputedStyle(document.querySelector('.lp-fo7')).visibility]);di('y lleva a la reserva: '+c.join(' · '),!!c[0]&&c[1]==='visible')}
/* el catálogo: los nombres, el plato y las flechas */
await a('h0',.40,1800);di('propuesta: '+await cu(),await cu()===0);
if(mo!=='t'){await pulsa((await p.$$('.lp-ta button'))[5]);await z(1600);di('toca un nombre: '+await cu(),await cu()===5&&await ev(()=>document.querySelectorAll('.lp-ta button')[5].getAttribute('aria-pressed')==='true'))}
{const c=await cu(),[x,y]=await ev(i=>{const r=document.querySelectorAll('.lp-pl')[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},c);await toca(x,y);await z(1600);di('toca el plato y pasa: '+await cu(),await cu()===c+1)}
if(mo==='pc'){const c=await cu();await (await p.$$('.lp-fx'))[0].click();await z(1400);di('la flecha vuelve: '+await cu(),await cu()===c-1)}
if(mo!=='t'){await pulsa(await p.$('.lp-qu.os'));await z(2600);const v=await ev(()=>[document.getElementById('lp70').value,[...document.querySelectorAll('.lp-op button')].findIndex(b=>b.getAttribute('aria-checked')==='true')]);di('«Quiero algo así»: '+v.join(' · '),/«.+»/.test(v[0])&&v[1]>0)}
/* contacto */
await a('z',-.05,2200);await ev(()=>{for(const e of document.querySelectorAll('.lp-fo7 input')){e.value='';e.dispatchEvent(new Event('input'))}document.querySelector('.lp-op button').click()});await z(200);
const lee=()=>ev(()=>[...document.querySelectorAll('.lp-env')].map(e=>e.href)),txt=h=>decodeURIComponent(h.split('text=')[1]).replace(/\n/g,' / '),e0=await lee();di('mensaje de salida: '+txt(e0[0]),!/undefined|NaN/.test(txt(e0[0])));
{const y=()=>ev(()=>[document.getElementById('lp').scrollTop,document.querySelector('.lp-fo7').getBoundingClientRect().top].join()),y0=await y(),pl=()=>ev(()=>document.getElementById('lp70').placeholder),p0=await pl();
await pulsa((await p.$$('.lp-op button'))[1]);await z(200);di('se elige formato',await ev(()=>document.querySelectorAll('.lp-op button')[1].getAttribute('aria-checked')==='true'));di('y cambia el ejemplo',await pl()!==p0);
for(const [i,t] of ['cata de cinco vinos','mis 40 años','14 personas','20 de febrero','mi casa, en Gavà','una alergia al marisco'].entries()){await pulsa(await p.$('#lp7'+i));await p.keyboard.type(t);await z(60)}
await z(300);const e=await lee(),w=txt(e[0]);di('escrito: '+w,/cata de cinco vinos/.test(w)&&/mis 40 años/.test(w)&&/14 personas/.test(w)&&/20 de febrero/.test(w)&&/Gavà/.test(w)&&/alergia al marisco/.test(w));
di('WhatsApp a su número',/^https:\/\/wa\.me\/34\d{9}\?text=/.test(e[0]));const c=new URL(e[1]);di('correo con asunto y lo mismo',c.protocol==='mailto:'&&/@/.test(c.pathname)&&!!c.searchParams.get('subject')&&/Gavà/.test(c.searchParams.get('body'))&&/40 años/.test(c.searchParams.get('body')));
di('nada se mueve al escribir ('+y0+' → '+await y()+')',y0===await y());di('la película espera',await ev(()=>!ggPeli.on))}
await ev(()=>document.activeElement.blur());await z(500);
for(const s of ['.lp-env','.lp-env.co','#lp70','#lp74','#lp75','.lp-op button:last-of-type']){const r=await ve(s);di(s+' '+(r||'se pulsa'),!r)}
await p.screenshot({path:new URL('./sal/',import.meta.url).pathname+`lpc_${mo}_${L}.png`});
await pulsa(await p.$('#volver'));await fin();di('vuelve a la portada y se esconde',await ev(()=>document.getElementById('lp').hidden));
di('al salir se paran los vídeos',await ev(()=>[...document.querySelectorAll('#lp video')].every(v=>v.paused)));
await z(400);await entra();
di('segunda visita, empieza en '+await ev(()=>ggPeli.t.toFixed(1)),await ev(()=>ggPeli.t<6));
console.log(`${mo} ${L}: ${mal?mal+' MAL':'bien'}\n  `+o.join('\n  '));await b.close();process.exit(mal?1:0);
