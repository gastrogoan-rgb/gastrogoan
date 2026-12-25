/* ══ LE PETIT COMITÉ ══ Empieza con una invitación para ti y acaba con la tuya. Referencias del dueño (25/12): pier88coast.com (el plato que gira y cambia de texto, las fotos que le pasan alrededor, la copa entre las letras)
   y letzkola.lu (un solo objeto lleva toda la historia; cada servicio, su color a pantalla completa). Aquí todo es función de u (pantallas), como en el resto: se puede ir atrás y adelante.
   1 el sobre · 2 el plato y lo que somos · 3 los tres servicios (lpc2) · 4 cómo funciona (lpc2) · 5 celebremos (lpc2) · 6 los ocho menús (lpc3) · 7 ahora invitas tú (lpc3)
   Va dentro de su propia función para no chocar con nada. Lo que comparte cada parte está en el objeto Q. */
const lpc=(()=>{const T={{LPC_TXT}},lp=$('lp'),lo=lp.firstElementChild,fi=lo.firstElementChild,Q={};
const I={sobre:'{{LQ_SOBRE}}',dentro:'{{LQ_DENTRO}}',delantero:'{{LQ_DELANTERO}}',solapa:'{{LQ_SOLAPA}}',llama:'{{LQ_LLAMA}}','m-tartar':'{{LQ_M-TARTAR}}','m-arroz':'{{LQ_M-ARROZ}}','m-brasa':'{{LQ_M-BRASA}}','m-boda':'{{LQ_M-BODA}}','m-vinos':'{{LQ_M-VINOS}}','m-quesos':'{{LQ_M-QUESOS}}','m-semana':'{{LQ_M-SEMANA}}','m-dia':'{{LQ_M-DIA}}',lacre:'{{LQ_LACRE}}',plato:'{{LQ_PLATO}}',vela:'{{LQ_VELA}}',copa:'{{LQ_COPA}}',cazo:'{{LQ_CAZO}}',pescado:'{{PA_PLATO5}}',tostada:'{{PA_PLATO7}}',tarta:'{{PA_PLATO8}}',huevos:'{{PA_PLATO3}}',flores:'{{PA_PLATO1}}',tenedor:'{{PA_TENEDOR}}'};
const el=(p,c='',h='',t='div')=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;p.append(e);return e},im=(p,k,c='')=>{const e=el(p,c,'','img');e.alt='';e.decoding='async';e.dataset.k=k;return e};
/* poner: posición, escala, giro y opacidad, sin tocar lo que no cambia */
const po=(e,x,y,s=1,r=0,o=1,mas='')=>{const k=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})${mas}`;if(e._k!==k){e._k=k;e.style.transform=k}ve(e,o)},ve=(e,o)=>{o=o<.004?0:o>.996?1:+o.toFixed(3);if(e._o!==o){e._o=o;e.style.opacity=o;e.style.visibility=o?'visible':'hidden'}},cl=(e,c)=>{if(e._c!==c){e._c=c;e.style.clipPath=c}},tx=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}};
/* a pluma: se escribe de izquierda a derecha, con la inclinación de la mano */
const pl=(e,k)=>{k=lim(k);const a=k>=1?'':`polygon(-6% -60%,${(k*122-8).toFixed(1)}% -60%,${(k*122-22).toFixed(1)}% 160%,-6% 160%)`;cl(e,k<=0?'polygon(0 0,0 0,0 0)':a);ve(e,k>0?1:0)};
const S=(a,d,u)=>sua((u-a)/d),V=(a,d,u)=>{const t=lim((u-a)/d);return 1-Math.pow(1-t,4)},N=(a,d,u)=>{const t=lim((u-a)/d);return t*t*t};
Object.assign(Q,{T,lp,fi,I,el,im,po,ve,cl,tx,pl,S,V,N});
/* ── momentos ── */
const A=Q.A={a:0,b:1.10,c:2.05,d:3.55};A.v=.86;A.e=A.d+.95+4*A.v;
/* ── 1 · el sobre ── */
const mt=el(fi,'lp-man'),s1=el(fi,'lp-c'),so=el(s1,'lp-so'),sO=el(so,'lp-so2'),sA=el(so,'lp-sa'),aS=im(sA,'dentro'),sF=el(so,'lp-sf'),aF=im(sF,'dentro'),ta=el(so,'lp-ta'),sD=im(so,'delantero'),sP=im(so,'solapa','lp-sp'),sB=im(so,'sobre'),pa1=el(so,'lp-pl',T.s1.para),la=[el(so,'lp-la'),el(so,'lp-la')];la.forEach(e=>{im(e,'lacre');el(e,'lp-mo','LPC','span')});
const to=el(s1,'nota lp-to',`<div></div>${$('paNo').querySelector('svg').outerHTML}`),bo=el(s1,'lp-bo','','button');bo.type='button';bo.setAttribute('aria-label',T.s1.toca);
const c1=el(ta,'lp-pl',T.s1.inv),c2=el(ta,'lp-h','','h2'),c3=el(ta,'lp-h'),c4=el(ta,'lp-q',T.s1.que);
/* ── 2 · el plato de la casa ── */
const s2=el(fi,'lp-c'),a2=el(s2,'lp-h','','h3'),fl=['flores','pescado','tostada','tarta','huevos'].map((k,i)=>im(s2,k,'lp-fl')),plt=el(s2,'lp-plt'),pI=im(plt,'plato'),aro=el(plt,'lp-aro'),ce=el(s2,'lp-ce'),vs=T.s2.V.map(([t,m,p])=>{const e=el(ce,'lp-v');return{e,h:el(e,'lp-h','','h3'),m:el(e,'lp-pl',m),p:el(e,'lp-p',p),t}}),ra=el(ce,'lp-ra','<i></i>');
Q.plt=plt;Q.pI=pI;Q.aro=aro;Q.ce=ce;
const li2=(id,d,t)=>`<svg viewBox="0 0 1000 1000" aria-hidden="true"><path id="${id}" d="M500,${500-d}a${d},${d} 0 1 1 -.1,0" fill="none"/><text><textPath href="#${id}" textLength="${(2*Math.PI*d).toFixed(0)}" lengthAdjust="spacing">${t}</textPath></text></svg>`;aro.innerHTML=li2('lpAr',366,T.s2.aro.repeat(1));
let car=false;const carga=()=>{if(car)return;car=true;fi.querySelectorAll('img[data-k]').forEach(e=>{const s=I[e.dataset.k];if(s)e.src=s})};
/* lino: urdimbre y trama, dibujado una vez */
function lino(){const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.fillStyle='#f3efe7';x.fillRect(0,0,480,480);for(let v=0;v<2;v++)for(let i=0;i<240;i++){const p=i*2,g=azar(i*7+v*331);x.strokeStyle=g>.5?`rgba(255,255,255,${(g*.22).toFixed(2)})`:`rgba(120,100,70,${((1-g)*.055).toFixed(3)})`;x.lineWidth=.7+azar(i+v*9)*1.1;x.beginPath();for(let k=0;k<=12;k++){const q=k*40,w=Math.sin((k%12)/12*6.2832+i)*.8;v?x.lineTo(p+w,q):x.lineTo(q,p+w)}x.stroke()}return`url(${c.toDataURL('image/png')})`}
/* ── medidas ── */
const mide=Q.mide=[];let G=Q.G={};
function medir(){const m=W<H*1.05,ph=W<700,baj=!m&&H<480,pie=M.pad+44;lp.classList.toggle('ver',m);lp.classList.toggle('baj',baj);lp.style.setProperty('--alto',H+'px');lo.style.height=H*(1+A.z*MU)+'px';if(!mt._l){mt._l=1;mt.style.backgroundImage=lino()}Object.assign(G,{m,ph,baj,pie,an:W-2*M.pad});
 /* el sobre: cuerpo de 1200×650; la solapa abierta, 330 más arriba; cerrada, 409 hacia abajo */{const w=m?Math.min(W*.90,H*.62):Math.min(W*.48,H*.90),k=w/1200,h=650*k,f=330*k;Object.assign(G,{sw:w,sh:h,sf:f});so.style.width=w+'px';so.style.height=h+'px';for(const i of[aS,aF]){i.style.width=w+'px';i.style.top='0px'}
  sA.style.cssText+=`;left:0;top:0;width:${w}px;height:${h}px`;aS.style.transform=`translateY(${-f}px)`;sF.style.cssText+=`;left:0;top:${-f}px;width:${w}px;height:${f+1}px`;for(const i of[sD,sB])i.style.cssText+=`;left:0;top:0;width:${w}px;height:${h}px`;sP.style.cssText+=`;left:0;top:0;width:${w}px;height:${409*k}px`;
  G.lw=w*.175;la.forEach(e=>{e.style.width=e.style.height=G.lw+'px';e.style.fontSize=G.lw*.25+'px'});pa1.style.fontSize=w*.098+'px';G.pw=pa1.offsetWidth;
  const tw=w*.90,th=h*.92;ta.style.width=tw+'px';ta.style.height=th+'px';G.tw=tw;G.th=th;G.ts=m?Math.min(W*.92/tw,H*.60/th):Math.min(W*.70/tw,H*.80/th);
  c1.style.fontSize=tw*.125+'px';paArma(c2,T.s1.ti,tw*.90,th*.30,tw*.135,8);paArma(c3,T.s1.su,tw*.90,th*.14,tw*.052,6);c4.style.fontSize=Math.max(tw*.034,12/G.ts)+'px';bo.style.cssText=`left:${W/2-w/2}px;top:${H/2-h/2}px;width:${w}px;height:${h}px`;const nf=ph?lim(W*.064,20,34):lim(W*.026,18,50);to.style.fontSize=nf+'px';tecla(to.firstChild,T.s1.toca,99)}
 /* el plato */{const D=G.D=m?Math.min(W*1.16,H*.66):Math.min(H*.86,W*.56);plt.style.width=plt.style.height=D+'px';G.px=W/2;G.py=m?H*.50:(H-pie*.3)/2;aro.style.fontSize=D*.0001+'px';const ci=D*.60,cw=ci*.88;ce.style.width=cw+'px';ce.style.height=ci*.72+'px';let f=D*.098;for(let v=0;v<2;v++)for(const q of vs)f=Math.min(f,paArma(q.h,q.t,cw,D*.13,f,14));for(const q of vs){q.m.style.fontSize=D*.066+'px';q.p.style.fontSize=lim(D*.0265,13,24)+'px'}
  a2.style.left=M.pad+'px';paArma(a2,T.s2.a,m?G.an:W*.61,H*.34,m?W*.118:Math.min(W*.074,H*.135),20);a2.style.top=(H-a2.offsetHeight)*.46+'px';G.fl=m?[[.10,.30,0],[.92,.34,1.1],[.06,.32,2.0],[.95,.30,2.9],[.12,.30,3.7]]:[[.10,.20,0],[.90,.24,.7],[.13,.22,1.7],[.87,.19,2.4],[.10,.21,3.3]];fl.forEach((e,i)=>{e._w=(m?W*1.15:W)*G.fl[i][1]*(m?1:.92);e.style.width=e.style.height=e._w+'px'})}
 for(const f of mide)f(G)}
/* ── pintar ── */
const pinta=Q.pinta=[];let ti=0;
function p1(u){const{sw:w,sh:h,sf:f}=G,on=u<A.d+.75;ve(s1,on?1:0);if(!on)return;const ll=V(-.02,.42,u+.02),ro=S(A.b,.16,u),ab=S(A.b+.12,.40,u),sa=V(A.b+.42,.50,u),gr=S(A.b+.78,.62,u),va=N(A.d-.18,.44,u);
 /* llega, se posa; al abrirse baja un poco para dejar salir la tarjeta */const sx=W/2,sy=H*(G.m?.47:.47)+(1-ll)*H*.9+ab*f*.50+gr*H*.80+va*H*.3,rr=-2.2+(1-ll)*11;po(so,sx-w/2,sy-h/2,1,rr*(1-ab),1);po(sO,0,h*.03,1,0,1);
 /* la solapa: baja la de la foto cerrada, sube la de la abierta */const c=Math.cos(ab*Math.PI);ve(sB,1-S(A.b+.10,.07,u));ve(sP,c>.02?1:0);if(c>.02){sP.style.transform=`scaleY(${c.toFixed(4)})`;sP.style.filter=ab>0?`brightness(${(.70+.30*c).toFixed(3)})`:''}ve(sF,c<-.02?1:0);if(c<-.02){sF.style.transform=`scaleY(${(-c).toFixed(4)})`;sF.style.filter=c>-.98?`brightness(${(.55-.45*c).toFixed(3)})`:''}ve(sA,ab>0?1:0);ve(sD,ab>0?1:0);
 /* el lacre se parte en dos */la.forEach((e,i)=>{const d=i?1:-1;cl(e,ro>0?(i?'polygon(52% 0,47% 22%,55% 41%,46% 60%,53% 80%,48% 100%,100% 100%,100% 0)':'polygon(52% 0,47% 22%,55% 41%,46% 60%,53% 80%,48% 100%,0 100%,0 0)'):i?'':'polygon(0 0,0 0,0 0)');const q=N(A.b+.06,.40,u);po(e,w/2-G.lw/2+d*ro*w*.012+d*q*w*.16,h*.615-G.lw*.60+q*H*.95,1,d*(ro*3+q*70),1)});
 pl(pa1,(u-.42)/.28);po(pa1,(w-G.pw)/2,h*.785,1,0,pa1._o);
 /* la tarjeta sale del sobre y viene hacia ti */const k=mix(1,G.ts,gr),x0=(w-G.tw)/2,y0=mix(h*.05,-h*1.02,sa),yf=(H-G.pie*.6)/2-(sy-h/2)-G.th/2;ta.style.zIndex=gr>.02||sa>.985?6:'';po(ta,x0,mix(y0,yf,gr)-va*H*1.25,k,-1.2*(1-gr)*sa+va*7,ab>.3?1:0);
 pl(c1,(u-A.c+.02)/.34);meLin(c2,lim((u-A.c-.22)/.40),0);meLin(c3,lim((u-A.c-.46)/.36),0);ve(c4,S(A.c+.66,.24,u));
 const t=u-.72,q=t>0&&u<A.b?1:0;ve(to,q);if(q){tecla(to.firstChild,T.s1.toca,quieto?99:Math.floor(t/.16*8));flecha(to,sua((t-.12)/.16));po(to,sx+w*(G.m?.10:.14),sy+h*(G.m?.10:.13),1,-3,1)}bo.style.display=u<A.b?'':'none'}
function p2(u){const D=G.D,e=A.d+.35,on=u>A.d-.05&&u<A.e+.5;ve(s2,on?1:0);if(!on)return;meLin(a2,lim((u-A.d-.18)/.38),lim((u-A.d-.80)/.22));
 const su=V(A.d+.16,.66,u),kc=S(A.d+.76,.50,u),g=(u-e)*52,X=mix(G.m?W*.60:W*.885,G.px,kc),Y=mix(G.m?H*.93:H*.60,G.py,kc)+(1-su)*H*1.05;po(plt,X-D/2,Y-D/2,mix(G.m?.86:.76,1,kc),0,su>0?1:0);pI.style.transform=`rotate(${(g*.6).toFixed(2)}deg)`;aro.style.transform=`rotate(${g.toFixed(2)}deg)`;
 const w=ce.offsetWidth||0;po(ce,X-parseFloat(ce.style.width)/2,Y-parseFloat(ce.style.height)/2,1,0,su>0?1-S(A.e-.02,.16,u):0);
 vs.forEach((q,i)=>{const a=A.d+.98+i*A.v,b=a+A.v-.16,s=lim((u-b)/.14);meLin(q.h,lim((u-a)/.30),s);pl(q.m,(u-a-.16)/.26);if(s>0)ve(q.m,1-s);ve(q.p,S(a+.24,.18,u)*(1-s));ve(q.e,u>a-.02&&s<1?1:0)});
 {const k=lim((u-A.d-.98)/(4*A.v));ra.firstChild.style.transform=`scaleX(${k.toFixed(3)})`;ve(ra,S(A.d+1.14,.16,u))}
 fl.forEach((q,i)=>{const[x,,d]=G.fl[i],t=(u-A.d-.85-d*.86)/1.62,y=mix(1.32,-.36,t);po(q,x*W-q._w/2,y*H-q._w/2,1,(i%2?-1:1)*(14-t*46),t>0&&t<1?1:0)})}
pinta.push(p1,p2);
