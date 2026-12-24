// Inspector: recorre todas las pantallas en un tamaño y busca texto cortado, pisado, tapado o pequeño. uso: inspector.mjs W H [idioma] [foto]
import {createRequire} from 'node:module'; const pp=createRequire('/home/user/gastrogoan/')('puppeteer-core');
const [W,H]=[+process.argv[2],+process.argv[3]],idi=process.argv[4]||'es',foto=process.argv[5];const b=await (pp.default||pp).launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],headless:true});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',W,H,e.message));await p.setViewport({width:W,height:H});await p.goto('http://localhost:8950/web-cero/'+(idi==='es'?'':idi+'/'));await new Promise(r=>setTimeout(r,3200));
await p.evaluate(()=>{window.mira=(n,ex=[])=>{const o=[],V=[],W=innerWidth,H=innerHeight;const w=document.createTreeWalker(document.getElementById('todo'),NodeFilter.SHOW_TEXT);
 while(w.nextNode()){const t=w.currentNode;if(!t.textContent.trim())continue;const e=t.parentElement;if(e.closest('.solo-lector,script,style,#cu,.od,#foK,.lm,.pi'))continue;const c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none')continue;let op=1,cl=null,x=e;for(;x&&x!==document.body;x=x.parentElement){const k=getComputedStyle(x);op*=+k.opacity}if(op<.35)continue;
  const g=document.createRange();g.selectNodeContents(t);let R=[...g.getClientRects()].filter(r=>r.width>1&&r.height>1);
  /* recorte por contenedores */let q=e;while(q&&q.id!=='todo'){const k=getComputedStyle(q);if(k.overflow!=='visible'||k.clipPath!=='none'){const m=q.getBoundingClientRect();R=R.filter(r=>r.bottom>m.top+2&&r.top<m.bottom-2&&r.right>m.left+2&&r.left<m.right-2)}q=q.parentElement}
  const ca=e.closest('.cara');if(ca){const k=(getComputedStyle(ca).clipPath.match(/inset\(([^)]*)\)/)||[,''])[1].split(' ').map(parseFloat);const [t0,r0,b0,l0]=[k[0]||0,k[1]??k[0]??0,k[2]??k[0]??0,k[3]??k[1]??k[0]??0];R=R.filter(r=>{const y=(r.top+r.bottom)/2,x=(r.left+r.right)/2;return y>t0&&y<H-b0&&x>l0&&x<W-r0})}
  if(!R.length)continue;const fs=parseFloat(c.fontSize)*(R[0].height/(parseFloat(c.lineHeight)||R[0].height)>0?1:1);const bl=e.closest('.pa-t,.pa-g,#paF,#paNo,.ft,.ca,.cs,.fs,.fm,.tr,.nota,.pb,#volver,.yt,#yoX,.mq,#foL,figcaption,#meT p,#meD,.ru,.man,#meB button,#liT,#liH,#liX,#liN,#liB,.cor,#huecos button,#huecos,.wa,.logo')||e;
  for(const r of R)V.push({t:t.textContent.trim().slice(0,18),r,bl,fs,id:bl.id||bl.className||bl.tagName})}
 const ok=v=>ex.some(s=>v.bl.matches&&v.bl.matches(s));
 for(const v of V){if(ok(v))continue;const m=v.r.height*.16;if(v.r.left<1||v.r.right>W-1)o.push('corta «'+v.t+'» '+Math.round(v.r.left)+'→'+Math.round(v.r.right));if(v.r.top+m<0||v.r.bottom-m>H)o.push('fuera «'+v.t+'» y '+Math.round(v.r.top));if(v.fs<11.5)o.push('pequeña «'+v.t+'» '+v.fs)}
 for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const a=V[i],c=V[j];if(a.bl===c.bl||a.bl.contains(c.bl)||c.bl.contains(a.bl)||ok(a)||ok(c))continue;const mx=Math.min(a.r.height,c.r.height)*.24;if(a.r.left<c.r.right-2&&a.r.right>c.r.left+2&&a.r.top+mx<c.r.bottom-mx&&a.r.bottom-mx>c.r.top+mx)o.push('pisa «'+a.t+'» con «'+c.t+'»')}
 const pe=document.getElementById('pel');if(!pe.hidden){const q=pe.getBoundingClientRect();for(const v of V)if(!ok(v)&&!v.bl.closest('#pel')&&v.r.left<q.right&&v.r.right>q.left&&v.r.top+v.r.height*.2<q.bottom&&v.r.bottom-v.r.height*.2>q.top)o.push('bajo el reproductor «'+v.t+'»')}
 const z={};for(const x of new Set(o)){const k=x.split(' «')[0];(z[k]=z[k]||[]).push(x.slice(k.length+1))}return Object.entries(z).map(([k,v])=>n+': '+k+' '+v.slice(0,3).join(' ')+(v.length>3?' (+'+(v.length-3)+')':''))}});
const S=[];const G=await p.evaluate(()=>[ggFR,ggMeC,ggLiC]);const [FR,FL]=G[0],[A0,A1,B0,C0]=G[1],[L0,LP,LE]=G[2];
const paso=async(n,js,ex,f)=>{await p.evaluate(js);const r=await p.evaluate((n,ex)=>mira(n,ex),n,ex||[]);S.push(...r);if(foto&&f)await p.screenshot({path:`sal/in_${idi}_${W}x${H}_${f}.png`})};
S.push(...await p.evaluate(()=>mira('portada',['.logo'])));if(foto)await p.screenshot({path:`sal/in_${idi}_${W}x${H}_00.png`});
await paso('quién soy','ggYo(.20)',[],'01');await paso('soy Marcos','ggYo(1)',[],'02');
const f=[.72,.80,.80,.84,.75,.80,.97,.86,.86,.88,.90,.90,.85,1],ex={3:['.fm'],6:['.tr'],11:[]};
for(let k=0;k<14;k++)await paso('tray '+k,`ggFo(${FR[k][0]+f[k]*FL[k]})`,k===13?['.fe:nth-child(13) .ca:not(#f2)','.ca:not(#f2)']:ex[k],String(k+3).padStart(2,'0'));
await paso('tray 13a',`ggFo(${FR[13][0]+.35*FL[13]})`,[]);
for(let k=0;k<4;k++)await paso('ment '+k,`ggMe(${A0+k*A1+1.85})`,[],'2'+k);
await paso('palabras',`ggMe(${B0+2.6})`,['.ru'],'24');await paso('me dicen',`ggMe(${B0+2.6},-1)`,['.ru'],'25');await paso('pienso',`ggMe(${B0+2.6},1)`,['.ru'],'26');
for(const [i,z] of [1.6,3.2,4.9,7.2].entries())await paso('final '+i,`ggMe(${C0+z})`,[],'3'+i);
await paso('libro mesa','ggLi(1.95)',[],'40');await paso('libro foto',`ggLi(${L0+LP+.02})`,[],'41');await paso('libro texto',`ggLi(${L0+LP*2+1})`,[],'42');await paso('libro fin',`ggLi(${G[2][3]})`,[],'43');
if(process.argv[6]!=='sinpase'){await p.evaluate(()=>ggPa(1));await p.waitForFunction('ggPaL()',{timeout:20000});let n=50;for(const [k,d] of [['KA',-.2],['KA',.95],['KB',.92],['KC',1],['KD',2.15],['KE',1.02],['F1',1.7],['F2',2.15],['F3',2.75],['F4',2],['F5',2],['F5',4],['F5',5.5],['F5',6.9],['F5',8.2],['F6',1.75],['F7',1.95],['F8',2.65],['F9',1.7],['F9',3.25],['F10',2.2],['F11',1.7],['PZ',0]])await paso('pase '+k+'+'+d,`ggPa(ggPaC.${k}+(${d}))`,k==='KA'&&d<0?['.gr']:[],String(n++))}
console.log(`${idi} ${W}x${H}:`,S.length?'\n   '+S.join('\n   '):'limpio');await b.close();
