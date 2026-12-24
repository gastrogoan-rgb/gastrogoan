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
const ME_P=[['Curiosidad','Costumbre'],['Preguntas','Respuestas'],['Disciplina','Excusas'],['Foco','Ruido'],['Riesgo','Comodidad'],['Constancia','Suerte'],['Personalidad','Apariencia']];
const ME_F=['Nunca me conformé con lo establecido. Siempre pregunté por qué.','Lo fácil era encajar. Preferí equivocarme y volver a construir.'];
const meHtml=t=>{let n=0;return t.split(/([* ])/).map(x=>x==='*'?(n=1-n,''):x===' '?' ':x?`<span${n?' class="g"':''}>${/\.$/.test(x)?x.slice(0,-1)+'<i class="pt">.</i>':x}</span>`:'').join('')};
const meY=$('meY');meX.innerHTML='<div>'+ME_T.map(t=>`<p>${meHtml(t[0])}</p>`).join('')+'</div>';meY.innerHTML='<div>'+ME_T.map((t,i)=>`<p${i===3?'':' class="c"'}>${meHtml(t[1])}</p>`).join('')+'</div>';
const mePx=[...meX.querySelectorAll('p')],mePy=[...meY.querySelectorAll('p')],meSp=mePx.map(p=>[...p.querySelectorAll('span')]),ME0=1.2,MEL=3.4,MED=9.75;
/* el ratón también mira: la lente lo sigue mientras se mueve */
const meR={x:0,y:0,t:-9,w:0};me.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){meR.x=e.clientX;meR.y=e.clientY;meR.t=performance.now()/1000}});
[0,1].forEach(s=>{const h=s?meHr:meHl;h.innerHTML=`<ul>${ME_P.map(p=>`<li><span>${p[s]}</span></li>`).join('')}</ul><p class="man"></p>`});
const meU=[meHl,meHr].map(h=>h.querySelector('ul')),meW=meU.map(u=>[...u.querySelectorAll('span')]),meF=[meHl,meHr].map(h=>h.querySelector('.man'));
let meV=0,meO=1,meP=-9,meA=0,meQ=null,meZ=[0,0],meG={},meG0={dd:[]};
const meSuelta=()=>{meQ=null};
function meMedir(){const ph=W<700;me.style.setProperty('--alto',H+'px');meL.style.height=H*(1+MT*MU)+'px';
 /* cada frase, lo más grande que quepa; todas centradas en su pantalla */
 const an0=W-2*M.pad-(ph?0:W*.10),al0=H*(ph?.58:.60),dd=[];let f=ph?W*.115:lim(W*.064,40,128);mePx.forEach((p,i)=>{p.style.width=an0+'px';p.style.left=(W-an0)/2+'px';p.style.fontSize=f+'px'});for(let i=0;i<20&&mePx.some(p=>p.offsetHeight>al0||p.scrollWidth>an0+1);i++){f*=.95;mePx.forEach(p=>p.style.fontSize=f+'px')}
 /* la última: mismas líneas y mismo hueco para la palabra que cambia, para que las dos casen al milímetro */
 {const q=mePy[3],A=meSp[3],B=[...q.querySelectorAll('span')];q.querySelectorAll('br').forEach(b=>b.remove());q.style.whiteSpace='nowrap';A.forEach((e,k)=>{if(k&&e.offsetTop>A[k-1].offsetTop+4)B[k].before(document.createElement('br'))});const w=B[B.length-1];w.style.cssText='display:inline-block;text-align:left;width:'+A[A.length-1].getBoundingClientRect().width+'px'}
 const R0=Math.min(H*.33,W*(ph?.42:.24));mePx.forEach((p,i)=>{const top=i*H+(H-p.offsetHeight)/2-H*.025;p.style.top=top+'px';const q=mePy[i],c=i<3;q.style.fontSize=(c?R0*(ph?.24:.23):f)+'px';q.style.width=(c?R0*1.52:an0)+'px';if(c)for(let g=R0*.42;g>R0*.2;g*=.96){q.style.fontSize=g+'px';if(q.offsetHeight<R0*1.12&&q.scrollWidth<=q.clientWidth)break}q.style.left=(c?(W-R0*1.52)/2:(W-an0)/2)+'px';q.style.top=(c?i*H+(H-q.offsetHeight)/2-H*.025:top)+'px';
  const k=p.querySelector('.g:last-child .pt'),w=k.parentNode,fz=f;let ox=0,oy=0;for(let e=k;e&&e!==p;e=e.offsetParent){ox+=e.offsetLeft;oy+=e.offsetTop}dd.push({x:(W-an0)/2+ox+k.offsetWidth/2,y:top+oy+k.offsetHeight*.5+fz*.31,r:fz*.075,wx:(W-an0)/2+w.offsetLeft+w.offsetWidth/2,wy:top+w.offsetTop+w.offsetHeight*.5})});meG0={dd,R0,f};
 const g=Math.max(10,W*.027),an=W/2-M.pad-g;fs(meU[0].parentNode,100);fs(meU[1].parentNode,100);const mx=Math.max(...meW.flat().map(s=>s.offsetWidth)),top=H*(ph?.12:.105),t=Math.min((H-M.pad-(ph?124:134)-top)/ME_P.length/(ph?1.5:1.2),H*(ph?.072:.108),an/mx*100);for(const h of[meHl,meHr])fs(h,t);meG={t,r:t*(ph?1.5:1.2),g};meU[0].style.right=W/2+g+'px';meU[1].style.left=W/2+g+'px';
 for(const [i,p] of meF.entries()){p.style.width=an-(ph?0:W*.03)+'px';p.style[i?'left':'right']=M.pad+(ph?0:W*.012)+'px';fs(p,ph?27:lim(W*.040,34,84))}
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
 u-=MED;const a=sua((u-5.05)/.95),b=sua((u-5.30)/.95);meS.style.visibility=a>0?'visible':'hidden';if(b>=1)meX.style.visibility=meY.style.visibility='hidden';if(a<=0){meBn.style.opacity=0;meBn.style.pointerEvents='none';return}
 /* 3 · abrir: por la película o porque lo pulsan */
 const pe=Math.min(sua((u-9.45)/.55),1-sua((u-11.55)/.5))-Math.min(sua((u-12.15)/.55),1-sua((u-14.35)/.5)),ob=meQ==null?pe:meQ;meA+=(ob-meA)*(meQ==null&&Peli.on?1:1-Math.exp(-dt*7));if(Math.abs(ob-meA)<.002)meA=ob;const sx=W*(.5+.5*meA);
 meHl.style.clipPath=`inset(0 ${(W-sx).toFixed(1)}px 0 0)`;meHr.style.clipPath=`inset(0 0 0 ${sx.toFixed(1)}px)`;meHl.style.transform=`translateY(${((1-a)*100).toFixed(2)}%)`;meHr.style.transform=`translateY(${((1-b)*100).toFixed(2)}%)`;
 const L=ME_P.length,y0=H*(W<700?.12:.105),yy=y0+Math.max(0,(H-M.pad-(W<700?124:134)-y0-L*meG.r)/2);meU.forEach((l,i)=>{l.style.transform=`translateY(${yy.toFixed(1)}px)`;meW[i].forEach((w,j)=>{const e=sua((u-5.75-j*.26-i*.10)/.55);w.style.transform=e>=1?'':`translateX(${(i?-1:1)*(1-e)*104}%)`})});
 meF.forEach((p,i)=>{const ab=i?-meA:meA,ob=ab>.6;meZ[i]=quieto?(ob?1:0):lim(meZ[i]+(ob?dt/1.7:-dt/.35));const t=ME_F[i],k=Math.floor(meZ[i]*t.length);if(p._k!==k){p._k=k;p.innerHTML=t.slice(0,k)+`<i>${t.slice(k)}</i>`}p.style.top=(H-p.offsetHeight)/2-H*.03+'px'});
 const e=sua((u-7.6)/.6);meBn.style.opacity=e;meBn.style.pointerEvents=e>.6?'auto':'none';meB.forEach((x,i)=>{const si=i?ob<-.5:ob>.5,no=i?ob>.5:ob<-.5,t=si?'Cerrar':'Abrir';if(x.textContent!==t)x.textContent=t;x.style.opacity=no?.3:1});$('volver').style.color=a>.9?'#111':'#fff'}
const meAbre=d=>{const v=meQ==null?Math.round(meA):meQ;Peli.on=false;meQ=v===d?0:d};
meB.forEach((x,i)=>x.addEventListener('click',()=>meAbre(i?-1:1)));
meS.addEventListener('click',e=>{if(+meBn.style.opacity<.6)return;const v=meQ==null?Math.round(meA):meQ;meAbre(v||(e.clientX<W/2?1:-1))});
const guion1=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),t=[2.9,2.4,3.5,3.7];return[...[0,1,2,3].map(k=>{const b=ME0+k*MEL;return U([b+(k?-.05:-.1),k?1.5:1.5],[b+1.25,t[k]],[b+1.25,.35],[b+1.72,1.0],[b+2.34,2.0],[b+2.76,.7])}),U([MED+8.3,5.4],[MED+9.4,1.4],[MED+9.4,.6]),U([MED+10.6,1.3],[MED+10.6,3.0]),U([MED+13.2,2.4],[MED+13.2,3.0]),U([MED+15.2,1.6])]};
/* un paso de reloj; true mientras esta página manda */
function mePaso(dt){if(sec!==1||C<R.fin){me.hidden=true;return false}
 if(hacia<0){if(meV<=0){me.hidden=true;return false}meO=Math.max(0,meO-dt/.35);me.style.opacity=meO;if(meO<=0){meV=0;meO=1;meP=0;meA=0;meQ=null;me.scrollTop=0;me.hidden=true;papel.style.transform='';$('volver').style.color='';return false}return true}
 me.hidden=false;if(meV===0){me.scrollTop=0;meP=0;meA=0;meQ=null;meMedir();peInicia(me,guion1());me.focus({preventScroll:true})}meV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);meP+=(o-meP)*k;if(Math.abs(o-meP)<.0008)meP=o;mePinta(meP,dt);return true}
window.ggMe=(u,ab=null)=>{ggSec(1,R.fin);hacia=1;me.hidden=false;meMedir();meV=9;peInicia(me,guion1());Peli.on=false;meQ=ab;meA=ab||0;meZ=[ab>0?1:0,ab<0?1:0];meP=u;me.scrollTop=u*H*MU;mePinta(u,0);pePaso(0);{const v=u-MED;if(ab==null&&v>9.9&&v<11.5)meZ[0]=1;if(ab==null&&v>12.6&&v<14.3)meZ[1]=1}mePinta(u,9)};
