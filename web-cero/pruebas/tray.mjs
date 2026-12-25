// Fotos de cada momento de Trayectoria. uso: tray.mjs W H [idioma] [prefijo de salida]
import {createRequire} from 'node:module'; const P=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const [,,W='1440',H='810',idi='es',sal='/tmp/t']=process.argv;const b=await (P.default||P).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',x=>console.log('ERR',x.message));await p.setViewport({width:+W,height:+H});
await p.goto('http://localhost:8950/web-cero/'+(idi==='es'?'':idi+'/'),{waitUntil:'load'});await new Promise(r=>setTimeout(r,1800));const [FR,FL]=await p.evaluate(()=>ggFR);
const T=process.argv[6]?JSON.parse(process.argv[6]):[['y',.49],['y',.72],['y',1],[1,.22],[1,.80],[2,.80],[3,.40],[3,.95],[4,.75],[5,.80],[6,.97],[7,.86],[8,.86],[9,.86],[10,.14],[10,.90],[11,.90],[12,.90],[13,.34],[13,1]];let n=0;
for(const [k,f] of T){await p.evaluate(k==='y'?`ggYo(${f})`:`ggFo(${FR[k][0]+f*FL[k]})`);await new Promise(r=>setTimeout(r,k==='y'?160:260));await p.screenshot({path:`${sal}_${String(n++).padStart(2,'0')}.jpg`,type:'jpeg',quality:84})}
await b.close();
