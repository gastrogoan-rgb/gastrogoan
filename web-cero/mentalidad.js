/* ══ MENTALIDAD ══ Un solo protagonista: EL PUNTO del logo.
   1 cierra cada frase y, cuando ya se ha leído, baja y dice algo debajo (nunca encima del texto)
   2 se estira en una línea y abre la pantalla en dos (mugaritz.com/about): las palabras bajan despacio, sin marcar ninguna; se abre un lado y luego el otro
   3 la pantalla se cierra, vuelve a ser un punto y estalla en miles que dibujan su perfil (técnica: «Interactive Particles», Bruno Imbrizi · Codrops, licencia libre).
     El punto acaba entre sus dedos y, al pedir «una mente abierta», la cabeza se abre.
   (la máquina de escribir está RESERVADA para El libro; fuera la ruleta, la lente y la foto de entrada: las descartó el dueño) */
const me=$('me'),meL=me.firstElementChild,meT=$('meT'),meD=$('meD'),meS=$('meS'),meHl=$('meL'),meHr=$('meR'),meB=[...document.querySelectorAll('#meB button')],meBn=$('meB'),meE=$('meE'),mePt=$('mePt'),MU=.5,
 A0=.15,A1=4.2,B0=A0+4*A1,C0=B0+8.5,MT=C0+10.4;
/* la frase · lo que dice el punto */
const ME_T=[['Mi mentalidad reside en haber visto el mundo *con otros ojos.*',['Donde otros veían un plato, yo veía un negocio.','Donde otros veían un friegaplatos, yo veía un futuro jefe de cocina.','Donde otros veían una persiana bajada, yo veía una lección.']],
 ['Estar despierto. Cuestionarme las cosas. *Ser curioso.*',['¿Y por qué no?','¿Y quién ha dicho que se haga así?','¿Y si le damos la vuelta?']],
 ['Todo eso me ha llevado a labrarme una carrera que muchas veces *no cuadra con la sociedad.*',['Todos querían algo fijo. Yo monté una food truck.','Unos buscaban un horario. Yo, un motivo.','¿Que no cuadro? Ni falta que hace.']],
 ['Porque la personalidad a veces abruma… pero es justo lo que hace de mí un profesional *único.*',['Caerle bien a todo el mundo sale caro.','Prefiero incomodarte hoy que verte cerrar mañana.','Y eso no se copia.']]];
/* cuándo se abre y se cierra cada cosa que dice el punto, dentro de su frase */
const ME_V=[[1.34,1.93,.12],[2.05,2.68,.12],[2.80,3.42,.28]];
/* «|» = salto de línea */
const ME_Z=['Ahora ya sabes |*cómo pienso.*','Puedes compartirlo |*o discutírmelo.*','Mi finalidad |no cambia: |ayudar a quien |*sí quiere cambiar.*','Solo te pido |*una mente |abierta.*'];
/* la misma cosa vista de dos maneras: a la izquierda, yo; a la derecha, la sociedad */
const ME_P=[['Probar el plato','Hacerle la foto'],['Escuchar','Esperar para hablar'],['Formar','Quejarse'],['Vivir','Enseñar que vives'],['Cuidar al que vale','Llorar cuando se va'],['Pensar','Opinar'],['Descansar','Presumir de no dormir'],['Ir al bar de siempre','Lamentar que cierre'],['Hacerlo','Anunciarlo'],['Salud mental','«Échale ganas»'],['Equivocarse','Buscar un culpable'],['Ganar dinero','Facturar mucho'],['Amigos','Seguidores'],['Decir las cosas','Decirlas por detrás'],['Equipo','Mano de obra'],['Tener tiempo','Tener prisa'],['Preguntar','Disimular'],['Precio justo','«Qué caro»'],['Estar','Estar conectado'],['Ser','Parecer']];
/* a mano: por qué lo veo así · así nos va. La película enseña la primera tanda (lo suyo y mi respuesta, en el mismo orden); al abrir a mano salen las demás. *entre asteriscos* = rotulador */
const ME_F=[[['Formar bien a alguien cuesta un mes. *Cambiar de gente cada mes cuesta el negocio.*','Paga lo que toca y respeta el horario. *Verás cómo aparece gente.*','Un sitio se salva *yendo.* No comentándolo.'],['Lo barato siempre lo paga alguien. *Casi siempre, el que cocina.*','Lo mejor de mi vida pasó *sin cobertura.*','Nadie nace con experiencia. *Alguien te la tiene que dar.*'],['Si tu negocio solo funciona cuando no duermes, *no funciona.*','Al que no puede más no se le pide más. *Se le pregunta cómo está.*','Yo pregunto. Quedo de tonto un minuto y *ya lo sé para siempre.*']],
 [['Todo tiene que ser para ayer. Pero *nadie tiene tiempo de formar* a nadie.','«Nadie quiere trabajar», dice el que ofrece diez horas y *paga ocho.*','Todos lloran cuando cierra el bar de siempre. *Hacía tres años que no iban.*'],['Queremos producto de aquí, de temporada… y *el menú a diez euros.*','Le hacemos la foto al plato, a la playa y al niño. *Y no miramos a ninguno.*','Le pedimos *tres años de experiencia* al que busca su primera oportunidad.'],['Presumimos de no dormir y llamamos vago *al que sale a su hora.*','Al que no puede más le decimos: *«échale ganas».*','Preguntar nos da vergüenza. *Hacerlo mal, no.*']]];
const oq=x=>1-Math.pow(1-lim(x),4);
/* palabras con su peso; el punto final es un hueco que ocupa el punto de verdad */
const mePal=t=>{let n=0;const w=t.split(' ');return w.map((p,i)=>{let br='';if(p[0]==='|'){br='<br>';p=p.slice(1)}if(p[0]==='*')n=1;const g=n;if(p.endsWith('*'))n=0;let x=p.replace(/\*/g,'');const f=i===w.length-1;if(f)x=x.slice(0,-1)+'<i class="pto"></i>';return br+`<span${g?' class="g"':''}>${x}</span>`})};
meT.innerHTML=[...ME_T.map(t=>t[0]),...ME_Z].map((t,i)=>`<p class="${i<4?'ce':'iz'}" aria-label="${t.replace(/[*|]/g,'')}"></p>`).join('');
const meQ8=[...meT.children],meSp=meD.firstElementChild;
[0,1].forEach(s=>{const h=s?meHr:meHl;h.innerHTML=`<p class="cab">${s?'Como lo ve la sociedad':'Como lo veo yo'}</p><div class="ru">${ME_P.map(p=>`<span>${p[s]}</span>`).join('')}</div><div class="man"></div>`});
const meU=[meHl,meHr].map(h=>h.querySelector('.ru')),meW=meU.map(u=>[...u.children]),meF=[meHl,meHr].map(h=>h.querySelector('.man')),NP=ME_P.length,meH=[meHl,meHr].map(h=>h.firstElementChild);
let meV=0,meO=1,meP=-9,meA=0,meQ=null,meG=null,meCae=0,meDim=[1,1],meJ=[0,0],meZt=[0,0],meTi=0;
const meSuelta=()=>{meQ=null};
/* reparte un párrafo en líneas, lo más grande que quepa en an×al */
function meArma(p,t,an,al,f,min){const w=mePal(t);p.style.width=an+'px';p.innerHTML=w.join(' ');for(let i=0;i<40;i++){p.style.fontSize=f+'px';if((p.offsetHeight<=al&&p.scrollWidth<=an+1)||f<=min)break;f*=.96}
 const s=p.querySelectorAll(':scope>span'),L=[];s.forEach((e,i)=>{if(!i||e.offsetTop>s[i-1].offsetTop+f*.4)L.push([]);L[L.length-1].push(w[i])});p.innerHTML=L.map(l=>`<span class="ml"><span>${l.join(' ').replace('<br>','')}</span></span>`).join('');p._l=[...p.querySelectorAll('.ml>span')];p._e=-1;return f}
function meMedir(){const al=W<H*1.05,ph=al&&W<700,o=me.getBoundingClientRect();me.style.setProperty('--alto',H+'px');meL.style.height=H*(1+MT*MU)+'px';const G=meG={ph,al,q:[],b:[]};
 /* 1 · las cuatro frases, del mismo cuerpo, centradas */
 const an=W-2*M.pad-(ph?0:W*.10);let f=ph?W*.115:lim(W*.064,40,128);for(let v=0;v<2;v++)for(let i=0;i<4;i++)f=Math.min(f,meArma(meQ8[i],ME_T[i][0],an,H*(H<440?.38:ph?.54:.52),f,20));G.f=f;
 const fd=ph?lim(W*.047,16,20):lim(W*.0215,19,38);meSp.style.fontSize=fd+'px';G.ph0=fd*2.35;
 for(let i=0;i<4;i++){const p=meQ8[i],h=p.offsetHeight,y=(H-h)/2-H*(H<440?.115:.055);p.style.left=(W-an)/2+'px';p.style.top=y+'px';/* lo que dice el punto: en una línea o, si no cabe, en dos */const v=ME_T[i][1].map(t=>{meSp.style.whiteSpace='nowrap';meSp.style.width='';meSp.textContent=t;let w=meSp.offsetWidth+fd*2.2,h=G.ph0,k=1;const T=W-2*M.pad;if(w>T){k=(w-fd*2.2)*.62+fd*2.6>T?3:2;w=Math.min(T,(w-fd*2.2)*(k>2?.46:.62)+fd*2.6);h=fd*(k>2?4.9:3.7)}return{w,h,dos:k>1}});G.b[i]={x:W/2,y:Math.min(y+h+H*(ph?.05:.055)+Math.max(...v.map(q=>q.h))/2,H-M.pad-(ph?66:58)-Math.max(...v.map(q=>q.h))/2),v}}
 /* 3 · su retrato y las cuatro frases del final */
 const rh=al?Math.min(H*(ph?(H<600?.43:.50):.55),W*1.30):Math.min(H*.98,W*.50/.74),rw=rh*.74;G.r={x:0,y:al?H*.075:H*1.04-rh,w:rw,h:rh};
 {const h2=al?Math.min(H*.68,W*1.40):rh,w2=h2*.74;G.r2={x:W/2-.585*w2,y:al?H*.13:G.r.y,w:w2,h:h2}}const x0=al?M.pad:Math.max(G.r.x+rw+W*.035,W*.44),aw=W-M.pad-x0,y0=al?G.r.y+rh+H*.02:0,y1=al?H-M.pad-44-18:H,bt=ph?62:78,ah=al?y1-y0-(ph?bt+8:bt+24):H*.44;let g=al?W*.105:lim(W*.058,36,112);for(let v=0;v<2;v++)for(let i=0;i<3;i++)g=Math.min(g,meArma(meQ8[4+i],ME_Z[i],aw,ah,g,18));
 const tope=H-M.pad-44-14-50-H*.045;/* deja sitio al botón y al reproductor */meQ8.slice(4).forEach((p,i)=>{let k=g;if(i===3)k=meArma(p,ME_Z[3],aw,al?ah:Math.min(H*.45,tope-H*.10),al?W*.17:W*.086,18);p.style.left=x0+'px';p.style.top=(al?y0+(ph?4:18):Math.min(H*(i===3?.47:.46)-p.offsetHeight/2,i===3?tope-p.offsetHeight:H))+'px'});
  {const p=meQ8[7];G.tw=Math.max(...p._l.map(e=>e.offsetWidth));G.tx=meTinta(p,o)}
 meQ8.forEach(p=>{const k=p.querySelector('.pto').getBoundingClientRect();G.q.push({x:k.left-o.left+k.width/2,y:k.top-o.top+k.height/2,d:k.width});p._e=-1});meD._k=-1;
 /* 2 · las dos columnas */
 const gx=Math.max(10,W*.022),a2=W/2-M.pad-gx,yb=H-M.pad-(ph?112:122),fc=ph?lim(W*.042,13,18):al?lim(W*.030,18,40):lim(Math.min(W*.0265,H*.055),17,60),yh=G.yh=ph?M.pad+40:M.pad+(al?46:2);meH.forEach((e,i)=>{e.style.fontSize=fc+'px';e.style.top=yh+'px';e.style[i?'left':'right']=W/2+gx+'px';e._d=(gx+e.offsetWidth/2)*(i?-1:1)});G.y0=yh+fc*1.3;
 meU.forEach((u,i)=>{u.style[i?'left':'right']=W/2+gx+'px';u.style.width=a2+'px';u.classList.toggle('dos',al)});let fz;if(al){/* de pie, cada cosa en una o dos líneas */fz=Math.min(a2*.19,H*.050);for(let k=0;k<30;k++){meU.forEach(u=>u.style.fontSize=fz+'px');if(meW.flat().every(e=>e.offsetHeight<fz*2.4&&e.scrollWidth<=a2+1))break;fz*=.96}}else{meU.forEach(u=>u.style.fontSize='100px');fz=Math.min(a2/Math.max(...meW.flat().map(e=>e.offsetWidth))*100,H/7.6);meU.forEach(u=>u.style.fontSize=fz+'px')}
 const R=al?fz*3.0:fz*1.42;meW.flat().forEach(e=>e._y=-e.offsetHeight/2);G.R=R*Math.max(1,(yb+R*2)/(NP*R));G.yb=yb;G.fz=fz;{const f0=G.y0/H*100,f1=yb/H*100;meU.forEach(u=>u.style.webkitMaskImage=u.style.maskImage=`linear-gradient(transparent ${f0.toFixed(1)}%,#000 ${(f0+(H<440?6:11)).toFixed(1)}%,#000 ${(f1-(ph?14:17)).toFixed(1)}%,transparent ${f1.toFixed(1)}%)`)}
 G.a2=a2;meF.forEach((p,i)=>{const w=al?W-2*M.pad:Math.min(W*.80,1700);p.style.width=w+'px';p.style.left=(W-w)/2+'px';p._k=null;meMano(i)});meBn.style.bottom=M.pad+44+(ph?12:16)+'px';meE.style.fontSize=(ph?16:lim(W*.0115,16,28))+'px';meE.style.left=(W-meE.offsetWidth)/2+'px';meE.style.top=H-M.pad-44-(H<440?10:18)-meE.offsetHeight+'px';ptMide()}
/* la última frase, hecha puntos: se dibuja letra a letra donde está y se toma uno por celda */
function meTinta(p,o){const f=parseFloat(p.style.fontSize),c=document.createElement('canvas'),X=p.offsetLeft-8,Y=p.offsetTop-f*.2,w=c.width=Math.ceil(p.offsetWidth+f),h=c.height=Math.ceil(p.offsetHeight+f*.5),x=c.getContext('2d',{willReadFrequently:true}),R=document.createRange(),T=document.createTreeWalker(p,4),P=[];for(let n;n=T.nextNode();){x.font=`${n.parentNode.closest('.g')?700:400} ${f}px SG`;const a=x.measureText('H').fontBoundingBoxAscent||f*.95;for(let i=0;i<n.length;i++){if(n.data[i]===' ')continue;R.setStart(n,i);R.setEnd(n,i+1);const q=R.getBoundingClientRect();x.fillText(n.data[i],q.left-o.left-X,q.top-o.top-Y+a)}}
 const d=x.getImageData(0,0,w,h).data,C=Math.max(1.7,f/41);let k=0;for(let y=C/2;y<h;y+=C*.866,k++)for(let u=k%2?C:C/2;u<w;u+=C)if(d[((y|0)*w+(u|0))*4+3]>110)P.push([X+u,Y+y]);P.c=C;return P}
/* las tres frases a mano de un lado, del cuerpo que quepa */
function meMano(i){const p=meF[i],t=ME_F[i][meJ[i]%3],le=x=>[...x].map(c=>c===' '?' ':`<i>${c}</i>`).join('');p.innerHTML=t.map(x=>`<p>${x.split('*').map((z,k)=>k%2?`<span class="mk">${le(z)}</span>`:le(z)).join('')}</p>`).join('');const hu=meG.yb-meG.y0;let f=meG.al?Math.min(W*.088,H*.052):Math.min(W*.044,H*.088);for(let k=0;k<34;k++){p.style.fontSize=f+'px';if(p.offsetHeight<hu*.93&&p.scrollWidth<=p.clientWidth+1)break;f*=.96}p.style.top=meG.y0+(hu-p.offsetHeight)/2+'px';p._c=[...p.querySelectorAll('i')];[...p.children].forEach(q=>q._n=q.querySelectorAll('i').length);p._n=-1}
/* líneas que suben desde su renglón y salen por arriba */
function meLin(p,e,s){const k=e<=0||s>=1?0:e+(1-s)*10;if(p._e===k)return;p._e=k;p.style.visibility=k?'visible':'hidden';if(!k)return;const n=p._l.length;p._l.forEach((l,j)=>{const a=oq(e*(1+.16*(n-1))-.16*j),b=sua(s*(1+.10*(n-1))-.10*j);l.style.transform=a>=1&&b<=0?'':`translateY(${((1-a)*140-b*140).toFixed(2)}%)`})}
function mePinta(u,dt){const G=meG,H2=H/2,x=u-A0,k=lim(Math.floor(x/A1),0,3),l=x-k*A1,y=u-B0,z=u-C0;me.style.opacity=meO;meTi+=dt;dtMs=dt*1000;
 /* 1 · las frases */
 for(let i=0;i<4;i++){const li=x-i*A1;meLin(meQ8[i],lim(li/.75),lim((li-A1+.5)/.45))}
 /* 3 · las del final */
 const ZS=[.75,2.45,4.05,5.85];for(let i=0;i<4;i++)meLin(meQ8[4+i],lim((z-ZS[i])/.6),i<3?lim((z-ZS[i+1]+.42)/.4):0);
 /* ── el punto ── */
 let px,py,w,h,tx=0,vis=1;const an=(a,b,t)=>mix(a,b,sua(t));
 if(y<=0){const q=G.q[k],b=G.b[k],pv=k?G.b[k-1]:null,n=l<ME_V[1][0]?0:l<ME_V[2][0]?1:2,[t0,t1,t2]=ME_V[n],bv=b.v[n],ll=sua((l-(k?.0:.42))/(k?.70:.4)),ba=sua((l-1.0)/.42),op=oq((l-t0)/.42)*(1-sua((l-t1)/t2)),D=G.ph0*.42;
  px=mix(k?mix(pv.x,q.x,ll):q.x,b.x,ba);py=mix(k?mix(pv.y,q.y,ll)-Math.sin(ll*Math.PI)*H*.03*(1-ba):q.y,b.y,ba);const d=mix(k?mix(D,q.d,ll):q.d*ll,D,ba);w=mix(d,bv.w,op);h=mix(d,bv.h,Math.min(1,op*1.5));tx=lim((op-.62)/.38);
  if(meD._k!==k*3+n){meD._k=k*3+n;meSp.textContent=ME_T[k][1][n];meSp.style.whiteSpace=bv.dos?'normal':'nowrap';meSp.style.width=bv.dos?bv.w-meG.ph0*.75+'px':''}}
 else if(z<=0){const q=G.b[3],D=G.ph0*.42,m=sua(y/.5),ln=sua((y-.42)/.6),ci=1-sua((y-7.95)/.5),L=y<4?ln:ci;px=mix(q.x,W/2,m);py=mix(q.y,H2,m);w=mix(D,ph3(),L);h=mix(D,H+8,L)}
 else{/* del centro a sus dedos, y de ahí a cerrar cada frase */const D=G.ph0*.42,/* el punto se le mete en la cabeza y de ahí salen las frases */de={x:G.r.x+G.r.w*.62,y:G.r.y+G.r.h*.185,d:Math.max(10,G.r.h*.036)};let a={x:W/2,y:H2,d:D};const P=[[0,.75,de],[ZS[0]+.12,.6,G.q[4]],[ZS[1]+.08,.6,G.q[5]],[ZS[2]+.10,.6,G.q[6]],[ZS[3]+.12,.65,G.q[7]],[8.30,.80,(b=>({x:b.x+b.w*.62,y:b.y+b.h*.185,d:G.q[7].d}))(meCaja(z))]];px=a.x;py=a.y;w=a.d;for(const [t0,du,q] of P){const t=sua((z-t0)/du);if(t<=0)break;px=mix(px,q.x,t);py=mix(py,q.y,t)+Math.sin(t*Math.PI)*(t0===P[1][0]?H*.10:-H*.02);w=mix(w,q.d,t)}w*=1-sua((z-9.05)/.16);h=w}
 function ph3(){return Math.max(2,W*.0018)}
 const o=y<4?sua((y-1.0)/.85):1-sua((y-7.25)/.75);if(y>0&&z<0&&o>.004)vis=0;
 meD.style.visibility=vis&&w>.3?'visible':'hidden';meD.style.width=w.toFixed(2)+'px';meD.style.height=h.toFixed(2)+'px';meD.style.transform=`translate(${(px-w/2).toFixed(2)}px,${(py-h/2).toFixed(2)}px)`;meSp.style.opacity=tx.toFixed(2);
 /* 2 · la pantalla se abre en dos y vuelve a cerrarse */
 const den=y>0&&z<0&&o>.004;meS.style.visibility=den?'visible':'hidden';$('volver').style.color=den&&o>.9?'#111':'#fff';
 if(den){const pe=Math.min(sua((y-5.3)/.55),1-sua((y-6.45)/.55))-Math.min(sua((y-3.0)/.55),1-sua((y-4.15)/.55)),ob=meQ==null?pe:meQ;meA+=(ob-meA)*(meQ==null&&Peli.on?1:1-Math.exp(-dt*6));if(Math.abs(ob-meA)<.002)meA=ob;
  const sx=W*(.5+.5*meA*o),l0=W/2*(1-o),r0=W-l0;meHl.style.clipPath=`inset(0 ${(W-sx).toFixed(1)}px 0 ${Math.min(l0,sx).toFixed(1)}px)`;meHr.style.clipPath=`inset(0 ${(W-r0).toFixed(1)}px 0 ${Math.min(sx,r0).toFixed(1)}px)`;
  /* las palabras: bajan siempre, despacio; se apagan abajo y vuelven por arriba */
  if(!quieto&&!(Peli.par&&meQ==null))meCae+=dt*H*.056;const en=oq((y-1.05)/1.5),fu=sua((y-7.1)/.7),T=NP*G.R,ba=meCae+G.yb+G.R*.7-(1-en)*H*.75+fu*H*.10;
  [0,1].forEach(i=>{const ab=i?meA<-.35:meA>.35;meDim[i]+=((ab?0:1)-meDim[i])*(1-Math.exp(-dt*6));meH[i].style.opacity=1-fu;meH[i].style.transform=`translateX(${(meH[i]._d*lim(i?-meA:meA)*o).toFixed(1)}px)`;meU[i].style.opacity=(meDim[i]*(1-fu)).toFixed(3);
   meW[i].forEach((e,j)=>{let p=((ba-j*G.R)%T+T)%T-G.R*1.6;const no=p>G.yb+G.R*.2;if(no){if(e._v!==0){e._v=0;e.style.visibility='hidden'}return}if(e._v!==1){e._v=1;e.style.visibility='inherit'}e.style.transform=`translateY(${(p+e._y).toFixed(1)}px)`});
   /* a mano, letra a letra, con un respiro entre frases */
   const F=meF[i],ac=(i?-meA:meA)*o>.72;if(!ac&&(i?-meA:meA)<.02&&meZt[i]>0){meZt[i]=0;if(meQ!=null||!Peli.on){meJ[i]++;meMano(i)}}if(ac)meZt[i]+=dt;let r=quieto?9999:meZt[i]*27,n=0;if(r>0){let c=0;for(const q of F.children){const m=q._n,t=Math.min(m,Math.floor(r));n=c+t;c+=m;if(q._s!==(t>=m)){q._s=t>=m;q.classList.toggle('si',q._s)}if(t<m)break;r-=m+13;if(r<=0)break}}else for(const q of F.children)if(q._s){q._s=false;q.classList.remove('si')}if(F._n!==n){F._c.forEach((q,j)=>{const v=j<n;if(q._v!==v){q._v=v;q.style.opacity=v?1:0}});F._n=n}F.style.opacity=lim(((i?-meA:meA)-.55)/.3).toFixed(2)})}
 const eb=sua((y-2.1)/.4)*(1-sua((y-7.0)/.25));meBn.style.opacity=eb;meBn.style.visibility=eb>0?'visible':'hidden';const od=meQ==null?(meA>.5?1:meA<-.5?-1:0):meQ;meB.forEach((b,i)=>{const si=i?od<0:od>0,no=i?od>0:od<0,t=si?'Cerrar':i?'Así nos va':'Por qué lo veo así';if(b.textContent!==t)b.textContent=t;b.style.opacity=no?.3:1});
 /* 3 · el retrato; la última frase se hace puntos */
 {const p=meQ8[7],k=1-lim((z-7.24)/.14);if(p._o!==k)p.style.opacity=p._o=k}const ee=sua((z-9.75)/.4);meE.style.opacity=ee;meE.style.visibility=ee>0?'visible':'hidden';meE.style.transform=ee<1?`translateY(${(1-ee)*14}px)`:'';ptPinta(z,W/2,H2)}
/* dónde está el retrato: a un lado y, al final, en el centro */
const meCaja=z=>{const a=meG.r,b=meG.r2,t=sua((z-8.75)/1.45);return t?{x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),h:mix(a.h,b.h,t)}:a};
/* ── MILES DE PUNTOS: el retrato ── */
const MIL={g:null,n:0,im:null,m:[-9e3,-9e3,0],mm:[-9e3,-9e3,0]};
{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);MIL.im={w:i.width,h:i.height,d:x.getImageData(0,0,i.width,i.height).data};if(meG)ptMide()};MIL.pide=()=>{MIL.pide=()=>{};i.src='{{PERFIL}}'}}
me.addEventListener('pointermove',e=>{MIL.m=[e.clientX,e.clientY,e.pointerType==='mouse'?1:0]});me.addEventListener('pointerleave',()=>MIL.m[2]=0);
function ptCrea(){const g=MIL.g=mePt.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});if(!g)return;const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o},p=MIL.p=g.createProgram();
 g.attachShader(p,sh(g.VERTEX_SHADER,`precision highp float;attribute vec3 aP;attribute vec3 aR;attribute vec3 aT;uniform vec4 uB;uniform float uP,uE,uW;uniform vec2 uQ;uniform vec2 uV,uD;uniform float uF,uO,uT,uC,uK;uniform vec3 uM;uniform vec4 uL;varying float vS;varying vec3 vC;
 void main(){vec2 t=uB.xy+aP.xy*uB.zw;float d=aR.x*.55+distance(aP.xy,vec2(.45,.38))*.55,e=clamp((uF*2.05-d)/1.05,0.,1.);e=1.-pow(1.-e,4.);
 vec2 v=t-uD,n=vec2(-v.y,v.x);vec2 q=uD+v*e+n*sin(3.1416*e)*(aR.y-.5)*1.1;
 q+=vec2(sin(uT*.8+aR.x*50.),cos(uT*.7+aR.y*50.))*uC*.13;float tx=step(2.5,aP.z),s=mix(aP.z*mix(.55,1.,e),0.,tx);vec2 lu=mix(aP.xy,aT.xy,tx);vC=vec3(.702,.886,.749);
 /* la mente se abre: de media frente hacia arriba se suelta y se lo lleva el aire, sin parar */
 float w=(1.-tx)*smoothstep(.33,.13,aP.y)*step(aR.z,.10+.78*smoothstep(.27,.09,aP.y))*uO,on=step(.001,w)*uO,L=fract(uT*(.045+.06*aR.y)+aR.x*7.3),ab=fract(aR.x*13.7);
 vec2 a=mix(vec2(mix(-.30,1.75,pow(aR.y,1.25)),-mix(.10,.70,ab)+.22*aR.y),vec2(mix(-.60,.80,aR.y),-mix(.12,.60,ab)),uE)*uB.w;
 q+=w*(a*pow(L,1.35)+vec2(sin(L*7.+aR.x*9.),cos(L*6.+aR.z*9.))*uC*9.*L);s=mix(s,max(s,.42+.75*aR.y*aR.y)*smoothstep(0.,.06,L)*(1.-smoothstep(.62,1.,L)),on);
 /* la frase, hecha los mismos puntos: se suelta por donde está la cabeza, sube, entra por arriba y cada punto se queda en su sitio del retrato */
 float o=(aP.x-uL.x)/(uL.z-uL.x)*.48+(aP.y-uL.y)/(uL.w-uL.y)*.14+aR.x*.30,k=clamp((uP*1.92-o)/.98,0.,1.),z1=k*k*(3.-2.*k),b=1.-z1;
 vec2 T=uB.xy+aT.xy*uB.zw,Q=uB.xy+(uQ+vec2(.42*(aR.y-.4),-.34*aR.z))*uB.zw,f=b*b*aP.xy+2.*b*z1*Q+z1*z1*T+vec2(sin(k*8.+aR.x*40.),cos(k*7.+aR.y*40.))*uC*4.5*sin(3.1416*k);
 q=mix(q,f,tx);float s1=mix(mix(aP.z-3.,.50+.65*aR.z*aR.z,smoothstep(0.,.22,k)),aT.z,smoothstep(.78,1.,k))*step(.0005,uP);s=mix(s,s1,tx);vC=mix(vC,mix(vec3(1.),vC,smoothstep(.12,.70,k)),tx);
 /* al final el cuerpo se deshace por los bordes y una onda sale de la cabeza */
 float fi=smoothstep(.04,.30,lu.x+(aR.z-.5)*.20)*(1.-smoothstep(.56,.80,lu.y+(aR.y-.5)*.12));s*=mix(1.,fi,uE*mix(1.,smoothstep(.7,1.,k),tx));
 float dd=distance(lu*vec2(.74,1.),vec2(.46,.19));s*=1.+.75*exp(-pow((dd-uW*1.05)*8.,2.))*step(.001,uW)*(1.-uW);
 vec2 m=q-uM.xy;float r=length(m)+.001,km=smoothstep(uB.w*.17,0.,r)*uM.z;q+=m/r*km*uB.w*.055*(.4+aR.x);
 /* por donde está el texto pasan casi apagadas */{vec2 z=smoothstep(vec2(-26.),vec2(6.),q-uL.xy)*smoothstep(vec2(-26.),vec2(6.),uL.zw-q);s*=1.-.90*z.x*z.y*on*(1.-uP);}vS=s*uC*uK;gl_PointSize=vS+1.5;gl_Position=vec4(q/uV*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`));
 g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision mediump float;varying float vS;varying vec3 vC;uniform float uA;void main(){float d=length(gl_PointCoord-.5)*(vS+1.5),a=clamp(vS*.5-d+.5,0.,1.)*uA*min(1.,vS*.9);gl_FragColor=vec4(vC,1.)*a;}`));g.linkProgram(p);g.useProgram(p);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);MIL.u={};for(const k of['uB','uV','uD','uF','uO','uT','uC','uK','uM','uA','uL','uP','uE','uW','uQ'])MIL.u[k]=g.getUniformLocation(p,k);MIL.b=g.createBuffer()}
/* un punto por celda, al tresbolillo; el tamaño es la luz de la foto */
function ptMide(){MIL.n=0;if(!MIL.im||!meG)return;const {w,h}=meG.r,C=MIL.c=lim(h/235,2.4,5.0),A=[],I=MIL.im;let f=0;for(let y=C/2;y<h;y+=C*.866,f++)for(let x=f%2?C:C/2;x<w;x+=C){const X=x/w,Y=y/h,v=I.d[((Math.min(I.h-1,Y*I.h|0))*I.w+Math.min(I.w-1,X*I.w|0))*4];if(v<15)continue;let s=.15+1.0*(v-20)/235;if(meG.al)s*=1-Math.pow(lim((Y-.72)/.28),1.3);if(s<.05)continue;A.push(X,Y,Math.max(.12,s),Math.random(),Math.random(),Math.random(),0,0,0)}/* cada punto de la frase, con su sitio en el retrato: sobre todo, en la cabeza */{const N=A.length/9,T=meG.tx||[],q=T.c*1.22/C;for(const [x,y] of T){let j=0;for(let k=0;k<14;k++){j=(Math.random()*N|0)*9;if(A[j]>.2&&A[j+1]<.62&&A[j+2]>.2&&(A[j+1]<.40||Math.random()<.4))break}A.push(x,y,3+q,Math.random(),Math.random(),Math.random(),A[j]+(Math.random()-.5)*.004,A[j+1]+(Math.random()-.5)*.004,Math.min(1.05,A[j+2]+.22))}}MIL.a=new Float32Array(A);MIL.n=A.length/9;MIL.su=true}
let dtMs=16;function ptPinta(z,dx,dy){const si=z>-.02;if(!si||!MIL.n){if(mePt._v!==0){mePt._v=0;mePt.style.visibility='hidden'}if(z>-6&&!MIL.g&&MIL.n)ptCrea();return}if(!MIL.g)ptCrea();const g=MIL.g;if(!g)return;if(mePt._v!==1){mePt._v=1;mePt.style.visibility='visible'}
 MIL.l=mix(MIL.l||16,dtMs,.06);if(MIL.l>27&&(MIL.q||2)>1){MIL.q=(MIL.q||2)-.5;MIL.l=16}const K=Math.min(devicePixelRatio||1,MIL.q||2),cw=Math.round(W*K),ch=Math.round(H*K);if(mePt.width!==cw||mePt.height!==ch){mePt.width=cw;mePt.height=ch}g.viewport(0,0,cw,ch);if(MIL.su){MIL.su=false;g.bindBuffer(g.ARRAY_BUFFER,MIL.b);g.bufferData(g.ARRAY_BUFFER,MIL.a,g.STATIC_DRAW);const a=g.getAttribLocation(MIL.p,'aP'),r=g.getAttribLocation(MIL.p,'aR'),t=g.getAttribLocation(MIL.p,'aT');[a,r,t].forEach((k,i)=>{g.enableVertexAttribArray(k);g.vertexAttribPointer(k,3,g.FLOAT,false,36,i*12)})}
 const m=MIL.mm;for(let i=0;i<2;i++)m[i]+=(MIL.m[i]-m[i])*.14;m[2]+=((quieto?0:MIL.m[2])-m[2])*.07;const u=MIL.u,B=meCaja(z);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
 g.uniform4f(u.uB,B.x,B.y,B.w,B.h);g.uniform2f(u.uV,W,H);g.uniform2f(u.uD,dx,dy);g.uniform1f(u.uF,lim((z-.02)/1.75));g.uniform1f(u.uO,sua((z-5.95)/1.05)*(1-.52*sua((z-7.6)/1.2)));g.uniform1f(u.uP,lim((z-7.22)/1.75));g.uniform1f(u.uE,sua((z-8.05)/1.05));g.uniform1f(u.uW,lim((z-9.05)/1.25));if(meG.al)g.uniform2f(u.uQ,1.02,.02);else g.uniform2f(u.uQ,.80,-.02);g.uniform1f(u.uT,quieto?3:meTi);g.uniform1f(u.uC,MIL.c*B.h/meG.r.h);g.uniform1f(u.uK,K);g.uniform3f(u.uM,m[0],m[1],m[2]*lim(z-1.6));g.uniform1f(u.uA,1);{const e=meQ8[7],t=e.offsetTop,l=e.offsetLeft;g.uniform4f(u.uL,l,t,l+(meG.tw||0),t+e.offsetHeight)}g.drawArrays(g.POINTS,0,MIL.n)}
const meAbre=d=>{const v=meQ==null?Math.round(meA):meQ;Peli.on=false;meQ=v===d?0:d};
meB.forEach((x,i)=>x.addEventListener('click',()=>meAbre(i?-1:1)));meE.addEventListener('click',()=>$('volver').click());
meS.addEventListener('click',e=>{if(+meBn.style.opacity<.6)return;const v=meQ==null?Math.round(meA):meQ;meAbre(v||(e.clientX<W/2?1:-1))});
/* el guion: [dónde, cuántos segundos]; repetir sitio = tiempo para leer */
const guion1=()=>{const U=(...h)=>h.map(([u,s,f])=>[u*MU,s,f]),lee=[2.0,1.7,2.6,2.6],dice=[[2.0,2.6,2.3],[1.0,1.7,1.4],[2.2,1.9,1.5],[1.7,2.2,1.3]];return[...[0,1,2,3].map(k=>{const a=A0+k*A1,d=dice[k];return U([a+.85,k?1.8:1.4],[a+.85,lee[k]],[a+1.85,1.2],[a+1.85,d[0]],[a+2.55,.75],[a+2.55,d[1]],[a+3.32,.75],[a+3.32,d[2]])}),
 U([B0+2.6,3.2],[B0+2.6,7.0]),U([B0+3.75,1.0],[B0+3.75,11.8]),U([B0+4.85,1.0],[B0+4.85,4.0]),U([B0+6.05,1.0],[B0+6.05,11.0]),U([B0+7.05,1.0],[B0+7.05,.6]),
 U([C0+1.6,4.0],[C0+1.6,1.7]),U([C0+3.2,1.4],[C0+3.2,1.6]),U([C0+4.9,1.5],[C0+4.9,2.4]),U([C0+7.2,3.0],[C0+7.2,3.2]),U([C0+10.4,6.2,.35],[C0+10.4,3.4])]};
/* un paso de reloj; true mientras esta página manda */
function mePaso(dt){if(sec!==1||C<R.fin){me.hidden=true;return false}
 if(hacia<0){if(meV<=0){me.hidden=true;return false}meO=Math.max(0,meO-dt/.35);me.style.opacity=meO;if(meO<=0){meV=0;meO=1;me.scrollTop=0;me.hidden=true;$('volver').style.color='';return false}return true}
 me.hidden=false;if(meV===0){MIL.pide();me.scrollTop=0;meP=0;meA=0;meQ=null;meCae=0;meJ=[0,0];meZt=[0,0];meMedir();peInicia(me,guion1());me.focus({preventScroll:true})}meV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);meP+=(o-meP)*k;if(Math.abs(o-meP)<.0008)meP=o;mePinta(meP,dt);return true}
/* para las pruebas: ggMe(posición, lado abierto) */
window.ggMe=(u,ab=null)=>{$('li').hidden=true;ggSec(1,R.fin);hacia=1;me.hidden=false;meO=1;MIL.pide();meMedir();meV=9;peInicia(me,guion1());Peli.on=false;Peli.par=true;meQ=ab;meA=ab||0;meP=u;me.scrollTop=u*H*MU;meTi=8;for(let i=0;i<60;i++)mePinta(u,.1);pePaso(0)};
window.ggMeC=[A0,A1,B0,C0,MT];
