/* ══ MENTALIDAD · primera toma ══ (lo pidió el dueño, con captura de mugaritz.com/about)
   1-2 minhpham.design: la frase se enciende palabra a palabra y un círculo descubre OTRA frase debajo («con otros ojos»); aquí el círculo es nuestro punto final
   (la máquina de escribir está RESERVADA para El libro)
   3 la página baja y se parte en dos, mugaritz.com: valores a la izquierda, lo contrario a la derecha; al abrir un lado, ese color cubre la pantalla y sale una frase a mano. */
const me=$('me'),meL=me.firstElementChild,meX=$('meX'),meS=$('meS'),meHl=$('meL'),meHr=$('meR'),meB=[...document.querySelectorAll('#meB button')],meBn=$('meB'),MU=.5,MT=24.95;
/* lo que digo · lo que se ve al mirar con otros ojos (en la última cambia UNA palabra, como el GOOD/BAD de minhpham.design) */
const ME_T=[['Mi mentalidad reside en haber visto el mundo *con otros ojos.*','Donde otros veían *un plato,* yo veía *un negocio.*'],
 ['Estar despierto. Cuestionarme las cosas. *Ser curioso.*','¿Y *por qué* no?'],
 ['Todo eso me ha llevado a labrarme una carrera que muchas veces *no cuadra con la sociedad.*','«Eso siempre se ha hecho *así*»'],
 ['Porque la personalidad a veces abruma… pero es justo lo que hace de mí un profesional *único.*','Porque la personalidad a veces abruma… pero es justo lo que hace de mí un profesional *raro.*']];
/* cada pareja: palabra mía · la contraria · lo que pienso · lo que se oye */
const ME_P=[
 ['Cicatriz','Título','Títulos tengo unos cuantos. Aprendí con las cicatrices.','«¿Y tú qué has estudiado?»'],
 ['Margen','Facturación','Facturar es para presumir. El margen paga las nóminas.','«Este mes hemos llenado.»'],
 ['Fuego','Humo','Donde hay mucho humo, casi nunca hay cocina.','«Con esto lo petamos.»'],
 ['Criterio','Tendencia','La moda llena un verano. El criterio, diez años.','«Es que ahora se lleva esto.»'],
 ['Vértigo','Sofá','Si no me da un poco de miedo, es que ya lo he hecho.','«Con lo bien que estabas.»'],
 ['Escandallo','A ojo','Lo que no pesas, lo pagas.','«Échale, que no se nota.»'],
 ['Dudar','Obedecer','Quien no duda no piensa: obedece.','«Aquí se hace así.»'],
 ['Oficio','Postureo','Si solo queda bien en la foto, no es un plato.','«Que quede bonito en Instagram.»'],
 ['Equipo','Plantilla','La plantilla ficha. El equipo se queda.','«Es que nadie quiere trabajar.»'],
 ['Hambre','Ego','El ego reserva mesa. El hambre la monta.','«¿Tú sabes quién soy yo?»'],
 ['Cerrar','Aguantar','Cerrar a tiempo también es saber llevar un negocio.','«Ya remontará.»'],
 ['Servicio','Servilismo','Servir es un arte. Agachar la cabeza, no.','«El cliente siempre tiene la razón.»'],
 ['Huella','Likes','Un like dura un segundo. Un sabor, toda la vida.','«¿Y cuántos seguidores tienes?»'],
 ['Método','Genialidad','El genio falla un martes. El método, no.','«A mí me sale solo.»'],
 ['Incomodar','Gustar','Si le gusto a todo el mundo, no estoy diciendo nada.','«No digas eso, que quedas mal.»'],
 ['Cliente','Público','El público aplaude. El cliente vuelve.','«Ya vendrán otros.»'],
 ['Barro','PowerPoint','Antes de dar un consejo, he fregado el plato.','«Te lo paso en una presentación.»'],
 ['Mestizo','Etiqueta','Cocino, asesoro y hago software. La etiqueta, ponla tú.','«¿Pero tú qué eres exactamente?»'],
 ['Sobremesa','Reunión','Los mejores negocios se cierran con migas en el mantel.','«Te mando una convocatoria.»'],
 ['Ahora','Algún día','«Algún día» no sale en ningún calendario.','«El lunes empiezo.»']];
const meHtml=t=>{let n=0;return t.split(/([* ])/).map(x=>x==='*'?(n=1-n,''):x===' '?' ':x?`<span${n?' class="g"':''}>${/\.$/.test(x)?x.slice(0,-1)+'<i class="pt">.</i>':x}</span>`:'').join('')};
const meY=$('meY');meX.innerHTML='<div>'+ME_T.map(t=>`<p>${meHtml(t[0])}</p>`).join('')+'</div>';meY.innerHTML='<div>'+ME_T.map((t,i)=>`<p${i===3?'':' class="c"'}>${meHtml(t[1])}</p>`).join('')+'</div>';
const mePx=[...meX.querySelectorAll('p')],mePy=[...meY.querySelectorAll('p')],meSp=mePx.map(p=>[...p.querySelectorAll('span')]),ME0=1.2,MEL=3.4,MED=9.75;
/* el ratón también mira: la lente lo sigue mientras se mueve */
const meR={x:0,y:0,t:-9,w:0};me.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){meR.x=e.clientX;meR.y=e.clientY;meR.t=performance.now()/1000}});
[0,1].forEach(s=>{const h=s?meHr:meHl;h.innerHTML=`<div class="ru">${ME_P.map(p=>`<span>${p[s]}</span>`).join('')}</div><p class="man"></p>`});
const meU=[meHl,meHr].map(h=>h.querySelector('.ru')),meW=meU.map(u=>[...u.children]),meF=[meHl,meHr].map(h=>h.querySelector('.man'));
/* EL RODILLO: bucle sin fin. Las palabras caen, salen por abajo y vuelven por arriba. Arranca como una tragaperras (velocidad que se gasta)
   y luego va de pareja en pareja, con el muelle de «Looping Words» (Osmo, osmo.supply). La derecha contesta una décima después. */
const RU={p:0,a:0,b:0,t:0,v:0,w:0,ab:0,k:-1,z:0},NP=ME_P.length;
const ruMuelle=x=>x<=0?0:x>=1?1:1-Math.pow(2,-9*x)*Math.cos(x*8.2)*(1-x),ruN=()=>((Math.round(RU.v?RU.p:RU.b)%NP)+NP)%NP;
const ruLanza=()=>{RU.p=RU.a=RU.b=quieto?0:-15;/* cae siempre en la primera pareja */RU.t=0;RU.v=quieto?0:27;RU.w=0;RU.ab=0;RU.k=-1;RU.z=0};
function ruPaso(dt,ab){if(ab&&RU.v)RU.v=lim(RU.v,-1.6,1.6);
 if(RU.v){const e=Math.exp(-dt*1.75);RU.p+=RU.v*(1-e)/1.75;RU.v*=e;if(Math.abs(RU.v)<1.7){RU.a=RU.p;RU.b=RU.v>0?Math.ceil(RU.p+.2):Math.floor(RU.p-.2);RU.t=0;RU.v=0}return}
 if(ab!==RU.ab){RU.ab=ab;RU.t=Math.min(RU.t,1.0)}
 RU.t+=dt;const T=ab?1.3+ME_P[ruN()][ab>0?2:3].length*.034+2.0:1.85;if(RU.t>=T&&!quieto){RU.a=RU.b;RU.b=RU.a+1;RU.t=0}}
const ruEn=ret=>RU.v?RU.p-ret*RU.v*.5:mix(RU.a,RU.b,ruMuelle((RU.t-ret)/1.05));
/* la rueda y el dedo le dan cuerda */
const ruCuerda=d=>{if(quieto||meS.style.visibility!=='visible'||Math.abs(meA)>.3||meP<MED+6.4)return;if(!RU.v)RU.p=ruEn(0);RU.v=lim((RU.v||0)+d,-26,26)||.01};
me.addEventListener('wheel',e=>ruCuerda(e.deltaY*.022),{passive:true});{let y=0;me.addEventListener('touchstart',e=>{y=e.touches[0].clientY},{passive:true});me.addEventListener('touchmove',e=>{const n=e.touches[0].clientY;ruCuerda((n-y)*.10);y=n},{passive:true})}
let meV=0,meO=1,meP=-9,meA=0,meQ=null,meG={},meG0={dd:[]};
const meSuelta=()=>{meQ=null};
function meMedir(){const ph=W<700;me.style.setProperty('--alto',H+'px');meL.style.height=H*(1+MT*MU)+'px';
 /* cada frase, lo más grande que quepa; todas centradas en su pantalla */
 const an0=W-2*M.pad-(ph?0:W*.10),al0=H*(ph?.58:.60),dd=[];let f=ph?W*.115:lim(W*.064,40,128);mePx.forEach((p,i)=>{p.style.width=an0+'px';p.style.left=(W-an0)/2+'px';p.style.fontSize=f+'px'});for(let i=0;i<20&&mePx.some(p=>p.offsetHeight>al0||p.scrollWidth>an0+1);i++){f*=.95;mePx.forEach(p=>p.style.fontSize=f+'px')}
 /* la última: mismas líneas y mismo hueco para la palabra que cambia, para que las dos casen al milímetro */
 {const q=mePy[3],A=meSp[3],B=[...q.querySelectorAll('span')];q.querySelectorAll('br').forEach(b=>b.remove());q.style.whiteSpace='nowrap';A.forEach((e,k)=>{if(k&&e.offsetTop>A[k-1].offsetTop+4)B[k].before(document.createElement('br'))});const w=B[B.length-1];w.style.cssText='display:inline-block;text-align:left;width:'+A[A.length-1].getBoundingClientRect().width+'px'}
 const R0=Math.min(H*.33,W*(ph?.42:.24));mePx.forEach((p,i)=>{const top=i*H+(H-p.offsetHeight)/2-H*.025;p.style.top=top+'px';const q=mePy[i],c=i<3;q.style.fontSize=(c?R0*(ph?.24:.23):f)+'px';q.style.width=(c?R0*1.52:an0)+'px';if(c)for(let g=R0*.42;g>R0*.2;g*=.96){q.style.fontSize=g+'px';if(q.offsetHeight<R0*1.12&&q.scrollWidth<=q.clientWidth)break}q.style.left=(c?(W-R0*1.52)/2:(W-an0)/2)+'px';q.style.top=(c?i*H+(H-q.offsetHeight)/2-H*.025:top)+'px';
  const k=p.querySelector('.g:last-child .pt'),w=k.parentNode,fz=f;let ox=0,oy=0;for(let e=k;e&&e!==p;e=e.offsetParent){ox+=e.offsetLeft;oy+=e.offsetTop}dd.push({x:(W-an0)/2+ox+k.offsetWidth/2,y:top+oy+k.offsetHeight*.5+fz*.31,r:fz*.075,wx:(W-an0)/2+w.offsetLeft+w.offsetWidth/2,wy:top+w.offsetTop+w.offsetHeight*.5})});meG0={dd,R0,f};
 const g=Math.max(10,W*.022),an=W/2-M.pad-g,yb=H-M.pad-(ph?112:122),R=(yb+M.pad)/(ph?7.4:5.3),cy=(yb+M.pad*.4)/2;meG={R,cy,yb,S:[[],[]],h:[[],[]],an};
 meW.forEach((l,i)=>{meU[i].style[i?'left':'right']=W/2+g+'px';l.forEach(e=>e.style.fontSize='100px');const w=l.map(e=>e.offsetWidth);l.forEach((e,j)=>{const S=Math.min(R*(ph?.98:1.12),an/w[j]*100);e.style.fontSize=S+'px';meG.S[i][j]=S;meG.h[i][j]=e.offsetHeight})});meG.b=Math.min(R*(ph?.52:.54),Math.min(...meG.S.flat())*.92);
 {const f0=(M.pad+(ph?34:0))/H*100,f1=yb/H*100;meU.forEach(u=>u.style.webkitMaskImage=u.style.maskImage=`linear-gradient(transparent ${f0.toFixed(1)}%,#000 ${(f0+(ph?16:20)).toFixed(1)}%,#000 ${(f1-(ph?16:20)).toFixed(1)}%,transparent ${f1.toFixed(1)}%)`)}
 for(const [i,p] of meF.entries()){p.style.width=an-(ph?0:W*.02)+'px';p.style[i?'left':'right']=M.pad+(ph?0:W*.006)+'px';fs(p,lim(an*(ph?.160:W<H?.145:.102),22,96))}
 meBn.style.bottom=M.pad+44+(ph?12:16)+'px'}
function mePinta(u,dt){const s=meO;me.style.opacity=s;
 /* 1 · el negro barre la foto */const ne=sua((u-.35)/.85),dc=M.ap?`inset(${((1-ne)*100).toFixed(2)}% 0 0 0)`:`inset(0 ${((1-ne)*100).toFixed(2)}% 0 0)`;meX.style.clipPath=dc;meX.style.visibility=ne>0?'visible':'hidden';papel.style.transform=M.ap?`translateY(${(-(M.pl.y-M.pad)*ne).toFixed(1)}px)`:'';
 /* las frases suben de una en una y se encienden palabra a palabra */let sc=0;for(let k=1;k<4;k++)sc+=sua((u-(ME0+k*MEL-.62))/.72);const fin=sua((u-(MED+5.05))/.95),yy0=-(sc+fin*.55)*H;meX.firstChild.style.transform=meY.firstChild.style.transform=`translateY(${yy0.toFixed(1)}px)`;
 const kk=lim(Math.floor((u-ME0+.3)/MEL),0,3);meSp.forEach((l,i)=>{const q=lim((u-(ME0+i*MEL-(i?.12:.25)))/1.35)*(l.length+1.5);l.forEach((e,j)=>{const o=.14+.86*lim((q-j)/1.5);if(e._o!==o){e._o=o;e.style.opacity=o.toFixed(3)}})});
 /* 2 · otros ojos: el punto final de la frase crece y es una lente; enseña lo que hay debajo y vuelve a ser el punto */
 const d=meG0.dd[kk],R0=meG0.R0,b0=ME0+kk*MEL,g0=sua((u-b0-1.28)/.42)*(1-sua((u-b0-2.38)/.36)),of=(u-b0-1.85),ult=kk===3,cx=ult?d.wx:W/2+of*W*.05,cy=(ult?d.wy:kk*H+H*.475-Math.sin(of*2.2)*H*.012);let lx=mix(d.x,cx,g0),ly=mix(d.y,cy,g0)+yy0,lr=mix(0,ult?R0*.80:R0,g0);
 const mv=!quieto&&u>1.3&&fin<=0&&performance.now()/1000-meR.t<1.6&&!meR.k?1:0;meR.w+=(mv-meR.w)*(1-Math.exp(-dt*6));if(meR.w>.002){if(meR.sx==null){meR.sx=lx;meR.sy=ly}meR.sx+=(meR.x-meR.sx)*(1-Math.exp(-dt*9));meR.sy+=(meR.y-meR.sy)*(1-Math.exp(-dt*9));lx=mix(lx,meR.sx,meR.w);ly=mix(ly,meR.sy,meR.w);lr=mix(lr,Math.max(lr,R0*.72),meR.w)}else meR.sx=null;
 meY.style.visibility=lr>.5&&fin<1?'visible':'hidden';meY.style.clipPath=`circle(${lr.toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px)`;$('volver').style.color=ne>.5?'#fff':'';
 /* la página baja y se parte: las dos mitades llegan desde abajo, una detrás de otra */
 u-=MED;const a=sua((u-5.05)/.95),b=sua((u-5.30)/.95);meS.style.visibility=a>0?'visible':'hidden';if(b>=1)meX.style.visibility=meY.style.visibility='hidden';if(a<=0){RU.w=0;meBn.style.opacity=0;meBn.style.pointerEvents='none';return}
 /* 3 · abrir: por la película o porque lo pulsan */
 const pe=Math.min(sua((u-9.45)/.55),1-sua((u-11.55)/.5))-Math.min(sua((u-12.15)/.55),1-sua((u-14.35)/.5)),ob=meQ==null?pe:meQ;meA+=(ob-meA)*(meQ==null&&Peli.on?1:1-Math.exp(-dt*7));if(Math.abs(ob-meA)<.002)meA=ob;const sx=W*(.5+.5*meA);
 meHl.style.clipPath=`inset(0 ${(W-sx).toFixed(1)}px 0 0)`;meHr.style.clipPath=`inset(0 0 0 ${sx.toFixed(1)}px)`;meHl.style.transform=`translateY(${((1-a)*100).toFixed(2)}%)`;meHr.style.transform=`translateY(${((1-b)*100).toFixed(2)}%)`;
 /* el rodillo: solo se para si se pulsa pausa (y nada está abierto a mano) */
 if(!RU.w){ruLanza();RU.w=1}const ab=ob>.5?1:ob<-.5?-1:0;if(a>.35&&!(Peli.par&&meQ==null))ruPaso(dt,ab);
 [0,1].forEach(i=>{const p=ruEn(i&&!ab?.10:0),dim=ab&&(i?ab<0:ab>0)?.6:1;meW[i].forEach((w,j)=>{let d=((p-j)%NP+NP)%NP;if(d>NP/2)d-=NP;const q=Math.abs(d),y=meG.cy+d*meG.R*.86+Math.sign(d)*Math.min(1,q)*meG.R*.14;if(q>5||y>meG.yb+meG.R*.2||y<-meG.R*.3){if(w._v!==0){w._v=0;w.style.visibility='hidden'}return}if(w._v!==1){w._v=1;w.style.visibility='inherit'}
  const f=Math.pow(lim(1-q),1.15),S=meG.S[i][j],e=mix(meG.b,S,f)/S;w.style.transform=`translateY(${(y-meG.h[i][j]/2).toFixed(1)}px) scale(${e.toFixed(4)})`;w.style.opacity=mix(.20*dim,1,f).toFixed(3)})});
 /* lo que pienso / lo que me dicen de LA PAREJA del centro, a mano; cambia con ella */
 {const n=ruN(),k=ab?n*2+(ab<0?1:0):-1,li=!RU.v&&RU.t>.35&&Math.abs(meA)>.6;if(k>=0&&li&&k!==RU.k){RU.k=k;RU.z=0}
  meF.forEach((p,i)=>{const ac=i?-1:1,mio=RU.k>=0&&RU.k%2===i;if(!mio){if(p._k!==''){p._k='';p.innerHTML=''}return}const t=ME_P[RU.k>>1][i?3:2],va=ab===ac&&RU.k===k&&li;if(va)RU.z=quieto?1:Math.min(1,RU.z+dt/(t.length*.034));const c=Math.round(RU.z*t.length),K=RU.k+':'+c;if(p._k!==K){p._k=K;p.innerHTML=t.slice(0,c)+`<i>${t.slice(c)}</i>`;p.style.top=meG.cy-p.offsetHeight/2+'px'}p._o=lim((p._o??1)+(va?dt/.12:-dt/.22));if(!va&&p._o<=0&&RU.k!==k)RU.z=0;p.style.opacity=p._o.toFixed(2)})}
 const e=sua((u-7.6)/.6);meBn.style.opacity=e;meBn.style.pointerEvents=e>.6?'auto':'none';meB.forEach((x,i)=>{const si=i?ob<-.5:ob>.5,no=i?ob>.5:ob<-.5,t=si?'Cerrar':i?'Lo que me dicen':'Lo que pienso';if(x.textContent!==t)x.textContent=t;x.style.opacity=no?.3:1});$('volver').style.color=a>.9?'#111':'#fff'}
const meAbre=d=>{const v=meQ==null?Math.round(meA):meQ;Peli.on=false;meQ=v===d?0:d};
meB.forEach((x,i)=>x.addEventListener('click',()=>meAbre(i?-1:1)));
meS.addEventListener('click',e=>{if(+meBn.style.opacity<.6)return;const v=meQ==null?Math.round(meA):meQ;meAbre(v||(e.clientX<W/2?1:-1))});
const guion1=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),t=[2.9,2.4,3.5,3.7];return[...[0,1,2,3].map(k=>{const b=ME0+k*MEL;return U([b+(k?-.05:-.1),k?1.5:1.5],[b+1.25,t[k]],[b+1.25,.35],[b+1.72,1.0],[b+2.34,2.0],[b+2.76,.7])}),U([MED+6.3,1.8],[MED+9.4,10.5]),U([MED+10.05,.7],[MED+11.5,10.6]),U([MED+12.1,.7],[MED+12.7,1.1],[MED+14.3,9.2]),U([MED+15.2,2.0])]};
/* un paso de reloj; true mientras esta página manda */
function mePaso(dt){if(sec!==1||C<R.fin){me.hidden=true;return false}
 if(hacia<0){if(meV<=0){me.hidden=true;return false}meO=Math.max(0,meO-dt/.35);me.style.opacity=meO;if(meO<=0){meV=0;meO=1;meP=0;meA=0;meQ=null;me.scrollTop=0;me.hidden=true;papel.style.transform='';$('volver').style.color='';return false}return true}
 me.hidden=false;if(meV===0){me.scrollTop=0;meP=0;meA=0;meQ=null;RU.w=0;meMedir();peInicia(me,guion1());me.focus({preventScroll:true})}meV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);meP+=(o-meP)*k;if(Math.abs(o-meP)<.0008)meP=o;mePinta(meP,dt);return true}
window.ggRu=()=>[ruEn(0),RU.v,ME_P[ruN()][0]];
window.ggMe=(u,ab=null,j=0)=>{ggSec(1,R.fin);hacia=1;me.hidden=false;meMedir();meV=9;peInicia(me,guion1());Peli.on=false;meQ=ab;meA=ab||0;RU.w=1;RU.v=0;RU.p=RU.a=RU.b=j;RU.t=1.1;RU.ab=ab||0;RU.k=-1;Peli.par=true;meP=u;me.scrollTop=u*H*MU;mePinta(u,0);pePaso(0);for(let i=0;i<3;i++)mePinta(u,.2);if(ab)for(let i=0;i<30;i++)mePinta(u,.1)};
