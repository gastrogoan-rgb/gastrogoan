/* elegir la hora: los huecos los da la agenda de Marcos y la reserva la hace ella */
const sid=(new URLSearchParams(location.search).get('s')||''),ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
let L=T[ls.get('gg_l')]?ls.get('gg_l'):'es',H=null,cita=null,dia='',hora='',pag=0,cambia=false,av='',busca=false,manda=false;
const Q=(s,e)=>(e||document.querySelector('main[data-l="'+L+'"]')).querySelector(s),F=(d,o)=>new Intl.DateTimeFormat(L==='en'?'en-GB':L,{timeZone:'UTC',...o}).format(new Date(d+'T12:00Z')),mas=(d,n)=>{const x=new Date(d+'T12:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)},may=s=>s[0].toUpperCase()+s.slice(1),largo=(d,h)=>F(d,{weekday:'long',day:'numeric',month:'long'})+', '+h;
function pinta(){const t=T[L],m=Q('.re').parentNode,dias=H?Object.keys(H):[],fija=cita&&!cambia;
 document.querySelectorAll('main').forEach(e=>e.hidden=e!==m);document.documentElement.lang=L;document.title=t.titulo;document.querySelectorAll('.id a').forEach(a=>a.dataset.i===L?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 m.classList.toggle('hecha',!!fija);Q('h1').innerHTML=fija?t.h2:t.h1;Q('.su').hidden=!!cita;
 const c=cita&&cita.i.split(' ');Q('.re h2').innerHTML=fija?t.ok.replace('{f}',largo(c[0],c[1])):H&&!dias.length?t.no:t.re[0];Q('.re .q').innerHTML=fija?t.ok2:busca?t.ca:t.re[1];Q('.re .q').hidden=!!(H&&!dias.length&&!fija);
 const lista=!fija&&dias.length>0;Q('.ag').hidden=!lista;Q('.rs').hidden=!lista;Q('.go').hidden=busca||!!H&&!fija||fija&&!cita.meet;Q('.wa').hidden=!(H&&!dias.length&&!fija||av==='fa'||av==='ta');Q('.cb').hidden=!cita;Q('.cb').textContent=cambia?t.dj:t.cb;Q('.n').hidden=!lista;
 const go=Q('.go');go._h=go._h||[go.href,go.textContent];[go.href,go.textContent]=fija&&cita.meet?[cita.meet,t.me]:go._h;
 const a=Q('.av');a.hidden=!av;a.textContent=av?t[av]:'';if(!lista)return;
 const l0=mas(dias[0],-(new Date(dias[0]+'T12:00Z').getUTCDay()+6)%7),fin=dias[dias.length-1],p0=mas(l0,pag*21),p1=mas(p0,20);
 const M=d=>F(d,{month:'long'}),A=d=>F(d,{month:'long',year:'numeric'});Q('.me strong').textContent=may(p0.slice(0,7)===p1.slice(0,7)?A(p1):M(p0)+' – '+A(p1));const[an,si]=m.querySelectorAll('.me button');an.disabled=!pag;si.disabled=p1>=fin;
 const dd=Q('.dd');if(!dd.children.length)dd.innerHTML='<button type="button"></button>'.repeat(21);[...dd.children].forEach((b,i)=>{const d=mas(p0,i);b._d=d;b.textContent=+d.slice(8);b.disabled=!H[d];b.setAttribute('aria-label',F(d,{weekday:'long',day:'numeric',month:'long'}));b.setAttribute('aria-pressed',d===dia)});
 Q('.ho p').textContent=may(F(dia,{weekday:'long',day:'numeric',month:'long'}));const ho=Q('.ho div'),hs=H[dia]||[];if(ho._k!==dia+hs){ho._k=dia+hs;ho.innerHTML=hs.map(h=>'<button type="button">'+h+'</button>').join('')}[...ho.children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===hora));
 const rs=Q('.rs');rs.disabled=!hora;rs.setAttribute('aria-busy',manda);rs.textContent=hora?t.b.replace('{f}',F(dia,{weekday:'short',day:'numeric',month:'short'}).replace(/[.,]/g,'')+', '+hora):t.pi}
function pon(r){if(r.cita!==undefined)cita=r.cita;if(r.horas){H=r.horas;const k=Object.keys(H);if(!H[dia]){dia=k[0]||'';pag=0;hora=''}if(!(H[dia]||[]).includes(hora))hora=''}}
const pide=(o,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(AG+(o?'':'?s='+encodeURIComponent(sid)),{credentials:'omit',signal:c.signal,...(o?{method:'POST',body:JSON.stringify({...o,s:sid,l:L})}:{})}).then(r=>r.json()).finally(()=>clearTimeout(t))};
function mira(){if(!AG||!/^cs_/.test(sid))return Promise.resolve();busca=!H;pinta();return pide(null,2e4).then(r=>{if(r.ok)pon(r)}).catch(()=>{}).then(()=>{busca=false;pinta()})}
document.addEventListener('click',e=>{const b=e.target.closest('button,.id a');if(!b)return;if(b.dataset.i){e.preventDefault();L=b.dataset.i;ls.set('gg_l',L);pinta();return}if(manda)return;
 if(b.closest('.me'))pag+=b.previousElementSibling.tagName==='BUTTON'?1:-1;else if(b.closest('.dd')){dia=b._d;hora=(H[dia]||[]).includes(hora)?hora:'';av=''}else if(b.closest('.ho')){hora=b.textContent;av=''}
 else if(b.matches('.cb')){cambia=!cambia;av='';if(cambia&&!H){mira();return}}
 else if(b.matches('.rs')){manda=true;av='';pinta();pide({pon:dia+' '+hora},4e4).then(r=>{pon(r);if(r.ok){cambia=false;H=null;hora=''}else av={hora:'oc',tarde:'ta'}[r.no]||'fa'}).catch(()=>{/* puede haberse guardado aunque no llegara la respuesta: se mira antes de decir que no */const q=dia+' '+hora;return pide(null,2e4).then(r=>{if(r.ok)pon(r);if(r.cita&&r.cita.i===q){cambia=false;H=null}else av='fa'}).catch(()=>{av='fa'})}).then(()=>{manda=false;pinta();if(cita&&!cambia&&!av)Q('.re').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});return}
 pinta()});
pinta();mira();
