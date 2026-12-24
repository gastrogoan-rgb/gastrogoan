// El Pase en marcha real, por tramos. uso: tirapa.mjs pc|m tramo(0..3)
import {createRequire} from 'node:module'; const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const m=process.argv[2]==='m',tr=+process.argv[3];const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],headless:true});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',e=>{if(e.type()==='error')console.log('CONS',e.text().slice(0,300))});await p.setViewport(m?{width:300,height:620,isMobile:true,hasTouch:true}:{width:720,height:405});await p.goto('http://localhost:8950/web-cero/index.html');
const z=t=>new Promise(r=>setTimeout(r,t));await p.waitForFunction("document.getElementById('logo').style.pointerEvents==='auto'",{timeout:40000});
const h=await p.$$('.hueco');if(m)await h[3].tap();else await h[3].click();await p.waitForFunction("!document.getElementById('pel').hidden",{timeout:40000});await p.waitForFunction('ggPaL()');
const D=[0,57,83,109][tr];await p.waitForFunction('ggPeli.t>.3',{timeout:20000});if(D)await p.evaluate(t=>{ggPeli.t=t;ggPeli.on=true},D);const t0=Date.now();let k=0;
while(k<24){const q=D+k*1.1+.6;await p.waitForFunction(q=>ggPeli.t>=q||!ggPeli.on,{timeout:20000},q);await p.screenshot({path:`sal/tr_${m?'m':'p'}${tr}_${String(k++).padStart(2,'0')}.png`})}
if(tr===3){const e=await p.evaluate(()=>[ggPeli.fin.toFixed(0),ggPeli.on]);console.log(m?'móvil':'pc','dura',e[0],'s')}
const a=await p.metrics();const nf=await p.evaluate(()=>new Promise(r=>{let k=0;const f=()=>{k++<30?requestAnimationFrame(f):r(k)};f()}));const c=await p.metrics();console.log(m?'móvil':'pc',tr,'código por fotograma',((c.ScriptDuration-a.ScriptDuration)/nf*1000).toFixed(2),'ms');await b.close();
