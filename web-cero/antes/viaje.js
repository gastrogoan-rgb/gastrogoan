/* ══ TRAYECTORIA: el viaje ══
   Coreografía copiada de Omega Chronicle (letras que salen del desenfoque, año al centro, las dos últimas cifras ruedan, cada una hacia un lado
   con los bordes fundidos, línea de años abajo) sobre foto a toda pantalla con letra enorme, como Exo Ape. SIN adornos: foto, blanco y cifras.
   Todo depende de V (segundos): ggViaje(v) enseña un instante. */
const V_INICIO=new Date(2012,8,17); /* PROVISIONAL: el dueño solo ha dicho «2012»; falta el día exacto en que empezó */
const VT={hoy:.05,hoyF:2.35,hace:2.75,cuenta:2.85,haceF:5.35,borra:5.2,rebo:6.2,dur:5.4,sitio:11.35,fin:12.9};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const miles=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.'),dia0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);
let V=0,vPrisa=1,vSale=0,VN=1,VK=1,VHOY=new Date();const VV0=1.1;
const vj=$('vj'),vjA=$('vjA'),vjY=$('vjY'),vjI=$('vjI'),vjJ=$('vjJ'),vjL=$('vjL'),vjR=$('vjR');
const pal=t=>t.split(' ').map(p=>`<span class="w">${[...p].map(x=>`<span class="q">${x}</span>`).join('')}</span>`).join(' ');
const azar=i=>(Math.sin(i*127.1+3.7)*43758.5453%1+1)%1;
/* una letra que se enfoca (o se desenfoca), en orden suelto */
const foco=(l,e)=>{l.style.opacity=e;l.style.filter=e>.995?'':`blur(${((1-e)*.16).toFixed(3)}em)`};
const enfoca=(L,v,a,b)=>L.forEach((l,i)=>{const r=azar(i);foco(l,E(tramo(v,a+r*.5,.95))*(b==null?1:1-E(tramo(v,b+r*.25,.6))))});
/* cuatro cifras: el 20 no se mueve (así se lee el año); la 3.ª y la 4.ª ruedan en sentidos contrarios */
vjY.innerHTML=[0,1,2,3].map(k=>`<span class="od"><span>${[...(k%2?'09876543210':'01234567890')].map(d=>`<b>${d}</b>`).join('')}</span></span>`).join('');
const VC=[...vjY.querySelectorAll('.od>span')];

/* cuántos días hay que deshacer, y el ritmo: arranca día a día, se dispara y frena día a día */
function vjPreparar(){VHOY=dia0(new Date());VN=Math.round((VHOY-dia0(V_INICIO))/864e5);let a=.1,b=12;const m=VT.dur/2;for(let i=0;i<50;i++){const k=(a+b)/2;(Math.exp(k*m)-1)*VV0/k<VN/2?a=k:b=k}VK=a;
 vjA.innerHTML=`<div><p>${pal('Hoy es '+DIAS[VHOY.getDay()])}</p><p>${pal(VHOY.getDate()+' de '+MESES[VHOY.getMonth()])}</p><p>${pal('de '+VHOY.getFullYear()+'.')}</p></div><div><p>${pal('Hace')} <span class="w q" id="vjNum">0</span></p><p>${pal('días que')}</p><p>${pal('empecé.')}</p></div>`;
 vjJ.innerHTML=`<div><p>${pal('Escuela de hostelería')}</p><p>${pal('de Castelldefels')}</p></div><div><p>${pal('16 años')}</p></div>`;
 vjL.innerHTML='<i></i>'+Array.from({length:VHOY.getFullYear()-V_INICIO.getFullYear()+1},(_,i)=>`<b style="left:${i/(VHOY.getFullYear()-V_INICIO.getFullYear())*100}%"></b>`).join('');pdMontar()}
const vDeshechos=t=>{const m=VT.dur/2;if(t<=0)return 0;if(t>=VT.dur)return VN;return t<m?(Math.exp(VK*t)-1)*VV0/VK:VN-(Math.exp(VK*(VT.dur-t))-1)*VV0/VK},vVel=t=>t<=0||t>=VT.dur?0:VV0*Math.exp(VK*Math.min(t,VT.dur-t));

function plano(x,y,w,h,o){let k=0;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){datos[k++]=x+i/N*w;datos[k++]=y+j/N*h;datos[k++]=0}pinta(o,w,h)}
function vjMedir(){vj.hidden=false;/* oculto no se puede medir */const m=M.movil,pad=M.pad,an=W-2*pad,fs=Math.min(m?an/7.5:W*.088,H*(m?.085:.17));vjA.style.fontSize=fs+'px';vjA.style.left=pad-fs*.05+'px';vjA.style.bottom=pad+(m?28:10)+'px';
 vjY.style.fontSize=Math.min(W*(m?.40:.372),H*.80)+'px';const f=m?Math.min(23,an/15.5):lim(W*.029,22,56);for(const e of[vjI,vjJ]){e.style.fontSize=f+'px';e.style.left=e.style.right=pad+'px';e.style.bottom=pad+(m?22:26)+'px'}
 vjL.style.left=vjL.style.right=pad+'px';vjL.style.bottom=pad+'px';for(const b of[vjR,vjS])b.style.right=b.style.top=pad+'px';pdMedir()}

function viaje(v){const s=1-vSale,tr=v-VT.rebo,D=vDeshechos(tr),vel=vVel(tr),conc=lim((vel-1.2)/40),act=v>0,ft=FOTOS[0];vj.hidden=!act;if(!act)return;
 tela.style.visibility='visible';secf.style.visibility='hidden';secc.classList.add('clara');$('volver').style.opacity=1;
 /* el fondo es siempre la misma foto: se desenfoca al echar atrás, pierde el color por el camino y se aleja */
 const de=E(tramo(v,VT.borra,1.25))*s,gr=E(tramo(v,VT.rebo+.6,VT.dur-1.2))*s;limpiar();M.lg=[-9e3,0,9];
 plano(0,0,W,H,{A:tex[9]?9:3,B:tex[9]?9:3,modo:6,foto:ft.f2,zA:ft.zp+.035*Math.sin(Math.min(v,VT.borra)/VT.borra*1.57)*s+.16*de*(1-.5*tramo(v,VT.rebo,VT.dur)),niv:de,paso:conc*s,zB:Math.max(gr,1e-4),velo:.24*de});
 const vela=1-.35*de;vj.style.setProperty('--vela',(E(tramo(v,0,.7))*vela*s).toFixed(3));
 /* las dos frases */
 const [a1,a2]=vjA.children;a1.style.visibility=v<VT.hoyF+.9?'visible':'hidden';a2.style.visibility=v>VT.hace-.05&&v<VT.haceF+.9?'visible':'hidden';if(v<VT.hoyF+.9)enfoca(a1.querySelectorAll('.q'),v,VT.hoy,VT.hoyF);if(v>VT.hace-.05&&v<VT.haceF+.9)enfoca(a2.querySelectorAll('.q'),v,VT.hace,VT.haceF);
 $('vjNum').textContent=miles(Math.round(VN*E(tramo(v,VT.cuenta,1.5))));vjA.style.opacity=s;
 /* el año */
 const f=new Date(VHOY);f.setDate(f.getDate()-Math.floor(D+.0001));const y=f.getFullYear(),i0=new Date(y,0,1,12),du=(new Date(y+1,0,1,12)-i0)/864e5,q=((f-i0)/864e5+1-(D%1))/du,hondo=lim((vel-20)/300),umb=mix(.985,.45,hondo),yp=y+(tr>0&&tr<VT.dur?E(lim((q-umb)/(1-umb))):0);
 let r=yp;for(let i=3;i>=0;i--){let x=i===3?r%10:Math.floor(r)%10+Math.max(0,(r%1)*10-9);VC[i].style.transform=`translateY(${-(i%2?10-x:x)/11*100}%)`;foco(VC[i].parentNode,E(tramo(v,VT.rebo-.75+azar(i+4)*.4,.9)));r/=10}
 vjY.style.visibility=v>VT.rebo-.8?'visible':'hidden';vjY.style.opacity=s;const la=E(tramo(v,VT.rebo-.75,1.6)),lb=E(tramo(v,VT.sitio-.4,1.4));vjY.style.transform=`translate(-50%,-50%) translate(${W/2}px,${H*(M.movil?.46:.47)}px) scale(${mix(1.06,1,la)-.03*Math.sin(3.1416*tramo(tr,0,VT.dur))})`;
 /* abajo: la fecha que corre y, al llegar, dónde estamos */
 const et=E(tramo(v,VT.rebo-.4,.7))*(1-E(tramo(v,VT.sitio-.35,.45)));vjI.firstChild.textContent=f.getDate()+' de '+MESES[f.getMonth()];vjI.lastChild.textContent=D>=VN?'día 1':'hace '+miles(VN-Math.floor(D))+(VN-Math.floor(D)===1?' día':' días');vjI.style.opacity=et*s;vjI.style.visibility=et>0?'visible':'hidden';
 vjJ.style.visibility=v>VT.sitio-.05?'visible':'hidden';vjJ.style.opacity=s;if(v>VT.sitio-.05)enfoca(vjJ.querySelectorAll('.q'),v,VT.sitio);
 /* la línea de los años se recoge hacia el principio */
 const ln=E(tramo(v,VT.rebo-.6,1.1));vjL.style.opacity=s;vjL.style.visibility=ln>0?'visible':'hidden';vjL.style.clipPath=`inset(-20px ${(1-ln)*100}% -20px 0)`;vjL.firstChild.style.transform=`scaleX(${Math.max(.004,1-D/VN)})`}

/* un paso de reloj; devuelve true mientras el viaje manda en la escena */
function vjPaso(dt){if(sec!==0||C<R.fin)return false;if(hacia<0){if(V<=0)return false;vSale=Math.min(1,vSale+dt/.6);P>0?parada(P):(viaje(V),pdLimpio());if(vSale>=1){V=0;vSale=0;vPrisa=1;P=PD=0;viaje(0);secc.classList.remove('clara');rueda3(C)}return V>0}
 if(V===0){vjFotos();vjPreparar();vjMedir()}if(V<VT.fin){V=quieto?VT.fin:Math.min(VT.fin,V+dt*vPrisa);viaje(V);pdLimpio()}else pdPaso(dt);return true}
vjR.addEventListener('click',()=>{vPrisa=1;P=PD=0;V=.02;viaje(V);pdLimpio()});
/* con prisa: tocar acelera el viaje */
todo.addEventListener('pointerdown',e=>{if(V>.3&&V<VT.sitio&&!e.target.closest('button,a'))vPrisa=3});
window.ggViaje=v=>{ggSec(0,R.fin);if(!V){vjFotos();vjPreparar();vjMedir()}V=v;viaje(v)};
