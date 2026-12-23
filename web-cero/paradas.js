/* ══ TRAYECTORIA, hacia delante: once paradas ══
   Todo el pasado en blanco y negro; el color solo vuelve al llegar a hoy. Una idea y una frase por pantalla.
   Efectos copiados: telón con paralaje (Exo Ape), pantalla partida que se cruza (Mersi), rótulo infinito (Exo Ape), carrete (Omega).
   P = posición (2,5 = a medio camino entre la 2 y la 3): ggParada(p) enseña un instante. Años con «~»: deducidos, por confirmar con el dueño. */
const FV=['corte','pase','emplatado','salsa','mesa','catas','truck','local','cuentas','sala'],TV=n=>30+FV.indexOf(n);let fvListas=false;
const vjFotos=()=>{if(fvListas)return;fvListas=true;FV.forEach((n,i)=>{let k=0;const ir=()=>cargar('v/'+n+'.webp'+(k?'?r='+k:''),30+i).then(()=>{if(!tex[30+i]&&k++<4)setTimeout(ir,900*k)});ir()})};
const PAR=[
 {a:2012,foto:'yo',b:1,d:.24},
 {a:2012,foto:'corte',f:[.5,.45],d:.46,t:['Dos grados medios.','A la vez.'],s:['Tres años en','Castelldefels']},/* 2012-2015 */
 {a:2015,foto:'pase',f:[.5,.5],t:['Martí Dot.'],s:['Grado superior en','Dirección de Cocina']},/* ~ */
 {a:2017,foto:'emplatado',f:[.5,.5],foto2:'salsa',f2:[.45,.6],par:1,t:['Aponiente','ABaC'],s:['Medio año de prácticas','entre los grandes']},/* ~ */
 {a:2018,foto:'mesa',f:[.5,.5],d:.46,t:['CETT.'],s:['Máster en administración','de negocios gastronómicos']},/* ~ */
 {a:2018,foto:'catas',f:[.5,.5],rot:['Pastelería','Cocina de vanguardia'],s:['Y entre medias,','siempre aprendiendo']},
 {a:2019,foto:'truck',f:[.45,.5],t:['Morro Fino.'],s:['Mi primera empresa.','Una food truck.']},
 {a:2020,foto:'truck',f:[.45,.5],b:.8,d:.90,fun:1,t:['Y todo','se para.'],s:['Covid.','Toca dejarla.']},
 {a:2021,foto:'local',f:[.5,.5],b:.16,d:.42,t:['Morro Fino,','con paredes.'],s:['Abro el local','y va de lujo']},
 {a:2022,foto:'cuentas',f:[.5,.45],b:.20,d:.52,t:['Saber cocinar','no basta.'],s:['Me especializo en números','y gestión gastronómica']},/* ~ */
 {a:2023,foto:'sala',f:[.6,.5],car:['Noruega','Suiza','Suecia','Dinamarca','Holanda'],s:['Cocinas y eventos','de alto nivel']},/* ~ */
 {a:0,foto:'yo',b:0,d:0,g:0,t:['Y aquí estoy.'],ir:[3,4,5]}];
const PN=PAR.length-1,PDUR=1.55;let P=0,PD=0,vjIr=-1,pFreno=0;
const vjP=$('vjP'),vjS=$('vjS');
function pdMontar(){PAR[PN].a=VHOY.getFullYear();vjP.innerHTML=PAR.map((q,i)=>i===0?'':`<section class="pd${q.par?' par':''}"><h3>${q.rot?`<span class="rotulo" aria-label="${q.rot.join(', ')}"><span aria-hidden="true">${(q.rot.map(x=>x+'<i></i>').join('')).repeat(4)}</span></span>`:q.car?`<span class="carrete" aria-label="${q.car.join(', ')}"><span aria-hidden="true">${[...q.car,q.car[0]].map(x=>`<b>${x}.</b>`).join('')}</span></span>`:q.t.map(x=>`<span class="ln">${pal(x)}</span>`).join('')}</h3><div class="pie">${q.ir?q.ir.map(k=>`<button type="button" data-ir="${k}">${SEC[k]}</button>`).join(''):q.s.map(x=>`<p>${pal(x)}</p>`).join('')}</div></section>`).join('');
 vjP.querySelectorAll('[data-ir]').forEach(b=>b.addEventListener('click',()=>{vjIr=+b.dataset.ir;$('volver').click()}));pdMedir()}
function pdMedir(){if(!vjP.children.length)return;const m=M.movil,pad=M.pad,an=W-2*pad,f=M.pf=m?Math.min(22,an/16.5):lim(W*.027,21,52),F=M.pF=m?an*.155:Math.min(W*.085,H*.16);
 [...vjP.children].forEach((e,i)=>{const h=e.firstChild,q=PAR[i+1],pie=e.lastChild;{let g=q.ir?f*(m?1.2:1.1):f;pie.style.fontSize=g+'px';const hay=an-F*2.45-(m?6:40);if(pie.offsetWidth>hay)pie.style.fontSize=g*hay/pie.offsetWidth+'px'}pie.style.left=pad+'px';pie.style.bottom=pad+(m?22:26)+'px';h.style.fontSize='100px';
  const cap=Math.min(W*(m?.235:.17),H*(m?.16:.31)),L=q.par?[...h.children]:q.rot?[]:q.car?[...h.querySelectorAll('b')]:[...h.children];let mx=1;for(const l of L)mx=Math.max(mx,l.offsetWidth);
  const fs=q.rot?cap*(m?1.05:1.15):Math.min(cap,(q.par&&!m?W/2-pad*1.6:an)/mx*100);h.style.fontSize=fs+'px';h.style.left=q.rot?0:pad-fs*.05+'px';const alto=Math.max(F*.82,pie.offsetHeight);h.style.bottom=pad+(m?22:26)+alto+(m?16:H*.035)+'px';
  if(q.par){h.children[1].style.left=m?0:W/2-pad+fs*.05+pad*.6+'px'}})}

/* fondo: de la parada A a la B */
function pdFondo(A,B,t,sal){const ft=FOTOS[0],yo=tex[9]?9:3,de=q=>q.foto==='yo'||!tex[TV(q.foto)]?{i:yo,f:ft.f2,z:ft.zp+(q.a===2012?.115:0),b:q.foto==='yo'?q.b:1}:{i:TV(q.foto),f:q.f,z:1.04,b:q.b||0},vs=q=>[de(q).b,q.d==null?.34:q.d,q.g==null?1:q.g,q.par?1:0];
 let a=de(A),b=de(B),va=vs(A),vb=vs(B),fun=B.fun||0,p=E(t);if(sal){b={i:yo,f:ft.f2,z:ft.zp,b:0};vb=[0,0,0,0];fun=1;p=sal}
 limpiar();const base={modo:7,paso:p,zA:a.z+.05*p,zB:b.z+.10*(1-p),pa:va,pb:vb,fun};
 if(va[3]||vb[3])for(const l of[0,1]){const a2=l&&A.par&&tex[TV(A.foto2)]?{i:TV(A.foto2),f:A.f2}:a,b2=l&&B.par&&!sal&&tex[TV(B.foto2)]?{i:TV(B.foto2),f:B.f2}:b;M.movil?plano(0,l*H/2,W,H/2,{...base,A:a2.i,B:b2.i,foto:a2.f,fotoB:b2.f,volt:l+3}):plano(l*W/2,0,W/2,H,{...base,A:a2.i,B:b2.i,foto:a2.f,fotoB:b2.f,volt:l+1})}
 else plano(0,0,W,H,{...base,A:a.i,B:b.i,foto:a.f,fotoB:b.f})}

function parada(p){const i=Math.min(PN-1,Math.floor(p)),t=p-i,A=PAR[i],B=PAR[i+1],s=1-vSale,e=E(t);tela.style.visibility='visible';pdFondo(A,B,t,vSale);
 const luz=mix(i===0?.65:1,i+1===PN?.8:1,e);vj.style.setProperty('--vela',(luz*s).toFixed(3));vjA.style.visibility=vjI.style.visibility='hidden';
 const letras=(L,entra)=>L.forEach((l,k)=>{const r=azar(k);foco(l,entra?E(lim((t-.40-r*.22)/.36)):1-E(lim((t-r*.16)/.28)))});
 [...vjP.children].forEach((x,k)=>{const n=k+1,v=n===i&&t<.5||n===i+1&&t>.36;x.style.visibility=v?'visible':'hidden';x.style.opacity=s;if(!v)return;const ent=n===i+1;letras(x.querySelectorAll('.q'),ent);const u=ent?E(lim((t-.42)/.5)):1-E(lim(t/.36));for(const c of x.querySelectorAll('.rotulo,.carrete,button')){c.style.opacity=u;if(c.tagName!=='BUTTON')c.style.filter=u>.995?'':`blur(${((1-u)*.14).toFixed(3)}em)`}});
 if(i===0){vjJ.style.visibility=t<.5?'visible':'hidden';vjJ.style.opacity=s;letras(vjJ.querySelectorAll('.q'),false)}else vjJ.style.visibility='hidden';
 /* el año: del centro a su esquina, y desde ahí avanza rodando */
 let r=mix(A.a,B.a,E(lim((t-.12)/.76))),x=r%10;r=Math.floor(r/10);for(let k=3;k>=0;k--){if(k<3){x=r%10+Math.max(0,x-9);r=Math.floor(r/10)}VC[k].style.transform=`translateY(${-(k%2?10-x:x)/11*100}%)`;foco(VC[k].parentNode,1)}
 const F0=parseFloat(vjY.style.fontSize),m=M.movil,q=i===0?E(lim(t/.82)):1,sc=mix(1,M.pF/F0,q),cx=W-M.pad-M.pF*2.368/2+M.pF*.02,cy=H-M.pad-(m?22:26)-M.pF*.36;vjY.style.visibility='visible';vjY.style.opacity=s;vjY.style.transform=`translate(-50%,-50%) translate(${mix(W/2,cx,q)}px,${mix(H*(m?.46:.47),cy,q)}px) scale(${sc})`;
 vjL.style.opacity=s;vjL.firstChild.style.transform=`scaleX(${Math.max(.004,(mix(A.a,B.a,e)-2012)/Math.max(1,PAR[PN].a-2012))})`;
 const fin=lim((p-PN+.4)/.4);vjS.style.opacity=(1-fin)*s;vjS.style.visibility=fin<1?'visible':'hidden';vjR.style.opacity=fin*s;vjR.style.visibility=fin>0?'visible':'hidden'}

/* un paso cada vez: rueda, dedo, teclado o el botón */
let pCola=0;/* lo pulsado a media transición se guarda y se hace al terminar */
const pdIr=n=>{if(sec!==0||V<VT.fin||hacia<0)return;if(P!==PD){pCola=n;return}const d=lim(PD+n,0,PN);if(d!==PD){PD=d;if(quieto){P=PD;P?parada(P):viaje(V)}}};
vjS.addEventListener('click',()=>pdIr(1));
todo.addEventListener('wheel',e=>{const n=performance.now(),d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(sec!==0||Math.abs(d)<8){return}if(n<pFreno){pFreno=Math.max(pFreno,n+90);return}if(P===PD&&V>=VT.fin){pdIr(d>0?1:-1);pFreno=n+PDUR*1000+120}},{passive:true});
let pT=null;todo.addEventListener('touchstart',e=>{pT=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
todo.addEventListener('touchend',e=>{if(!pT||sec!==0)return;const c=e.changedTouches[0],dx=pT[0]-c.clientX,dy=pT[1]-c.clientY,d=Math.abs(dx)>Math.abs(dy)?dx:dy;pT=null;if(Math.abs(d)>36)pdIr(d>0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(sec!==0)return;const k=e.key;if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown')pdIr(1);else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp')pdIr(-1)});
/* avanza la transición; true si ha pintado */
function pdPaso(dt){if(P===PD)return false;P=PD>P?Math.min(PD,P+dt/PDUR):Math.max(PD,P-dt/PDUR);P===0?(viaje(V),pdLimpio()):parada(P);if(P===PD&&pCola){const n=pCola;pCola=0;pdIr(n)}return true}
function pdLimpio(){for(const x of vjP.children)x.style.visibility='hidden';vjJ.querySelectorAll('.q').forEach(l=>foco(l,1));const o=V>=VT.fin?1-vSale:0;vjS.style.opacity=o;vjS.style.visibility=o>0?'visible':'hidden';vjR.style.visibility='hidden'}
window.ggParada=p=>{if(V<VT.fin)ggViaje(VT.fin);P=PD=p;p?parada(p):(viaje(V),pdLimpio())};
