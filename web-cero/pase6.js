/* ══ EL PASE · 6 ══ DEL DÍA 3 AL 30, Y MEDIR (27/12: «algo nuevo donde se vea el paso a paso… más potente y dinámico» y «una pantalla de PC que va viendo los días, cómo se miden y se corrigen»)
   HK  EL VIAJE. El mes corre por el acero del pase. Las cartas que sacaron peor nota vuelven, cada una en su día del plan: llega con su nota, se le da la vuelta y sale con la nueva. HL  y entre una y otra, él: el chat, la videollamada, la visita. «Hablamos cada día.»
   HM  MEDIR. La cámara está dentro de la pantalla: pasan los días, los objetivos se mueven, uno se tuerce y se corrige; se aparta y es un portátil en el local. Cada objetivo cumplido enciende una lámpara (pcO = a oscuras · pcL = encendido · pcM = qué lámpara manda en cada trozo).
   Todas las cifras son de EJEMPLO y lo pone. */
const P6T=PA_I.M,p6d=p1El(p1Pg,'p6d',`<span>${PA_C.d}</span> <b>3</b>`),p6l=p1El(p1Pg,'p6l','<i></i>'+Array.from({length:28},(_,i)=>`<u style="left:${(i/27*100).toFixed(2)}%"></u>`).join('')),p6m=p1El(p1Pg,'p6m',`<span>${P6T.de}</span><span>${P6T.a}</span>`);
/* el mes: día y qué toca. c: carta (índice, nota nueva) · m0 chat · m1 videollamada · v visita. Los días salen del calendario del plan (P4C) */
const P6D=[[3,'c',7,8],[5,'c',11,8],[8,'m0'],[10,'c',6,9],[12,'c',3,9],[14,'m1'],[17,'c',12,8],[18,'c',1,9],[21,'v'],[24,'c',13,8],[26,'c',15,8]],P6N=P6D.length;
const P6A=HK+.52,P6Z=HM-.42;/* de la primera a la última */
/* por dónde va el viaje (0..n-1): se detiene un momento en cada una */
const p6Pr=u=>{const v=lim((u-P6A)/(P6Z-P6A))*(P6N-1),k=Math.min(P6N-2,Math.floor(v)),f=v-k;return k+sua((f-.30)/.62)};
const p6Viaje=u=>u>HK-.1&&u<HM+.8&&paM.v6?(p6Pr(u)-(1-sua((u-HK+.05)/.7))*1.2)*paM.v6.gx:0;
/* ── imprenta ── */
function p6Imprime(K,m){const Kg=lim(H*(m?.30:.36)/420*Math.min(devicePixelRatio||1,2),.7,1.5);for(const[,t,i,n]of P6D){if(t!=='c')continue;/* la de antes, con su nota rodeada; la de después, con la nueva y su visto */p3Cara(i,Kg,'a'+i);const A=paQ['a'+i];A.tinta='#a8452a';paMano(A,[[String(P4N[i]),44,392,118,-.06],['circ',64,352,54,0]],40);p3Cara(i,Kg,'h'+i);const B=paQ['h'+i],x=B.x;x.fillStyle='#4a6352';p3Rr(x,0,0,300,420,24);x.lineWidth=16;x.strokeStyle='#4a6352';x.stroke();paMano(B,[[String(n),44,392,118,-.06],['ok',212,330,56]],40)}
 p6Pant(m)}
/* ── medidas ── */
function p6Medir(G){const {m,ph,baj}=G,tb=m&&!ph,x=G.sc(8);{const hc=m?Math.min(H*.40,W*.80):H*(baj?.40:.415),v=G.v6={x,hc,wc:hc/1.4,y:m?-H*.17:-H*(baj?.115:.137)};v.gx=Math.max(v.wc*1.34,m?W*.50:0);
  const fd=m?W*(tb?.085:.112):H*(baj?.115:.098);p6d.style.fontSize=fd+'px';p6d.style.top=(m?M.pad+(ph?22:16):baj?6:M.pad*.9)+'px';const an=Math.min(W-2*M.pad,m?1e4:W*.62),yl=H/2+v.y+hc/2+H*(m?.035:.030);p6l.style.cssText=`width:${an}px;left:${(W-an)/2}px;top:${yl}px`;p6l._k=null;p6l._v=p6m._v=null;p6m.style.cssText=`width:${an}px;left:${(W-an)/2}px;top:${yl+10}px;font-size:${lim(W*.0105,12.5,20)}px;display:${baj?'none':''}`}
 /* el portátil: el centro de su pantalla, y cuánto hay que acercarse para estar dentro */
 {const w=m?H*.62*16/9:Math.max(W*1.05,H*1.03*16/9),h=w*9/16,f=G.pc={x:0,y:0,w,h},c=p6Q.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4],[0,0]);f.x=G.sc(9)+(m?(.5-c[0])*w:lim((.5-c[0])*w,-(w-W*1.01)/2,(w-W*1.01)/2));f.y=Math.max(Math.min(-H/2+H*(m?.335:baj?.36:.375)-(c[1]-.5)*h,-H/2+h/2),H*(m?.0:.42)-h/2);
  const X=f.x+(c[0]-.5)*w,Y=f.y+(c[1]-.5)*h,sw=w*.2775,sh=h*.375;G.zc={x:X,y:Y,sx:W/2,sy:H*(m?.36:.475),s:m?W*.97/sw:Math.min(W*.90/sw,H*.93/sh)}}}
/* ── la pantalla ── */
const p6Q=[[582.5,207.6],[955.5,214],[926,503.5],[553,455]].map(([x,y])=>[x/1344,y/756]);
/* qué le pasa a cada objetivo, día a día · meta · menos es mejor · decimales · unidad */
const P6O=[{k:[[1,19],[5,16.5],[10,13],[13,12],[15,16.5],[17,16],[20,12],[23,10],[30,9]],m:10,b:1,d:0,r:[8,20]},{k:[[1,10],[6,30],[12,58],[19,85],[25,90],[30,92]],m:85,b:0,d:0,r:[0,100]},{k:[[1,38],[7,37],[14,34.5],[21,32],[26,31],[30,30]],m:31,b:1,d:0,r:[28,39]},{k:[[1,5.3],[10,6.2],[18,7.0],[28,8.0],[30,8.4]],m:8,b:0,d:1,r:[5,9]}],P6L=[23,19,26,28];/* el día en que se cumple cada uno */
const p6V=(o,d)=>{let a=o.k[0];for(const b of o.k){if(d<=b[0])return a===b?b[1]:mix(a[1],b[1],sua((d-a[0])/(b[0]-a[0])));a=b}return a[1]};
function p6Pant(m){const w=m?860:1280,h=Math.round(w/1.46);p2Lie('pc',w,h,m?1:Math.min(1.25,Math.max(1,H/950)));paQ.pc._d=-1}
function p6Dia(d){const T=paQ.pc,q=Math.round(d*4)/4;if(T._d===q)return;T._d=q;d=q;const x=T.x,w=T.TW,h=T.Hh,fa=p3Fa(),mo=w<1e3,p=mo?34:54,D=Math.floor(d),t=(s,a,b,f,g=400,c='#1b1c1d',al='left',an=1e4)=>{do{x.font=`${g} ${f}px ${fa}`;f-=1}while(x.measureText(s).width>an);x.fillStyle=c;x.textAlign=al;x.fillText(s,a,b);return x.measureText(s).width};
 x.setTransform(T.K,0,0,T.K,0,0);x.textBaseline='alphabetic';x.fillStyle='#f7f5ef';x.fillRect(0,0,w,h);
 /* arriba: el día, enorme, y el mes que se llena */const f0=mo?92:118;const wd=t(PA_C.d+' ',p,p+f0*.80,f0,400);t(String(D),p+wd,p+f0*.80,f0,700);t(P6T.ej,w-p,p+(mo?26:28),mo?25:27,400,'#6a665e','right');{const x0=mo?p:w*.42,y0=mo?p+f0*1.02:p+58,W0=w-p-x0,c=W0/30;for(let i=0;i<30;i++){x.fillStyle=i<D?'#4a6352':'#e2ddd0';x.fillRect(x0+i*c,y0,c-3,mo?16:22)}}
 /* los objetivos */const y0=mo?p+f0*1.02+46:p+f0*1.12,rh=(h-y0-p*.6)/4;P6O.forEach((o,i)=>{const y=y0+rh*i,ok=d>=P6L[i],v=p6V(o,d),mal=i===0&&d>=14&&d<17.5,cor=i===0&&d>=17.5&&d<21;x.fillStyle=ok?'#dcecd8':mal?'#f5ddd0':'#efece3';p3Rr(x,p,y,w-2*p,rh-(mo?12:16),mo?12:14);x.fill();const X=p+(mo?20:30),cy=y+(rh-(mo?12:16))/2,A=w-2*p;
  /* nombre y qué está pasando */const xn=mo?A*.40:A*.30;t(P6T.o[i][0],X,cy-(mo?6:8),mo?32:36,700,'#1b1c1d','left',xn);const es=ok?P6T.e[3]:mal?P6T.e[1]:cor?P6T.e[2]:P6T.o[i][1];t(es,X,cy+(mo?30:36),mo?26:28,400,ok?'#2f6e4a':mal||cor?'#a8452a':'#5c584f','left',xn+(mo?0:20));
  /* la curva, con su meta */const x0=p+A*(mo?.47:.37),x1=p+A*(mo?.74:.80),ya=y+rh*.16,yb=y+rh-(mo?12:16)-rh*.16,Y=q=>mix(yb,ya,(q-o.r[0])/(o.r[1]-o.r[0])),XX=q=>mix(x0,x1,(q-1)/29);x.strokeStyle='#8d9a8b';x.lineWidth=2.5;x.setLineDash([8,8]);x.beginPath();x.moveTo(x0,Y(o.m));x.lineTo(x1,Y(o.m));x.stroke();x.setLineDash([]);x.lineWidth=mo?6:7;x.lineCap=x.lineJoin='round';
  const tr=(a,b,c)=>{if(b<=a)return;x.strokeStyle=c;x.beginPath();for(let q=a;q<=b+1e-6;q+=.5)x[q===a?'moveTo':'lineTo'](XX(q),Y(p6V(o,q)));x.stroke()};tr(1,d,'#4a6352');if(!i&&d>13)tr(13,Math.min(d,15.5),'#c25a35');x.fillStyle=mal?'#c25a35':'#4a6352';x.beginPath();x.arc(XX(d),Y(v),mo?9:11,0,7);x.fill();
  /* la cifra */const n=o.d?v.toFixed(1).replace('.',PA_I.F.dec):String(Math.round(v)),xr=p+A-(mo?22:34);t(n+(P6T.o[i][2]?'\u00a0'+P6T.o[i][2]:''),xr-(ok?mo?44:58:0),cy+(mo?18:22),mo?50:62,700,mal?'#a8452a':'#1b1c1d','right',A*(mo?.26:.17));if(ok){x.strokeStyle='#2f6e4a';x.lineWidth=mo?7:8;const a=mo?26:32,X0=xr-a,Y0=cy-a*.5;x.beginPath();x.moveTo(X0,Y0+a*.52);x.lineTo(X0+a*.36,Y0+a*.88);x.lineTo(X0+a,Y0);x.stroke()}});T.re=true}
/* los días de la pantalla: corren, se frenan cuando se tuerce, y llegan al 30 */
const p6Dy=u=>{const K=[[HM+.42,1],[HM+1.12,14],[HM+1.42,16.5],[HM+1.72,18.5],[HM+2.75,30]];let a=K[0];for(const b of K){if(u<=b[0])return a===b?b[1]:mix(a[1],b[1],(u-a[0])/(b[0]-a[0]));a=b}return 30};
/* ── en la escena ── */
function p6Dib(u,cx){const g=paW,G=paM,F=paFo,m=G.m,ea=(a,d)=>sua((u-a)/d);
 if(u<HM+.8){const v=G.v6,pr=p6Pr(u)-(1-sua((u-HK+.05)/.7))*1.2,nm=P6D.filter((q,i)=>q[1]==='m0'&&pr>i-.35);if(nm.length){const i=P6D.findIndex(q=>q[1]==='m0');p4Chat([-.35,-.10,.10,.40].filter(a=>pr>i+a).length)}if(!paQ.mo1.ok&&F.llamada.c)p4Video(p4K);
  const L=P6D.map((q,i)=>({q,i,r:i-pr})).filter(o=>Math.abs(o.r)*v.gx<W*.62+v.wc).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r));
  for(const{q,i,r}of L){const fo=Math.exp(-r*r*2.6),s=mix(.70,1,fo),x=v.x+r*v.gx+Math.sign(r)*(1-Math.exp(-r*r*2))*v.wc*.10,z=fo*H*.045,al=1;/* cuándo se le da la vuelta: al llegar al centro */const uc=P6A+i/(P6N-1)*(P6Z-P6A),k=lim((u-uc+.10)/.20),p={...PA0,x,y:v.y+(1-fo)*v.hc*.05,s,z,al,r:(azar(i+9)-.5)*.05*(1-fo),ct:.02,cb:.03};
   if(q[1]==='c'){const h=k>=.5,T=paQ[(h?'h':'a')+q[2]];p.ry=k>0&&k<1?(h?(k-1)*Math.PI:k*Math.PI):0;p.z+=Math.sin(k*Math.PI)*H*.10;paPapel(T,v.wc,p,mix(-.30,.34,fo))}
   else if(q[1]==='v'){p.r=-.05;paPapel(paQ.vis,v.wc*1.16,p,mix(-.30,.34,fo))}else{const T=paQ[q[1]==='m0'?'mo0':'mo1'];p.r*=.4;paPapel(T,v.hc*.97/T.ar,p,mix(-.10,.60,fo))}}
  paNoche(m?.56:G.baj?.58:.60,m?.66:G.baj?.72:.72,8,.92)}
 if(u>HM-.10&&F.pcL.c&&F.pcO.c&&F.pcM.c){const f=G.pc,d=p6Dy(u),P=new Float32Array(8);P6L.forEach((q,i)=>P[[1,0,2,3][i]]=sua((d-q)/1.6));/* mientras se está dentro de la pantalla, el local espera a oscuras */paLam(f,F.pcO,{S:F.pcL,M:F.pcM,P,b:m?[.001,.04]:[.03,.03]});p6Dia(d);const b=ea(HM+.05,.35);paMalla(paQ.pc,paEn(f,p6Q),1,[b*.97,b*.965,b*.94],12);paNoche(m?.55:G.baj?.50:.56,m?.66:G.baj?.68:.70,9,ea(HM+1.95,.9))}}
/* ── lo que va por encima: el día y la raya del mes ── */
function p6Pinta(u,ea,eo){const x=u>HK+.10&&u<HM+.3,k=x?ea(HK+.28,.30)*(1-ea(HM-.16,.18)):0;for(const e of[p6d,p6l,p6m])p1Vi(e,k>0);if(k<=0)return;p6d.style.opacity=p6l.style.opacity=k;p6m.style.opacity=k;const pr=p6Pr(u),i=Math.min(P6N-2,Math.floor(pr)),f=pr-i,fin=sua((u-P6Z)/.24),d=mix(P6D[i][0],P6D[i+1][0],f)+(30-P6D[P6N-1][0])*fin,n=Math.round(d),q=((d-3)/27).toFixed(4);if(p6d._n!==n){p6d._n=n;p6d.lastChild.textContent=n}if(p6l._k!==q){p6l._k=q;p6l.firstChild.style.transform=`scaleX(${q})`}}
const p6Guion=(U,q)=>[U([P6A+.05,2.2],[P6A+.05,1.0],[HL+.02,5.2,.12]),U([P6Z,10.2,.10],[P6Z+.26,.9],[P6Z+.26,.5]),U([HM+1.12,3.6,.2],[HM+1.42,2.2,.1],[HM+1.72,2.0,.1],[HM+3.05,4.4,.3],[HM+3.05,2.4])];
