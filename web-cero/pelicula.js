/* ══ LA PELÍCULA ══ Cada apartado se reproduce solo a un ritmo pensado para leer (lo pidió el dueño: «que solo tengan que ver»).
   El tiempo mueve el MISMO scroll que movería la persona, así que en cualquier momento se puede pausar, retroceder, avanzar o coger la rueda.
   Guion: capítulos → [[posición en pantallas, segundos], …]; repetir la posición es una pausa para leer. */
const Peli={par:false,sc:null,K:[],hi:[],t:0,on:false,fin:0};
const peSuave=x=>mix(x,x*x*(3-2*x),.6);
function peInicia(sc,g){let t=0,p=0;Peli.sc=sc;Peli.lin=false;Peli.K=[];Peli.hi=[];for(const c of g){Peli.hi.push(t);for(const [b,s] of c){Peli.K.push([t,t+s,p,b]);t+=s;p=b}}Peli.fin=t;Peli.t=0;Peli.par=false;Peli.on=!quieto}
const pePos=t=>{const k=Peli.K.find(k=>t<=k[1])||Peli.K[Peli.K.length-1];const x=lim((t-k[0])/Math.max(.001,k[1]-k[0]));return k[2]+(k[3]-k[2])*(Peli.lin?x:peSuave(x))};
const peT=p=>{for(const k of Peli.K)if(k[3]>k[2]&&p<=k[3]+1e-4){let a=0,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;k[2]+(k[3]-k[2])*(Peli.lin?m:peSuave(m))<p?a=m:b=m}return k[0]+(k[1]-k[0])*b}return Peli.fin};
const peY=()=>Peli.on?pePos(Peli.t)*H:Peli.sc.scrollTop,peAhora=()=>Peli.on||Math.abs(pePos(Peli.t)*H-Peli.sc.scrollTop)<2?Peli.t:peT(Peli.sc.scrollTop/H);
const pel=$('pel'),pelB=[...pel.querySelectorAll('button')],pelA=$('pelA');
function peSigue(si){if(Peli.cine)return ciSigue(si);if(!Peli.sc||si===Peli.on)return;if(si){Peli.t=peAhora();if(Peli.t>=Peli.fin-.15){Peli.t=0;Peli.sc.scrollTop=0}}Peli.on=si;Peli.par=!si;if(si&&typeof meSuelta==='function')meSuelta()}
function peSalta(d){if(Peli.cine)return ciSalta(d);const t=peAhora();let i=0;Peli.hi.forEach((h,k)=>{if(h<=t+.05)i=k});Peli.t=d<0?(t-Peli.hi[i]>1.5?Peli.hi[i]:Peli.hi[Math.max(0,i-1)]):(Peli.hi[i+1]!=null?Peli.hi[i+1]:Peli.fin);if(!Peli.on)Peli.sc.scrollTop=pePos(Peli.t)*H;if(typeof meSuelta==='function')meSuelta()}
pelB[0].addEventListener('click',()=>peSalta(-1));pelB[1].addEventListener('click',()=>peSigue(!Peli.on));pelB[2].addEventListener('click',()=>peSalta(1));
/* si la persona coge la rueda, el dedo o las flechas, manda ella */
for(const ev of['wheel','touchmove'])$('sec').addEventListener(ev,()=>{if(!Peli.cine)Peli.on=Peli.par=false},{passive:true});
addEventListener('keydown',e=>{if(pel.hidden||e.target.closest('input,textarea'))return;if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();peSigue(!Peli.on)}else if(e.key==='ArrowRight')peSalta(1);else if(e.key==='ArrowLeft')peSalta(-1);else if(/^(ArrowDown|ArrowUp|PageDown|PageUp|Home|End)$/.test(e.key)){if(Peli.cine){e.preventDefault();if(/Down/.test(e.key))ciSalta(1);else if(/Up/.test(e.key))ciSalta(-1)}else Peli.on=Peli.par=false}});
function pePaso(dt){const v=sec>=0&&C>=R.fin&&hacia>0&&Peli.sc;pel.hidden=!v;/* en el móvil, entre el número y el año */if(v)pel.style.left=sec===0&&W<700&&!Peli.cine&&!RODA?(M.pad+62+W-M.pad-foG.F*foG.c*2.40)/2+'px':'';pel.classList.toggle('cine',!!Peli.cine);if(!v){if(hacia<0)Peli.on=false;return}
 if(Peli.on&&!Peli.cine){Peli.t=Math.min(Peli.fin,Peli.t+dt);Peli.sc.scrollTop=pePos(Peli.t)*H;if(Peli.t>=Peli.fin)Peli.on=false}
 const q=(Peli.cine?Peli.t:peAhora())/Peli.fin;pelA.style.strokeDashoffset=1-q;const e=Peli.on?'si':q>.995?'fin':'no';if(pel.dataset.e!==e){pel.dataset.e=e;pelB[1].setAttribute('aria-label',e==='si'?'Pausar':e==='fin'?'Ver otra vez':'Seguir')}}
window.ggPausa=()=>{Peli.on=false};window.ggPeli=Peli;
/* el guion de Trayectoria */
const guion0=()=>{const q=x=>x*3.4,/* f<0: durante la frase de enlace (−1 empieza, 0 acaba) */U=(k,f)=>4.4+(FR[k][0]+(f<0?(1+f)*PR[k]:(PR[k]||0)+f*(FL[k]-(PR[k]||0))))*FU,cap=(k,...h)=>h.map(([f,s])=>[U(k,f),s]);return[
 [[0,1.9],[q(.2),1.3],[q(.2),.5],[q(.34),.9],[q(.505),2.4],[q(.505),1.0],[q(.735),2.9],[q(.735),1.3],[q(1),3.6],[q(1),2.0]],
 cap(0,[.30,2.8],[.30,1.1],[.85,3.0],[.85,.4]),cap(1,[.28,1.8],[.80,2.8],[.80,1.2]),cap(2,[.74,3.0],[.74,1.4]),cap(3,[.545,4.2],[.88,2.1],[.88,1.6]),cap(4,[.66,2.6],[.66,1.0]),cap(5,[.74,3.2],[.74,2.6]),
 cap(6,[-.57,3.8],[-.57,1.2],[-.10,2.6],[-.10,1.2],[.56,9.0],[.97,3.2],[.97,2.0]),cap(7,[.76,3.4],[.76,1.0]),cap(8,[.70,2.5],[.70,1.1]),cap(9,[.42,2.1],[.86,3.2],[.86,1.8]),cap(10,[.14,1.6],[.84,4.8],[.84,1.8]),cap(11,[.70,3.4],[.70,1.5]),cap(12,[-.12,3.2],[-.12,1.4],[.78,3.8],[.78,2.0]),cap(13,[-.12,2.8],[-.12,1.3],[.33,2.6],[.33,1.3],[1,4.8])]};
