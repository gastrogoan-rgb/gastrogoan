// Pasa por TODO El Pase a saltitos: seguido (cada .03) y en frío (recién medido, como al girar el móvil). Ningún instante puede dar error. uso: roto.mjs W H [idioma]
import {createRequire} from 'node:module'; const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const [W,H,L]=[+process.argv[2]||320,+process.argv[3]||560,process.argv[4]||'es'];const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],headless:true});
const p=await b.newPage();await p.setViewport({width:W,height:H});await p.goto('http://localhost:8950/web-cero/'+(L==='es'?'':L+'/'));await p.waitForFunction('window.ggYo');await new Promise(r=>setTimeout(r,1200));await p.evaluate(()=>ggPa(1));await p.waitForFunction('ggPaL()',{timeout:20000});
const r=await p.evaluate(async()=>{const o={},F=ggPaC.PZ,no=(k,u)=>(o[k]=o[k]||[]).push(+u.toFixed(2));let n=0,t0=performance.now();ggPa(0);
 for(let u=0;u<=F;u+=.03){try{ggPaP(u);n++}catch(e){no('seguido · '+e.message,u)}if(n%20===0)await new Promise(r=>setTimeout(r))}
 for(let i=0;i<70;i++){const u=(i+.37)/70*F;try{ggPa(u);n++}catch(e){no('en frío · '+e.message,u)}await new Promise(r=>setTimeout(r))}
 return[o,n,Object.entries(ggPaC).map(([k,v])=>k+'='+v.toFixed(2)).join(' '),((performance.now()-t0)/1e3).toFixed(0)]});
console.log(`${L} ${W}x${H}:`,Object.keys(r[0]).length?JSON.stringify(r[0]).slice(0,900)+'\n'+r[2]:`ningún error en ${r[1]} instantes (${r[3]} s)`);await b.close();
