/* ── entrar y salir, como las demás ── */
let lV=0,lO=1,lP=0;const osc=u=>(u<A.h+.30&&!(u>A.g+.30&&u<A.w3+.12))||u>A.i+.10;
const todoP=(u,dt)=>{ti+=dt;Q.ti=ti;for(const f of pinta)f(u,dt);const o=osc(u);if(lp._o!==o){lp._o=o;secc.classList.toggle('lpo',o)}},guion=()=>{const U=(...h)=>h.map(([u,s,f])=>[u*MU,s,f]);return[...(Q.guion||[]).flatMap(f=>f(U))]};
/* tocar lleva la película al momento que toca y sigue (o se queda ahí, si se está eligiendo) */Q.salta=(u,q)=>{Peli.t=peT(u*MU);Peli.on=!q;Peli.par=!!q;if(q)lp.scrollTop=u*H*MU};
return{Q,medir,todoP,guion,carga,paso(dt){if(sec===5)carga();if(sec!==5||C<R.fin){lp.hidden=true;return false}
 if(hacia<0){if(lV<=0){lp.hidden=true;return false}lO=Math.max(0,lO-dt/.35);lp.style.opacity=lO;if(lO<=0){Q.VI.forEach(o=>{o.v.pause();o.on=false});lV=0;lO=1;lp.style.opacity='';lp.scrollTop=0;lp.hidden=true;secc.classList.remove('lpo');lp._o=null;return false}return true}
 lp.hidden=false;if(lV===0){lp.scrollTop=0;lP=0;medir();peInicia(lp,guion());lp.focus({preventScroll:true})}lV+=dt;const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);lP+=(o-lP)*k;if(Math.abs(o-lP)<.0008)lP=o;todoP(lP,dt);return true},
 re(){if(lV>0){medir();todoP(lP,0)}},ver(u){carga();Q.puesto=true;for(const x of[li,me,yo,pa])x.hidden=true;ggSec(5,R.fin);hacia=1;lp.hidden=false;lp.style.opacity='';lO=1;medir();lV=9;peInicia(lp,guion());Peli.on=false;Peli.par=true;lP=u;lp.scrollTop=u*H*MU;for(let i=0;i<3;i++)todoP(u,.02);pePaso(0)}}})();
window.ggLp=u=>lpc.ver(u);window.ggLpP=u=>lpc.todoP(u,.016);window.ggLpA=lpc.Q.A;window.ggLpM=()=>lpc.Q.cual();window.ggLpL=()=>[...document.querySelectorAll('#lp img')].every(e=>!e.getAttribute('src')||e.complete)&&document.fonts.check('40px SG');
