/* ══ TRAYECTORIA · 1. ¿Quién soy? → Soy Marcos. ══
   La apertura de kubrick.life (25/12, web del día en Awwwards: una vida contada como una película): el nombre llena la pantalla, las letras se vuelven
   una ventana a su retrato en blanco y negro, la cámara entra por una letra hasta que la foto lo llena todo, y él se presenta frase a frase.
   El MISMO plano cierra la historia en la etapa 12, y allí coge el color. Notas a mano: jorgerieraflores.com. Textos: los del dueño (24/12). */
const YO={t:[['¿Quién','*soy?'],['Soy','*Marcos.']],
 notas:['marciano,|según mi libro','el del|delantal','no salgo|en la tele'],
 p:['Me apasionan la gastronomía, los negocios y *todo lo que pasa detrás* de ellos.',
    'Un negocio es mucho más que una buena carta: son *personas, números y decisiones* en equilibrio.',
    'No creo en hacer las cosas porque siempre se han hecho de la misma forma. Creo en preguntar, probar, equivocarme y volver a construir *hasta llegar al resultado que buscamos.*']};
/* móvil de pie; tumbado usa el diseño ancho, y si es bajo (menos de 480) se aprieta */
const esMo=()=>W<700&&H>W*.8,esBajo=()=>!esMo()&&H<480,/* de pie, también la tableta: el texto va debajo de él */dePie=()=>esMo()||W<H;
const yo=$('yo'),yoT=[$('yoT'),$('yoT2')],yoN=$('yoN'),yoFi=(()=>{const e=document.createElement('div');e.className='nota ft';e.setAttribute('aria-hidden','true');e.innerHTML='<div></div><svg></svg>';e.style.opacity=0;$('yoN').after(e);return e})(),yoX=$('yoX'),yoE=$('yoE'),yoL1=yo.firstElementChild;
/* LA VOZ DE LA CASA es la del logo: minúsculas, una palabra fina y otra gruesa, y el punto verde al final. «*» = lo que va en gruesa */
const voz=(p,fin)=>{let n=false;return[...p].map((x,i)=>x==='*'?(n=!n,''):`<span class="q${n?' n':''}${x===' '?' hu':''}${fin&&x==='.'&&i===p.length-1?' pt':''}">${x===' '?'&nbsp;':x}</span>`).join('')},letras=L=>L.map((p,i)=>`<span class="yl">${voz(p,i===L.length-1)}</span>`).join(' '),letrea=(e,l)=>{e.innerHTML=letras(l)};
/* centro y radio del punto final de un titular, para que las transiciones nazcan de él */
const puntoDe=(h,g,lh)=>{const q=h.querySelector('.pt');if(!q)return[W/2,H/2,4];const c=puntoDe.c=puntoDe.c||document.createElement('canvas').getContext('2d');c.font='700 100px SG';const t=c.measureText('.'),k=g/100,rr=(t.actualBoundingBoxAscent+t.actualBoundingBoxDescent)/2*k,b=((lh*100-(t.fontBoundingBoxAscent+t.fontBoundingBoxDescent))/2+t.fontBoundingBoxAscent)*k;return[q.offsetLeft+((-t.actualBoundingBoxLeft+t.actualBoundingBoxRight)/2)*k,q.offsetTop+b-rr,rr]};
yoT.forEach((e,i)=>letrea(e,YO.t[i]));
yoX.innerHTML=YO.p.map(t=>{let v=0;return'<p>'+t.split(' ').map(w=>{const a=w.startsWith('*'),z=a?w.slice(1):w,f=z.endsWith('*');if(a)v=1;const h=`<span class="pw${v?' ve':''}">${f?z.slice(0,-1):z}</span>`;if(f)v=0;return h}).join(' ')+'</p>'}).join('');
const yoQ=yoT.map(e=>[...e.querySelectorAll('.q')]),yoP=[...yoX.children].map(p=>[...p.querySelectorAll('.pw')]),yoM=yoQ.map(L=>L.map(()=>[0,0]));
const azar=i=>(Math.sin(i*127.1+3.7)*43758.5453%1+1)%1;
const sua=x=>{x=lim(x);return x*x*(3-2*x)};
let yoV=0,yoS=0,yoF=1,yoNi=0,yoNt=0,yoRx=-9e3,yoRy=0,yoG={};
/* «entra»: la cámara cruza la letra y sale ya en la foto buena, él a la derecha y el texto a la izquierda (26/12, pedido del dueño); antes salía centrada y luego se apartaba */const YT={cambia:[.05,.17],barre:[.20,.33],entra:[.35,.53],abre:[.35,.53],p:[[.57,.70],[.71,.84],[.875,1.18]],/* de su retrato a él con un cliente */cli:[.835,.895]};
/* el retrato en blanco y negro (ya revelado en su archivo: aquí no se calcula nada) */
const yoC=$('yoC'),yoD=$('yoD'),yc=yoC.getContext('2d'),BNM='{{BN_MARCOS}}',yoJ=$('yoJ'),yoJi=yoJ.querySelector('img');let yoB=null,yoBp=0,yoA=0;
const yoRevela=()=>{if(yoBp)return;yoBp=1;const i=new Image();i.src=BNM;(i.decode?i.decode():new Promise((a,b)=>{i.onload=a;i.onerror=b})).then(()=>yoB=i).catch(()=>{yoBp=0});yoJi.src='{{BN_CLIENTE}}'};setTimeout(yoRevela,3500);
/* el encuadre final es el mismo de la etapa 12 (encuadra) */
const yoFin=()=>[mix(.725,.5,lim((W/H-.6)/.75)),.40],borde=(c,l,t)=>lim(c,l/t/2,1-l/t/2)*t-l/2;
/* mientras la letra crece la cara no se mueve de dentro de ella; cuando ya cabe, la cámara se aparta y enseña la cocina */
function yoMarco(e,p){const iw=yoB.width,ih=yoB.height,k0=Math.max(W/iw,H/ih)*2.15,k1=Math.max(W/iw,H/ih)*1.04,k=k0*Math.pow(k1/k0,.12*e+.88*p),w=iw*k,h=ih*k,f=yoFin(),w1=iw*k1,h1=ih*k1,cx=mix(yoG.o[0],.727*w1-borde(f[0],W,w1),p),cy=mix(yoG.o[1],.262*h1-borde(f[1],H,h1),p);return[lim(cx-.727*w,W-w,0),lim(cy-.262*h,H-h,0),w,h]}
/* las letras del nombre, dibujadas donde están en la página */
function yoLetras(){const h=yoT[1],g=yoG.g,x0=(W-yoG.an[1])/2,c=yc;c.font=`700 100px SG`;const a=c.measureText('M'),b=((100-(a.fontBoundingBoxAscent+a.fontBoundingBoxDescent))/2+a.fontBoundingBoxAscent)*g/100;const L=yoQ[1].map(e=>{let x=0,y=0,n=e;while(n&&n!==h){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return{t:e.textContent.trim(),x:x0+x,y:yoG.yc+y+b,w:e.classList.contains('n')?700:400,p:e.classList.contains('pt'),an:e.offsetWidth}}).filter(l=>l.t);
 /* por dónde entra la cámara: el palo derecho de la primera letra gruesa, que es donde está su cara */
 const M1=L.find(l=>l.w===700)||L[0],o=document.createElement('canvas');o.width=o.height=200;const z=o.getContext('2d',{willReadFrequently:true});z.font='700 200px SG';z.fillText(M1.t,0,180);const d=z.getImageData(0,110,200,1).data;let j=199;while(j>0&&d[j*4+3]<128)j--;let i=j;while(i>0&&d[i*4+3]>127)i--;if(j<=i){i=20;j=50}
 const px=M1.x+(i+j)/400*g,py=M1.y-.35*g,lado=(j-i)/400*g;yoG.L=L;yoG.o=[px,py];/* dónde queda su cara en la foto final: la letra se abre justo ahí */const k1=yoB?Math.max(W/yoB.width,H/yoB.height)*1.04:0,f=yoFin(),fx=k1?.727*yoB.width*k1-borde(f[0],W,yoB.width*k1):px,fy=k1?.262*yoB.height*k1-borde(f[1],H,yoB.height*k1):py;yoG.c=[fx,fy];yoG.B=!!yoB;yoG.S=Math.max(Math.max(fx,W-fx)/lado,Math.max(fy,H-fy)/(.30*g))*1.25}
function yoLienzo(q,s){if(yoB&&yoG.L&&!yoG.B)yoLetras();const p=sua((q-YT.abre[0])/(YT.abre[1]-YT.abre[0])/.86);const b=lim((q-YT.barre[0])/(YT.barre[1]-YT.barre[0])),e=lim((q-YT.entra[0])/(YT.entra[1]-YT.entra[0])),si=yoB&&b>0;yoC.style.visibility=si?'visible':'hidden';yoD.style.setProperty('--v',p);yoD.style.visibility=si&&p>0?'visible':'hidden';if(!si)return 0;
 const d=Math.min(W*H>1.6e6?1.25:2,devicePixelRatio||1),cw=Math.round(W*d),ch=Math.round(H*d);if(yoC.width!==cw||yoC.height!==ch){yoC.width=cw;yoC.height=ch}/* con cada frase, la cámara se le acerca un poco más */const c2=sua((q-.688)/.07),c3=sua((q-.828)/.07);yoC.style.transform=e?`scale(${((1+.075*p*(quieto?0:Math.exp(-yoA/7)))*(1+.13*c2+.15*c3)).toFixed(5)})`:'';if(yoC._e===1&&p===1&&e===1)return 1;yoC._e=p===1&&e===1?1:0;
 const c=yc,G=yoG,z=Math.pow(G.S,Math.pow(e,1.25)),F=yoMarco(e,p),lleno=z>=G.S*.999,ox=mix(G.o[0],G.c[0],p),oy=mix(G.o[1],G.c[1],p),pon=v=>{c.setTransform(d*z,0,0,d*z,d*(ox-G.o[0]*z),d*(oy-G.o[1]*z));for(const l of G.L){const x=(l.x-G.o[0])*z+ox,w=(l.an+G.g*.1)*z;if(x>W||x+w<0)continue;c.font=`${l.w} ${G.g}px SG`;c.fillStyle=v&&l.p?'#b3e2bf':'#fff';c.fillText(l.t,l.x,l.y)}c.setTransform(d,0,0,d,0,0)};
 c.setTransform(d,0,0,d,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);c.textBaseline='alphabetic';
 if(!lleno){pon(0);c.globalCompositeOperation='source-in'}c.drawImage(yoB,...F);const lz=.26*(1-lim(e/.55));if(lz){/* dentro de las letras, la foto un punto más clara: el nombre se lee siempre */c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(255,255,255,${lz})`;c.fillRect(0,0,W,H)}c.globalCompositeOperation='source-over';
 if(b<1){const y=mix(G.yc-G.g*.05,G.yc+G.g*1.2,b);c.save();c.beginPath();c.rect(0,y,W,H-y);c.clip();c.clearRect(0,y,W,H-y);pon(1);c.restore()}return 1}

function yoMedir(){const m=esMo(),pad=M.pad,ba=esBajo();yo.style.setProperty('--alto',H+'px');for(const e of yoT){e.style.fontSize='100px';e.style.transform='none'}
 const g=Math.min((W-2*pad)/Math.max(...yoT.map(e=>e.offsetWidth))*100*(m?1:.92),H*(m?.30:.36));for(const e of yoT)e.style.fontSize=g+'px';const li=m?1.35:1;
 yoG={g,yc:(H-g)/2,an:yoT.map(e=>e.offsetWidth)};yoLetras();yoC._e=0;
 /* las frases, en lo negro de la foto: a su lado en ancho, debajo en el móvil */
 const a=dePie(),ch=a?Math.min(W-2*pad,640):Math.min(W*.46,820);let f=a?lim(W*.062,20,40):lim(Math.max(W*.033,H*.032),19,62);yoX.style.width=ch+'px';yoX.style.left=pad+'px';yoG.pie=a?pad+74:0;
 for(let i=0;i<14;i++){yoX.style.fontSize=f+'px';if(Math.max(...[...yoX.children].map(p=>p.offsetHeight))<(a?H*.36:H-(ba?70:H*.26)))break;f*=.94}
 yoN.style.fontSize=(m?25:lim(W*.0205,24,40))+'px';yoFi.style.fontSize=fiPx()+'px';
 /* él con el cliente: en ancho, a la derecha; de pie, arriba, con las manos y los papeles por encima del texto */
 const jw=a?W*1.02:Math.max(W*.52,H*.68),jh=jw*1248/816,j=yoJ.firstElementChild,jx=a?-W*.01:W-jw,jt=a?-lim((jh*.73-(H-yoG.pie-yoX.children[2].offsetHeight-14))/(jh*.18))*jh*.18:H*(ba?.31:.33)-jh*.315;j.style.cssText=`left:${jx}px;width:${jw}px;--x:${(a?0:jw*.30)}px`;yoJi.style.cssText=`top:${jt}px;height:${jh}px`;yoG.j=[jw*.352,jt+jh*.315,jx];foMedir()}

function yoPinta(){const v=yoV,s=yoF,G=yoG,m=esMo(),q=yoS,cam=(q-YT.cambia[0])/(YT.cambia[1]-YT.cambia[0]),foto=yoLienzo(q,s),fuera=foto?1:0,sinF=foto?0:sua((q-YT.entra[0])/.08);
 yoT.forEach((h,n)=>{h.style.transform=`translate(${(W-G.an[n])/2}px,${G.yc}px)`;h.style.opacity=s*(1-sinF);h.style.visibility=!fuera&&(n?cam>0:cam<1)?'visible':'hidden';const L=yoQ[n];L.forEach((l,i)=>{const r=i/L.length*.5,c=n?sua((cam-.28-r*.75)/.35):1-sua((cam-r*.75)/.35),t=Math.min(n?1:E(tramo(v,.05+i*.035,.8)),c),mv=yoM[n][i],k=1-sua((q-.17)/.03);l.style.opacity=t;l.style.transform=`translate(${(mv[0]*k).toFixed(3)}em,${(mv[1]*k+(1-t)*(n||v<1.4?.42:-.42)).toFixed(3)}em)`;l.style.filter=t>.995?'':`blur(${((1-t)*.09).toFixed(3)}em)`})});
 yoP.forEach((P,i)=>{const [d,h]=YT.p[i],n=P.length,a=(q-d)/(h-d),p=yoX.children[i],sal=sua((a-.88)/.12);p.style.visibility=a>0&&a<1?'visible':'hidden';if(a<=0||a>=1)return;p.style.top=dePie()?H-G.pie-p.offsetHeight+'px':(H-p.offsetHeight)/2+'px';p.style.opacity=(1-sal)*s;const dur=i===2?.395:.50;P.forEach((w,j)=>{const u=lim((a/dur*(n+5)-j)/5);w.style.opacity=u;w.style.transform=u>=1?'':`translateY(${(1-u)*.40}em)`})});
 /* la nota: primero junto al nombre; después le señala a él, en el mismo sitio donde al final pondrá «sí, el mismo» */
 const w=yoJi.naturalWidth?lim((q-YT.cli[0])/(YT.cli[1]-YT.cli[0])):0;const el=q>YT.abre[1]-.012,nw=yoN.offsetWidth,nh=yoN.offsetHeight;if(el){/* señala su cara, por el lado de la nota, y va con ella cuando la cámara se acerca */const z=parseFloat((yoC.style.transform||'scale(1').slice(6))||1,v=dePie(),ox=W*(v?.5:.73),oy=H*(v?.34:.42),w1=yoB?yoB.width*Math.max(W/yoB.width,H/yoB.height)*1.04:W,to=[ox+(G.c[0]-w1*.050-ox)*z,oy+(G.c[1]+w1*.004-oy)*z],f=parseFloat(yoFi.style.fontSize);fina(yoFi,YO.notas[yoNi]||YO.notas[1],(yoNt+.05)/1.5,yoFo*(!yoB||w>.3?0:lim(1-w/.3))*s,v?M.pad+4:to[0]-f*11,to[1]-f*(v?6:4.6),to)}else{yoFi.style.opacity=0;const fz=parseFloat(yoN.style.fontSize),an=G.an[0],nx=m?W-M.pad-nw-2:Math.min((W+an)/2+fz*.6,W-M.pad-nw-fz*.5);yoN.style.transform=`translate(${nx}px,${Math.max(G.yc-nh*(m?1.98:1.75),m?44:18)}px) rotate(${m?4:9}deg)`}
 /* el corte: la cámara está sobre su cara y se aparta hasta descubrir con quién habla */
 yoJ.style.visibility=w>0?'visible':'hidden';if(w>0){const z=sua(w),J=G.j,k=(1+.30*(1-z))*(1+(quieto?0:.028*Math.exp(-yoAj/6)));yoJ.style.opacity=sua(w/.6);yoJi.style.transformOrigin=`${J[0]}px ${J[1]-parseFloat(yoJi.style.top)}px`;yoJi.style.transform=`translate(${((G.c[0]-J[2]-J[0])*(1-z)).toFixed(1)}px,${((G.c[1]-J[1])*(1-z)).toFixed(1)}px) scale(${k.toFixed(4)})`}
 yoN.style.visibility=el||q>YT.cambia[0]+.02?'hidden':'';
 yoE.style.opacity=E(tramo(v,1.5,.8))*(1-lim(q/.04))*s}

/* la nota: se teclea, dibuja la flecha, espera, se va y llega otra */
const tecla=(b,t,k)=>{const h=t.split('|').map(z=>{const c=Math.max(0,Math.min(z.length,k));k-=z.length+1;return `<span><b>${z.slice(0,c)}</b><i>${z.slice(c)}</i></span>`}).join('');if(b._t!==h){b.innerHTML=h;b._t=h}};
/* la nota de una foto: sale un punto en lo que se nombra, de ahí un hilo hasta el pie y, encima, las dos líneas. p: 0..1 · x,y: esquina del texto · to: lo que señala (o nada) */
const fiPx=()=>Math.max(14.5,Math.min(Math.max(W,H*.9)*.0134,27)),fina=(n,t,p,o,x,y,to)=>{const d=n.firstChild,s=n.querySelector('svg');if(n._t!==t){n._t=t;d.innerHTML=t.split('|').map(z=>`<span><b>${z}</b></span>`).join('');s.removeAttribute('viewBox');s.innerHTML='<path pathLength="1"/><circle/>';n._w=0}n.style.opacity=p>0?o:0;if(p<=0||o<=0)return;const f=parseFloat(n.style.fontSize);if(!n._w||n._f!==f){n._f=f;n._w=d.offsetWidth;n._h=d.offsetHeight}const w=n._w,h=n._h,r=y+h+f*.34;d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
 const k=to?.42:0,[P,O]=s.children;if(to){const iz=Math.abs(to[0]-x)<Math.abs(to[0]-x-w),a=iz?x:x+w,b=iz?x+w:x;P.setAttribute('d',`M${to[0].toFixed(1)} ${to[1].toFixed(1)}L${a.toFixed(1)} ${r.toFixed(1)}L${b.toFixed(1)} ${r.toFixed(1)}`);O.setAttribute('cx',to[0]);O.setAttribute('cy',to[1]);O.setAttribute('r',(sua(p/.14)*Math.max(2.6,f*.17)).toFixed(2))}else{P.setAttribute('d',`M${x} ${r}L${x+w} ${r}`);O.setAttribute('r',0)}
 P.style.strokeDashoffset=(1-sua((p-.06)/(k+.34))).toFixed(4);d.querySelectorAll('b').forEach((e,i)=>e.style.transform=`translateY(${((1-sua((p-k-i*.14)/.40))*120).toFixed(1)}%)`)};
const flecha=(n,f)=>n.querySelectorAll('path').forEach((p,i)=>p.style.strokeDashoffset=1-lim(f*1.5-i*.9));
function yoNota(dt){const f=yoS>YT.abre[1]-.012?1:0;if(f!==yoNf){yoNf=f;yoNi=f;yoNt=f?-.3:0}yoNt+=dt;if(!f){const t=YO.notas[0],fin=t.length*.052;tecla(yoN.firstChild,t,Math.floor(yoNt/.052));flecha(yoN,E(lim((yoNt-fin-.05)/.45)));yoN.style.opacity=yoF;yoFo=0;return}
 /* cada nota con su frase: la segunda entra con «un negocio es mucho más» */const sale=yoNi<YO.notas.length-1?yoS>YT.p[0][1]-.012?yoNs=lim(yoNs+dt/.3):yoNs=0:yoNs=0;if(yoNi>1&&yoS<YT.p[0][1]-.02){yoNi=1;yoNt=2}yoFo=1-sale;if(sale>=1){yoNt=-.15;yoNi++;yoNs=0}}let yoFo=0;let yoNf=0,yoNs=0,yoAj=0;

/* el cursor redondo de cuberto.com: crece sobre las letras y las invierte */
const cu=$('cu');let cx=-99,cy=0,cs=0,cq=0;yo.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')cq=e.target.closest('.q,.vl,.fm p,.pe,#foH')?1:e.target.closest('.pi,.fi,.cr,.pb')?.55:0});
/* se invierte con «difference»: blanco sobre la menta daba morado, así que cada fondo lleva su tono y el cursor queda en tinta */const cuCol=()=>{if(foU<=0)return'#fff';const i=foIx,d=foU-FR[13][0],fuera=!caW||cx<caW[0]||cx>caW[2]||cy<caW[1]||cy>caW[3];return i===6&&caD6>.5&&fuera&&!rtSobre(6,cx,cy)||i===11&&!caPa||i===13&&d>2.4&&!rtSobre(13,cx,cy)?'#a2d1ae':i===10&&(W<H?cy>H*.31:cx>W*.46)?'#e6ffee':'#fff'};
const cuPaso=dt=>{const f=yoRx>-9e2,k=1-Math.exp(-dt*14);if(f&&cx<-90){cx=yoRx;cy=yoRy}cx+=(yoRx-cx)*k;cy+=(yoRy-cy)*k;cs+=((f?.16+cq*.84:0)-cs)*(1-Math.exp(-dt*11));if(!f)cx=-99;{const c=cuCol();if(cu._c!==c)cu.style.background=cu._c=c}cu.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) translate(-50%,-50%) scale(${cs.toFixed(3)})`};
const yoLee=()=>{const y=Peli.sc===yo?peY():yo.scrollTop,h=yoL1.offsetHeight;return [lim(y/(h-H)),(y-h)/(H*FU)]};
/* un paso de reloj; true mientras esta página manda */
function yoPaso(dt){if(sec!==0||C<R.fin)return false;
 if(hacia<0){if(yoV<=0)return false;yoF=Math.max(0,yoF-dt/.38);yo.style.opacity=yoF;yo.style.background='none';secf.style.visibility='hidden';if(yoF<=0){yoV=0;yoF=1;yo.style.opacity='';yo.style.background='';yo.scrollTop=0;yoS=foU=0;yoA=0;piVaciar();cePon(false);$('volver').style.color='';return false}return true}
 if(yoV===0){caAntes();yo.scrollTop=0;yoS=0;foU=-9;yoNi=0;yoNf=0;yoNt=-.95;yoMedir();peInicia(yo,guion0());yo.focus({preventScroll:true})}yoV+=quieto?9:dt;if(!quieto)cuPaso(dt);
 const [a,b]=yoLee(),k=quieto?1:1-Math.exp(-dt*9);yoS+=(a-yoS)*k;foU+=(b-foU)*k;if(Math.abs(a-yoS)<.0004)yoS=a;if(Math.abs(b-foU)<.0008)foU=b;
 if(b<0){/* las letras se apartan un poco del ratón */
  if(!quieto)yoQ.forEach((L,n)=>{if(yoT[n].style.visibility==='hidden')return;const f=yoG.g;L.forEach((l,i)=>{const r=l.getBoundingClientRect(),dx=r.left+r.width/2-yoRx,dy=r.top+r.height/2-yoRy,d=Math.hypot(dx,dy)/f,p=Math.max(0,1-d/1.15)**2*.17,o=yoM[n][i];o[0]+=((d?dx/f/d:0)*p-o[0])*Math.min(1,dt*8);o[1]+=((d?dy/f/d:0)*p-o[1])*Math.min(1,dt*8)})});
  yoA=yoS>=YT.abre[1]-.002?yoA+dt:0;yoAj=yoS>YT.cli[0]?yoAj+dt:0;yoNota(dt);yoPinta();$('volver').style.color=''}
 {const e=lim(1+foU*FU),f=yoL1.firstElementChild;/* la presentación se hunde mientras la cuenta atrás le pasa por encima */f.style.transform=e?`translateY(${(e*H*.55).toFixed(1)}px) scale(${(1-e*.18).toFixed(4)})`:'';f.style.opacity=1-e*.9}
 if(b>-1/FU-.1)foPinta(foU,dt);return true}
yo.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){yoRx=e.clientX;yoRy=e.clientY}});yo.addEventListener('pointerleave',()=>{yoRx=-9e3});
/* para enseñar un instante: ggYo(scroll de 0 a 1, segundos) · ggFo(posición) */
window.ggYo=(q,v=6)=>{Peli.on=false;caAntes();if(Peli.sc!==yo){peInicia(yo,guion0());Peli.on=false}ggSec(0,R.fin);yoMedir();yo.scrollTop=q*(yoL1.offsetHeight-H);yoS=q;yoV=v;yoNota(0);yoNt=2;yoNota(0);yoPinta()};
window.ggYoN=(q,i)=>{ggYo(q);yoNi=i;yoNt=3;yoNota(0);yoPinta()};window.ggTr=(k,x)=>ggFo(k===6?FR[6][0]+P6+x*(FL[6]-P6):FR[k][0]+x*FL[k]);window.ggFo=u=>{ggYo(1);yo.scrollTop=yoL1.offsetHeight+u*H*FU;foU=u;const k=FR.findIndex(f=>u<f[1]);for(let i=0;i<(k===5||k===10?200:3);i++)foPinta(u,1/60);hacia=1;pePaso(0)};
