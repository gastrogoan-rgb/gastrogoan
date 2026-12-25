// Le Petit Comité: entrar de verdad, seguir, menús, invitación, WhatsApp, salir y volver. uso: lpc.mjs pc|m|t [idioma]   (t = móvil tumbado)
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
/* a los menús, con el botón de adelante */
const der=async(k,t)=>{for(let i=0;i<k;i++){await pulsa((await p.$$('#pel button'))[2]);await z(110)}await z(t)};
const cu=()=>ev(()=>[...document.querySelectorAll('.lp-ca')].map(e=>getComputedStyle(e).visibility==='visible'?1:0).join(''));
await der(9,2600);di('nueve veces adelante, primer menú: '+await cu(),await cu()==='10000000');await der(1,2600);di('adelante, segundo menú: '+await cu(),await cu()==='01000000');
if(mo!=='t'){
  const c=(await p.$$('.lp-ch button'))[3];await pulsa(c);await z(1500);
  di('toca un menú: '+await ev(()=>[...document.querySelectorAll('.lp-ca')].filter(e=>getComputedStyle(e).visibility==='visible').map(e=>e.innerText.replace(/\s+/g,' ').slice(0,70)).join('|')),await ev(()=>document.querySelectorAll('.lp-ch button')[3].getAttribute('aria-pressed')==='true'));
}
await der(20,3200);
const env=()=>ev(()=>decodeURIComponent(document.querySelector('.lp-env').href.split('text=')[1]).replace(/\n/g,' / '));
di('final, invitación de salida: '+await env());
if(mo==='pc'){
  const g=await p.$$('.lp-gr');await (await g[0].$$('button'))[2].click();await p.focus('.lp-ran input');
  for(let i=0;i<8;i++)await p.keyboard.press('ArrowRight');
  await (await g[2].$$('button'))[1].click();await (await g[3].$$('button'))[1].click();await z(900);
}else{
  const f=await p.$$('.lp-fle.de');
  for(const [i,k] of [[0,2],[1,3],[2,1],[3,1]])for(let q=0;q<k;q++){await f[i].tap();await z(60)}
  await z(900);
}
di('la película no se mueve al elegir',await ev(()=>getComputedStyle(document.querySelector('.lp-env')).visibility==='visible'));
di('cambiada: '+await env());
di('en la tarjeta: '+await ev(()=>[...document.querySelectorAll('.lp-re .lp-pl')].map(e=>e.textContent).join(' · ')));
for(const s of ['.lp-env .lp-bt','.lp-env .lp-la','.lp-pi7 a']){const r=await ve(s);di(s+' '+(r||'se pulsa'),!r)}
await p.screenshot({path:`sal/lpc_${mo}_${L}.png`});
await pulsa(await p.$('#volver'));await fin();di('vuelve a la portada y se esconde',await ev(()=>document.getElementById('lp').hidden));
await z(400);await entra();await z(900);di('segunda visita, empieza en '+await ev(()=>ggPeli.t.toFixed(1)),await ev(()=>ggPeli.t<4));
console.log(`${mo} ${L}: ${mal?mal+' MAL':'bien'}\n  `+o.join('\n  '));await b.close();process.exit(mal?1:0);
