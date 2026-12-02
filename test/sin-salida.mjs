// Callejones sin salida del alta.
//
// El dueño se lo encontró dando de alta a un cliente: una cuenta recién
// creada aterriza en "Selecciona tu negocio" con la lista vacía y NINGUNA
// forma de volver — ni aspa, ni "atrás", ni cambiar de cuenta. Quien entraba
// con la cuenta equivocada solo podía salir recargando la página, y eso, en
// el momento de vender, es un cliente mirándote.
//
// Esta prueba recorre las pantallas por las que pasa un cliente nuevo y
// exige que TODAS tengan una salida visible y pulsable.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox'],headless:true});
const res=[];
async function caso(nombre, fn){
  try{ const d = await fn(); console.log(`✅ ${nombre}${d?'  → '+d:''}`); res.push(true); }
  catch(e){ console.log(`❌ ${nombre}\n     ⤷ ${e.message}`); res.push(false); }
}

const page = await browser.newPage();
await page.setViewport({width:1280,height:900});
const errs=[]; page.on('pageerror',e=>errs.push(e.message));
await page.goto('http://localhost:8950/index.html',{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2200));

// Una salida es un botón visible, de 44px, que lleva de vuelta a algún sitio.
const SALIDA = `(caja) => {
  const rx = /salir|volver|atr[áa]s|cancelar|negocios|cerrar|×|&times;/i;
  return [...caja.querySelectorAll('button, a')].filter(b => {
    const r = b.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) return false;
    const txt = (b.textContent||'') + ' ' + (b.title||'') + ' ' + (b.className||'');
    return rx.test(txt) || /exitToAccessScreen|exitSetupGateToLogin|hideBusinessSelectScreen|backToBusinessSelector/.test(b.getAttribute('onclick')||'');
  });
}`;

await caso('Una cuenta nueva, sin ningún negocio, puede salir', async ()=>{
  await page.evaluate((buscar)=>{
    const salidas = eval('(' + buscar + ')');
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'cuentanueva', authKey:'x', pinHash:'H2:x'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
    saveBusinessSlots([{id:'b1', name:'Mi negocio', ownerId: ggOwnerId('cuentanueva')}]);
    showBusinessSelectScreen();
  }, SALIDA);
  await new Promise(r2=>setTimeout(r2, 600));   // que termine la animación de entrada
  const r = await page.evaluate((buscar)=>{
    const salidas = eval('(' + buscar + ')');
    const caja = document.getElementById('business-select-screen') || document.body;
    const encontradas = salidas(caja).map(b => (b.textContent||'').trim().slice(0,40));
    const alto = salidas(caja).map(b => b.getBoundingClientRect().height);
    return {vacia: !ownerHasAnyBusiness(), encontradas, alto, html: salidas(caja).map(b=>{const cs=getComputedStyle(b);return {mh:cs.minHeight, h:cs.height, pt:cs.paddingTop, fs:cs.fontSize, box:cs.boxSizing, disp:cs.display, ancestro:getComputedStyle(b.parentElement).display};}),
            hayFuncion: typeof exitToAccessScreen === 'function'};
  }, SALIDA);
  assert.ok(r.vacia, 'la cuenta debe estar sin negocios para que valga la prueba');
  assert.ok(r.hayFuncion, 'debe existir la salida');
  assert.ok(r.encontradas.length > 0, 'la pantalla vacía DEBE tener una salida visible');
  assert.ok(r.alto.every(h => h >= 44), `la salida debe cumplir el objetivo táctil de 44 px: ${r.alto.join(', ')}`);
  return `salida: "${r.encontradas[0]}"`;
});

await caso('La salida devuelve de verdad a la pantalla de acceso', async ()=>{
  const r = await page.evaluate(()=>{
    exitToAccessScreen();
    const sel = document.getElementById('business-select-screen');
    const acc = document.getElementById('access-select-screen');
    return {
      selectorCerrado: !sel || sel.classList.contains('hide') || sel.offsetParent === null,
      accesoVisible: !!acc && !acc.classList.contains('hide'),
      sesionCerrada: !localStorage.getItem('gastrogoan_access_session'),
      // Salir NO puede borrar los negocios del aparato
      slots: getBusinessSlots().length,
    };
  });
  assert.ok(r.selectorCerrado, 'el selector debe cerrarse');
  assert.ok(r.accesoVisible, 'y verse la pantalla de acceso');
  assert.ok(r.sesionCerrada, 'la sesión se cierra');
  assert.equal(r.slots, 1, 'pero no se borra ningún negocio');
  return 'vuelve al acceso sin perder nada';
});

await caso('La pantalla de canjear el código tiene salida', async ()=>{
  const r = await page.evaluate((buscar)=>{
    const salidas = eval('(' + buscar + ')');
    showActivationGate();
    const g = document.getElementById('license-gate');
    const encontradas = salidas(g).map(b => ({t:(b.textContent||'').trim().slice(0,30), h:b.getBoundingClientRect().height}));
    const out = {hay: encontradas.length > 0, encontradas};
    hideActivationGate();
    return out;
  }, SALIDA);
  assert.ok(r.hay, 'el gate de licencia debe tener botón de volver');
  assert.ok(r.encontradas.every(b => b.h >= 44), `objetivo táctil: ${JSON.stringify(r.encontradas)}`);
  return `salida: "${r.encontradas[0].t}"`;
});

await caso('La nube es OBLIGATORIA: no se puede pasar sin configurarla', async ()=>{
  /* Dos puertas traseras que encontró el dueño dando de alta un negocio:
     1) "Guardar y conectar" con los campos vacíos no hacía NADA — ni guardaba
        ni avisaba —, así que parecía que el paso estaba superado.
     2) Desde el asistente: volver → selector de negocios → cerrar con el aspa
        → dentro de la app SIN nube. El aspa solo escondía la pantalla.
     Un negocio sin nube no sincroniza y sus empleados no pueden entrar desde
     otro dispositivo, y nadie se entera hasta que hace falta. */
  const r = await page.evaluate(async ()=>{
    const out = {};
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'casapaco', authKey:'x', pinHash:'H2:x'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
    delete DB.business.ownFirebase;                       // sin nube configurada
    saveBusinessSlots([{id: ACTIVE_SLOT, name:'Casa Paco', code:'AAAAAAAA', ownerId: ggOwnerId('casapaco')}]);
    localStorage.setItem(slotLicenseKey(ACTIVE_SLOT), JSON.stringify({code:'AAAAAAAA', tenantId: ggBizTenantId('AAAAAAAA')}));

    // 1) El botón con los campos vacíos tiene que AVISAR, no callarse
    let aviso = null;
    const alertReal = window.alertModal;
    window.alertModal = async (m) => { aviso = m; };
    showFirebaseSetupGate();
    // Antes de pedirla a mano, el aparato intenta recuperar la configuración de la plataforma (un instante): se espera al formulario.
    for(let i = 0; i < 80 && !document.getElementById('own-fb-apikey'); i++) await new Promise(r => setTimeout(r, 100));
    document.getElementById('own-fb-apikey').value = '';
    document.getElementById('own-fb-dburl').value = '';
    await saveOwnFirebaseConfig();
    out.avisaConVacios = !!aviso;
    out.textoAviso = String(aviso||'').slice(0,60);
    out.sigueElAsistente = !!document.getElementById('firebase-gate');
    out.noGuardoNada = !DB.business.ownFirebase;
    window.alertModal = alertReal;

    // 2) La vuelta al selector NO puede ser una puerta de salida a la app
    hideFirebaseSetupGate();
    showBusinessSelectScreen();
    const sel = document.getElementById('business-select-screen');
    const aspa = [...sel.querySelectorAll('button')].find(b => /modal-close/.test(b.className));
    out.hayAspa = !!aspa;
    if(aspa){
      aspa.click();
      // El aparato comprueba un instante en la nube si el negocio ya estaba configurado (hidratación) antes de enseñar su asistente: se le da ese instante.
      await new Promise(r => setTimeout(r, 500));
      // Vale cualquiera de los asistentes del alta: lo que NO puede pasar es
      // aterrizar en la app con pasos sin terminar.
      // «comprobando-negocio» también cuenta: el aparato mira en la nube si el negocio ya estaba configurado ANTES de enseñar su asistente y, si no
      // puede comprobarlo, se queda ahí (nunca deja pasar a la app con el alta a medias).
      out.vuelveElAsistente = ['firebase-gate','netlify-gate','license-gate','comprobando-negocio']
        .some(id => !!document.getElementById(id));
      out.cualAsistente = ['firebase-gate','netlify-gate','license-gate','comprobando-negocio']
        .find(id => !!document.getElementById(id)) || 'ninguno';
    }
    ['firebase-gate','netlify-gate','license-gate','comprobando-negocio'].forEach(id => document.getElementById(id)?.remove());
    return out;
  });
  assert.ok(r.avisaConVacios, 'con los campos vacíos tiene que decir algo, no callarse');
  assert.ok(/rellena|fill|omple/i.test(r.textoAviso), 'y pedir los dos datos: ' + r.textoAviso);
  assert.ok(r.sigueElAsistente, 'el asistente no puede desaparecer sin haber configurado nada');
  assert.ok(r.noGuardoNada, 'ni guardar una nube a medias');
  if(r.hayAspa) assert.ok(r.vuelveElAsistente,
    'cerrar el selector con el aspa no puede meter en la app con pasos del alta sin terminar (salió: ' + r.cualAsistente + ')');
  return 'avisa, no guarda nada y no deja colarse por el selector';
});

await caso('Una cuenta NUEVA aterriza en el alta, no dentro de la app vacía', async ()=>{
  /* Al entrar por primera vez sale el modal de "cambia tu PIN". Al cerrarlo
     se llamaba a continuePendingOwnerSetup(), que para una cuenta sin ningún
     negocio devuelve false —no hay paso que enseñar— y ahí NADIE enseñaba el
     selector: el cliente se quedaba dentro de la app vacía, sin que le
     pidieran el código ni la nube. Lo contó el dueño al crear su cuenta de
     prueba: "entro de golpe, sin pedir ninguna configuración". */
  const r = await page.evaluate(()=>{
    /* La situación exacta: cuenta recién creada, sin ningún negocio. Ahí
       continuePendingOwnerSetup() devuelve false —no hay paso que enseñar— y
       es justo cuando se perdía al cliente. Se simula esa respuesta en vez de
       desmontar el aparato sembrado, que es lo que de verdad importa. */
    const real = window.continuePendingOwnerSetup;
    window.continuePendingOwnerSetup = () => false;
    document.getElementById('business-select-screen')?.classList.add('hide');
    closeModal();
    reanudarAltaDelPropietario();
    const sel = document.getElementById('business-select-screen');
    const out = {selectorVisible: !!sel && !sel.classList.contains('hide'),
                 // Con algo dentro: un selector visible pero vacío sería otro
                 // callejón sin salida distinto.
                 tieneContenido: !!sel && sel.innerHTML.trim().length > 50};
    window.continuePendingOwnerSetup = real;
    return out;
  });
  assert.ok(r.selectorVisible, 'tras cerrar el aviso del PIN, una cuenta nueva se quedaba sin selector y dentro de la app');
  assert.ok(r.tieneContenido, 'el selector sale pero vacío: otro callejón sin salida');
  return 'sale el selector de negocios, no la app vacía';
});

await caso('Una licencia desactivada NO deja al cliente encerrado', async ()=>{
  /* La pantalla de "Licencia desactivada" no tenía ni un botón: el aparato se
     quedaba inservible y la única salida era borrar los datos del navegador,
     cosa que ningún hostelero sabe hacer. Y no es un caso raro — le pasa a
     quien renueva su licencia, y a quien se la anulan por error. */
  const r = await page.evaluate(()=>{
    document.getElementById('revoked-gate')?.remove();
    showRevokedGate();
    const g = document.getElementById('revoked-gate');
    const botones = [...g.querySelectorAll('button')];
    return {
      hay: botones.length,
      canjear: botones.some(b => /canjearTrasRevocacion/.test(b.getAttribute('onclick') || '')),
      salir: botones.some(b => /volverAlAccesoTrasRevocacion/.test(b.getAttribute('onclick') || '')),
      /* La que de verdad rompe el bucle: mientras el negocio anulado siga en
         el aparato, cada arranque vuelve a bloquear, se entre por donde se
         entre. Sin esto, volver al login solo daba una vuelta más. */
      quitar: botones.some(b => /quitarNegocioRevocado/.test(b.getAttribute('onclick') || '')),
      alcanzables: botones.every(b => b.getClientRects().length > 0),
    };
  });
  assert.ok(r.hay >= 3, 'la pantalla de licencia desactivada se quedó sin salidas');
  assert.ok(r.canjear, 'tiene que poder canjear otro código sin salir de la cuenta');
  assert.ok(r.salir, 'y poder entrar con otra cuenta');
  assert.ok(r.quitar, 'y poder QUITAR el negocio anulado: es lo único que rompe el bucle');
  assert.ok(r.alcanzables, 'y los botones tienen que verse de verdad');
  /* ⚠️ Y que las salidas QUITEN la capa. Es una capa que tapa todo: si se
     navega por debajo sin quitarla, el cliente pulsa y en pantalla no cambia
     nada — el mismo fallo que la pantalla tenía, otra vez. Lo cometí yo en el
     primer intento de este arreglo, y lo cazó el dueño preguntando. */
  const tapada = await page.evaluate(()=>{
    volverAlAccesoTrasRevocacion();
    return !!document.getElementById('revoked-gate');
  });
  assert.equal(tapada, false, 'la capa de revocación sigue puesta y tapa la pantalla a la que se ha ido');
  await page.evaluate(()=>document.getElementById('revoked-gate')?.remove());
  return 'canjear, volver al login y quitar el negocio';
});

await caso('La web PÚBLICA: seguir un pedido o gestionar una reserva tiene salida', async ()=>{
  /* "Seguir mi pedido" y "Gestionar mi reserva" navegan a una URL nueva
     (?track=.../?res=...) y NINGUNA de sus pantallas tenía un botón de
     vuelta a la carta: ni cargando, ni "no encontrado", ni el seguimiento
     normal, ni una reserva cancelada/completada. Un cliente que pulsaba el
     enlace se quedaba sin forma de volver salvo cerrar la pestaña.
     Página aparte y aislada: es otro archivo (reservagastrogoan.html), no
     comparte estado con la app de gestión que usa el resto de este fichero. */
  const pub = await browser.newPage();
  const errsPub = [];
  pub.on('pageerror', e => errsPub.push(e.message));
  await pub.goto('http://localhost:8950/reservagastrogoan.html', {waitUntil:'domcontentloaded'});
  // Se llama a la función de render directamente: publicId real exige negocio
  // dado de alta en Firebase, y lo único que importa aquí es la PANTALLA, no
  // el dato. renderTrackStatus(null) es justo el caso "no encontrado".
  const r = await pub.evaluate(() => {
    publicId = 'ABCD1234';
    renderTrackStatus(null);
    const enlaces = [...document.querySelectorAll('#app a, #app button')]
      .filter(el => el.getClientRects().length);
    return {hayVolver: enlaces.some(el => /volver|back|tornar/i.test(el.textContent || ''))};
  });
  assert.ok(r.hayVolver, 'la pantalla de seguimiento (pedido no encontrado) no tiene forma de volver a la carta');
  const reales2 = errsPub.filter(e => !/Failed to fetch|NetworkError/i.test(e));
  assert.deepEqual(reales2, [], reales2.join(' | '));
  await pub.close();
  return 'hay botón de volver a la carta';
});

await caso('Ningún error de JavaScript en todo el recorrido', async ()=>{
  const reales = errs.filter(e => !/Failed to fetch|NetworkError/i.test(e));
  assert.deepEqual(reales, [], reales.join(' | '));
  return 'consola limpia';
});

console.log('\n' + '═'.repeat(64));
const fallos = res.filter(x=>!x).length;
console.log(fallos ? `❌ ${fallos} de ${res.length} fallaron` : `✅ los ${res.length} casos pasaron`);
await browser.close();
process.exit(fallos ? 1 : 0);
