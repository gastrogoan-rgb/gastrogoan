/* ══ TRAYECTORIA · 2. La formación ══
   Todo lo mueve el scroll (foU, en pasos). Cada etapa se entiende sin leer: el efecto ES el significado.
   0 el año gira hacia atrás (Omega Chronicle) · 1 un grado se parte en dos · 2 las letras forman una escalera · 3 muro de letras que se cruzan (Exo Ape)
   4 los números se convierten en máster (texto que se descifra, DualFroz) · 5 lo aprendido cae y se puede coger y lanzar (el juego de fotos de Jorge Riera; física: matter.js) */
const V_INICIO=new Date(2012,8,17); /* PROVISIONAL: falta el día exacto */
const FU=.62,FR=[[0,2.3],[2.3,3.9],[3.9,5.4],[5.4,7.0],[7.0,8.5],[8.5,10.3]];
const FO=[{a:2012},
 {a:2012,t:['Grado','medio'],s:'Dos. A la vez.|Escuela de Hostelería de Castelldefels',n:'dormir,|ya dormiré'},
 {a:2015,t:['Grado','superior'],s:'Dirección de cocina.|Institut Martí Dot',n:'un escalón|más',izq:1},
 {a:2017,m:['Aponiente','ABaC'],s:'Medio año aprendiendo de los grandes.'},
 {a:2018,t:['Máster'],s:'Administración de negocios gastronómicos.|CETT',n:'ahora,|los números'},
 {a:2018,t:['Y sin','parar.'],pi:['Pastelería','Cocina de vanguardia','Eventos','Gestión','Producto','Equipos','Costes','Procesos'],n:'cógelos|y lánzalos'}];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],miles=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.');
const fo=$('fo'),foA=$('foA'),foI=$('foI'),foD=$('foD'),foL=$('foL');let foU=-9,foG={},foT=0;
const FLE='<svg viewBox="0 0 54 40"><path pathLength="1" d="M50 2C51 22 34 33 6 30"/><path pathLength="1" d="M14 22 5 30 15 37"/></svg>';
foA.innerHTML=[0,1,2,3].map(k=>`<span class="od"><span>${[...(k%2?'09876543210':'01234567890')].map(d=>`<b>${d}</b>`).join('')}</span></span>`).join('');
const foC=[...foA.querySelectorAll('.od>span')];
$('foE').innerHTML=FO.map((e,i)=>i===0?'':`<section class="fe">${e.t?`<div class="ft">${(i===1?[0,1]:[0]).map(()=>`<h3>${e.t.map(p=>`<span class="yl">${[...p].map(x=>`<span class="q">${x===" "?"&nbsp;":x}</span>`).join('')}</span>`).join(' ')}</h3>`).join('')}</div>`:`<div class="fm">${[0,1,2,3,4].map(r=>`<p>${(e.m[r%2]+' ').repeat(r%2?12:7)}</p>`).join('')}</div>`}${e.s?`<p class="fs">${e.s.split('|').map(z=>`<span>${z.split(' ').map(w=>`<span class="pw">${w}</span>`).join(' ')}</span>`).join('')}</p>`:''}${e.n?`<div class="nota" aria-hidden="true"><div></div>${FLE}</div>`:''}${e.pi?`<div class="fp">${e.pi.map((x,k)=>`<span class="pi${k%3===1?' v':''}">${x}</span>`).join('')}</div>`:''}</section>`).join('');
const foS=[null,...$('foE').children].map(e=>e&&{e,h:[...e.querySelectorAll('h3')],q:[...e.querySelectorAll('h3')].map(h=>[...h.querySelectorAll('.q')]),l:[...e.querySelectorAll('h3')].map(h=>[...h.children]),s:e.querySelector('.fs'),w:[...e.querySelectorAll('.fs .pw')],n:e.querySelector('.nota'),m:[...e.querySelectorAll('.fm p')]});
let foHoy,foN;

function foMedir(){const m=W<700,pad=M.pad,an=W-2*pad;foHoy=new Date();foHoy.setHours(12,0,0,0);foN=Math.round((foHoy-V_INICIO)/864e5);foG.F=Math.min(W*(m?.40:.372),H*.80);foG.c=(m?an*.17:Math.min(W*.075,H*.14))/foG.F;foA.style.fontSize=foG.F+'px';
 const f=foG.f=m?19:lim(W*.0235,20,42);for(const e of[foI,foD,foL])e.style.fontSize=f+'px';for(const e of[foI,foL])e.style.left=pad+'px';foD.style.right=pad+'px';for(const e of[foI,foD,foL])e.style.bottom=pad+'px';
 foS.forEach((s,i)=>{if(!s)return;if(s.n)s.n.style.fontSize=(m?25:lim(W*.0205,24,40))+'px';if(s.s)s.s.style.fontSize=(m?19:lim(W*.0225,20,40))+'px';
  if(s.h.length){const T=s.h[0].parentNode;T.style.fontSize='100px';const wd=Math.max(...s.h.map(h=>h.offsetWidth)),li=m?FO[i].t.length*.92:.95,cap=i===1?H*(m?.155:.30):i===5?H*(m?.13:.25):H*(m?.19:.38);const g=s.g=Math.min(an/wd*100*(m||i===5?1:.94)*(i===2&&!m?.93:1),cap);T.style.fontSize=g+'px';s.lh=g*li;s.an=s.h[0].offsetWidth;s.ba=i===2?g*(m?.30:.62):0;s.y=i===5?(m?150:H*.17):(H-s.lh*(i===1?2:1)-s.ba-(s.s?s.s.offsetHeight+H*.05:0))/2+(m?6:H*.02);
   if(i===4)s.q[0].forEach(l=>{l.textContent=l._c=l._c||l.textContent;l.style.width='auto';l.style.width=l.offsetWidth/g+'em'})}
  if(s.m.length){const z=s.g=Math.min(H*.158,W*(m?.30:.2));s.m.forEach(p=>p.style.fontSize=z+'px');s.m[0].parentNode.style.top=H*.085+'px'}
  if(s.s){s.s.style.top=(s.m.length?H*.085+s.g*.98*5+H*.022:s.y+s.lh*(i===1?2:1)+s.ba+H*.045)+'px'}});
 const p=foS[5].e.querySelectorAll('.pi');p.forEach(x=>x.style.fontSize=(m?21:lim(W*.029,22,54))+'px');piVaciar()}

function foPinta(u,dt){foT+=dt;const m=W<700,pad=M.pad;
 /* ── el año ── */
 const t0=u/2.3,atras=lim((t0-.10)/.56),Y1=foHoy.getFullYear();let r=Y1-(Y1-2012)*atras,i=1;for(let k=1;k<FO.length;k++)if(u>=FR[k][0]-.28){i=k;r=k===1?r:mix(FO[k-1].a,FO[k].a,sua((u-FR[k][0]+.28)/.56))}
 const n=Math.floor(r+1e-6),fr=r-n;let x=(n%10)+(atras<1||i>1?sua((fr-.18)/.64):0),z=Math.floor(n/10);for(let k=3;k>=0;k--){if(k<3){x=z%10+Math.max(0,x-9);z=Math.floor(z/10)}foC[k].style.transform=`translateY(${-(k%2?10-x:x)/11*100}%)`}
 const q=sua((t0-.74)/.24),sc=mix(1,foG.c,q),w=foG.F*2.368*foG.c;foA.style.transform=`translate(-50%,-50%) translate(${mix(W/2,W-pad-w/2,q)}px,${mix(H*.47,H-pad-foG.F*foG.c*.37,q)}px) scale(${sc})`;
 const cap=1-sua((t0-.70)/.08),d=new Date(foHoy);d.setDate(d.getDate()-Math.round(foN*atras));foI.textContent=atras<=0?'Hoy':atras>=1?'Aquí empieza todo':MESES[d.getMonth()][0].toUpperCase()+MESES[d.getMonth()].slice(1);foD.textContent=atras<=0?'':'hace '+miles(Math.round(foN*atras))+' días';foI.style.opacity=foD.style.opacity=cap;foL.style.opacity=sua((t0-.86)/.12);
 /* ── las etapas ── */
 foS.forEach((s,k)=>{if(!s)return;const [a,b]=FR[k],t=(u-a)/(b-a),ult=k===FO.length-1,ve=t>-.02&&(ult||t<1);s.e.style.visibility=ve?'visible':'hidden';if(!ve){if(ult)piVaciar();return}const sal=ult?0:sua((t-.88)/.11);
  const letras=(L,h,o={})=>L.forEach((l,j)=>{const e=sua((t-.01-j*.012)/.14)*(1-sal);l.style.opacity=e;l.style.transform=`translateY(${((o.y?o.y(j):0)+(1-e)*(sal?-.3:.4)).toFixed(3)}em)`;l.style.filter=e>.995?'':`blur(${((1-e)*.09).toFixed(3)}em)`});
  if(s.h.length)s.h.forEach((h,j)=>{h.style.transform=`translate(${(W-s.an)/2}px,${s.y}px)`});
  if(k===1){/* uno que son dos: el segundo sale de dentro del primero y se separan */const p=sua((t-.20)/.34),o=s.lh/2;s.h.forEach((h,j)=>{h.style.transform=`translate(${(W-s.an)/2}px,${s.y+o+(j?1:-1)*o*p}px)`;h.style.visibility=j&&p<=0?'hidden':'inherit';h.style.color=j?`rgb(${[179,226,191].map(c=>Math.round(mix(255,c,sua(p*3)))).join()})`:'';letras(s.q[j])});s.h[1].style.zIndex=-1}
  if(k===2){const p=sua((t-.18)/.40),L=s.q[0],nn=L.length;if(m){let c=0;s.l[0].forEach(l=>{const K=[...l.children],b0=c;c+=K.length;K.forEach((x,j)=>x._y=-(j-(K.length-1)/2)*.085*p)})}else L.forEach((x,j)=>x._y=-(j-(nn-1)/2)*.095*p);letras(L,0,{y:j=>L[j]._y})}
  if(k===3){const e=sua(t/.14)*(1-sal);s.m.forEach((p,j)=>{const dir=j%2?1:-1;p.style.transform=`translateX(${(-W*.55+dir*(t-.5)*W*.62+dir*Math.sin(foT*.25+j)*8).toFixed(1)}px)`;p.style.opacity=sua((t-j*.022)/.14)*(1-sal)})}
  if(k===4){const L=s.q[0],p=(t-.16)/.44,CH='0123456789€%';letras(L);L.forEach((l,j)=>{const f=p>(j+.6)/L.length,c=f?l._c:CH[Math.floor(foT*7+u*38+j*5.3)%12];if(l.textContent!==c)l.textContent=c;l.style.color=f?'':'#b3e2bf';l.style.fontVariantNumeric='tabular-nums'})}
  if(k===5){letras(s.q[0]);t>.12?piPaso(dt,s):piVaciar()}
  s.w.forEach((l,j)=>{const e=sua((t-.42-j*.016)/.08)*(1-sal);l.style.opacity=e;l.style.transform=e>=1?'':`translateY(${(1-e)*.4}em)`});
  if(s.n){const z=FO[k].n,p=(t-.30)/.20;tecla(s.n.firstChild,z,Math.floor(p*z.length));flecha(s.n,sua((t-.50)/.10));s.n.style.opacity=1-sal;const fz=parseFloat(s.n.style.fontSize),nw=s.n.offsetWidth,nh=s.n.offsetHeight,iz=FO[k].izq,der=(W+s.an)/2,lado=!m&&!iz&&der+fz*2.2+nw<W-pad;s.n.classList.toggle('izq',!!iz);const nx=iz?Math.max(pad+2,(W-s.an)/2-(m?0:fz*.5)):lado?der+fz*1.9:Math.min(der-nw*.6,W-pad-nw-fz*.4),ny=lado?s.y+s.lh*.10:s.y-nh*(m?2.15:2.05);s.n.style.transform=`translate(${nx}px,${Math.max(ny,m?46:16)}px) rotate(${iz?-7:m?4:9}deg)`}})}

/* ── lo que se cae: física de verdad; se coge con el ratón o el dedo ── */
let pi=null;const PI2=[...foS[5].e.querySelectorAll('.pi')];
function piVaciar(){if(!pi)return;Matter.Engine.clear(pi.en);pi=null;PI2.forEach(x=>x.style.visibility='hidden')}
function piPaso(dt,s){const m=W<700;if(!pi){const X=Matter,en=X.Engine.create({gravity:{x:0,y:1.15}}),suelo=H-M.pad-foG.F*foG.c*.80-(m?6:10),fijo={isStatic:true,friction:.7};pi={en,t:0,c:PI2.map((e,j)=>{const w=e.offsetWidth,h=e.offsetHeight,b=X.Bodies.rectangle(lim(W*(.16+((j*.37)%.70)),w/2+M.pad,W-w/2-M.pad),-h*(1.5+j*1.7),w,h,{chamfer:{radius:h*.48},restitution:.32,friction:.35,density:.0012,angle:((j*53)%40-20)/45});return{e,b,w,h}})};X.Composite.add(en.world,[...pi.c.map(c=>c.b),X.Bodies.rectangle(W/2,suelo+200,W*3,400,fijo),X.Bodies.rectangle(-200,H/2,400,H*8,fijo),X.Bodies.rectangle(W+200,H/2,400,H*8,fijo)])}
 for(let k=Math.max(1,Math.min(4,Math.round(dt*60)));k--;)Matter.Engine.update(pi.en,1000/60);
 for(const c of pi.c){c.e.style.visibility='visible';c.e.style.transform=`translate(${(c.b.position.x-c.w/2).toFixed(1)}px,${(c.b.position.y-c.h/2).toFixed(1)}px) rotate(${c.b.angle.toFixed(4)}rad)`}}
PI2.forEach((e,j)=>{e.addEventListener('pointerdown',v=>{if(!pi)return;const b=pi.c[j].b,X=Matter,g=X.Constraint.create({pointA:{x:v.clientX,y:v.clientY},bodyB:b,pointB:X.Vector.sub({x:v.clientX,y:v.clientY},b.position),stiffness:.16,damping:.08,length:0});X.Composite.add(pi.en.world,g);e.setPointerCapture(v.pointerId);e.classList.add('cog');const mu=k=>{g.pointA={x:k.clientX,y:k.clientY}},fi=()=>{e.removeEventListener('pointermove',mu);e.classList.remove('cog');if(pi)X.Composite.remove(pi.en.world,g)};e.addEventListener('pointermove',mu);e.addEventListener('pointerup',fi,{once:true});e.addEventListener('pointercancel',fi,{once:true})})});
