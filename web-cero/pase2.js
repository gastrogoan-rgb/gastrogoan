/* ══ EL PASE · 2 ══ LA MESA, que es el negocio. Sale tres veces y siempre es la misma:
   KG  se tira del mantel, el plato se queda y debajo está la mesa de cualquier cierre, de noche: «Ahora te enseño cómo lo hacemos, en tan solo 30 días.»
   HI  «En estos dos días ponemos tu negocio patas arriba»: se da la vuelta entera. HJ «para poder ponerlo todo en orden»: vuelve a su sitio
   HK  días 3 a 30, con el contador en marcha: cada cosa del caos se va; debajo YA estaba la mesa puesta. HM se acaba de poner y llega el plato
   (las dos fotos son la misma mesa, calzadas al píxel: fotos-herramientas/mesas.py). mesaA = el caos · mesaB = la mesa puesta · mesaM = de quién es cada trozo · mesaS = los recortes que vuelan. */
const P2R={{PA_MESAS}},p2a=p1El(p1Pg,'p1x ce p2t'),p2z=p1El(p1Pg,'p1x ce p2t'),p2d=p1El(p1Pg,'p2d',`<span>${PA_C.d}</span><b>1</b>`),p2b=p1El(p1Pg,'p1x p2t'),p2c=p1El(p1Pg,'p1x p2t');
/* cuándo se va cada cosa (0..1 del mes), hacia dónde y cómo: 'v' vuela, 's' se retira */
const P2V=[['llaves',.02,.5,-.6,'v'],['manoD',.05,.10,1,'s'],['manoI',.09,-.10,1,'s'],['recibos2',.24,1,-.1,'v'],['papeles',.38,-1,-.3,'v'],['recibos1',.61,1,-.6,'v'],['calcu',.72,-.4,-1,'v'],['cafe',.86,.3,-1,'s']];
const P2C=1.31;/* hasta dónde llega el primer tramo, de 2.2 */
function p2Medir(G){const {m,ph,pie}=G,tb=m&&!ph,an=W-2*M.pad,Q=paQ,alt=H-pie-(ph?10:8);
 const hp=m?H*.565:G.baj?H*.88:H*.94,wp=hp*1344/756;G.mt={x:G.sc(0),y:-H/2+(m?-H*.005:-H*.095)+hp/2,w:wp,h:hp};
 /* el plato: de la hoja a la mesa */const o=p1P,a=G.Dp;G.p2={X:parseFloat(o.style.left)+a/2,Y:parseFloat(o.style.top)+a/2,D:a,x:W/2,y:H/2+G.mt.y+hp*(.632-.5),d:wp*.250};
 /* textos */const y=m?H*.585:G.baj?H*.66:H*.690,h=alt-y,po=(e,x,t)=>{e.style.left=x+'px';e.style.top=t+'px'};
 /* lo de los 30 días, en dos tiempos */{let f=m?W*(tb?.100:.112):Math.min(W*.056,h*.40);for(let v=0;v<26;v++){paArma(p2a,PA_C.t1,an,1e5,f,f);paArma(p2z,PA_C.t2,an,1e5,f*(m?1.12:1.18),f);if(p2a.offsetHeight+p2z.offsetHeight<=h&&(m||p2a._l.length<2&&p2z._l.length<2)&&[p2a,p2z].every(e=>e._l.every(l=>l.offsetWidth<=an+1)))break;f*=.96}const hh=p2a.offsetHeight+p2z.offsetHeight,y2=y+(h-hh)*(m?.36:.42);po(p2a,M.pad,y2);po(p2z,M.pad,y2+p2a.offsetHeight)}
 const b=p2d.lastChild;b.style.width='auto';b.textContent='30';const nm=()=>p2d.scrollWidth;p2d.style.fontSize='100px';const w1=(p2d.style.width='auto',nm()/100);
 /* el contador y, debajo, lo que se hace */
 {const x1=m?M.pad:W*.07,w=W-2*x1,z=G.baj?H-6-y:h;const fd=m?Math.min(an/w1*.74,z*.36):z*(G.baj?.42:.46);p2d.style.fontSize=fd+'px';const hd=fd*1.02;p2d.style.width=w+'px';p2d.style.textAlign=G.baj?'left':'center';let f=m?W*(tb?.092:.105):Math.min(W*.056,(z-hd)*.72);for(const[e,t]of[[p2b,PA_I.T[9][0]],[p2c,PA_I.T[11][0]]].map(([e,t])=>[e,m?t.replace(' *',' | *'):t])){const w2=G.baj?W/2-96-x1:w;let g=paArma(e,t,w2,z-hd-2,f,13);if(!m&&!G.baj)for(let k=0;k<20&&e._l.length>1;k++)g=paArma(e,t,w2,z,g*.95,14);if(e===p2b)f=g*(m?1:1.02)}
  /* el contador, a la misma altura en los dos; el bloque, centrado con el más alto */const hh=hd+Math.max(p2b.offsetHeight,p2c.offsetHeight),yy=y+Math.max(0,(z-hh)*(m?.40:.5));po(p2d,x1,yy);for(const e of[p2b,p2c]){e.style.textAlign=G.baj?'left':'center';po(e,x1,yy+hd)}}
 b.style.width=b.offsetWidth+'px';p2d._n=-1;for(const e of[p2a,p2z,p2b,p2c])meLin(e,0,0)}
/* el reloj del mes, en dos tramos (0..2.2 y lo que tarda en irse lo último), y cuánto mes ha pasado (0..1) */
const p2Re=u=>u<HM?lim(u-HK-.62,-1,P2C):P2C+lim((u-HM-.62)*.62,0,1.5),p2Mes=u=>lim(p2Re(u)/2.2);
/* cuánto está girada la mesa: media vuelta de golpe, aguanta así, y la otra media */
const p2Gi=u=>{const a=lim((u-HI-1.02)/.52),b=lim((u-HJ-.40)/.56),g=t=>t<=0?0:t>=1?1:1-Math.exp(-t*5.2)*Math.cos(t*7.4)*(1-t*.6);return Math.PI*(g(a)+g(b))};
function p2Pinta(u,ea,eo,ei){const G=paM,P=G.p2;
 /* el tirón del mantel */{const t=lim((u-KG-.04)/.36);G.tiro=t>0?t*t*H*1.3:0;p1Fo.style.opacity=Math.min(1,t*5)}
 /* el plato se queda; al final lo dibuja la escena */if(u>=KG-.12){const q=ea(KG+.16,.56),w=u-KG-.05,x=mix(P.X,P.x,q),y=mix(P.Y,P.y,q),r=w>0?Math.sin(w*34)*.09*Math.exp(-w*6):0;G.pl={x,y,D:mix(P.D,P.d,q),r};p1P.style.transform=`translate(${(x-P.X).toFixed(1)}px,${(y-P.Y+(w>0?Math.sin(w*40)*7*Math.exp(-w*7):0)).toFixed(1)}px) rotate(${r.toFixed(3)}rad) scale(${(G.pl.D/P.D).toFixed(4)})`;p1P.style.opacity=1-ea(KG+.60,.10)}else p1P.style.opacity=1;
 const d=u>KG&&u<HA+.4,s=lim((u-HA+.02)/.22);meLin(p2a,d?lim((u-KG-.62)/.46):0,s);meLin(p2z,d?lim((u-KG-1.02)/.40):0,s);
 {const x=u>HK&&u<JA+.4,s1=lim((u-HL+.06)/.22),s2=lim((u-JA+.04)/.22);meLin(p2b,x&&u<HL+.3?lim((u-HK-.42)/.42):0,s1);meLin(p2c,x&&u>HM?lim((u-HM-.46)/.42):0,s2);
  const k=!x?0:u<HL+.3?eo(HK+.22,.36)*(1-s1):u>HM?eo(HM+.34,.36)*(1-s2):0,q=s1>0&&u<HL+.3||s2>0,n=Math.min(30,3+Math.floor(p2Mes(u)*27.0001));p1Vi(p2d,k>0);if(k>0){p2d.style.opacity=Math.min(1,k*1.4);p2d.style.transform=k<1?`translateY(${((1-k)*(q?-1:1)*.5).toFixed(3)}em)`:'';if(p2d._n!==n){p2d._n=n;p2d.lastChild.textContent=n}}}}
/* la forma del mantel mientras se lo llevan: el centro va por delante y los picos se quedan */
const p2Mantel=()=>{const G=paM,t=lim(G.tiro/(H*1.3)),b=G.L4+G.tiro,A=Math.sin(Math.min(1,t*1.6)*Math.PI)*H*.13,p=[];for(let i=0;i<=28;i++){const x=i/28,c=2*x-1;p.push(`${(x*100).toFixed(1)}% ${(b-A*c*c+Math.sin(x*21+t*7)*A*.10).toFixed(1)}px`)}return`polygon(${p.join()},100% 110%,0% 110%)`};
/* ── la mesa, en la escena ── */
function p2Spr(n,x,y,z,r,al,so,ti){const g=paW,G=paM,f=G.mt,q=P2R.med[n],F=paFo.mesaS,X=f.x+(q[0]-.5)*f.w+x,Y=f.y+(q[1]-.5)*f.h+y,hw=q[2]*f.w/2,hh=q[3]*f.w/2,e=q.slice(4);paTex(F);if(so>0){g.uniform1f(paU.uM,6);g.uniform1f(paU.uA,so*al);g.uniform4f(paU.uZ,.004+z*.00001,Math.min(6,2.4+z*.012),0,0);const d=z*.5+7;paCu(X+d*.6,Y+d,hw,hh,r,0,[0,0,0,0],e);paTr()}g.uniform1f(paU.uM,10);g.uniform1f(paU.uA,al);g.uniform4f(paU.uB,...ti,1);paCu(X,Y,hw,hh,r,z,[0,0,0,0],e);paTr()}
function p2Dib(u,cx){const g=paW,G=paM,f=G.mt,F=paFo,m=G.m,ea=(a,d)=>sua((u-a)/d);f.x=G.sc(u<HA+.8?0:u<HL+.8?7:9);
 if(!paSin(u)){g.uniform1f(paU.uM,8);g.uniform1f(paU.uA,1);g.uniform2f(paU.uL,.12,.0001);paCu(f.x,0,Math.max(f.w/2+W*.22,W*.80),H*.9);paTr()}if(!F.mesaA.c||!F.mesaB.c||!F.mesaM.c||!F.mesaS.c)return;
 const s=p2Mes(u),fi=ea(P2F,.5),en=ea(KG+.02,.5),gi=p2Gi(u);if(gi)g.uniform4f(paU.uG,Math.cos(gi),Math.sin(gi),f.x,f.y);/* la luz: de madrugada a servicio, y una vuelta por cada semana */const co=u>HK?Math.sin(s*Math.PI*8-Math.PI/2)*.5+.5:0,l=mix(.74,.98,s)+(u>HK&&s<1?co*.16*Math.sin(s*Math.PI):0)+fi*.20,ti=[l*mix(.88,1.06,s),l*mix(.95,1.0,s),l*mix(1.10,.94,s)].map(v=>v*mix(.35,1,en));
 const t=n=>{const v=P2V.find(q=>q[0]===n);return (p2Re(u)-2.2*v[1])/.46},P=P2R.orden.map(n=>sua(t(n)/(n[0]==='m'?.42:.24)));
 paTex(F.mesaA);paTex(F.mesaB,1);paTex(F.mesaM,2);g.uniform1f(paU.uM,9);g.uniform1fv(paU.uP,P);g.uniform4f(paU.uB,...ti,1);g.uniform2f(paU.uL,m?.001:.09,.05);paCu(f.x,f.y,f.w/2,f.h/2);paTr();
 /* las cosas que se van por debajo del plato */const va=(n,ma)=>{const q=P2V.find(v=>v[0]===n),k=lim(t(n)),e=k*k;if(k>=1||k<=0&&!ma)return;if(q[4]==='s')p2Spr(n,q[2]*W*.5*e,q[3]*H*(ma?.62:.9)*e,ma?k*30:0,q[2]*e*.5,1,ma?.42:.5,ti);else p2Spr(n,q[2]*W*.55*e,q[3]*H*.75*e,H*.95*e+Math.sin(k*Math.PI)*H*.10,(q[2]>0?1:-1)*e*1.9,1,.5*(1-k),ti)};
 /* el plato: el del último servicio, limpio y, el día 30, lleno */{const p=G.pl,q1=lim((s-.42)/.18),q2=lim((u-P2F-.02)/.50),d=p.D*(1+fi*.10),o={...PA0,s:1,so:.62*mix(.4,1,en),r:p.r},y=p.y-H/2-fi*f.h*.012;paFoto(q2>0?F.plato0:F.plato4,f.x+p.x-W/2,y,d,o,q2>0?F.plato1:q1>0?F.plato0:null,q2>0?q2:q1,Math.min(1.0,l*mix(.90,.98,s)))}
 va('manoI',1);va('manoD',1);for(const n of['cafe','calcu','recibos1','recibos2','papeles','llaves'])va(n);if(gi)g.uniform4f(paU.uG,1,0,0,0);
 /* abajo, oscuro: ahí va el texto */{const a=-H/2+H*(m?.48:G.baj?.53:.585),b=-H/2+H*(m?.575:G.baj?.68:.725);g.uniform1f(paU.uM,8);g.uniform1f(paU.uA,1);g.uniform2f(paU.uL,.12,(b-a)/(H*1.2));paCu(f.x,a+H*.6,Math.max(f.w/2+W*.22,W*.80),H*.6);paTr()}
}
const P2F=HM+2.42;/* cuando la mesa ya está y llega el plato */
const p2Guion=(U,q)=>[U(...q(KG+.98,2.4,.6),...q(KG+1.55,1.2,1.7))];
const p2GuionB=(U,q)=>[U(...q(HI+.98,2.1,.5),...q(HI+1.58,1.0,1.0),...q(HJ+.36,1.4,.25),...q(HJ+1.05,1.1,1.9)),U(...q(HK+.72,1.6,.6),[HK+1.98,3.8,.2],[HK+1.98,.7])];
const p2GuionC=(U,q)=>[U(...q(HM+.95,1.9,.5),[HM+2.35,4.6,.2],[P2F+.60,1.4],[P2F+.60,2.0])];
