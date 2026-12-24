/* ══ EL PASE · ETAPA 1 ══ Qué es y para quién. Primero que se ENTIENDA (norma del dueño, 24/12): cada frase hace lo que dice.
   TÍTULO   las letras son ventanas al pase: por dentro van saliendo los platos; el último sale de la palabra y es el punto final.
   MIRO     «de arriba abajo»: una línea baja leyendo la pantalla y deja el texto escrito detrás (barrido de escáner, slit-scan).
   FALLA    a «falla» se le cae una letra; bajan las manos del cocinero, la ponen en su sitio y entonces «lo arreglamos juntos».
   PARA QUIÉN  cuatro hojas que se van poniendo una encima de otra (formato copiado de truus.co). Sin culpar a nadie.
   Se dibuja desde paPinta (pase.js). Textos: C en pase-textos.mjs («~x~» = la letra que se cae). */
const p1El=(p,c,h='')=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;p.append(e);return e},p1Pg=paN.parentNode;
/* título: una copia hueca (ventana) y otra maciza */
const p1Th=PA_C.ti.split(' ').map(w=>w[0]==='*'?`<span><b>${w.replace(/\*|\./g,'')}<i class="pto"></i></b></span>`:`<span>${w}</span>`).join(' ');
const p1V=p1El(p1Pg,'cara p1v',`<div class="pa-t gr" aria-hidden="true">${p1Th}</div>`),p1S=p1El(p1Pg,'cara',`<div class="pa-t gr">${p1Th}</div><div class="p1x ce"></div><div class="p1o"><img alt=""></div>`);paN.before(p1V,p1S);
const [p1T,p1Su,p1O]=p1S.children,p1Im=p1O.firstChild,p1Pt=p1T.querySelector('.pto');
/* en un mes miro tu negocio de arriba abajo */
const p1A=p1El(paN,'p1x'),p1K=document.createElement('canvas');p1K.className='p1k';paN.append(p1K);let p1F=null;
/* te digo qué falla y lo arreglamos juntos */
const p1B=p1El(paN,'pa-t p1b',paH(PA_C.b.replace(/~(.)~/,'<span·class="p1a">$1</span>')).replace('span·class','span class')),p1a=p1B.querySelector('.p1a'),p1C=p1El(paN,'p1x');
/* es para ti si… */
const paPq=[paUno(paN,'ce',paH(PA_C.pq))];
const p1H=['#b3e2bf','#fff','#4a6352'].map((c,i)=>{const e=p1El(p1Pg,'p1h',`<div style="background:${c}"></div>`);if(i===2)e.classList.add('os');return e});paB.before(...p1H);
const p1x1=p1El(p1H[0],'p1x'),p1L=PA_C.li.map(t=>p1El(p1H[0],'p1r',`<span>${t}</span>`));p1L[p1L.length-1].classList.add('u');
const p1M=PA_C.m.map(([a,b],i)=>{const e=p1El(p1H[1],'p1m',`<p>${a}</p><b>${i?[...b].map(l=>`<span>${l}</span>`).join(''):`<span>${b}</span>`}<i class="pto"></i></b>`);return{e,l:[...e.querySelectorAll('b>span,b>i')]}});
const p1x3=p1El(p1H[2],'p1x'),p1N=p1El(p1H[2],'nota p1n',`<div></div>${paNo.querySelector('svg').outerHTML}`);
const p1x4=p1El(paB,'p1x'),p1P=p1El(paB,'p1p','<img alt=""><img alt="">'),p1Z=p1El(paB,'p1z');
/* un mordisco: el hueco grande y las marcas de los dientes */
const p1Mo=(r,a0)=>{let s=`<circle r="${r}"/>`;for(let i=-3;i<=3;i++){const a=a0+i*.40,q=r*(.90+.05*azar(i+9));s+=`<circle cx="${(Math.cos(a)*q).toFixed(1)}" cy="${(Math.sin(a)*q).toFixed(1)}" r="${(r*(.25+.05*azar(i+4))).toFixed(1)}"/>`}return s};
/* «fotografía» un texto de la página, letra a letra, en su sitio exacto: sirve en cualquier navegador */
function p1Foto(e){const o=paN.getBoundingClientRect(),K=Math.min(devicePixelRatio||1,2,2560/W),c=document.createElement('canvas');c.width=Math.round(W*K);c.height=Math.round(H*K);const x=c.getContext('2d'),w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),r=document.createRange();x.scale(K,K);x.fillStyle='#fff';x.textBaseline='alphabetic';let n;
 while(n=w.nextNode()){const s=getComputedStyle(n.parentNode);x.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;const a=x.measureText('x').fontBoundingBoxAscent;for(let i=0;i<n.length;i++){if(n.data[i]===' ')continue;r.setStart(n,i);r.setEnd(n,i+1);const q=r.getBoundingClientRect();x.fillText(n.data[i],q.left-o.left,q.top-o.top+a)}}return{c,K}}
function p1Medir(G){const {m,ph,pie}=G,tb=m&&!ph,an=W-2*M.pad,alt=H-pie,nb=t=>t.replace(/_/g,m?' ':'\u00a0');/* «_» = juntas en apaisado, se pueden partir en vertical */for(const e of[p1T,p1V.firstChild,p1A,p1B,p1C,p1x4]){e.style.transform='';e._k=null}
 /* título */
 {let q=m?Math.min(W*.44,H*.25):Math.min(W*.262,H*.50);for(let i=0;i<24;i++){p1T.style.fontSize=q+'px';if(p1T.scrollWidth<=p1T.clientWidth+1)break;q*=.96}const v=p1V.firstChild;v.style.fontSize=q+'px';const hT=p1T.offsetHeight;p1Su.style.left=(m?M.pad:W*.05)+'px';paArma(p1Su,PA_C.su,m?an:W*.90,H*.24,ph?W*.072:tb?W*.056:lim(W*.0365,19,76),15);const gp=q*(m?.12:.06),y=Math.max(M.pad+20,(alt-hT-gp-p1Su.offsetHeight)*.52);p1T.style.top=v.style.top=y+'px';p1Su.style.top=y+hT+gp+'px';
  const d=p1Pt,ds=d.offsetWidth,x=M.pad+d.offsetLeft;G.t1={fs:q,xe:x-ds*.4,dx:x+ds/2,dy:y+d.offsetTop+ds/2,ds,ba:y+d.offsetTop+ds,lh:m?q:0};G.D=q*1.02;p1O.style.left=G.t1.xe+'px';p1Im.style.width=G.D+'px'}
 /* miro */
 {const y0=M.pad+(ph?44:G.baj?22:Math.max(34,H*.045));p1A.style.left=M.pad+'px';paArma(p1A,nb(PA_C.a),an,(alt-10-y0)*.97,m?W*.235:H*.42,20);p1A.style.top=y0+Math.max(0,(alt-10-y0-p1A.offsetHeight)*.46)+'px';meLin(p1A,1,0);p1F=p1Foto(p1A);p1K.width=p1F.c.width;p1K.height=p1F.c.height;p1K._y=null;p1A._v=null;p1Vi(p1A,false)}
 /* falla */
 {let f=ph?W*.15:tb?W*.12:Math.min(W*.088,H*.165);for(let i=0;i<30;i++){p1B.style.fontSize=f+'px';if(p1B.scrollWidth<=p1B.clientWidth+1)break;f*=.97}const hB=p1B.offsetHeight;p1C.style.left=M.pad+'px';paArma(p1C,nb(PA_C.c),an,H*.34,f,15);const y=Math.min(H*(m?.42:.475),alt-10-hB-f*.06-p1C.offsetHeight);p1C.style.top=y+hB+f*.06+'px';G.yB=y;G.fB=f;
  const x=p1K.getContext('2d');x.font=`700 ${f}px ${getComputedStyle(p1B).fontFamily}`;const q=x.measureText('x'),as=q.fontBoundingBoxAscent,de=q.fontBoundingBoxDescent;G.aL={x:M.pad+p1a.offsetLeft+p1a.offsetWidth/2,y:y+(hB-as-de)/2+as-f*.47,h:f};G.mw=Math.max(m?W*1.45:Math.min(W*.66,H*1.20),(G.aL.y+8)/.575);paA.style.width=G.mw+'px'}
 /* las cuatro hojas: asoma el canto de la anterior */
 {G.L1=H*(m?.20:G.baj?.20:.23);paCabe(paPq,ph?W*.125:tb?W*.10:lim(Math.min(W*.064,H*.115),28,130),G.L1-M.pad-(ph?16:6));const st=ph?8:lim(H*.013,7,18);G.L4=G.L1+3*st;const y0=G.L4+(ph?24:G.baj?12:H*.055),y1=alt-(ph?14:G.baj?6:H*.02),Z=y1-y0,x0=m?M.pad:M.pad+W*.018,aw=W-2*x0;G.hy=[0,1,2].map(i=>G.L1+i*st);
  p1H.forEach((e,i)=>{const b=e.firstChild;b.style.top=G.hy[i]+'px';b.style.transform=`rotate(${[-1,1,-.8][i]*Math.asin(lim(st*.62/(W/2)))*180/Math.PI}deg)`});
  const po=(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'};
  /* 1 · la lista, como una carta */{const w=m?aw:W*.47,h=m?Z*.30:Z;paArma(p1x1,PA_C.h1,w,h,m?H*.2:H*.17,17);const hh=p1x1.offsetHeight;po(p1x1,x0,m?y0:y0+(Z-hh)*.5);const ly=m?y0+hh+Z*.05:y0,rh=(y1-ly)/p1L.length,f=Math.min(rh*.74,m?W*.14:W*.07);p1L.forEach((e,i)=>{po(e,m?x0:W*.565,ly+i*rh);e.style.width=(m?aw:W-x0-W*.565)+'px';e.style.height=rh+'px';e.style.fontSize=f+'px'})}
  /* 2 · dar más, orden */{const cw=m?aw:aw*.47,ch=m?Z*.47:Z;let f=m?Math.min(W*.30,ch*.60):Math.min(W*.17,ch*.58);for(let i=0;i<40;i++){let ok=1;for(const q of p1M){q.e.style.width=cw+'px';q.e.style.fontSize=f+'px';if(q.e.scrollWidth>cw+1||q.e.offsetHeight>ch)ok=0}if(ok)break;f*=.96}p1M.forEach((q,i)=>po(q.e,m?x0:x0+i*(aw-cw),m?y0+i*(Z-ch)+(ch-q.e.offsetHeight)*.5:y0+(Z-q.e.offsetHeight)*.46))}
  /* 3 · tiempo y dinero, con nota al margen */{const nf=ph?lim(W*.066,20,34):tb?W*.05:lim(W*.030,20,60);p1N.style.fontSize=nf+'px';tecla(p1N.firstChild,PA_C.n3,99);const nh=m?nf*2.05:0;paArma(p1x3,PA_C.h3,m?aw:aw*.92,Z-nh*(m?1.5:.55),m?H*.2:H*.22,17);const hh=p1x3.offsetHeight,y=y0+(Z-hh-nh*(m?1.5:.55))*.40;po(p1x3,x0,y);meLin(p1x3,1,0);const u=p1x3._l[p1x3._l.length-1],o=p1H[2].getBoundingClientRect(),r=u.getBoundingClientRect(),hx=Math.min(r.right-o.left+nf*.35,W-6-nf*2.33),hy=y+hh-r.height*.42,ab=m||r.right-o.left+nf*7>W-6;/* en apaisado, al lado; si no cabe, debajo */p1N.classList.toggle('la',!ab);p1N.style.left=ab?'auto':r.right-o.left+nf*2.75+'px';p1N.style.right=ab?W-(r.right-o.left+nf*2.7>W-6?W-M.pad:hx+nf*2.33)+'px':'auto';p1N.style.top=(ab?r.right-o.left+nf*2.7>W-6?y+hh+nf*1.5:hy+nf*1.68:hy-nf*1.42)+'px'}
  /* 4 · hambre y excusas */{const w=m?aw:W*.50,h=m?Z*(tb?.46:.40):Z;paArma(p1x4,PA_C.h4,w,h,m?H*.2:H*.24,17);const hh=p1x4.offsetHeight,D=m?Math.min(W*.84,(H-y0-hh)*.80):Math.min(W*.40,(H-G.L4)*.92);po(p1x4,x0,m?y0:y0+(Z-hh)*.5);G.Dp=D;p1P.style.width=p1P.style.height=D+'px';po(p1P,m?(W-D)/2:W*.775-D/2,m?y0+hh+(H-y0-hh-D)*.32:G.L4+(H-G.L4-D)*.5);meLin(p1x4,1,0);
   const g=[...p1x4.querySelectorAll('.g')].pop(),o=paB.getBoundingClientRect(),r=g.getBoundingClientRect(),f=parseFloat(p1x4.style.fontSize),b=r.top-o.top+r.height*.5+f*.27,X=r.left-o.left,w2=r.width-f*.245;G.f4=f;po(p1Z,X,b);
   p1Z.innerHTML=`<svg fill="#fff" overflow="visible">${[[w2-f*.01,-f*.56,f*.30,2.5],[w2*.47,-f*.62,f*.25,1.6],[w2-f*.80,f*.09,f*.21,-1.6]].map(([x,y,r,a])=>`<g data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}">${p1Mo(r,a)}</g>`).join('')}</svg>`+Array.from({length:12},()=>'<i></i>').join('');G.bo=[...p1Z.querySelectorAll('g')];G.mi=[...p1Z.querySelectorAll('i')]}}}
/* los platos que pasan por el pase, vistos por las letras; el primero de la fila es el que sale */
const p1X=u=>{const p=lim(u/1.02),G=paM;return G.t1.xe-G.D*4.1*(1-mix(p,1-(1-p)*(1-p),.45))};
function p1Platos(u){const G=paM,t=G.t1,F=paFo.plato1;if(!F||!F.c)return;const yc=t.ba-t.fs*.36-H/2,gx=G.D*1.30,x0=p1X(u)-W/2;for(let f=0;f<(t.lh?2:1);f++)for(let k=5;k>=0;k--){const x=x0+k*gx+(f?gx*.5:0);if(Math.abs(x)>W/2+G.D||u>1&&!k&&!f)continue;paFoto(F,x,yc-f*t.lh,G.D,{...PA0,s:1,so:.75,al:1,z:10,r:k*1.9+f+x/G.D*.22},null,0,1)}}
const p1Vi=(e,v)=>{if(e._v!==v){e._v=v;e.style.visibility=v?'visible':'hidden'}};
function p1Pinta(u,ea,eo,ei){const G=paM,m=G.m,t1=G.t1;
 /* ── título ── */
 {const on=u<KA+.3,x=p1X(u),hue=on&&u<1.42&&paFo.plato1&&paFo.plato1.c&&paW,s=ei(KA-.02,.30),q=eo(1.0,.34);p1Vi(p1V,!!hue);p1Vi(p1V.firstChild,!!hue);p1Vi(p1T,on);p1V.style.opacity=ea(.20,.30);if(hue)p1V.style.background=`rgb(${[0,0,0].map(()=>Math.round(17*ea(1.0,.4))).join()})`;
  const cl=!hue||u>1.02?'':`inset(-5% ${(W-M.pad-x).toFixed(1)}px -5% -5%)`;if(p1T._c!==cl){p1T._c=cl;p1T.style.clipPath=cl}if(!hue)p1T.style.opacity=ea(.02,.3);else p1T.style.opacity=ea(.22,.2);
  p1T.style.transform=s?`translateY(${(-s*H*1.05).toFixed(1)}px)`:'';meLin(p1Su,on?lim((u-1.12)/.42):0,lim(s*1.6));
  /* el plato sale de la palabra y se queda de punto */const sa=on&&u>.78&&u<1.40&&hue,d=mix(G.D,t1.ds,sua(q)),yc=t1.ba-t1.fs*.36,X=u<1.0?x:mix(t1.xe,t1.dx,q),Y=mix(yc,t1.dy,q);p1Vi(p1O,!!sa);if(sa)p1Im.style.transform=`translate(${(X-t1.xe-G.D/2).toFixed(1)}px,${(Y-G.D/2).toFixed(1)}px) rotate(${(X/G.D*.22+q*2.2).toFixed(3)}rad) scale(${(d/G.D).toFixed(4)})`;p1Im.style.opacity=1-ea(1.27,.09);p1Pt.style.opacity=hue?ea(1.24,.08):1}
 p1Vi(paN,u>KA+.25&&G.Ln>-5);
 /* ── de arriba abajo ── */
 {const a=KA+.30,p=lim((u-a)/.90),y=H*mix(p,sua(p),.55),on=u>a&&u<KB+.35,s=ei(KB-.02,.30),ba=on&&p<1;p1Vi(p1K,ba);p1Vi(p1A,on&&!ba);p1A.style.transform=s?`translateY(${(-s*H*1.05).toFixed(1)}px)`:'';
  if(ba&&p1K._y!==y){p1K._y=y;const x=p1K.getContext('2d'),{c,K}=p1F,w=c.width,h=c.height,Y=Math.max(1,Math.round(y*K));x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.drawImage(c,0,0,w,Y,0,0,w,Y);/* debajo de la línea, la fila que se está leyendo se estira hasta el suelo */x.globalAlpha=.92;x.drawImage(c,0,Math.min(h-1,Y),w,1,0,Y,w,h-Y);x.globalAlpha=1;const g=x.createLinearGradient(0,Y,0,Math.min(h,Y+h*.62));g.addColorStop(0,'rgba(17,17,17,0)');g.addColorStop(1,'#111');x.fillStyle=g;x.fillRect(0,Y,w,h-Y);x.fillStyle='#b3e2bf';x.fillRect(0,Y-1.5*K,w,Math.max(2,3*K))}}
 /* ── falla y se arregla ── */
 {const on=u>KB+.15&&u<KC+.3,e=eo(KB+.18,.42),s=ei(KC-.05,.30),c0=KB+.86,v=KB+1.36,z=.62,A=G.aL,y=mix(H*.30,0,e)-s*H*1.05;paPo2([p1B],G.yB+y,on?ea(KB+.18,.2):0);
  /* la letra: se queda colgando y cae */const t=u-c0;let X=0,Y=0,R=0,V=1;if(t>0&&u<v){const q=lim(t/.22),k=Math.max(0,t-.24);R=.42*sua(q)+Math.sin(t*26)*.05*(1-lim(t/.3))+k*k*9;X=q*G.fB*.05+k*G.fB*.5;Y=q*G.fB*.05+k*k*H*9;V=Y<H?1:0}
  const hp=lim((u-v)/z),h=1-Math.pow(1-hp,3),re=ea(v+z+.05,.42),te=(1-lim((hp-.7)/.3))*(hp>0?1:0),tx=Math.sin(u*34)*2.2*te*hp+(1-h)*W*(m?.10:.05),ty=-(1-h)*(A.y+G.fB*1.1)+Math.sin(u*27)*1.6*te*hp;if(u>=v){X=tx;Y=ty;R=-(1-h)*.30;V=1}
  p1a.style.transform=X||Y||R?`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) rotate(${R.toFixed(3)}rad)`:'';p1a.style.opacity=V;
  const vis=on&&u>v-.02&&s<1;p1Vi(paA,vis);if(vis){const w=G.mw,k=re*(G.mw*.068+G.fB*.12);paA.style.transform=`translate(${(A.x+tx-w*.4946-re*G.fB*.05).toFixed(1)}px,${(A.y+ty-k-w*.582-s*H*1.05).toFixed(1)}px)`}
  p1C.style.transform=s?`translateY(${(-s*H*1.05).toFixed(1)}px)`:'';meLin(p1C,on?lim((u-v-z-.02)/.42):0,0)}
 /* ── es para ti si… ── */
 {const e=eo(KC+.16,.42),s=ei(KT-.10,.30);paPo2(paPq,mix(-paPq[0]._h-10,(G.L1+M.pad*.7-paPq[0]._h)/2+(G.ph?4:0),e)-s*G.L1*1.3,u>KC+.12&&u<KT+.3?1:0)}
 const S0=[KC+.30,KD,KE,KF];p1H.forEach((h,i)=>{const ya=u>S0[i+1]+.56;if(h._ya!==ya){h._ya=ya;h.classList.toggle('ya',ya)}const e=eo(S0[i],.52),v=u>S0[i]&&u<KT-.02;p1Vi(h,v);if(!v)return;/* antes del tiquet, los cantos se esconden */const f=ea(KT-.14,.10)*(G.L4-G.hy[i]+10);h.style.transform=e<1||f?`translateY(${((1-e)*(H-G.hy[i]+60)+f).toFixed(1)}px) rotate(${((1-e)*(i%2?-5:5)).toFixed(2)}deg)`:''});
 {const a=KC+.62,d=u>KC&&u<KD+.6;meLin(p1x1,d?lim((u-a+.05)/.42):0,0);if(d)p1L.forEach((e,i)=>{const k=eo(a+.20+i*.11,.40);if(e._k!==k){e._k=k;e.style.setProperty('--k',k.toFixed(3));e.firstChild.style.transform=k<1?`translateY(${((1-k)*115).toFixed(1)}%)`:''}})}
 if(u>KD&&u<KE+.6){const [A,B]=p1M,a=KD+.30,b=KD+.72;for(const[q,t]of[[A,a],[B,b]]){q.e.firstChild.style.opacity=ea(t,.22);q.e.firstChild.style.transform=`translateY(${((1-ea(t,.3))*.5).toFixed(2)}em)`}
  /* crece */{const g=ea(a+.16,.62),s=mix(.30,1,g);A.e.lastChild.style.transform=`scale(${s.toFixed(4)})`;A.e.lastChild.style.opacity=ea(a+.12,.14)}
  /* se ordena, letra a letra */B.l.forEach((l,i)=>{const t=eo(b+.36+i*.045,.28),o=ea(b+.12,.14),n=1-t;l.style.opacity=o;l.style.transform=n>.001?`translate(${((azar(i*3+2)-.5)*.9*n).toFixed(3)}em,${((azar(i*5+1)-.55)*.62*n).toFixed(3)}em) rotate(${((azar(i*7+4)-.5)*2.6*n).toFixed(3)}rad)`:''})}
 {const d=u>KE&&u<KF+.6,t=d?u-KE-.86:-1;meLin(p1x3,d?lim((u-KE-.26)/.52):0,0);p1N.style.opacity=t>0?1:0;if(t>0)flecha(p1N,sua(t/.20));tecla(p1N.firstChild,PA_C.n3,quieto?99:Math.floor(Math.max(0,t-.08)/.26*22))}
 meLin(p1x4,u>KF&&u<KT+.4?lim((u-KF-.26)/.46):0,0);if(u>KF&&u<KT+.4){const s=ei(KT-.14,.34)*H,e=eo(KF+.20,.62);p1x4.style.transform=p1Z.style.transform=s?`translateY(${s.toFixed(1)}px)`:'';p1P.style.transform=`translate(${((1-e)*W*.5).toFixed(1)}px,${s.toFixed(1)}px) rotate(${(-(1-e)*1.3).toFixed(3)}rad)`;
  /* tres mordiscos: a las excusas y al plato a la vez */const b=[1.06,1.26,1.46].map(k=>lim((u-KF-k)/.07));G.bo.forEach((g,i)=>g.setAttribute('transform',`translate(${g.dataset.x} ${g.dataset.y}) scale(${(b[i]>0?.55+.45*b[i]:0).toFixed(3)})`));
  const r=b.map((k,i)=>eo(KF+[1.06,1.26,1.46][i],.22)),q=[[34,40],[66,38],[50,68]].map(([x,y],i)=>`radial-gradient(circle at ${x}% ${y}%,#000 ${(r[i]*(i===2?78:33)).toFixed(1)}%,transparent ${(r[i]*(i===2?86:36)).toFixed(1)}%)`).join();p1P.lastChild.style.webkitMaskImage=q;p1P.lastChild.style.maskImage=q;
  G.mi.forEach((c,i)=>{const n=i%3,t=u-KF-[1.06,1.26,1.46][n]-.02,g=G.bo[n].dataset,v=t>0&&t<.29;c.style.opacity=v?1-sua((t-.17)/.12):0;if(v)c.style.transform=`translate(${(+g.x+(azar(i+3)-.5)*G.f4*(.4+t*4)).toFixed(1)}px,${(+g.y+t*t*H*6-t*(90+azar(i+8)*200)).toFixed(1)}px) rotate(${(t*9*(azar(i)-.5)).toFixed(2)}rad) scale(${(.5+azar(i+5)).toFixed(2)})`})}
 p1Vi(p1P,u>KF&&u<KT+.4);p1Vi(p1Z,u>KF&&u<KT+.4)}
/* dónde está el borde de la cuarta hoja (el blanco que luego se encoge y es el tiquet) */
const p1L4=(u,ea,eo)=>mix(mix(H+4,paM.L4,eo(KF,.52)),paM.sy,ea(KT-.05,.5));
/* lo que se lee en cada momento */
const p1Guion=(U,q)=>[U([1.0,2.8],[1.58,1.4],[1.58,1.9]),U(...q(KA+1.32,2.5,1.5)),U(...q(KB+.80,1.3,.5),...q(KB+2.62,3.5,1.7)),U(...q(KC+1.58,2.9,1.5)),U(...q(KD+1.52,3.2,1.2)),U(...q(KE+1.22,2.3,1.9)),U(...q(KF+1.0,1.9,.6),...q(KF+1.78,1.6,1.5))];
