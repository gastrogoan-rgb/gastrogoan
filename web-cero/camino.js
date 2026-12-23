/* ══ TRAYECTORIA · 3. De Morro Fino a hoy ══ (etapas 6 a 11 de FO)
   NORMA DEL DUEÑO: copiar, no crear. De dónde sale cada parte:
   6 food truck y 8 local → exoape.com/studio: imagen a sangre con titular enorme abajo; la primera crece, la segunda sube como un telón con paralaje.
   7 covid → jorgerieraflores.com: el titular clavado se apaga hasta quedar la pantalla negra.
   9 gestión y 10 Europa → jorgerieraflores.com: lista de líneas finas, el tema a un lado y la frase al otro.
   11 final → jorgerieraflores.com: el titular se convierte en otro, una línea y un botón blanco.
   Imágenes: img/truck.webp e img/local.webp (las hace el dueño). Mientras no estén, sale un hueco rotulado. Banderas: flag-icons (MIT). */
const CI={truck:'{{TRUCK}}',local:'{{LOCAL}}'},BAN={{BANDERAS}};let caN=0,caG={};
const cal=L=>L.map(p=>`<span class="yl">${[...p].map(x=>`<span class="q${x===' '?' hu':''}">${x===' '?'&nbsp;':x}</span>`).join('')}</span>`).join(' ');
const cim=(k,t)=>`<div class="im"><i${CI[k]?` style="background-image:url(${CI[k]})"`:''}>${CI[k]?'':`<small>Aquí va tu imagen: ${t}</small>`}</i></div>`;
const LI={9:[['Números','Saber qué gana cada plato.'],['Equipo','Que funcione cuando tú no estás.'],['Procesos','Que salga igual un martes que un sábado.'],['Decisiones','Con datos, no a ojo.']],
 /* lo de cada país lo ha pedido el dueño «que me ponga en valor»: redactado aquí, pendiente de que lo confirme */
 10:[['Noruega','Dos temporadas. Orden y calma en pleno servicio.','no'],['Suiza','Precisión hasta el último detalle.','ch'],['Suecia','Equipos que funcionan sin gritos.','se'],['Dinamarca','El producto manda.','dk'],['Holanda','Eventos de alto nivel, todo a su hora.','nl']]};
foS[6].e.insertAdjacentHTML('beforeend',cim('truck','la food truck')+`<h3 class="ca" aria-label="Sobre ruedas.">${cal(['Sobre','ruedas.'])}</h3><p class="cs">Morro Fino, mi primera empresa.</p>`);
foS[8].e.insertAdjacentHTML('beforeend',cim('local','el local')+`<h3 class="ca" aria-label="Con paredes.">${cal(['Con','paredes.'])}</h3><p class="cs">Morro Fino abre local. Y va de lujo.</p>`);
for(const k of[9,10])foS[k].e.insertAdjacentHTML('beforeend',`<ul class="li">${LI[k].map(([a,b,f])=>`<li><b>${f?`<img src="${BAN[f]}" alt="">`:''}${a}</b><span>${b}</span></li>`).join('')}</ul>`);
foS[11].e.insertAdjacentHTML('beforeend',`<h3 class="ca do" aria-label="Antes cocinaba platos.">${cal(['Antes','cocinaba','platos.'])}</h3><h3 class="ca do" aria-label="Ahora cocino negocios.">${cal(['Ahora','cocino','negocios.'])}</h3><p class="cs ce">¿Hablamos del tuyo?</p><a class="pb" href="https://wa.me/34622390245?text=Hola%20Marcos%2C%20acabo%20de%20ver%20tu%20trayectoria." target="_blank" rel="noopener">Escríbeme</a>`);
const caE=k=>{const e=foS[k].e;return{im:e.querySelector('.im'),fo:e.querySelector('.im i'),h:[...e.querySelectorAll('.ca')],q:[...e.querySelectorAll('.ca')].map(h=>[...h.querySelectorAll('.q')]),p:e.querySelector('.cs'),l:e.querySelector('.li'),b:e.querySelector('.pb')}},ca6=caE(6),ca8=caE(8),ca11=caE(11),caL={9:caE(9).l,10:caE(10).l};

function caMedir(){const m=W<700,pad=M.pad,an=W-2*pad,pie=pad+foG.F*foG.c*.74;
 for(const s of[ca6,ca8]){const h=s.h[0];h.style.fontSize='100px';h.style.fontSize=Math.min(an/h.offsetWidth*100,H*(m?.12:.17))+'px';s.p.style.fontSize=(m?19:lim(W*.0225,20,40))+'px';s.p.style.left=pad+'px';s.p.style.bottom=pie+(m?14:H*.025)+'px';h.style.left=pad-parseFloat(h.style.fontSize)*.05+'px';h.style.bottom=pie+(m?14:H*.025)+s.p.offsetHeight+(m?10:H*.012)+'px'}
 for(const k of[9,10]){const l=caL[k],s=foS[k],w=m?an:Math.min(an,Math.max(W*.76,900)),y=s.y+s.lh+(m?22:H*.045),n=l.children.length,hh=Math.min((H-pie-(m?14:H*.03)-y)/n,m?86:H*.115);l.style.width=w+'px';l.style.left=(W-w)/2+'px';l.style.top=y+'px';l.style.fontSize=Math.min(m?25:lim(W*.029,24,54),hh*(m?.36:.52))+'px';[...l.children].forEach(x=>x.style.height=hh+'px')}
 const s=ca11;for(const h of s.h)h.style.fontSize='100px';const g=Math.min(an/Math.max(...s.h.map(h=>h.offsetWidth))*100*(m?1:.94),H*(m?.17:.26)),li=g*.93*(m?3:2);for(const h of s.h)h.style.fontSize=g+'px';s.p.style.fontSize=(m?20:lim(W*.0225,20,40))+'px';s.b.style.fontSize=(m?19:lim(W*.0175,17,30))+'px';
 const al=li+H*.045+s.p.offsetHeight+H*.03+s.b.offsetHeight,y=(H-al)/2-(m?H*.03:0);s.h.forEach(h=>{h.style.left=(W-h.offsetWidth)/2+'px';h.style.top=y+'px'});s.p.style.top=y+li+H*.045+'px';s.b.style.top=y+li+H*.075+s.p.offsetHeight+'px';s.b.style.left=(W-s.b.offsetWidth)/2+'px'}

const caLe=(L,f)=>L.forEach((l,j)=>{const t=f(j/L.length);l.style.opacity=t;l.style.transform=t>=1?'':`translateY(${((1-t)*.4).toFixed(3)}em)`;l.style.filter=t>.995?'':`blur(${((1-t)*.09).toFixed(3)}em)`});
const caTr=(u,k)=>(u-FR[k][0])/(FR[k][1]-FR[k][0]);
function caPinta(u,dt){const t6=caTr(u,6),t7=caTr(u,7),t8=caTr(u,8),t9=caTr(u,9),t11=caTr(u,11),ver=(k,s)=>foS[k].e.style.visibility=s?'visible':'hidden';
 /* 6 · la imagen crece del centro a la pantalla entera; al llegar el covid se apaga */
 let v=t6>-.02&&t7<.34;ver(6,v);if(v){const a=sua((t6-.02)/.46),ap=1-sua((t7-.02)/.28),x=(1-a)*34,y=(1-a)*30;ca6.im.style.clipPath=`inset(${y}% ${x}%)`;ca6.im.style.opacity=sua(t6/.10)*ap;ca6.fo.style.transform=`scale(${1.30-.28*sua(t6/.7)})`;ca6.fo.style.backgroundPosition=W<H?mix(12,58,sua((t6-.30)/.66))+'% 50%':'50% 60%';ca6.im.style.setProperty('--v',a);caLe(ca6.q[0],r=>sua((t6-.42-r*.14)/.12)*(1-sua((t7-.0-r*.08)/.14)));ca6.p.style.opacity=sua((t6-.62)/.10)*(1-sua(t7/.12))}
 caN=t7>.30&&t7<.72?caN+dt:0;
 /* 8 · la imagen sube como un telón; detrás, la siguiente la empuja hacia arriba */
 v=t8>-.02&&t9<.24;ver(8,v);if(v){const a=sua((t8-.02)/.34),f=sua((t9+.02)/.24);ca8.im.style.clipPath='';ca8.im.style.opacity=1;ca8.im.style.setProperty('--v',1);foS[8].e.style.transform=`translateY(${((1-a)-f)*100}%)`;ca8.fo.style.transform=`translateY(${(-(1-a)*32+f*32).toFixed(2)}%) scale(${W<H?1.02:1.06})`;caLe(ca8.q[0],r=>sua((t8-.30-r*.14)/.12));ca8.p.style.opacity=sua((t8-.52)/.10)}
 /* 9 y 10 · las líneas se encienden una a una */
 for(const k of[9,10]){const t=caTr(u,k),L=[...caL[k].children],sal=1-sua((t-.88)/.11);if(t>-.02&&t<1)L.forEach((l,j)=>{const e=sua((t-(k===9?.36:.26)-j*((k===9?.34:.40)/L.length))/.12)*sal;l.style.setProperty('--e',e);[...l.children].forEach((x,i)=>{const z=sua(e*1.4-i*.4);x.style.opacity=z;x.style.transform=z>=1?'':`translateY(${(1-z)*.5}em)`})})}
 /* 11 · antes → ahora */
 if(t11>-.02){const c=(t11-.34)/.24;caLe(ca11.q[0],r=>Math.min(sua((t11-.03-r*.10)/.10),1-sua((c-r*.5)/.42)));caLe(ca11.q[1],r=>sua((c-.30-r*.5)/.40));ca11.h[0].style.visibility=c<1?'inherit':'hidden';ca11.h[1].style.visibility=c>.2?'inherit':'hidden';ca11.p.style.opacity=sua((t11-.66)/.10);const b=sua((t11-.74)/.10);ca11.b.style.opacity=b;ca11.b.style.transform=b>=1?'':`translateY(${(1-b)*26}px)`;ca11.b.style.pointerEvents=b>.6?'auto':'none'}}
