/* GastroGoan · Asesoría · la película (acto I)
   Fotos reales (generadas con IA) con su mapa de profundidad: cada píxel se mueve según lo cerca
   que está, así la cámara «entra» en la foto. El scroll del navegador manda; solo se suaviza lo que se ve.
   Unidad de tiempo: pantallas de scroll (s = scrollY / alto de ventana). */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOTAL = 14;

/* ── Los planos ──────────────────────────────────────────────────────
   de/a: cámara al entrar y al salir del plano.
   z = zoom, c = punto hacia el que se acerca (0-1 de la foto), p = desplazamiento lateral (paralaje),
   f = profundidad que se queda quieta, k = fuerza del volumen. */
const PLANOS = [
  { n: 'maqueta', s: [1.85, 3.75], de: { z: 1.0, c: [.5, .5], p: [-.6, .2] }, a: { z: 1.55, c: [.52, .44], p: [.5, -.1] }, f: .45, k: .045 },
  { n: 'entrada', tr: 'negro', s: [3.45, 5.05], de: { z: 1.04, c: [.6, .5], p: [.6, 0] }, a: { z: 1.32, c: [.74, .42], p: [-.6, 0] }, f: .35, k: .05 },
  { n: 'sala-entrada', s: [4.75, 6.25], de: { z: 1.03, c: [.5, .55], p: [-.6, 0] }, a: { z: 1.22, c: [.55, .5], p: [.6, 0] }, f: .3, k: .05 },
  { n: 'sala-bancos', s: [5.95, 7.4], de: { z: 1.03, c: [.45, .55], p: [.7, 0] }, a: { z: 1.25, c: [.6, .45], p: [-.5, 0] }, f: .3, k: .055 },
  { n: 'sala-pase', s: [7.1, 8.7], de: { z: 1.02, c: [.47, .45], p: [-.5, 0] }, a: { z: 1.6, c: [.47, .38], p: [.3, 0] }, f: .25, k: .05 },
  { n: 'cocina', s: [8.4, 10.6], de: { z: 1.06, c: [.5, .55], p: [.7, 0] }, a: { z: 1.35, c: [.58, .4], p: [-.6, 0] }, f: .35, k: .05 },
  { n: 'oficina', tr: 'negro', s: [10.3, 14], de: { z: 1.12, c: [.45, .6], p: [-.5, 0] }, a: { z: 1.0, c: [.4, .5], p: [.4, 0] }, f: .45, k: .04, cv: .21 },
];
const FUNDIDO = .3;   // pantallas que se solapan dos planos

/* ── Carga: el fogón ─────────────────────────────────────────────── */
const NLL = 24;
$('#llamas').innerHTML = Array.from({ length: NLL }, (_, i) => `<path class="ll" d="M0 -100 C 7 -88 7 -80 0 -72 C -7 -80 -7 -88 0 -100Z" transform="rotate(${i / NLL * 360})"/>`).join('');
const llamas = [...document.querySelectorAll('#llamas .ll')];
const verCarga = f => {
  const n = Math.round(f * NLL);
  llamas.forEach((l, i) => { l.classList.toggle('on', i < n); l.classList.toggle('c', i < n && i % 5 === 2); });
  $('#pct').textContent = Math.round(f * 100) + ' %';
};

/* ── WebGL ───────────────────────────────────────────────────────── */
const lienzo = $('#gl');
const gl = lienzo.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
if (!gl) { $('#sinwebgl').style.display = 'grid'; $('#carga').remove(); throw new Error('sin webgl'); }
const VS = `attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D img, dep;
uniform vec2 pantalla, foto, centro, desp;
uniform float zoom, foco, fuerza, alfa, t;
void main(){
  // la foto cubre la pantalla (como object-fit: cover)
  float rp = pantalla.x / pantalla.y, rf = foto.x / foto.y;
  vec2 uv = v; uv.y = 1. - uv.y;
  vec2 esc = rp > rf ? vec2(1., rf / rp) : vec2(rp / rf, 1.);
  // en vertical (móvil) el encuadre sigue el punto de interés del plano, sin salirse de la foto
  vec2 cc = rp < 1. ? clamp(centro, esc * .5, 1. - esc * .5) : vec2(.5);
  uv = (uv - .5) * esc + cc;
  // cámara: zoom hacia el centro y paralaje según la profundidad (punto fijo, 5 pasos)
  vec2 q = uv;
  for (int i = 0; i < 5; i++) {
    float d = texture2D(dep, q).r;
    float z = zoom * (1. + 2.2 * (d - foco) * fuerza);
    q = centro + (uv - centro) / z - desp * (d - foco) * fuerza;
  }
  q = clamp(q, .001, .999);
  vec3 c = texture2D(img, q).rgb;
  // grado de color: negros a tinta, luces cálidas
  c = mix(vec3(.11,.10,.09), vec3(1.), c);
  c = pow(c, vec3(1.04, 1.0, .97));
  // viñeta y grano de película
  vec2 w = v - .5; c *= 1. - .55 * dot(w, w) * 1.6;
  float g = fract(sin(dot(v * pantalla + t * 61.3, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - .5) * .045;
  gl_FragColor = vec4(c, alfa);
}`;
function sombreador(tipo, src) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const aLoc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
const U = {}; ['img', 'dep', 'pantalla', 'foto', 'centro', 'desp', 'zoom', 'foco', 'fuerza', 'alfa', 't'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
gl.uniform1i(U.img, 0); gl.uniform1i(U.dep, 1);
gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

function textura(fuente) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente); return t;
}
function tam() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
  gl.viewport(0, 0, lienzo.width, lienzo.height);
  $('#pista').style.height = (TOTAL + 1) * h + 'px';
}
addEventListener('resize', tam); tam();

/* ── Carga de fotos y profundidades ──────────────────────────────── */
const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = mal; i.src = src; });
let hechos = 0; const total = PLANOS.length * 2 + 1;
const paso = () => verCarga(++hechos / total);
const fuentes = Promise.all([document.fonts.load('600 46px Caveat'), document.fonts.load('400 16px "IBM Plex Mono"')]).then(paso);
const cargas = PLANOS.map(p => Promise.all([cargarImg(`img/${p.n}.webp`).then(i => (paso(), i)), cargarImg(`img/${p.n}-prof.jpg`).then(i => (paso(), i))]).then(([i, d]) => { p.im = i; p.timg = textura(i); p.tdep = textura(d); }));

/* ── La oficina: los pósits se pegan en la pared de la foto ──────── */
const POSITS = [
  ['Javi de baja\notra vez', '#F5D76E', 205, 105, -.07],
  ['Reseña ★★\n«tardaron 40 min»', '#F2A7A0', 345, 92, .05],
  ['El proveedor\nsube un 8 %', '#A8D8B9', 250, 228, -.04],
  ['Alquiler:\ndía 1', '#F5D76E', 392, 215, .07],
  ['¿Quién cubre\nel domingo?', '#BFD7F0', 130, 250, .05],
  ['IVA del\ntrimestre', '#F2A7A0', 438, 330, -.06],
];
let lienzoOf, ctxOf, ultimoPosit = -1;
function pintaOficina(av) {     // av: cuántos pósits se ven (puede ser decimal)
  const p = PLANOS.find(x => x.n === 'oficina'); if (!p.im) return;
  const clave = Math.round(av * 40); if (clave === ultimoPosit) return; ultimoPosit = clave;
  if (!lienzoOf) { lienzoOf = document.createElement('canvas'); lienzoOf.width = p.im.width; lienzoOf.height = p.im.height; ctxOf = lienzoOf.getContext('2d'); }
  const x = ctxOf; x.drawImage(p.im, 0, 0);
  POSITS.forEach(([txt, col, px, py, r], i) => {
    const a = clamp(av - i, 0, 1); if (a <= 0) return;
    const e = a < 1 ? 1.12 * Math.sin(a * Math.PI / 2) - (a > .8 ? .12 * (a - .8) / .2 : 0) : 1, L = 118;
    x.save(); x.translate(px, py); x.rotate(r + (1 - a) * .4); x.scale(e, e);
    x.shadowColor = 'rgba(40,25,10,.35)'; x.shadowBlur = 10; x.shadowOffsetX = 3; x.shadowOffsetY = 5;
    x.fillStyle = col; x.fillRect(-L / 2, -L / 2, L, L); x.shadowColor = 'transparent';
    x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(-L / 2, -L / 2, L, 14);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(-L / 2, L / 2 - 30, L, 30);
    x.fillStyle = '#2a241d'; x.font = '600 21px Caveat, cursive'; x.textAlign = 'center';
    txt.split('\n').forEach((l, k, ls) => x.fillText(l, 0, 6 + (k - (ls.length - 1) / 2) * 24));
    x.restore();
  });
  gl.bindTexture(gl.TEXTURE_2D, p.timg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzoOf);
}

/* ── Textos ──────────────────────────────────────────────────────── */
const TX = {
  gancho: [.3, .55, 1.4, 1.7], maqueta: [2.2, 2.45, 3.15, 3.4], k0: [3.75, 3.95, 4.45, 4.65], k1: [5.0, 5.2, 5.75, 5.95],
  k2: [7.3, 7.5, 8.05, 8.25], k3: [8.75, 8.95, 9.35, 9.55], puerta: [9.6, 9.8, 10.3, 10.5], oficina: [12.55, 12.8, 13.35, 13.6],
};
const CAP = [[0, 'Escena 1 · Una noche cualquiera'], [1.9, 'Escena 2 · Tu restaurante'], [8.4, 'Escena 2 · La cocina'], [10.4, 'Escena 3 · La oficina']];
const capas = [...document.querySelectorAll('.cap')].map(el => ({ el, t: TX[el.dataset.c] }));

/* ── Bucle ───────────────────────────────────────────────────────── */
let sObj = 0, sVis = 0, ult = performance.now();
const leer = () => { sObj = clamp(scrollY / innerHeight, 0, TOTAL); };
addEventListener('scroll', leer, { passive: true });
const raton = { x: 0, y: 0, vx: 0, vy: 0 };
addEventListener('pointermove', e => { raton.x = e.clientX / innerWidth - .5; raton.y = e.clientY / innerHeight - .5; }, { passive: true });

function dibuja(p, s, alfa, t) {
  const u = ease(lin(s, p.s[0], p.s[1]));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.timg);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, p.tdep);
  gl.uniform2f(U.pantalla, lienzo.width, lienzo.height);
  gl.uniform2f(U.foto, p.im.width, p.im.height);
  const vertical = lienzo.width < lienzo.height, cx = vertical && p.cv !== undefined ? p.cv : mix(p.de.c[0], p.a.c[0], u);
  gl.uniform2f(U.centro, cx, mix(p.de.c[1], p.a.c[1], u));
  const m = reducido ? 0 : 1;
  gl.uniform2f(U.desp, (mix(p.de.p[0], p.a.p[0], u) + raton.vx * .9) * m, (mix(p.de.p[1], p.a.p[1], u) + raton.vy * .5) * m);
  gl.uniform1f(U.zoom, mix(p.de.z, p.a.z, u));
  gl.uniform1f(U.foco, p.f); gl.uniform1f(U.fuerza, p.k * m); gl.uniform1f(U.alfa, alfa); gl.uniform1f(U.t, reducido ? 0 : t);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - ult) / 1000); ult = ahora;
  sVis += (sObj - sVis) * (reducido ? 1 : 1 - Math.exp(-dt * 5));
  raton.vx += (raton.x - raton.vx) * (1 - Math.exp(-dt * 2.5)); raton.vy += (raton.y - raton.vy) * (1 - Math.exp(-dt * 2.5));
  const s = sVis, t = (ahora / 1000) % 100;

  gl.clearColor(.11, .10, .09, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  pintaOficina(clamp((s - 11.3) / .22, 0, POSITS.length));
  // planos visibles: el que entra se funde encima del que sale
  // dos maneras de pasar de un plano a otro: fundido cruzado (fotos parecidas) o fundido a negro (cambio de sitio)
  PLANOS.forEach((p, i) => {
    if (s < p.s[0] - .001 || s > p.s[1] + .001) return;
    const sig = PLANOS[i + 1];
    let a = i === 0 ? lin(s, p.s[0], p.s[0] + .35) : p.tr === 'negro' ? lin(s, p.s[0] + FUNDIDO * .5, p.s[0] + FUNDIDO) : lin(s, p.s[0], p.s[0] + FUNDIDO);
    if (sig && sig.tr === 'negro') a *= 1 - lin(s, sig.s[0], sig.s[0] + FUNDIDO * .5);
    if (a > .001) dibuja(p, s, a, t);
  });

  // gancho: el ticket baja con el scroll y se va
  const tk = $('#ticket');
  if (tk) {
    const baja = ease(lin(s, 0, .9)), sale = ease(lin(s, 1.45, 1.95));
    tk.style.setProperty('--ty', ((1 - baja) * -70 - sale * 30).toFixed(2) + 'vh');
    tk.style.setProperty('--rz', (-2 + baja * 1.5 + (reducido ? 0 : Math.sin(ahora / 900) * .6 * (1 - sale))).toFixed(2) + 'deg');
    tk.style.opacity = (1 - sale).toFixed(3);
  }
  // la cuenta del mes, sobre la mesa
  const cu = $('#cuenta');
  if (cu) {
    const o = Math.min(lin(s, 10.75, 11.1), 1 - lin(s, 12.35, 12.6));
    cu.style.opacity = o.toFixed(3); cu.style.setProperty('--dy', ((1 - o) * 30).toFixed(1) + 'px');
    cu.querySelector('ellipse').style.strokeDashoffset = (1 - ease(lin(s, 11.0, 11.35))).toFixed(3);
  }
  // textos
  capas.forEach(({ el, t: tt }) => {
    if (!tt) return;
    const o = Math.min(lin(s, tt[0], tt[1]), 1 - lin(s, tt[2], tt[3]));
    el.style.opacity = o.toFixed(3); el.style.setProperty('--dy', ((1 - o) * 18).toFixed(1) + 'px');
    const pth = el.querySelector('.rot path'); if (pth) pth.style.strokeDashoffset = (1.05 - 1.05 * ease(lin(s, tt[1], tt[1] + .35))).toFixed(3);
  });
  // interfaz
  $('#barra').style.transform = `scaleX(${(s / TOTAL).toFixed(4)})`;
  let cap = CAP[0][1]; CAP.forEach(([a, n]) => { if (s >= a) cap = n; });
  const ce = $('#capitulo'); if (ce.textContent !== cap) ce.textContent = cap;
  $('#baja-ind').style.opacity = s < .12 ? 1 : 0;
  const fin = $('#fin'), fo = lin(s, 13.55, 13.9); fin.style.opacity = fo; fin.classList.toggle('on', fo > .5);
  requestAnimationFrame(cuadro);
}

Promise.all([fuentes, ...cargas]).then(() => {
  tam(); leer(); sVis = sObj; verCarga(1);
  const c = $('#carga'); c.classList.add('fuf');
  setTimeout(() => c.classList.add('fuera'), 450); setTimeout(() => c.remove(), 1500);
  requestAnimationFrame(cuadro);
}).catch(e => { console.error(e); $('#carga p').textContent = 'No se ha podido cargar la película. Recarga la página.'; });
