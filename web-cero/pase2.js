/* ══ EL PASE · ETAPA 2 ══ El cambio en 30 días: «de ir tirando a ir a por todas».
   La hoja blanca es un MANTEL: se tira de él y el plato se queda. Debajo está la mesa de cualquier cierre, de noche.
   Corren los días y cada cosa del caos se va; debajo YA estaba la mesa puesta (las dos fotos son la misma mesa, calzadas al píxel: fotos-herramientas/mesas.py).
   mesaA = el caos · mesaB = la mesa puesta · mesaM = de quién es cada trozo · mesaS = los recortes que vuelan. */
const P2R={{PA_MESAS}},p2a=p1El(p1Pg,'p1x ce p2t'),p2d=p1El(p1Pg,'p2d',`<span>${PA_C.d}</span><b>1</b>`),p2b=p1El(p1Pg,'p1x p2t'),p2c=p1El(p1Pg,'p1x p2t');
/* cuándo se va cada cosa (0..1 del mes), hacia dónde y cómo: 'v' vuela, 's' se retira */
const P2V=[['llaves',.02,.5,-.6,'v'],['manoD',.05,.10,1,'s'],['manoI',.09,-.10,1,'s'],['recibos2',.24,1,-.1,'v'],['papeles',.38,-1,-.3,'v'],['recibos1',.54,1,-.6,'v'],['calcu',.68,-.4,-1,'v'],['cafe',.82,.3,-1,'s']];
const P2X=10;/* papeles sueltos que llueven encima */
function p2Medir(G){const {m,ph,pie}=G,tb=m&&!ph,an=W-2*M.pad,Q=paQ,alt=H-pie-(ph?10:8);
 const hp=m?H*.565:G.baj?H*.88:H*.94,wp=hp*1344/756,x0=G.sc(0);G.mt={x:x0,y:-H/2+(m?-H*.005:-H*.075)+hp/2,w:wp,h:hp};
 /* el plato: de la hoja a la mesa */const o=p1P,a=G.Dp;G.p2={X:parseFloat(o.style.left)+a/2,Y:parseFloat(o.style.top)+a/2,D:a,x:W/2,y:H/2+G.mt.y+hp*(.632-.5),d:wp*.250};
 /* la lluvia de papeles, por la zona de la foto */const y0=0,y1=m?H*.52:H*.66,si=m?[[.16,.10],[.80,.07],[.50,.05],[.93,.33],[.08,.36],[.88,.62],[.22,.72],[.66,.88],[.36,.93],[.05,.86]]:[[.075,.20],[.30,.10],[.545,.13],[.80,.60],[.955,.32],[.045,.70],[.665,.90],[.36,.42],[.20,.93],[.91,.90]],w=m?W*(tb?.20:.26):Math.min(W*.125,H*.235);
 G.T2=Array.from({length:P2X},(_,i)=>{const T=Q['x'+i],x=x0+(si[i][0]-.5)*W,y=-H/2+mix(y0,y1,si[i][1]),r=(azar(i*3+5)-.5)*1.1,u0=KG+.62+i*.085,uf=KI+.05+2.2*(.06+.86*((i*7)%P2X)/P2X),dx=(x-x0)*1.3+(azar(i+2)-.5)*W*.5;return{T,w,cl:.18,K:paKk(...paCae(u0,x,y,r,{cb:.45+azar(i)*.4,ct:.2+azar(i+6)*.3}),[uf,{}],[uf+.16,{z:H*.16,rx:-.35,on:.5,cb:1.2,r:r+.3},'s'],[uf+.52,{x:x+dx,y:y-H*.75,z:H*1.0,rx:-1.0,on:.9,r:r+(azar(i+9)-.5)*3,cb:1.6},'i'],[uf+.53,{al:0}])}});
 /* textos */const y=m?H*.585:G.baj?H*.695:H*.755,h=alt-y,po=(e,x,t)=>{e.style.left=x+'px';e.style.top=t+'px'};
 paArma(p2a,PA_C.t1,an,m?h*.92:h,m?W*(tb?.115:.128):Math.min(W*.075,h*.74),16);po(p2a,M.pad,y+(h-p2a.offsetHeight)*(m?.42:.5));
 const b=p2d.lastChild;b.style.width='auto';b.textContent='30';const nm=()=>p2d.scrollWidth;p2d.style.fontSize='100px';const w1=nm()/100;
 if(m){const f=Math.min(an/w1,h*(ph?.44:.46),W*.34);p2d.style.fontSize=f+'px';const hd=f*1.0,q=[[p2b,PA_C.t2],[p2c,PA_C.t3]];let g=W*(tb?.105:.128);for(let v=0;v<2;v++)for(const[e,t]of q)g=Math.min(g,paArma(e,t,an,h-hd-6,g,16));const hb=Math.max(p2b.offsetHeight,p2c.offsetHeight),yy=y+(h-hd-hb)*.45;po(p2d,M.pad,yy);po(p2b,M.pad,yy+hd);po(p2c,M.pad,yy+hd)}
 else{/* en un móvil tumbado, a los lados del reproductor */const lb=G.baj?W/2-82-M.pad:0;let f=G.baj?Math.min(lb/w1,(H-8-y)*.62):Math.min(W*.085,h*.80);for(let v=0;v<2;v++)for(const[e,t]of[[p2b,PA_C.t2],[p2c,PA_C.t3]]){f=Math.min(f,paArma(e,t,G.baj?lb:an-f*w1-W*.045,h,f,16));/* siempre en una línea */for(let k=0;k<16&&e._l.length>1;k++)f=paArma(e,t,G.baj?lb:an-f*w1-W*.045,h,f*.94,14)}p2d.style.fontSize=f+'px';const yy=y+((G.baj?H-8-y:h)-f*1.04)*.5;po(p2d,M.pad,yy);for(const e of[p2b,p2c]){e.style.textAlign='right';po(e,W-M.pad-parseFloat(e.style.width),yy)}}
 b.style.width=b.offsetWidth+'px';p2d._n=-1;for(const e of[p2a,p2b,p2c])meLin(e,0,0)}
/* cuánto mes ha pasado (0..1) */
const p2Mes=u=>{const t=lim((u-KI-.05)/2.2);return mix(t,sua(t),.35)};
function p2Pinta(u,ea,eo,ei){const G=paM,P=G.p2;
 /* el tirón del mantel */{const t=lim((u-KG-.04)/.36);G.tiro=t>0?t*t*H*1.3:0;p1Fo.style.opacity=u<KT?Math.min(1,t*5):0}
 /* el plato se queda; al final lo dibuja la escena */if(u>=KG-.12&&u<KT+.9){const q=ea(KG+.16,.56),w=u-KG-.05,x=mix(P.X,P.x,q),y=mix(P.Y,P.y,q),r=w>0?Math.sin(w*34)*.09*Math.exp(-w*6):0;G.pl={x,y,D:mix(P.D,P.d,q),r};p1P.style.transform=`translate(${(x-P.X).toFixed(1)}px,${(y-P.Y+(w>0?Math.sin(w*40)*7*Math.exp(-w*7):0)).toFixed(1)}px) rotate(${r.toFixed(3)}rad) scale(${(G.pl.D/P.D).toFixed(4)})`;p1P.style.opacity=1-ea(KG+.60,.10)}else p1P.style.opacity=1;
 const d=u>KG&&u<KT+.4,s=ei(KT-.06,.28);
 meLin(p2a,d?lim((u-KG-.62)/.46):0,lim((u-KH+.06)/.22));meLin(p2b,d?lim((u-KH-.20)/.40):0,lim((u-KJ+.14)/.20));meLin(p2c,d?lim((u-KJ-.04)/.40):0,s);
 {const k=d&&u>KH+.02?eo(KH+.04,.36)*(1-s):0,n=1+Math.floor(p2Mes(u)*29.0001);p1Vi(p2d,k>0);if(k>0){p2d.style.opacity=Math.min(1,k*1.4);p2d.style.transform=k<1?`translateY(${((1-k)*(s?-1:1)*.5).toFixed(3)}em)`:'';if(p2d._n!==n){p2d._n=n;p2d.lastChild.textContent=n}}}}
/* la forma del mantel mientras se lo llevan: el centro va por delante y los picos se quedan */
const p2Mantel=()=>{const G=paM,t=lim(G.tiro/(H*1.3)),b=G.L4+G.tiro,A=Math.sin(Math.min(1,t*1.6)*Math.PI)*H*.13,p=[];for(let i=0;i<=28;i++){const x=i/28,c=2*x-1;p.push(`${(x*100).toFixed(1)}% ${(b-A*c*c+Math.sin(x*21+t*7)*A*.10).toFixed(1)}px`)}return`polygon(${p.join()},100% 110%,0% 110%)`};
/* ── la mesa, en la escena ── */
function p2Spr(n,x,y,z,r,al,so,ti){const g=paW,G=paM,f=G.mt,q=P2R.med[n],F=paFo.mesaS,X=f.x+(q[0]-.5)*f.w+x,Y=f.y+(q[1]-.5)*f.h+y,hw=q[2]*f.w/2,hh=q[3]*f.w/2,e=q.slice(4);paTex(F);if(so>0){g.uniform1f(paU.uM,6);g.uniform1f(paU.uA,so*al);g.uniform4f(paU.uZ,.004+z*.00001,Math.min(6,2.4+z*.012),0,0);const d=z*.5+7;paCu(X+d*.6,Y+d,hw,hh,r,0,[0,0,0,0],e);paTr()}g.uniform1f(paU.uM,10);g.uniform1f(paU.uA,al);g.uniform4f(paU.uB,...ti,1);paCu(X,Y,hw,hh,r,z,[0,0,0,0],e);paTr()}
function p2Dib(u,cx){const g=paW,G=paM,f=G.mt,F=paFo,m=G.m,ea=(a,d)=>sua((u-a)/d);
 if(!paSin(u)){g.uniform1f(paU.uM,8);g.uniform1f(paU.uA,1);g.uniform2f(paU.uL,.12,.0001);paCu(f.x,0,Math.max(f.w/2+W*.22,W*.80),H*.9);paTr()}if(!F.mesaA.c||!F.mesaB.c||!F.mesaM.c||!F.mesaS.c)return;
 const s=p2Mes(u),fi=ea(KJ-.10,.45),en=ea(KG+.02,.5);/* la luz: de madrugada a servicio, y una vuelta por cada semana */const co=u>KI?Math.sin(s*Math.PI*8-Math.PI/2)*.5+.5:0,l=mix(.74,.98,s)+(u>KI&&s<1?co*.16*Math.sin(s*Math.PI):0)+fi*.20+Math.max(0,1-Math.abs(u-KJ-.12)/.16)*.16,ti=[l*mix(.88,1.06,s),l*mix(.95,1.0,s),l*mix(1.10,.94,s)].map(v=>v*mix(.35,1,en));
 const t=n=>{const v=P2V.find(q=>q[0]===n);return (u-KI-.05-2.2*v[1])/.46},P=P2R.orden.map(n=>sua(t(n)/(n[0]==='m'?.42:.24)));
 paTex(F.mesaA);paTex(F.mesaB,1);paTex(F.mesaM,2);g.uniform1f(paU.uM,9);g.uniform1fv(paU.uP,P);g.uniform4f(paU.uB,...ti,1);g.uniform2f(paU.uL,m?.001:.09,.05);paCu(f.x,f.y,f.w/2,f.h/2);paTr();
 /* las cosas que se van por debajo del plato */const va=(n,ma)=>{const q=P2V.find(v=>v[0]===n),k=lim(t(n)),e=k*k;if(k>=1||k<=0&&!ma)return;if(q[4]==='s')p2Spr(n,q[2]*W*.5*e,q[3]*H*(ma?.62:.9)*e,ma?k*30:0,q[2]*e*.5,1,ma?.42:.5,ti);else p2Spr(n,q[2]*W*.55*e,q[3]*H*.75*e,H*.95*e+Math.sin(k*Math.PI)*H*.10,(q[2]>0?1:-1)*e*1.9,1,.5*(1-k),ti)};
 /* el plato: el del último servicio, limpio y, el día 30, lleno */{const p=G.pl,q1=lim((s-.42)/.22),q2=lim((u-KJ+.12)/.50),d=p.D*(1+fi*.10),o={...PA0,s:1,so:.62*mix(.4,1,en),r:p.r},y=p.y-H/2-fi*f.h*.012;paFoto(q2>0?F.plato0:F.plato2,f.x+p.x-W/2,y,d,o,q2>0?F.plato1:q1>0?F.plato0:null,q2>0?q2:q1,l*mix(.90,.98,s))}
 va('manoI',1);va('manoD',1);
 /* abajo, oscuro: ahí va el texto */{const a=-H/2+H*(m?.48:G.baj?.56:.665),b=-H/2+H*(m?.575:G.baj?.72:.785);g.uniform1f(paU.uM,8);g.uniform1f(paU.uA,1);g.uniform2f(paU.uL,.12,(b-a)/(H*1.2));paCu(f.x,a+H*.6,Math.max(f.w/2+W*.22,W*.80),H*.6);paTr()}
 const pa=G.T2.filter(q=>u>q.K[0][0]).map(q=>[paKf(q.K,u),q]).filter(q=>q[0].al>0).sort((a,b)=>a[0].z-b[0].z);for(const[p,q]of pa)if(p.z<H*.05)paPapel(q.T,q.w,p,mix(-.18,.2,s));
 for(const n of['cafe','calcu','recibos1','recibos2','papeles','llaves'])va(n);for(const[p,q]of pa)if(p.z>=H*.05)paPapel(q.T,q.w,p,mix(-.18,.2,s))}
const p2Guion=(U,q)=>[U(...q(KG+1.18,2.9,1.5)),U(...q(KH+.80,1.5,1.2),...q(KJ+.70,5.4,2.2))];
