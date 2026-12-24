/* ══ MENTALIDAD ══ Un solo protagonista: EL PUNTO del logo.
   1 cierra cada frase y, cuando ya se ha leído, baja y dice algo debajo (nunca encima del texto)
   2 se estira en una línea y abre la pantalla en dos (mugaritz.com/about): las palabras bajan despacio, sin marcar ninguna; se abre un lado y luego el otro
   3 la pantalla se cierra, vuelve a ser un punto y estalla en miles que dibujan su perfil (técnica: «Interactive Particles», Bruno Imbrizi · Codrops, licencia libre).
     El punto acaba entre sus dedos y, al pedir «una mente abierta», la cabeza se abre.
   (la máquina de escribir está RESERVADA para El libro; fuera la ruleta, la lente y la foto de entrada: las descartó el dueño) */
const me=$('me'),meL=me.firstElementChild,meT=$('meT'),meD=$('meD'),meS=$('meS'),meHl=$('meL'),meHr=$('meR'),meB=[...document.querySelectorAll('#meB button')],meBn=$('meB'),meE=$('meE'),mePt=$('mePt'),MU=.5,
 A0=.15,A1=3,B0=A0+4*A1,C0=B0+8.5,MT=C0+7.2;
/* la frase · lo que dice el punto */
const ME_T=[['Mi mentalidad reside en haber visto el mundo *con otros ojos.*','Donde otros veían un plato, yo veía un negocio.'],
 ['Estar despierto. Cuestionarme las cosas. *Ser curioso.*','¿Y por qué no?'],
 ['Todo eso me ha llevado a labrarme una carrera que muchas veces *no cuadra con la sociedad.*','Ni falta que hace.'],
 ['Porque la personalidad a veces abruma… pero es justo lo que hace de mí un profesional *único.*','Y eso no se copia.']];
/* «|» = salto de línea */
const ME_Z=['Ahora ya sabes |*cómo pienso.*','Puedes compartirlo |*o discutírmelo.*','Mi finalidad |no cambia: |ayudar a quien |*sí quiere cambiar.*','Solo te pido |*una mente |abierta.*'];
const ME_P=[['Cicatriz','Título'],['Margen','Facturación'],['Fuego','Humo'],['Criterio','Tendencia'],['Vértigo','Sofá'],['Escandallo','A ojo'],['Dudar','Obedecer'],['Oficio','Postureo'],['Equipo','Plantilla'],['Hambre','Ego'],['Cerrar','Aguantar'],['Servicio','Servilismo'],['Huella','Likes'],['Método','Genialidad'],['Incomodar','Gustar'],['Cliente','Público'],['Barro','PowerPoint'],['Mestizo','Etiqueta'],['Sobremesa','Reunión'],['Ahora','Algún día']];
/* a mano: lo que pienso · lo que me dicen. La película enseña la primera tanda; al abrir a mano salen las demás */
const ME_F=[[['Lo que no pesas, lo pagas.','El público aplaude. El cliente vuelve.','Cerrar a tiempo también es saber llevar un negocio.'],['El ego reserva mesa. El hambre la monta.','Quien no duda no piensa: obedece.','La moda llena un verano. El criterio, diez años.'],['Servir es un arte. Agachar la cabeza, no.','El genio falla un martes. El método, no.','Si no me da un poco de miedo, es que ya lo he hecho.']],
 [['«Eso siempre se ha hecho así.»','«Con lo bien que estabas.»','«Ya remontará.»'],['«Es que ahora se lleva esto.»','«Échale, que no se nota.»','«Es que nadie quiere trabajar.»'],['«¿Cuántos seguidores tienes?»','«No digas eso, que quedas mal.»','«El lunes empiezo.»']]];
const oq=x=>1-Math.pow(1-lim(x),4);
/* palabras con su peso; el punto final es un hueco que ocupa el punto de verdad */
const mePal=t=>{let n=0;const w=t.split(' ');return w.map((p,i)=>{let br='';if(p[0]==='|'){br='<br>';p=p.slice(1)}if(p[0]==='*')n=1;const g=n;if(p.endsWith('*'))n=0;let x=p.replace(/\*/g,'');const f=i===w.length-1;if(f)x=x.slice(0,-1)+'<i class="pto"></i>';return br+`<span${g?' class="g"':''}>${x}</span>`})};
meT.innerHTML=[...ME_T.map(t=>t[0]),...ME_Z].map((t,i)=>`<p class="${i<4?'ce':'iz'}" aria-label="${t.replace(/[*|]/g,'')}"></p>`).join('');
const meQ8=[...meT.children],meSp=meD.firstElementChild;
[0,1].forEach(s=>{const h=s?meHr:meHl;h.innerHTML=`<div class="ru">${ME_P.map(p=>`<span>${p[s]}</span>`).join('')}</div><div class="man"></div>`});
const meU=[meHl,meHr].map(h=>h.querySelector('.ru')),meW=meU.map(u=>[...u.children]),meF=[meHl,meHr].map(h=>h.querySelector('.man')),NP=ME_P.length;
let meV=0,meO=1,meP=-9,meA=0,meQ=null,meG=null,meCae=0,meDim=[1,1],meJ=[0,0],meZt=[0,0],meTi=0;
const meSuelta=()=>{meQ=null};
/* reparte un párrafo en líneas, lo más grande que quepa en an×al */
function meArma(p,t,an,al,f,min){const w=mePal(t);p.style.width=an+'px';p.innerHTML=w.join(' ');for(let i=0;i<40;i++){p.style.fontSize=f+'px';if((p.offsetHeight<=al&&p.scrollWidth<=an+1)||f<=min)break;f*=.96}
 const s=p.querySelectorAll(':scope>span'),L=[];s.forEach((e,i)=>{if(!i||e.offsetTop>s[i-1].offsetTop+f*.4)L.push([]);L[L.length-1].push(w[i])});p.innerHTML=L.map(l=>`<span class="ml"><span>${l.join(' ').replace('<br>','')}</span></span>`).join('');p._l=[...p.querySelectorAll('.ml>span')];p._e=-1;return f}
function meMedir(){const ph=W<700,al=W<H*1.05,o=me.getBoundingClientRect();me.style.setProperty('--alto',H+'px');meL.style.height=H*(1+MT*MU)+'px';const G=meG={ph,al,q:[],b:[]};
 /* 1 · las cuatro frases, del mismo cuerpo, centradas */
 const an=W-2*M.pad-(ph?0:W*.10);let f=ph?W*.115:lim(W*.064,40,128);for(let v=0;v<2;v++)for(let i=0;i<4;i++)f=Math.min(f,meArma(meQ8[i],ME_T[i][0],an,H*(H<440?.38:ph?.54:.52),f,20));G.f=f;
 const fd=ph?lim(W*.047,16,20):lim(W*.0215,19,38);meSp.style.fontSize=fd+'px';G.ph0=fd*2.35;
 for(let i=0;i<4;i++){const p=meQ8[i],h=p.offsetHeight,y=(H-h)/2-H*.055;p.style.left=(W-an)/2+'px';p.style.top=y+'px';/* lo que dice el punto: en una línea o, si no cabe, en dos */meSp.style.whiteSpace='nowrap';meSp.style.width='';meSp.textContent=ME_T[i][1];let bw=meSp.offsetWidth+fd*2.2,bh=G.ph0;const dos=bw>W-2*M.pad;if(dos){bw=Math.min(W-2*M.pad,(bw-fd*2.2)*.62+fd*2.6);bh=fd*3.7}G.b[i]={x:W/2,y:y+h+H*(ph?.05:.055)+bh/2,w:bw,h:bh,dos}}
 /* 3 · su retrato y las cuatro frases del final */
 const rh=al?Math.min(H*(ph?(H<600?.44:.525):.57),W*1.13):Math.min(H,W*.56/.846),rw=rh*.846;G.r={x:al&&!ph?W*.06:0,y:al?H*.055:H-rh,w:rw,h:rh};
 const x0=al?M.pad:Math.max(G.r.x+rw*.955,W*.44),aw=W-M.pad-x0,y0=al?G.r.y+rh+H*.02:0,y1=al?H-M.pad-44-18:H,bt=ph?62:78,ah=al?y1-y0-(ph?bt+8:bt+24):H*.44;let g=al?W*.105:lim(W*.058,36,112);for(let v=0;v<2;v++)for(let i=0;i<3;i++)g=Math.min(g,meArma(meQ8[4+i],ME_Z[i],aw,ah,g,18));
 const tope=H-M.pad-44-14-50-H*.045;/* deja sitio al botón y al reproductor */meQ8.slice(4).forEach((p,i)=>{let k=g;if(i===3)k=meArma(p,ME_Z[3],aw,al?ah:Math.min(H*.52,tope-H*.06),al?W*.17:W*.094,18);p.style.left=x0+'px';p.style.top=(al?y0+(ph?4:18):Math.min(H*(i===3?.47:.46)-p.offsetHeight/2,i===3?tope-p.offsetHeight:H))+'px'});
 {const p=meQ8[7];meE.style.left=x0+'px';meE.style.top=(al?Math.min(y1-48,p.offsetTop+p.offsetHeight+(ph?22:34)):p.offsetTop+p.offsetHeight+H*.045)+'px'}
 meQ8.forEach(p=>{const k=p.querySelector('.pto').getBoundingClientRect();G.q.push({x:k.left-o.left+k.width/2,y:k.top-o.top+k.height/2,d:k.width});p._e=-1});meD._k=-1;
 /* 2 · las dos columnas */
 const gx=Math.max(10,W*.022),a2=W/2-M.pad-gx,yb=H-M.pad-(ph?112:122),mx=meW.map((l,i)=>{meU[i].style[i?'left':'right']=W/2+gx+'px';meU[i].style.fontSize='100px';return Math.max(...l.map(e=>e.offsetWidth))}),fz=Math.min(a2/Math.max(...mx)*100,H/(al?9:7.4)),R=fz*(al?1.5:1.24);meU.forEach(u=>u.style.fontSize=fz+'px');
 G.R=R*Math.max(1,(yb+R*2)/(NP*R));G.yb=yb;G.fz=fz;{const f1=yb/H*100;meU.forEach(u=>u.style.webkitMaskImage=u.style.maskImage=`linear-gradient(transparent 0,#000 ${ph?17:20}%,#000 ${(f1-(ph?17:22)).toFixed(1)}%,transparent ${f1.toFixed(1)}%)`)}
 G.a2=a2;meF.forEach((p,i)=>{p.style.width=a2-(ph?0:W*.02)+'px';p.style[i?'left':'right']=M.pad+(ph?0:W*.006)+'px';p._k=null;meMano(i)});meBn.style.bottom=M.pad+44+(ph?12:16)+'px';meE.style.fontSize=(ph?16:lim(W*.0115,16,28))+'px';ptMide()}
/* las tres frases a mano de un lado, del cuerpo que quepa */
function meMano(i){const p=meF[i],t=ME_F[i][meJ[i]%3];p.innerHTML=t.map(x=>`<p>${[...x].map(c=>c===' '?' ':`<i>${c}</i>`).join('')}</p>`).join('');let f=meG.a2*(meG.ph?.165:W<H?.145:.108);for(let k=0;k<30;k++){p.style.fontSize=f+'px';if(p.offsetHeight<meG.yb*.80&&p.scrollWidth<=p.clientWidth+1)break;f*=.95}p.style.top=(meG.yb-p.offsetHeight)/2+M.pad*.4+'px';p._c=[...p.querySelectorAll('i')];p._n=-1}
/* líneas que suben desde su renglón y salen por arriba */
function meLin(p,e,s){const k=e<=0||s>=1?0:e+(1-s)*10;if(p._e===k)return;p._e=k;p.style.visibility=k?'visible':'hidden';if(!k)return;const n=p._l.length;p._l.forEach((l,j)=>{const a=oq(e*(1+.16*(n-1))-.16*j),b=sua(s*(1+.10*(n-1))-.10*j);l.style.transform=a>=1&&b<=0?'':`translateY(${((1-a)*140-b*140).toFixed(2)}%)`})}
function mePinta(u,dt){const G=meG,H2=H/2,x=u-A0,k=lim(Math.floor(x/A1),0,3),l=x-k*A1,y=u-B0,z=u-C0;me.style.opacity=meO;meTi+=dt;dtMs=dt*1000;
 /* 1 · las frases */
 for(let i=0;i<4;i++){const li=x-i*A1;meLin(meQ8[i],lim(li/.75),lim((li-2.5)/.45))}
 /* 3 · las del final */
 const ZS=[.75,2.45,4.05,5.85];for(let i=0;i<4;i++)meLin(meQ8[4+i],lim((z-ZS[i])/.6),i<3?lim((z-ZS[i+1]+.42)/.4):0);
 /* ── el punto ── */
 let px,py,w,h,tx=0,vis=1;const an=(a,b,t)=>mix(a,b,sua(t));
 if(y<=0){const q=G.q[k],b=G.b[k],pv=k?G.b[k-1]:null,ll=sua((l-(k?.0:.42))/(k?.70:.4)),ba=sua((l-1.0)/.42),op=oq((l-1.34)/.5)*(1-sua((l-2.2)/.28)),D=G.ph0*.42;
  px=mix(k?mix(pv.x,q.x,ll):q.x,b.x,ba);py=mix(k?mix(pv.y,q.y,ll)-Math.sin(ll*Math.PI)*H*.03*(1-ba):q.y,b.y,ba);const d=mix(k?mix(D,q.d,ll):q.d*ll,D,ba);w=mix(d,b.w,op);h=mix(d,b.h,Math.min(1,op*1.5));tx=lim((op-.62)/.38);
  if(meD._k!==k){meD._k=k;meSp.textContent=ME_T[k][1];meSp.style.whiteSpace=b.dos?'normal':'nowrap';meSp.style.width=b.dos?b.w-meG.ph0*.75+'px':''}}
 else if(z<=0){const q=G.b[3],D=G.ph0*.42,m=sua(y/.5),ln=sua((y-.42)/.6),ci=1-sua((y-7.95)/.5),L=y<4?ln:ci;px=mix(q.x,W/2,m);py=mix(q.y,H2,m);w=mix(D,ph3(),L);h=mix(D,H+8,L)}
 else{/* del centro a sus dedos, y de ahí a cerrar cada frase */const D=G.ph0*.42,de={x:G.r.x+G.r.w*.868,y:G.r.y+G.r.h*.612,d:Math.max(9,G.r.h*.030)};let a={x:W/2,y:H2,d:D};const P=[[0,.75,de],[ZS[0]+.12,.6,G.q[4]],[ZS[1]+.08,.6,G.q[5]],[ZS[2]+.10,.6,G.q[6]],[ZS[3]+.12,.65,G.q[7]]];px=a.x;py=a.y;w=a.d;for(const [t0,du,q] of P){const t=sua((z-t0)/du);if(t<=0)break;px=mix(px,q.x,t);py=mix(py,q.y,t)+Math.sin(t*Math.PI)*(t0===P[1][0]?H*.10:-H*.02);w=mix(w,q.d,t)}h=w}
 function ph3(){return Math.max(2,W*.0018)}
 const o=y<4?sua((y-1.0)/.85):1-sua((y-7.25)/.75);if(y>0&&z<0&&o>.004)vis=0;
 meD.style.visibility=vis&&w>.3?'visible':'hidden';meD.style.width=w.toFixed(2)+'px';meD.style.height=h.toFixed(2)+'px';meD.style.transform=`translate(${(px-w/2).toFixed(2)}px,${(py-h/2).toFixed(2)}px)`;meSp.style.opacity=tx.toFixed(2);
 /* 2 · la pantalla se abre en dos y vuelve a cerrarse */
 const den=y>0&&z<0&&o>.004;meS.style.visibility=den?'visible':'hidden';$('volver').style.color=den&&o>.9?'#111':'#fff';
 if(den){const pe=Math.min(sua((y-5.3)/.55),1-sua((y-6.45)/.55))-Math.min(sua((y-3.0)/.55),1-sua((y-4.15)/.55)),ob=meQ==null?pe:meQ;meA+=(ob-meA)*(meQ==null&&Peli.on?1:1-Math.exp(-dt*6));if(Math.abs(ob-meA)<.002)meA=ob;
  const sx=W*(.5+.5*meA*o),l0=W/2*(1-o),r0=W-l0;meHl.style.clipPath=`inset(0 ${(W-sx).toFixed(1)}px 0 ${Math.min(l0,sx).toFixed(1)}px)`;meHr.style.clipPath=`inset(0 ${(W-r0).toFixed(1)}px 0 ${Math.min(sx,r0).toFixed(1)}px)`;
  /* las palabras: bajan siempre, despacio; se apagan abajo y vuelven por arriba */
  if(!quieto&&!(Peli.par&&meQ==null))meCae+=dt*H*.046;const en=oq((y-1.05)/1.5),fu=sua((y-7.1)/.7),T=NP*G.R,ba=meCae-(1-en)*H*.75+fu*H*.10;
  [0,1].forEach(i=>{const ab=i?meA<-.35:meA>.35;meDim[i]+=((ab?.17:1)-meDim[i])*(1-Math.exp(-dt*5));meU[i].style.opacity=(meDim[i]*(1-fu)).toFixed(3);
   meW[i].forEach((e,j)=>{let p=((ba-j*G.R)%T+T)%T-G.R*1.6;const no=p>G.yb+G.R*.2;if(no){if(e._v!==0){e._v=0;e.style.visibility='hidden'}return}if(e._v!==1){e._v=1;e.style.visibility='inherit'}e.style.transform=`translateY(${p.toFixed(1)}px)`});
   /* a mano, letra a letra, con un respiro entre frases */
   const F=meF[i],ac=(i?-meA:meA)*o>.72;if(!ac&&(i?-meA:meA)<.02&&meZt[i]>0){meZt[i]=0;if(meQ!=null||!Peli.on){meJ[i]++;meMano(i)}}if(ac)meZt[i]+=dt;let r=quieto?999:meZt[i]*30,n=0;if(r>0){let c=0;for(const q of F.children){const m=q.children.length;const t=Math.min(m,Math.floor(r));n=c+t;c+=m;if(t<m)break;r-=m+11;if(r<=0)break}}if(F._n!==n){F._c.forEach((q,j)=>{const v=j<n;if(q._v!==v){q._v=v;q.style.opacity=v?1:0}});F._n=n}F.style.opacity=lim(((i?-meA:meA)-.55)/.3).toFixed(2)})}
 const eb=sua((y-2.1)/.4)*(1-sua((y-7.0)/.25));meBn.style.opacity=eb;meBn.style.visibility=eb>0?'visible':'hidden';const od=meQ==null?(meA>.5?1:meA<-.5?-1:0):meQ;meB.forEach((b,i)=>{const si=i?od<0:od>0,no=i?od>0:od<0,t=si?'Cerrar':i?'Lo que me dicen':'Lo que pienso';if(b.textContent!==t)b.textContent=t;b.style.opacity=no?.3:1});
 /* 3 · el retrato */
 const ee=sua((z-6.75)/.4);meE.style.opacity=ee;meE.style.visibility=ee>0?'visible':'hidden';meE.style.transform=ee<1?`translateY(${(1-ee)*14}px)`:'';ptPinta(z,W/2,H2)}
/* ── MILES DE PUNTOS: el retrato ── */
const MIL={g:null,n:0,im:null,m:[-9e3,-9e3,0],mm:[-9e3,-9e3,0]};
{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);MIL.im={w:i.width,h:i.height,d:x.getImageData(0,0,i.width,i.height).data};if(meG)ptMide()};MIL.pide=()=>{MIL.pide=()=>{};i.src='{{PERFIL}}'}}
me.addEventListener('pointermove',e=>{MIL.m=[e.clientX,e.clientY,e.pointerType==='mouse'?1:0]});me.addEventListener('pointerleave',()=>MIL.m[2]=0);
function ptCrea(){const g=MIL.g=mePt.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});if(!g)return;const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o},p=MIL.p=g.createProgram();
 g.attachShader(p,sh(g.VERTEX_SHADER,`precision highp float;attribute vec3 aP;attribute vec3 aR;uniform vec4 uB;uniform vec2 uV,uD;uniform float uF,uO,uT,uC,uK;uniform vec3 uM;varying float vS;
 void main(){vec2 t=uB.xy+aP.xy*uB.zw;float d=aR.x*.55+distance(aP.xy,vec2(.45,.38))*.55,e=clamp((uF*2.05-d)/1.05,0.,1.);e=1.-pow(1.-e,4.);
 vec2 v=t-uD,n=vec2(-v.y,v.x);vec2 q=uD+v*e+n*sin(3.1416*e)*(aR.y-.5)*1.1;
 q+=vec2(sin(uT*.8+aR.x*50.),cos(uT*.7+aR.y*50.))*uC*.13;float s=aP.z*mix(.55,1.,e);
 /* la mente se abre: lo de encima de la ceja se suelta y se lo lleva el aire, sin parar */
 float w=smoothstep(.36,.16,aP.y)*step(aR.z,.10+.78*smoothstep(.30,.12,aP.y))*uO,L=fract(uT*(.045+.06*aR.y)+aR.x*7.3);float ab=fract(aR.x*13.7);vec2 a=vec2(mix(-.30,1.75,pow(aR.y,1.25)),-mix(.10,.70,ab)+.22*aR.y)*uB.w;
 q+=w*(a*pow(L,1.35)+vec2(sin(L*7.+aR.x*9.),cos(L*6.+aR.z*9.))*uC*9.*L);float on=step(.001,w)*uO;s=mix(s,max(s,.42+.75*aR.y*aR.y)*smoothstep(0.,.06,L)*(1.-smoothstep(.62,1.,L)),on);
 vec2 m=q-uM.xy;float r=length(m)+.001,k=smoothstep(uB.w*.17,0.,r)*uM.z;q+=m/r*k*uB.w*.055*(.4+aR.x);
 vS=s*uC*uK;gl_PointSize=vS+1.5;gl_Position=vec4(q/uV*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`));
 g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision mediump float;varying float vS;uniform float uA;void main(){float d=length(gl_PointCoord-.5)*(vS+1.5),a=clamp(vS*.5-d+.5,0.,1.)*uA*min(1.,vS*.9);gl_FragColor=vec4(.702,.886,.749,1.)*a;}`));g.linkProgram(p);g.useProgram(p);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);MIL.u={};for(const k of['uB','uV','uD','uF','uO','uT','uC','uK','uM','uA'])MIL.u[k]=g.getUniformLocation(p,k);MIL.b=g.createBuffer()}
/* un punto por celda, al tresbolillo; el tamaño es la luz de la foto */
function ptMide(){MIL.n=0;if(!MIL.im||!meG)return;const {w,h}=meG.r,C=MIL.c=lim(h/200,2.7,5.4),A=[],I=MIL.im;let f=0;for(let y=C/2;y<h;y+=C*.866,f++)for(let x=f%2?C:C/2;x<w;x+=C){const X=x/w,Y=y/h,v=I.d[((Math.min(I.h-1,Y*I.h|0))*I.w+Math.min(I.w-1,X*I.w|0))*4];if(v<15)continue;let s=.15+1.0*(v-20)/235;if(meG.al)s*=1-Math.pow(lim((Y-.72)/.28),1.3);if(s<.05)continue;A.push(X,Y,Math.max(.12,s),Math.random(),Math.random(),Math.random())}MIL.a=new Float32Array(A);MIL.n=A.length/6;MIL.su=true}
let dtMs=16;function ptPinta(z,dx,dy){const si=z>-.02;if(!si||!MIL.n){if(mePt._v!==0){mePt._v=0;mePt.style.visibility='hidden'}if(z>-6&&!MIL.g&&MIL.n)ptCrea();return}if(!MIL.g)ptCrea();const g=MIL.g;if(!g)return;if(mePt._v!==1){mePt._v=1;mePt.style.visibility='visible'}
 MIL.l=mix(MIL.l||16,dtMs,.06);if(MIL.l>27&&(MIL.q||2)>1){MIL.q=(MIL.q||2)-.5;MIL.l=16}const K=Math.min(devicePixelRatio||1,MIL.q||2),cw=Math.round(W*K),ch=Math.round(H*K);if(mePt.width!==cw||mePt.height!==ch){mePt.width=cw;mePt.height=ch}g.viewport(0,0,cw,ch);if(MIL.su){MIL.su=false;g.bindBuffer(g.ARRAY_BUFFER,MIL.b);g.bufferData(g.ARRAY_BUFFER,MIL.a,g.STATIC_DRAW);const a=g.getAttribLocation(MIL.p,'aP'),r=g.getAttribLocation(MIL.p,'aR');g.enableVertexAttribArray(a);g.enableVertexAttribArray(r);g.vertexAttribPointer(a,3,g.FLOAT,false,24,0);g.vertexAttribPointer(r,3,g.FLOAT,false,24,12)}
 const m=MIL.mm;for(let i=0;i<2;i++)m[i]+=(MIL.m[i]-m[i])*.14;m[2]+=((quieto?0:MIL.m[2])-m[2])*.07;const u=MIL.u,B=meG.r;g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
 g.uniform4f(u.uB,B.x,B.y,B.w,B.h);g.uniform2f(u.uV,W,H);g.uniform2f(u.uD,dx,dy);g.uniform1f(u.uF,lim((z-.02)/1.75));g.uniform1f(u.uO,sua((z-5.75)/1.1));g.uniform1f(u.uT,quieto?3:meTi);g.uniform1f(u.uC,MIL.c);g.uniform1f(u.uK,K);g.uniform3f(u.uM,m[0],m[1],m[2]*lim(z-1.6));g.uniform1f(u.uA,1);g.drawArrays(g.POINTS,0,MIL.n)}
const meAbre=d=>{const v=meQ==null?Math.round(meA):meQ;Peli.on=false;meQ=v===d?0:d};
meB.forEach((x,i)=>x.addEventListener('click',()=>meAbre(i?-1:1)));meE.addEventListener('click',()=>$('volver').click());
meS.addEventListener('click',e=>{if(+meBn.style.opacity<.6)return;const v=meQ==null?Math.round(meA):meQ;meAbre(v||(e.clientX<W/2?1:-1))});
/* el guion: [dónde, cuántos segundos]; repetir sitio = tiempo para leer */
const guion1=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),lee=[2.1,1.8,2.7,2.7],dice=[2.0,1.2,1.3,1.6];return[...[0,1,2,3].map(k=>{const a=A0+k*A1;return U([a+.85,k?1.9:1.4],[a+.85,lee[k]],[a+1.85,1.3],[a+1.85,dice[k]])}),
 U([B0+2.6,3.4],[B0+2.6,4.6]),U([B0+3.75,1.0],[B0+3.75,6.0]),U([B0+4.85,1.0],[B0+4.85,3.0]),U([B0+6.05,1.0],[B0+6.05,7.2]),U([B0+7.05,1.0],[B0+7.05,2.0]),
 U([C0+1.6,4.0],[C0+1.6,1.7]),U([C0+3.2,1.4],[C0+3.2,1.6]),U([C0+4.9,1.5],[C0+4.9,2.4]),U([C0+7.2,2.8],[C0+7.2,1.2])]};
/* un paso de reloj; true mientras esta página manda */
function mePaso(dt){if(sec!==1||C<R.fin){me.hidden=true;return false}
 if(hacia<0){if(meV<=0){me.hidden=true;return false}meO=Math.max(0,meO-dt/.35);me.style.opacity=meO;if(meO<=0){meV=0;meO=1;me.scrollTop=0;me.hidden=true;$('volver').style.color='';return false}return true}
 me.hidden=false;if(meV===0){MIL.pide();me.scrollTop=0;meP=0;meA=0;meQ=null;meCae=0;meJ=[0,0];meZt=[0,0];meMedir();peInicia(me,guion1());me.focus({preventScroll:true})}meV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);meP+=(o-meP)*k;if(Math.abs(o-meP)<.0008)meP=o;mePinta(meP,dt);return true}
/* para las pruebas: ggMe(posición, lado abierto) */
window.ggMe=(u,ab=null)=>{$('li').hidden=true;ggSec(1,R.fin);hacia=1;me.hidden=false;meO=1;MIL.pide();meMedir();meV=9;peInicia(me,guion1());Peli.on=false;Peli.par=true;meQ=ab;meA=ab||0;meP=u;me.scrollTop=u*H*MU;meTi=8;for(let i=0;i<60;i++)mePinta(u,.1);pePaso(0)};
window.ggMeC=[A0,A1,B0,C0,MT];
