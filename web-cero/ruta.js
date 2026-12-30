/* ══ EL CAMINO ══ (30/12: el de antes, dibujado sobre verde, era feo). Una carretera de verdad, filmada avanzando (fotos-herramientas/camino.py), y la historia pintada en su asfalto: alargada como las letras
   de una carretera, con el desgaste de la pintura. El vídeo está enderezado, así que la calzada cae siempre en el mismo sitio y las letras se pueden colocar con dos cuentas: distancia = Q / píxeles bajo el horizonte.
   Las letras van con la película; el vídeo ajusta su velocidad a ellas. Al final del camino está la food truck, recortada de su foto. Unidades: 1 = media calzada. */
const RTX=['Con 21 años','quise saber|qué era','*tener|*algo mío:','un|negocio,','una|responsabilidad,','un porqué.','*Y la primera|*parada fue…'],
 RTP=[['2012','Grado medio'],['2015','Grado superior'],['2018','Máster'],['2018','Los mejores'],['2019','Food truck'],['2020','Covid'],['2021','Mi local'],['2022','Chef en Europa'],['2026','Tres vías']];
const rtS=z=>{z=lim(z);return z*z*(3-2*z)};
/* medidas de los dos vídeos (ancho y de pie): dónde está el horizonte, cuánto se abre la calzada y a qué distancia está cada píxel. V: a qué velocidad van filmados */
const RTM=[{w:1600,h:900,yh:590/1080,R:2.2,Q:515/1080,f:['{{V_CAMINO}}','{{BG_CAMINO}}']},{w:720,h:1280,yh:600/1280,R:.75,Q:515*2.98/1280,f:['{{V_CAMINO_MO}}','{{BG_CAMINO_MO}}']}],RTV=3.2,RTW='{{V_CAMINO_W}}';
const rtc=document.createElement('canvas');rtc.className='rt';rtc.setAttribute('aria-hidden','true');
const RT={6:{},13:{},g:null};
const rtMonta=()=>{for(const[k,t,d]of[[6,RTX.map(t=>t.replace(/[*|]/g,m=>m==='|'?' ':'')).join(' '),'.im'],[13,RTP.map(p=>p.join(', ')).join('. '),'.vf']]){const e=foS[k].e,h='<div class="rv" aria-hidden="true"><video muted loop playsinline disableremoteplayback preload="none" tabindex="-1"></video></div>',m=e.querySelector(d);if(k===6)m.insertAdjacentHTML('beforebegin',h+'<i class="trk" aria-hidden="true"></i>');else m.innerHTML=h;
 const r=RT[k];r.v=e.querySelector('.rv');r.f=r.v.firstChild;r.f.muted=true;r.f.addEventListener('playing',()=>r.f.classList.add('va'));e.insertAdjacentHTML('beforeend',`<p class="sr">${t}</p>`)}};
const rtCarga=()=>{if(quieto)return;const m=RTM[+(W<H)].f[0];for(const k of[6,13]){const f=RT[k].f,s=f.canPlayType('video/mp4; codecs="avc1.640028"')?m:RTW;if(f._s!==s){f._s=s;f.classList.remove('va');f.src=s;f.preload='auto'}}};
const rtArranca=()=>{const g=rtc.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!g)return;
 const vs='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',fs=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 R;uniform float D,hy,Q,F,s,lz,fi,pi;uniform vec4 L[12];uniform sampler2D T;
 float az(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;float y=p.y-hy;o=vec4(0.);if(y<=1.5)return;
  float z=Q/y,d=s+z,X=(p.x-R.x*.5)*z/F,e=z/F/D;if(abs(X)>1.||d>fi)return;
  float li=1.,tx=0.;
  for(int i=0;i<12;i++){vec4 r=L[i];if(r.y<=0.)break;float t=(d-r.x)/r.y;li*=smoothstep(.10,.22,max(r.x-d,d-r.x-r.y));
   if(t>0.&&t<1.){vec2 k=vec2(X*.5+.5,mix(r.w,r.z,t));float dv=(r.w-r.z)/r.y;tx=textureGrad(T,k,vec2(.5*e,0.),vec2(0.,dv*z*z/Q/D)).r;}}
  float ra=smoothstep(.02,.05,fract(d/1.5))*(1.-smoothstep(.40,.43,fract(d/1.5)))*li*(1.-smoothstep(.020-e,.020+e,abs(X)));
  /* pintura de carretera: gastada, con el grano del asfalto asomando; de lejos se ve lisa */
  float g=vn(vec2(X*26.,d*11.))*.62+vn(vec2(X*120.,d*52.))*.42,c=vn(vec2(X*330.,d*140.)),u=1.-smoothstep(1.6,4.2,z);
  float ga=mix(.93,smoothstep(.10,.36,g)*(.86+.14*c),u);
  /* se apagan antes de llegar a los números de abajo, y nacen al fondo sin aparecer de golpe */
  float a=max(tx,ra*.80)*ga*(1.-smoothstep(pi-60.,pi,p.y))*(1.-smoothstep(lz*.66,lz,z));
  o=vec4(vec3(.925,.905,.87)*a,a);}`;
 const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(x));return}g.attachShader(P,x)}g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return;g.useProgram(P);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(P,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 RT.g=g;RT.u={};for(const n of['R','D','hy','Q','F','s','lz','L','T','fi','pi'])RT.u[n]=g.getUniformLocation(P,n);RT.ani=g.getExtension('EXT_texture_filter_anisotropic')};rtArranca();
/* un móvil puede quitarle la gráfica a la página al irse a otra app: se vuelve a montar. Sin gráfica, el texto sale escrito */
rtc.addEventListener('webglcontextlost',e=>{e.preventDefault();RT.g=null});rtc.addEventListener('webglcontextrestored',()=>{RT[6].t=RT[13].t=null;rtArranca();rtMide()});
/* pinta en un lienzo aparte lo que va escrito en el suelo. L: rótulos con sus líneas [texto, tamaño] */
function rtEscribe(r,L,paso,d0){const c=document.createElement('canvas'),x=c.getContext('2d'),e=r.e,al=L.map(l=>l.reduce((a,[,f])=>a+f*e*1.02,0)+.10),B=W<700?1024:2048,V=Math.min(300,(4080-L.length*8)/al.reduce((a,b)=>a+b,0));c.width=B;c.height=Math.ceil(al.reduce((a,b)=>a+b*V+8,0));x.fillStyle='#000';x.fillRect(0,0,B,c.height);x.fillStyle='#fff';x.textBaseline='alphabetic';
 let y=4,d=d0;r.L=L.map((l,i)=>{const v0=y;let q=y+.05*V;for(const[t,f]of l){const g=t[0]==='*',s=g?t.slice(1):t,k=e*V/(B/2);x.save();x.translate(B/2,q+f*e*V*.80);x.scale(1,k);x.font=`${g?700:500} ${f*B/2}px SG`;const w=x.measureText(s).width,tr=f*B/2*.030;let X=-(w-tr*(s.length-1))/2;[...s].forEach((ch,j)=>{x.fillText(ch,X+x.measureText(s.slice(0,j)).width-j*tr,0)});x.restore();q+=f*e*1.02*V}
  const o=[d,al[i],v0/c.height,(v0+al[i]*V)/c.height];y+=al[i]*V+8;d+=al[i]+paso;return o});r.fin=d-paso;const g=RT.g;if(!g)return;r.t=r.t||g.createTexture();g.bindTexture(g.TEXTURE_2D,r.t);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,g.R8,g.RED,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);if(RT.ani)g.texParameteri(g.TEXTURE_2D,RT.ani.TEXTURE_MAX_ANISOTROPY_EXT,8)}
/* s: por dónde vamos */
function rtPinta(k,s){const r=RT[k],g=RT.g;r.s=s;if(rtc.parentNode!==foS[k].e)foS[k].e.insertBefore(rtc,foS[k].e.querySelector(k===6?'.trk':'.fr'));foS[k].e.querySelector('.sr').classList.toggle('sg',!g);if(!g)return;const D=Math.min(2,devicePixelRatio||1,Math.sqrt(4.4e6/(W*H))),w=Math.round(W*D),h=Math.round(H*D),u=RT.u;if(rtc.width!==w||rtc.height!==h){rtc.width=w;rtc.height=h}g.viewport(0,0,w,h);g.bindTexture(g.TEXTURE_2D,r.t);
 g.uniform2f(u.R,W,h/D);g.uniform1f(u.D,D);g.uniform1f(u.hy,r.ho);g.uniform1f(u.Q,r.Q);g.uniform1f(u.F,r.F);g.uniform1f(u.s,s);g.uniform1f(u.lz,r.lz);g.uniform1f(u.fi,k===6?r.d-.55:1e6);g.uniform1f(u.pi,caG.pie?H-caG.pie*.55:H);const a=new Float32Array(48);r.L.forEach((l,i)=>a.set(l,i*4));g.uniform4fv(u.L,a);g.uniform1i(u.T,0);g.drawArrays(g.TRIANGLES,0,3)}
/* el vídeo va a la velocidad de las letras; parado con la película en pausa y al llegar. lento: paseo suave cuando aún no hay letras */
function rtCorre(k,s,dt,lento){const r=RT[k],f=r.f;if(quieto||!f._s)return;const v=dt>0?Math.max(0,(s-(r.s0??s))/dt):0;r.s0=s;r.va=(r.va||0)+(v-(r.va||0))*Math.min(1,dt*5);const n=lento?Math.max(lento,r.va/RTV):r.va/RTV,si=!Peli.par&&n>.06;
 if(!si){if(!f.paused)f.pause();return}const q=Math.round(lim(n/4)*4*20)/20;if(Math.abs(f.playbackRate-q)>.045)try{f.playbackRate=Math.max(.1,q)}catch{}if(f.paused&&!f._p){f._p=1;f.play().catch(()=>{}).finally(()=>f._p=0)}}
const rtPara=k=>{const f=RT[k].f;RT[k].s0=undefined;if(!f.paused)f.pause()};
/* dónde cae en pantalla algo que está de pie en el mundo: [x, y del suelo, px por unidad] */
const rtMundo=(r,X,d,s)=>{const p=r.F/Math.max(.05,d-s);return[W/2+p*X,r.ho+p*r.h,p]};
/* el ancho de un texto, en medias calzadas, a tamaño 1 */
const rtAn=t=>{const x=rtAn.x=rtAn.x||document.createElement('canvas').getContext('2d'),g=t[0]==='*';x.font=`${g?700:500} 100px SG`;const s=g?t.slice(1):t;return x.measureText(s).width/100-(s.length-1)*.030};
function rtMide(){const v=W<H,m=RTM[+v],k=Math.max(W/m.w,H/m.h),vw=m.w*k,vh=m.h*k,oy=lim((H*(v?.45:.47)-m.yh*vh)/(H-vh||-1))*(H-vh);if(RT.v!==v){RT.v=v;if(RT[6].f._s)rtCarga()}
 for(const j of[6,13]){const r=RT[j];r.h=1/m.R;r.Q=m.Q*vh;r.F=r.Q*m.R;r.ho=oy+m.yh*vh;r.e=v?2.7:2.35;r.lz=v?17:9;r.v.style.backgroundImage=`url(${m.f[1]})`;r.v.style.cssText+=`;left:${(W-vw)/2}px;top:${oy}px;width:${vw}px;height:${vh}px`}
 {const r=RT[6],cap=v?.50:.34;rtEscribe(r,RTX.map(t=>{const l=v||t.length>17?t.split('|'):[t.replace(/\|\*?/,' ')],f=Math.min(cap,(v?1.36:1.56)/Math.max(...l.map(rtAn)));return l.map(x=>[x,f])}),v?2.6:1.7,v?6:3.4);r.a=-(v?2.6:1.6);r.d=r.fin+(v?6.5:3.6);r.b=r.d-(v?3.5:1.75)}
 {const r=RT[13];rtEscribe(r,RTP.map(([a,t])=>[['*'+a,v?.52:.42],[t,Math.min(v?.27:.19,(v?1.3:1.5)/rtAn(t))]]),v?3:2.0,v?7:4);r.a=0;r.b=r.fin-r.Q/(H-r.ho)*.75}}
/* 6: p de 0 a 1 = de la primera letra a la primera parada; un poco más despacio al pasar por cada rótulo */
function r6Va(p){const r=RT[6];return mix(r.a,r.b,mix(p,rtS(p),.35))}

/* 13: el viaje de vuelta por todo el camino; el año grande de la esquina va con él */
const r13Va=d=>{const r=RT[13],p=lim((d-2.5)/3.67);return mix(r.a,r.b,mix(p,rtS(p),.45))};
const r13Ano=d=>{const Y=FO[13].a,r=RT[13],L=r.L;if(!L||d<1.70)return Y;if(d<2.65)return mix(Y,2012,rtS((d-1.70)/.95));const z=r.lz*.30,s=r13Va(d)+z,A=i=>i>=RTP.length?Y:+RTP[i][0],P=i=>i>=RTP.length?r.b+z:L[i][0]+L[i][1]*.5;if(s<=P(0))return 2012;for(let i=1;i<=RTP.length;i++)if(s<P(i))return mix(A(i-1),A(i),lim((s-P(i-1))/(P(i)-P(i-1))));return Y};
