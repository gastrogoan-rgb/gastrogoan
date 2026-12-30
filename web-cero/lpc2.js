/* ── 2 · los tres formatos ── suben tres puertas, cada una con su vídeo; luego se abre una detrás de otra. Se tocan */
A.s0=A.s+.98;A.sd=1.20;A.o=A.s0+3*A.sd-.06;
const VS=[['eventos',.42],['catas',.46],['chef',.62]],s3=el(fi,'lp-c'),pu=VS.map(([k,q],i)=>{const e=el(s3,'lp-c lp-pu'),v=plano(e,k,q),so=el(e,'lp-so'),n=el(e,'lp-n',T.s3[i].ti.replace(/\*(.*?)\*/,'<b>$1</b>'),'button'),t=texto(e),tg=el(t.e,'lp-tg',T.s3[i].tg.map(x=>`<span>${x}</span>`).join(''));n.type='button';t.g=tg;e.addEventListener('click',()=>Q.salta(A.s0+i*A.sd+.62,true));return{e,v,so,n,t,tg}}),so3=el(s3,'lp-so ar'),h3=el(s3,'lp-h lp-h3','','h3');
mide.push(G=>{const{m,baj,an,fp}=G;paArma(h3,T.s1.tr,m?an:W*.9,H*.2,m?W*.094:Math.min(W*.052,H*.095),22);G.h3=h3.offsetHeight;
 pu.forEach((p,i)=>{p.tg.style.fontSize=lim(fp*.84,13,26)+'px';compon(p.t,T.s3[i].ti,T.s3[i].p,m?an:W*.60,H*(m?.30:.46),m?W*.150:Math.min(W*.094,H*.175),28);p.n.style.fontSize=(m?lim(W*.066,20,44):lim(W*.0240,17,48))+'px';p.nw=p.n.offsetWidth;p.nh=p.n.offsetHeight})});
/* cuánto ocupa cada puerta (de 0 a 1), en cada momento: iguales, y luego una abierta y dos rendijas */
const reparto=u=>{const r=G.m?.075:.065,B=[[1/3,1/3,1/3],[1-2*r,r,r],[r,1-2*r,r],[r,r,1-2*r],[0,0,1]],K=[A.s0-.20,A.s0+A.sd-.20,A.s0+2*A.sd-.20,A.o-.34];let R=B[0];K.forEach((a,i)=>{const k=X(a,i===3?.34:.52,u);if(k>0)R=R.map((v,j)=>mix(v,B[i+1][j],k))});return R};
function p3(u){const a=A.s,on=u>a&&u<A.o+.60;ve(s3,on?1:0);pu.forEach((p,i)=>rueda(p.v,on&&(i===2||u<A.o),u,a));if(!on)return;const{m,x,yb}=G,R=reparto(u),L=m?H:W;let c=0;/* al final, la del chef se estrecha y deja sitio a las ocasiones */const q0=X(A.o,.56,u),qx=q0*(m?0:W-G.ow),qy=q0*(m?H-G.oh:0);
 pu.forEach((p,i)=>{const w=R[i]*L,e=X(a+i*.09,.56,u),b=lim((R[i]-1/3)/.5),x0=c,x1=c+w,ce=(x0+x1)/2;c=x1;const j=.6;ve(p.e,w>.5&&e>0?1:0);if(w<=.5||e<=0)return;
  /* suben en escalera */const y=(1-e)*(m?H*.5:H);if(m)tapa(p.e,Math.min(H,x0+(i?j:0)+(1-e)*(H-x0)),0,Math.max(H-x1+(i<2?j:0),qy),0);else tapa(p.e,(1-e)*H,W-x1+(i<2?j:0),0,Math.max(x0+(i?j:0),qx));
  /* el vídeo se corre para que lo bueno quede dentro de su puerta */const d=ce-L/2,q=mix(1.04,1.10,b)-.05*S(A.s0+i*A.sd,1.2,u);p.d=d;po(p.v.d,m?0:d*.94+qx/2,m?d*.94+y*.3-qy/2:y*.35,Math.max(q,1),0,1);
  /* la que no es, un poco más oscura */p.so.style.setProperty('--t',(.10+.34*(1-b)*S(A.s0-.2,.4,u)).toFixed(3));
  const t0=A.s0+i*A.sd,ab=i===2?A.o-.10:t0+A.sd-.18,nm=e*(1-S(A.s0-.24,.16,u));ve(p.n,nm*S(a+.34+i*.09,.2,u));if(p.n._o){const z=S(a+.34+i*.09,.3,u);po(p.n,m?x:x0+W*.022,(m?Math.min(x1-H*.020,yb):yb)-p.nh+(1-z)*30,1,0,p.n._o)}
  dice(p.t,u,t0+.10,ab,m?x:Math.max(x,x0+W*.030),(m?Math.min(x1-H*.022,yb):yb)-p.t.a)});
 ve(so3,S(a+.1,.3,u)*(1-S(A.s0-.24,.2,u)));meLin(h3,lim((u-a-.26)/.36),lim((u-A.s0+.24)/.16));po(h3,x,m?M.pad+52:M.pad+58,1,0,h3._e?1:0)}
/* ── 3 · para qué ocasión ── a un lado la foto, que cambia empujando; al otro, para qué y cuántos */
A.od=.70;A.d=A.o+.36+5*A.od;
const s5=el(fi,'lp-c lp-os'),/* el fondo va debajo de los formatos: la última puerta se estrecha y lo deja ver */c5=el(fi,'lp-c'),co5=(fi.insertBefore(c5,s3),el(c5,'lp-co')),fo5=FO5.map(k=>im(co5,k)),ma5=el(s5,'lp-ma'),f5=FO5.map(k=>{const e=el(ma5,'lp-fo');return{e,i:im(e,k)}}),n5=el(s5,'lp-pa sue',T.s5.pa,'p'),t5=T.s5.O.map(()=>el(s5,'lp-h','','h3')),nu5=el(s5,'lp-nu',`<b>2</b><span>${T.s5.pe}</span>`),b5=nu5.firstChild;
mide.push(G=>{const{m,x,an,fp}=G;G.ow=m?W:W*.52;G.oh=m?H*.52:H;ma5.style.cssText+=`;width:${G.ow}px;height:${G.oh}px;left:${m?0:W-G.ow}px;top:0`;const w=m?an:W-G.ow-x-W*.03;nu5.style.fontSize=(m?W*.052:lim(Math.min(W*.021,H*.040),14,40))+'px';n5.style.fontSize=lim(fp*1.04,13.5,32)+'px';T.s5.O.forEach(([t],i)=>paArma(t5[i],`${T.s5.ce} *${t.replace(/ (\S+)$/,'\u00a0$1')}.*`,w,m?G.yb-G.oh-H*.065-nu5.offsetHeight-n5.offsetHeight:H*.40,m?W*.112:Math.min(W*.062,H*.135),22));G.n5=n5.offsetHeight;G.h5=Math.max(...t5.map(h=>h.offsetHeight))});
function p5(u){const a=A.o,on=u>a&&u<A.d+.62;ve(s5,on?1:0);ve(c5,on?1:0);if(!on)return;const{m,x,yb,h5}=G,k0=a+.36,yn=m?G.oh+H*.030:H*.44-h5/2-G.n5-H*.030,yt=m?yn+G.n5+H*.010:H*.44-h5/2,sa=1-S(A.d-.04,.14,u);/* de debajo sale el fondo; la foto primera entra cuando la puerta ya se ha estrechado */
 f5.forEach((f,i)=>{const t=X(k0+i*A.od-.02,.42,u),s=i<4?X(k0+(i+1)*A.od-.02,.42,u):0,v=t>0&&s<1;ve(f.e,v?1:0);if(!v)return;const h=G.oh;tapa(f.e,(1-t)*h,0,0,0);po(f.i,0,(1-t)*h*.36-s*h*.22,1.10-.08*S(k0+i*A.od,1.1,u),0,1)});
 fo5.forEach((e,i)=>ve(e,i?S(k0+i*A.od-.02,.42,u):1));t5.forEach((h,i)=>{const p=k0+i*A.od;meLin(h,lim((u-p-.10)/.26),i<4?lim((u-p-A.od-.02)/.14):lim((u-A.d+.02)/.16));if(h._e)po(h,x,yt,1,0,1)});po(n5,x,yn,1,0,S(a+.34,.2,u)*sa);
 /* el número corre hasta el suyo */const N5=T.s5.O.map(o=>+o[1]);let n=N5[0];for(let i=1;i<5;i++)n=mix(n,N5[i],S(k0+i*A.od+.02,.34,u));tx(b5,String(Math.round(n)));po(nu5,x,yb-nu5.offsetHeight,1,0,S(k0+.14,.24,u)*sa)}
/* ── 4 · dónde ── cuatro sitios a toda pantalla, como quien va de uno a otro */
A.dd=.74;A.q=A.d+.16+4*A.dd;
const s8=el(fi,'lp-c lp-os'),v8=[['mesa',.52],['d-local',.5],['d-masia',.62],['d-mar',.5]].map(([k,q])=>plano(s8,k,q)),so8=el(s8,'lp-so'),n8=el(s8,'lp-pa sue',T.s8.pa,'p'),t8=T.s8.O.map(()=>el(s8,'lp-h','','h3')),l8=el(s8,'lp-p sue',T.s8.su,'p');
mide.push(G=>{const{m,an,fp}=G;n8.style.fontSize=lim(fp*1.04,13.5,32)+'px';l8.style.fontSize=fp+'px';l8.style.width=an+'px';G.p8=l8.offsetHeight;T.s8.O.forEach((t,i)=>paArma(t8[i],t,m?an:W*.9,H*.4,m?W*.165:Math.min(W*.120,H*.24),34));G.h8=Math.max(...t8.map(h=>h.offsetHeight));G.n8=n8.offsetHeight});
function p8(u){const a=A.d,on=u>a&&u<A.q+.50;ve(s8,on?1:0);const D=i=>a+(i?.02+i*A.dd:0);v8.forEach((v,i)=>rueda(v,on&&u>D(i)&&(i===3||u<D(i+1)+.58),u,a));if(!on)return;const{m,x,yb}=G;
 v8.forEach((v,i)=>{if(!v.on)return;const k=X(D(i),.54,u),s=i<3?X(D(i+1),.54,u):0;/* el primero tapa la foto de la boda; los demás entran de lado, y el de antes se va detrás */tapa(v.e,0,0,0,(1-k)*W);po(v.d,(1-k)*W*.40-s*W*.26,0,1.13-.09*S(D(i)+.1,1.2,u),0,1)});
 const sa=1-S(A.q-.06,.14,u),y=yb-G.p8-H*.022-G.h8;ve(so8,S(a+.24,.25,u));t8.forEach((h,i)=>linea(h,u,D(i)+.24,i<3?D(i+1)+.06:A.q-.06,x,y+G.h8-h.offsetHeight));po(n8,x,y-G.n8-H*.012,1,0,S(a+.34,.2,u)*sa);po(l8,x,yb-G.p8,1,0,S(a+.46,.2,u)*sa)}
pinta.push(p3,p5,p8);
Q.guion.push(U=>[U([A.s+.66,2.2],[A.s0-.26,1.3]),...[0,1,2].map(i=>U([A.s0+i*A.sd+.42,1.5],[A.s0+(i+1)*A.sd-.24,4.2])),
 ...[0,1,2,3,4].map(i=>U([A.o+.36+i*A.od+.42,i?1.2:1.9],[A.o+.36+(i+1)*A.od-.04,1.7])),
 ...[0,1,2,3].map(i=>U([A.d+(i?.02+i*A.dd:0)+.58,1.3],[A.d+(i+1)*A.dd+(i===3?.06:0),i===3?2.4:1.5]))]);
