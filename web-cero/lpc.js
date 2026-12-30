/* ══ LE PETIT COMITÉ ══ Guion del dueño (30/12, 2.ª vuelta): quién es y qué es · los tres formatos · para qué ocasión · dónde · cómo funciona, en un chat · el catálogo, que se toca · reservar.
   Es una película de verdad: vídeo a toda pantalla, una idea por plano y un corte distinto en cada paso.
   Aquí todo es función de u (pantallas), como en el resto: se puede ir atrás y adelante. Los vídeos corren solos mientras su plano está a la vista.
   lpc.js: planos y presentación · lpc2.js: formatos, ocasiones y dónde · lpc4.js: cómo funciona · lpc3.js: catálogo y reserva · lpc9.js: entrar y salir. Lo compartido, en Q; los momentos, en A. */
const lpc=(()=>{const T={{LPC_TXT}},lp=$('lp'),lo=lp.firstElementChild,fi=lo.firstElementChild,Q={};
const I={{LPC_IMG}};
const el=(p,c='',h='',t='div')=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;p.append(e);return e},IM=[],im=(p,k,c='')=>{const e=el(p,c,'','img');e.alt='';e.decoding='async';e.dataset.k=k;IM.push(e);return e};
/* poner: posición, escala, giro y opacidad, sin tocar lo que no cambia */
const po=(e,x,y,s=1,r=0,o=1)=>{const k=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;if(e._k!==k){e._k=k;e.style.transform=k}ve(e,o)},ve=(e,o)=>{o=o<.004?0:o>.996?1:+o.toFixed(3);if(e._o!==o){e._o=o;e.style.opacity=o;e.style.visibility=o?'visible':'hidden';/* una pantalla escondida no recibe toques, aunque lo de dentro se crea visible */if(e.classList.contains('lp-c'))e.inert=!o}},cl=(e,c)=>{if(e._c!==c){e._c=c;e.style.clipPath=c}},tx=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}};
const S=(a,d,u)=>sua((u-a)/d),V=(a,d,u)=>{const t=lim((u-a)/d);return 1-Math.pow(1-t,4)},N=(a,d,u)=>{const t=lim((u-a)/d);return t*t*t},/* de cine: arranca despacio, corre y se posa */X=(a,d,u)=>{const t=lim((u-a)/d);return t<.5?16*t**5:1-Math.pow(-2*t+2,5)/2};
const px=v=>(v>.05||v<-.05?v.toFixed(1):0)+'px',tapa=(e,a,d,b,i,r)=>cl(e,a<=.05&&d<=.05&&b<=.05&&i<=.05?'':`inset(${px(a)} ${px(d)} ${px(b)} ${px(i)}${r>.05?' round '+px(r):''})`);
/* ── un plano ── la foto del primer cuadro y, encima, el vídeo en cuanto puede correr (los sitios son solo foto). q: por dónde se recorta (0-1). Si no hay vídeo (ahorro de batería, poco movimiento), queda la foto */
const VI=[],vert=()=>W<H*.8;function plano(p,k,q=.5,re=false){const e=el(p,'lp-v'),d=el(e,'lp-vi'),f=el(d,'','','img'),v=el(d,'','','video');f.alt='';/* a tiempo: si no, el primer fotograma sale en negro */f.decoding='sync';v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('disableremoteplayback','');v.preload='none';v.tabIndex=-1;v.setAttribute('aria-hidden','true');v.addEventListener('playing',()=>v.classList.add('va'));f.style.objectPosition=v.style.objectPosition=q*100+'% 50%';const o={e,d,f,v,k,re,on:false};VI.push(o);return o}
/* pedir solo lo que toca: la foto al entrar en el apartado, el vídeo un poco antes de su plano */
const foto=o=>{const m=vert();if(o.fm===m)return;o.fm=m;o.f.src=I[o.k+(m?'-mo':'')].f},pide=o=>{if(quieto)return;const m=vert();if(o.vm===m)return;o.vm=m;const c=I[o.k+(m?'-mo':'')];if(!c.v)return;o.v.classList.remove('va');o.v.src=o.v.canPlayType('video/mp4; codecs="avc1.640028"')?c.v:I[o.k].w;o.v.preload='auto'};
const rueda=(o,on,u,a)=>{if(u>a-1.1&&u<a+3)pide(o);ve(o.e,on?1:0);if(on===o.on)return;o.on=on;if(on){pide(o);if(o.re)try{o.v.currentTime=0}catch(e){}if(o.v.src)o.v.play().catch(()=>{})}else o.v.pause()};
Object.assign(Q,{T,lp,fi,I,el,im,po,ve,cl,tx,S,V,N,X,VI});
/* ── momentos ── */
const A=Q.A={a:0};A.e=.62;A.b=1.62;A.s=A.b+1.22;
let car=false;const carga=()=>{if(car)return;car=true;VI.forEach(foto);IM.forEach(e=>{const s=I[e.dataset.k];if(s)e.src=s})};
/* ── medidas ── */
const mide=Q.mide=[],G=Q.G={};
/* un texto sobre un plano: título y línea, abajo a la izquierda (o donde se diga), con su propia sombra de lectura */
const texto=(p,c='')=>{const e=el(p,'lp-t '+c);return{e,h:el(e,'lp-h','','h3'),p:el(e,'lp-p','','p')}};
const compon=(t,ti,su,an,al,f,min=20,fp=G.fp)=>{t.e.style.width=an+'px';t.p.innerHTML=su;t.p.style.display=su?'':'none';t.p.style.fontSize=fp+'px';paArma(t.h,ti,an,al,f,min);t.w=an;t.a=t.e.offsetHeight};
/* entra línea a línea y sale igual */const dice=(t,u,a,b,x,y)=>{const e=lim((u-a)/.34),s=lim((u-b)/.18);const on=e>0&&s<1;ve(t.e,on?1:0);if(!on)return;po(t.e,x,y,1,0,1);meLin(t.h,e,s);const o=S(a+.20,.18,u)*(1-S(b,.12,u));ve(t.p,o);if(t.g)ve(t.g,S(a+.30,.18,u)*(1-S(b,.12,u)))};
/* una línea suelta, con las mismas maneras */const linea=(h,u,a,b,x,y)=>{meLin(h,lim((u-a)/.30),lim((u-b)/.16));if(h._e)po(h,x,y,1,0,1)};
function medir(){const m=W<H*1.05,ph=W<700&&m,baj=!m&&H<480,pie=M.pad+44;lp.classList.toggle('ver',m);lp.classList.toggle('baj',baj);lp.style.setProperty('--alto',H+'px');lo.style.height=H*(1+A.z*MU)+'px';VI.forEach(o=>{if(car)foto(o)});
 Object.assign(G,{m,ph,baj,mini:baj&&H<380,pie,x:M.pad+(m?0:W*.018),an:W-2*M.pad,/* hasta dónde baja lo escrito: por encima de los mandos */yb:m?H-pie-M.pad-H*.022:H-Math.max(pie+M.pad*.6,H*.085),fp:lim(m?W*.044:Math.min(W*.0162,H*.030),14,34)});
 for(const f of mide)f(G)}
/* ── 1 · quién es y qué es ── el pase con su nombre; suben cinco mesas distintas y se lee «Una mesa, muchas historias»; y la flor que se posa, que cuenta qué es */
const FO5=['o-dos','o-cata','o-cumple','o-empresa','o-boda'],OP5=[[52,30],[46,40],[50,40],[62,40],[50,60]];
const s1=el(fi,'lp-c lp-os'),v1=plano(s1,'plato',.44),hi1=FO5.map((k,i)=>{const e=el(s1,'lp-hi'),f=im(e,k);f.style.objectPosition=OP5[i][0]+'% '+OP5[i][1]+'%';return{e,f}}),so1=[el(s1,'lp-so')],v2=plano(s1,'flor',.47,true);so1.push(el(s1,'lp-so fa'));const t1=[texto(s1,'gr'),texto(s1)],e1=T.s1.es.map(()=>el(s1,'lp-h','','h3'));
mide.push(G=>{const{m,baj,an}=G;compon(t1[0],T.s1.ti,'',m?an:W*.90,H*(m?.40:.46),m?W*.205:Math.min(W*.150,H*(baj?.27:.30)),36);const f=m?W*.088:Math.min(W*.050,H*.092);T.s1.es.forEach((t,i)=>{paArma(e1[i],t,m?an:W*.6,H*.2,f,20);e1[i].style.width='max-content'});G.f1=e1[0].offsetWidth+f*.26;G.h1=e1[0].offsetHeight;/* en el ordenador, las dos en un renglón */G.a1=m?G.h1*2:G.h1;
 hi1.forEach((h,i)=>{const n=5,a=m?H/n:W/n;h.e.style.cssText+=m?`;left:0;top:${a*i}px;width:${W}px;height:${a+1}px`:`;left:${a*i}px;top:0;width:${a+1}px;height:${H}px`});
 compon(t1[1],T.s1.P[0],T.s1.P[1],m?an:W*.66,H*(m?.24:.40),m?W*.135:Math.min(W*.086,H*.165),26,lim(m?W*.0455:Math.min(W*.0192,H*.0345),15,38));G.yf=M.pad+(m?H*.045:G.baj?20:lim(W*.0118,14,20)*1.2+H*.028)});
/* ── la foto con la que se abre la carta de la portada: el primer cuadro, igual que aquí ── */
Q.tela=()=>{carga();const d=Math.min(2,devicePixelRatio||1),c=document.createElement('canvas');c.width=Math.round(W*d);c.height=Math.round(H*d);const x=c.getContext('2d'),f=v1.f;x.fillStyle='#15120f';x.fillRect(0,0,c.width,c.height);if(!f.complete||!f.naturalWidth)return Q.puesto=false,c;const e=Math.max(c.width/f.naturalWidth,c.height/f.naturalHeight)*1.10,w=f.naturalWidth*e,h=f.naturalHeight*e;x.imageSmoothingQuality='high';x.drawImage(f,(c.width-w)/2,(c.height-h)/2,w,h);const g=x.createLinearGradient(0,0,0,c.height);g.addColorStop(.30,'rgba(12,10,8,0)');g.addColorStop(1,'rgba(12,10,8,.72)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);Q.puesto=true;return c};
/* ── pintar ── */
const pinta=Q.pinta=[];let ti=0;
function p1(u){const on=u<A.s+.62;ve(s1,on?1:0);const u1=u<A.b+.60,u2=u>A.b&&on;rueda(v1,on&&u<A.e+.90,u,A.a);rueda(v2,on&&u2,u,A.b);if(!on)return;const{m,x,yb}=G;
 /* el pase: la cámara se acerca muy despacio */po(v1.d,0,0,1.10-.10*S(-.1,1.3,u),0,1);
 /* una mesa, muchas historias: las cinco van subiendo (o entrando de lado, en el móvil), y cada una se acomoda */hi1.forEach((h,i)=>{const p=A.e+.10+i*.07,k=X(p,.50,u),v=u1&&k>0;ve(h.e,v?1:0);if(!v)return;const L=m?W:H,r=(1-k)*L;if(m)tapa(h.e,0,i%2?0:r,0,i%2?r:0);else tapa(h.e,i%2?0:r,0,i%2?r:0,0);const g=(1-k)*.32*(i%2?-1:1);po(h.f,m?-g*W:0,m?0:g*H,1.16-.10*S(p,1.4,u)+.30*N(A.b,.6,u),0,1)});
 const y1=yb-G.a1;dice(t1[0],u,.10,A.b-.06,x,y1-t1[0].a-(m?H*.004:H*.012));linea(e1[0],u,A.e-.16,A.b-.06,x,y1);linea(e1[1],u,A.e+.20,A.b-.06,m?x:x+G.f1,m?y1+G.h1:y1);
 /* la ventana: del detalle a toda la pantalla */{const k=X(A.b,.60,u),w=mix(m?W*.40:H*.42,W,k),h=mix(m?W*.40:H*.42,H,k),cx=mix(W*(m?.5:.60),W/2,k),cy=mix(H*(m?.40:.46),H/2,k),r=mix(Math.min(w,h)/2,0,S(.45,.55,k));const g=lim((u-A.b)/.10);tapa(v2.e,cy-h/2*g,W-cx-w/2*g,H-cy-h/2*g,cx-w/2*g,r*g);po(v2.d,m?0:W*.075*k,m?0:H*.065*k,1.42-(m?.36:.20)*k-.06*S(A.b+.5,.9,u),0,1)}
 so1[0].style.setProperty('--t',(.18*S(A.e,.4,u)).toFixed(3));ve(so1[0],u1?1-S(A.b+.2,.3,u):0);ve(so1[1],u2?S(A.b+.40,.25,u):0);
 /* arriba, que es donde la foto está vacía: abajo tapaba la flor que se posa */dice(t1[1],u,A.b+.42,A.s-.06,x,G.yf)}
pinta.push(p1);Q.guion=[U=>[U([.46,2.0],[A.e+.66,1.9],[A.b-.10,3.0]),U([A.b+.86,2.6],[A.s-.10,7.0])]];
