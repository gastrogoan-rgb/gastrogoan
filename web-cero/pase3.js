/* ══ EL PASE · ETAPA 3 ══ Las áreas, en CARTAS («carta» ya son dos cosas en un restaurante). Contesta a «¿y qué me vas a mirar?».
   Cae un tapete verde sobre la mesa y encima la baraja: 16 blancas que dependen de él y 16 negras que le vienen de fuera.
   Las ocho del recorrido del cliente salen de una en una, con su línea; las ocho que lo sostienen, de golpe; las negras, tres en la cara y el resto, lluvia.
   Remate: no eliges las cartas que te tocan, eliges cómo juegas las tuyas. Al final se puede tocar cualquiera.
   Formato (carta crema, palo en las dos esquinas, dorso con filigrana y giro en perspectiva): eduardbodak.com. Iconos: Phosphor (MIT). */
const P3I={{PA_ICONOS}},P3A=PA_I.A,P3E=[21,22,28];/* las tres negras que se ven de cerca */
const p3G=(z,c='')=>p1El(p1Pg,'pa-g '+c,'<em></em><h3></h3><p></p>'),p3H=(t,c)=>{const e=p3G(0,c);return{e,m:e.children[0],h:e.children[1],p:e.children[2],t}};
const p3A=p3H(P3A.a,'a'),p3B=p3H(P3A.b,'a'),p3C=p3H(P3A.c,'a'),p3D=p3H(P3A.d,'a'),p3E=p3H(P3A.e1+' | '+P3A.e2,'a'),p3Z=p3H('','l');
const p3N=[0,1,2,3,4,5,6,7,...P3E].map((i,k)=>{const o=p3H(k<8?P3A.f[k]:PA_P[i][2].replace(/^(\S+ \S+) (.*)$/,'$1 *$2*'),'l');o.i=i;o.m.textContent=k<8?P3A.r:PA_P[i][1];return o});
/* ── imprenta ── */
const p3Rr=(x,a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
function p3Hoja(id,w,h,K,r,fondo,neg){const c=document.createElement('canvas');c.width=Math.round(w*K);c.height=Math.round(h*K);const x=c.getContext('2d');x.scale(c.width/w,c.height/h);p3Rr(x,0,0,w,h,r);x.clip();x.fillStyle=fondo;x.fillRect(0,0,w,h);x.fillStyle=x.createPattern(paRu(),'repeat');x.fillRect(0,0,w,h);const T=paQ[id]=paQ[id]||{};if(T.tx&&paW)paW.deleteTexture(T.tx);return Object.assign(T,{c,x,ar:h/w,TW:w,Hh:h,K,tx:null,n:-1,ba:null,neg,N:6})}
const p3Ic=(x,d,a,b,s,col,r=0)=>{x.save();x.translate(a,b);x.rotate(r);x.scale(s/256,s/256);x.translate(-128,-128);x.fillStyle=col;x.fill(new Path2D(d));x.restore()};
const p3Fa=()=>getComputedStyle(paL).fontFamily;
/* todos los nombres de un color, al mismo tamaño: el que admite la palabra más larga */const p3Fn=[54,54],p3Mide=()=>{const x=document.createElement('canvas').getContext('2d');PA_P.forEach((p,i)=>{const k=i>15?1:0;if(!i)p3Fn[0]=p3Fn[1]=48;for(const q of p[0].split(' ')){const w=q[0]+q.slice(1).toLowerCase();for(;p3Fn[k]>24;p3Fn[k]--){x.font=`700 ${p3Fn[k]}px ${p3Fa()}`;if(x.measureText(w).width<=226)break}}})};
function p3Cara(i,K){const n=i>15,T=p3Hoja('c'+i,300,420,K,24,n?'#17181a':'#faf8f2',n),x=T.x,t=n?'#f6f4ee':'#16171a',a=n?'#b3e2bf':'#4a6352',fa=p3Fa(),d=P3I.c[i];T.dorso=n?'d1':'d0';
 for(let k=0;k<2;k++){x.save();if(k){x.translate(300,420);x.rotate(Math.PI)}x.fillStyle=t;x.font=`700 40px ${fa}`;x.textAlign='center';x.fillText(String(i%16+1),38,56);p3Ic(x,d,38,86,32,a);x.restore()}
 p3Ic(x,d,150,164,146,a);/* el nombre, en una o dos líneas */const w=(PA_P[i][0][0]+PA_P[i][0].slice(1).toLowerCase()).split(' ');let f=p3Fn[n?1:0],L=[];for(;f>20;f-=2){x.font=`700 ${f}px ${fa}`;L=[];for(const q of w){const l=L.length-1;if(l>=0&&x.measureText(L[l]+' '+q).width<=226)L[l]+=' '+q;else L.push(q)}if(L.length<=2&&L.every(l=>x.measureText(l).width<=226))break}x.fillStyle=t;x.textAlign='center';L.forEach((l,k)=>x.fillText(l,150,(L.length>1?272:290)+k*f*1.02));return T}
function p3Dorso(n,K){const T=p3Hoja('d'+n,300,420,K,24,n?'#17181a':'#4a6352',n),x=T.x,a=n?'#b3e2bf':'#f6f4ee',A=P3I.a;x.strokeStyle=a;x.lineWidth=2.5;p3Rr(x,15,15,270,390,14);x.stroke();x.lineWidth=1.2;p3Rr(x,23,23,254,374,9);x.stroke();
 for(let f=0;f<9;f++)for(let c=0;c<6;c++){const X=47+c*41.2,Y=48+f*40.5,dc=Math.abs(X-150),df=Math.abs(Y-210);if(Math.hypot(dc,df)<72)continue;const s=(Y>210?1:0)*Math.PI;if((f+c)%2)p3Ic(x,A[(f*2+c)%A.length],X,Y,25,a,s);else{x.save();x.translate(X,Y);x.rotate(Math.PI/4);x.fillStyle=a;x.fillRect(-4,-4,8,8);x.restore()}}
 x.beginPath();x.arc(150,210,62,0,7);x.lineWidth=2.5;x.stroke();x.beginPath();x.arc(150,210,54,0,7);x.lineWidth=1.2;x.stroke();p3Ic(x,A[0],150,208,72,a);return T}
function p3Imprime(Kd,m){const Kg=lim(H*(m?.36:.58)/420*Kd,.8,1.7),Kp=Math.min(Kg,1.0);p3Mide();for(let i=0;i<32;i++)p3Cara(i,i<8||P3E.includes(i)?Kg:Kp);p3Dorso(0,Kp);p3Dorso(1,Kp)}
/* el fieltro se dibuja una vez y se repite: calcularlo en cada fotograma cansaba a los móviles flojos */
let p3Fi=null;const p3Fieltro=()=>{if(!p3Fi){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const a=Math.random()*7,l=2+Math.random()*7,X=Math.random()*256,Y=Math.random()*256;x.strokeStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${.05+Math.random()*.10})`;x.lineWidth=.6+Math.random()*.9;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*l,Y+Math.sin(a)*l,X+Math.cos(a+.7)*l*1.6,Y+Math.sin(a+.7)*l*1.6);x.stroke()}p3Fi={c}}paTex(p3Fi,0,true)};
/* ── medidas ── */
let sb3=18;const p3Pon=(o,z,f,sb,al='l')=>{o.e.style.width=z.w+'px';o.p.style.fontSize=sb+'px';o.m.style.fontSize=sb*.92+'px';const ex=(o.p.textContent?o.p.offsetHeight+sb*.55:0)+(o.m.textContent?sb*1.55:0);const g=paArma(o.h,o.t.replace(' ¦ ',paM.m?' | ':' '),z.w,z.h-ex,f,16);o.e.style.left=z.x+'px';o.e.style.top=z.y+(z.h-o.e.offsetHeight)*(al==='t'?0:.5)+'px';o._o=-1;return g};
function p3Medir(G){const {m,ph,baj,pie}=G,tb=m&&!ph,an=W-2*M.pad,x0=G.sc(0),sb=ph?lim(W*.047,15,20):tb?W*.033:lim(Math.min(W*.0195,H*.036),14,38);
 const zt={x:M.pad,y:M.pad+(ph?30:baj?2:14),w:an,h:m?H*.17:H*.19},f1=ph?W*.118:tb?W*.098:lim(Math.min(W*.058,H*.105),26,120);
 const c=G.c3={x0,wd:m?W*.36:Math.min(W*.155,H*.29),dy:m?H*.03:H*.075,gx:m?x0:x0-W*.225,gy:m?-H*.175:-H*.085,gw:(m?H*.335:H*.585)/1.4,wa:m?W*.205:Math.min(W*.105,H*.19),Ra:m?W*1.55:H*1.2,sp:m?W*.385:Math.min(W*.35,H*.72),yB:m?H*.24:H*.27,yL:m?H*.475:H*.505,yE:m?H*.318:H*.290,ny:m?-H*.02:-H*.015};
 c.da=Math.asin(Math.min(.95,c.sp/c.Ra))/7.5;
 for(const o of[p3A,p3B,p3C,p3D])p3Pon(o,zt,f1,sb);{const y=m?H*.355:H*.385,h=m?H*.235:H*.235;let f=f1*(m?.92:1);o1(p3E,{x:M.pad,y,w:an,h},f)}
 function o1(o,z,f){const L=[P3A.e1,P3A.e2];o.t=P3A.e1+' | '+P3A.e2;o.p.textContent=P3A.t;p3Pon(o,z,f,sb)}
 /* nombre y línea, junto a la carta grande */const zn=m?{x:M.pad,y:H*.515,w:an,h:H*.215}:{x:x0*0+W*.455,y:H*.16,w:W*.545-M.pad-W*.02,h:H*.50};c.zn=zn;let f=ph?W*.122:tb?W*.10:lim(Math.min(W*.066,H*.122),28,140),q=f*.80;for(let v=0;v<2;v++)p3N.forEach((o,k)=>{if(k<8)f=Math.min(f,p3Pon(o,zn,f,sb*(m?1:1.18)));else q=Math.min(q,p3Pon(o,zn,q,sb*(m?1:1.18)))});c.fz=q;sb3=sb*(m?1:1.12);p3Z._i=-1;
 /* las ocho que sostienen, en fila (o en dos) */const co=m?4:8,wr=m?Math.min(an/4*.94,H*.215/1.4):Math.min(an*.955/8*.94,H*.36),hr=wr*1.4;c.fi=Array.from({length:8},(_,k)=>({x:x0+(k%co-(co-1)/2)*wr*1.065,y:m?-H/2+zt.y+zt.h+H*.012+hr*(.5+Math.floor(k/4)*1.05):H*.02,w:wr}));
 /* el montón de las negras: caen arriba, de cualquier manera */c.mo=Array.from({length:16},(_,j)=>{const k=(j*7)%16,x=((k+.5)/16-.5)*(m?.98:.95)+(azar(j+3)-.5)*.05;return{x:x0+x*W,y:-H*.5+H*(m?.065+.17*azar(j*3+1):.02+.165*azar(j*3+1)),r:(azar(j*5+2)-.5)*1.3,w:c.wa*(m?1.08:1.12)}})}
/* ── dónde está cada carta ── */
const p3Mz=(a,b,t)=>{if(t<=0)return{...a};if(t>=1)return{...b};const o={};for(const k in b)o[k]=mix(a[k],b[k],t);return o};
function p3Mano(i,u){const c=paM.c3,a=(i-7.5)*c.da,y=mix(mix(c.yB,c.yL,sua((u-CD+.12)/.32)),c.yE,sua((u-CG+.10)/.42))+/* se aparta mientras no se usa */H*.085*sua((u-CE)/.4)*(1-sua((u-CG+.10)/.42));if(paM.m){/* en vertical, al final, en dos filas: así se puede tocar cada una */const q=sua((u-CG+.10)/.42);if(q>0){const a2=mix(a,(i%8-3.5)*c.da*2.05,q);return{x:c.x0+c.Ra*Math.sin(a2),y:y+c.Ra*(1-Math.cos(a2))-(i<8?H*.088*q:0),r:a2,ry:0,z:i*.35,w:c.wa}}}return{x:c.x0+c.Ra*Math.sin(a),y:y+c.Ra*(1-Math.cos(a)),r:a,ry:0,z:i*.35,w:c.wa}}
const p3Gr=c=>({x:c.gx,y:c.gy,r:-.035,ry:0,z:H*.10,w:c.gw});
function p3Pose(i,u){const c=paM.c3,n=i>15,j=i%16,PI=Math.PI;let p,ord=j;
 if(!n){const t=lim((u-CB)/.24),e=1-t*t;if(u<CB)return null;p={x:c.x0+(azar(i+2)-.5)*3,y:c.dy-j*1.1-e*H*1.15,r:(azar(i)-.5)*.05+e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd};const F=p3Mano(j,u),q=sua((u-CC-j*.013)/.40);p=p3Mz(p,{...F,ry:PI},q);
  if(j<8){const a=CD+j*CP,s=sua((u-a)/.24)*(1-sua((u-a-CP*.90)/.30)),v=sua((u-a-.02)/.26);p=p3Mz({...F,ry:PI*(1-v)},p3Gr(c),s);if(u<a)p={...p3Mz(p,F,0),x:F.x,y:F.y,r:F.r,ry:PI,z:F.z,w:mix(p.w,F.w,1)};if(q<1)p=p3Mz({x:c.x0,y:c.dy-j*1.1,r:0,ry:PI,z:j*1.2,w:c.wd},{...F,ry:PI},q);if(t<1)p={x:c.x0,y:c.dy-j*1.1-e*H*1.15,r:e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd};if(s>0&&s<1)p.z+=Math.sin(s*PI)*H*.09;if(s>.02)ord=40+j}
  else if(u>CE-.05){const k=j-8,a=CE+k*.04,s=sua((u-a)/.36)*(1-sua((u-CF+.16-k*.018)/.34)),v=sua((u-a-.12)/.26);p=p3Mz({...F,ry:PI*(1-v)},{...c.fi[k],r:0,ry:PI*(1-v),z:H*.02},s);p.z+=Math.sin(v*PI)*H*.07;if(s>.02)ord=20+j}
  p.y+=lim((u-HA-j*.012)/.40)**2*H*.9}
 else{const t0=CF+.10,t=lim((u-t0)/.24),e=1-t*t;if(u<t0)return null;const D={x:c.x0+(azar(i+2)-.5)*4,y:mix(c.ny,-H*.60,sua((u-CF-.90)/.30))-j*1.1-e*H*1.0,r:(azar(i)-.5)*.06-e*.5,ry:PI,z:j*1.2+e*H*.45,w:c.wd*.92},q=P3E.indexOf(i),Mo={...c.mo[j],ry:0,z:2+j*.35};
  if(q>=0){const a=CF+1.0+q*CP,s=sua((u-a)/.20),v=sua((u-a)/.22),d=sua((u-a-CP*.88)/.30);p=p3Mz(p3Mz(D,{...p3Gr(c),r:.04-q*.03},s),Mo,d);p.ry=PI*(1-v);p.z+=Math.sin(s*PI)*H*.16+Math.sin(d*PI)*H*.06;ord=s>.02&&d<.98?44+q:j+30}
  else{const a=CF+1.0+3*CP+.02+j*.022,s=sua((u-a)/.36);p=p3Mz(D,Mo,s);p.ry=PI*(1-sua((u-a-.05)/.26));p.z+=Math.sin(s*PI)*H*.20;ord=s>0?j+18:j}
  p.y-=lim((u-HA-j*.012)/.40)**2*H*.7}
 /* la que se toca viene hacia ti; por la que se pasa el ratón, asoma */
 if(paSv>0&&i===paSel){p=p3Mz(p,p3Gr(c),paSv);ord=60}else if(i===paHo&&paSv<=0&&p3Li(u)){p.x+=Math.sin(p.r)*p.w*.22;p.y-=Math.cos(p.r)*p.w*.22}
 p.o=ord;return p}
const p3Li=u=>u>CG+.55&&u<HA-.02;/* cuándo se pueden tocar */
/* ── la escena ── */
function p3Dib(u,cx){const g=paW,G=paM,c=G.c3,ea=(a,d)=>sua((u-a)/d);
 /* el tapete cae sobre la mesa */{const t=lim((u-CA-.02)/.44);p3Fieltro();g.uniform1f(paU.uM,11);g.uniform1f(paU.uC2,c.x0);g.uniform1f(paU.uA,1);g.uniform2f(paU.uL,mix(-H*.62,H*.85,t*t*(3-2*t)),t<1?H*.16*Math.sin(Math.min(1,t*1.5)*Math.PI):0);paCu(c.x0,0,W*.80,H*.62,0,0);paTr()}
 if(u<CB)return;const L=[];for(let i=0;i<32;i++){const p=p3Pose(i,u);if(p&&p.y<H*.95&&p.y>-H*1.6&&Math.abs(p.x-cx)<W*.9)L.push([p.o,i,p])}L.sort((a,b)=>a[0]-b[0]);
 for(const[,i,p]of L){const T=paQ['c'+i];if(T)paPapel(T,p.w,{...PA0,ct:.03,cb:.05,...p},paSv>0?(i===paSel?.25:mix(.10,-.66,paSv)):.10)}}
/* el golpe de la baraja y de las tres negras */
const p3Golpe=u=>{let s=0;for(const[a,f]of[[CB+.24,1],[CF+.34,1],[CF+1.18,.55],[CF+1.18+CP,.55],[CF+1.18+2*CP,.55]]){const t=u-a;if(t>0&&t<.35)s+=Math.sin(t*62)*Math.exp(-t*12)*11*f}return quieto?0:s};
/* ── textos ── */
const p3Tx=(o,e,s)=>{meLin(o.h,e,s);const v=sua(e*1.5-.5)*(1-sua(s*1.6)),q=v*100|0;if(o._o!==q){o._o=q;for(const x of[o.m,o.p]){x.style.opacity=v;x.style.visibility=v>0?'visible':'hidden'}}};
function p3Pinta(u,dt){const G=paM,en=(a,b,o,d=.40)=>{const f=u>a&&u<b+.3;p3Tx(o,f?lim((u-a)/d):0,lim((u-b)/.22))};
 en(CB+.26,CC-.06,p3A);en(CC+.10,CD-.12,p3B);en(CE+.02,CF-.10,p3C);en(CF+.30,CF+.90,p3D);p3N.forEach((o,k)=>{const a=k<8?CD+k*CP:CF+1.0+(k-8)*CP;en(a+.08,a+CP*.93,o,.26)});
 /* tocar */const li=p3Li(u);if(!li&&paSel>=0||Peli.on)paSel=-1;paSv+=((paSel>=0?1:0)-paSv)*(1-Math.exp(-dt*12));if(paSv<.004)paSv=0;{const f=u>CG+.10&&u<HA+.3;p3Tx(p3E,f?lim((u-CG-.10)/.55):0,Math.max(lim((u-HA+.10)/.22),lim(paSv*2)))}
 if(paSel>=0&&p3Z._i!==paSel){p3Z._i=paSel;const p=PA_P[paSel],n=paSel>15;p3Z.m.textContent=PA_I.de[n?1:0];p3Z.p.textContent=p[2];p3Z.t=n?`*${p[1]}*`:`*${p[1]}.*`;p3Pon(p3Z,G.c3.zn,G.c3.fz*1.25,sb3)}p3Tx(p3Z,paSv>0&&p3Z._i>=0?lim(paSv*1.05):0,0)}
/* ── tocar una carta: viene, se lee, y la película espera ── */
let paHo=-1;const p3En=(X,Y)=>{const G=paM;if(!G||!G.cam||!p3Li(paPo))return-1;const C=G.cam,x=(X-W/2)/C.s+C.x,y=(Y-H/2)/C.s+C.y;let b=-1,o=-1;for(let i=0;i<32;i++){if(i===paSel)continue;const p=p3Pose(i,paPo),dx=x-p.x,dy=y-p.y,cr=Math.cos(p.r),sr=Math.sin(p.r),a=dx*cr+dy*sr,d=-dx*sr+dy*cr;if(Math.abs(a)<p.w/2&&Math.abs(d)<p.w*.7&&p.o+(i>15?0:100)>o){o=p.o+(i>15?0:100);b=i}}return b};
pa.addEventListener('click',e=>{if(e.target.closest('a,button')||!p3Li(paPo))return;const k=p3En(e.clientX,e.clientY);if(paSel>=0){paSel=-1;if(k<0)return}if(k>=0){Peli.on=false;Peli.par=true;paSel=k;p3Z._i=-1;paSv=Math.min(paSv,.02)}});
pa.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){paR.x=e.clientX/W*2-1;paR.y=e.clientY/H*2-1;paHo=paSel<0?p3En(e.clientX,e.clientY):-1;pa.style.cursor=paHo>=0||paSel>=0?'pointer':''}});
const p3Guion=(U,q)=>[U(...q(CB+.80,2.5,1.2),...q(CC+.86,1.7,1.0)),U(...[0,1,2,3,4,5,6,7].flatMap(k=>[[CD+k*CP+.34,k?.60:.95],[CD+k*CP+.47,.66]])),U(...q(CE+1.20,1.9,2.0)),U(...q(CF+.82,1.5,.7),...[0,1,2].flatMap(k=>[[CF+1.0+k*CP+.30,.65],[CF+1.0+k*CP+.46,.75]])),U(...q(CG+.86,2.1,3.2))];
