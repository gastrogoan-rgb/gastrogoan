/* ══ TRAYECTORIA · 1. ¿Quién soy? ══
   Copia del «Who am I?» de jorgerieraflores.com: fondo casi negro, titular en mayúsculas al centro, nota a mano con su flecha que se escribe,
   se borra y cambia por otra, dos párrafos pequeños y el último grande. Aquí el scroll manda: encoge el titular y enciende el texto palabra a palabra.
   Sin fotos de fondo (lo pidió el dueño). Textos: PROPUESTA pendiente de su visto bueno. */
const YO={t:['¿Quién','soy?'],
 notas:['marciano,|según mi libro','el del|delantal','no salgo|en la tele'],
 p:['Soy Marcos. Cocinero desde los 16, asesor de hostelería y el que se hizo la app que no encontraba.',
    'He tenido food truck, he tenido local y he cocinado en media Europa. Unas veces salió bien y otras aprendí.',
    'Si buscas a alguien que te diga que todo va de lujo, no soy yo. Si quieres saber por qué llenas el sábado y el lunes no hay un euro, |escríbeme.|']};
const yo=$('yo'),yoT=$('yoT'),yoN=$('yoN'),yoX=$('yoX'),yoE=$('yoE');
yoT.innerHTML=YO.t.map(l=>`<span class="yl">${[...l].map(x=>`<span class="q">${x}</span>`).join('')}</span>`).join(' ');
yoX.innerHTML=YO.p.map(t=>{let en=false;return '<p>'+t.split(' ').map(w=>{if(w[0]==='|'){en=true;w=w.slice(1)}const f=w.endsWith('|');if(f)w=w.slice(0,-1);const r=en?`<a href="https://wa.me/34622390245?text=Hola%20Marcos%2C%20vengo%20de%20la%20web." target="_blank" rel="noopener" class="pw">${w}</a>`:`<span class="pw">${w}</span>`;if(f)en=false;return r}).join(' ')+'</p>'}).join('');
const yoQ=[...yoT.querySelectorAll('.q')],yoP=[...yoX.children].map(p=>[...p.querySelectorAll('.pw')]),yoM=yoQ.map(()=>[0,0]);
let yoV=0,yoS=0,yoF=1,yoNi=0,yoNt=0,yoRx=-9e3,yoRy=0,yoG={};
/* el scroll, en tramos: el titular se recoge, y cada párrafo se enciende */
const YT={titulo:[0,.20],p:[[.17,.39],[.40,.60],[.61,.90]]};

function yoMedir(){const m=W<700,pad=M.pad;yo.style.setProperty('--alto',H+'px');yoT.style.fontSize='100px';yoT.style.transform='none';const an=yoT.offsetWidth,g=Math.min((W-2*pad)/an*100*(m?1:.92),H*(m?.30:.36)),lin=m?2:1;yoT.style.fontSize=g+'px';
 /* el bloque final (titular pequeño + textos) tiene que caber entero: si no, se reduce */
 const ch=Math.min(W-2*pad-(m?8:0),1000);yoX.style.width=ch+'px';let f=m?17:lim(Math.max(W*.0160,H*.0165),16,27);const fin=m?g*.62:lim(Math.max(W*.074,H*.075),58,130),hueco=m?26:H*.075;for(let i=0;i<14;i++){yoX.style.fontSize=f+'px';if(fin*(m?2*.92:.95)+hueco+yoX.offsetHeight<H-(m?138+34:84+H*.09))break;f*=.95}
 const alto=fin*(m?2*.92:.95)+hueco+yoX.offsetHeight,y0=Math.max((H-alto)/2+(m?16:H*.02),m?138:84);yoG={g,fin,y0,yc:(H-g*(m?1.84:.95))/2,k:fin/g,xt:y0+fin*(m?1.84:.95)+hueco,an:yoT.offsetWidth};yoX.style.left=(W-ch)/2+'px';yoX.style.top=yoG.xt+'px';yoN.style.fontSize=(m?25:lim(W*.0205,24,40))+'px'}

function yoPinta(){const v=yoV,s=yoF,G=yoG,m=W<700,a=E(tramo(v,.05,1)),q=yoS,e=E(lim((q-YT.titulo[0])/(YT.titulo[1]-YT.titulo[0]))),k=mix(1,G.k,e),x=(W-G.an*k)/2,y=mix(G.yc,G.y0,e);
 yoT.style.transform=`translate(${x}px,${y}px) scale(${k})`;yoT.style.opacity=s;
 yoQ.forEach((l,i)=>{const t=E(tramo(v,.05+i*.035,.8));l.style.opacity=t;l.style.transform=`translate(${yoM[i][0].toFixed(3)}em,${(yoM[i][1]+(1-t)*.35).toFixed(3)}em)`;l.style.filter=t>.995?'':`blur(${((1-t)*.10).toFixed(3)}em)`});
 yoP.forEach((P,i)=>{const [d,h]=YT.p[i],n=P.length;P.forEach((w,j)=>{const u=lim(((q-d)/(h-d)*(n+4)-j)/4);w.style.opacity=(.0+u)*s;w.style.transform=u>=1?'':`translateY(${(1-u)*.45}em)`;if(w.tagName==='A')w.style.pointerEvents=u>.6?'auto':'none'})});
 /* la nota sigue a la esquina del titular */
 const nw=yoN.offsetWidth,nh=yoN.offsetHeight,nx=m?W-M.pad-nw-2:Math.min(x+G.an*k+nh*.55,W-M.pad-nw-10),ny=m?y-nh*1.75:mix(y-nh*1.75,y-nh*.82,e);yoN.style.transform=`translate(${nx}px,${Math.max(ny,m?46:18)}px) rotate(${m?5:13}deg)`;
 yoE.style.opacity=E(tramo(v,1.5,.8))*(1-lim(q/.05))*s}

/* la nota: se teclea, dibuja la flecha, espera, se va y llega otra */
function yoNota(dt){yoNt+=dt;const t=YO.notas[yoNi%YO.notas.length],n=t.length,tec=.052,a=yoNt/tec,fin=n*tec,b=yoN.firstChild,l=t.split('|');
 let k=Math.floor(a);const parte=l.map(z=>{const c=Math.max(0,Math.min(z.length,k));k-=z.length+1;return `<span>${z.slice(0,c)}<i>${z.slice(c)}</i></span>`}).join('');if(b._t!==parte){b.innerHTML=parte;b._t=parte}
 const fl=E(lim((yoNt-fin-.05)/.45)),sale=lim((yoNt-fin-3.1)/.4);yoN.querySelectorAll('path').forEach((p,i)=>p.style.strokeDashoffset=1-lim(fl*1.5-i*.9));yoN.style.opacity=(1-sale)*yoF;if(sale>=1&&!quieto){yoNt=-.35;yoNi++}}

/* un paso de reloj; true mientras esta página manda */
function yoPaso(dt){if(sec!==0||C<R.fin)return false;
 if(hacia<0){if(yoV<=0)return false;yoF=Math.max(0,yoF-dt/.38);yoPinta();yoN.style.opacity=Math.min(+yoN.style.opacity,yoF);if(yoF<=0){yoV=0;yoF=1;yo.scrollTop=0;yoS=0;return false}return true}
 if(yoV===0){yo.scrollTop=0;yoS=0;yoNi=0;yoNt=-.95;yoMedir();yo.focus({preventScroll:true})}yoV+=quieto?9:dt;
 const o=yo.scrollTop/Math.max(1,yo.scrollHeight-H);yoS=quieto?o:yoS+(o-yoS)*(1-Math.exp(-dt*9));if(Math.abs(o-yoS)<.0004)yoS=o;
 /* las letras se apartan un poco del ratón */
 if(!quieto){const r=yoT.getBoundingClientRect(),f=parseFloat(yoT.style.fontSize)*mix(1,yoG.k,E(lim(yoS/.2)));yoQ.forEach((l,i)=>{const b=l.getBoundingClientRect(),dx=b.left+b.width/2-yoRx,dy=b.top+b.height/2-yoRy,d=Math.hypot(dx,dy)/f,p=Math.max(0,1-d/1.15)**2*.17;yoM[i][0]+=((d?dx/f/d:0)*p-yoM[i][0])*Math.min(1,dt*8);yoM[i][1]+=((d?dy/f/d:0)*p-yoM[i][1])*Math.min(1,dt*8)})}
 yoNota(dt);yoPinta();return true}
yo.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){yoRx=e.clientX;yoRy=e.clientY}});yo.addEventListener('pointerleave',()=>{yoRx=-9e3});
/* para enseñar un instante: ggYo(scroll de 0 a 1, segundos) */
window.ggYo=(q,v=6)=>{ggSec(0,R.fin);yoMedir();yo.scrollTop=q*(yo.scrollHeight-H);yoS=q;yoV=v;yoNt=2;yoNota(0);yoPinta()};
