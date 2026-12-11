import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { DATA } from './data.js';
import * as MD from './modelos.js';
import * as T from './texturas.js';

const A = window.GG_ASSETS;
gsap.ticker.lagSmoothing(0);
const $ = id => document.getElementById(id);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movilIni = innerWidth < 760 || matchMedia('(pointer:coarse)').matches;

/* ---------- Render y escena ---------- */
const canvas = $('c3');
const ren = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, movilIni ? 1.5 : 2));
ren.outputColorSpace = THREE.SRGBColorSpace;
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const FONDO = new THREE.Color(0xebe5d9);
scene.background = FONDO; scene.fog = new THREE.Fog(FONDO, 24, 60);
const pm = new THREE.PMREMGenerator(ren);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;

const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 200);

/* luz de estudio: clave cálida con sombras suaves, relleno de cielo/suelo, contraluz frío y un foco sobre el núcleo */
scene.add(new THREE.HemisphereLight(0xfff6e8, 0xb8ab92, .75));
const clave = new THREE.DirectionalLight(0xfff0dc, 2.4); clave.position.set(-7, 13, 9); clave.castShadow = true;
clave.shadow.mapSize.set(movilIni ? 1024 : 2048, movilIni ? 1024 : 2048);
Object.assign(clave.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 40 });
clave.shadow.bias = -.0004; clave.shadow.normalBias = .03; clave.shadow.radius = 4; scene.add(clave);
const contra = new THREE.DirectionalLight(0xdce6ff, .9); contra.position.set(8, 6, -10); scene.add(contra);
const foco = new THREE.SpotLight(0xffe2b8, 40, 18, .55, .6, 1.6); foco.position.set(0, 9, 2); foco.target.position.set(0, 0, 0); scene.add(foco, foco.target);

const SUELO_Y = -2.1;
const suelo = new THREE.Mesh(new THREE.CircleGeometry(60, 96), new THREE.MeshStandardMaterial({ map: T.suelo(), roughness: .96, metalness: 0 }));
suelo.rotation.x = -Math.PI / 2; suelo.position.y = SUELO_Y; suelo.receiveShadow = true; scene.add(suelo);

/* ---------- Postproducción ---------- */
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
const comp = new EffectComposer(ren, rt);
comp.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .35, .45, 1.02); comp.addPass(bloom);
const GRADO = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFoco: { value: new THREE.Vector2(.5, .5) }, uDesen: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float uT;uniform vec2 uRes;uniform vec2 uFoco;uniform float uDesen;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 c=vUv-.5;float r=length(c*asp);vec2 ca=c*.0016*smoothstep(.3,1.,r);float bl=uDesen*smoothstep(.22,.6,length((vUv-uFoco)*asp))*.009+smoothstep(.62,1.15,r)*.0018;vec3 col=vec3(0.);for(int i=0;i<10;i++){float fi=float(i);float a=fi*2.39996;float rd=sqrt((fi+.5)/10.)*bl;vec2 o=vec2(cos(a),sin(a))*rd/asp;col+=vec3(texture2D(tDiffuse,vUv+o+ca).r,texture2D(tDiffuse,vUv+o).g,texture2D(tDiffuse,vUv+o-ca).b);}col/=10.;col*=mix(1.,.82,smoothstep(.35,1.1,r));col+=(h(vUv*uRes+uT)-.5)*.02;gl_FragColor=vec4(col,1.);}'
};
const grado = new ShaderPass(GRADO); comp.addPass(grado);
comp.addPass(new OutputPass());

/* calidad: en móvil o si el aparato no da la talla, se apagan los efectos caros */
let calidad = movilIni ? 0 : 2;
function aplicaCalidad() { bloom.enabled = false; clave.shadow.radius = calidad >= 2 ? 4 : 1; }
aplicaCalidad();

/* ---------- Objetos ---------- */
const fuente = 'Gambarino';
const cargaTex = url => new Promise(ok => { const l = new THREE.TextureLoader(); l.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(new THREE.Texture())); });

/* tamaño de referencia de cada objeto (su lado mayor), para que todos guarden proporción entre sí */
const TAM = { cuchillo: 3.1, app: 2.95, bandeja: 2.95, marco: 2.3, pasaporte: 2.1, libro: 2.5, bombilla: 2.6, maletin: 2.4, icono: 2.2 };
/* tres órbitas con distinta inclinación y profundidad */
const ORB = [
  { claves: ['app', 'cuchillo', 'icono'], vel: .1, inc: [.06, .03], y: .55 },
  { claves: ['bandeja', 'libro', 'pasaporte'], vel: -.07, inc: [-.05, -.05], y: 0 },
  { claves: ['marco', 'bombilla', 'maletin'], vel: .045, inc: [.1, .02], y: -.35 }
];
const objs = [], hits = [];
const tags = $('tags');
let nucleo = null, listo = false;

function normaliza(g, lado) {
  const b = new THREE.Box3().setFromObject(g), s = new THREE.Vector3(); b.getSize(s);
  const k = lado / Math.max(s.x, s.y, s.z); g.scale.multiplyScalar(k);
  const b2 = new THREE.Box3().setFromObject(g), c = new THREE.Vector3(); b2.getCenter(c); g.position.sub(c);
  const w = new THREE.Group(); w.add(g); return w;
}

const orbitas = ORB.map((o, i) => {
  const g = new THREE.Group(); g.rotation.x = o.inc[0]; g.rotation.z = o.inc[1]; g.position.y = o.y; scene.add(g);
  const curva = new THREE.EllipseCurve(0, 0, 1, 1, 0, Math.PI * 2);
  const pts = curva.getPoints(240).map(p => new THREE.Vector3(p.x, 0, p.y));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = i === 1 ? new THREE.LineDashedMaterial({ color: 0x7e7564, dashSize: .05, gapSize: .05, transparent: true, opacity: .55 }) : new THREE.LineBasicMaterial({ color: 0x8b826f, transparent: true, opacity: .45 });
  const linea = new THREE.Line(geo, mat); if (i === 1) linea.computeLineDistances(); g.add(linea);
  return { g, linea, rx: 5, rz: 2, ...o, ang: 0 };
});

/* polvo en suspensión, muy discreto */
const polvo = (() => {
  const n = movilIni ? 120 : 260, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 14; p.set([Math.cos(a) * r, (Math.random() - .2) * 6, Math.sin(a) * r * .6], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pt = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8b7d63, size: .035, transparent: true, opacity: .45, depthWrite: false })); scene.add(pt); return pt;
})();

async function construir() {
  try { await Promise.all([document.fonts.load('400 60px "Gambarino"'), document.fonts.load('400 20px "IBM Plex Mono"')]); } catch (e) { }
  const [tApp, tRet] = await Promise.all([cargaTex(A.app), cargaTex(A.retrato)]);
  const fab = {
    cuchillo: () => MD.cuchillo(), app: () => MD.tablet(tApp), bandeja: () => MD.bandeja(), marco: () => MD.marco(tRet),
    pasaporte: () => MD.pasaporte(fuente), libro: () => MD.libro(fuente), bombilla: () => MD.bombilla(), maletin: () => MD.maletin(), icono: () => MD.icono(A.contornos.icono)
  };
  nucleo = MD.nucleo(A.contornos.logoTexto, A.contornos.logoPunto); scene.add(nucleo);
  ORB.forEach((o, oi) => o.claves.forEach((k, j) => {
    const raiz = normaliza(fab[k](), TAM[k]);
    const piv = new THREE.Group(); piv.add(raiz); orbitas[oi].g.add(piv);
    const ph = j / o.claves.length * Math.PI * 2 + oi * .7;
    const t = document.createElement('div'); t.className = 'tg'; t.innerHTML = '<i>' + DATA[k].et.split(' · ')[0] + '</i>' + DATA[k].n; tags.appendChild(t);
    const ob = { k, raiz, piv, orb: orbitas[oi], ph, giro: (Math.random() - .5) * .4, wob: Math.random() * 6, tag: t, alto: TAM[k], hover: 0, escala: 1, sel: false };
    raiz.traverse(m => { if (m.isMesh) { m.userData.ob = ob; hits.push(m); } });
    objs.push(ob);
  }));
  scene.traverse(o => { if (o.material && 'envMapIntensity' in o.material && o.material.envMapIntensity === 1) o.material.envMapIntensity = .8; });
  tam(); listo = true; intro();
}

/* ---------- Composición según la pantalla ---------- */
let vert = false, dist = 22, elev = .42;
function tam() {
  const w = innerWidth, h = innerHeight; vert = w / h < .9;
  ren.setSize(w, h, false); comp.setSize(w, h);
  bloom.setSize(w, h); grado.uniforms.uRes.value.set(w, h);
  cam.aspect = w / h; cam.fov = vert ? 44 : 30; cam.updateProjectionMatrix();
  dist = vert ? 23 : 21; elev = vert ? .78 : .34;
  const halfW = dist * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
  const ext = vert ? halfW * .74 : halfW - 1.9;
  const ks = vert ? [.42, .7, 1] : [.53, .77, 1];
  orbitas.forEach((o, i) => { o.rx = ext * ks[i]; o.rz = vert ? o.rx * (1.35 + i * .22) : Math.min(o.rx * .5, 7.5); o.linea.scale.set(o.rx, 1, o.rz); });
  if (nucleo) nucleo.scale.setScalar(vert ? .62 : 1);
  objs.forEach(o => { o.escalaBase = vert ? .82 : 1; });
}
addEventListener('resize', tam);

/* ---------- Interacción ---------- */
const raton = new THREE.Vector2(9, 9), suave = new THREE.Vector2(), rc = new THREE.Raycaster();
let hov = null, arrastra = false, mv = 0, px0 = 0, giro = 0, vgiro = 0, sel = null, interactuo = false, filtro = 'todo';
const cur = $('cur'), hint = $('hint');
function tocaHint() { if (!interactuo) { interactuo = true; hint.classList.remove('on'); } }
function bajo(e) {
  raton.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); rc.setFromCamera(raton, cam);
  const h = rc.intersectObjects(hits, false); return h.length ? h[0].object.userData.ob : null;
}
const esc = $('escena');
esc.addEventListener('pointerdown', e => { arrastra = true; mv = 0; px0 = e.clientX; vgiro = 0; esc.classList.add('agarrado'); });
addEventListener('pointermove', e => {
  suave.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5);
  cur.style.transform = 'translate(' + (e.clientX + 18) + 'px,' + (e.clientY + 18) + 'px)';
  if (arrastra) { const dx = e.clientX - px0; px0 = e.clientX; mv += Math.abs(dx); giro += dx * .005; vgiro = dx * .005 * 60 * .5; if (mv > 6) tocaHint(); return; }
  if (!listo || sel) return; const h = bajo(e);
  if (h !== hov) { hov = h; esc.style.cursor = h ? 'pointer' : 'grab'; cur.classList.toggle('on', !!h); if (h) cur.textContent = 'Ver ' + DATA[h.k].n.toLowerCase(); }
});
addEventListener('pointerup', e => { if (!arrastra) return; arrastra = false; esc.classList.remove('agarrado'); if (mv < 6 && listo && !sel) { const h = bajo(e); if (h) { tocaHint(); selecciona(h); } } });

/* seleccionar: el objeto sale de su órbita y se acerca a la cámara; el resto se desenfoca */
const vtmp = new THREE.Vector3(), qtmp = new THREE.Quaternion(), fueraSel = { v: 0 };
function selecciona(o) {
  sel = o; o.sel = true; hov = null; cur.classList.remove('on');
  scene.attach(o.piv);
  const destino = new THREE.Vector3(vert ? 0 : 2.7, vert ? 1.4 : .1, -(8.5 + o.alto * 1.25)).applyMatrix4(cam.matrixWorld);
  const qd = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.05, -.35, 0)));
  const est = { t: 0 }, p0 = o.piv.position.clone(), q0 = o.piv.quaternion.clone(), s0 = o.piv.scale.x;
  gsap.to(est, { t: 1, duration: reducido ? .01 : 1.1, ease: 'power3.inOut', onUpdate: () => { o.piv.position.lerpVectors(p0, destino, est.t); o.piv.quaternion.slerpQuaternions(q0, qd, est.t); o.piv.scale.setScalar(s0 + (1.35 - s0) * est.t); } });
  const fp = destino.clone().project(cam); grado.uniforms.uFoco.value.set(fp.x * .5 + .5, fp.y * .5 + .5);
  gsap.to(grado.uniforms.uDesen, { value: 1, duration: 1 });
  gsap.to(fueraSel, { v: 1, duration: .8 });
  setTimeout(() => abre(o.k), reducido ? 0 : 500);
}
function deselecciona() {
  const o = sel; if (!o) return; sel = null;
  const est = { t: 0 }, p0 = o.piv.position.clone(), q0 = o.piv.quaternion.clone(), s0 = o.piv.scale.x;
  o.orb.g.attach(o.piv);
  const pl = o.piv.position.clone(), ql = o.piv.quaternion.clone(), sl = o.piv.scale.x;
  const pd = posOrbita(o), qd = new THREE.Quaternion();
  gsap.to(est, { t: 1, duration: reducido ? .01 : .9, ease: 'power3.inOut', onUpdate: () => { o.piv.position.lerpVectors(pl, pd, est.t); o.piv.quaternion.slerpQuaternions(ql, qd, est.t); o.piv.scale.setScalar(sl + (1 - sl) * est.t); }, onComplete: () => { o.sel = false; } });
  gsap.to(grado.uniforms.uDesen, { value: 0, duration: .8 }); gsap.to(fueraSel, { v: 0, duration: .8 });
}
function posOrbita(o) { const a = o.ph + o.orb.ang + giro; return new THREE.Vector3(Math.cos(a) * o.orb.rx, Math.sin(a * 2 + o.wob) * .18, Math.sin(a) * o.orb.rz); }

/* ---------- Entrada ---------- */
function intro() {
  if (reducido) { setTimeout(() => hint.classList.add('on'), 400); return; }
  objs.forEach((o, i) => { o.raiz.scale.setScalar(.001); gsap.to(o.raiz.scale, { x: 1, y: 1, z: 1, duration: 1.1, delay: .25 + i * .07, ease: 'back.out(1.6)' }); });
  nucleo.scale.multiplyScalar(.6); gsap.to(nucleo.scale, { x: vert ? .62 : 1, y: vert ? .62 : 1, z: vert ? .62 : 1, duration: 1.2, ease: 'power3.out' });
  introD.v = 1; gsap.to(introD, { v: 0, duration: 1.5, ease: 'power3.out' });
  setTimeout(() => { if (!interactuo) hint.classList.add('on'); }, 1700); setTimeout(tocaHint, 12000);
}
const introD = { v: 0 };

/* ---------- Bucle ---------- */
const reloj = new THREE.Clock(); let acum = 0, cuadros = 0, revisado = false;
function frame() {
  const dt = Math.min(.05, reloj.getDelta()), t = reloj.elapsedTime;
  if (listo) {
    if (!arrastra && !reducido) { giro += vgiro * dt; vgiro *= .93; }
    const mueve = !reducido && !sel;
    orbitas.forEach(o => { if (mueve) o.ang += o.vel * dt * (hov && hov.orb === o ? .15 : 1); });
    objs.forEach(o => {
      if (!o.sel) o.piv.position.copy(posOrbita(o));
      const objetivoH = hov === o ? 1 : 0; o.hover += (objetivoH - o.hover) * .12;
      const dim = filtro !== 'todo' && DATA[o.k].f !== filtro;
      const sb = (o.escalaBase || 1) * (dim ? .55 : 1) * (1 + o.hover * .1);
      if (!o.sel) { o.escala += (sb - o.escala) * .1; o.piv.scale.setScalar(o.escala); }
      if (!reducido) { o.raiz.rotation.y = Math.sin(t * .45 + o.wob) * .55 + o.giro * t * .3 * 0 + o.hover * .4; o.raiz.rotation.x = Math.sin(t * .33 + o.wob) * .08; o.raiz.position.y = Math.sin(t * .9 + o.wob) * .08 + o.hover * .22; }
      const fl = o.raiz.children[0].userData; if (fl && fl.flotan) fl.flotan.forEach((f, i) => { f.position.y += Math.sin(t * 1.3 + i * 2) * .0015; });
      if (fl && fl.llama) { const s = 1 + Math.sin(t * 22) * .06 + Math.sin(t * 13) * .05; fl.llama.scale.set(1, s, 1); fl.brillo.intensity = 1.1 + Math.sin(t * 17) * .2; }
    });
    if (nucleo) { const lg = nucleo.userData.logo; lg.rotation.y = reducido ? 0 : Math.sin(t * .3) * .3; nucleo.position.y = reducido ? 0 : Math.sin(t * .7) * .06; }
    polvo.rotation.y = t * .01;
    // cámara: órbita fija + paralaje suave con el ratón + entrada
    const k = 1 + introD.v * .35, px = suave.x * 1.6, py = suave.y * .8;
    cam.position.set(Math.sin(px * .08) * dist * k, Math.sin(elev) * dist * k - py, Math.cos(elev) * dist * k);
    cam.lookAt(0, vert ? -1.7 : -.2, 0);
    // etiquetas: pegadas a cada objeto, solo las de la mitad delantera y sin pisarse
    const w = innerWidth, h = innerHeight, lst = [];
    objs.forEach(o => {
      o.raiz.getWorldPosition(vtmp); vtmp.y += o.alto * .5 * o.piv.scale.x + .25;
      const z = vtmp.clone().applyMatrix4(cam.matrixWorldInverse).z; vtmp.project(cam);
      const dim = filtro !== 'todo' && DATA[o.k].f !== filtro;
      const x = (vtmp.x * .5 + .5) * w, y = (-vtmp.y * .5 + .5) * h;
      o._x = x; o._y = y; o._z = z; o._vis = !sel && !dim && !vert && introD.v < .3 && z > -dist - 1;
      o.tag.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
      if (o._vis) lst.push(o);
    });
    lst.sort((a, b) => b._z - a._z);
    const puestos = [];
    lst.forEach(o => { if (puestos.some(p => Math.abs(p._x - o._x) < 170 && Math.abs(p._y - o._y) < 34) && hov !== o) o._vis = false; else puestos.push(o); });
    objs.forEach(o => { o.tag.classList.toggle('ap', !o._vis); o.tag.classList.toggle('hov', hov === o); });
    objs.forEach(o => { if (!o.sel) { const k2 = 1 - fueraSel.v * .25; o.piv.scale.multiplyScalar(k2); } });
  }
  grado.uniforms.uT.value = reducido ? 0 : t;
  comp.render(dt);
  // revisión de rendimiento a los 2,5 s: si va lento, se quitan efectos
  if (!revisado && listo) { acum += dt; cuadros++; if (acum > 2.5) { revisado = true; const fps = cuadros / acum; if (fps < 40 && calidad > 0) { calidad--; if (fps < 26) calidad = 0; aplicaCalidad(); if (fps < 26) ren.setPixelRatio(1); tam(); } } }
  requestAnimationFrame(frame);
}

/* ---------- Panel, menú y filtros ---------- */
const panel = $('panel'), velo = $('velo'), menu = $('menu'), fil = $('fil');
function abre(k) {
  const d = DATA[k]; $('pet').textContent = d.et; $('ptit').textContent = d.t;
  $('ptxt').innerHTML = d.txt.map(t => '<p class="tx">' + t + '</p>').join(''); $('pdato').innerHTML = d.dato;
  $('pbtn').innerHTML = d.btn.map(b => '<a class="cta' + (b[2] ? ' p' : '') + '" href="' + b[1] + '" target="_blank" rel="noopener">' + b[0] + '</a>').join('');
  cierraMenu(); panel.classList.add('on'); velo.classList.add('on', 'suave'); panel.setAttribute('aria-hidden', 'false'); $('cp').focus();
}
function cierra() { panel.classList.remove('on'); velo.classList.remove('on', 'suave'); panel.setAttribute('aria-hidden', 'true'); cierraMenu(); deselecciona(); }
function cierraMenu() { menu.classList.remove('on'); menu.setAttribute('aria-hidden', 'true'); }
$('cp').onclick = cierra; velo.onclick = () => { if (panel.classList.contains('on')) cierra(); else { cierraMenu(); velo.classList.remove('on'); } };
$('cm').onclick = () => { cierraMenu(); velo.classList.remove('on'); };
function abreMenu() { menu.classList.add('on'); velo.classList.add('on'); menu.setAttribute('aria-hidden', 'false'); }
$('bmenu').onclick = $('bmenu2').onclick = abreMenu;
menu.querySelectorAll('a[data-o]').forEach(a => a.onclick = e => { e.preventDefault(); cierraMenu(); velo.classList.remove('on'); const o = objs.find(x => x.k === a.dataset.o); if (o && !sel) selecciona(o); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (panel.classList.contains('on')) cierra(); else { cierraMenu(); velo.classList.remove('on'); } } });
const alterna = () => fil.classList.toggle('on'); $('bfil').onclick = $('bfil2').onclick = alterna;
fil.querySelectorAll('button').forEach(b => b.onclick = () => { fil.querySelectorAll('button').forEach(c => c.setAttribute('aria-pressed', c === b ? 'true' : 'false')); filtro = b.dataset.f; });
$('zmas').onclick = () => { dist = Math.max(14, dist * .88); }; $('zmenos').onclick = () => { dist = Math.min(34, dist * 1.12); };

tam(); requestAnimationFrame(frame); construir();
window.__gg = { objs, cam, scene, selecciona, deselecciona, calidad: () => calidad, p: { bloom, grado }, ren };
