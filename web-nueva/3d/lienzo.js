import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { extruir } from './modelos.js';

/* Lienzo: fondo de estudio, logotipo 3D en el centro y dos órbitas.
   Cada órbita es un HAZ de hebras finas concéntricas (como en las webs de referencia), con:
   - desvanecido por profundidad: la parte de atrás se apaga,
   - un pulso de luz que la recorre con estela (cometa),
   - una hebra discontinua que gira a otra velocidad,
   - inclinación propia y giro lento. */
const A = window.GG_ASSETS;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('c3');
const ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture;
const cam = new THREE.PerspectiveCamera(32, 1, .1, 200);

scene.add(new THREE.HemisphereLight(0xfff6e8, 0xc9bda4, 1.1));
const clave = new THREE.DirectionalLight(0xfff0dc, 2.2); clave.position.set(-5, 8, 9); scene.add(clave);
const contra = new THREE.DirectionalLight(0xe2ebff, .8); contra.position.set(6, 3, -8); scene.add(contra);

/* ---- Logotipo ---- */
const logo = new THREE.Group();
const letras = new THREE.Mesh(extruir(A.contornos.logoTexto, 4.2, .2, .03), new THREE.MeshPhysicalMaterial({ color: 0x16140f, roughness: .3, metalness: .05, clearcoat: 1, clearcoatRoughness: .1 }));
const punto = new THREE.Mesh(extruir(A.contornos.logoPunto, 4.2, .2, .03), new THREE.MeshPhysicalMaterial({ color: 0x4a5d4e, roughness: .26, clearcoat: 1, clearcoatRoughness: .08 }));
logo.add(letras, punto); scene.add(logo);
// sombra de contacto suave bajo el logo
const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d'); const gr = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
gr.addColorStop(0, 'rgba(60,48,30,.32)'); gr.addColorStop(1, 'rgba(60,48,30,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 256, 256);
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
sombra.rotation.x = -Math.PI / 2; sombra.position.y = -1.15; sombra.scale.set(5.2, 1.3, 1); scene.add(sombra);

/* ---- Órbitas ---- */
const VERT = `attribute float t; uniform float uFase; varying float vT; varying float vProf;
void main(){ vT=fract(t+uFase); vec4 mv=modelViewMatrix*vec4(position,1.); vProf=mv.z; gl_Position=projectionMatrix*mv; }`;
const FRAG = `uniform vec3 uColor; uniform float uAlfa; uniform float uTiempo; uniform float uPulso; uniform float uRayas; uniform float uCerca; uniform float uLejos; uniform float uRapidez;
varying float vT; varying float vProf;
void main(){
  float prof = clamp((-vProf - uCerca)/(uLejos-uCerca), 0., 1.);
  float a = uAlfa * mix(1., .22, prof);                       // la parte de atrás se apaga
  if(uRayas>0.){ if(fract(vT*uRayas) > .5) discard; }          // hebra discontinua
  float cab = fract(uTiempo*uRapidez);                          // posición del cometa
  float d = fract(cab - vT);                                    // distancia por detrás de la cabeza
  float cometa = uPulso * (smoothstep(.16,0.,d) * .9 + smoothstep(.004,0.,d) * 1.6);
  vec3 col = mix(uColor, vec3(.29,.36,.31), clamp(cometa,0.,1.));
  gl_FragColor = vec4(col, clamp(a + cometa*.75, 0., 1.));
}`;
function hebra(r, alfa, rayas, pulso, rapidez, fase) {
  const n = 720, pos = new Float32Array(n * 3), tt = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pos.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3); tt[i] = i / n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('t', new THREE.BufferAttribute(tt, 1));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(0x2a261f) }, uAlfa: { value: alfa }, uTiempo: { value: 0 }, uPulso: { value: pulso }, uRayas: { value: rayas }, uCerca: { value: 14 }, uLejos: { value: 26 }, uRapidez: { value: rapidez }, uFase: { value: fase } } });
  return new THREE.LineLoop(g, m);
}
function orbita(r, inc, giroZ, opc) {
  const piv = new THREE.Group(); piv.rotation.set(inc, 0, giroZ); scene.add(piv);
  const g = new THREE.Group(); piv.add(g);
  // haz: hebras muy juntas con opacidad decreciente, una discontinua y la principal con cometa
  const capas = [[1.0, .62, 0, 1, opc.vel, 0], [1.012, .34, 0, 0, 0, 0], [1.028, .22, 0, 0, 0, 0], [1.05, .3, 180, 0, 0, 0], [1.085, .12, 0, .55, opc.vel * .7, .5]];
  const hs = capas.map(c => { const h = hebra(r * c[0], c[1], c[2], c[3], c[4], c[5]); g.add(h); return h; });
  // satélite: un punto que recorre la órbita principal
  const sat = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x4a5d4e, roughness: .25, clearcoat: 1 }));
  g.add(sat);
  return { piv, g, hs, r, sat, vel: opc.vel, giro: opc.giro };
}
const O = [orbita(4.4, .1, .16, { vel: .045, giro: .05 }), orbita(6.3, -.08, -.12, { vel: -.03, giro: -.035 })];

/* ---- Composición ---- */
let dist = 20;
function tam() {
  const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h;
  const vert = w / h < .9; cam.fov = vert ? 46 : 32; cam.updateProjectionMatrix();
  // la órbita exterior llena el ancho, como en la referencia
  const halfW = Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
  dist = Math.max(14, (6.3 * 1.04) / (halfW * .98));
  logo.scale.setScalar(vert ? .62 : 1); sombra.scale.set(vert ? 3.2 : 5.2, vert ? .8 : 1.3, 1);
  O.forEach(o => o.hs.forEach(h => { h.material.uniforms.uCerca.value = dist - 6.5; h.material.uniforms.uLejos.value = dist + 6.5; }));
}
addEventListener('resize', tam); tam();

/* ---- Movimiento ---- */
const m = new THREE.Vector2(), ms = new THREE.Vector2();
addEventListener('pointermove', e => m.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5));
const reloj = new THREE.Clock(); let intro = reducido ? 1 : 0;
function frame() {
  const dt = Math.min(.05, reloj.getDelta()), t = reloj.elapsedTime;
  intro = Math.min(1, intro + dt / 1.6); const ie = 1 - Math.pow(1 - intro, 3);
  ms.lerp(m, .05);
  O.forEach((o, i) => {
    if (!reducido) o.g.rotation.y += o.giro * dt;
    o.hs.forEach(h => { h.material.uniforms.uTiempo.value = reducido ? .2 : t; });
    o.g.scale.setScalar(.6 + .4 * ie); o.hs.forEach(h => h.material.uniforms.uAlfa.value = h.userData.a0 * ie);
    const a = o.hs[0].material.uniforms.uRapidez.value * (reducido ? .2 : t) * Math.PI * 2;
    o.sat.position.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
  });
  if (!reducido) { logo.rotation.y = Math.sin(t * .35) * .22 + ms.x * .25; logo.rotation.x = Math.sin(t * .27) * .04 + ms.y * .08 - (innerWidth / innerHeight < .9 ? .7 : .1); logo.position.y = Math.sin(t * .8) * .05; }
  logo.scale.setScalar((innerWidth / innerHeight < .9 ? .85 : 1) * (.82 + .18 * ie));
  const el = innerWidth / innerHeight < .9 ? .95 : .3; cam.position.set(ms.x * 1.6, Math.sin(el) * dist - ms.y * .9, Math.cos(el) * dist); cam.lookAt(0, .2, 0);
  ren.render(scene, cam);
  requestAnimationFrame(frame);
}
O.forEach(o => o.hs.forEach(h => h.userData.a0 = h.material.uniforms.uAlfa.value));
requestAnimationFrame(frame);
window.__l = { O, cam, logo };
