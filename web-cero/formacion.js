/* ══ TRAYECTORIA · 2. La formación ══
   Todo lo mueve el scroll (foU, en pasos). Cada etapa se entiende sin leer: el efecto ES el significado.
   0 el año gira hacia atrás (Omega Chronicle) · 1 un grado se parte en dos · 2 las letras forman una escalera · 3 los nombres cruzan gigantes sobre la foto mientras la cámara se mueve (kubrick.life)
   4 los números se convierten en máster (texto que se descifra, DualFroz) · 5 lo aprendido cae y se puede coger y lanzar (el juego de fotos de Jorge Riera; física: matter.js) */
const V_INICIO=new Date(2012,8,17); /* PROVISIONAL: falta el día exacto */
const FL=[3.7,2.3,1.9,3.0,1.9,2.6,5.0,3.6,2.5,4.1,3.6,4.1,3.6,4.6],FU=.5,FR=FL.map((l,i)=>{const a=FL.slice(0,i).reduce((x,y)=>x+y,0);return[a,a+l]}),FT=FR[13][1];
/* El mundo de cada paso: su color y CÓMO TAPA al anterior (nada se desvanece). dentro de un capítulo, u telón curvo, k escalera y f láminas; y cada CAPÍTULO nuevo (6 emprender, 10 mundo, final) c: nace del PUNTO del titular anterior, como el del logo. PU es el verde del punto del logo */
const NE='#111',BL='#fff',VE='#b3e2bf',PU='#4a6352',BG=[NE,NE,BL,NE,NE,BL,VE,NE,NE,BL,PU,VE,NE,NE],EN=['','a','u','k','f','u','c','','','','c','f','u','u'],PRE=.2,DUR=.85,NC=9,NF=6;
const wK=(i,p)=>/* escalera que sube hacia la derecha */sua(lim(p*1.7-i/(NC-1)*.7)),wF=(i,p)=>sua(lim(p*1.6-i/NF*.7));
const wClip=(e,p)=>{if(p>=1)return'none';const P=(...a)=>'polygon('+a.map(([x,y])=>x.toFixed(1)+'px '+y.toFixed(1)+'px').join(',')+')';
 if(e==='u'){const y=H*(1-p*1.0),c=H*.34*Math.sin(3.1416*p);return`path("M0 ${H+2}L0 ${y.toFixed(1)}Q${W/2} ${(y-c).toFixed(1)} ${W} ${y.toFixed(1)}L${W} ${H+2}Z")`}
 if(e==='k'){const a=[[0,H]];for(let i=0;i<NC;i++){const y=H*(1-wK(i,p));a.push([i*W/NC,y],[(i+1)*W/NC,y])}a.push([W,H]);return P(...a)}
 /* la foto sube y se abre (kubrick.life) */if(e==='a')return`inset(${(H*(1-p)).toFixed(1)}px ${(W*.17*(1-p)).toFixed(1)}px 0)`;
 if(e==='f'){const a=[[W,0]];for(let i=0;i<NF;i++){const x=W*(1-wF(i,p));a.push([x,i*H/NF],[x,(i+1)*H/NF])}a.push([W,H]);return P(...a)}
 const z=p*p*p;return`circle(${(foP[2]+z*Math.hypot(W,H)).toFixed(1)}px at ${foP[0].toFixed(1)}px ${foP[1].toFixed(1)}px)`};let foP=[0,0,4],foPt={};
const wCub=(e,p,x,y)=>p>=1||(e==='u'?y>H*(1-p)-H*.34*Math.sin(3.1416*p)*(1-Math.abs(x/W*2-1)**2)*.5:e==='k'?y>H*(1-wK(Math.min(NC-1,Math.floor(x/W*NC)),p)):e==='f'?x>W*(1-wF(Math.min(NF-1,Math.floor(y/H*NF)),p)):Math.hypot(x-foP[0],y-foP[1])<p*p*p*Math.hypot(W,H));
/* la cámara nunca se queda quieta: de 0 a 1 con el reloj, desde que entra cada paso (s = segundos que tarda en asentarse) */
const foTv=[],foVida=(k,s)=>quieto?0:1-Math.exp(-Math.max(0,foT-(foTv[k]||0))/s);
const wP=(k,u)=>EN[k]?sua((u-FR[k][0]+PRE)/DUR):u>=FR[k][0]?1:0,foVi=[];
const FO=[{a:2012},
 {a:2012,t:['Grado','*medio.'],s:'Empecé mi formación en la Escuela de Hostelería de Castelldefels.|Dos grados a la vez.',n:'dormir,|ya dormiría'},
 {a:2015,t:['Grado','*superior.'],s:'Dirección de cocina.|Institut Martí Dot.',n:'un escalón|más',izq:1},
 {a:2017,m:['Aponiente','ABaC','Hotel Arts'],s:'Un año aprendiendo de los grandes.'},
 {a:2018,t:['*Máster.'],s:'Administración de negocios gastronómicos.|CETT.'},
 {a:2018,t:['Cursos','*sin parar.'],s:'Entre título y título, uno detrás de otro.',pi:['Pastelería','Cocina de vanguardia','Eventos','Gestión','Producto','Equipos','Costes','Procesos'],n:'cógelos|y lánzalos'},
 {a:2019,x:1},{a:2020,x:1},{a:2021,x:1},{a:2022,x:1},{a:2026,x:1},{a:2026,x:1},{a:0,x:1},{a:0,x:1}];FO[12].a=FO[13].a=new Date().getFullYear();
const ETI=['Hace','Formación','Formación','Prácticas','Números','Cursos','Emprender','Covid','El local','El cambio','Del 22 al 26','Tres vías','Hoy',''];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],miles=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.');
const fo=$('fo'),foA=$('foA'),foB=$('foB').children,foH=$('foH'),foK=$('foK'),foI=$('foI'),foD=$('foD'),foL=$('foL');let foU=-9,foG={},foT=0,foV=0,foUa=0;
const FLE='<svg viewBox="0 0 54 40"><path pathLength="1" d="M50 2C51 22 34 33 6 30"/><path pathLength="1" d="M14 22 5 30 15 37"/></svg>';
foA.innerHTML=[0,1,2,3].map(k=>`<span class="od"><span>${[...(k%2?'09876543210':'01234567890')].map(d=>`<b>${d}</b>`).join('')}</span></span>`).join('');
const foC=[...foA.querySelectorAll('.od>span')];
$('foE').innerHTML=FO.map((e,i)=>i===0?'':`<section class="fe">${e.t?`<div class="ft">${(i===1?[0,1]:[0]).map(()=>`<h3>${letras(e.t)}</h3>`).join('')}</div>`:e.x?'':`<div class="fm"><p>${e.m.map(x=>`<span>${x}</span>`).join('')}</p></div>`}${e.s?`<p class="fs">${e.s.split('|').map(z=>`<span>${z.split(' ').map(w=>`<span class="pw">${w}</span>`).join(' ')}</span>`).join('')}</p>`:''}${e.n?`<div class="nota" aria-hidden="true"><div></div>${FLE}</div>`:''}${e.pi?`<div class="fp">${e.pi.map((x,k)=>`<span class="pi${k%3===1?' v':''}">${x}</span>`).join('')}</div>`:''}</section>`).join('');
const foS=[null,...$('foE').children].map(e=>e&&{e,h:[...e.querySelectorAll('h3')],q:[...e.querySelectorAll('h3')].map(h=>[...h.querySelectorAll('.q')]),l:[...e.querySelectorAll('h3')].map(h=>[...h.children]),s:e.querySelector('.fs'),w:[...e.querySelectorAll('.fs .pw')],n:e.querySelector('.nota'),m:[...e.querySelectorAll('.fm p')]});
let foHoy,foN;foK.innerHTML=`<span>${FO.map((_,i)=>`<b>${i===0||i>12?'&nbsp;':i}</b>`).join('')}</span>`;foS.forEach((s,k)=>{if(s){s.e.style.setProperty('--bg',BG[k]);s.e.style.setProperty('--ti',BG[k]===NE||BG[k]===PU?'#fff':'#111');s.e.style.setProperty('--pt',BG[k]===NE||BG[k]===PU?VE:PU)}});const foHy=(()=>{const h=new Date();return h.getFullYear()-2012-(h<new Date(h.getFullYear(),8,17)?1:0)})(),foHn=foH.querySelector('.nu>span');foHn.innerHTML=Array.from({length:foHy+1},(_,i)=>`<b>${i}</b>`).join('');foB[0].style.background=NE;foB[1].remove();

function foMedir(){fo.style.height=H*(1+FT*FU)+'px';const m=esMo(),pad=M.pad,an=W-2*pad;foH.style.paddingBottom=esBajo()?'58px':'';foHoy=new Date();foHoy.setHours(12,0,0,0);foN=Math.round((foHoy-V_INICIO)/864e5);foG.F=Math.min(W*(m?.40:.372),H*.80);foH.style.fontSize=(m?W*.062:lim(W*.029,24,56))+'px';foH.querySelector('.an').style.fontSize=Math.min(W*(m?.255:.245),H*.50)+'px';foG.c=(m?an*(W<350?.145:.17):Math.min(W*.075,H*.14))/foG.F;foA.style.fontSize=foG.F+'px';foK.style.fontSize=foG.F*foG.c+'px';foK.style.left=pad+'px';foK.style.bottom=pad-foG.F*foG.c*.13+'px';
 const f=foG.f=m?19:lim(W*.0235,20,42);for(const e of[foI,foD,foL])e.style.fontSize=f+'px';foI.style.left=pad+'px';foL.style.left=pad+foG.F*foG.c*(m?1.22:1.24)+'px';foD.style.right=pad+'px';for(const e of[foI,foD,foL])e.style.bottom=pad+'px';
 foS.forEach((s,i)=>{if(!s)return;if(s.n)s.n.style.fontSize=(m?25:lim(W*.0205,24,40))+'px';if(s.s)s.s.style.fontSize=(m?19:lim(Math.max(W*.0225,H*.0205),20,40))+'px';
  if(s.h.length){const T=s.h[0].parentNode;T.style.fontSize='100px';const wd=Math.max(...s.h.map(h=>h.offsetWidth)),li=m?FO[i].t.length:1,cap=i===1?(m?Math.min(H*.155,(H-376)/4):H*(esBajo()?.215:.30)):i===5?H*(m?.13:.25):H*(m?.19:esBajo()?.30:.38);const g=s.g=Math.min(an/wd*100*(m?1:.94)*(i===2&&!m?.93:1),cap);T.style.fontSize=g+'px';s.lh=g*li;s.an=s.h[0].offsetWidth;s.ba=i===2?g*(m?.30:.62):0;s.y=i===5?(m?150:H*.17):(H-s.lh*(i===1?2:1)-s.ba-(s.s?s.s.offsetHeight+H*.05:0))/2+(m?6:H*.02);if(m&&i===1)s.y=Math.max(s.y,152);if(!m&&s.s&&i!==5){/* el texto de abajo nunca llega al reproductor */const q=s.y+s.lh*(i===1?2:1)+s.ba+H*.045+s.s.offsetHeight-(H-pad-54);if(q>0)s.y=Math.max(pad+16,s.y-q)}
   if(i===4)s.q[0].forEach(l=>{l.textContent=l._c=l._c||l.textContent;l.style.width='auto';l.style.width=l.offsetWidth/g+'em'})}
  if(s.m.length){const P=s.m[0];P.style.fontSize='100px';const z=s.g=Math.min(H*.34,W*(m?.27:.2),an/Math.max(...[...P.children].map(x=>x.offsetWidth))*100);P.style.fontSize=z+'px';s.y=(H-z)/2-H*.05;s.m[0].parentNode.style.top=s.y+'px';s.x=[...s.m[0].children].map(x=>x.offsetLeft+x.offsetWidth/2)}
  if(s.s){s.s.style.top=(s.m.length?s.y+s.g+H*.045:s.y+s.lh*(i===1?2:1)+s.ba+H*.045)+'px'}});
 const p=foS[5].e.querySelectorAll('.pi');p.forEach(x=>x.style.fontSize=(m?21:lim(W*.029,22,54))+'px');piVaciar();caMedir();{const h=foS[5].h[0],q=puntoDe(h,foS[5].g,1);foPt={6:[(W-foS[5].an)/2+q[0],foS[5].y+q[1],q[2]],10:G9()}}}

function foPinta(u,dt){foT+=dt;const m=esMo(),pad=M.pad;
 /* ── hace tantos días ── */
 foV+=((u-foUa)/Math.max(.008,dt||.016)-foV)*.12;foUa=u;const hs=1-sua((u-1.28)/.24);foH.style.visibility=u<1.55?'visible':'hidden';foH.style.opacity=hs;foHn.style.transform=`translateY(${(-foHy*sua((u+.75)/1.35)/(foHy+1)*100).toFixed(3)}%)`;foH.lastElementChild.style.opacity=sua((u-.50)/.22);
 /* ── el año ── */
 const t0=(u-1.45)/2.45,atras=lim((t0-.10)/.56),Y1=foHoy.getFullYear();let r=Y1-(Y1-2012)*atras,i=0;for(let k=1;k<FO.length;k++)if(u>=FR[k][0]-(EN[k]?PRE:0)){i=k;r=k===1?r:mix(FO[k-1].a,FO[k].a,sua((u-FR[k][0]+PRE)/.7))}
 /* fuera, del 22 al 26: el año avanza mientras se van llenando los destinos */if(i===10)r=2022+4*lim((u-FR[10][0]-FL[10]*.17)/(FL[10]*.60));
 const n=Math.floor(r+1e-6),fr=r-n;let x=(n%10)+(atras<1||i>1?sua((fr-.18)/.64):0),z=Math.floor(n/10);for(let k=3;k>=0;k--){if(k<3){x=z%10+Math.max(0,x-9);z=Math.floor(z/10)}foC[k].style.transform=`translateY(${-(k%2?10-x:x)/11*100}%)`}
 const q=sua((t0-.74)/.24),sc=mix(1,foG.c,q),w=foG.F*2.368*foG.c;foA.style.transform=`translate(-50%,-50%) translate(${mix(W/2,W-pad-w/2,q)}px,${mix(H*.47,H-pad-foG.F*foG.c*.37,q)}px) scale(${sc})`;foA.style.opacity=sua((u-1.42)/.22);
 const cap=sua((u-1.5)/.2)*(1-sua((t0-.70)/.08)); foI.textContent=atras<=0?'Hoy':atras>=1?'Aquí empieza todo':'';foD.textContent='';foI.style.opacity=foD.style.opacity=cap;
 /* ── el fondo de cada paso y su número ── */
 foP=foPt[i]||[W/2,H/2,4];for(let k=1;k<FO.length;k++){if(k===8)continue;const n=k+1,antes=foVi[k],p=wP(k,u),fin=k===13?1e9:k===7?FR[8][0]+1.2:k===6?FR[7][0]+.02:EN[n]?FR[n][0]-PRE+DUR:FR[n][0],v=foVi[k]=p>0&&u<fin,e=foS[k].e;if(v&&!antes)foTv[k]=foT;e.style.visibility=v?'visible':'hidden';if(!v)continue;e.style.clipPath=wClip(EN[k],p);const o=n<14&&EN[n]?wP(n,u):0;e.style.transform=o?(EN[n]==='u'?`translateY(${(-o*22).toFixed(2)}%)`:EN[n]==='c'?'':`scale(${(1+o*.12).toFixed(4)})`):''}
 const p=wP(i,u),co=(x,y)=>{if(i===7||i===8)return'#fff';if(i===12)return wCub(EN[i],p,x,y)?'#fff':BG[i-1]===NE?'#fff':'#111';return [NE,PU].includes(BG[wCub(EN[i],p,x,y)?i:Math.max(0,i-1)])?'#fff':'#111'};let cI=co(pad+20,H-pad-20),cA=co(W-pad-60,H-pad-20),cV=co(pad+20,pad+8);if(i===6&&(u-FR[6][0])/FL[6]>.70||i===9&&(u-FR[9][0])/FL[9]<.16)cI=cA=cV='#fff';else if(i===9||i===13&&(u-FR[13][0])/FL[13]>.50)cI=cA=cV='#111';
 foA.style.color=cA;foK.style.color=foL.style.color=cI;$('volver').style.color=cV;const kn=sua((t0-.86)/.12)*(1-sua((u-FR[13][0]+.1)/.3));foK.style.opacity=foL.style.opacity=kn;let ks=i;if(i>1)ks=i-1+sua((u-FR[i][0]+PRE)/.6);foK.firstChild.style.transform=`translateY(${(-ks/FO.length*100).toFixed(3)}%)`;foL.textContent=ETI[i];caPinta(u,dt);
 /* ── las etapas ── */
 {const s=foS[2].e.firstElementChild;s.style.transformOrigin=`${W/2}px ${H*.42}px`;s.style.transform=foVi[2]?`scale(${(1+.03*foVida(2,4)).toFixed(5)})`:''}
 foS.forEach((s,k)=>{if(!s||k>5)return;const [a,b]=FR[k],t=(u-a)/(b-a),ve=foVi[k];if(!ve){if(k===5)piVaciar();return}const sal=0;
  const letras=(L,h,o={})=>L.forEach((l,j)=>{const e=sua((t-(k>1?.16:.24)-j*.010)/.12)*(1-sal);l.style.opacity=e;l.style.transform=`translateY(${((o.y?o.y(j):0)+(1-e)*(sal?-.3:.4)).toFixed(3)}em)`;l.style.filter=e>.995?'':`blur(${((1-e)*.09).toFixed(3)}em)`});
  if(s.h.length)s.h.forEach((h,j)=>{h.style.transform=`translate(${(W-s.an)/2}px,${s.y}px)`});
  if(k===1){/* uno que son dos: el segundo sale de dentro del primero y se separan */const p=sua((t-.42)/.20),o=s.lh/2;s.h.forEach((h,j)=>{h.style.transform=`translate(${(W-s.an)/2}px,${s.y+o+(j?1:-1)*o*p}px)`;h.style.visibility=j&&p<=0?'hidden':'inherit';h.style.color=j?`rgb(${[179,226,191].map(c=>Math.round(mix(255,c,sua(p*3)))).join()})`:'';letras(s.q[j])});s.h[1].style.zIndex=-1}
  if(k===2){const p=sua((t-.18)/.40),L=s.q[0],nn=L.length;if(m){let c=0;s.l[0].forEach(l=>{const K=[...l.children],b0=c;c+=K.length;K.forEach((x,j)=>x._y=-(j-(K.length-1)/2)*.085*p)})}else L.forEach((x,j)=>x._y=-(j-(nn-1)/2)*.095*p);letras(L,0,{y:j=>L[j]._y})}
  if(k===3){/* un nombre detrás de otro, de lado a lado, y se queda el último; la cámara va al revés */const p=lim((t-.13)/.75),x=mix(W*1.04,W/2-s.x[s.x.length-1],p<.88?p/.94:mix(.936,1,sua((p-.88)/.12)));s.m[0].style.transform=`translateX(${x.toFixed(1)}px)`}
  if(k===4){const L=s.q[0],p=(t-.16)/.44,CH='0123456789€%';letras(L);L.forEach((l,j)=>{if(l.classList.contains('pt'))return;const f=p>(j+.6)/L.length,c=f?l._c:CH[Math.floor(foT*7+u*38+j*5.3)%12];if(l.textContent!==c)l.textContent=c;l.style.color=f?'':'#b3e2bf';l.style.fontVariantNumeric='tabular-nums'})}
  if(k===5){letras(s.q[0]);t>.12?piPaso(dt,t>.86):piVaciar()}
  if(s.im)s.im.style.transform=k===1?`scale(${(1.15-.12*foVida(1,5)).toFixed(5)})`:`scale(${(1.15+.05*foVida(3,6)).toFixed(5)}) translateX(${(6.2-12.4*t).toFixed(3)}%)`;
  s.w.forEach((l,j)=>{const e=sua((t-(k===1?.64:.42)-j*(k===1?.010:.016))/.08)*(1-sal);l.style.opacity=e;l.style.transform=e>=1?'':`translateY(${(1-e)*.4}em)`});
  if(s.n){const z=FO[k].n,p=(t-(k===1?.62:.30))/(k===1?.10:.20);tecla(s.n.firstChild,z,Math.floor(p*z.length));flecha(s.n,sua((t-(k===1?.72:.50))/.10));s.n.style.opacity=1-sal;const fz=parseFloat(s.n.style.fontSize),nw=s.n.offsetWidth,nh=s.n.offsetHeight,iz=FO[k].izq,der=(W+s.an)/2,lado=!m&&!iz&&der+fz*2.2+nw<W-pad;s.n.classList.toggle('izq',!!iz);const nx=iz?Math.max(pad+2,(W-s.an)/2-(m?0:fz*.5)):lado?der+fz*1.9:Math.min(der-nw*.6,W-pad-nw-fz*.4),ny=lado?s.y+s.lh*.10:s.y-nh*(m?2.15:2.05);s.n.style.transform=`translate(${nx}px,${Math.max(ny,m?46:16)}px) rotate(${iz?-7:m?4:9}deg)`}})}

/* ── lo que se cae: física de verdad; se coge con el ratón o el dedo ── */
let pi=null;const PI2=[...foS[5].e.querySelectorAll('.pi')];
function piVaciar(){if(!pi)return;Matter.Engine.clear(pi.en);pi=null;PI2.forEach(x=>x.style.visibility='hidden')}
/* derechas SIEMPRE (lo pidió el dueño): cada paso las endereza; volando giran un poco, al posarse quedan legibles */
const derecha=b=>{const a=((b.angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,k=b.speed>9?.03:.11;Matter.Body.setAngle(b,b.angle-a*k);Matter.Body.setAngularVelocity(b,b.angularVelocity*(b.speed>9?.96:.72))};
/* y ninguna se escapa, por fuerte que se lance: tope de velocidad y, si se sale, vuelve a caer desde arriba */
const piDentro=(c,cae)=>{const b=c.b,v=b.velocity,s=Math.hypot(v.x,v.y),B=Matter.Body;if(s>42)B.setVelocity(b,{x:v.x*42/s,y:v.y*42/s});if(b.position.x<-20||b.position.x>W+20||b.position.y<-H*2.6||!cae&&b.position.y>H+60){B.setPosition(b,{x:lim(b.position.x,c.w/2+20,W-c.w/2-20),y:-c.h*2});B.setVelocity(b,{x:0,y:2})}};
function piPaso(dt,cae){const m=esMo();if(!pi){const X=Matter,en=X.Engine.create({gravity:{x:0,y:1.15}}),suelo=H-M.pad-foG.F*foG.c*.80-(m?6:10),fijo={isStatic:true,friction:.7};pi={en,suelo:null,c:PI2.map((e,j)=>{const w=e.offsetWidth,h=e.offsetHeight,b=X.Bodies.rectangle(lim(W*(.16+((j*.37)%.70)),w/2+M.pad,W-w/2-M.pad),-h*(1.5+j*1.7),w,h,{chamfer:{radius:h*.48},restitution:.32,friction:.35,density:.0012,angle:((j*53)%40-20)/45});return{e,b,w,h}})};pi.suelo=X.Bodies.rectangle(W/2,suelo+200,W*3,400,fijo);X.Composite.add(en.world,[...pi.c.map(c=>c.b),pi.suelo,X.Bodies.rectangle(-200,H/2,400,H*8,fijo),X.Bodies.rectangle(W+200,H/2,400,H*8,fijo)])}
 /* al seguir bajando se abre el suelo y se va todo; al volver a subir, cae de nuevo */
 if(cae&&pi.suelo){Matter.Composite.remove(pi.en.world,pi.suelo);pi.suelo=null}else if(!cae&&!pi.suelo){piVaciar();return}
 for(let k=Math.max(1,Math.min(4,Math.round(dt*60)));k--;){Matter.Engine.update(pi.en,1000/60);for(const c of pi.c){derecha(c.b);piDentro(c,cae)}}
 for(const c of pi.c){c.e.style.visibility='visible';c.e.style.transform=`translate(${(c.b.position.x-c.w/2).toFixed(1)}px,${(c.b.position.y-c.h/2).toFixed(1)}px) rotate(${c.b.angle.toFixed(4)}rad)`}}
PI2.forEach((e,j)=>{e.addEventListener('pointerdown',v=>{if(!pi)return;const b=pi.c[j].b,X=Matter,g=X.Constraint.create({pointA:{x:v.clientX,y:v.clientY},bodyB:b,pointB:X.Vector.sub({x:v.clientX,y:v.clientY},b.position),stiffness:.16,damping:.08,length:0});X.Composite.add(pi.en.world,g);e.setPointerCapture(v.pointerId);e.classList.add('cog');const mu=k=>{g.pointA={x:k.clientX,y:k.clientY}},fi=()=>{e.removeEventListener('pointermove',mu);e.classList.remove('cog');if(pi)X.Composite.remove(pi.en.world,g)};e.addEventListener('pointermove',mu);e.addEventListener('pointerup',fi,{once:true});e.addEventListener('pointercancel',fi,{once:true})})});
