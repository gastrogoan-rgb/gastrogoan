// Fotogramas de Trayectoria rodada. uso: plato.mjs W H idioma prefijo '[["plano",seg],…]' (vacío: uno por plano) [densidad]
import {createRequire} from 'node:module'; const P=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const [,,W='1280',H='720',idi='es',sal='/tmp/p',J='',D='1']=process.argv;const b=await (P.default||P).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',x=>console.log('ERR',x.message));p.on('console',x=>x.type()==='error'&&console.log('CON',x.text().slice(0,900)));await p.setViewport({width:+W,height:+H,deviceScaleFactor:+D});
await p.goto('http://localhost:8950/web-cero/'+(idi==='es'?'':idi+'/'),{waitUntil:'load'});await new Promise(r=>setTimeout(r,900));
await p.evaluate(()=>{ggPt(0)});for(let i=0;i<30&&!(await p.evaluate(()=>ggPtL()));i++)await new Promise(r=>setTimeout(r,200));
let T=J?JSON.parse(J):(await p.evaluate(()=>ggPlanos())).map(([n,a,d])=>[n,d*.78]);let n=0;for(const[k,s]of T){await p.evaluate(`ggPt(${JSON.stringify(k)},${s})`);await p.screenshot({path:`${sal}_${String(n++).padStart(2,'0')}.jpg`,type:'jpeg',quality:88})}
await b.close();
