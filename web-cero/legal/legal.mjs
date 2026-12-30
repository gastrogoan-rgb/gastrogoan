// Páginas sueltas de la web nueva: las legales (es/ca/en, mismas direcciones que siempre) y la de después de pagar. Textos en legal/textos.json.
import fs from 'node:fs'; import path from 'node:path';
const V={es:'Volver',ca:'Torna',en:'Back'},IN={es:'',ca:'ca/',en:'en/'},NOM={es:'Textos legales',ca:'Textos legals',en:'Legal'};
const css=(r,m)=>`@font-face{font-family:SG;font-weight:400;font-display:swap;src:url(${r}) format('woff2')}@font-face{font-family:SG;font-weight:700;font-display:swap;src:url(${m}) format('woff2')}
:root{--pad:clamp(16px,4vw,64px)}*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fff;color:#111;font:400 17px/1.55 SG,system-ui,sans-serif;letter-spacing:-.012em;-webkit-font-smoothing:antialiased}
a{color:inherit;text-underline-offset:.18em;text-decoration-thickness:1px}a:hover{color:#4a6352}:focus-visible{outline:2px solid #4a6352;outline-offset:3px}
header{display:flex;justify-content:space-between;align-items:center;padding:14px var(--pad)}
.lo{display:inline-flex;align-items:center;min-height:44px;font-size:clamp(24px,2.4vw,34px);letter-spacing:-.055em;text-decoration:none;line-height:1}.lo i{font-style:normal;color:#4a6352}.lo:hover{color:#111}
.id{display:flex;gap:4px;font-size:16px}.id a{display:inline-flex;align-items:center;justify-content:center;min-width:40px;min-height:44px;color:#716c65;text-decoration:none}.id a[aria-current]{color:#111;font-weight:700}
main{padding:clamp(40px,8vh,96px) var(--pad) clamp(56px,10vh,120px);max-width:1360px}
h1{margin:0;font-weight:400;font-size:clamp(38px,6.6vw,104px);line-height:.98;letter-spacing:-.055em;text-wrap:balance}h1 b{font-weight:700}h1 i{font-style:normal;color:#4a6352}
.act{margin:18px 0 0;color:#716c65}
.ot{display:flex;flex-wrap:wrap;gap:6px 28px;margin:clamp(28px,5vh,52px) 0 clamp(28px,5vh,56px)}.ot a{display:inline-flex;align-items:center;min-height:44px;color:#716c65;text-decoration:none;border-bottom:2px solid transparent}.ot a:hover{color:#4a6352}.ot a[aria-current]{color:#111;font-weight:700;border-color:#b3e2bf}
section{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:10px clamp(24px,5vw,80px);padding:clamp(22px,3.4vh,34px) 0;border-top:1px solid #ddd}
h2,section h3{margin:0;font-size:clamp(19px,1.5vw,23px);line-height:1.2;letter-spacing:-.03em;text-wrap:balance}.gr{margin:clamp(44px,9vh,96px) 0 clamp(18px,3vh,30px);font-size:clamp(30px,4vw,60px);line-height:1;letter-spacing:-.05em;scroll-margin-top:24px}.gr i{font-style:normal;color:#4a6352}.pt+.gr{margin-top:clamp(20px,4vh,40px)}.pt{display:flex;flex-wrap:wrap;gap:10px}.pt a{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:99px;background:#b3e2bf;font-weight:700;text-decoration:none;transition:background .15s}.pt a:hover,.pt a:focus-visible{background:#4a6352;color:#fff}section>div{max-width:68ch}p{margin:0 0 .8em;text-wrap:pretty}p:last-child{margin:0}section ul,section ol{margin:0;padding:0 0 0 1.15em}section ol{padding-left:1.45em}
section li{margin:0 0 .45em;text-wrap:pretty}section li:last-child{margin:0}section li::marker{color:#4a6352}section ul+p,section ol+p{margin-top:.8em}
@media (max-width:760px){section{grid-template-columns:1fr}}@media print{header .id,.ot{display:none}main{padding:0}}`;
const marca=l=>`<a class="lo" href="${l==='es'?'./':IN[l]}#inicio" aria-label="gastrogoan"><span>gastro</span><b>goan</b><i>.</i></a>`;
/* la última palabra o dos del título, en negrita, como en el resto de la web */
const tit=h=>{const p=h.split(' ');if(p.length<2)return`<b>${h}</b><i>.</i>`;const k=p.length>3?2:1;return p.slice(0,-k).join(' ')+` <b>${p.slice(-k).join(' ')}</b><i>.</i>`};
export function paginas({D,WEB,fuente,ICO}){const T=JSON.parse(fs.readFileSync(path.join(D,'legal/textos.json'),'utf8')),L=Object.keys(T),r=fuente('schibsted-grotesk-400-normal.woff2'),m=fuente('schibsted-grotesk-700-normal.woff2'),pon=(f,h)=>fs.writeFileSync(path.join(D,f+'.html'),h);
 for(const l of L)T[l].forEach((d,i)=>{const alt=L.map(k=>`<link rel="alternate" hreflang="${k}" href="${WEB}/${T[k][i].f}">`).join('');
  pon(d.f,`<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${d.h} · GastroGoan</title><meta name="description" content="${d.d}"><link rel="canonical" href="${WEB}/${d.f}">${alt}${ICO}<style>${css(r,m)}</style></head><body>
<header>${marca(l)}<nav class="id" aria-label="${{es:'Idioma',ca:'Idioma',en:'Language'}[l]}">${L.map(k=>`<a href="${T[k][i].f}" lang="${k}" hreflang="${k}"${k===l?' aria-current="true"':''}>${k}</a>`).join('')}</nav></header>
<main><h1>${tit(d.h)}</h1><p class="act">${d.a}</p><nav class="ot" aria-label="${NOM[l]}">${T[l].map((x,j)=>`<a href="${x.f}"${j===i?' aria-current="page"':''}>${x.h}</a>`).join('')}<a href="${l==='es'?'./':IN[l]}#inicio">${V[l]}</a></nav>
${/* «#algo»: empieza otra parte (la App, El Pase), con su enlace arriba */(q=>q.length?`<nav class="pt">${q.map(([h,t])=>`<a href="${h}">${t}</a>`).join('')}</nav>`:'')(d.s.filter(q=>q[0][0]==='#'))}${d.s.map(([h,t])=>h[0]==='#'?`<h2 class="gr" id="${h.slice(1)}">${t}<i>.</i></h2>`:`<section>${d.s[0][0][0]==='#'?`<h3>${h}</h3>`:`<h2>${h}</h2>`}<div>${t}</div></section>`).join('\n')}</main></body></html>`)});
 /* tras pagar en Stripe se llega aquí: una sola cosa que hacer, reservar la hora */
 const G=JSON.parse(fs.readFileSync(path.join(D,'legal/gracias.json'),'utf8'));
 pon('gracias',`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${G.titulo}</title>${ICO}<style>${css(r,m)}
.pa{display:flex;flex-wrap:wrap;gap:8px 26px;list-style:none;margin:0 0 clamp(28px,5vh,52px);padding:0;color:#716c65}.pa b{color:#111}.pa li:first-child{color:#4a6352}
h1{max-width:15em;font-size:clamp(36px,5.6vw,88px)}.su{max-width:46ch;margin:22px 0 0;font-size:clamp(18px,1.6vw,23px);line-height:1.4}
.re{display:block;margin:clamp(30px,5vh,56px) 0;padding:clamp(24px,4vw,56px);background:#b3e2bf;border:0}.re h2{font-weight:400;font-size:clamp(28px,3.6vw,56px);line-height:1.02;letter-spacing:-.05em}.re h2 b{font-weight:700}.re p{max-width:52ch;margin:14px 0 0}
.bo{display:inline-flex;align-items:center;min-height:56px;margin:26px 0 6px;padding:0 32px;border-radius:99px;background:#111;color:#fff;font-weight:700;font-size:18px;text-decoration:none;transition:background .2s}.bo:hover,.bo:focus-visible{background:#4a6352;color:#fff}
ul.li{margin:0;padding:0;list-style:none}ul.li li{padding:.32em 0}</style></head><body>
<header>${marca('es')}</header><main><ol class="pa" aria-label="Tu progreso"><li>Hecho: pago recibido</li><li><b>Ahora: reserva tu hora</b></li><li>Después: la reunión</li></ol>
<h1>${G.h1}</h1><p class="su">${G.sub}</p>
<section class="re"><h2>${G.re[0]}</h2><p>${G.re[1]}</p><a class="bo" href="${G.cal}" target="_blank" rel="noopener">Elegir día y hora</a><p>${G.re[2]}</p></section>
${G.s.map(([h,t])=>`<section><h2>${h}</h2><div>${Array.isArray(t)?`<ul class="li">${t.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p>${t}</p>`}</div></section>`).join('\n')}</main></body></html>`);
 /* tras pagar El Pase: el plan se pone en marcha. El día elegido lo dejó escrito la web en este aparato (pase5.js); si se pagó desde otro, se pide */
 const R=JSON.parse(fs.readFileSync(path.join(D,'legal/reservado.json'),'utf8')),wa=(fs.readFileSync(path.join(D,'index.src.html'),'utf8').match(/https:\/\/wa\.me\/\d+/)||[])[0];if(!wa)throw new Error('reservado: no encuentro el WhatsApp');
 pon('reservado',`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${R.es.titulo}</title>${ICO}<style>${css(r,m)}
.pa{display:flex;flex-wrap:wrap;gap:8px 26px;list-style:none;margin:0 0 clamp(28px,5vh,52px);padding:0;color:#4a6352}.pa li:last-child{color:#111;font-weight:700}[hidden]{display:none!important}
h1{max-width:12em;font-size:clamp(38px,6.2vw,98px)}.su{margin:clamp(18px,3vh,30px) 0 0;font-size:clamp(20px,2.3vw,34px);line-height:1.25;letter-spacing:-.03em}
.re{display:block;margin:clamp(30px,5vh,56px) 0;padding:clamp(24px,4vw,56px);background:#b3e2bf;border:0}.re h2{font-weight:400;font-size:clamp(28px,3.6vw,56px);line-height:1.02;letter-spacing:-.05em}.re h2 b{font-weight:700}.re p{max-width:52ch;margin:14px 0 0}
.bo{display:inline-flex;align-items:center;min-height:56px;margin:26px 0 6px;padding:0 32px;border-radius:99px;background:#111;color:#fff;font-weight:700;font-size:18px;text-decoration:none;transition:background .2s}.bo:hover,.bo:focus-visible{background:#4a6352;color:#fff}
ol.li{margin:0;padding-left:1.45em}ol.li li{padding:.2em 0}</style></head><body><header>${marca('es')}</header>
${Object.entries(R).map(([l,G])=>`<main lang="${l}" data-l="${l}"${l==='es'?'':' hidden'}><ol class="pa">${G.pr.map(x=>`<li>${x}</li>`).join('')}</ol><h1>${G.h1}</h1><p class="su">${G.sin}</p>
<section class="re"><h2>${G.re[0]}</h2><p>${G.re[1]}</p><a class="bo" href="${wa}?text=${encodeURIComponent(G.wa0)}" target="_blank" rel="noopener">${G.re[2]}</a></section>
${G.s.map(([h,x])=>`<section><h2>${h}</h2><div>${Array.isArray(x)?`<ol class="li">${x.map(y=>`<li>${y}</li>`).join('')}</ol>`:`<p>${x}</p>`}</div></section>`).join('\n')}</main>`).join('\n')}
<script>try{const T=${JSON.stringify(Object.fromEntries(Object.entries(R).map(([l,G])=>[l,{ti:G.titulo,dia:G.dia,t:G.t,wa:G.wa}])))},d=JSON.parse(localStorage.getItem('gg_dia1')||'null');if(d&&T[d.l]&&/^\\d{4}-\\d\\d-\\d\\d$/.test(d.d)){const x=T[d.l],m=document.querySelector('[data-l="'+d.l+'"]'),f=new Intl.DateTimeFormat(d.l,{weekday:'long',day:'numeric',month:'long'}).format(new Date(d.d+'T12:00')),s=x.t[d.s===1?1:0],p=q=>q.replace('{f}',f).replace('{s}',s);document.querySelectorAll('main').forEach(e=>e.hidden=e!==m);document.documentElement.lang=d.l;document.title=x.ti;m.querySelector('.su').innerHTML=p(x.dia);const a=m.querySelector('.bo');a.href=a.href.split('?')[0]+'?text='+encodeURIComponent(p(x.wa))}}catch{}</script></body></html>`);
 return L.flatMap(l=>T[l].map((d,i)=>[d.f,L.map(k=>[k,T[k][i].f])]))}
export const LEGAL={es:'aviso-legal',ca:'avis-legal',en:'legal-notice'};
