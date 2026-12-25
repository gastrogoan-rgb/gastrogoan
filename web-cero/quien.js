/* ══ TRAYECTORIA · 1. ¿Quién soy? → Soy Marcos. ══
   Copia del «Who am I?» de jorgerieraflores.com: fondo casi negro, titular en mayúsculas al centro, nota a mano que se escribe, se borra y cambia.
   El scroll cambia el titular, lo encoge y enciende el texto palabra a palabra. Sin fotos de fondo. Textos: los del dueño (24/12), condensados. */
const YO={t:[['¿Quién','*soy?'],['Soy','*Marcos.']],
 notas:['marciano,|según mi libro','el del|delantal','no salgo|en la tele'],
 p:['Me apasionan *la gastronomía, los negocios* y todo lo que pasa detrás de ellos.',
    'Un negocio es mucho más que una buena carta: son *personas, números y decisiones* en equilibrio.',
    'No creo en hacer las cosas porque siempre se han hecho así. Creo en *preguntar, probar, equivocarme y volver a construir.*']};
/* móvil de pie; tumbado usa el diseño ancho, y si es bajo (menos de 480) se aprieta */
const esMo=()=>W<700&&H>W*.8,esBajo=()=>!esMo()&&H<480;
const yo=$('yo'),yoT=[$('yoT'),$('yoT2')],yoN=$('yoN'),yoX=$('yoX'),yoE=$('yoE'),yoL1=yo.firstElementChild;
/* LA VOZ DE LA CASA es la del logo: minúsculas, una palabra fina y otra gruesa, y el punto verde al final. «*» = lo que va en gruesa */
const voz=(p,fin)=>{let n=false;return[...p].map((x,i)=>x==='*'?(n=!n,''):`<span class="q${n?' n':''}${x===' '?' hu':''}${fin&&x==='.'&&i===p.length-1?' pt':''}">${x===' '?'&nbsp;':x}</span>`).join('')},letras=L=>L.map((p,i)=>`<span class="yl">${voz(p,i===L.length-1)}</span>`).join(' '),letrea=(e,l)=>{e.innerHTML=letras(l)};
/* centro y radio del punto final de un titular, para que las transiciones nazcan de él */
const puntoDe=(h,g,lh)=>{const q=h.querySelector('.pt');if(!q)return[W/2,H/2,4];const c=puntoDe.c=puntoDe.c||document.createElement('canvas').getContext('2d');c.font='700 100px SG';const t=c.measureText('.'),k=g/100,rr=(t.actualBoundingBoxAscent+t.actualBoundingBoxDescent)/2*k,b=((lh*100-(t.fontBoundingBoxAscent+t.fontBoundingBoxDescent))/2+t.fontBoundingBoxAscent)*k;return[q.offsetLeft+((-t.actualBoundingBoxLeft+t.actualBoundingBoxRight)/2)*k,q.offsetTop+b-rr,rr]};
yoT.forEach((e,i)=>letrea(e,YO.t[i]));
/* cada idea, sola y a pantalla completa: las palabras se encienden y lo importante va en gruesa */
const palabras=t=>{let n=false;return t.split(' ').map(w=>{if(w[0]==='*')n=true;const r=`<span class="pw${n?' n':''}">${w.replace(/\*/g,'')}</span>`;if(/\*$/.test(w))n=false;return r}).join(' ')};yoX.innerHTML=YO.p.map(t=>'<p>'+palabras(t)+'</p>').join('');
const yoQ=yoT.map(e=>[...e.querySelectorAll('.q')]),yoP=[...yoX.children].map(p=>[...p.querySelectorAll('.pw')]),yoM=yoQ.map(L=>L.map(()=>[0,0]));
const azar=i=>(Math.sin(i*127.1+3.7)*43758.5453%1+1)%1;
const sua=x=>{x=lim(x);return x*x*(3-2*x)};
let yoV=0,yoS=0,yoF=1,yoNi=0,yoNt=0,yoRx=-9e3,yoRy=0,yoG={};
const YT={cambia:[.05,.20],encoge:[.20,.34],p:[[.33,.50],[.52,.73],[.75,.985]]};

function yoMedir(){const m=esMo(),pad=M.pad;yo.style.setProperty('--alto',H+'px');for(const e of yoT){e.style.fontSize='100px';e.style.transform='none'}
 const g=Math.min((W-2*pad)/Math.max(...yoT.map(e=>e.offsetWidth))*100*(m?1:.92),H*(m?.30:.36));for(const e of yoT)e.style.fontSize=g+'px';
 const an0=W-2*pad,ba=esBajo(),fin=m?g*.44:ba?H*.10:lim(H*.085,46,110),li=m?1:1,y0=m?92:ba?M.pad+8:H*.07,arr=y0+fin*(m?2:1)+(m?18:H*.03),aba=H-(m?92:ba?M.pad+46:H*.115),al=aba-arr;yoX.style.width=an0+'px';yoX.style.left=M.pad+'px';yoX.style.top=arr+'px';yoX.style.height=al+'px';
 [...yoX.children].forEach(p=>{let f=Math.min(W*(m?.115:.074),H*.17);for(let i=0;i<40;i++){p.style.fontSize=f+'px';if(p.offsetHeight<=al)break;f*=.955}p.style.top=Math.max(0,(al-p.offsetHeight)/2)+'px'});
 yoG={g,y0,yc:(H-g*(m?2:1))/2,k:fin/g,an:yoT.map(e=>e.offsetWidth)};yoN.style.fontSize=NOT()+'px';foMedir()}

function yoPinta(){const v=yoV,s=yoF,G=yoG,m=esMo(),q=yoS,cam=(q-YT.cambia[0])/(YT.cambia[1]-YT.cambia[0]),e=sua((q-YT.encoge[0])/(YT.encoge[1]-YT.encoge[0])),k=mix(1,G.k,e),y=mix(G.yc,G.y0,e);
 yoT.forEach((h,n)=>{h.style.transform=`translate(${(W-G.an[n]*k)/2}px,${y}px) scale(${k})`;h.style.opacity=s;h.style.visibility=(n?cam>0:cam<1)?'visible':'hidden';const L=yoQ[n];L.forEach((l,i)=>{const r=i/L.length*.5,c=n?sua((cam-.28-r*.75)/.35):1-sua((cam-r*.75)/.35),t=Math.min(n?1:E(tramo(v,.05+i*.035,.8)),c),mv=yoM[n][i];l.style.opacity=t;l.style.transform=`translate(${mv[0].toFixed(3)}em,${(mv[1]+(1-t)*(n||v<1.4?.42:-.42)).toFixed(3)}em)`;})});
 yoP.forEach((P,i)=>{const [d,h]=YT.p[i],n=P.length,sg=YT.p[i+1],ve=sua((q-d+.012)/.02),va=sg?sua((q-sg[0]+.024)/.022):0,c=yoX.children[i];c.style.visibility=ve>0&&va<1?'inherit':'hidden';c.style.transform=`translateY(${((1-ve)*50-va*70).toFixed(1)}px)`;c.style.opacity=ve*(1-va)*s;P.forEach((w,j)=>{const u=lim(((q-d)/((h-d)*.80)*(n+4)-j)/4);w.style.opacity=.17+.83*u})});
 yoT.forEach((h,n)=>viva(yoQ[n],n?(v>9?-9:(q-.10)/.12):(v-1.0)/1.1));
 /* la nota va SIEMPRE por delante y fuera de las letras: la flecha está anclada a su borde izquierdo */
 {const L=yoQ[cam>.5?1:0],r=L[L.length-1].getBoundingClientRect(),nw=yoN.firstChild.offsetWidth,nh=yoN.firstChild.offsetHeight,tx=r.left+r.width*.5,ty=r.top+r.height*(cam>.5?.66:.16),x=Math.min(W-M.pad-nw-14,Math.max(M.pad,tx-nw*(m?.75:.22))),y0=r.top-nh-H*.03;m?apunta(yoN,W-M.pad-nw-12,r.bottom+38,-3,tx,r.bottom-r.height*.12):apunta(yoN,x,Math.max(16,y0),-4,tx,ty-8)}yoN.style.visibility=e>.5?'hidden':'';
 yoE.style.opacity=E(tramo(v,1.5,.8))*(1-lim(q/.04))*s}

/* la nota: se teclea, dibuja la flecha, espera, se va y llega otra */
const tecla=(b,t,k)=>{const h=t.split('|').map(z=>{const c=Math.max(0,Math.min(z.length,k));k-=z.length+1;return `<span>${z.slice(0,c)}<i>${z.slice(c)}</i></span>`}).join('');if(b._t!==h){b.innerHTML=h;b._t=h}};
/* APUNTA · la flecha sale de la nota y llega de verdad a lo que señala: (tx,ty) en píxeles de pantalla */
const apunta=(n,x,y,rot,tx,ty)=>{const b=n.firstChild,g=n.querySelector('svg'),P=g.querySelectorAll('path');if(!n._ap){n._ap=1;g.removeAttribute('viewBox');n.classList.add('ap')}const w=b.offsetWidth,h=b.offsetHeight,dx=tx-(x+w/2),dy=ty-(y+h/2);let sx,sy;if(Math.abs(dx)*h>Math.abs(dy)*w*.8){sx=dx>0?w+9:-9;sy=h*.52}else{sx=w*.5+Math.sign(dx)*w*.18;sy=dy>0?h+7:-7}
 const ex=tx-x,ey=ty-y,L=Math.max(1,Math.hypot(ex-sx,ey-sy)),c=.24*L*(dx*dy>0?-1:1),cx=(sx+ex)/2-(ey-sy)/L*c,cy=(sy+ey)/2+(ex-sx)/L*c,a=Math.atan2(ey-cy,ex-cx),k=lim(L*.22,9,17),F=v=>v.toFixed(1);n.style.transform=`translate(${F(x)}px,${F(y)}px)`;b.style.transform=`rotate(${rot}deg)`;P[0].setAttribute('d',`M${F(sx)} ${F(sy)}Q${F(cx)} ${F(cy)} ${F(ex)} ${F(ey)}`);P[1].setAttribute('d',`M${F(ex-k*Math.cos(a-.52))} ${F(ey-k*Math.sin(a-.52))}L${F(ex)} ${F(ey)}L${F(ex-k*Math.cos(a+.52))} ${F(ey-k*Math.sin(a+.52))}`)};
const flecha=(n,f)=>n.querySelectorAll('path').forEach((p,i)=>p.style.strokeDashoffset=1-lim(f*1.5-i*.9));
function yoNota(dt){yoNt+=dt;const t=YO.notas[yoNi%YO.notas.length],fin=t.length*.052;tecla(yoN.firstChild,t,Math.floor(yoNt/.052));const sale=lim((yoNt-fin-3.1)/.4);yoN._f=E(lim((yoNt-fin-.05)/.45));flecha(yoN,yoN._f);yoN.style.opacity=(1-sale)*yoF;if(sale>=1&&!quieto){yoNt=-.35;yoNi++}}

/* el cursor redondo de cuberto.com: crece sobre las letras y las invierte */
const cu=$('cu');let cx=-99,cy=0,cs=0,cq=0;yo.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')cq=e.target.closest('.q,.vl,.fm p,.pe,#foH')?1:e.target.closest('.pi,.fi,.cr,.pb')?.55:0});
const cuPaso=dt=>{const f=yoRx>-9e2,k=1-Math.exp(-dt*14);if(f&&cx<-90){cx=yoRx;cy=yoRy}cx+=(yoRx-cx)*k;cy+=(yoRy-cy)*k;cs+=((f?.16+cq*.84:0)-cs)*(1-Math.exp(-dt*11));if(!f)cx=-99;cu.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) translate(-50%,-50%) scale(${cs.toFixed(3)})`};
const yoLee=()=>{const y=Peli.sc===yo?peY():yo.scrollTop,h=yoL1.offsetHeight;return [lim(y/(h-H)),(y-h)/(H*FU)]};
/* un paso de reloj; true mientras esta página manda */
function yoPaso(dt){if(RODA&&RODA.ok())return RODA.paso(dt);if(sec!==0||C<R.fin)return false;
 if(hacia<0){if(yoV<=0)return false;yoF=Math.max(0,yoF-dt/.38);yo.style.opacity=yoF;yo.style.background='none';secf.style.visibility='hidden';if(yoF<=0){yoV=0;yoF=1;yo.style.opacity='';yo.style.background='';yo.scrollTop=0;yoS=foU=0;piVaciar();$('volver').style.color='';return false}return true}
 if(yoV===0){caAntes();yo.scrollTop=0;yoS=0;foU=-9;yoNi=0;yoNt=-.95;yoMedir();peInicia(yo,guion0());yo.focus({preventScroll:true})}yoV+=quieto?9:dt;if(!quieto)cuPaso(dt);
 const [a,b]=yoLee(),k=quieto?1:1-Math.exp(-dt*9);yoS+=(a-yoS)*k;foU+=(b-foU)*k;if(Math.abs(a-yoS)<.0004)yoS=a;if(Math.abs(b-foU)<.0008)foU=b;
 if(b<0){/* las letras se apartan un poco del ratón */
  if(!quieto)yoQ.forEach((L,n)=>{if(yoT[n].style.visibility==='hidden')return;const f=yoG.g*mix(1,yoG.k,sua((yoS-.2)/.14));L.forEach((l,i)=>{const r=l.getBoundingClientRect(),dx=r.left+r.width/2-yoRx,dy=r.top+r.height/2-yoRy,d=Math.hypot(dx,dy)/f,p=Math.max(0,1-d/1.15)**2*.17,o=yoM[n][i];o[0]+=((d?dx/f/d:0)*p-o[0])*Math.min(1,dt*8);o[1]+=((d?dy/f/d:0)*p-o[1])*Math.min(1,dt*8)})});
  yoNota(dt);yoPinta();$('volver').style.color=''}
 {const e=lim(1+foU*FU),f=yoL1.firstElementChild;/* la presentación se hunde mientras la cuenta atrás le pasa por encima */f.style.transform=e?`translateY(${(e*H*.55).toFixed(1)}px) scale(${(1-e*.18).toFixed(4)})`:'';f.style.opacity=1-e*.9}
 if(b>-1/FU-.1)foPinta(foU,dt);return true}
yo.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){yoRx=e.clientX;yoRy=e.clientY}});yo.addEventListener('pointerleave',()=>{yoRx=-9e3});
/* para enseñar un instante: ggYo(scroll de 0 a 1, segundos) · ggFo(posición) */
window.ggYo=(q,v=6)=>{Peli.on=false;if(Peli.sc!==yo){peInicia(yo,guion0());Peli.on=false}ggSec(0,R.fin);yoMedir();yo.scrollTop=q*(yoL1.offsetHeight-H);yoS=q;yoV=v;yoNt=2;yoNota(0);yoPinta()};
window.ggFo=u=>{ggYo(1);yo.scrollTop=yoL1.offsetHeight+u*H*FU;foU=u;const k=FR.findIndex(f=>u<f[1]);for(let i=0;i<(k===5||k===10?200:3);i++)foPinta(u,1/60);hacia=1;pePaso(0)};
