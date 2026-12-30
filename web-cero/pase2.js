/* ══ EL PASE · 2 ══ LA MESA DE TRABAJO Y LA SALA (fotos del dueño del 27/12, limpiadas y reveladas: fotos-herramientas/pase2.py)
   KG  se tira del mantel, se retira el plato y debajo está EL PLAN: cuatro semanas con su tarea, que se van dando por hechas. «Ahora te enseño cómo lo hacemos, en tan solo 30 días.»
   HI  «En estos dos días ponemos tu negocio patas arriba»: la sala, de noche; las cosas van cayendo en la mesa y, lo último, la silla. Las palabras se dan la vuelta
   HJ  «para poder ponerlo todo en orden»: cada cosa se va por donde vino, debajo ya está la mesa puesta, y se encienden las luces
   (pataV = la mesa vacía · pataA = todo encima · pataB = en orden, calzadas al píxel · pataM = de quién es cada trozo · pataS = los recortes que vuelan.) */
const P2R={{PA_PATAS}}.med,p2a=p1El(p1Pg,'p1x ce p2t'),p2z=p1El(p1Pg,'p1x ce p2t');
/* cuándo cae cada cosa y hacia dónde se va luego. ca: su canal en la máscara */
const P2V=[['cafe',.00,2,.25,-1],['carpeta',.13,1,-.35,-1],['calcu',.27,4,-.9,-.35],['papeles',.38,3,-1,-.2],['libreta',.50,6,.3,.9],['recB',.62,5,.5,-1],['recA',.66,5,-.2,-1],['rec2',.71,5,-.8,.5],['bola',.76,5,-.4,-1],['lapiz',.80,5,.1,1],['silla',1.02,0,.75,-.8]];
const P2C=HI+.22,P2S=P2C+1.02+.21;/* empieza a caer todo · la silla pega */
/* las cuatro esquinas, en la foto del plan: el papel y la nota verde */
const P2Q=[[.3535,.4560],[.6085,.3830],[.6440,.7700],[.3735,.8540]],P2N=[[.5388,.0991],[.6442,.1261],[.6357,.3117],[.5264,.2847]];
/* ── imprenta: el plan, con su letra de imprenta; los vistos, a mano ── */
function p2Imprime(m){const P=PA_I.pl,K=m?1:Math.min(1.35,Math.max(1,H/900)),w=1200,h=860,T=p2Lie('plan',w,h,K),x=T.x,fa=p3Fa(),tx=(t,a,b,f,p=400,an=1e4)=>{do{x.font=`${p} ${f}px ${fa}`;f-=1}while(x.measureText(t).width>an);x.fillText(t,a,b)};
 x.fillStyle='#1b1c1d';x.textBaseline='alphabetic';tx(P.t,96,112,66,700,700);x.textAlign='right';tx(P.d,1146,108,40,400);x.textAlign='left';x.fillRect(96,142,1050,4);T.L=[];
 P.s.forEach(([t,l],i)=>{const X=i%2?640:96,Y=i<2?210:540;x.fillStyle='#4a6352';tx(P.w+' '+(i+1),X,Y,30,700);x.fillStyle='#1b1c1d';tx(t,X,Y+50,42,700,500);l.forEach((q,j)=>{const y=Y+112+j*62;x.lineWidth=3;x.strokeStyle='#1b1c1d';x.globalAlpha=.6;x.strokeRect(X+2,y-29,32,32);x.globalAlpha=1;x.fillStyle='#1b1c1d';tx(q,X+54,y,37,400,450);T.L.push(['ok',X+5,y-36,38])})});
 const N=p2Lie('nota2',300,230,1),y=N.x;y.fillStyle='#20302a';y.textAlign='center';y.textBaseline='alphabetic';const L=P.n.split('|');let f=62;do{y.font=f+'px MANO';f--}while(Math.max(...L.map(q=>y.measureText(q.toUpperCase()).width))>250);L.forEach((q,i)=>y.fillText(q.toUpperCase(),150,115+(i-(L.length-1)/2)*f*1.25+f*.35))}
/* un papel transparente: solo la tinta, para que se vea el de la foto */
function p2Lie(id,w,h,K){const c=document.createElement('canvas');c.width=Math.round(w*K);c.height=Math.round(h*K);const x=c.getContext('2d');x.scale(c.width/w,c.height/h);const T=paQ[id]=paQ[id]||{};if(T.tx&&paW)paW.deleteTexture(T.tx);return Object.assign(T,{c,x,ar:h/w,TW:w,Hh:h,K,tx:null,n:-1,ba:null})}
function p2Medir(G){const {m,ph,pie}=G,tb=m&&!ph,an=W-2*M.pad,alt=H-pie-(ph?10:8);
 /* el plan: se ve entero y, luego, la cámara se le acerca */
 {const w=m?H*.60*2.323:Math.max(W*1.05,H*.66*2.323),h=w/2.323,cx=m?.500:.505,top=m?.02:.0;const f=G.pn={x:G.sc(0)+(m?(.5-cx)*w:0),y:0,w,h};f.y=-H/2+H*(m?.335:G.baj?.36:.385)-(.615-.5)*h;f.y=Math.min(f.y,-H/2+h/2-H*top);G.zp={x:f.x+(.500-.5)*w,y:f.y+(.615-.5)*h,sx:W/2,sy:H*(m?.335:G.baj?.36:.375),s:m?1.12:1.22}}
 /* la sala: la mesa, en lo que queda libre */
 {const w=m?H*.62*16/9:Math.max(W*1.05,H*1.04*16/9),h=w*9/16,cx=m?.535:.5;const f=G.mt={x:G.sc(7)+(m?(.5-cx)*w:0),y:0,w,h};f.y=Math.max(-H/2-h*.17+h/2,-H/2+H*(m?.36:G.baj?.40:.41)-(.56-.5)*h);f.y=Math.min(f.y,-H/2+h/2)}
 /* el plato: de la hoja a la mesa */const o=p1P,a=G.Dp;G.p2={X:parseFloat(o.style.left)+a/2,Y:parseFloat(o.style.top)+a/2,D:a,x:W/2,y:H*(m?.335:.385),d:m?W*.52:Math.min(W*.24,H*.42)};
 /* textos */const y=m?H*.655:G.baj?H*.66:H*.705,h=alt-y,po=(e,x,t)=>{e.style.left=x+'px';e.style.top=t+'px'};
 {let f=m?W*(tb?.100:.112):Math.min(W*.056,h*.42);for(let v=0;v<26;v++){paArma(p2a,PA_C.t1,an,1e5,f,f);paArma(p2z,PA_C.t2,an,1e5,f*(m?1.12:1.18),f);if(p2a.offsetHeight+p2z.offsetHeight<=h&&(m||p2a._l.length<2&&p2z._l.length<2)&&[p2a,p2z].every(e=>e._l.every(l=>l.offsetWidth<=an+1)))break;f*=.96}const hh=p2a.offsetHeight+p2z.offsetHeight,y2=y+(h-hh)*(m?.36:.42);po(p2a,M.pad,y2);po(p2z,M.pad,y2+p2a.offsetHeight)}for(const e of[p2a,p2z])meLin(e,0,0)}
/* las palabras, cuando la silla pega: media vuelta y así se quedan */
const p2Gi=u=>{const t=lim((u-P2S)/.50);return t<=0?0:t>=1?Math.PI:Math.PI*(1-Math.exp(-t*5.2)*Math.cos(t*7.4)*(1-t*.6))};
/* cada cosa que cae se nota; la silla, más */
const p2Golpe=u=>{if(quieto||u<P2C||u>HJ)return 0;let s=0;for(const[n,a]of P2V){const t=u-P2C-a-.20;if(t>0&&t<.34)s+=Math.sin(t*64)*Math.exp(-t*13)*(n==='silla'?13:n==='cafe'||n==='carpeta'||n==='libreta'?3:1.2)}return s};
function p2Pinta(u,ea,eo,ei){const G=paM,P=G.p2;
 /* el tirón del mantel */{const t=lim((u-KG-.04)/.36);G.tiro=t>0?t*t*H*1.3:0;p1Fo.style.opacity=Math.min(1,t*5)}
 /* el plato se queda un momento y se lo llevan */if(u>=KG-.12){const q=ea(KG+.12,.42),w=u-KG-.05,s=ei(KG+.60,.36),x=mix(P.X,P.x,q)+s*W*.85,y=mix(P.Y,P.y,q)-s*H*.05,r=(w>0?Math.sin(w*34)*.09*Math.exp(-w*6):0)+s*.7;p1P.style.transform=`translate(${(x-P.X).toFixed(1)}px,${(y-P.Y+(w>0?Math.sin(w*40)*7*Math.exp(-w*7):0)).toFixed(1)}px) rotate(${r.toFixed(3)}rad) scale(${(mix(P.D,P.d,q)/P.D).toFixed(4)})`}p1P.style.opacity=1;
 const d=u>KG&&u<HA+.4,s=lim((u-HA+.02)/.22);meLin(p2a,d?lim((u-KG-.72)/.46):0,s);meLin(p2z,d?lim((u-KG-1.20)/.40):0,s)}
/* la forma del mantel mientras se lo llevan: el centro va por delante y los picos se quedan */
const p2Mantel=()=>{const G=paM,t=lim(G.tiro/(H*1.3)),b=G.L4+G.tiro,A=Math.sin(Math.min(1,t*1.6)*Math.PI)*H*.13,p=[];for(let i=0;i<=28;i++){const x=i/28,c=2*x-1;p.push(`${(x*100).toFixed(1)}% ${(b-A*c*c+Math.sin(x*21+t*7)*A*.10).toFixed(1)}px`)}return`polygon(${p.join()},100% 110%,0% 110%)`};
/* ── en la escena ── */
function p2Spr(n,x,y,z,r,so){const g=paW,f=paM.mt,q=P2R[n],X=f.x+(q[0]-.5)*f.w+x,Y=f.y+(q[1]-.5)*f.h+y,hw=q[2]*f.w/2,hh=q[3]*f.h/2,e=q.slice(4);paTex(paFo.pataS);if(so>0){g.uniform1f(paU.uM,6);g.uniform1f(paU.uA,so);g.uniform4f(paU.uZ,.003+z*.00001,Math.min(6,2+z*.012),0,0);const d=z*.4+4;paCu(X+d*.5,Y+d*.8,hw,hh,r,0,[0,0,0,0],e);paTr()}g.uniform1f(paU.uM,10);g.uniform1f(paU.uA,1);g.uniform4f(paU.uB,1,1,1,1);paCu(X,Y,hw,hh,r,z,[0,0,0,0],e);paTr()}
function p2Dib(u,cx){const g=paW,G=paM,F=paFo,m=G.m,ea=(a,d)=>sua((u-a)/d);
 if(u<HA+.8){const f=G.pn;if(!F.plan.c)return;paLam(f,F.plan,{e:mix(.25,1,ea(KG+.02,.5)),b:m?[.001,.04]:[.05,.05]});
  /* el plan, impreso en su papel; las tareas se van dando por hechas y la mano, por encima */const T=paQ.plan;paMano(T,T.L,Math.floor(lim((u-KG-1.15)/1.05)*(T.L.length*6)));T.tinta='#2f6e4a';paMalla(paQ.nota2,paEn(f,P2N),.82,[1,1,1],4);paMalla(T,paEn(f,P2Q),.90,[1,1,1]);
  if(F.mano.c){const w=.2942*f.w,h=w*F.mano.ar;paTex(F.mano);g.uniform1f(paU.uM,10);g.uniform1f(paU.uA,1);g.uniform4f(paU.uB,1,1,1,1);paCu(f.x+(.1176-.5)*f.w+w/2,f.y+(.6445-.5)*f.h+h/2,w/2,h/2);paTr()}
  paNoche(m?.56:G.baj?.52:.60,m?.66:G.baj?.70:.76,0);return}
 if(![F.pataA,F.pataB,F.pataV,F.pataM,F.pataS].every(q=>q.c))return;const f=G.mt,b=m?[.001,.04]:[.03,.03];
 /* primero cae todo; después se va, en orden contrario */if(u<HJ){const P=new Float32Array(8);for(const[n,a,c]of P2V)P[c]=Math.max(P[c],n==='lapiz'||c!==5?sua((u-P2C-a-.19)/.05):0);paLam(f,F.pataV,{S:F.pataA,M:F.pataM,P,b});for(const[n,a]of P2V){const t=(u-P2C-a)/.20;if(t<=0||P[P2V.find(v=>v[0]===n)[2]]>=1)continue;const k=Math.min(1,t),e=1-k*k,i=azar(a*50+3)-.5;p2Spr(n,i*W*.10*e,-H*.95*e,H*.75*e,i*2.2*e,.42*k)}}
 else{const o=[...P2V].reverse(),P=new Float32Array(8),t0=i=>HJ+.34+i*.105;o.forEach(([n,,c],i)=>{const v=sua((u-t0(i)-.02)/.16);P[c]=c===5&&n!=='lapiz'?P[c]:Math.max(P[c],v)});P[7]=ea(HJ+1.45,.55);paLam(f,F.pataA,{S:F.pataB,M:F.pataM,P,b});o.forEach(([n,,c,dx,dy],i)=>{const k=lim((u-t0(i))/.46);if(k<=0&&!(c===5&&P[5]>0)||k>=1)return;const e=k*k;p2Spr(n,dx*W*.60*e,dy*H*.80*e,H*.55*e+Math.sin(k*Math.PI)*H*.10,(dx>0?1:-1)*e*1.7,.34*(1-k))})}
 paNoche(m?.50:G.baj?.46:.54,m?.63:G.baj?.66:.70,7)}
/* lo que se lee en cada momento */
const p2Guion=(U,q)=>[U(...q(KG+1.06,2.6,.5),...q(KG+1.62,1.5,.8),...q(KG+2.24,2.0,1.4))];
const p2GuionB=(U,q)=>[U([P2C+.95,2.3],[P2S+.52,1.0],[P2S+.52,1.7],[HJ+.72,1.2],[HJ+2.02,2.9],[HJ+2.02,2.0])];
