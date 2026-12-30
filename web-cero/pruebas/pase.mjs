// El Pase: tocar piezas de verdad, seguir, volver y botones. uso: pase.mjs pc|m [idioma]
import {createRequire} from 'node:module'; const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const m=process.argv[2]==='m',L=process.argv[3]||'es';const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],headless:true});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('requestfailed',r=>console.log('FALLA',r.url().slice(-60)));await p.setViewport(m?{width:390,height:780,isMobile:true,hasTouch:true}:{width:1100,height:620});await p.goto(`http://localhost:${process.env.PUERTO||8950}/web-cero/`+(L==='es'?'':L+'/'));
const z=t=>new Promise(r=>setTimeout(r,t)),fin=()=>p.waitForFunction("document.getElementById('logo').style.pointerEvents==='auto'",{timeout:40000});await fin();await z(500);
const h=await p.$$('.hueco');if(m)await h[3].tap();else await h[3].click();await p.waitForFunction("!document.getElementById('pel').hidden",{timeout:40000});await p.waitForFunction('ggPaL()');await p.waitForFunction('ggPeli.t>.3',{timeout:20000});const o=[];
o.push('arranca sola '+await p.evaluate(()=>ggPeli.on));
/* hasta las 32 */
await p.evaluate(()=>{ggPeli.t=ggPeli.K.find(k=>Math.abs(k[2]-(ggPaC.CG+.96)*.5)<1e-3)[0]+.4;ggPeli.on=true});await z(900);
const tx=()=>p.evaluate(()=>[...document.querySelectorAll('#pa .pa-g')].filter(e=>getComputedStyle(e.children[1]).visibility==='visible').map(e=>e.innerText.replace(/\s+/g,' ').trim()).join(' || '));
const pos=await p.evaluate(()=>ggPaDonde([4,21,12]));
for(const [i,q] of pos.entries()){if(m)await p.touchscreen.tap(q[0],q[1]);else await p.mouse.click(q[0],q[1]);await z(900);o.push('toca '+i+': '+await tx()+' · en marcha '+await p.evaluate(()=>ggPeli.on));if(i===0)await p.screenshot({path:`sal/pase_${m?'m':'p'}_${L}.png`})}
await p.keyboard.press('Space');await z(1500);o.push('sigue: '+await tx()+' · '+await p.evaluate(()=>ggPeli.on));
/* adelante hasta el final */
for(let i=0;i<90&&await p.evaluate(()=>ggPeli.t<ggPeli.fin-.2);i++){await (await p.$$('#pel button'))[2].click();await z(60)}await p.waitForFunction(()=>!ggPeli.on,{timeout:15000});await z(1500);o.push('dura '+await p.evaluate(()=>Math.round(ggPeli.fin))+' s');
o.push('final: '+await p.evaluate(()=>['paFb','paFd'].map(i=>{const e=document.getElementById(i),r=e.getBoundingClientRect(),c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e.textContent+' '+(e.contains(c)?'se pulsa':'TAPADO por '+(c&&(c.id||c.className)))+(e.href?' → '+decodeURIComponent(e.href.split('text=')[1]||e.href):'')}).join(' | ')));
/* elegir otro día, cena y la semana que viene: el enlace tiene que llevarlo */{const da=async s=>{const e=await p.$(s);if(m)await e.tap();else await e.click();await z(150)};const men=()=>p.evaluate(()=>decodeURIComponent((document.getElementById('paFb').href.split('text=')[1]||document.getElementById('paFb').href)));await da('.p5me button:last-child');await da('.p5dd button:nth-child(12)');await da('.p5tu button:last-child');const d=await p.evaluate(()=>document.querySelector('.p5dd button[aria-pressed=true]').getAttribute('aria-label')),t=await men();o.push('elige '+d+' → '+t+(t.includes(d)?' · BIEN':' · MAL'));const c=await p.$$eval('.p5dd button,.p5tu button,.p5me button,#paFb',l=>l.map(e=>e.getBoundingClientRect()).filter(r=>r.height&&r.height<36||r.width&&r.width<36).length);o.push('botones de menos de 36 px: '+c)}
const v=await p.$('#volver');if(m)await v.tap();else await v.click();await fin();o.push('vuelve a la portada, se esconde '+await p.evaluate(()=>document.getElementById('pa').hidden));
/* segunda visita */
await z(400);const h2=await p.$$('.hueco');if(m)await h2[3].tap();else await h2[3].click();await p.waitForFunction("!document.getElementById('pel').hidden",{timeout:40000});await z(1200);o.push('segunda vez, empieza en '+await p.evaluate(()=>ggPeli.t.toFixed(1)));
console.log((m?'móvil':'pc')+' '+L+':\n  '+o.join('\n  '));await b.close();
