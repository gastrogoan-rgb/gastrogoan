/* LA APP DE VERDAD, GUIADA DESDE LA WEB (kit2.js). Aquí no se dibuja nada nuevo: se prepara cada momento del día con las funciones de la app y se dice qué botón toca.
   WEB.ir(n)  deja el momento n como recién llegado (se puede ir adelante y atrás) · WEB.boton(n,k) el elemento que hay que tocar · WEB.zona(n,k) lo que enseña la cámara */
window.WEB=(()=>{
 const el=s=>document.querySelector(s),ve=e=>e&&e.offsetWidth?e:null,por=(q,re)=>[...document.querySelectorAll(q)].find(e=>e.offsetWidth&&re.test(e.innerText.trim()));
 const mesa=()=>DB.tables.find(t=>t.name==='4'),ped=()=>DB.tpvOrders.find(o=>o.id===9777),rec=n=>DB.recipes.find(r=>r.name===n),pan=()=>DB.ingredients.find(i=>/^Pan brioche/.test(i.name));
 let F=null;const copia=o=>JSON.parse(JSON.stringify(o)),K=['stock','tpvOrders','reservations','purchaseOrders','tables','elaboraciones'];
 const guarda=()=>{F={v:DB.sales.length};for(const k of K)F[k]=copia(DB[k])},vuelve=()=>{orderModalSupplier='';orderModalLines=[];orderFiltro=orderLetra='';for(const k of K)DB[k]=copia(F[k]);DB.sales.length=F.v;try{closeModal()}catch(e){}window.scrollTo(0,0);const c=el('#content');if(c)c.scrollTop=0};
 const abre=(items=[],mas={})=>{const o={id:9777,tableId:mesa().id,tipo:'mesa',pax:2,status:'abierta',cerrada:false,clienteNombre:'',camareroId:(DB.employees.find(e=>e.area==='sala')||{}).id||null,createdAt:new Date(Date.now()-6e4).toISOString(),tandas:[],items,...mas};DB.tpvOrders=DB.tpvOrders.filter(x=>x.tableId!==o.tableId);DB.tpvOrders.push(o);return o};
 const plato=(n,q,estado)=>{const r=rec(n);return{lineId:Date.now()+Math.random(),platoId:null,recipeId:r.id,name:n,price:r.price,qty:q,tanda:'Hamburguesas',notas:'',vale:1,estado,enviadoAt:new Date().toISOString(),marchada:1,ivaPct:10,costeUnitario:recipeCost(r)}};
 const M=[
 /* 0 · falta pan */{ir(){DB.stock[pan().id]={...DB.stock[pan().id],qty:34};navigate('pedidos',true);setPedidosTab('crear');selectOrderSupplier(pan().supplier)},
  b:[()=>por('#view-pedidos button',/^(Sugerir|Suggerir|Suggest)/i)],z:[()=>el(`.pc-art[data-ing="${pan().id}"]`)||por('#view-pedidos button',/^(Sugerir|Suggerir|Suggest)/i).closest('.card,section,div')]},
 /* 1 · el precio de un plato */{ir(){navigate('escandallo',true);openEscandalloRecipe(rec('GG Classic').id)},b:[],z:[()=>el('#es-k-pvp').closest('.es-card')||el('#es-k-pvp')]},
 /* 2 · una reserva */{ir(){navigate('reservas',true)},b:[],z:[()=>el('#view-reservas')]},
 /* 3 · tomar nota */{ir(){abre();navigate('tpv',true)},b:[()=>por('.tp-mesa',/^4\b/),()=>por('.modal-overlay button',/^(Hamburguesas)/i),()=>por('.modal-overlay button,.modal-overlay [onclick]',/^(×\d+\s*)?GG Classic/),()=>por('.modal-overlay button,.modal-overlay [onclick]',/^(×\d+\s*)?GG Classic/)],z:[()=>el('#tpv-mesas-section'),()=>el('.modal'),()=>el('.modal'),()=>el('.modal')]},
 /* 4 · cocina */{ir(){abre([plato('GG Classic',2,'cocina')],{recibidoEnCocinaAt:new Date().toISOString()});navigate('comandascocina',true)},b:[0,0].map(()=>()=>{const t=el('.kt[data-orden="9777"]');return t&&ve(t.querySelector('.kt-cn'))}),z:[()=>el('.kt[data-orden="9777"]')]},
 /* 5 · cobrar */{ir(){abre([plato('GG Classic',2,'entregado')]);navigate('tpv',true);openPaymentModal(9777)},b:[()=>por('.modal-overlay button',/^(Confirmar cobro|Cobrar|Charge|Confirm)/i)],z:[()=>el('.modal')]},
 /* 6 · cerrar el día */{ir(){navigate('dashboard',true)},b:[],z:[()=>el('#view-dashboard')]}];
 return{M,guarda,vuelve,ir(n){vuelve();M[n].ir()},boton:(n,k)=>ve(M[n].b[k]&&M[n].b[k]()),zona:(n,k)=>{const z=M[n].z;return(z[Math.min(k,z.length-1)]||(()=>null))()}}})();
