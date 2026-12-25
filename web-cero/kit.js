/* ══ LA APP ══ (sección 4). Tres partes en una sola película:
   1 EL PORQUÉ (este fichero) · tipografía: una frase que crece hasta quedarse en «app», el muro de las mil herramientas, la pregunta que ninguna contesta y la que sí
   2 EL DÍA (kit2.js) · se sube la persiana y se toca la app DE VERDAD (demo/index.html, hecha con demo-web.mjs)
   3 EL PRECIO (kit3.js) · baja la persiana con el precio pintado
   Todo es función de u (posición de la película): se puede ir adelante y atrás. Los textos, en kit-textos.mjs.
   kt = paradas en u · KX = textos · kaG = lienzo de la parte 1 · kaM = medidas */
const ka=$('ka'),kaL=ka.firstElementChild,kaG=$('kaG'),kaX=kaG.getContext('2d'),kaS=$('kaS'),KX={{KIT_TXT}};
const kt={a1:.62,a2:.78,a3:1.95,a4:2.35,b:2.45,b1:3.55,b2:3.75,c:4.30,cr:4.62,cp:.36,c1:6.95,c2:7.05,d:7.75,d1:8.75,d2:9.25,v:9.45,v1:9.95,v2:10.15,s:11.0};
const KU=.62;/* pantallas de recorrido por unidad */
let kaM={},kaV=0,kaPo=0,kaO=1,kaTe=0,kaTo=[-1e4,-1e4,0];
/* ── letras sueltas ── */
const kaMe={},kaMi=(t,w)=>{const k=w+t;if(kaMe[k])return kaMe[k];kaX.font=`${w} 100px SG`;const g=[...t].map((c,i)=>({c,x:kaX.measureText(t.slice(0,i)).width-i*4.6,a:kaX.measureText(c).width-4.6}));return kaMe[k]={g,w:g.length?g[g.length-1].x+g[g.length-1].a:0,p:w}};
const kaTinta='#111',kaPapel='#f3f1ec',kaMenta='#b3e2bf',kaVerde='#4a6352';
const kaEl=(p,c,h='')=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;p.append(e);return e};
const kaSb=kaEl(kaS,'p1x ce kas'),kaTb=kaEl(kaS,'p1x ce kap'),kaTq=kaEl(kaS,'p1x kap'),kaTd=kaEl(kaS,'p1x kap'),kaR=kaEl(kaS,'kar'),kaNo=kaEl(kaS,'nota kan',`<div></div>${paNo.querySelector('svg').outerHTML}`);
const kaFi=(q,a,x)=>{const e=kaEl(q,'kaf',`<em>${a}</em><b aria-label="${x}">${[...x].map(c=>c===' '?' ':`<i>${c}</i>`).join('')}</b>`);e._i=[...e.lastChild.children];e._n=-1;e._t=0;e._a=x;return e};
const kaRr=KX.r.map(([a,x])=>kaFi(kaR,a,x)),kaRg=kaFi(kaS,KX.g[0],KX.g[1]);kaRg.classList.add('kag');{const s=document.createElement('small');s.textContent=KX.g[2];kaRg.append(s)}
kaRr.forEach(e=>{const f=()=>{if(kaPo>kt.cr&&kaPo<kt.c2&&!e._t&&e._n>=e._i.length)e._t=.001};e.addEventListener('pointerenter',f);e.addEventListener('pointerdown',f)});
$('kaA').textContent=[KX.a.join(' ')+'.',KX.as.replace(/\*/g,''),KX.b.replace(/\*/g,''),KX.q.replace(/\*/g,''),...KX.r.map(r=>r.join(': ')),KX.d.replace(/\*/g,'')].join(' ');

/* hasta dónde llega de ancho una fila */const kaAn=e=>{const l=e._i[e._i.length-1];return l.offsetLeft+l.offsetWidth};
function kaMedir(){const m=W<H*1.05,ph=W<700,baj=!m&&H<480,tb=m&&!ph,pie=M.pad+52,an=W-2*M.pad,xi=M.pad+(m?0:W*.018),dp=Math.min(2,devicePixelRatio||1);ka.classList.toggle('ver',m);ka.classList.toggle('baj',baj);ka.style.setProperty('--alto',H+'px');kaL.style.height=H*(1+kt.z*KU)+'px';
 kaG.width=W*dp;kaG.height=H*dp;kaM={m,ph,baj,tb,pie,an,xi,dp,t:-1};const G=kaM;for(const k in kaMe)delete kaMe[k];
 /* a · la frase y, al final, «app» */{const L=(m?KX.a2:KX.a).map((t,i,a)=>{if(i<a.length-1)return{q:kaMi(t,400),n:0};const q=kaMi(t,400),n=3;return{q,n,b:kaMi(t.slice(-3),700)}});const w=Math.max(...L.map(l=>l.q.w+(l.n?8:0)));G.a={L,s0:Math.min(an*(m?.98:.86)/w*100,H*(m?.10:.17)),lh:1.08};const z=kaMi(KX.a[KX.a.length-1].slice(-3),700).w+24;G.a.w=z}
 /* debajo de «app» */{const f=ph?W*.074:tb?W*.055:lim(W*.034,18,70);paArma(kaSb,KX.as,Math.min(an,W*(m?1:.80)),H*.24,f,15);const hs=kaSb.offsetHeight,t0=M.pad+(baj?8:26),li=H-pie-t0,gp=H*(baj?.02:.045),s=Math.min(an*(m?.98:.80)/G.a.w*100,(li-hs-gp)/.76),t=t0+(li-.74*s-gp-hs)*.46;G.a.s1=s;G.ay=t+.32*s;kaSb.style.left=(W-parseFloat(kaSb.style.width))/2+'px';kaSb.style.top=t+.74*s+gp+'px'}
 /* b · el muro */{const f=ph?17:tb?25:lim(W*.0205,15,46),l=f*1.92,n=Math.ceil((H-M.pad-20)/l),P=KX.m.map(t=>kaMi(t,700)),R=[];paArma(kaTb,KX.b,an,H*.30,m?W*(tb?.115:.140):Math.min(W*.082,H*.17),24);kaTb.style.left=M.pad+'px';const h=kaTb.offsetHeight,y0=(H-h)*(m?.46:.47);kaTb.style.top=y0+'px';
  for(let r=0;r<n;r++){const y=M.pad+34+f*.4+(r+.5)*l;if(y-f*.6>y0-f*.5&&y-f*.6<y0+h+f*.35||y>H+f*.3)continue;let x=-azar(r*7+2)*W*.12,c=r*5;const o=[];while(x<W+10){const q=P[c%P.length],w=q.w*f/100;o.push({q,x,w,t:azar(r*31+c*7),b:0});x+=w+f*1.25;c++}R.push({y,o})}G.b={f,R}}
 /* c · la pregunta y las seis respuestas */{const y0=M.pad+(ph?40:baj?26:34),q=paArma(kaTq,KX.q,W-2*xi,H*(m?.17:.16),m?W*(tb?.088:.105):Math.min(W*.058,H*.108),18),y1=y0+kaTq.offsetHeight+H*(m?.028:.03),h=H-pie-4-y1,n=6,fr=h/n;kaTq.style.left=xi+'px';kaTq.style.top=y0+'px';kaR.style.cssText=`left:${xi}px;top:${y1}px;width:${W-2*xi}px`;
  let f=m?Math.min(W*(tb?.062:.078),fr*.50):Math.min(W*.040,fr*.66);const e0=f*(m?.44:.42);for(const e of kaRr){e.style.height=fr+'px';e.style.fontSize=f+'px';e.firstChild.style.fontSize=Math.max(12.5,Math.min(e0,m?22:30))+'px'}for(let k=0;k<20&&kaRr.some(e=>kaAn(e)>W-2*xi);k++){f*=.95;for(const e of kaRr)e.style.fontSize=f+'px'}
  const nf=ph?lim(W*.058,18,30):lim(W*.021,16,42);kaNo.style.fontSize=nf+'px';tecla(kaNo.firstChild,matchMedia('(hover:hover)').matches?KX.rr:KX.rn,99);G.no=!baj&&!(ph&&H<700);kaNo.style.left='auto';kaNo.style.right=(m?M.pad+nf*.6:W*.05)+'px';kaNo.style.top=(m?H-pie-nf*2:y1+fr*1.5-nf)+'px';if(m){if(xi+kaAn(kaRr[5])+8>W-M.pad-nf*.6-kaNo.offsetWidth)G.no=false}}
 /* d · mejor una sola */{const f=paArma(kaTd,KX.d,W-2*xi,H*(m?.42:.44),m?W*(tb?.13:.158):Math.min(W*.098,H*.205),24),ht=kaTd.offsetHeight;let r=m?W*(tb?.066:.080):Math.min(W*.052,H*.10);kaRg.style.width=W-2*xi+'px';kaRg.style.fontSize=r+'px';for(let k=0;k<20&&kaAn(kaRg)>W-2*xi-2;k++)kaRg.style.fontSize=(r*=.95)+'px';kaRg.firstChild.style.fontSize=Math.max(13,Math.min(r*.45,30))+'px';kaRg.lastChild.style.fontSize=Math.max(12.5,Math.min(r*.36,22))+'px';const hr=kaRg.offsetHeight,gp=H*(m?.05:.055),y=Math.max(M.pad+30,(H-pie-ht-gp-hr)*.48+M.pad*.4);for(const e of[kaTd,kaRg])e.style.left=xi+'px';kaTd.style.top=y+'px';kaRg.style.top=y+ht+gp+'px'}
 k2Medir(G);k3Medir(G);for(const e of[kaSb,kaTb,kaTq,kaTd]){e._e=-1;meLin(e,0,0)}for(const e of[...kaRr,kaRg])e._n=-1}

/* una fila que se teclea (n letras) y se borra adelgazando, como una hoja que se arranca de lado */
function kaFila(e,n,b){const N=e._i.length;n=Math.min(N,Math.floor(n));const k=n+'|'+b.toFixed(3);if(e._k===k)return;e._k=k;e._n=n;e.style.visibility=n>0&&b<1?'inherit':'hidden';e.firstChild.style.opacity=1-lim(b*3-1.6);e._i.forEach((l,i)=>{l.style.visibility=i<n?'':'hidden';const z=b>0?1-sua((b*1.5-i/N*.8)/.62):1;l.style.transform=z<1?`scaleX(${z.toFixed(3)})`:'';l.classList.toggle('cur',i===n-1&&n<N)})}
/* ── el lienzo ── */
function kaDib(u){const G=kaM,x=kaX,ea=(a,d)=>sua((u-a)/d);x.setTransform(G.dp,0,0,G.dp,0,0);const sb=ea(kt.b,.42),sd=ea(kt.d,.40);
 if(sd<1){if(sb<1){x.fillStyle=kaTinta;x.fillRect(0,0,W,H);
   const {L,s0,s1,lh}=G.a,k=lim((u-kt.a2)/(kt.a3-kt.a2)),kk=k<1?k*k*(3-2*k):1,s=s0*Math.pow(s1/s0,Math.pow(kk,1.35)),es=L.map((l,j)=>l.q.g.map((g,i)=>{const N=l.q.g.length,vi=l.n&&i>=N-l.n;if(vi)return 1;const d=l.n?i/(N-l.n):Math.min(i,N-1-i)/(N/2)*.7;return 1-sua((k-.10-d*.42)/.26)})),hh=es.map((e,j)=>L[j].n?1:Math.max(...e)),al=hh.reduce((a,b)=>a+b,0)*lh*s;let y=mix((H-al)*.47,G.ay-s*.60,kk)-sb*H;
   L.forEach((l,j)=>{const N=l.q.g.length;y+=hh[j]*lh*s;const by=y-lh*s*.26;let w=0;const A=l.q.g.map((g,i)=>{const vi=l.n&&i>=N-l.n,q=vi?l.b.g[i-N+l.n]:g;const a=q.a*es[j][i];w+=a;return a});const pt=l.n?24:0;let X=W/2-(w+pt)*s/200;l.q.g.forEach((g,i)=>{const vi=l.n&&i>=N-l.n,q=vi?l.b.g[i-N+l.n]:g,z=es[j][i],a=A[i]*s/100,no=quieto?1:sua((u-.02-(j*.10+i*.008))/.16);if(z>.02&&no>.01){x.save();x.translate(X+a/2,by-s*.32);x.scale(z*s/100,no*s/100);x.font=`${vi?700:400} 100px SG`;x.fillStyle=vi&&k>0?`rgb(${mix(255,179,ea(kt.a2,.5))|0},${mix(255,226,ea(kt.a2,.5))|0},${mix(255,191,ea(kt.a2,.5))|0})`:'#fff';x.fillText(g.c,-(q.a+4.6)/2,32);x.restore()}X+=a});
    if(l.n){const r=s*.085,no=ea(.40,.14);if(no>0){x.fillStyle=k>0?'#fff':kaMenta;x.beginPath();x.arc(X+s*.03+r,by-r,r*no,0,7);x.fill()}}})}
  if(sb>0){x.fillStyle=kaPapel;x.fillRect(0,H*(1-sb),W,H);if(u<kt.c+.05){x.save();x.beginPath();x.rect(0,H*(1-sb),W,H);x.clip();const {f,R}=G.b,te=lim((u-kt.b-.30)/.95);x.font='700 100px SG';x.fillStyle=kaTinta;R.forEach((r,ri)=>r.o.forEach((o,i)=>{const N=o.q.g.length,a=ri/R.length*.55+o.t*.22,n=o.b>0&&o.b>2.6?(o.b-2.6)*22:(te-a)/.18*N;if(n<=0)return;const bo=Math.max(o.b>0&&o.b<=2.6?o.b/.36:0,(u-kt.b2-ri/R.length*.18-o.t*.12)/.17);if(bo>=1)return;const c=Math.min(N,Math.floor(n)+1);
     for(let q=0;q<c;q++){const g=o.q.g[q],z=bo>0?1-sua((bo*1.5-q/N*.7)/.7):1;if(z<.03||g.c===' ')continue;x.save();x.translate(o.x+(g.x+g.a/2)*f/100,r.y);x.scale(z*f/100,f/100);x.fillText(g.c,-(g.a+4.6)/2,0);x.restore()}if(c<N||n<N+2&&te<1){const g=o.q.g[c-1];x.fillRect(o.x+(g.x+g.a)*f/100+1,r.y-f*.74,f*.46,f*.80)}}));x.restore()}}}
 if(sd>0){x.fillStyle=kaMenta;x.fillRect(0,H*(1-sd),W,H)}}
/* ── un instante ── */
function kaPinta(u,dt){const G=kaM,ea=(a,d)=>sua((u-a)/d),ei=(a,d)=>{const t=lim((u-a)/d);return t*t};kaTe+=dt;ka.style.opacity=kaO;const p1=u<kt.v+.26;kaG.style.visibility=kaS.style.visibility=p1?'visible':'hidden';if(!p1&&ka._p!==0){ka._p=0;for(const e of[kaSb,kaTb,kaTq,kaTd])meLin(e,0,0);for(const e of[...kaRr,kaRg])kaFila(e,0,0);kaR.style.visibility='hidden';kaNo.style.opacity=0}else if(p1)ka._p=1;
 if(p1){/* el dedo borra el muro */if(u>kt.b+.5&&u<kt.c){const {f,R}=G.b,[mx,my]=kaTo;for(const r of R)for(const o of r.o){if(o.b>0){o.b+=dt;if(o.b>3.6)o.b=0}else if(Math.abs(my-r.y+f*.3)<f*1.5&&mx>o.x-f*.5&&mx<o.x+o.w+f*.5)o.b=.001}}else for(const r of G.b.R)for(const o of r.o)o.b=0;
  kaDib(u);const sb=ea(kt.b,.42)*H;meLin(kaSb,lim((u-kt.a3+.12)/.34),0);kaSb.style.transform=sb?`translateY(${-sb.toFixed(1)}px)`:'';if(sb>=H)kaSb.style.visibility='hidden';
  meLin(kaTb,lim((u-kt.b-.50)/.42),lim((u-kt.b2-.28)/.24));meLin(kaTq,lim((u-kt.c-.02)/.36),lim((u-kt.c2-.46)/.22));
  const vi=u>kt.c&&u<kt.d+.3;kaR.style.visibility=vi?'inherit':'hidden';kaRr.forEach((e,i)=>{if(!vi){e._t=0;kaFila(e,0,0);return}if(e._t)e._t+=dt;kaFila(e,(u-kt.cr-i*kt.cp)/(kt.cp*.62)*e._i.length,Math.max(lim(e._t/.5),lim((u-kt.c2-i*.075)/.30)))});
  const nt=u-kt.cr-3.1*kt.cp,no=G.no&&nt>0&&u<kt.c2;kaNo.style.opacity=no?1-ea(kt.c2-.06,.08):0;if(no){tecla(kaNo.firstChild,matchMedia('(hover:hover)').matches?KX.rr:KX.rn,quieto?99:Math.floor(nt/.30*22));flecha(kaNo,quieto?1:sua((nt-.26)/.2))}
  meLin(kaTd,lim((u-kt.d-.22)/.50),0);{const n=(u-kt.d1)/.42*kaRg._i.length;kaFila(kaRg,n,0);kaRg.lastChild.style.opacity=lim((n-kaRg._i.length)/4)}}
 k2Pinta(u,dt,ea,ei);k3Pinta(u,dt,ea,ei);
 /* «Volver», del color que se lea */const cl=u>=kt.b+.40&&u<kt.v+.24||k2Claro(u);if(ka._c!==cl){ka._c=cl;secc.classList.toggle('pab',cl)}}
ka.addEventListener('pointermove',e=>{kaTo[0]=e.clientX;kaTo[1]=e.clientY});ka.addEventListener('pointerdown',e=>{kaTo[0]=e.clientX;kaTo[1]=e.clientY});for(const ev of['pointerleave','pointerup','pointercancel'])ka.addEventListener(ev,e=>{if(e.pointerType!=='mouse'||ev==='pointerleave')kaTo[0]=-1e4});
ka.addEventListener('touchmove',e=>{const t=e.touches[0];kaTo[0]=t.clientX;kaTo[1]=t.clientY;const r=document.elementFromPoint(t.clientX,t.clientY),f=r&&r.closest&&r.closest('.kaf');if(f&&f.parentElement===kaR&&kaPo>kt.cr&&kaPo<kt.c2&&!f._t&&f._n>=f._i.length)f._t=.001},{passive:true});
/* ── guion ── */
const guion4=()=>{const U=(...h)=>h.map(([u,s])=>[u*KU,s]),q=(a,s,h)=>[[a,s],[a,h]];return[
 U(...q(kt.a1,1.5,1.5),...q(kt.a4,3.0,2.0)),U(...q(kt.b1,2.7,1.9)),U(...[0,1,2,3,4,5].flatMap(i=>[[kt.cr+(i+.70)*kt.cp,i?.62:1.9],[kt.cr+(i+.70)*kt.cp,.72]]),[kt.c1,.4],[kt.c1,1.3]),U(...q(kt.d1-.05,2.2,.7),...q(kt.d2,.9,2.3)),...k2Guion(U,q),...k3Guion(U,q)]};
function kaPaso(dt){if(sec===4&&hacia>0)k2Carga();if(sec!==4||C<R.fin){if(!ka.hidden)ka.hidden=true;return false}
 if(hacia<0){if(kaV<=0){ka.hidden=true;return false}kaO=Math.max(0,kaO-dt/.35);ka.style.opacity=kaO;if(kaO<=0){kaV=0;kaO=1;ka.scrollTop=0;ka.hidden=true;ka._c=null;k2Suelta();secc.classList.remove('pab');return false}return true}
 ka.hidden=false;if(kaV===0){ka.scrollTop=0;kaPo=0;ka._c=null;kaMedir();peInicia(ka,guion4());ka.focus({preventScroll:true})}kaV+=dt;k2Espera(dt);
 const o=peY()/(H*KU),k=quieto?1:1-Math.exp(-dt*10);kaPo+=(o-kaPo)*k;if(Math.abs(o-kaPo)<.0008)kaPo=o;kaPinta(kaPo,dt);return true}
/* para enseñar un instante: ggKa(u) · ggKaC paradas · ggKaL lista la app */
window.ggKa=u=>{k2Carga();for(const e of[li,me,yo,pa])e.hidden=true;ggSec(4,R.fin);hacia=1;ka.hidden=false;kaO=1;kaMedir();kaV=9;peInicia(ka,guion4());Peli.on=false;Peli.par=true;kaPo=u;ka.scrollTop=u*H*KU;for(let i=0;i<90;i++)kaPinta(u,.04);pePaso(0)};
window.ggKaP=u=>{kaPo=u;kaPinta(u,.03)};window.ggKaC=kt;/* con la web en marcha: ir a un sitio y quedarse */window.ggKaT=u=>{Peli.t=peT(u*KU);Peli.on=false;ka.scrollTop=u*KU*H;kaPo=u};window.ggKaL=()=>!!k2W;/* la película, hasta el segundo t, fotograma a fotograma (para mirarla) */window.ggKaS=t=>{Peli.on=true;while(Peli.t<t){Peli.t=Math.min(t,Peli.t+1/30);pePaso(0);const o=pePos(Peli.t)/KU;kaPo+=(o-kaPo)*(1-Math.exp(-10/30));kaPinta(kaPo,1/30)}return[+kaPo.toFixed(2),+Peli.fin.toFixed(1)]};
