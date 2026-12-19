/* GastroGoan · Asesoría · la película (escenas 0 a 3)
   El scroll del navegador mueve la cámara (no se toca la rueda: solo se suaviza lo que se ve).
   Unidad de tiempo: «pantallas» de scroll (s = scrollY / alto de ventana). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const ease = t => t * t * (3 - 2 * t);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movil = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const TOTAL = 12;                       // pantallas de scroll de esta vista previa

/* ── Carga: el fogón ─────────────────────────────────────────────── */
const NLL = 24;
$('#llamas').innerHTML = Array.from({ length: NLL }, (_, i) => {
  const a = i / NLL * 360;
  return `<path class="ll" d="M0 -100 C 7 -88 7 -80 0 -72 C -7 -80 -7 -88 0 -100Z" transform="rotate(${a})"/>`;
}).join('');
const llamas = [...document.querySelectorAll('#llamas .ll')];
const verCarga = f => {
  const n = Math.round(f * NLL);
  llamas.forEach((l, i) => { l.classList.toggle('on', i < n); l.classList.toggle('c', i < n && i % 5 === 2); });
  $('#pct').textContent = Math.round(f * 100) + ' %';
};

/* ── Motor ───────────────────────────────────────────────────────── */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: !movil, powerPreference: 'high-performance' });
} catch (e) {
  $('#sinwebgl').style.display = 'grid'; $('#carga').remove();
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const escena = new THREE.Scene();
const TINTA = new THREE.Color('#1C1A17');
escena.background = TINTA.clone();
const camara = new THREE.PerspectiveCamera(movil ? 46 : 36, 1, 0.05, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.55;

function tam() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.fov = w / h < 0.8 ? 52 : (movil ? 44 : 36);
  camara.updateProjectionMatrix();
  $('#pista').style.height = (TOTAL + 1) * h + 'px';
}
addEventListener('resize', tam); tam();

/* ── Texturas dibujadas (sin descargas) ──────────────────────────── */
function lienzo(w, h, dibuja, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibuja(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  return t;
}
const ruido = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); } };
const texMadera = lienzo(512, 512, (x, w, h) => {
  const tonos = ['#9c7451', '#a47b55', '#93694a', '#aa8259', '#8f6646'];
  for (let i = 0; i < 8; i++) {
    const y = i * h / 8; x.fillStyle = tonos[i % tonos.length]; x.fillRect(0, y, w, h / 8);
    const off = (i * 197) % w; x.fillStyle = 'rgba(40,25,12,.35)'; x.fillRect(off, y, 2, h / 8);
    for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(60,35,18,.12)'; x.beginPath(); const yy = y + 6 + Math.random() * (h / 8 - 12); x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + 4, w * .6, yy - 4, w, yy + 2); x.stroke(); }
    x.fillStyle = 'rgba(30,18,8,.45)'; x.fillRect(0, y, w, 1.5);
  }
}, [4, 3]);
const texBaldosa = lienzo(256, 256, (x, w, h) => {
  x.fillStyle = '#8d8a86'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#9a9692' : '#a3a09b'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  ruido(x, w, h, 900, .08);
}, [10, 6]);
const texAzulejo = lienzo(256, 256, (x, w, h) => {
  x.fillStyle = '#cfcac2'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const o = r % 2 ? 32 : 0; x.fillStyle = '#f2efe9'; x.fillRect(c * 64 + o + 2, r * 32 + 2, 60, 28); }
}, [6, 3]);
const texPiedra = lienzo(256, 256, (x, w, h) => {
  x.fillStyle = '#bdb5a8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#c9c1b4' : '#c3bbae'; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
  ruido(x, w, h, 1400, .07);
}, [8, 2]);

/* ── Materiales ──────────────────────────────────────────────────── */
const M = {
  acero: new THREE.MeshStandardMaterial({ color: '#cfd3d6', metalness: .92, roughness: .28 }),
  aceroOsc: new THREE.MeshStandardMaterial({ color: '#5d6267', metalness: .85, roughness: .42 }),
  pared: new THREE.MeshStandardMaterial({ color: '#ECE5D8', roughness: .92 }),
  remate: new THREE.MeshStandardMaterial({ color: '#36332f', roughness: .8 }),
  madera: new THREE.MeshStandardMaterial({ map: texMadera, roughness: .62 }),
  baldosa: new THREE.MeshStandardMaterial({ map: texBaldosa, roughness: .55 }),
  azulejo: new THREE.MeshStandardMaterial({ map: texAzulejo, roughness: .3 }),
  piedra: new THREE.MeshStandardMaterial({ map: texPiedra, roughness: .85 }),
  cuero: new THREE.MeshStandardMaterial({ color: '#8a4127', roughness: .5 }),
  nogal: new THREE.MeshStandardMaterial({ color: '#5b3a24', roughness: .55 }),
  mostrador: new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: .35 }),
  cristal: new THREE.MeshStandardMaterial({ color: '#d8e6e8', transparent: true, opacity: .16, roughness: .05, metalness: .1, depthWrite: false }),
  marco: new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: .5, metalness: .4 }),
  puerta: new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: .5 }),
};

const rest = new THREE.Group(); escena.add(rest);      // el restaurante
const caja = (w, h, d, mat, x, y, z, g = rest, sombra = true) => {
  const metal = mat === M.acero || mat === M.aceroOsc;
  const geo = metal ? new RoundedBoxGeometry(w, h, d, 3, Math.min(.025, w / 4, h / 4, d / 4)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y + h / 2, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m;
};
const suelo = (w, d, mat, x, z, y = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; rest.add(m); return m;
};
/* pared con remate oscuro arriba (como en la maqueta de referencia) y huecos opcionales */
function pared(x1, z1, x2, z2, h = 2.4, huecos = [], mat = M.pared) {
  const largo = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), e = .14;
  const g = new THREE.Group(); g.position.set(x1, 0, z1); g.rotation.y = -ang; rest.add(g);
  const tramos = []; let a = 0;
  [...huecos].sort((p, q) => p[0] - q[0]).forEach(([d0, d1, y0 = 0, y1 = 2.1]) => {
    if (d0 > a) tramos.push([a, d0, 0, h]);
    if (y0 > 0) tramos.push([d0, d1, 0, y0]);
    if (y1 < h) tramos.push([d0, d1, y1, h]);
    a = d1;
  });
  if (a < largo) tramos.push([a, largo, 0, h]);
  tramos.forEach(([d0, d1, y0, y1]) => {
    const m = caja(d1 - d0, y1 - y0, e, mat, (d0 + d1) / 2, y0, 0, g);
    if (y1 === h) caja(d1 - d0, .04, e + .02, M.remate, (d0 + d1) / 2, h, 0, g, false);
  });
  return g;
}

/* ── Planta del restaurante (metros). z negativo = fondo ─────────── */
// suelos
suelo(16, 6.2, M.madera, 0, 0.9);               // sala
suelo(6, 3.5, M.baldosa, 0, -3.75, .002);       // cocina
suelo(5, 3, M.madera, -5.5, -4, .001);          // reservado
suelo(5, 3, M.madera, 5.5, -4, .001);           // oficina
suelo(18, 2.8, M.piedra, 0, 5.4, -.01);         // terraza
const base = new THREE.Mesh(new THREE.BoxGeometry(18.4, .3, 12.8), new THREE.MeshStandardMaterial({ color: '#d9d2c5', roughness: .9 }));
base.position.set(0, -.16, .6); base.receiveShadow = true; rest.add(base);
// muros exteriores
pared(-8, -5.5, 8, -5.5);
pared(-8, 4, -8, -5.5);
pared(8, -5.5, 8, 4);
// cocina: laterales, pase al frente y puerta a la oficina (lado derecho)
pared(-3, -2, -3, -5.5);
pared(3, -5.5, 3, -2, 2.4, [[1.5, 2.4]]);       // puerta de la oficina: z −4 a −3.1
pared(-3, -2, 3, -2, 2.4, [[2, 4, 1.1, 2.4]]);   // ventana del pase
pared(-8, -2.5, -3, -2.5, 2.4, [[2.9, 3.8]]);   // reservado
pared(3, -2.5, 8, -2.5, 2.4, [[3.9, 4.8]]);     // oficina hacia la sala
// fachada de cristal con puerta
for (let x = -8; x < 8; x += 1.6) {
  if (x > -1.2 && x < 1) continue;
  const v = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, .03), M.cristal); v.position.set(x + .8, 1.1, 4); rest.add(v);
  caja(.06, 2.2, .08, M.marco, x, 0, 4);
}
caja(16, .06, .1, M.marco, 0, 2.2, 4); caja(16, .3, .14, M.remate, 0, 0, 4);

/* cocina: encimeras de acero, fogones, campana, isla y pase */
caja(5.6, .9, .7, M.acero, 0, 0, -5.1);
const fogones = caja(1.8, .88, .78, M.acero, -1.2, 0, -5.06);
caja(1.7, .04, .7, new THREE.MeshStandardMaterial({ color: '#222326', metalness: .6, roughness: .5 }), -1.2, .88, -5.06);
[-1.7, -.7].forEach(x => [-5.2, -4.85].forEach(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(.1, .008, 6, 24), M.aceroOsc); r.rotation.x = Math.PI / 2; r.position.set(x, .935, z); rest.add(r); }));
caja(2.1, .45, .95, M.acero, -1.2, 1.95, -5.0);                 // campana
caja(5.6, 1.4, .02, M.azulejo, 0, .9, -5.42, rest, false);      // azulejo
caja(2.8, .9, .8, M.acero, .2, 0, -3.5);                         // isla
caja(2, 1.1, .5, M.acero, 0, 0, -2);                             // mostrador del pase
caja(2, .03, .03, M.aceroOsc, 0, 1.95, -2.1);                    // riel de comandas
caja(.6, .9, .6, M.aceroOsc, -2.6, 0, -2.6);                     // nevera baja
caja(.7, 1.9, .7, M.acero, 2.55, 0, -5.05);                      // armario frío
// llamas de los fogones
const llamasGL = [];
const matLlama = new THREE.MeshBasicMaterial({ color: '#6f9cff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
[[-1.7, -5.2], [-1.7, -4.85], [-.7, -5.2], [-.7, -4.85]].forEach(([x, z]) => {
  for (let k = 0; k < 8; k++) {
    const l = new THREE.Mesh(new THREE.ConeGeometry(.018, .07, 6), matLlama);
    const a = k / 8 * Math.PI * 2; l.position.set(x + Math.cos(a) * .08, .96, z + Math.sin(a) * .08);
    rest.add(l); llamasGL.push(l);
  }
});
const luzFuego = new THREE.PointLight('#ffb36b', 0, 4, 2); luzFuego.position.set(-1.2, 1.3, -4.6); rest.add(luzFuego);
// comandas en el riel
const ticketMini = lienzo(64, 128, (x, w, h) => { x.fillStyle = '#f3efe6'; x.fillRect(0, 0, w, h); x.fillStyle = '#6f6a63'; for (let i = 0; i < 9; i++) x.fillRect(8, 14 + i * 12, 20 + Math.random() * 30, 4); });
for (let i = 0; i < 4; i++) {
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.1, .2), new THREE.MeshStandardMaterial({ map: ticketMini, side: THREE.DoubleSide, roughness: .9 }));
  t.position.set(-.6 + i * .38, 1.84, -2.13); t.rotation.z = (Math.random() - .5) * .12; rest.add(t);
}
// puerta de la oficina, abierta
const hoja = caja(.05, 2.05, .9, M.puerta, 0, 0, 0, new THREE.Group());
const bisagra = new THREE.Group(); bisagra.position.set(3.07, 0, -4); bisagra.add(hoja); hoja.position.set(0, 1.025, .45); bisagra.rotation.y = -1.25; rest.add(bisagra);
const dibujaCartel = (x, w, h) => { x.fillStyle = '#1C1A17'; x.fillRect(0, 0, w, h); x.fillStyle = '#FAF8F4'; x.font = '600 30px "Schibsted Grotesk",sans-serif'; x.textAlign = 'center'; x.fillText('OFICINA', w / 2, 43); };
const cartel = lienzo(256, 64, dibujaCartel);
const placa = new THREE.Mesh(new THREE.PlaneGeometry(.42, .105), new THREE.MeshBasicMaterial({ map: cartel }));
placa.position.set(2.92, 2.22, -3.55); placa.rotation.y = -Math.PI / 2; rest.add(placa);

/* sala: banco corrido, barra */
caja(.55, .45, 5, M.cuero, -7.6, 0, 1); caja(.18, .95, 5, M.cuero, -7.85, 0, 1);
caja(.6, 1.1, 4.8, M.nogal, 6.4, 0, .9); caja(.8, .05, 4.9, M.mostrador, 6.4, 1.1, .9);
caja(.45, 2, 4.6, M.nogal, 7.65, 0, .9);                         // botellero
const botellas = new THREE.MeshStandardMaterial({ color: '#2f4a36', roughness: .2, metalness: .1 });
for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .3, 8), botellas); b.position.set(7.45, 2.15, -1.1 + i * .3); rest.add(b); }

/* oficina */
caja(5, .02, .02, M.remate, 5.5, 0, -5.42, rest, false);

/* ── Escena 1: el ticket en la oscuridad ─────────────────────────── */
const gancho = new THREE.Group(); escena.add(gancho);
const dibujaTicket = (x, w, h) => {
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#2a2723'; x.textAlign = 'center';
  x.font = '600 34px "IBM Plex Mono",monospace'; x.fillText('TU RESTAURANTE', w / 2, 92);
  x.font = '400 24px "IBM Plex Mono",monospace'; x.fillText('Sábado · 22:41 · Mesa 7 · 4 pax', w / 2, 138);
  x.fillText('- - - - - - - - - - - - - - - - - - -', w / 2, 182);
  x.textAlign = 'left';
  const L = [['4  Menú degustación', '152,00'], ['2  Ribera crianza', '48,00'], ['1  Agua 1 l', '3,50'], ['4  Café', '7,20'], ['2  Postre fuera de carta', '14,00']];
  L.forEach(([a, b], i) => { x.fillText(a, 44, 236 + i * 46); x.textAlign = 'right'; x.fillText(b, w - 44, 236 + i * 46); x.textAlign = 'left'; });
  x.textAlign = 'center'; x.fillText('- - - - - - - - - - - - - - - - - - -', w / 2, 488);
  x.font = '600 38px "IBM Plex Mono",monospace'; x.textAlign = 'left'; x.fillText('TOTAL', 44, 548); x.textAlign = 'right'; x.fillText('224,70 €', w - 44, 548);
  x.font = '400 22px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.fillText('Gracias por su visita', w / 2, 612);
  x.save(); x.translate(w / 2, 790); x.rotate(-.05); x.fillStyle = '#b3261e'; x.font = '600 58px Caveat,cursive';
  x.fillText('Lo que te queda', 0, 0); x.fillText('de verdad: casi nada.', 0, 64); x.restore();
  x.strokeStyle = '#b3261e'; x.lineWidth = 5; x.beginPath(); x.moveTo(300, 560); x.quadraticCurveTo(360, 640, 330, 718); x.stroke();
  x.fillStyle = '#ddd6c8'; for (let i = 0; i < w; i += 16) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + 8, h - 12); x.lineTo(i + 16, h); x.fill(); }
};
const texTicket = lienzo(512, 1152, (x, w, h) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); });
const redibuja = (tex, fn) => { const c = tex.image, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); fn(x, c.width, c.height); tex.needsUpdate = true; };
const ticket = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.4, 1, 24), new THREE.MeshStandardMaterial({ map: texTicket, roughness: .85, side: THREE.DoubleSide }));
{ // el papel no es plano: un rizo suave
  const p = ticket.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.sin((y + .7) * 2.2) * .03 + (y < -.5 ? (y + .5) * (y + .5) * .4 : 0)); }
  ticket.geometry.computeVertexNormals();
}
ticket.castShadow = true; gancho.add(ticket);
const foco = new THREE.SpotLight('#fff1dc', 60, 12, .42, .55, 1.6); foco.position.set(.4, 5.5, 2.2); foco.target = ticket; foco.castShadow = true; gancho.add(foco);
const sueloGancho = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: .95 }));
sueloGancho.rotation.x = -Math.PI / 2; sueloGancho.position.y = -.4; sueloGancho.receiveShadow = true; gancho.add(sueloGancho);
gancho.position.set(0, 40, 0);   // lejos del restaurante: cada escena en su sitio

/* ── Luces del restaurante ───────────────────────────────────────── */
const hemi = new THREE.HemisphereLight('#fff6e8', '#3b332b', .55); escena.add(hemi);
const sol = new THREE.DirectionalLight('#fff3e0', 2.1);
sol.position.set(-7, 16, 9); sol.castShadow = true;
sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
sol.shadow.bias = -.0004; sol.shadow.normalBias = .02;
escena.add(sol);
const calida = new THREE.PointLight('#ffd7a3', 0, 7, 1.6); calida.position.set(5.6, 2.3, -3.6); rest.add(calida); // lámpara de la oficina

/* ── Modelos 3D (Poly Haven, CC0) ────────────────────────────────── */
const gestor = new THREE.LoadingManager();
let cargado = 0;
gestor.onProgress = (u, a, t) => { cargado = a / t; verCarga(cargado * .95); };
const cargador = new GLTFLoader(gestor); cargador.setMeshoptDecoder(MeshoptDecoder);
const NOMBRES = ['round_wooden_table_01', 'dining_chair_02', 'bar_chair_round_01', 'potted_plant_01', 'dining_table', 'brass_pot_01', 'pot_enamel_01', 'brass_pan_01', 'wooden_cutting_board', 'lemon', 'yellow_onion', 'wooden_spoon', 'hanging_industrial_lamp', 'metal_office_desk', 'classic_laptop', 'clipboard', 'pocket_watch', 'seadogs_compass'];
const modelos = {};
const promesas = NOMBRES.map(n => cargador.loadAsync('models/' + n + '.glb').then(g => { modelos[n] = g.scene; }));

function poner(n, x, y, z, { h, s, ry = 0, rx = 0, rz = 0, g = rest } = {}) {
  const m = modelos[n].clone(true);
  m.rotation.set(rx, ry, rz);
  if (h || s) { const b = new THREE.Box3().setFromObject(m); m.scale.setScalar(s || h / (b.max.y - b.min.y)); }
  const b = new THREE.Box3().setFromObject(m);
  m.position.set(x, y - b.min.y, z);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.add(m); return m;
}
const ORIENT_SILLA = Math.PI;   // la silla de Poly Haven mira hacia −z
function mesaConSillas(x, z, n = 2) {
  poner('round_wooden_table_01', x, 0, z, { h: .76 });
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + .6, cx = x + Math.sin(a) * .82, cz = z + Math.cos(a) * .82;
    poner('dining_chair_02', cx, 0, cz, { h: .95, ry: Math.atan2(x - cx, z - cz) + ORIENT_SILLA });
  }
}

/* ── Escena 3: la oficina (pósits y la cuenta del mes) ───────────── */
const posits = [];
function papel(w, h, dibuja, ancho, alto) {
  const t = lienzo(w, h, dibuja); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }));
}
function crearOficina() {
  // cuenta del mes (cifras de ejemplo)
  const cuenta = papel(512, 704, (x, w, h) => {
    x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2723';
    x.font = '600 34px "Schibsted Grotesk",sans-serif'; x.fillText('Cuenta del mes', 40, 70);
    x.font = '400 22px "IBM Plex Mono",monospace'; x.fillStyle = '#6f6a63'; x.fillText('Diciembre', 40, 104);
    const F = [['Ventas', '38.420 €'], ['Compras', '−13.870 €'], ['Personal', '−14.990 €'], ['Alquiler', '−3.600 €'], ['Suministros', '−2.430 €'], ['Otros gastos', '−4.770 €']];
    x.font = '400 26px "IBM Plex Mono",monospace'; x.fillStyle = '#2a2723';
    F.forEach(([a, b], i) => { x.textAlign = 'left'; x.fillText(a, 40, 176 + i * 52); x.textAlign = 'right'; x.fillText(b, w - 40, 176 + i * 52); });
    x.fillRect(40, 500, w - 80, 2);
    x.font = '600 32px "IBM Plex Mono",monospace'; x.textAlign = 'left'; x.fillText('Resultado', 40, 556); x.textAlign = 'right'; x.fillStyle = '#b3261e'; x.fillText('−1.240 €', w - 40, 556);
    x.save(); x.strokeStyle = '#b3261e'; x.lineWidth = 4; x.beginPath(); x.ellipse(w - 132, 546, 116, 40, -.04, 0, Math.PI * 2); x.stroke(); x.restore();
    x.font = '400 17px "IBM Plex Mono",monospace'; x.fillStyle = '#9a948b'; x.textAlign = 'left'; x.fillText('Cifras de ejemplo', 40, h - 30);
  }, .36, .495);
  cuenta.rotation.set(-Math.PI / 2, 0, .06); cuenta.position.set(5.55, .795, -4.12); cuenta.receiveShadow = true; rest.add(cuenta);
  // pósits en la pared del fondo
  const P = [
    ['Javi de baja\notra vez', '#F5D76E', 4.95, 1.72, -.08],
    ['Reseña ★★\n«tardaron 40 min»', '#F2A7A0', 5.55, 1.86, .06],
    ['El proveedor\nsube un 8 %', '#A8D8B9', 6.18, 1.66, -.05],
    ['Alquiler:\ndía 1', '#F5D76E', 5.2, 1.28, .07],
    ['¿Quién cubre\nel domingo?', '#BFD7F0', 5.88, 1.24, -.06],
    ['IVA del\ntrimestre', '#F2A7A0', 6.55, 1.98, .05],
  ];
  P.forEach(([txt, color, x, y, r], i) => {
    const m = papel(256, 256, (c, w, h) => {
      c.fillStyle = color; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, 0, w, 28);
      c.fillStyle = '#26221d'; c.font = '600 46px Caveat,cursive'; c.textAlign = 'center';
      txt.split('\n').forEach((l, k, a) => c.fillText(l, w / 2, h / 2 + 12 + (k - (a.length - 1) / 2) * 50));
    }, .26, .26);
    m.position.set(x, y, -5.4); m.rotation.z = r; m.scale.setScalar(.001); rest.add(m);
    posits.push({ m, r, i });
  });
}

/* ── Montaje cuando todo ha cargado ──────────────────────────────── */
Promise.all([...promesas, document.fonts.load('600 46px Caveat'), document.fonts.load('400 22px "IBM Plex Mono"'), document.fonts.load('600 30px "Schibsted Grotesk"'), document.fonts.load('600 34px "Schibsted Grotesk"')]).then(() => {
  // sala
  [[-4.4, -.4], [-1.6, 2.2], [1.6, 2.2], [4.2, -.4], [-4.4, 2.6], [4.2, 2.6], [-1.6, -.6], [1.6, -.6]].forEach(([x, z]) => mesaConSillas(x, z, movil ? 2 : 3));
  for (let i = 0; i < 6; i++) poner('bar_chair_round_01', 5.75, 0, -1.1 + i * .82, { h: .78 });
  poner('dining_table', -5.5, 0, -4, { h: .76 });
  [[-7.4, 4.7], [-2.2, 4.7], [2.2, 4.7], [7.4, 4.7]].forEach(([x, z]) => poner('potted_plant_01', x, 0, z, { h: 1.25 }));
  [[-5, 5.6], [5, 5.6]].forEach(([x, z]) => mesaConSillas(x, z, 2));
  // cocina
  poner('brass_pot_01', -1.7, .92, -5.05, { h: .3 });
  poner('pot_enamel_01', -.7, .92, -5.05, { h: .2 });
  poner('brass_pan_01', .9, .9, -5.0, { h: .06, ry: .6 });
  poner('wooden_cutting_board', .1, .9, -3.45, { h: .035, ry: .15 });
  [[.25, -3.4], [.33, -3.52], [-.3, -3.35]].forEach(([x, z]) => poner('lemon', x, .935, z, { h: .075 }));
  [[-.05, -3.6], [-.2, -3.55]].forEach(([x, z]) => poner('yellow_onion', x, .935, z, { h: .085 }));
  poner('wooden_spoon', .55, .935, -3.3, { h: .03, ry: 1.2 });
  [-.5, 1.0].forEach(x => { const l = poner('hanging_industrial_lamp', x, 1.62, -3.5, { h: .85 }); });
  // oficina
  poner('metal_office_desk', 5.6, 0, -4.55, { h: .79, ry: Math.PI });
  poner('classic_laptop', 5.0, .79, -4.7, { h: .3, ry: 0 });
  poner('clipboard', 6.15, .79, -4.35, { h: .03, ry: -.25 });
  poner('pocket_watch', 5.98, .80, -4.0, { h: .012, rx: -Math.PI / 2, rz: .4 });
  redibuja(texTicket, dibujaTicket); redibuja(cartel, dibujaCartel);
  crearOficina();
  verCarga(1);
  arrancar();
}).catch(e => { console.error(e); $('#carga p').textContent = 'No se ha podido cargar la película. Recarga la página.'; });

/* ── La película: cámara, textos y fases ─────────────────────────── */
// [s, posición, mira a]
const K = [
  [0.0, [-.62, 40.3, 3.4], [-.62, 40.22, 0]],
  [1.55, [-.4, 40.05, 2.5], [-.4, 40.05, 0]],
  [2.0, [0, 40.02, .55], [0, 40.02, 0]],
  [2.001, [15, 13.5, 17], [0, 0, -.6]],
  [3.0, [12.5, 11.5, 15], [0, 0, -.8]],
  [4.0, [0, 2.6, 8.6], [0, 1.2, -2]],
  [4.6, [0, 1.6, .6], [0, 1.35, -4]],
  [5.2, [0, 1.58, -2.6], [-.6, 1.05, -5.4]],
  [5.8, [-1.4, 1.62, -2.75], [-1.2, .95, -5.1]],
  [6.4, [1.4, 1.6, -2.7], [.2, .95, -3.7]],
  [7.0, [2.0, 1.55, -3.55], [3.2, 1.4, -3.55]],
  [7.6, [3.75, 1.5, -3.55], [5.6, 1.15, -4.7]],
  [8.3, [5.6, 1.22, -3.2], [5.55, .8, -4.2]],
  [8.9, [5.58, 1.18, -3.35], [5.55, .79, -4.15]],
  [9.6, [5.6, 1.18, -3.3], [5.62, 1.3, -5.4]],
  [10.2, [5.6, 1.16, -3.35], [5.65, 1.42, -5.4]],
  [12, [5.6, 1.15, -3.42], [5.65, 1.46, -5.4]],
];
const TX = { gancho: [.35, .6, 1.45, 1.72], k1: [4.75, 4.95, 5.25, 5.4], k2: [5.45, 5.65, 5.95, 6.1], k3: [6.15, 6.35, 6.6, 6.75], puerta: [6.85, 7.05, 7.45, 7.6], oficina: [10.0, 10.3, 11.0, 11.25] };
const CAP = [[0, 'Escena 1 · Una noche cualquiera'], [2, 'Escena 2 · Tu restaurante'], [4.5, 'Escena 2 · La cocina'], [7.5, 'Escena 3 · La oficina']];
const capas = [...document.querySelectorAll('.cap')].map(el => ({ el, t: TX[el.dataset.c] }));
const velo = document.createElement('div');
Object.assign(velo.style, { position: 'fixed', inset: 0, background: '#f4f1ea', zIndex: 2, opacity: 0, pointerEvents: 'none' });
document.body.appendChild(velo);

const vA = new THREE.Vector3(), vB = new THREE.Vector3(), mira = new THREE.Vector3();
function camaraEn(s) {
  let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++;
  const [s0, p0, m0] = K[i], [s1, p1, m1] = K[i + 1];
  let t = lin(s, s0, s1); t = .45 * t + .55 * ease(t);
  // anterior y siguiente para curvar el recorrido (Catmull-Rom) sin cruzar el salto del gancho
  const pa = K[i - 1] && K[i][0] - K[i - 1][0] > .01 ? K[i - 1] : K[i], pd = K[i + 2] && K[i + 2][0] - K[i + 1][0] > .01 ? K[i + 2] : K[i + 1];
  const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
  for (let k = 0; k < 3; k++) {
    vA.setComponent(k, cr(pa[1][k], p0[k], p1[k], pd[1][k], t));
    vB.setComponent(k, cr(pa[2][k], m0[k], m1[k], pd[2][k], t));
  }
  camara.position.copy(vA); mira.copy(vB);
}

let sObj = 0, sVis = 0, ultimo = performance.now(), listo = false;
const leer = () => { sObj = clamp(scrollY / innerHeight, 0, TOTAL); };
addEventListener('scroll', leer, { passive: true });

function arrancar() {
  tam(); leer(); sVis = sObj; listo = true;
  const c = $('#carga'); c.classList.add('fuf');
  setTimeout(() => c.classList.add('fuera'), 450);
  setTimeout(() => c.remove(), 1500);
  requestAnimationFrame(cuadro);
}

const raton = { x: 0, y: 0 };
addEventListener('pointermove', e => { raton.x = e.clientX / innerWidth - .5; raton.y = e.clientY / innerHeight - .5; }, { passive: true });

function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora;
  sVis += (sObj - sVis) * (reducido ? 1 : 1 - Math.exp(-dt * 5.5));
  const s = sVis;

  // fase
  const enGancho = s < 2.0;
  gancho.visible = enGancho; rest.visible = !enGancho;
  sol.visible = hemi.visible = !enGancho;
  escena.environmentIntensity = enGancho ? .08 : .55;

  // escena 1: el ticket baja, se balancea y la cámara se mete en él
  const caida = ease(lin(s, 0, .75));
  ticket.position.set(0, .25 + (1 - caida) * 1.6, 0);
  ticket.rotation.set(-.08, reducido ? 0 : Math.sin(ahora / 900) * .06 * (1 - lin(s, 1.2, 1.9)), reducido ? 0 : Math.sin(ahora / 1300) * .02);
  foco.intensity = 60 * ease(lin(s, 0, .4)) + 8;

  // cámara
  camaraEn(s);
  if (camara.aspect < .8 && s < 2) { camara.position.x = 0; mira.x = 0; camara.position.y -= .42; mira.y -= .42; }  // móvil: ticket centrado y arriba, frase abajo
  if (!reducido && s > 2 && s < 3.6) { camara.position.x += raton.x * .6; camara.position.y += -raton.y * .4; }
  camara.lookAt(mira);

  // vida de la cocina
  const enCocina = s > 3.8 && s < 7.8;
  luzFuego.intensity = enCocina ? 2.2 + (reducido ? 0 : Math.sin(ahora / 70) * .4) : 0;
  llamasGL.forEach((l, i) => { l.scale.y = reducido ? 1 : .75 + Math.abs(Math.sin(ahora / 90 + i * 1.7)) * .55; });
  calida.intensity = 5 * lin(s, 7.3, 8.3);
  sol.intensity = 2.1 - 1.5 * lin(s, 7.2, 8.4);
  hemi.intensity = .55 - .3 * lin(s, 7.2, 8.4);

  // pósits: aparecen uno a uno
  posits.forEach(({ m, r, i }) => {
    const a = lin(s, 9.45 + i * .17, 9.65 + i * .17), k = a < 1 ? 1.08 * Math.sin(a * Math.PI / 2) + (a > .8 ? -.08 * (a - .8) / .2 : 0) : 1;
    m.scale.setScalar(Math.max(.001, k)); m.rotation.z = r + (1 - a) * .5;
  });

  // textos
  capas.forEach(({ el, t }) => {
    if (!t) return;
    const o = Math.min(lin(s, t[0], t[1]), 1 - lin(s, t[2], t[3]));
    el.style.opacity = o.toFixed(3);
    el.style.setProperty('--dy', ((1 - o) * 18).toFixed(1) + 'px');
    const p = el.querySelector('.rot path'); if (p) p.style.strokeDashoffset = (1.05 - 1.05 * ease(lin(s, t[1], t[1] + .35))).toFixed(3);
  });
  velo.style.opacity = (Math.max(lin(s, 1.72, 1.98) * (s < 2 ? 1 : 0), s >= 2 ? 1 - lin(s, 2.0, 2.35) : 0)).toFixed(3);

  // interfaz
  $('#barra').style.transform = `scaleX(${(s / TOTAL).toFixed(4)})`;
  let cap = CAP[0][1]; CAP.forEach(([a, n]) => { if (s >= a) cap = n; });
  const capEl = $('#capitulo'); if (capEl.textContent !== cap) capEl.textContent = cap;
  $('#baja-ind').style.opacity = s < .12 ? 1 : 0;
  const fin = $('#fin'), fo = lin(s, 11.3, 11.7); fin.style.opacity = fo; fin.classList.toggle('on', fo > .5);

  renderer.render(escena, camara);
  requestAnimationFrame(cuadro);
}
