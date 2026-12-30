/* ══ EL PASE · 3 ══ LA EVALUACIÓN GENERAL, en CARTAS («carta» ya son dos cosas en un restaurante). Es lo último del día 1.
   Sobre el acero del pase, con la visera verde haciendo de rótulo (foto del dueño, 27/12): 16 verdes que dependen de él y 16 negras que le vienen de fuera.
   Las ocho del recorrido del cliente salen de una en una, con su línea; las ocho que lo sostienen, de golpe; las negras, tres en la cara y el resto, seguidas.
   CV  las dos manos, una encima de otra (su idea). CG  EL PARÓN: las 32 boca arriba, colocadas. Se toca una y se marcan las que afecta; la película espera hasta «Seguir». Antes, dos ejemplos solos.
   CH  las negras se van: no eliges las cartas que te tocan, eliges cómo juegas las tuyas. CN  a las tuyas les pongo nota (EJEMPLO) y rodeo las peores: de ahí sale el plan, y del 3 al 30 vuelven una a una (pase6.js).
   Formato (palo en las dos esquinas, dorso con filigrana y giro en perspectiva): eduardbodak.com. Iconos: Phosphor (MIT). */
const P3I={{PA_ICONOS}},P3A=PA_I.A,P3E=[21,22,28];/* las tres negras que se ven de cerca */
/* a quién afecta cada una. ⚠️ PROPUESTA mía, pendiente de que el dueño la confirme (en Kosno, «quién golpea a quién») */
const P3J=[[1,2,10,6],[4,3,11,8],[3,11,9],[11,6,4],[5,8,9,11],[8,6,3,29],[2,11,29],[11,1,4,12],[6,29,10,11],[4,3,5,8,12],[2,28,17],[9,1,25,12],[9,7,11,13],[4,8,9,12],[2,25,11],[11,23,31,12],
 [2,0,11],[1,11,6],[2,11,5],[3,0,2],[11,4,7],[11,1,25],[9,4,3,5,12],[15,11,12],[11,2,1,17],[4,8,1,11],[2,7,3,13],[1,0,6],[2,10,1,9],[2,6,19],[11,4,12],[15,11,9]],P3X=[22,1];/* las dos del ejemplo */
const P4N=[8,5,6,4,7,6,3,2,7,8,6,3,4,5,6,5];/* notas de ejemplo; de las peores sale el calendario (P4C, pase4.js) */
const p3G=(z,c='')=>p1El(p1Pg,'pa-g '+c,'<em></em><h3></h3><p></p>'),p3H=(t,c)=>{const e=p3G(0,c);return{e,m:e.children[0],h:e.children[1],p:e.children[2],t}};
const p3A=p3H(P3A.t,'a'),p3B=p3H(P3A.b,'a'),p3C=p3H(P3A.c,'a'),p3D=p3H(P3A.d,'a'),p3E=p3H(P3A.e1+' | '+P3A.e2,'a'),p3F=p3H(P3A.n1,'a'),p3T2=p3H(P3A.dd,'a'),p3M=p3H(P3A.g1,'l'),p3Z=p3H('','l');p3A.m.textContent=P3A.td;p3A.p.textContent=P3A.tp;p3F.p.textContent=P3A.n2;p3M.p.textContent=P3A.g2;
const p3Bt=document.createElement('button');p3Bt.type='button';p3Bt.className='pb p3bt';p3Bt.textContent=P3A.se;p1Pg.append(p3Bt);p3Bt.addEventListener('click',e=>{e.stopPropagation();paSel=-1;peSalta(1);peSigue(true)});
const p3N=[0,1,2,3,4,5,6,7,...P3E].map((i,k)=>{const o=p3H(k<8?P3A.f[k]:PA_P[i][2].replace(/^(\S+ \S+) (.*)$/,'$1 *$2*'),'l');o.i=i;o.m.textContent=k<8?P3A.r:PA_P[i][1];return o});
/* ── imprenta ── */
const p3Rr=(x,a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
function p3Hoja(id,w,h,K,r,fondo,neg){const c=document.createElement('canvas');c.width=Math.round(w*K);c.height=Math.round(h*K);const x=c.getContext('2d');x.scale(c.width/w,c.height/h);p3Rr(x,0,0,w,h,r);x.clip();x.fillStyle=fondo;x.fillRect(0,0,w,h);x.fillStyle=x.createPattern(paRu(),'repeat');x.fillRect(0,0,w,h);const T=paQ[id]=paQ[id]||{};if(T.tx&&paW)paW.deleteTexture(T.tx);return Object.assign(T,{c,x,ar:h/w,TW:w,Hh:h,K,tx:null,n:-1,ba:null,neg,N:6})}
const p3Ic=(x,d,a,b,s,col,r=0)=>{x.save();x.translate(a,b);x.rotate(r);x.scale(s/256,s/256);x.translate(-128,-128);x.fillStyle=col;x.fill(new Path2D(d));x.restore()};
const p3Fa=()=>getComputedStyle(paL).fontFamily;
/* todos los nombres de un color, al mismo tamaño: el que admite la palabra más larga */const p3Fn=[54,54],p3Mide=()=>{const x=document.createElement('canvas').getContext('2d');PA_P.forEach((p,i)=>{const k=i>15?1:0;if(!i)p3Fn[0]=p3Fn[1]=48;for(const q of p[0].split(' ')){const w=q[0]+q.slice(1).toLowerCase();for(;p3Fn[k]>24;p3Fn[k]--){x.font=`700 ${p3Fn[k]}px ${p3Fa()}`;if(x.measureText(w).width<=226)break}}})};
const P3V='#c9e2cc';/* las tuyas: el verde claro de su boceto */
/* no: la nota escrita a mano (con un aro si es de las malas) · ok: ya está hecha */function p3Cara(i,K,id='c'+i){const n=i>15,T=p3Hoja(id,300,420,K,24,n?'#17181a':P3V,n),x=T.x,t=n?'#f6f4ee':'#16171a',a=n?'#b3e2bf':'#4a6352',fa=p3Fa(),d=P3I.c[i];T.dorso=n?'d1':'d0';
 for(let k=0;k<2;k++){x.save();if(k){x.translate(300,420);x.rotate(Math.PI)}x.fillStyle=t;x.font=`700 40px ${fa}`;x.textAlign='center';x.fillText(String(i%16+1),38,56);p3Ic(x,d,38,86,32,a);x.restore()}
 p3Ic(x,d,150,164,146,a);/* el nombre, en una o dos líneas */const w=(PA_P[i][0][0]+PA_P[i][0].slice(1).toLowerCase()).split(' ');let f=p3Fn[n?1:0],L=[];for(;f>20;f-=2){x.font=`700 ${f}px ${fa}`;L=[];for(const q of w){const l=L.length-1;if(l>=0&&x.measureText(L[l]+' '+q).width<=226)L[l]+=' '+q;else L.push(q)}if(L.length<=2&&L.every(l=>x.measureText(l).width<=226))break}x.fillStyle=t;x.textAlign='center';L.forEach((l,k)=>x.fillText(l,150,(L.length>1?272:290)+k*f*1.02));return T}
/* en pantallas estrechas no caben 32 cartas legibles: en el parón son fichas, con el mismo dibujo y el nombre grande */
function p3Ficha(i,K,h){const n=i>15,T=p3Hoja('t'+i,300,h,K,20,n?'#17181a':P3V,n),x=T.x,fa=p3Fa(),w=(PA_P[i][0][0]+PA_P[i][0].slice(1).toLowerCase()).split(' ');let f=56,L;for(;f>24;f-=1){x.font=`700 ${f}px ${fa}`;L=[];for(const q of w){const l=L.length-1;if(l>=0&&x.measureText(L[l]+' '+q).width<=276)L[l]+=' '+q;else L.push(q)}if(L.length<=2&&L.every(l=>x.measureText(l).width<=276))break}
 const ic=Math.min(h*.42,L.length>1?h*.34:h*.44,130),tt=ic+h*.05+L.length*f*1.0,y0=(h-tt)/2;p3Ic(x,P3I.c[i],150,y0+ic/2,ic,n?'#b3e2bf':'#4a6352');x.fillStyle=n?'#f6f4ee':'#16171a';x.textAlign='center';L.forEach((l,k)=>x.fillText(l,150,y0+ic+h*.05+f*(.80+k*1.0)));T.dorso=n?'d1':'d0'}
/* el aro de las que quedan marcadas: verde, un poco mayor que la carta */
function p3Aro(id,h){const c=document.createElement('canvas');c.width=162;c.height=Math.round((h+24)/2);const x=c.getContext('2d');x.scale(.5,.5);p3Rr(x,0,0,324,h+24,34);x.fillStyle='#b3e2bf';x.fill();const T=paQ[id]=paQ[id]||{};if(T.tx&&paW)paW.deleteTexture(T.tx);Object.assign(T,{c,x,ar:(h+24)/324,TW:324,Hh:h+24,K:.5,tx:null,n:-1,ba:null,neg:false,N:3,plano:true})}
function p3Dorso(n,K){const T=p3Hoja('d'+n,300,420,K,24,n?'#17181a':'#4a6352',n),x=T.x,a=n?'#b3e2bf':'#f6f4ee',A=P3I.a;x.strokeStyle=a;x.lineWidth=2.5;p3Rr(x,15,15,270,390,14);x.stroke();x.lineWidth=1.2;p3Rr(x,23,23,254,374,9);x.stroke();
 for(let f=0;f<9;f++)for(let c=0;c<6;c++){const X=47+c*41.2,Y=48+f*40.5,dc=Math.abs(X-150),df=Math.abs(Y-210);if(Math.hypot(dc,df)<72)continue;const s=(Y>210?1:0)*Math.PI;if((f+c)%2)p3Ic(x,A[(f*2+c)%A.length],X,Y,25,a,s);else{x.save();x.translate(X,Y);x.rotate(Math.PI/4);x.fillStyle=a;x.fillRect(-4,-4,8,8);x.restore()}}
 x.beginPath();x.arc(150,210,62,0,7);x.lineWidth=2.5;x.stroke();x.beginPath();x.arc(150,210,54,0,7);x.lineWidth=1.2;x.stroke();p3Ic(x,A[0],150,208,72,a);return T}
function p3Imprime(Kd,m){const Kg=lim(H*(m?.36:.58)/420*Kd,.8,1.7),Kp=Math.min(Kg,1.0);p3Mide();for(let i=0;i<32;i++)p3Cara(i,i<8||P3E.includes(i)?Kg:Kp);p3Dorso(0,Kp);p3Dorso(1,Kp);p3Aro('aro',420)}
/* ── medidas ── */
let sb3=18;const p3Pon=(o,z,f,sb,al='l')=>{o.e.style.width=z.w+'px';o.p.style.fontSize=sb+'px';o.m.style.fontSize=sb*.92+'px';const ex=(o.p.textContent?o.p.offsetHeight+sb*.55:0)+(o.m.textContent?sb*1.55:0);const g=paArma(o.h,o.t.replace(/ ¦ /g,paM.m?' | ':' '),z.w,z.h-ex,f,16);o.e.style.left=z.x+'px';o.e.style.top=z.y+(z.h-o.e.offsetHeight)*(al==='t'?0:.5)+'px';o._o=-1;return g};
function p3Medir(G){const {m,ph,baj,pie}=G,tb=m&&!ph,an=W-2*M.pad,x0=G.sc(3),sb=ph&&m?lim(W*.047,15,20):tb?W*.033:lim(Math.min(W*.0195,H*.036),14,38);
 const zt={x:M.pad,y:M.pad+(ph?28:baj?2:8),w:an,h:m?H*.145:H*(baj?.24:.168)},f1=ph&&m?W*.118:tb?W*.098:lim(Math.min(W*.058,H*.105),26,120);
 const c=G.c3={x0,wd:m?W*.36:Math.min(W*.155,H*.29),dy:m?H*.03:H*.075,gx:m?x0:x0-W*.225,gy:m?-H*.175:-H*.085,gw:(m?H*.335:H*.585)/1.4,wa:m?W*.205:Math.min(W*.105,H*.19),Ra:m?W*1.55:H*1.2,sp:m?W*.385:Math.min(W*.35,H*.72),yB:m?H*.24:H*.27,yL:m?H*.475:H*.505,yE:m?H*.22:H*.235,ny:m?-H*.02:-H*.015};
 /* la foto: la visera llega justo hasta donde acaban los títulos */{const yh=zt.y+zt.h+H*(baj?.03:.022),h=Math.max(H*1.02,W*1.06*9/16,yh/.212,(H-yh)/.785);c.fo={x:x0,y:-H/2+yh-.212*h+h/2,w:h*16/9,h};c.yh=yh-H/2}
 c.da=Math.asin(Math.min(.95,c.sp/c.Ra))/7.5;
 for(const o of[p3A,p3B,p3C,p3D,p3F,p3T2])p3Pon(o,zt,f1,sb);{const y=m?H*.30:H*.27,h=m?H*.26:H*.27;let f=f1*(m?.92:1);o1(p3E,{x:M.pad,y,w:an,h},f)}
 function o1(o,z,f){const L=[P3A.e1,P3A.e2];o.t=P3A.e1+' | '+P3A.e2;p3Pon(o,z,f,sb)}
 /* nombre y línea, junto a la carta grande */const zn=m?{x:M.pad,y:H*.515,w:an,h:H*.215}:{x:x0*0+W*.455,y:H*.16,w:W*.545-M.pad-W*.02,h:H*.50};c.zn=zn;let f=ph&&m?W*.122:tb?W*.10:lim(Math.min(W*.066,H*.122),28,140),q=f*.80;for(let v=0;v<2;v++)p3N.forEach((o,k)=>{if(k<8)f=Math.min(f,p3Pon(o,zn,f,sb*(m?1:1.18)));else q=Math.min(q,p3Pon(o,zn,q,sb*(m?1:1.18)))});c.fz=q;sb3=sb*(m?1:1.12);p3Z._i=-1;
 /* las ocho que sostienen, en fila (o en dos) */const co=m?4:8,wr=m?Math.min(an/4*.94,H*.215/1.4):Math.min(an*.955/8*.94,H*.36),hr=wr*1.4;c.fi=Array.from({length:8},(_,k)=>({x:x0+(k%co-(co-1)/2)*wr*1.065,y:m?-H/2+zt.y+zt.h+H*.012+hr*(.5+Math.floor(k/4)*1.05):H*.02,w:wr}));
 /* las negras: primero esperan abajo, en fila; luego suben y quedan encima de las tuyas */{const hc=c.wa*1.4,Rb=m?W*2.6:H*2.7;c.nb={R:Rb,y:H*(m?.405:.40),d:Math.asin(Math.min(.9,(m?W*.44:Math.min(W*.43,H*.92))/Rb))/7.5};c.ya=c.yh+hc*.5+H*(m?.045:.035);c.yb=c.ya+hc*(m?1.10:.92)}
 /* el parón: a la izquierda (o arriba) el texto; el resto, las 32. Arriba las que vienen de fuera, abajo las tuyas */
 {const fi=m||baj,co=m?4:8,fl=32/co,yT=m?H*(ph?.232:.20):M.pad+(baj?4:26),yB=H-(m?pie+(ph?4:14):baj?pie+2:M.pad+8),xL=m?M.pad:M.pad+W*(baj?.27:.265),aw=(W-M.pad-xL)/co,ah=(yB-yT-H*.014)/fl,w=fi?aw*.955:Math.min(aw*.94,ah*.95/1.4),th=fi?lim(ah*.93/w*300,130,360):420,gx=fi?aw:w*1.065,gy=fi?ah:w*1.4*1.05,ww=gx*co,x1=m?W/2:xL+(W-M.pad-xL)/2;
  c.tb={fi,th,w,p:Array.from({length:32},(_,i)=>{const o=(i+16)%32,f=Math.floor(o/co);return{x:x0+x1-W/2-ww/2+gx*(o%co+.5),y:-H/2+yT+gy*(f+.5)+(f>=fl/2?H*.014:0),w,r:0}})};
  const tk=[fi,Math.round(th),paIk].join();if(G.tk!==tk&&p3Tk!==tk){p3Tk=tk;if(fi){const K=lim(w*Math.min(devicePixelRatio||1,3)/300,.35,1.4);for(let i=0;i<32;i++)p3Ficha(i,K,Math.round(th));p3Aro('aro2',Math.round(th))}}
  c.zm=m?{x:M.pad,y:M.pad+(ph?26:20),w:an,h:yT-M.pad-(ph?30:30)}:{x:M.pad,y:M.pad+(baj?26:40),w:xL-M.pad*(baj?1.5:1.9)-8,h:H-2*M.pad-(baj?66:110)};c.sm=sb*(m?1:baj?.92:1);p3Pon(p3M,c.zm,m?f1*.86:lim(W*.048,22,96),c.sm);p3Z._i=-1;
  p3Bt.style.fontSize=lim(sb*(m?.94:.92),14,28)+'px';/* en un móvil muy estrecho pisaba el reproductor */p3Bt.style.padding=ph&&W<350?'.6em .42em .68em':'';const bw=p3Bt.offsetWidth,bh=p3Bt.offsetHeight;p3Bt.style.left=(m?W-M.pad-bw:M.pad)+'px';p3Bt.style.top=(m?H-M.pad-bh+(ph?2:0):H-M.pad-bh)+'px'}
 /* las notas: las 16 tuyas, en dos filas (o en cuatro) */{const wn=m?Math.min(an/4*.90,H*.128):Math.min(an/8*.90,H*.235),hn=wn*1.4,y=m?H*.085:H*.105;c.n4=Array.from({length:16},(_,i)=>({x:x0+(i%co-(co-1)/2)*wn*1.09,y:y+(Math.floor(i/co)-(16/co-1)/2)*hn*1.07,w:wn,r:(azar(i+5)-.5)*.05}))}}
let p3Tk='';
/* ── dónde está cada carta ── */
const p3Mz=(a,b,t)=>{if(t<=0)return{...a};if(t>=1)return{...b};const o={};for(const k in b)o[k]=mix(a[k],b[k],t);return o};
const p3Ta=u=>sua((u-CV-.48)/.44);/* las dos manos, a la vista */
function p3Negra(j,u){const c=paM.c3,k=j-7.5,b=c.nb,A=k*b.d,B=k*c.da,f=(R,a,y)=>({x:c.x0+R*Math.sin(a),y:y+R*(1-Math.cos(a)),r:a});return{...p3Mz(f(b.R,A,b.y),f(c.Ra,B,c.ya),p3Ta(u)),ry:0,z:2+j*.35,w:c.wa}}
function p3Mano(i,u){const c=paM.c3,a=(i-7.5)*c.da,fi=sua((u-CH-.05)/.45),y=mix(mix(c.yB,c.yL,sua((u-CD+.12)/.32)),c.yE,fi)+/* se aparta mientras no se usa */H*.085*sua((u-CE)/.4)*(1-fi),Y=mix(y,c.yb,p3Ta(u)*(1-fi));return{x:c.x0+c.Ra*Math.sin(a),y:Y+c.Ra*(1-Math.cos(a)),r:a,ry:0,z:i*.35,w:c.wa}}
/* de su sitio al parón (o al revés): por el camino, donde las cartas pasan a ser fichas, se giran */
const p3Pa=(a,b,q)=>{const p=p3Mz(a,b,q);if(q>0&&q<1){p.z+=Math.sin(q*Math.PI)*H*.10;if(paM.c3.tb.fi){p.ry=q<.5?q*Math.PI:(q-1)*Math.PI}}p.t=paM.c3.tb.fi&&q>=.5;return p};
const p3Gr=c=>({x:c.gx,y:c.gy,r:-.035,ry:0,z:H*.10,w:c.gw});
function p3Pose(i,u){const c=paM.c3,n=i>15,j=i%16,PI=Math.PI;let p,ord=j;
 if(!n){const t=lim((u-CB)/.24),e=1-t*t;if(u<CB)return null;p={x:c.x0+(azar(i+2)-.5)*3,y:c.dy-j*1.1-e*H*1.15,r:(azar(i)-.5)*.05+e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd};const F=p3Mano(j,u),q=sua((u-CC-j*.013)/.40);p=p3Mz(p,{...F,ry:PI},q);
  if(j<8){const a=CD+j*CP,s=sua((u-a)/.24)*(1-sua((u-a-CP*.90)/.30)),v=sua((u-a-.02)/.26);p=p3Mz({...F,ry:PI*(1-v)},p3Gr(c),s);if(u<a)p={...p3Mz(p,F,0),x:F.x,y:F.y,r:F.r,ry:PI,z:F.z,w:mix(p.w,F.w,1)};if(q<1)p=p3Mz({x:c.x0,y:c.dy-j*1.1,r:0,ry:PI,z:j*1.2,w:c.wd},{...F,ry:PI},q);if(t<1)p={x:c.x0,y:c.dy-j*1.1-e*H*1.15,r:e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd};if(s>0&&s<1)p.z+=Math.sin(s*PI)*H*.09;if(s>.02)ord=40+j}
  else if(u>CE-.05){const k=j-8,a=CE+k*.04,s=sua((u-a)/.36)*(1-sua((u-CF+.16-k*.018)/.34)),v=sua((u-a-.12)/.26);p=p3Mz({...F,ry:PI*(1-v)},{...c.fi[k],r:0,ry:PI*(1-v),z:H*.02},s);p.z+=Math.sin(v*PI)*H*.07;if(s>.02)ord=20+j}
  if(u>CG){const q=sua((u-CG-.06-j*.016)/.44),v=sua((u-CH-.05-j*.012)/.42),n=sua((u-CN-.04-j*.022)/.40),B={...c.tb.p[i],ry:0,z:1+j*.05},A=p3Mano(j,u);if(v<=0){p=p3Pa(p,B,q);if(q>.02)ord=20+j}else if(n<=0){p=p3Pa(B,A,v);p.t=c.tb.fi&&v<.5;ord=j}else{p=p3Mz(A,{...c.n4[j],ry:0,z:0},n);p.z+=Math.sin(n*PI)*H*.07;ord=j}}}
 else{const t0=CF+.10,t=lim((u-t0)/.24),e=1-t*t;if(u<t0)return null;const D={x:c.x0+(azar(i+2)-.5)*4,y:mix(c.ny,-H*.60,sua((u-CF-.90)/.30))-j*1.1-e*H*1.0,r:(azar(i)-.5)*.06-e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd*.92},q=P3E.indexOf(i),Mo=p3Negra(j,u);
  if(q>=0){const a=CF+1.0+q*CP,s=sua((u-a)/.20),v=sua((u-a)/.22),d=sua((u-a-CP*.88)/.30);p=p3Mz(p3Mz(D,{...p3Gr(c),r:.04-q*.03},s),Mo,d);p.ry=PI*(1-v);p.z+=Math.sin(s*PI)*H*.16+Math.sin(d*PI)*H*.06;ord=s>.02&&d<.98?44+q:j-20}
  else{const a=CF+1.0+3*CP+.02+j*.022,s=sua((u-a)/.36);p=p3Mz(D,Mo,s);p.ry=PI*(1-sua((u-a-.05)/.26));p.z+=Math.sin(s*PI)*H*.20;ord=s>=1?j-20:s>0?j+18:j}
  if(u>CG){const q=sua((u-CG-.02-j*.016)/.44),v=lim((u-CH+.02-j*.012)/.36);if(v>=1)return null;p=p3Pa(p,{...c.tb.p[i],ry:0,z:1+j*.05},q);ord=j+(q<1?4:0);p.y-=v*v*H*1.15;p.r-=v*v*.4*(azar(j)-.5)}}
 /* la tocada se levanta, las que afecta también y el resto se apaga; por la que se pasa el ratón, asoma */
 const e=p3Es[i];if(e>0&&u>CG){p.w*=1+e*(i===p3Se?.11:.045);p.z+=e*H*(i===p3Se?.030:.012);if(e>.03)ord=(i===p3Se?90:60)+i%16}else if(i===paHo&&p3Se<0&&p3Li(u))p.w*=1.045;
 p.o=ord;return p}
const p3Li=u=>u>CG+.62&&u<CH-.02;/* cuándo se pueden tocar */
/* lo marcado: p3Se la tocada (o la del ejemplo), p3Es de cada carta (-1 apagada · 0 · 1 marcada), p3T cuánto hace */
let p3Se=-1,p3T=0;const p3Es=new Float32Array(32);
function p3Marca(u,dt){let k=-1;if(p3Li(u))k=paSel>=0?paSel:u>CG+1.10&&u<CG+1.72?P3X[0]:u>CG+1.95&&u<CG+2.57?P3X[1]:-1;if(k!==p3Se){p3Se=k;p3T=0}p3T+=dt;const l=k<0?[]:P3J[k];for(let i=0;i<32;i++){const j=l.indexOf(i),v=k<0?0:i===k?1:j>=0?p3T>.26+j*.13?1:0:-1;p3Es[i]+=(v-p3Es[i])*(1-Math.exp(-dt*(v<0||k<0?9:15)));if(Math.abs(p3Es[i]-v)<.004)p3Es[i]=v}}
/* ── la escena ── */
function p3Dib(u,cx){const g=paW,G=paM,c=G.c3,ea=(a,d)=>sua((u-a)/d);
 /* la luz del pase: baja cuando hay que leer una carta y su línea */const F=paFo.pase,lee=Math.max(ea(CD-.1,.3)*(1-ea(CE-.06,.3)),ea(CF+.92,.25)*(1-ea(CV+.30,.4)),ea(CG,.4)*(1-ea(CH,.35)),ea(CH+.02,.35)*(1-ea(CN-.1,.3)));if(F.c)paLam(c.fo,F,{e:mix(.93,.40,lee),b:[.04,.0001]});
 if(u<CB)return;const L=[];for(let i=0;i<32;i++){const p=p3Pose(i,u);if(p&&p.y<H*.95&&p.y>-H*1.6&&Math.abs(p.x-cx)<W*.9)L.push([p.o,i,p])}L.sort((a,b)=>a[0]-b[0]);let hi=p3Se<0;
 for(const[,i,p]of L){/* los hilos, por debajo de las marcadas y por encima de las apagadas */if(!hi&&p.o>=60){hi=true;p3Hilos(L)}const T=paQ[(p.t?'t':'c')+i],e=p3Es[i];if(!T)continue;
  if(e>.02&&u>CG){const A=paQ[p.t?'aro2':'aro'];if(A)paPapel(A,p.w*1.08,{...PA0,ct:0,cb:0,x:p.x,y:p.y,r:p.r,z:p.z-1,al:Math.min(1,e*1.4)},.5)}
  if(u>CN&&i<16){const v=lim((u-CN-.56-i*.045)/.10),ma=P4N[i]<5;paMano(T,[[String(P4N[i]),44,392,118,-.06],...(ma?[['circ',64,352,54,0]]:[])],Math.round(v*(ma?14:2)))}
  paPapel(T,p.w,{...PA0,ct:p.t?0:.03,cb:p.t?0:.05,...p},e<0?mix(.10,-.72,-e):mix(.10,.30,e))}}
/* de la tocada a cada una de las que afecta */
function p3Hilos(L){const g=paW,A=paQ.aro,a=L.find(q=>q[1]===p3Se);if(!a||!A)return;paTex(A);g.uniform1f(paU.uM,10);g.uniform1f(paU.uA,1);g.uniform4f(paU.uB,1,1,1,1);P3J[p3Se].forEach((k,j)=>{const b=L.find(q=>q[1]===k);if(!b)return;const t=sua((p3T-.10-j*.13)/.22)*lim(p3Es[p3Se]*2);if(t<=0)return;const x=a[2].x,y=a[2].y,dx=(b[2].x-x)*t,dy=(b[2].y-y)*t,l=Math.hypot(dx,dy);paCu(x+dx/2,y+dy/2,l/2,Math.max(1.6,a[2].w*.018),Math.atan2(dy,dx),0,[0,0,0,0],[.48,.48,.52,.52]);paTr()})}
/* el golpe de la baraja y de las tres negras */
const p3Golpe=u=>{let s=0;for(const[a,f]of[[CB+.24,1],[CF+.34,1],[CF+1.18,.55],[CF+1.18+CP,.55],[CF+1.18+2*CP,.55]]){const t=u-a;if(t>0&&t<.35)s+=Math.sin(t*62)*Math.exp(-t*12)*11*f}return quieto?0:s};
/* ── textos ── */
const p3Tx=(o,e,s)=>{meLin(o.h,e,s);const v=sua(e*1.5-.5)*(1-sua(s*1.6)),q=v*100|0;if(o._o!==q){o._o=q;for(const x of[o.m,o.p]){x.style.opacity=v;x.style.visibility=v>0?'visible':'hidden'}}};
const m0=G=>G.m?W:lim(W*.050,22,100);
function p3Pinta(u,dt){const G=paM,en=(a,b,o,d=.40)=>{const f=u>a&&u<b+.3;p3Tx(o,f?lim((u-a)/d):0,lim((u-b)/.22))};
 en(CA+.34,CC-.06,p3A,.5);en(CC+.10,CD-.12,p3B);en(CE+.02,CF-.10,p3C);en(CF+.30,CF+.90,p3D);en(CV+.52,CG-.04,p3T2,.45);p3N.forEach((o,k)=>{const a=k<8?CD+k*CP:CF+1.0+(k-8)*CP;en(a+.08,a+CP*.93,o,.26)});
 en(CH+.34,CN-.10,p3E,.55);en(CN+.20,HE-.02,p3F);
 /* tocar */const li=p3Li(u);if(!li&&paSel>=0||Peli.on)paSel=-1;const a0=p3Se;p3Marca(u,dt);if(p3Se!==a0&&p3Se>=0)paSv=0;paSv+=((p3Se>=0?1:0)-paSv)*(1-Math.exp(-dt*11));if(paSv<.004)paSv=0;{const f=u>CG+.10&&u<CH+.3;p3Tx(p3M,f?lim((u-CG-.24)/.45):0,Math.max(lim((u-CH+.06)/.2),p3Se>=0?1:lim(paSv*2)))}{const v=u>CG+.62&&u<CH-.02?1:0;if(p3Bt._v!==v){p3Bt._v=v;p3Bt.style.opacity=v;p3Bt.style.visibility=v?'visible':'hidden'}}
 if(p3Se>=0&&p3Z._i!==p3Se){p3Z._i=p3Se;const p=PA_P[p3Se],l=P3J[p3Se].map(k=>PA_P[k][0][0]+PA_P[k][0].slice(1).toLowerCase());p3Z.m.textContent=G.m?'':PA_I.de[p3Se>15?1:0];p3Z.p.innerHTML=`${p[2]}<b class="p3af">${P3A.af}: ${l.map(x=>x.replace(/ /g,'\u00a0')).join(', ')}.</b>`;p3Z.t=`*${p[1]}.*`;p3Pon(p3Z,G.c3.zm,m0(G)*(G.m?.10:1),G.c3.sm)}p3Tx(p3Z,paSv>0&&p3Z._i>=0?lim(paSv*1.05):0,0)}
/* ── tocar una carta: viene, se lee, y la película espera ── */
let paHo=-1;const p3En=(X,Y)=>{const G=paM;if(!G||!G.cam||!p3Li(paPo))return-1;const C=G.cam,x=(X-W/2)/C.s+C.x,y=(Y-H/2)/C.s+C.y,b=G.c3.tb;let k=-1,d0=1e9;b.p.forEach((p,i)=>{const dx=Math.abs(x-p.x),dy=Math.abs(y-p.y);if(dx<p.w*.54&&dy<p.w*b.th/300*.54&&dx+dy<d0){d0=dx+dy;k=i}});return k};
pa.addEventListener('click',e=>{if(e.target.closest('a,button')||!p3Li(paPo))return;const k=p3En(e.clientX,e.clientY);if(k<0||k===paSel){paSel=-1;return}Peli.on=false;Peli.par=true;paSel=k});
pa.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){paR.x=e.clientX/W*2-1;paR.y=e.clientY/H*2-1;paHo=paSel<0?p3En(e.clientX,e.clientY):-1;pa.style.cursor=paHo>=0||paSel>=0?'pointer':''}});
const p3Guion=(U,q)=>[U(...q(CB+.72,2.9,1.5),...q(CC+.86,1.6,.9)),U(...[0,1,2,3,4,5,6,7].flatMap(k=>[[CD+k*CP+.32,k?.55:.9],[CD+k*CP+.44,.66]])),U(...q(CE+1.20,1.8,1.6)),U(...q(CF+.82,1.4,.6),...[0,1,2].flatMap(k=>[[CF+1.0+k*CP+.29,.6],[CF+1.0+k*CP+.43,.75]])),U(...q(CV+1.20,2.4,2.2)),
 /* el parón: el título, los dos ejemplos y a tocar */U(...q(CG+.96,2.2,1.9),...q(CG+1.40,.7,3.2),...q(CG+1.84,.6,.2),...q(CG+2.30,.6,3.2),...q(CG+2.75,.7,3.6)),U(...q(CH+1.02,2.0,2.4)),U(...q(CN+1.46,3.2,2.0))];
