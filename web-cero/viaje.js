/* ══ TRAYECTORIA: el viaje ══
   Se pone en marcha solo al abrirse la página. Todo depende de V (segundos): ggViaje(v) enseña un instante.
   1) hoy es… hace N días…  2) rebobinado: la luz de una ventana recorre la escena y el año gira hacia atrás  3) 2012. */
const V_INICIO=new Date(2012,8,17); /* PROVISIONAL: el dueño solo ha dicho «2012»; falta el día exacto en que empezó */
const VT={titulo:.55,hoy:1.0,hace:2.35,cuenta:2.55,nota:4.05,fuera:5.35,rebo:5.6,dur:5.6,amanece:10.75,verde:11.2,sube:11.15,texto:11.75,foto:12.05,fin:13.7};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const miles=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.'),dia0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);
let V=0,vLuz=0,vPrisa=1,vSale=0,VN=1,VK=1,VHOY=new Date();const VV0=1.1;
const vj=$('vj'),vjA=$('vjA'),vjY=$('vjY'),vjD=$('vjD'),vjC=$('vjC'),vjN=$('vjN'),vjG=$('vjG'),vjB=$('vjB'),vjP=$('vjP'),vjR=$('vjR');
const pal=t=>t.split(' ').map(p=>`<span class="v"><span class="l">${p}</span></span>`).join(' ');
const ROT='<svg class="rot" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><g filter="url(#roto)"><path pathLength="1" d="M0 15.5C22 12.5 58 17.5 100 13"/><path pathLength="1" d="M98 27C64 30.5 34 25.5 2 28.5"/></g></svg>';
vjY.innerHTML='<span class="od"><span>0123456789</span></span>'.repeat(4).replace(/0123456789/g,[...'01234567890'].map(d=>`<b>${d}</b>`).join(''));
const VC=[...vjY.querySelectorAll('.od>span')];
vjB.innerHTML=`<p>${pal('Castelldefels.')}</p><p>${pal('Escuela de hostelería.')}</p><p>${pal('Tengo')} <span class="marca">${ROT}${pal('16 años.')}</span></p>`;

/* cuántos días hay que deshacer, y el ritmo: arranca día a día, se dispara y frena día a día */
function vjPreparar(){VHOY=dia0(new Date());VN=Math.round((VHOY-dia0(V_INICIO))/864e5);let a=.1,b=12;const m=VT.dur/2;for(let i=0;i<50;i++){const k=(a+b)/2;(Math.exp(k*m)-1)*VV0/k<VN/2?a=k:b=k}VK=a;
 vjA.innerHTML=`<div>${['Hoy es '+DIAS[VHOY.getDay()]+',',VHOY.getDate()+' de '+MESES[VHOY.getMonth()],'de '+VHOY.getFullYear()+'.'].map(t=>`<p>${pal(t)}</p>`).join('')}</div><div><p>${pal('Hace')} <span class="marca">${ROT}<span class="v"><span class="l" id="vjNum">0</span></span></span> ${pal('días')}</p><p>${pal('que esto empezó.')}</p></div>`}
const vDeshechos=t=>{const m=VT.dur/2;if(t<=0)return 0;if(t>=VT.dur)return VN;return t<m?(Math.exp(VK*t)-1)*VV0/VK:VN-(Math.exp(VK*(VT.dur-t))-1)*VV0/VK},vVel=t=>t<=0||t>=VT.dur?0:VV0*Math.exp(VK*Math.min(t,VT.dur-t));

function plano(x,y,w,h,o){let k=0;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){datos[k++]=x+i/N*w;datos[k++]=y+j/N*h;datos[k++]=0}pinta(o,w,h)}
function vjMedir(){const ap=M.ap,pl=M.pl,pad=M.pad,fs=M.vf=Math.min(pl.w/9.5,pl.h*(ap?.098:.105));vjA.style.cssText=`left:${pl.x}px;top:${pl.y+(ap?44:Math.max(64,pl.h*.13))}px;width:${pl.w}px;font-size:${fs}px`;
 M.vy=Math.min(W*.93/2.42,ap?H*.40:H*.92);vjY.style.fontSize=M.vy+'px';const s=M.vs=ap?.86:.62;M.vyFin=ap?M.pan.h:H*.265;
 for(const e of[vjD,vjC])e.style.fontSize=Math.min(fs*.62,40)+'px';vjD.style.left=pad+'px';vjC.style.right=pad+'px';vjD.style.bottom=pad+'px';vjC.style.bottom=pad+(ap?fs*.62*1.35:0)+'px';if(ap){vjC.style.right='auto';vjC.style.left=pad+'px'}else vjC.style.left='auto';M.vv=ap?M.vy*.38:0;
 vjN.style.cssText=`left:${pl.x+pl.w*(ap?.30:.40)}px;top:${pl.y+pl.h-(ap?46:120)}px;font-size:${ap?28:Math.max(34,fs*.56)}px`;
 vjG.style.cssText=`left:${M.pan.x-M.pan.w/2}px;top:0;width:${M.pan.w}px;height:${M.pan.h}px`;
 const ph=ap?M.pan.h*.66:H*.54,pw=ph*.82;vjP.style.cssText=`width:${pw}px;height:${ph}px;left:${M.pan.x-pw/2}px;top:${ap?(M.pan.h-M.vy*s*.40-ph)/2:H*.655-ph/2}px;font-size:${ph*.075}px`;
 const by=ap?M.pan.h+M.vy*.38+44:H*.265+M.vy*s*.36+H*.09;vjB.style.cssText=`left:${pl.x}px;top:${by}px;width:${pl.w}px;font-size:${Math.min(fs,(H-by-pad-40)/3.5)}px`;vjR.style.left=pl.x+'px';vjR.style.bottom=pad+'px'}

function viaje(v){const s=1-vSale,salida=E(tramo(v,VT.fuera,.6)),tr=v-VT.rebo,D=vDeshechos(tr),vel=vVel(tr),conc=lim((vel-1.15)/1.5),am=E(tramo(v,VT.amanece,.5)),ver=E(tramo(v,VT.verde,.95))*s,en=E(tramo(v,VT.rebo-.35,.9)),su=E(tramo(v,VT.sube,1.05)),act=v>0;
 vj.hidden=!act;if(!act)return;tela.style.visibility='visible';secf.style.visibility='hidden';
 /* la escena: papel y foto bajo la misma luz */
 /* al llegar, la luz sigue viva y muy despacio */const g=Math.max(1e-4,E(tramo(v,.4,1.3))*s),fr=.44+Math.min(v,VT.rebo)*.012-D+.07*Math.sin(vLuz*.16);limpiar();M.lg=[W,H,0];const luz={modo:6,niv:fr-Math.floor(fr),paso:conc*g,zB:g},ft=FOTOS[0],pn=M.pan;
 plano(0,0,W,H,{A:2,B:2,zA:1,...luz});plano(pn.x-pn.w/2,0,pn.w,pn.h,{A:tex[9]?9:3,B:tex[9]?9:3,foto:ft.f2,zA:ft.zp+.10*E(tramo(v,VT.rebo,VT.dur)),bri:am*s,...luz});
 $('volver').style.transform=M.vv?`translateY(${M.vv*E(tramo(v,VT.rebo-.35,.7))*s}px)`:'';
 /* el título se va y entra la frase */
 tit.querySelectorAll('.l').forEach((l,i)=>l.style.transform=`translateY(${-E(tramo(v,VT.titulo+i*.022,.6))*125*s}%)`);papel.querySelectorAll(':scope>i').forEach((l,i)=>l.style.transform=`scaleX(${1-E(tramo(v,VT.titulo+i*.018,.6))*s})`);
 const [a1,a2]=vjA.children;[...a1.querySelectorAll('.l')].forEach((l,i)=>l.style.transform=`translateY(${(1-E(tramo(v,VT.hoy+i*.07,.8)))*125-salida*125}%)`);[...a2.querySelectorAll('.l')].forEach((l,i)=>l.style.transform=`translateY(${(1-E(tramo(v,VT.hace+i*.07,.8)))*125-salida*125}%)`);
 a1.style.opacity=1-.62*tramo(v,VT.hace,.5);vjA.style.visibility=salida<1?'visible':'hidden';vjA.style.opacity=s;$('vjNum').textContent=miles(Math.round(VN*E(tramo(v,VT.cuenta,1.15))));a2.querySelector('.marca').classList.toggle('on',v>VT.cuenta+1&&v<VT.fuera);
 /* nota a mano con su flecha */
 const nt=tramo(v,VT.nota,.75),fl=E(tramo(v,VT.nota+.5,.6));vjN.style.opacity=(1-salida)*s;vjN.firstChild.style.clipPath=`inset(-20% ${100-nt*112}% -20% -5%)`;vjN.querySelectorAll('path').forEach((q,i)=>q.style.strokeDashoffset=1-lim(fl*2-i));vjN.style.visibility=nt>0?'visible':'hidden';
 /* la fecha */
 const f=new Date(VHOY);f.setDate(f.getDate()-Math.floor(D+.0001));const y=f.getFullYear(),i0=new Date(y,0,1,12),du=(new Date(y+1,0,1,12)-i0)/864e5,q=((f-i0)/864e5+1-(D%1))/du,yp=y+Math.max(0,(q-.997)/.003)*(tr>0&&tr<VT.dur?1:0);
 let r=yp;for(let i=3;i>=0;i--){const x=i===3?r%10:Math.floor(r)%10+Math.max(0,(r%1)*10-9);VC[i].style.transform=`translateY(${-x/11*100}%)`;VC[i].parentNode.style.opacity=tramo(v,VT.rebo-.35+i*.07,.3)*s;VC[i].style.marginTop=(1-E(tramo(v,VT.rebo-.35+i*.07,.85)))*.9+'em';r/=10}
 const neg=v<VT.verde;vjY.style.mixBlendMode=vjD.style.mixBlendMode=vjC.style.mixBlendMode=neg?'difference':'';vjY.style.color=neg?'#fff':'#000';vjY.style.visibility=v>VT.rebo-.35?'visible':'hidden';
 vjY.style.transform=`translate(-50%,-50%) translate(${W/2}px,${mix(M.ap?M.pan.h:H*.5,M.vyFin,su)}px) scale(${mix(1,M.vs,su)})`;
 vjD.textContent=f.getDate()+' de '+MESES[f.getMonth()];vjC.textContent=D>=VN?'día 1':'hace '+miles(VN-Math.floor(D))+(VN-Math.floor(D)===1?' día':' días');const et=en*(1-E(tramo(v,VT.amanece,.35)))*s;vjD.style.opacity=vjC.style.opacity=et;vjD.style.visibility=vjC.style.visibility=et>0?'visible':'hidden';
 /* 2012 */
 vjG.style.transform=`scaleY(${ver})`;[...vjB.querySelectorAll('.l')].forEach((l,i)=>l.style.transform=`translateY(${(1-E(tramo(v,VT.texto+i*.09,.85)))*125}%)`);vjB.style.visibility=v>VT.texto?'visible':'hidden';vjB.style.opacity=s;vjB.querySelector('.marca').classList.toggle('on',v>VT.texto+.95&&vSale===0);
 const p=tramo(v,VT.foto,.85)-1,pe=p>-1?1+2.2*p*p*p+1.2*p*p:0;vjP.style.visibility=v>VT.foto?'visible':'hidden';vjP.style.opacity=s;vjP.style.transform=`translateY(${(1-pe)*H*.55}px) rotate(${5-(1-pe)*22}deg)`;
 const o=tramo(v,VT.fin-.5,.5)*s;vjR.style.opacity=o;vjR.style.visibility=o>0?'visible':'hidden'}

/* un paso de reloj; devuelve true mientras el viaje manda en la escena */
function vjPaso(dt){if(sec!==0||C<R.fin)return false;if(hacia<0){if(V<=0)return false;vSale=Math.min(1,vSale+dt/.45);viaje(V);if(vSale>=1){V=0;vSale=0;vPrisa=1;viaje(0);tit.querySelectorAll('.l').forEach(l=>l.style.transform='');rueda3(C)}return V>0}
 if(V===0){vLuz=0;vjPreparar();vjMedir()}if(V<VT.fin){V=quieto?VT.fin:Math.min(VT.fin,V+dt*(V<VT.verde?vPrisa:1));viaje(V)}else if(!quieto){vLuz+=dt;viaje(V)}return true}
vjR.addEventListener('click',()=>{vPrisa=1;vLuz=0;V=.41;viaje(V)});
/* con prisa: tocar acelera el viaje */
todo.addEventListener('pointerdown',e=>{if(V>.5&&V<VT.verde&&!e.target.closest('button,a'))vPrisa=3.2});
window.ggViaje=v=>{ggSec(0,R.fin);if(!V){vjPreparar();vjMedir()}V=v;viaje(v)};
