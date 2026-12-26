/* ══ LA PELÍCULA ══ Cada apartado se reproduce solo a un ritmo pensado para leer (lo pidió el dueño: «que solo tengan que ver»).
   El tiempo mueve el MISMO scroll que movería la persona, así que en cualquier momento se puede pausar, retroceder, avanzar o coger la rueda.
   Guion: capítulos → [[posición en pantallas, segundos], …]; repetir la posición es una pausa para leer. */
const Peli={par:false,sc:null,K:[],hi:[],t:0,on:false,fin:0};
const peSuave=(x,f=.6)=>mix(x,x*x*(3-2*x),f);
function peInicia(sc,g){let t=0,p=0;Peli.sc=sc;Peli.K=[];Peli.hi=[];for(const c of g){Peli.hi.push(t);for(const [b,s,f] of c){/* f: cuánto arranca y frena (0 = a velocidad constante) */Peli.K.push([t,t+s,p,b,f]);t+=s;p=b}}Peli.fin=t;Peli.t=0;Peli.par=false;Peli.on=!quieto}
const pePos=t=>{const k=Peli.K.find(k=>t<=k[1])||Peli.K[Peli.K.length-1];return k[2]+(k[3]-k[2])*peSuave(lim((t-k[0])/Math.max(.001,k[1]-k[0])),k[4])};
const peT=p=>{for(const k of Peli.K)if(k[3]>k[2]&&p<=k[3]+1e-4){let a=0,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;k[2]+(k[3]-k[2])*peSuave(m,k[4])<p?a=m:b=m}return k[0]+(k[1]-k[0])*b}return Peli.fin};
const peY=()=>Peli.on?pePos(Peli.t)*H:Peli.sc.scrollTop,peAhora=()=>Peli.on||Math.abs(pePos(Peli.t)*H-Peli.sc.scrollTop)<2?Peli.t:peT(Peli.sc.scrollTop/H);
const pel=$('pel'),pelB=[...pel.querySelectorAll('button')],pelA=$('pelA');
function peSigue(si){if(Peli.cine)return ciSigue(si);if(!Peli.sc||si===Peli.on)return;if(si){Peli.t=peAhora();if(Peli.t>=Peli.fin-.15){Peli.t=0;Peli.sc.scrollTop=0}}Peli.on=si;Peli.par=!si;if(si&&typeof meSuelta==='function')meSuelta()}
/* atrás y adelante van de dos en dos segundos (26/12, pedido del dueño: por capítulos saltaba demasiado). Si esos dos segundos son una pausa para leer, sigue hasta que algo se mueva: cada toque se nota */
const PE_S=2;function peSalta(d){if(Peli.cine)return ciSalta(d);const t0=peAhora(),p0=pePos(t0);let t=lim((t0+d*PE_S)/Peli.fin)*Peli.fin;while(t>0&&t<Peli.fin&&Math.abs(pePos(t)-p0)<.02)t=lim((t+d*.2)/Peli.fin)*Peli.fin;Peli.t=t;if(!Peli.on)Peli.sc.scrollTop=pePos(Peli.t)*H;if(typeof meSuelta==='function')meSuelta()}
pelB[1].addEventListener('click',()=>peSigue(!Peli.on));
/* un toque, dos segundos; si se deja pulsado, sigue */for(const [j,d] of [[0,-1],[2,1]]){const b=pelB[j];let e=0,r=0,n=0;const para=()=>{clearTimeout(e);clearInterval(r)};b.addEventListener('pointerdown',v=>{if(v.button)return;n=0;para();e=setTimeout(()=>{r=setInterval(()=>{n++;peSalta(d)},170)},420)});for(const v of['pointerup','pointerleave','pointercancel','blur'])b.addEventListener(v,para);b.addEventListener('contextmenu',v=>v.preventDefault());b.addEventListener('click',()=>{para();if(n){n=0;return}peSalta(d)})}
/* si la persona coge la rueda, el dedo o las flechas, manda ella */
for(const ev of['wheel','touchmove'])$('sec').addEventListener(ev,()=>{if(!Peli.cine)Peli.on=Peli.par=false},{passive:true});
addEventListener('keydown',e=>{if(pel.hidden||e.target.closest('input,textarea'))return;if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();peSigue(!Peli.on)}else if(e.key==='ArrowRight')peSalta(1);else if(e.key==='ArrowLeft')peSalta(-1);else if(/^(ArrowDown|ArrowUp|PageDown|PageUp|Home|End)$/.test(e.key)){if(Peli.cine){e.preventDefault();if(/Down/.test(e.key))ciSalta(1);else if(/Up/.test(e.key))ciSalta(-1)}else Peli.on=Peli.par=false}});
function pePaso(dt){const v=sec>=0&&C>=R.fin&&hacia>0&&Peli.sc;pel.hidden=!v;/* en el móvil, entre el número y el año */if(v)pel.style.left=sec===0&&W<700&&!Peli.cine?(M.pad+62+W-M.pad-foG.F*foG.c*2.40)/2+'px':'';pel.classList.toggle('cine',!!Peli.cine);if(!v){if(hacia<0)Peli.on=false;return}
 if(Peli.on&&!Peli.cine){Peli.t=Math.min(Peli.fin,Peli.t+dt);Peli.sc.scrollTop=pePos(Peli.t)*H;if(Peli.t>=Peli.fin)Peli.on=false}
 const q=(Peli.cine?Peli.t:peAhora())/Peli.fin;pelA.style.strokeDashoffset=1-q;const e=Peli.on?'si':q>.995?'fin':'no';if(pel.dataset.e!==e){pel.dataset.e=e;pelB[1].setAttribute('aria-label',e==='si'?'Pausar':e==='fin'?'Ver otra vez':'Seguir')}}
window.ggPausa=()=>{Peli.on=false};window.ggPeli=Peli;
/* el guion de Trayectoria */
const guion0=()=>{const q=x=>x*3.4,U=(k,f)=>4.4+(FR[k][0]+f*FL[k])*FU,cap=(k,...h)=>h.map(([f,s])=>[U(k,f),s]);return[
 [[0,1.5],[q(.17),1.0],[q(.20),.3],[q(.33),1.1],[q(.35),.3],[q(.49),2.2],[q(.567),1.4],[q(.635),.8],[q(.68),1.6],[q(.70),.25],[q(.775),1.0],[q(.82),2.2],[q(.838),.25],[q(.895),1.4,.2],[q(.997),2.2],[q(.997),3.4]],
 cap(0,[.30,2.2],[.30,.8],[.83,2.2],[.853,.5],[.853,1.3]),cap(1,[.285,1.4],[.285,1.0],[.80,2.9],[.80,1.5]),cap(2,[.70,3.0],[.70,.8]),cap(3,[.130,1.3],[.168,1.2],[.232,.55],[.455,3.0,.1],[.480,1.9],[.930,.5+1.40*FO[3].m.length],[.930,.6]),cap(4,[.66,2.2],[.66,.7]),cap(5,[.14,.8],[.54,2.6],[.82,1.6],[.82,.9]),
 cap(6,...[[.24,.9],[.35,1.0],[.45,1.4],[.52,1.0],[.78,1.5],[.93,1.7]].map(([g,s])=>[g*P6/FL[6],s]),...[[.56,9.4,.12],[.97,2.6],[.97,2.0]].map(([t,s,f])=>[(P6+t*(FL[6]-P6))/FL[6],s,f])),cap(7,[.23,1.3],[.45,1.5,.2],[.50,.16,0],[.50,.75],[.70,1.0],[.70,1.6]),cap(8,[.70,2.2],[.70,1.5]),cap(9,[.28,1.9],[.52,1.4],[.86,1.7],[.86,1.5]),cap(10,[.13,1.1],[.13,.3],[.80,4.4,.2],[.80,1.2]),cap(11,[.34,1.7],[.38,.7],[.80,2.2],[.80,1.1]),cap(12,[.18,1.2],[.56,2.5],[.72,.8],[.72,1.5]),cap(13,[.35,1.7],[.35,.4],[1,3.6])]};
