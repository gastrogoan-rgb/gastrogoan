import * as THREE from 'three';

/* Texturas hechas con código (canvas): nítidas a cualquier tamaño y sin pesar en la descarga. */
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function ruido(x, w, h, a, tono) {
  const d = x.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - .5) * a; p[i] += n * tono[0]; p[i + 1] += n * tono[1]; p[i + 2] += n * tono[2]; }
  x.putImageData(d, 0, 0);
}

/* Madera de nogal: vetas largas onduladas */
export function madera(base = '#5a3824', claro = '#7a5136', w = 512, h = 512) {
  const [c, x] = lienzo(w, h);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    const y0 = Math.random() * h, amp = 4 + Math.random() * 10, fr = .004 + Math.random() * .01, ph = Math.random() * 6;
    x.strokeStyle = Math.random() < .5 ? claro : 'rgba(30,18,10,.55)';
    x.globalAlpha = .12 + Math.random() * .25; x.lineWidth = .6 + Math.random() * 2.2;
    x.beginPath();
    for (let xx = 0; xx <= w; xx += 6) { const y = y0 + Math.sin(xx * fr + ph) * amp + Math.sin(xx * fr * 3.1 + ph) * amp * .3; xx ? x.lineTo(xx, y) : x.moveTo(xx, y); }
    x.stroke();
  }
  x.globalAlpha = 1; ruido(x, w, h, 18, [1, .8, .6]);
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* Cuero: tono base con poro fino y manchas suaves */
export function cuero(base = '#8a5a35', w = 512, h = 512) {
  const [c, x] = lienzo(w, h);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    const g = x.createRadialGradient(Math.random() * w, Math.random() * h, 0, Math.random() * w, Math.random() * h, 40 + Math.random() * 120);
    g.addColorStop(0, 'rgba(0,0,0,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  ruido(x, w, h, 26, [1, .85, .7]);
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* Tela de encuadernar con título en dorado: devuelve mapa de color + mapa de metal (lo dorado brilla) */
function tituloDorado(w, h, fondo, dibuja) {
  const [c, x] = lienzo(w, h); const [m, mx] = lienzo(w, h); const [r, rx] = lienzo(w, h);
  x.fillStyle = fondo; x.fillRect(0, 0, w, h); ruido(x, w, h, 16, [1, 1, 1]);
  for (let i = 0; i < h; i += 3) { x.fillStyle = 'rgba(255,255,255,.018)'; x.fillRect(0, i, w, 1); }
  mx.fillStyle = '#000'; mx.fillRect(0, 0, w, h); rx.fillStyle = '#d0d0d0'; rx.fillRect(0, 0, w, h);
  const oro = x.createLinearGradient(0, 0, w, h); oro.addColorStop(0, '#d9b66a'); oro.addColorStop(.5, '#f3dca0'); oro.addColorStop(1, '#b38a3e');
  dibuja(x, oro); dibuja(mx, '#ffffff'); dibuja(rx, '#404040');
  return { map: tex(c), metal: tex(m, false), rough: tex(r, false) };
}

export function portadaLibro(fuente) {
  return tituloDorado(700, 1000, '#24211e', (x, col) => {
    x.fillStyle = col; x.strokeStyle = col; x.textAlign = 'center';
    x.font = '400 78px "' + fuente + '", Georgia, serif';
    ['LAS CRÓNICAS', 'DE UN CHEF', 'MARCIANO'].forEach((l, i) => x.fillText(l, 350, 300 + i * 92));
    x.font = '400 30px "' + fuente + '", Georgia, serif'; x.fillText('M. GOAN', 350, 600);
    x.lineWidth = 3; const cx = 350, cy = 800, r = 70;
    for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 4; i++) { const a = Math.PI / 4 * k + i * Math.PI / 2; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.beginPath(); x.arc(cx, cy, 26, 0, Math.PI * 2); x.stroke();
  });
}

export function lomoLibro(fuente) {
  return tituloDorado(160, 1000, '#24211e', (x, col) => {
    x.fillStyle = col; x.save(); x.translate(80, 500); x.rotate(Math.PI / 2); x.textAlign = 'center';
    x.font = '400 46px "' + fuente + '", Georgia, serif'; x.fillText('LAS CRÓNICAS DE UN CHEF MARCIANO', 0, 16); x.restore();
  });
}

export function portadaPasaporte(fuente) {
  return tituloDorado(560, 800, '#2a1f3a', (x, col) => {
    x.fillStyle = col; x.strokeStyle = col; x.textAlign = 'center';
    x.font = '400 46px "' + fuente + '", Georgia, serif'; x.fillText('PASAPORTE', 280, 160);
    x.font = '400 22px "' + fuente + '", Georgia, serif'; x.fillText('PASSPORT · PASSAPORT', 280, 200);
    x.lineWidth = 4; x.beginPath(); x.arc(280, 420, 110, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 2; x.beginPath(); x.arc(280, 420, 92, 0, Math.PI * 2); x.stroke();
    // emblema: un plato con cuchillo y tenedor
    x.lineWidth = 5; x.beginPath(); x.arc(280, 420, 46, 0, Math.PI * 2); x.stroke();
    x.fillRect(214, 370, 6, 100); x.fillRect(206, 370, 4, 34); x.fillRect(214, 370, 4, 34); x.fillRect(222, 370, 4, 34);
    x.beginPath(); x.moveTo(340, 370); x.quadraticCurveTo(356, 400, 344, 425); x.lineTo(344, 470); x.lineTo(338, 470); x.closePath(); x.fill();
    x.lineWidth = 3; x.strokeRect(254, 650, 52, 34); x.beginPath(); x.moveTo(254, 667); x.lineTo(306, 667); x.moveTo(280, 650); x.lineTo(280, 684); x.stroke();
  });
}

/* Canto de páginas: líneas finas color papel */
export function paginas(w = 256, h = 64) {
  const [c, x] = lienzo(w, h); x.fillStyle = '#efe7d4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < h; i += 2) { x.fillStyle = 'rgba(120,100,70,' + (.05 + Math.random() * .08) + ')'; x.fillRect(0, i, w, 1); }
  return tex(c);
}

/* Galleta crujiente para los canapés */
export function galleta() {
  const [c, x] = lienzo(256, 256); x.fillStyle = '#d7a35c'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) { x.fillStyle = 'rgba(120,70,20,' + Math.random() * .25 + ')'; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 0, 7); x.fill(); }
  ruido(x, 256, 256, 30, [1, .8, .5]); return tex(c);
}

/* Suelo: luz cálida en el centro que cae hacia los bordes */
export function suelo() {
  const [c, x] = lienzo(1024, 1024);
  const g = x.createRadialGradient(512, 512, 0, 512, 512, 512);
  g.addColorStop(0, '#f6f1e7'); g.addColorStop(.5, '#eee8dc'); g.addColorStop(1, '#ebe5d9');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); ruido(x, 1024, 1024, 8, [1, 1, 1]);
  return tex(c);
}

export function sombraSuave() {
  const [c, x] = lienzo(128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,.55)'); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c);
}
