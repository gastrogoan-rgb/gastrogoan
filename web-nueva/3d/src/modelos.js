import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './texturas.js';

/* Materiales de la casa */
const M = {
  acero: () => new THREE.MeshPhysicalMaterial({ color: 0xd9dce1, metalness: 1, roughness: .2, clearcoat: .4, clearcoatRoughness: .2 }),
  plata: () => new THREE.MeshPhysicalMaterial({ color: 0xe4e4e6, metalness: 1, roughness: .14, clearcoat: .6 }),
  laton: () => new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: .28 }),
  aluminio: () => new THREE.MeshStandardMaterial({ color: 0xc4c7cc, metalness: .9, roughness: .32 }),
  cristalNegro: () => new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: 0, roughness: .06, clearcoat: 1, clearcoatRoughness: .04 }),
  ceramica: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .26, metalness: 0, clearcoat: 1, clearcoatRoughness: .08 }),
  mate: (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 })
};

function sombras(g) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; }

/* Contorno -> forma extruida (usado por el logo y el icono de contacto) */
export function extruir(p, ancho, fondo, bisel) {
  const V = q => new THREE.Vector2(q[0] * ancho, q[1] * ancho);
  const shapes = p.shapes.map(s => { const sh = new THREE.Shape(s.o.map(V)); s.h.forEach(h => sh.holes.push(new THREE.Path(h.map(V)))); return sh; });
  const g = new THREE.ExtrudeGeometry(shapes, { depth: fondo, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * .7, bevelSegments: 4, curveSegments: 2 });
  g.translate(0, 0, -fondo / 2); g.computeVertexNormals(); return g;
}

/* 01 · Asesoría: cuchillo de chef. Hoja de acero con bisel, virola, mango de nogal y remaches de latón */
export function cuchillo() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-.55, .13); s.lineTo(.95, .13); s.quadraticCurveTo(1.22, .12, 1.32, -.02);
  s.quadraticCurveTo(.85, -.26, -.55, -.24); s.lineTo(-.55, .13);
  const hoja = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .012, bevelSize: .02, bevelSegments: 3, curveSegments: 16 }), M.acero());
  hoja.geometry.translate(0, 0, -.006); g.add(hoja);
  const vir = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .1, 24), M.acero()); vir.rotation.z = Math.PI / 2; vir.position.set(-.6, -.04, 0); vir.scale.set(1, 1, .55); g.add(vir);
  const mango = new THREE.Mesh(new RoundedBoxGeometry(.82, .2, .11, 4, .05), new THREE.MeshStandardMaterial({ map: T.madera('#4c2f1e', '#6d4730'), roughness: .5 }));
  mango.position.set(-1.06, -.045, 0); g.add(mango);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .125, 16), M.laton()); r.rotation.x = Math.PI / 2; r.position.set(-1.32 + i * .25, -.045, 0); g.add(r); }
  g.rotation.z = .55;
  return sombras(g);
}

/* 02 · App: tablet de aluminio con la pantalla real de la app y dos tarjetas de su interfaz flotando */
export function tablet(texApp) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.3, .075, 6, .07), M.aluminio()); g.add(cuerpo);
  const cristal = new THREE.Mesh(new RoundedBoxGeometry(1.96, 1.26, .012, 4, .06), M.cristalNegro()); cristal.position.z = .036; g.add(cristal);
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.15), new THREE.MeshBasicMaterial({ map: texApp, toneMapped: false })); pant.position.z = .0435; g.add(pant);
  const cam = new THREE.Mesh(new THREE.CircleGeometry(.012, 16), new THREE.MeshBasicMaterial({ color: 0x1d2430 })); cam.position.set(0, .605, .043); g.add(cam);
  // tarjetas de la interfaz (recortes reales de la pantalla: Sala y Gestión)
  const tarjeta = (u0, v0, u1, v1, w, h) => {
    const t = texApp.clone(); t.needsUpdate = true; t.repeat.set(u1 - u0, v1 - v0); t.offset.set(u0, v0);
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, .03, 3, .03), [M.mate(0xf4f1ea, .6), M.mate(0xf4f1ea, .6), M.mate(0xf4f1ea, .6), M.mate(0xf4f1ea, .6), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), M.mate(0xf4f1ea, .6)]);
    return m;
  };
  const a = tarjeta(.369, .055, .631, .495, .42, .7); a.position.set(1.12, .38, .42); a.rotation.set(-.05, -.35, .06); g.add(a);
  const b = tarjeta(.644, .055, .906, .495, .36, .6); b.position.set(-1.14, -.36, .34); b.rotation.set(.05, .38, -.05); g.add(b);
  g.userData.flotan = [a, b];
  return sombras(g);
}

/* 03 · Catering: bandeja ovalada de plata con asas y doce canapés */
export function bandeja() {
  const g = new THREE.Group();
  const perfil = [[0, 0], [.92, 0], [.98, .02], [1.0, .06], [1.03, .07], [1.05, .06]].map(p => new THREE.Vector2(p[0], p[1]));
  const base = new THREE.Mesh(new THREE.LatheGeometry(perfil, 64), M.plata()); base.scale.set(1.35, 1, .92); g.add(base);
  const borde = new THREE.Mesh(new THREE.TorusGeometry(1.04, .028, 12, 96), M.plata()); borde.rotation.x = Math.PI / 2; borde.scale.set(1.35, .92, 1); borde.position.y = .07; g.add(borde);
  // relieve del borde: cuentas pequeñas
  const cuenta = new THREE.InstancedMesh(new THREE.SphereGeometry(.024, 10, 8), M.plata(), 72); const dm = new THREE.Object3D();
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; dm.position.set(Math.cos(a) * 1.07 * 1.35, .075, Math.sin(a) * 1.07 * .92); dm.updateMatrix(); cuenta.setMatrixAt(i, dm.matrix); } g.add(cuenta);
  for (const sx of [-1, 1]) { const asa = new THREE.Mesh(new THREE.TorusGeometry(.17, .03, 12, 32, Math.PI), M.plata()); asa.rotation.set(0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0); asa.position.set(sx * 1.43, .07, 0); asa.rotation.z = 0; asa.rotation.x = -Math.PI / 2 + .2; g.add(asa); }
  const gal = new THREE.MeshStandardMaterial({ map: T.galleta(), roughness: .8 });
  const crema = M.mate(0xf3ebd9, .55);
  const tops = [0xe8826a, 0xc8341f, 0x1c1c1c, 0x7c55b8, 0x6ca04c, 0xd8b44a];
  let k = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = (c - 1.5) * .48, z = (r - 1) * .42;
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(.15, .155, .05, 24), gal); gl.position.set(x, .03, z); g.add(gl);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 12), crema); cr.scale.set(1, .42, 1); cr.position.set(x, .07, z); g.add(cr);
    const tp = new THREE.Mesh(k % 3 === 2 ? new THREE.SphereGeometry(.045, 12, 10) : new THREE.IcosahedronGeometry(.055, 0), M.ceramica(tops[k % tops.length])); tp.position.set(x + .02, .11, z - .01); tp.rotation.set(k, k * 2, 0); g.add(tp);
    const hoja = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 6), M.mate(0x4f8a3a, .6)); hoja.scale.set(1.4, .3, .7); hoja.position.set(x - .05, .115, z + .03); hoja.rotation.y = k; g.add(hoja);
    k++;
  }
  g.rotation.x = .5;
  return sombras(g);
}

/* 04 · Mi trayectoria: marco de nogal con paspartú, foto y cristal que refleja */
export function marco(texRetrato) {
  const g = new THREE.Group();
  const W = 1.22, H = 1.5, b = .12;
  const s = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(p => new THREE.Vector2(p[0], p[1])));
  s.holes.push(new THREE.Path([[-W / 2 + b, -H / 2 + b], [-W / 2 + b, H / 2 - b], [W / 2 - b, H / 2 - b], [W / 2 - b, -H / 2 + b]].map(p => new THREE.Vector2(p[0], p[1]))));
  const mad = T.madera('#4b2d1c', '#6e4630'); mad.repeat.set(.6, .6);
  const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 4 }), new THREE.MeshStandardMaterial({ map: mad, roughness: .45, metalness: 0 }));
  fr.geometry.translate(0, 0, -.05); g.add(fr);
  const pasp = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * b + .02, H - 2 * b + .02, .02), M.mate(0xf1ece0, .95)); pasp.position.z = -.02; g.add(pasp);
  const fw = .74, fh = fw * (texRetrato.image ? texRetrato.image.height / texRetrato.image.width : 1);
  const foto = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ map: texRetrato, roughness: .7 })); foto.position.set(0, .08, -.008); g.add(foto);
  const bisel = new THREE.Mesh(new THREE.PlaneGeometry(fw + .03, fh + .03), M.mate(0xe2dccd, .9)); bisel.position.set(0, .08, -.0095); g.add(bisel);
  const cristal = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * b + .02, H - 2 * b + .02), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .1, roughness: .02, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }));
  cristal.position.z = .004; g.add(cristal);
  const pata = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, .03), M.mate(0x2a1d14, .7)); pata.position.set(0, -.25, -.28); pata.rotation.x = -.45; g.add(pata);
  return sombras(g);
}

/* 05 · Viajes: pasaporte de cuero con dorado en relieve, tapas y bloque de páginas */
export function pasaporte(fuente) {
  const g = new THREE.Group(); const p = T.portadaPasaporte(fuente);
  const tapa = new THREE.MeshStandardMaterial({ map: p.map, metalnessMap: p.metal, roughnessMap: p.rough, metalness: 1, roughness: 1 });
  const lado = M.mate(0x251b33, .7);
  const del = new THREE.Mesh(new RoundedBoxGeometry(.9, 1.26, .028, 3, .012), [lado, lado, lado, lado, tapa, lado]); del.position.z = .035; g.add(del);
  const tra = new THREE.Mesh(new RoundedBoxGeometry(.9, 1.26, .028, 3, .012), lado); tra.position.z = -.035; g.add(tra);
  const pag = new THREE.Mesh(new THREE.BoxGeometry(.86, 1.22, .05), new THREE.MeshStandardMaterial({ map: T.paginas(), roughness: .9 })); g.add(pag);
  const cinta = new THREE.Mesh(new THREE.BoxGeometry(.04, .3, .005), M.mate(0x8b2a2a, .6)); cinta.position.set(.18, -.72, 0); g.add(cinta);
  g.rotation.z = -.12;
  return sombras(g);
}

/* 06 · Mi libro: tapa dura de tela, lomo redondo, bloque de páginas y título dorado */
export function libro(fuente) {
  const g = new THREE.Group(); const p = T.portadaLibro(fuente), lm = T.lomoLibro(fuente);
  const tela = M.mate(0x24211e, .78);
  const port = new THREE.MeshStandardMaterial({ map: p.map, metalnessMap: p.metal, roughnessMap: p.rough, metalness: 1, roughness: 1 });
  const W = 1.25, H = 1.75, D = .3;
  const del = new THREE.Mesh(new RoundedBoxGeometry(W, H, .045, 3, .015), [tela, tela, tela, tela, port, tela]); del.position.z = D / 2; g.add(del);
  const tra = new THREE.Mesh(new RoundedBoxGeometry(W, H, .045, 3, .015), tela); tra.position.z = -D / 2; g.add(tra);
  const pg = T.paginas(); pg.wrapS = pg.wrapT = THREE.RepeatWrapping; pg.repeat.set(1, 3);
  const bloque = new THREE.Mesh(new THREE.BoxGeometry(W - .06, H - .07, D - .03), new THREE.MeshStandardMaterial({ map: pg, roughness: .9 })); bloque.position.x = .01; g.add(bloque);
  const lomo = new THREE.Mesh(new THREE.CylinderGeometry(D / 2 + .02, D / 2 + .02, H, 32, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ map: lm.map, metalnessMap: lm.metal, roughnessMap: lm.rough, metalness: 1, roughness: 1, side: THREE.DoubleSide }));
  lomo.position.x = -W / 2; g.add(lomo);
  return sombras(g);
}

/* 08 · Emprender: bombilla-cohete. Cristal real, filamento incandescente, casquillo de latón, aletas y llama */
export function bombilla() {
  const g = new THREE.Group();
  const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const a = t * Math.PI; const r = t < .62 ? Math.sin(t / .62 * Math.PI * .5 + .2) * .55 : .55 - (t - .62) / .38 * .33; prof.push(new THREE.Vector2(Math.max(.001, r), t * 1.2)); }
  prof[0].x = .001; prof.reverse();
  const vidrio = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshPhysicalMaterial({ color: 0xfffaf0, metalness: 0, roughness: .03, transmission: 1, thickness: .25, ior: 1.45, transparent: true }));
  vidrio.rotation.x = Math.PI; vidrio.position.y = 1.2; g.add(vidrio);
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.12, .2], [-.08, .5], [-.03, .42], [.02, .55], [.06, .43], [.12, .2]].map(p => new THREE.Vector3(p[0], p[1] + .25, 0))), 40, .012, 8), new THREE.MeshStandardMaterial({ color: 0xffb04a, emissive: 0xffa040, emissiveIntensity: 4 }));
  g.add(fil);
  const brillo = new THREE.PointLight(0xffc27a, 1.2, 2.5); brillo.position.y = .7; g.add(brillo); g.userData.brillo = brillo;
  const rosca = []; for (let i = 0; i <= 16; i++) rosca.push(new THREE.Vector2(.24 + (i % 2 ? .025 : 0), -i * .025));
  const cas = new THREE.Mesh(new THREE.LatheGeometry(rosca, 32), M.laton()); cas.position.y = .02; g.add(cas);
  const pun = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), M.cristalNegro()); pun.position.y = -.4; pun.scale.y = .6; g.add(pun);
  const ala = new THREE.Shape(); ala.moveTo(0, 0); ala.lineTo(.34, -.42); ala.lineTo(.34, -.62); ala.lineTo(0, -.32); ala.lineTo(0, 0);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(ala, { depth: .03, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 }), M.ceramica(0xc8471f)); m.position.y = .05; const p = new THREE.Group(); m.position.x = .2; p.add(m); p.rotation.y = i * Math.PI * 2 / 3; g.add(p); }
  const llama = new THREE.Group(); llama.position.y = -.48;
  const l1 = new THREE.Mesh(new THREE.ConeGeometry(.15, .55, 24), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .9, toneMapped: false })); l1.rotation.x = Math.PI; l1.position.y = -.27; llama.add(l1);
  const l2 = new THREE.Mesh(new THREE.ConeGeometry(.08, .32, 20), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false })); l2.rotation.x = Math.PI; l2.position.y = -.17; llama.add(l2);
  g.add(llama); g.userData.llama = llama;
  for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(new THREE.SphereGeometry(.14 + Math.random() * .08, 16, 12), M.mate(0xf4f0e6, .95)); const a = i / 5 * Math.PI * 2; n.position.set(Math.cos(a) * .22, -1.02 - Math.random() * .08, Math.sin(a) * .22); g.add(n); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.material.transmission ? false : true; o.receiveShadow = true; } });
  return g;
}

/* 09 · Negocio: maletín de cuero con asa, costuras y cierres de latón */
export function maletin() {
  const g = new THREE.Group(); const cu = new THREE.MeshStandardMaterial({ map: T.cuero('#83522f'), roughness: .52 });
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(1.55, 1.05, .46, 6, .09), cu); g.add(cuerpo);
  const solapa = new THREE.Mesh(new RoundedBoxGeometry(1.57, .36, .48, 4, .06), new THREE.MeshStandardMaterial({ map: T.cuero('#6f4325'), roughness: .5 })); solapa.position.y = .36; g.add(solapa);
  const curva = new THREE.CatmullRomCurve3([[-.32, .5], [-.3, .72], [-.15, .8], [.15, .8], [.3, .72], [.32, .5]].map(p => new THREE.Vector3(p[0], p[1], 0)));
  const asa = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .045, 12), new THREE.MeshStandardMaterial({ map: T.cuero('#5e381f'), roughness: .5 })); g.add(asa);
  for (const sx of [-1, 1]) {
    const pie = new THREE.Mesh(new RoundedBoxGeometry(.12, .07, .1, 2, .02), M.laton()); pie.position.set(sx * .32, .54, 0); g.add(pie);
    const cie = new THREE.Mesh(new RoundedBoxGeometry(.16, .12, .05, 3, .02), M.laton()); cie.position.set(sx * .4, .24, .25); g.add(cie);
  }
  const cos = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.44, .94, .47)), new THREE.LineDashedMaterial({ color: 0xe8d2b0, dashSize: .03, gapSize: .025 })); cos.computeLineDistances(); g.add(cos);
  return sombras(g);
}

/* 07 · Contacto: la «i» de cerámica esmaltada */
export function icono(contorno) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(extruir(contorno, 1.0, .26, .06), M.ceramica(0xd5501c)); g.add(m);
  return sombras(g);
}

/* Núcleo: el logotipo en 3D sobre un plato de cerámica */
export function nucleo(cT, cP) {
  const g = new THREE.Group();
  const letras = new THREE.Mesh(extruir(cT, 3.2, .16, .02), new THREE.MeshPhysicalMaterial({ color: 0x15130f, roughness: .32, metalness: .1, clearcoat: 1, clearcoatRoughness: .12 }));
  const punto = new THREE.Mesh(extruir(cP, 3.2, .16, .02), M.ceramica(0x4a5d4e));
  const logo = new THREE.Group(); logo.add(letras, punto); logo.position.y = .55; g.add(logo); g.userData.logo = logo;
  const pl = []; [[0, 0], [1.25, 0], [1.4, .03], [1.62, .12], [1.68, .13], [1.7, .11]].forEach(p => pl.push(new THREE.Vector2(p[0], p[1])));
  const plato = new THREE.Mesh(new THREE.LatheGeometry(pl, 96), M.ceramica(0xf6f2ea)); plato.position.y = -.25; g.add(plato);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.5, .012, 8, 128), new THREE.MeshStandardMaterial({ color: 0x4a5d4e, roughness: .4 })); aro.rotation.x = Math.PI / 2; aro.position.y = -.15; g.add(aro);
  return sombras(g);
}
