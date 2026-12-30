/* ── 5 · cómo funciona ── una sola pantalla: a un lado los tres pasos, que se van encendiendo; al otro, la conversación de verdad, que se escribe sola. Luego cuatro tajos y a la mesa */
A.c0=A.q+.80;A.cd=.34;const MS=T.s4.C;A.c9=A.c0+(MS.length-1)*A.cd;A.w3=A.c9+.62;A.wd=.50;A.w4=A.w3+4*A.wd;A.h=A.w4+1.06;
const mio=i=>i%2===0&&i<8||i===9,/* quien escribe es el cliente: sus mensajes van a la derecha */s4=el(fi,'lp-c lp-os'),v4=plano(s4,'linea',.52),so4=el(s4,'lp-so te'),
 n4=el(s4,'lp-pa sue',T.s4.pa,'p'),q4=el(s4,'lp-h','','h3'),li4=el(s4,'lp-pi','<i></i>','ol'),hl4=li4.firstChild,ps4=T.s4.P.map(([a,b],i)=>el(li4,'',`<b>${i+1}</b><h4>${a}</h4><p>${b}</p>`,'li')),
 mv4=el(s4,'lp-mv'),ca4=el(mv4,'lp-mv-c'),av4=im(ca4,'m-tartar'),qi4=el(ca4,'','<b>Le Petit Comité</b><small></small>'),es4=qi4.lastChild,ej4=el(ca4,'lp-mv-e',T.s4.ej,'span'),cu4=el(mv4,'lp-mv-b'),co4=el(cu4,'lp-mv-l'),
 b4=MS.map((t,i)=>{const e=el(co4,(mio(i)?'mi':'ot')+(t?'':' do'));if(t)e.innerHTML=`<span>${t}</span>`;else{const f=im(e,'o-cumple');f.className='lp-mv-f';el(e,'',`<b>${T.s4.pr}</b><span>${T.s4.pd}</span>`)}return e}),pt4=el(co4,'lp-mv-p','<i></i><i></i><i></i>'),
 pie4=el(mv4,'lp-mv-i','<span></span><u></u>'),in4=pie4.firstChild,en4=pie4.lastChild;en4.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3.500-6.500z"/></svg>';
const V4=[['mercado',.40],['prepara',.62],['sirve',.52],['limpia',.48]].map(([k,q])=>{const v=plano(s4,k,q,true),so=el(v.e,'lp-so ba'),w=el(v.e,'lp-h lp-ve','','h3');return{v,w}}),v5=plano(s4,'brindis',.46),so5=el(v5.e,'lp-so'),t45=texto(v5.e);
mide.push(G=>{const{m,baj,mini,an,fp,x,yb}=G;n4.style.fontSize=lim(fp*1.04,13.5,32)+'px';
 /* el teléfono: en el ordenador, entero a la derecha; en el móvil, la conversación ocupa lo que queda */
 const y0=m?M.pad+44:0,wt=m?an:W*(baj?.40:.42);paArma(q4,T.s4.q,wt,H*(m?.12:.30),m?W*.108:Math.min(W*.070,H*.135),22);
 li4.style.fontSize=lim(m?W*.042:Math.min(W*.0158,H*.0285),13.5,32)+'px';li4.style.width=wt+'px';li4.classList.toggle('una',m||baj);
 const a=n4.offsetHeight+H*.014+q4.offsetHeight,lh=li4.offsetHeight,sp=m?H*.018:H*(baj?.05:.055);G.y4=m?y0:Math.max(M.pad+30,(H-a-sp-lh)*.48);G.q4y=G.y4+n4.offsetHeight+H*.014;G.l4y=G.q4y+q4.offsetHeight+sp;
 const top=m?G.l4y+lh+H*.020:H*(baj?.03:.075),hh=(m?yb+M.pad*.2:baj?H-G.pie-4:H*.925)-top,ww=m?an:baj?Math.min(W*.44,400):Math.min(hh*.56,W*.36);mv4.style.width=ww+'px';mv4.style.height=hh+'px';mv4.style.fontSize=lim(m?W*.0385:baj?13.5:ww*.0405,13,26)+'px';G.vx=m?x:W-x-ww-W*(baj?.01:.07);G.vy=top;G.mb=cu4.clientHeight;b4.forEach(b=>{b._y=b.offsetTop;b._a=b.offsetHeight});pt4._a=pt4.offsetHeight;
 G.ps=ps4.map(p=>[p.offsetTop,p.offsetHeight]);
 V4.forEach((v,i)=>{paArma(v.w,'*'+T.s4.V[i]+'*',m?an:W*.9,H*.4,m?W*.215:Math.min(W*.180,H*.36),40);v.h=v.w.offsetHeight});
 compon(t45,T.s4.fi[0],T.s4.fi[1],m?an:W*.60,H*(m?.28:.50),m?W*.150:Math.min(W*.086,H*.155),26)});
function p4(u){const a=A.q,on=u>a-.001&&u<A.h+.60;ve(s4,on?1:0);const u4=on&&u<A.w3+.34;rueda(v4,u4,u,a);V4.forEach((v,i)=>{const k=A.w3+i*A.wd;rueda(v.v,on&&u>k&&u<k+A.wd+(i<3?.26:.50),u,k)});rueda(v5,on&&u>A.w4,u,A.w4);if(!on)return;const{m,x,yb}=G;
 for(const e of[so4,n4,q4,li4,mv4])if(!u4)ve(e,0);
 if(u4){/* telón: la cocina se abre desde el centro */const k=X(a,.42,u);tapa(v4.e,(1-k)*H/2,0,(1-k)*H/2,0);po(v4.d,0,0,1.14-.10*S(a,4,u),0,1);ve(so4,k);
  po(n4,x,G.y4,1,0,S(a+.24,.2,u));linea(q4,u,a+.28,1e9,x,G.q4y);
  /* los tres pasos: el que toca, encendido */const P=[A.c0-.34,A.c0+7*A.cd-.10,A.c9+.12];po(li4,x,G.l4y,1,0,S(a+.42,.2,u));const una=li4.classList.contains('una');ps4.forEach((p,i)=>{const e=S(P[i],.20,u),s=i<2?S(P[i+1],.20,u):0;if(una)po(p,0,(1-e)*14-s*14,1,0,lim(e*1.6-.6)*(1-lim(s*1.8)));else{p.style.setProperty('--e',e.toFixed(3));ve(p,.42+.58*e*(1-.45*s))}});
  if(!una){const c=G.ps,k1=S(P[0],.3,u)*.0+S(P[1]-.5,.6,u)*.5+S(P[2]-.5,.6,u)*.5;hl4.style.height=(c[2][0]-c[0][0])+'px';hl4.style.setProperty('--l',k1.toFixed(3))}
  /* el teléfono sube y se posa */{const t=V(a+.36,.46,u);po(mv4,G.vx,G.vy+(1-t)*H*.5,1,0,lim(t*1.6))}
  /* la conversación: lo que escribe el cliente se teclea abajo y se envía; lo mío llega después de los tres puntitos */let esc='',pun=-1,y=0;const hu=G.mb*.03;MS.forEach((s,i)=>{const t=A.c0+i*A.cd,b=b4[i],e=V(t,.14,u);if(mio(i)){if(u>t-.23&&u<t)esc=s.slice(0,Math.ceil(s.length*lim((u-t+.23)/.18)))}else if(u>t-.19&&u<t)pun=i;po(b,0,(1-e)*16,.94+.06*e,0,lim(e*1.5));y=mix(y,b._y+b._a,mio(i)?e:S(t-.19,.10,u)*(1-0))});
  tx(in4,esc||T.s4.me);pie4.classList.toggle('esc',!!esc);tx(es4,pun>=0?T.s4.es:T.s4.li);if(pun>=0)po(pt4,0,b4[pun]._y,1,0,1);else ve(pt4,0);pt4.style.setProperty('--p',((u*9)%3).toFixed(2));po(co4,0,Math.min(0,G.mb-y-hu*2))}
 /* cuatro tajos: cada plano corta al anterior por un lado distinto */V4.forEach((v,i)=>{const k=A.w3+i*A.wd;if(!v.v.on)return;const t=X(k,.24,u),r=1-t;if(i===0)tapa(v.v.e,0,0,r*H,0);else if(i===1)tapa(v.v.e,0,r*W,0,0);else if(i===2)tapa(v.v.e,r*H,0,0,0);else tapa(v.v.e,0,0,0,r*W);const g=r*.35;po(v.v.d,i===1?-g*W*.5:i===3?g*W*.5:0,i===0?-g*H*.5:i===2?g*H*.5:0,1.12-.08*S(k,.7,u),0,1);meLin(v.w,lim((u-k-.10)/.20),0);po(v.w,x,yb-v.h,1,0,1)});
 if(v5.on){const t=X(A.w4,.46,u),r=1-t;tapa(v5.e,r*H/2,r*W/2,r*H/2,r*W/2);po(v5.d,0,0,1.14-.09*S(A.w4,1.6,u),0,1);ve(so5,S(A.w4+.2,.2,u));dice(t45,u,A.w4+.34,A.h-.04,x,yb-t45.a)}}
pinta.push(p4);
Q.guion.push(U=>[/* la conversación va a paso constante: se lee, no se persigue */U([A.q+.52,1.6],[A.c0+3.5*A.cd,7.6,0]),U([A.c0+6.6*A.cd,5.2,0]),U([A.c9+.16,5.6,0],[A.w3-.04,2.2]),U(...[0,1,2,3].flatMap(i=>[[A.w3+i*A.wd+.30,.75,.2],[A.w3+(i+1)*A.wd-.02,.95,.2]])),U([A.w4+.70,1.6],[A.h-.08,2.4])]);
