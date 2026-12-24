/* ══ EL LIBRO ══ Copia de cardendenboy.com (lo pidió el dueño): mesa clara, título gigante que se teclea, el libro de verdad en 3D y cosas con historia alrededor.
   La tapa se abre, una máquina de escribir cuenta el libro SOBRE el papel (con tachones: así corrige una máquina) y las hojas pasan solas.
   Acaba en «Al final volvió a su mundo…» (el dueño quitó la revelación Socram/Marcos).
   Cuando esté a la venta: poner el enlace de pago en LI.compra y el botón pasa de prerreservar a comprar. */
const LI={precio:'22,90 €',compra:''/* https://buy.stripe.com/… */};
const li=$('li'),liL=li.firstElementChild,liT=$('liT'),liG=$('liG'),liPl=[...li.querySelectorAll('.pla')],liF=$('liF'),liH=$('liH'),liX=$('liX'),liB=$('liB'),liN=$('liN'),
 L0=3.1,LP=1.6,LE=L0+LP*4+1.1,LT=LE+1.7;
/* ~así~ = lo escribe y lo tacha (con _ si son dos palabras) */
const LI_S=['¿Y si alguien de otro planeta tuviera que ponerse a trabajar en este?',
 'Socram vivía en un mundo a años luz del nuestro. Allí todo encajaba. Nadie tenía prisa, había para todos y la gente era ~normal~ feliz.',
 'Querían conocer otros planetas y lo eligieron a él. Aterrizó en el sur de España, delante de un hombre que hacía espetos. Probó uno. Y empezó a entender la Tierra por la cocina.',
 'Una conferencia de gastronomía lo llevó a Barcelona. Allí trabajó, corrió, ~protestó~ calló y volvió a correr. Lo vivió casi todo. Entendió casi nada.',
 'Al final volvió a su mundo, con la maleta llena de costumbres ~raras~ terrícolas.'
];
$('liA').textContent='Las crónicas de un chef marciano, de Marcos González Anguiano. '+LI_S.map(t=>t.replace(/~[^~]*~ /g,'')).join(' ');
/* el título se teclea, se equivoca y se corrige */
const liK=(()=>{const a=[],p='Las crónicas de un chef ';let s='';for(const c of p){s+=c;a.push(s)}for(const c of 'normal'){s+=c;a.push(s)}for(let i=0;i<9;i++)a.push(s);for(let i=0;i<6;i++){s=s.slice(0,-1);a.push(s)}for(let i=0;i<3;i++)a.push(s);for(const c of 'marciano.'){s+=c;a.push(s)}return a})();
let liV=0,liO=1,liPo=0,liM=null,liTi=0;const liR={x:0,y:0,sx:0,sy:0};
li.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){liR.x=e.clientX/W*2-1;liR.y=e.clientY/H*2-1}});
liB.textContent=(LI.compra?'Comprar':'Prerreservar')+' · '+LI.precio;liB.href=LI.compra||document.querySelector('#wa a[href*="wa.me"]').href.split('?')[0]+'?text='+encodeURIComponent('Hola Marcos, quiero prerreservar «Las crónicas de un chef marciano» ('+LI.precio+').');liN.textContent=LI.compra?'':'Está casi a punto.';
/* ── el papel: cada página es un lienzo ── */
const PW=900,PH=1280,HP=PH/PW,GR=.12,CT=.014,VU=.018;let liQ=1,liPg=[],liFu=null;
const liTela=()=>{const c=document.createElement('canvas');c.width=Math.round(PW*liQ);c.height=Math.round(PH*liQ);const x=c.getContext('2d');x.setTransform(c.width/PW,0,0,c.height/PH,0,0);return[c,x]};
let liGrano;const liPapel=(x,col='#f6f3ec')=>{x.fillStyle=col;x.fillRect(0,0,PW,PH);if(!liGrano){const c=liGrano=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=9}g.putImageData(d,0,0)}x.fillStyle=x.createPattern(liGrano,'repeat');x.fillRect(0,0,PW,PH)};
/* pulsaciones: [letra,x,y,tinta] o null = pausa */
function liOps(t){const fs=57,cw=fs*.6,x0=104,y0=232,ly=88,C=Math.floor((PW-x0*2+8)/cw),o=[];let c=0,r=0;for(const w0 of t.split(' ')){const ta=w0[0]==='~',w=w0.replace(/~/g,'').replace('_',' ');if(c+w.length>C){c=0;r++}const p=[];for(const k of w){p.push([k,x0+c*cw,y0+r*ly]);c++}
  const z=(k,x,y,i)=>[k,x+(azar(o.length+i*3)-.5)*1.7,y+(azar(o.length*7+i)-.5)*2.6,.78+.20*azar(o.length*3+i)];p.forEach((q,i)=>o.push(z(...q,i)));if(ta){for(let i=0;i<9;i++)o.push(null);p.forEach((q,i)=>o.push(z('x',q[1],q[2],i)));for(let i=0;i<5;i++)o.push(null)}else if(/[.?]$/.test(w))for(let i=0;i<8;i++)o.push(null);else if(/,$/.test(w))for(let i=0;i<3;i++)o.push(null);c++}return o}
const LO=LI_S.map(liOps),LN=LI_S.length-1;
/* las cinco fotos de Socram (Gemini, del dueño), a página entera */
const LIM=[];const liCarga=()=>{if(!LIM.length)liPl.forEach(e=>{const i=e.querySelector('img');i.src=i.dataset.s});liTapa.src='{{TAPA}}';for(const u of {{PAGINAS}}){const i=new Image();i.src=u;LIM.push(i)}};setTimeout(()=>{if(sec<0||sec===2)liCarga()},9000);
const liTapa=new Image();
/* izquierdas (I) y derechas (D) */
const liBorde=x=>{/* el papel se tuesta un poco hacia los bordes */const g=x.createRadialGradient(PW/2,PH/2,PW*.45,PW/2,PH/2,PW*.95);g.addColorStop(0,'rgba(120,96,60,0)');g.addColorStop(1,'rgba(120,96,60,.085)');x.fillStyle=g;x.fillRect(0,0,PW,PH)};
function liIzq(i){liCarga();if(!LIM[i].complete||!LIM[i].naturalWidth)return null;const[c,x]=liTela();liPapel(x);liBorde(x);/* lámina impresa, con su margen de papel */const m=58,w=PW-m*2,h=PH-m*2-34,k=Math.max(w/LIM[i].naturalWidth,h/LIM[i].naturalHeight),sw=w/k,sh=h/k;x.drawImage(LIM[i],(LIM[i].naturalWidth-sw)/2,(LIM[i].naturalHeight-sh)/2,sw,sh,m,m,w,h);return c}
function liDer(i){const[c,x]=liTela();liPapel(x);liBorde(x);const o={c,x,n:0,o:LO[i],i};{x.fillStyle='rgba(20,20,20,.55)';x.font='30px CP';x.textAlign='center';x.fillText('– '+(7+i*2)+' –',PW/2,PH-84);x.textAlign='left'}return o}
/* teclea hasta la pulsación n; devuelve si ha cambiado algo */
function liTeclea(p,n){if(n===p.n)return false;const x=p.x;if(n<p.n){liPapel(x);const q=liDer(p.i);x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(q.c,0,0);x.restore();p.n=0}{x.font='57px CP';x.fillStyle='#17181a';for(let k=p.n;k<n;k++){const o=p.o[k];if(!o)continue;x.globalAlpha=o[3];x.fillText(o[0],o[1],o[2])}x.globalAlpha=1}p.n=n;return true}
/* ── 3D ── */
/* las letras del papel tienen que estar cargadas antes de escribir */
Promise.all(['57px CP'].map(f=>document.fonts.load(f,'aÁ'))).then(()=>{liPg=[];for(const k in liTx)if(k!=='tapa'&&gg){gg.deleteTexture(liTx[k]);delete liTx[k]}});
let gg=null,GP,GU,GB,liVx=[],liTx={};
function liCrea(){gg=liG.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gg)return;const g=gg,s=(t,c)=>{const o=g.createShader(t);g.shaderSource(o,c);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o};GP=g.createProgram();
 g.attachShader(GP,s(g.VERTEX_SHADER,`attribute vec3 aP,aN;attribute vec2 aU;uniform vec4 uC,uV;uniform vec2 uO;varying vec2 vU,vP;varying vec3 vN;void main(){vec3 p=aP;p.xy-=uC.xy;float c=cos(uC.w),s=sin(uC.w);p.xy=mat2(c,s,-s,c)*p.xy;float a=cos(uC.z),b=sin(uC.z);vec3 q=vec3(p.x,p.y*a+p.z*b,-p.y*b+p.z*a);float w=1.-q.z/5.2;gl_Position=vec4((q.x*uV.z+uO.x*w)*2./uV.x,(q.y*uV.z+uO.y*w)*2./uV.y,-q.z*.18*w,w);vU=aU;vP=aP.xy;vN=aN;}`));
 g.attachShader(GP,s(g.FRAGMENT_SHADER,`precision highp float;varying vec2 vU,vP;varying vec3 vN;uniform sampler2D uT;uniform float uM,uA;uniform vec4 uK,uS;uniform vec3 uH;
 float caja(vec2 p,vec4 r){vec2 c=vec2((r.x+r.y)*.5,0.),h=vec2((r.y-r.x)*.5,r.z);vec2 d=abs(p-c)-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}
 void main(){vec3 L=normalize(vec3(-.42,.52,.82));if(uM>2.5){float d=caja(vP-vec2(.035,-.06)*uS.w,uS),e=caja(vP-vec2(.006,-.012),uS);float a=.30*exp(-max(d,0.)*(7.5/uS.w))*smoothstep(.62,0.,d)+.26*exp(-max(e,0.)*38.);gl_FragColor=vec4(0.,0.,0.,min(a,.5)*uA);return;}
 float l=max(dot(normalize(vN),L),0.);vec3 c;if(uM>1.5){float y=vU.y*62.,k=floor(y),n1=fract(sin(k*12.9898)*43758.5),n2=fract(sin((k+floor(vU.x*5.+n1*7.))*78.233)*12543.1);float r=mix(n1,n2,.45);c=vec3(.95,.932,.89)*(.70+.24*r);c*=.60+.52*l;c*=1.-uH.x*.30*exp(-abs(vP.x)*9.);}else if(uM>.5){float t=sin(vP.x*620.)*sin(vP.y*620.);c=uK.rgb*(.55+.62*l)*(1.+.05*t);}else{c=texture2D(uT,vU).rgb;c*=.53+.61*l;
  /* pliegue del lomo y sombra de la hoja que pasa */ c*=1.-uH.x*(.40*exp(-abs(vP.x)*24.)+.09*exp(-abs(vP.x)*5.));c*=1.-uH.y*(1.-smoothstep(uH.z-.10,uH.z+.34,abs(vP.x)));}
 /* luz de una ventana, arriba a la izquierda */c*=1.05-.13*smoothstep(-1.1,1.5,vP.x*.62-vP.y*.55);gl_FragColor=vec4(c,1.)*uA;}`));
 g.linkProgram(GP);g.useProgram(GP);GU={};for(const k of['uC','uV','uO','uT','uM','uA','uK','uS','uH'])GU[k]=g.getUniformLocation(GP,k);GB=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,GB);['aP','aN','aU'].forEach((n,i)=>{const a=g.getAttribLocation(GP,n);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,i<2?3:2,g.FLOAT,false,32,i*12)});g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)}
function liTex(k,src,re){const g=gg;let t=liTx[k];if(t&&!re)return t;if(!t){t=liTx[k]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b)}g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,src);return t}
const liPon=(a,b,c,d,n,ua=[0,0],ub=[1,0],uc=[1,1],ud=[0,1],m=n)=>{for(const[p,u,k]of[[a,ua,n],[b,ub,m],[c,uc,m],[a,ua,n],[c,uc,m],[d,ud,n]])liVx.push(...p,...k,...u)};
function liSuelta(m,t,col){const g=gg;if(!liVx.length)return;g.bufferData(g.ARRAY_BUFFER,new Float32Array(liVx),g.DYNAMIC_DRAW);g.uniform1f(GU.uM,m);if(t)g.bindTexture(g.TEXTURE_2D,t);if(col)g.uniform4f(GU.uK,...col,1);g.drawArrays(g.TRIANGLES,0,liVx.length/8);liVx=[]}
const TELA=[.43,.45,.475];
/* una caja: cantos y, si se pide, tapa de arriba */
function liCaja(x0,x1,h,z0,z1,m,arr){const y=h/2,k=(z1-z0)*6;liPon([x0,-y,z0],[x1,-y,z0],[x1,-y,z1],[x0,-y,z1],[0,-1,0],[0,0],[1,0],[1,k],[0,k]);liPon([x1,y,z0],[x0,y,z0],[x0,y,z1],[x1,y,z1],[0,1,0],[0,0],[1,0],[1,k],[0,k]);liPon([x1,-y,z0],[x1,y,z0],[x1,y,z1],[x1,-y,z1],[1,0,0],[0,0],[1,0],[1,k],[0,k]);liPon([x0,y,z0],[x0,-y,z0],[x0,-y,z1],[x0,y,z1],[-1,0,0],[0,0],[1,0],[1,k],[0,k]);if(arr)liPon([x0,-y,z1],[x1,-y,z1],[x1,y,z1],[x0,y,z1],[0,0,1]);liSuelta(m,null,m===1?TELA:null)}
/* perfil de cada lado: a la derecha suben desde el lomo y se tumban; a la izquierda bajan desde el lomo hasta la tapa. k: 0 cerrado, 1 abierto */
const liPer=(d,s,zo,zg,k)=>d?zo+k*(.020*Math.exp(-Math.pow((s-.17)/.15,2))-(zo-zg)*Math.exp(-Math.pow(s/.055,1.25))):zo+k*((zg-zo)*Math.exp(-Math.pow(s/.135,1.35))+.007*Math.exp(-Math.pow((s-.42)/.22,2)));
/* un lado entero: la página de arriba y los cantos del taco */
function liLado(d,zo,zg,k,t,N=26){const y=HP/2,q=d?1:-1,P=[];for(let i=0;i<=N;i++){const s=Math.pow(i/N,1.7),z=liPer(d,s,zo,zg,k),e=.002,dz=(liPer(d,Math.min(1,s+e),zo,zg,k)-liPer(d,Math.max(0,s-e),zo,zg,k))/(Math.min(1,s+e)-Math.max(0,s-e)),l=Math.hypot(1,dz);P.push([q*s,z,-dz*q/l,1/l,s])}
 for(let i=0;i<N;i++){let a=P[i],b=P[i+1];if(!d)[a,b]=[b,a];const u=d?a[4]:1-a[4],v=d?b[4]:1-b[4];liPon([a[0],-y,a[1]],[b[0],-y,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],[a[2],0,a[3]],[u,1],[v,1],[v,0],[u,0],[b[2],0,b[3]])}liSuelta(0,t);
 for(let i=0;i<N;i++){const a=P[i],b=P[i+1];for(const s of[-1,1])liPon([a[0],s*y,CT],[b[0],s*y,CT],[b[0],s*y,b[1]-.0015],[a[0],s*y,a[1]-.0015],[0,s,.25],[a[4],0],[b[4],0],[b[4],(b[1]-CT)*6],[a[4],(a[1]-CT)*6])}const e=P[N][1]-.0015;liPon([q,-y,CT],[q,y,CT],[q,y,e],[q,-y,e],[q,0,.25],[0,0],[1,0],[1,(e-CT)*6],[0,(e-CT)*6]);liSuelta(2)}
/* el lomo de tela, redondeado cuando está cerrado */
function liLomo(h,z1,b){const y=h/2,N=12,P=[];for(let i=0;i<=N;i++){const a=Math.PI*i/N;P.push([-b*Math.sin(a),z1/2-Math.cos(a)*z1/2,-Math.sin(a),-Math.cos(a)*.55])}for(let i=0;i<N;i++){const a=P[i],c=P[i+1];liPon([a[0],y,a[1]],[a[0],-y,a[1]],[c[0],-y,c[1]],[c[0],y,c[1]],[a[2],0,a[3]],[0,0],[0,1],[1,1],[1,0],[c[2],0,c[3]])}for(const s of[-1,1])for(let i=1;i<N;i++)liPon([0,s*y,z1/2],[P[i][0],s*y,P[i][1]],[P[i+1][0],s*y,P[i+1][1]],[0,s*y,z1/2],[0,s,.2]);liSuelta(1,null,TELA)}
/* la cinta de tela que asoma por debajo */
function liCinta(ab){const N=14,a=.0135,P=[];for(let i=0;i<=N;i++){const s=i/N,y=-HP/2+.02-s*.235,z=mix(CT+GR*.45,.004,sua(s*2.6)),x=.80+.024*Math.sin(s*3.1)-.012*s;P.push([x,y,z])}for(let i=0;i<N;i++){const q=P[i],r=P[i+1],e=i===N-1?.018:0,l=.75+.35*Math.sin(i*.9);liPon([r[0]-a,r[1]-e,r[2]],[r[0]+a,r[1]+e*.4,r[2]],[q[0]+a,q[1],q[2]],[q[0]-a,q[1],q[2]],[-.25*Math.cos(i*.55),.25,1])}liSuelta(1,null,[.33,.47,.37])}
/* una hoja (o la tapa) que gira por el lomo; el borde de fuera va por delante y la hoja se curva */
function liHoja(t,pz,an,h,gor,cur,ta,tb,N=22,cd=null,ci=null,des=0,solo=false){const P=[],ds=an/N;let x=0,z=pz;for(let i=0;i<=N;i++){const s=i/N,f=Math.PI*sua(lim(t*(1+cur)-cur*(1-s)));P.push([x,z,-Math.sin(f),Math.cos(f),s]);x+=Math.cos(f)*ds;z+=Math.sin(f)*ds}if(ci){const w0=cd?1-sua(t*2.4):0,w1=cd?sua((t-.60)*2.5):sua((t-.88)*8.4);for(const q of P){q[0]-=q[2]*des*(1-w1);q[1]-=q[3]*des*(1-w1);q[1]+=(cd?w0*(cd(q[4])-pz):0)+w1*(ci(q[4])-pz);/* nunca por debajo de lo que tiene debajo */if(cd)q[1]=Math.max(q[1],q[0]>=0?cd(q[0]):ci(-q[0]))}for(let i=0;i<=N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;P[i][2]=-dz/l;P[i][3]=dx/l}}const y=h/2,o=gor/2;
 for(const c of solo?[1]:[0,1]){for(let i=0;i<N;i++){const a=P[i],b=P[i+1],k=c?-o:o,q=c?-1:1,A=[a[0]+a[2]*k,0,a[1]+a[3]*k],B=[b[0]+b[2]*k,0,b[1]+b[3]*k],n=[a[2]*q,0,a[3]*q],n2=[b[2]*q,0,b[3]*q],u=c?1-a[4]:a[4],v=c?1-b[4]:b[4];if(c)liPon([B[0],-y,B[2]],[A[0],-y,A[2]],[A[0],y,A[2]],[B[0],y,B[2]],n2,[v,1],[u,1],[u,0],[v,0],n);else liPon([A[0],-y,A[2]],[B[0],-y,B[2]],[B[0],y,B[2]],[A[0],y,A[2]],n,[u,1],[v,1],[v,0],[u,0],n2)}liSuelta(0,c?tb:ta)}
 if(gor>.004){for(let i=0;i<N;i++){const a=P[i],b=P[i+1];for(const s of[-1,1])liPon([a[0]-a[2]*o,s*y,a[1]-a[3]*o],[b[0]-b[2]*o,s*y,b[1]-b[3]*o],[b[0]+b[2]*o,s*y,b[1]+b[3]*o],[a[0]+a[2]*o,s*y,a[1]+a[3]*o],[0,s,0])}const e=P[N];liPon([e[0]-e[2]*o,-y,e[1]-e[3]*o],[e[0]-e[2]*o,y,e[1]-e[3]*o],[e[0]+e[2]*o,y,e[1]+e[3]*o],[e[0]+e[2]*o,-y,e[1]+e[3]*o],[Math.cos(Math.PI*t),0,Math.sin(Math.PI*t)]);liSuelta(1,null,TELA)}}
/* ── medidas ── */
function liMedir(){const ph=W<700,al=W<H*1.05,m=al;li.style.setProperty('--alto',H+'px');liL.style.height=H*(1+LT*MU)+'px';
 const pie=M.pad+44,f=m?Math.min(W*.142,H*.088):lim((W-2*M.pad)/16.4,34,190);liT.style.fontSize=f+'px';liT.innerHTML=liPinta(liK[liK.length-1],m);let k=f;{const w=liT.firstElementChild.offsetWidth,q=(W-2*M.pad)/w*.99;if(!m||q<1){k=f*q;liT.style.fontSize=k+'px'}}const th=liT.offsetHeight;
 const S=c=>c,op=m?{S:Math.min(W*.90,(H-pie-M.pad-46)/HP*.94)}:{S:Math.min(W*.88/2.08,(H-pie-M.pad*2)/HP*.90)},oy=m?(pie-M.pad-34)/2:(pie-M.pad*.4)/2;
 const bh=m?Math.min(H-pie-th-M.pad-64,W*.90):(H-pie-th-M.pad-26)*.90;
 liM={m,ph,th,mesa:[.5,0,.52,0,bh/HP/.93,0,-(H/2-pie-bh*(m?.55:.545)-(m?4:14))],izq:[m?-.5:0,0,m?.10:.16,0,op.S,0,oy],der:[m?.5:0,0,m?.10:.16,0,op.S,0,oy],fin:m?[.5,0,.30,.13,Math.min(H*.355/HP,W*.52),0,H*.225]:[.5,0,.36,.17,Math.min(H*.70/HP,W*.34),-W*.235,H*.015]};
 /* lo que hay en la mesa: ancho, x, y y por dónde entra. El último es de la despedida */
 liM.ob=m?[[W*.50,-W*.24,H*.685,-1,1],[W*.40,W*.70,H*.255,1,-1],[W*.54,W*.70,H*.735,1,1],[W*.17,W*.045,H*.345,-1,-1],[W*.42,W*.74,H*.335,1,0]]:[[H*.62,-H*.13,H*.42,-1,.6],[H*.42,W*.735,H*.20,1,-.8],[H*.55,W*.715,H*.555,1,.7],[H*.135,W*.215,H*.235,-1,-1],H<480?[H*.36,W-H*.11,H*.70,1,.5]:[H*.44,W-H*.215,H*.69,1,.5]];liPl.forEach((e,i)=>{const p=liM.ob[i];e.style.width=p[0]+'px'});
 /* cierre */
 const x0=m?M.pad:W*.51,an=W-M.pad-x0,g=meArma(liH,'Para los que |*tampoco encajan.*',an,H*(m?.20:H<480?.27:.36),m?W*.125:W*.074,20);liF.style.left=x0+'px';liF.style.width=an+'px';liX.style.fontSize=(m?lim(W*.048,16,24):lim(W*.0165,17,44))+'px';liB.style.fontSize=(m?17:lim(W*.0125,17,30))+'px';liF.style.top='0';const fh=liF.offsetHeight;const ft=m?Math.min(H*.55,H-pie-18-fh):Math.min(H*.47-fh/2,H-pie-14-fh);liF.style.top=ft+'px';if(m){/* el libro, en el hueco que queda encima */const y0=M.pad+26,ar=ft-10-y0,S2=Math.min(ar/(HP*1.13),W*.54);liM.fin[4]=S2;liM.fin[6]=H/2-(y0+ar/2)}
 const q=lim(op.S*HP*Math.min(devicePixelRatio||1,2)/PH*1.04,.42,1.1);if(Math.abs(q-liQ)>.04||!liPg.length){liQ=q;liPg=[];if(gg)for(const k in liTx)if(k!=='tapa'){gg.deleteTexture(liTx[k]);delete liTx[k]}}}
const liPinta=(s,m)=>{const a='Las crónicas de un chef ',b=s.slice(0,a.length),c=s.slice(a.length),pt=c.endsWith('.');let h=m?b.replace('crónicas ','crónicas<br>').replace('un chef ','un chef<br>'):b.replace(/ $/,'&nbsp;');return`<span>${h}<b>${pt?c.slice(0,-1)+'<i class="pto"></i>':c}</b><u></u></span>`};
const liMez=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function liPintaTodo(u,dt){const G=liM;li.style.opacity=liO;liTi+=dt;
 /* título */
 const n=Math.floor(lim((u-.06)/.94)*(liK.length-1)),su=sua((u-1.02)/.62),fu=sua((u-2.08)/.45);if(liT._n!==n||liT._m!==G.m){liT._n=n;liT._m=G.m;liT.innerHTML=u<=.05?liPinta('',G.m):liPinta(liK[n],G.m)}liT.classList.toggle('ya',u>1.35);liT.style.transform=`translateY(${(mix((H-G.th)/2-H*.02,M.pad+(G.m?28:Math.max(26,W*.019)),su)-fu*(G.th+H*.12)).toFixed(1)}px)`;liT.style.visibility=fu<1?'visible':'hidden';
 /* las cosas llegan a la mesa y se apartan cuando se abre el libro; la maleta espera al final */
 liPl.forEach((e,i)=>{const p=G.ob[i],fi=i===4,en=fi?oq((u-LE-.35)/.9):oq((u-1.08-i*.055)/.75),sa=fi?0:sua((u-2.02-i*.03)/.6),k=(1-en)+sa,pa=[16,-11,-15,26,-14][i],x=p[1]+p[3]*k*(W*.35+p[0]*.6)+liR.sx*pa,y=p[2]+p[4]*k*H*.22+liR.sy*pa*.7;e.style.visibility=k<1&&(fi?u>LE:u>1)?'visible':'hidden';e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(p[3]*k*(i===3?200:26)).toFixed(2)}deg)`});
 /* libro: cámara y estado */
 const sube=oq((u-1.05)/.80),ab=sua((u-2.12)/.92),cier=sua((u-LE)/.95),ap=ab*(1-cier);let hj=0,ft=0;for(let i=0;i<LN;i++){const t=lim((u-(L0+LP*i+1.1))/.5);if(t>=1)hj=i+1;else if(t>0){ft=t;break}}
 const sp=lim(Math.floor((u-L0+.5)/LP),0,LN),b=L0+LP*sp,pan=G.m?sua((u-b-.12)/.20):1;let c=liMez(G.mesa,liMez(G.izq,G.der,G.m&&sp>0&&u<b+.02?1-sua((u-b+.5)/.46):pan),ab);c=liMez(c,G.fin,cier);
 if(u<2)c[6]-=(1-sube)*H*1.15;liR.sx+=(liR.x-liR.sx)*.06;liR.sy+=(liR.y-liR.sy)*.06;const li2=(1-ab)+cier;c[2]+=liR.sy*.07*li2;c[3]+=liR.sx*-.05*li2+(cier?Math.sin(liTi*.5)*.012*cier:0);
 if(u>1.03)liDib(c,ap,hj,ft,u,sp,b);liG.style.visibility=u>1.03?'visible':'hidden';
 /* cierre */
 const fe=(u-LE-.62)/.55;meLin(liH,lim(fe),0);[liX,liB,liN].forEach((e,i)=>{const k=sua((u-LE-.95-i*.14)/.4);e.style.opacity=k.toFixed(3);e.style.visibility=k>0?'visible':'hidden';e.style.transform=k<1?`translateY(${((1-k)*16).toFixed(1)}px)`:''})}
function liDib(c,ap,hj,ft,u,sp,b){if(!gg)liCrea();const g=gg;if(!g||!liTapa.complete||!liTapa.naturalWidth)return;const K=Math.min(devicePixelRatio||1,2),cw=Math.round(W*K),ch=Math.round(H*K);if(liG.width!==cw||liG.height!==ch){liG.width=cw;liG.height=ch}g.viewport(0,0,cw,ch);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform4f(GU.uC,c[0],c[1],c[2],c[3]);g.uniform4f(GU.uV,W,H,c[4],0);g.uniform2f(GU.uO,c[5],c[6]);g.uniform1f(GU.uA,1);
 const I=i=>{if(liTx['i'+i])return liTx['i'+i];const q=liIzq(i);if(q)return liTex('i'+i,q);if(!liTx.nada){const[c,x]=liTela();liPapel(x,'#161616');liTex('nada',c)}return liTx.nada},D=i=>{const p=liPg[i]=liPg[i]||liDer(i),n=u>=L0+LP*i+1?p.o.length:Math.max(0,Math.floor(lim((u-(L0+LP*i+.32))/.66)*p.o.length)),k='d'+i,nu=!liTx[k];if(liTeclea(p,n)||nu)liTex(k,p.c,true);return liTx[k]};
 /* sombra en la mesa */
 g.disable(g.DEPTH_TEST);const iz=-1.02*sua(ap*1.7-.7),lev=1+.5*Math.sin(Math.PI*ap);g.uniform4f(GU.uS,Math.min(iz,-CT),1+VU,HP/2+VU,lev);liPon([-2.2,-1.9,0],[2.4,-1.9,0],[2.4,1.9,0],[-2.2,1.9,0],[0,0,1]);liSuelta(3);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
 const h=HP+VU*2,zl=.009*Math.min(1,hj)+.0022*hj,zd=CT+GR-.0016*hj,zi=CT+zl,k=sua((ap-.15)/.7),zg=mix(zd,zd*.74,k),lomo=sua(ap*2.0);g.uniform3f(GU.uH,0,0,0);
 liCinta(ap);liCaja(0,1+VU,h,0,CT,1,true);if(lomo<.98)liLomo(h,mix(GR+CT*2,CT*1.5,lomo),mix(.030,.012,lomo));if(ap>.3)liCaja(-.03,.012,h,0,CT*1.1,1,true);
 const s0=ft>0?Math.cos(Math.PI*sua(ft)):0,vu=ft>0?.30*Math.sin(Math.PI*ft):0;
 /* derecha */g.uniform3f(GU.uH,k,ft>0?vu:.30*(1-ap)*sua(ap*8),ft>0?Math.max(-.2,s0):Math.cos(Math.PI*ap));liLado(1,zd,zg,k,D(Math.min(LN,hj+(ft>0?1:0))));
 /* tapa, con el retrato por dentro; cuando ya no se ve, papel verde */const fin=u>LE;g.uniform3f(GU.uH,0,0,0);liHoja(ap,mix(CT*1.5+GR,CT*.5,sua((ap-.42)/.5)),1+VU,h,CT,.10,liTex('tapa',liTapa),liTx.guarda||(()=>{const[c,x]=liTela();liPapel(x,'#4a6352');return liTex('guarda',c)})(),12);
 /* izquierda: siempre hay al menos una hoja suelta (la del retrato), que sube y baja con la tapa */
 if(ap>.985){g.uniform3f(GU.uH,k,vu,Math.max(-.2,-s0));liLado(0,zi+(hj?0:.004),zg,k,I(Math.min(LN,hj)))}
 else if(ap>.02){const q=mix(CT*1.5+GR,CT*.5,sua((ap-.42)/.5));g.uniform3f(GU.uH,.6,0,0);/* pegada a la tapa: se pinta encima, y solo la cara que mira hacia aquí */g.disable(g.DEPTH_TEST);g.enable(g.CULL_FACE);liHoja(ap,q,.997,HP,.0012,.10,liTx.guarda,I(fin?LN:0),12,null,s=>liPer(0,s,zi+.004,zg,k),CT*.5+.004,true);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE)}
 /* hoja en el aire */if(ft>0){g.uniform3f(GU.uH,.5,0,0);liHoja(ft,zg,1,HP,.0012,.42,D(hj),I(hj+1),26,s=>liPer(1,s,zd,zg,k)+.002,s=>liPer(0,s,zi+.0022,zg,k)+.002)}}
const guion2=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),mv=W<H*1.05;return[U([1,4.6],[1,.3],[1.95,2.1],[1.95,1.5]),U(...(mv?[[L0+.03,2.8],[L0+.03,1.6],[L0+.32,.9]]:[[L0+.30,2.9]]),[L0+1.0,LO[0].length/21],[L0+1.0,1.1]),...[1,2,3,4].map(i=>{const b=L0+LP*i;return U(...(mv?[[b+.03,1.9],[b+.03,1.4],[b+.32,.9]]:[[b+.30,2.2]]),[b+1.0,LO[i].length/24],[b+1.0,i===LN?1.9:1.3])}),U([LE+1.6,4.2],[LE+1.6,1.4])]};
function liPaso(dt){if(sec!==2||C<R.fin){li.hidden=true;return false}
 if(hacia<0){if(liV<=0){li.hidden=true;return false}liO=Math.max(0,liO-dt/.35);li.style.opacity=liO;if(liO<=0){liV=0;liO=1;li.scrollTop=0;li.hidden=true;return false}return true}
 li.hidden=false;if(liV===0){li.scrollTop=0;liPo=0;liPg.forEach(p=>p&&(p.n>0)&&liTeclea(p,0));liMedir();peInicia(li,guion2());li.focus({preventScroll:true})}liV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);liPo+=(o-liPo)*k;if(Math.abs(o-liPo)<.0008)liPo=o;liPintaTodo(liPo,dt);return true}
window.ggLi=u=>{liCarga();me.hidden=yo.hidden=true;ggSec(2,R.fin);hacia=1;li.hidden=false;liO=1;liMedir();liV=9;peInicia(li,guion2());Peli.on=false;Peli.par=true;liPo=u;li.scrollTop=u*H*MU;for(let i=0;i<3;i++)liPintaTodo(u,.02);pePaso(0)};
window.ggLiC=[L0,LP,LE,LT];
