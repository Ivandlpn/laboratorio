import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
 * Vehículos de carretera (SUPUESTO: tipos genéricos, sin marca). Adelante = +Z, suelo en y = 0, medidas en metros.
 * La carrocería se teje por secciones (perfil lateral, planta redondeada, pasos de rueda, cristales y montantes) en lugar de cajas.
 * Todo va fundido en cuatro mallas por vehículo: pintura, el resto (color y acabado por vértice) y un eje de ruedas que gira por cada eje.
 */

// ---- Material único con acabado por vértice: aMat = (rugosidad, metal, luz propia) ----
const U_NOCHE = { value: 0 };
/** 0 de día, 1 de noche: enciende faros, pilotos e interior. */
export function setNocheVehiculos(v) { U_NOCHE.value = v; }
const matResto = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
matResto.onBeforeCompile = (sh) => {
  sh.uniforms.uNocheV = U_NOCHE;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat;\nvarying vec3 vMatV;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMatV = aMat;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMatV;\nuniform float uNocheV;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMatV.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMatV.y;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vMatV.z * mix(0.12, 3.2, uNocheV);');
};
matResto.userData.compartida = true;
const pinturas = new Map();
function pintura(color) {
  if (!pinturas.has(color)) {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.08 });
    m.userData.compartida = true;
    pinturas.set(color, m);
  }
  return pinturas.get(color);
}

// Acabados: color, rugosidad, metal, luz propia
const AC = {
  cristal: ['#10171d', 0.06, 0.15, 0], plastico: ['#1a1c1f', 0.72, 0.05, 0], goma: ['#131416', 0.9, 0, 0], hueco: ['#08090a', 1, 0, 0],
  llanta: ['#a9afb6', 0.32, 0.85, 0], llantaOsc: ['#3a3e44', 0.4, 0.7, 0], cromo: ['#c9cdd2', 0.2, 0.95, 0], disco: ['#6a6d70', 0.45, 0.8, 0],
  faro: ['#f4f3ea', 0.12, 0.1, 1], piloto: ['#8f0d10', 0.2, 0.05, 1], ambar: ['#c9730f', 0.25, 0.05, 0.25], matricula: ['#eef0ec', 0.5, 0, 0.1],
  letra: ['#15171a', 0.6, 0, 0], azul: ['#1c3fa0', 0.5, 0, 0], chasis: ['#26282b', 0.7, 0.4, 0], blanco: ['#d8dbdc', 0.5, 0.1, 0], lona: ['#b9bec2', 0.75, 0, 0],
  naranja: ['#e06a12', 0.5, 0.05, 0.15], asiento: ['#23262a', 0.9, 0, 0], tierra: ['#6b5a44', 0.95, 0, 0], rojo: ['#a01517', 0.5, 0.1, 0],
  piel: ['#b98a68', 0.75, 0, 0], pantalon: ['#28344a', 0.88, 0, 0], pelo: ['#2a1d14', 0.9, 0, 0], reflectante: ['#d5d9dc', 0.25, 0.3, 0.2],
};
const _c = new THREE.Color();
/** Acumula piezas ya colocadas, cada una con su acabado, para fundirlas en una sola geometría. */
class Piezas {
  constructor() { this.lista = []; }
  pon(geo, acabado, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const [color, rug, met, luz] = Array.isArray(acabado) ? acabado : AC[acabado];
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), am = new Float32Array(n * 3);
    _c.set(color);
    for (let i = 0; i < n; i++) { col.set([_c.r, _c.g, _c.b], i * 3); am.set([rug, met, luz], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(am, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aMat'].includes(k)) g.deleteAttribute(k);
    this.lista.push(g);
    return this;
  }
  /** Igual a los dos lados (x y -x). */
  par(geo, acabado, x, y, z, rx = 0, ry = 0, rz = 0) { return this.pon(geo, acabado, x, y, z, rx, ry, rz).pon(geo, acabado, -x, y, z, rx, -ry, -rz); }
  fundir() { const g = mergeGeometries(this.lista); g.userData.compartida = true; return g; }
}
const caja = (w, h, l) => new THREE.BoxGeometry(w, h, l);
/** Caja con aristas redondeadas (chaflán de r) */
function cajaR(w, h, l, r = 0.05, pasos = 2) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, Math.PI / 2);
  s.lineTo(-a, b + r); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  const c = Math.min(r, l / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, l - 2 * c), bevelEnabled: true, bevelThickness: c, bevelSize: c * 0.6, bevelOffset: -c * 0.6, bevelSegments: pasos, curveSegments: 3 });
  return g.translate(0, 0, -(l - 2 * c) / 2);
}
const cil = (r, l, n = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n);
const cilX = (r, l, n = 18) => new THREE.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2);

// ---- Ruedas: neumático con flanco redondeado, llanta de radios, disco y buje. Un eje = dos ruedas en una sola malla ----
const cacheEjes = new Map();
function geoEje(R, ancho, via, tipo = 'turismo', gemela = false) {
  const k = [R, ancho, via, tipo, gemela].join();
  if (cacheEjes.has(k)) return cacheEjes.get(k);
  const p = new Piezas(), h = ancho / 2, rL = R * (tipo === 'turismo' ? 0.66 : tipo === 'tractor' ? 0.56 : 0.58);
  const goma = new THREE.LatheGeometry([[rL, -h * 0.82], [R * 0.86, -h], [R * 0.96, -h * 0.9], [R, -h * 0.66], [R, h * 0.66], [R * 0.96, h * 0.9], [R * 0.86, h], [rL, h * 0.82]]
    .map(([r, y]) => new THREE.Vector2(r, y)), 24).rotateZ(-Math.PI / 2);
  for (const s of [-1, 1]) {
    const x = s * via / 2;
    for (const dx of gemela ? [0, -s * (ancho + 0.05)] : [0]) p.pon(goma, 'goma', x + dx, 0, 0);
    if (tipo === 'tractor') {      // tacos de la cubierta agrícola
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; for (const l of [-1, 1]) p.pon(caja(h * 0.95, 0.07, 0.1).rotateY(l * 0.6), 'goma', x + l * h * 0.46, R * Math.cos(a + l * 0.09), R * Math.sin(a + l * 0.09), a + l * 0.09); }
      p.pon(cilX(rL, ancho * 0.5, 20), ['#c9b21a', 0.5, 0.2, 0], x, 0, 0).pon(cilX(rL * 0.4, ancho * 0.8, 12), ['#a8920f', 0.5, 0.3, 0], x, 0, 0);
      continue;
    }
    const cara = x + s * h * 0.55;
    p.pon(new THREE.CylinderGeometry(rL, rL, h * 1.5, 24, 1, true).rotateZ(Math.PI / 2), 'llantaOsc', x, 0, 0);
    p.pon(cilX(rL * 0.98, 0.02, 20), 'hueco', x - s * h * 0.1, 0, 0);
    p.pon(new THREE.TorusGeometry(rL * 0.96, R * 0.035, 6, 24).rotateY(Math.PI / 2), 'llanta', x + s * h * 0.8, 0, 0);
    if (tipo === 'turismo') {
      p.pon(cilX(rL * 0.7, 0.02, 18), 'disco', x + s * h * 0.05, 0, 0);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        for (const b of [-0.13, 0.13]) p.pon(caja(0.035, rL * 0.96, 0.034), 'llanta', cara, Math.cos(a + b) * rL * 0.48, Math.sin(a + b) * rL * 0.48, a + b);
      }
      p.pon(cilX(rL * 0.2, 0.05, 12), 'llanta', cara, 0, 0);
    } else {                         // camión y autobús: llanta de chapa con ventanas, corona de tuercas y buje
      p.pon(cilX(rL * 0.95, 0.03, 24), 'llanta', x + s * h * (gemela ? 0.0 : 0.62), 0, 0);
      p.pon(cilX(rL * 0.42, h * 0.6, 14), gemela ? 'chasis' : 'llanta', x + s * h * (gemela ? 0.3 : 0.7), 0, 0);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, xx = x + s * h * (gemela ? 0.03 : 0.66);
        p.pon(cilX(rL * 0.1, 0.03, 8), 'hueco', xx, Math.cos(a) * rL * 0.74, Math.sin(a) * rL * 0.74);
        p.pon(cilX(0.014, 0.05, 6), 'cromo', xx + s * 0.01, Math.cos(a + 0.3) * rL * 0.5, Math.sin(a + 0.3) * rL * 0.5);
      }
    }
  }
  const g = p.fundir();
  cacheEjes.set(k, g);
  return g;
}

// ---- Carrocería por secciones ----
/** Interpola una lista [[z, v], …] con z creciente, sin picos (cosenoidal entre nudos). */
function curva(t, z) {
  if (z <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (z <= t[i][0]) {
    const u = (z - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
    return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (t[i][2] ? u : u * u * (3 - 2 * u));
  }
  return t[t.length - 1][1];
}
/**
 * d: { L, W, techo: [[z, y]] perfil superior, cintura: [[z, y]], cabina: [z trasera, z trasera del techo, z delantera del techo, z base del
 *      parabrisas], cristales: [[z0, z1]] laterales, ruedas: [z…], R, bajo, wTecho }
 */
function carroceria(d) {
  const zs = new Set(), h = d.L / 2, Ra = d.R + 0.055;
  const meter = (a, b, n) => { for (let i = 0; i <= n; i++) zs.add(+(a + (b - a) * i / n).toFixed(4)); };
  for (const e of [-1, 1]) for (const k of [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.42]) zs.add(+(e * (h - k)).toFixed(4));
  for (const z of d.ruedas) for (let i = -8; i <= 8; i++) zs.add(+(z + Ra * Math.sin(i / 8 * Math.PI / 2)).toFixed(4));
  meter(d.cabina[0], d.cabina[1], 6); meter(d.cabina[1], d.cabina[2], 8); meter(d.cabina[2], d.cabina[3], 7);
  for (const [a, b] of d.cristales) { zs.add(a); zs.add(b); }
  for (const [z] of d.techo) zs.add(z);
  const Z = [...zs].sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > 0.008 || d.cristales.flat().includes(z));
  const esquina = (z) => { const k = Math.max(0, 1 - (h - Math.abs(z)) / 0.42); return 1 - (z > 0 ? d.morro ?? 0.16 : d.cola ?? 0.1) * k * k; };
  const secc = Z.map((z) => {
    const w = d.W / 2 * esquina(z), yT = curva(d.techo, z), yB = Math.min(curva(d.cintura, z), yT - 0.015);
    // Cuánto cabina hay en esta sección (0 en capó y maletero, 1 bajo el techo)
    const [c0, c1, c2, c3] = d.cabina, c = z <= c0 || z >= c3 ? 0 : z < c1 ? (z - c0) / (c1 - c0) : z > c2 ? (c3 - z) / (c3 - c2) : 1;
    const xr = w * (0.93 * (1 - c) + d.wTecho * c), caida = 0.03 + 0.035 * c;
    let bajo = d.bajo + (1 - esquina(z)) * 0.5;
    for (const zr of d.ruedas) { const t = Ra * Ra - (z - zr) ** 2; if (t > 0) bajo = Math.max(bajo, d.R + Math.sqrt(t)); }
    const yb = yB - 0.05, tramo = Math.max(0.02, yb - bajo);
    return { z, c, pts: [[0, yT], [xr * 0.45, yT - caida * 0.12], [xr * 0.8, yT - caida * 0.45], [xr * 0.94, yT - caida * 0.8], [xr, yT - caida * 1.3],
      [w * 0.955, yB], [w * 0.985, yb], [w, yb - tramo * 0.3], [w * 0.985, yb - tramo * 0.62], [w * 0.965, bajo + Math.min(0.05, tramo * 0.2)], [w * 0.93, bajo]] };
  });
  // Morro y zaga curvos en planta: los costados quedan más atrás que el centro
  const comba = (z, x) => Math.sign(z) * (z > 0 ? 0.17 : 0.08) * Math.max(0, 1 - (h - Math.abs(z)) / 0.6) ** 1.5 * (x / (d.W / 2)) ** 2;
  const pint = { p: [], i: [] }, vid = { p: [], i: [] };
  // Cada paño lleva sus vértices: caras contiguas con el mismo material comparten índice y quedan suaves
  const mapa = new Map();
  const vert = (o, is, j, s, paño) => {
    const k = `${o === vid ? 'v' : 'p'}${is},${j},${s},${paño}`;
    if (mapa.has(k)) return mapa.get(k);
    const q = secc[is].pts[j], n = o.p.length / 3;
    o.p.push(q[0] * s, q[1], secc[is].z - comba(secc[is].z, q[0])); mapa.set(k, n); return n;
  };
  const dentroCristal = (za, zb) => d.cristales.some(([a, b]) => za >= a - 1e-3 && zb <= b + 1e-3);
  for (let is = 0; is + 1 < secc.length; is++) {
    const A = secc[is], B = secc[is + 1], zm = (A.z + B.z) / 2;
    for (let j = 0; j < 10; j++) for (const s of [1, -1]) {
      const enParabrisas = zm > d.cabina[2] + 0.02 && zm < d.cabina[3] - 0.03, enLuneta = d.luneta !== false && zm < d.cabina[1] - 0.02 && zm > d.cabina[0] + 0.05;
      const cristal = (j < 3 && (enParabrisas || enLuneta)) || (j === 4 && dentroCristal(A.z, B.z));
      const o = cristal ? vid : pint, paño = cristal ? (j === 4 ? 'l' : 't') : j <= 4 ? 'a' : j <= 6 ? 'b' : 'c';
      const a = vert(o, is, j, s, paño), b = vert(o, is, j + 1, s, paño), c = vert(o, is + 1, j + 1, s, paño), e = vert(o, is + 1, j, s, paño);
      if (s > 0) o.i.push(a, c, b, a, e, c); else o.i.push(a, b, c, a, c, e);
    }
  }
  for (const [is, e] of [[0, -1], [secc.length - 1, 1]]) {      // tapas de morro y zaga
    const base = pint.p.length / 3, P = secc[is].pts, z = secc[is].z, U = [1, 0.75, 0.45, 0, -0.45, -0.75, -1], n = P.length;
    for (const u of U) for (const q of P) pint.p.push(q[0] * u, q[1], z - comba(z, q[0] * u));
    for (let c = 0; c + 1 < U.length; c++) for (let j = 0; j + 1 < n; j++) {
      const a = base + c * n + j, b = a + 1, f = a + n, g = f + 1;
      if (e > 0) pint.i.push(a, g, b, a, f, g); else pint.i.push(a, b, g, a, g, f);
    }
  }
  const hacer = (o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setIndex(o.i); g.computeVertexNormals();
    return g;
  };
  const enZ = (z) => { let i = 0; while (i < secc.length - 2 && secc[i + 1].z < z) i++; const a = secc[i], b = secc[i + 1], u = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z))); return a.pts.map((q, k) => [q[0] + (b.pts[k][0] - q[0]) * u, q[1] + (b.pts[k][1] - q[1]) * u]); };
  return { pintura: hacer(pint), vidrio: hacer(vid), enZ };
}

function matricula(p, y, z, atras) {
  const e = atras ? -1 : 1;
  p.pon(cajaR(0.52, 0.11, 0.015, 0.006, 1), 'matricula', 0, y, z).pon(caja(0.04, 0.1, 0.004), 'azul', -0.236 * e, y, z + e * 0.008);
  for (let i = 0; i < 7; i++) p.pon(caja(0.034, 0.066, 0.004), 'letra', e * (-0.17 + i * 0.053 + (i > 3 ? 0.03 : 0)), y, z + e * 0.008);
}
/** Turismos y furgonetas: d como en carroceria() más { faroY, pilotoY, calandra, barras } */
function modeloTurismo(d) {
  const c = carroceria(d), p = new Piezas(), h = d.L / 2, w = d.W / 2;
  p.pon(c.vidrio, 'cristal');
  // Bajos, pasos de rueda y ejes
  p.pon(caja(d.W * 0.8, 0.12, d.L * 0.86), 'hueco', 0, d.bajo + 0.05, 0);
  for (const z of d.ruedas) p.par(new THREE.CylinderGeometry(d.R + 0.05, d.R + 0.05, 0.3, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 'hueco', w - 0.2, d.R, z);
  for (const z of d.ruedas) p.par(new THREE.TorusGeometry(d.R + 0.052, 0.014, 5, 20, Math.PI).rotateY(Math.PI / 2), 'plastico', w * 0.965, d.R, z);
  // Faldones y paragolpes
  p.par(cajaR(0.07, 0.11, d.ruedas[0] - d.ruedas[1] - 2 * d.R - 0.12, 0.03), 'plastico', w * 0.95, d.bajo + 0.04, (d.ruedas[0] + d.ruedas[1]) / 2);
  p.pon(cajaR(d.W * 0.44, 0.17, 0.12, 0.05), 'plastico', 0, d.bajo + 0.09, h - 0.035).par(cajaR(0.36, 0.17, 0.12, 0.05), 'plastico', w * 0.6, d.bajo + 0.09, h - 0.095, 0, 0.3);
  p.pon(cajaR(d.W * 0.5, 0.2, 0.12, 0.05), 'plastico', 0, d.bajo + 0.12, -h + 0.035).par(cajaR(0.32, 0.2, 0.12, 0.05), 'plastico', w * 0.64, d.bajo + 0.12, -h + 0.065, 0, -0.16);
  // Calandra con lamas, emblema genérico
  const yC = d.faroY - 0.02;
  p.pon(cajaR(d.W * 0.42, 0.15, 0.05, 0.03), 'hueco', 0, yC, h - 0.005);
  for (const dy of [-0.045, 0, 0.045]) p.pon(caja(d.W * 0.39, 0.012, 0.02), 'cromo', 0, yC + dy, h + 0.018);
  p.pon(cil(0.045, 0.02, 16).rotateX(Math.PI / 2), 'cromo', 0, yC + (d.furgon ? 0.16 : 0.0), h + 0.026);
  matricula(p, d.bajo + 0.19, h + 0.035, false); matricula(p, d.matY ?? d.bajo + 0.42, -h - 0.012, true);
  // Ópticas: carcasa negra que dobla la esquina, óptica clara y luz diurna
  const gF = cajaR(0.36, 0.13, 0.16, 0.045, 3), gP = d.furgon ? cajaR(0.1, 0.5, 0.12, 0.04, 2) : cajaR(0.34, 0.13, 0.13, 0.04, 3);
  p.par(gF, 'hueco', w * 0.7, d.faroY, h - 0.17, 0, 0.44).par(cajaR(0.27, 0.075, 0.14, 0.03, 2), 'faro', w * 0.7, d.faroY + 0.005, h - 0.149, 0, 0.44);
  p.par(caja(0.05, 0.03, 0.1), 'ambar', w * 0.885, d.faroY - 0.02, h - 0.3, 0, 0.9);
  p.par(gP, 'piloto', d.furgon ? w * 0.9 : w * 0.74, d.pilotoY, -h + 0.095, 0, -0.3).par(caja(0.12, 0.035, 0.02), 'ambar', d.furgon ? w * 0.88 : w * 0.66, d.pilotoY - (d.furgon ? 0.17 : 0.03), -h + 0.022, 0, -0.3);
  p.pon(caja(0.3, 0.025, 0.03), 'piloto', 0, curva(d.techo, d.cabina[1]) - 0.07, d.cabina[1] - 0.09);
  // Molduras: cintura, juntas de puertas, tiradores
  const linea = (z) => { const s = c.enZ(z), pts = s.slice(5, 10); for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); p.par(caja(0.006, l, 0.011), 'hueco', (x0 + x1) / 2 + 0.001, (y0 + y1) / 2, z, 0, 0, Math.atan2(-(x1 - x0), y1 - y0) + Math.PI); } };
  for (const z of d.puertas) linea(z);
  for (const z of d.tiradores) { const s = c.enZ(z); p.par(cajaR(0.03, 0.03, 0.19, 0.012, 1), d.furgon ? 'plastico' : 'cromo', s[7][0] + 0.004, s[6][1] - 0.1, z); }
  for (const [a, b] of d.cristales) for (let i = 0; i < 4; i++) { const z = a + (b - a) * (i + 0.5) / 4, s = c.enZ(z); p.par(caja(0.012, 0.018, (b - a) / 4 + 0.004), 'cromo', s[5][0] + 0.003, s[5][1] + 0.004, z); }
  // Retrovisores con brazo, limpias, antena y escape
  const zR = d.cabina[3] - (d.furgon ? 0.32 : 0.62), sR = c.enZ(zR);
  p.par(cajaR(d.furgon ? 0.16 : 0.2, d.furgon ? 0.32 : 0.13, 0.1, 0.04), 'plastico', sR[5][0] + 0.13, sR[5][1] + (d.furgon ? 0.2 : 0.09), zR).par(caja(0.12, 0.03, 0.05), 'plastico', sR[5][0] + 0.02, sR[5][1] + 0.04, zR);
  const yP = curva(d.techo, d.cabina[3] - 0.08);
  p.pon(caja(0.55, 0.012, 0.018), 'hueco', 0.12, yP + 0.045, d.cabina[3] - 0.1, 0, 0.12).pon(caja(0.5, 0.012, 0.018), 'hueco', -0.42, yP + 0.045, d.cabina[3] - 0.1, 0, 0.12);
  p.pon(cil(0.006, 0.18, 5, 0.003), 'hueco', 0, curva(d.techo, d.cabina[1] + 0.12) + 0.07, d.cabina[1] + 0.12, -0.7);
  p.pon(cil(0.03, 0.12, 10).rotateX(Math.PI / 2), 'cromo', -w * 0.55, d.bajo + 0.02, -h - 0.02);
  if (d.barras) {
    const z0 = d.cabina[1] + 0.12, z1 = d.cabina[2] - 0.1, a = c.enZ(z0)[3], b = c.enZ(z1)[3];
    p.par(cajaR(0.035, 0.035, z1 - z0, 0.012, 1), 'llantaOsc', (a[0] + b[0]) / 2 - 0.02, (a[1] + b[1]) / 2 + 0.045, (z0 + z1) / 2, Math.atan2(a[1] - b[1], z1 - z0));
    for (const [z, q] of [[z0 + 0.06, a], [z1 - 0.06, b]]) p.par(caja(0.03, 0.06, 0.07), 'llantaOsc', q[0] - 0.02, q[1] + 0.015, z);
  }
  const pint = c.pintura; pint.userData.compartida = true;
  return { pintura: pint, resto: p.fundir(), ejes: d.ruedas.map((z) => ({ geo: geoEje(d.R, d.R > 0.35 ? 0.24 : 0.21, d.W - 0.25), z, R: d.R })), largo: d.L };
}

const TURISMOS = {
  compacto: { L: 4.25, W: 1.79, R: 0.32, bajo: 0.2, ruedas: [1.3, -1.31], wTecho: 0.74, faroY: 0.66, pilotoY: 0.86,
    techo: [[-2.125, 0.86], [-2.02, 0.99], [-1.92, 1.05], [-1.5, 1.38], [-0.9, 1.46], [0.05, 1.47], [0.95, 1.0], [1.6, 0.89], [2.0, 0.76], [2.125, 0.6]],
    cintura: [[-2.125, 0.8], [-1.6, 0.98], [0.9, 0.93], [1.6, 0.86], [2.125, 0.58]], cabina: [-1.95, -1.42, 0.12, 0.99],
    cristales: [[-1.32, -0.92], [-0.86, -0.12], [-0.06, 0.72]], puertas: [-0.98, -0.09, 0.86], tiradores: [-0.78, 0.08] },
  berlina: { L: 4.72, W: 1.84, R: 0.335, bajo: 0.19, ruedas: [1.42, -1.42], wTecho: 0.72, faroY: 0.66, pilotoY: 0.86,
    techo: [[-2.36, 0.82], [-2.26, 1.0], [-1.72, 1.06], [-0.95, 1.36], [-0.4, 1.44], [0.12, 1.43], [1.08, 0.99], [1.8, 0.88], [2.24, 0.74], [2.36, 0.58]],
    cintura: [[-2.36, 0.78], [-1.8, 0.98], [1.0, 0.92], [1.8, 0.84], [2.36, 0.56]], cabina: [-1.78, -0.92, 0.16, 1.12],
    cristales: [[-1.18, -0.92], [-0.86, -0.12], [-0.06, 0.82]], puertas: [-0.98, -0.09, 0.95], tiradores: [-0.78, 0.08] },
  suv: { L: 4.5, W: 1.87, R: 0.365, bajo: 0.26, ruedas: [1.34, -1.36], wTecho: 0.77, faroY: 0.8, pilotoY: 1.0, barras: true,
    techo: [[-2.25, 1.0], [-2.16, 1.12], [-2.06, 1.18], [-1.7, 1.58], [-1.0, 1.66], [0.05, 1.65], [0.95, 1.17], [1.65, 1.06], [2.1, 0.92], [2.25, 0.72]],
    cintura: [[-2.25, 0.94], [-1.7, 1.13], [0.9, 1.08], [1.65, 1.01], [2.25, 0.7]], cabina: [-2.1, -1.66, 0.12, 0.99],
    cristales: [[-1.5, -1.02], [-0.94, -0.14], [-0.08, 0.72]], puertas: [-1.02, -0.11, 0.86], tiradores: [-0.82, 0.06] },
  furgoneta: { L: 5.3, W: 1.98, R: 0.34, bajo: 0.23, ruedas: [1.72, -1.55], wTecho: 0.88, faroY: 0.86, pilotoY: 1.15, furgon: true, luneta: false, matY: 0.62, morro: 0.13, cola: 0.04,
    techo: [[-2.65, 1.9], [-2.58, 1.96], [-1.0, 2.0], [0.95, 1.98], [1.15, 1.93], [2.1, 1.22], [2.45, 1.06], [2.65, 0.78]],
    cintura: [[-2.65, 1.2], [1.5, 1.16], [2.1, 1.12], [2.65, 0.76]], cabina: [-2.62, -2.52, 1.12, 2.14],
    cristales: [[0.78, 1.72]], puertas: [-0.55, 0.7, 1.84], tiradores: [0.86, -0.42] },
};

/** Conjunto de tractora y semirremolque de lona o frigorífico (16,3 m) */
function modeloCamion(frigo) {
  const p = new Piezas(), cab = [];
  const R = 0.5, z0 = 8.15;                       // morro
  // Cabina: alzado lateral con parabrisas tendido y deflector
  const s = new THREE.Shape();
  s.moveTo(0, 0.62); s.lineTo(0.04, 1.7); s.quadraticCurveTo(0.08, 1.86, 0.2, 2.6); s.quadraticCurveTo(0.3, 2.95, 0.62, 3.25); s.quadraticCurveTo(0.95, 3.55, 1.5, 3.6); s.lineTo(2.2, 3.6); s.lineTo(2.2, 1.05);
  s.lineTo(2.08, 1.05); s.absarc(1.42, 0.5, 0.66, 0.98, Math.PI - 0.2, false); s.closePath();
  const gCab = new THREE.ExtrudeGeometry(s, { depth: 2.26, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.09, bevelOffset: -0.06, bevelSegments: 4, curveSegments: 8 });
  gCab.rotateY(Math.PI / 2).translate(-1.13, 0, z0);       // x del perfil → -z
  cab.push(gCab.index ? gCab.toNonIndexed() : gCab);
  // Parabrisas, ventanas, visera, calandra, faros, peldaños y espejos
  p.pon(cajaR(2.16, 0.98, 0.05, 0.08, 2), 'cristal', 0, 2.2, z0 + 0.0, -0.13).pon(cajaR(2.3, 0.14, 0.34, 0.05, 2), 'cristal', 0, 2.84, z0 + 0.08, 0.15);
  p.par(cajaR(0.03, 0.72, 0.82, 0.05, 2), 'cristal', 1.245, 2.22, z0 - 0.78).par(caja(0.012, 1.95, 0.014), 'hueco', 1.246, 1.75, z0 - 1.26).par(caja(0.012, 1.95, 0.014), 'hueco', 1.246, 1.75, z0 - 0.28);
  p.pon(cajaR(1.7, 0.78, 0.05, 0.06, 2), 'hueco', 0, 1.22, z0 + 0.03);
  for (let i = 0; i < 6; i++) p.pon(caja(1.62, 0.03, 0.04), 'chasis', 0, 0.92 + i * 0.12, z0 + 0.06);
  p.pon(cajaR(2.44, 0.34, 0.2, 0.08), 'plastico', 0, 0.52, z0 - 0.02);
  p.par(cajaR(0.42, 0.2, 0.14, 0.05, 3), 'faro', 0.92, 0.72, z0 + 0.03, 0, 0.2).par(caja(0.09, 0.05, 0.1), 'ambar', 1.18, 0.72, z0 - 0.06);
  matricula(p, 0.5, z0 + 0.09, false);
  for (const y of [0.42, 0.72, 1.0]) p.par(cajaR(0.16, 0.05, 0.42, 0.02, 1), 'chasis', 1.14, y, z0 - 0.5);
  p.par(cajaR(0.12, 0.52, 0.24, 0.04), 'plastico', 1.46, 2.42, z0 - 0.1).par(caja(0.24, 0.04, 0.05), 'plastico', 1.3, 2.62, z0 - 0.12).par(cajaR(0.03, 0.04, 0.2, 0.01, 1), 'cromo', 1.25, 1.55, z0 - 1.12);
  for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) p.pon(caja(0.1, 0.03, 0.05), 'ambar', x, 3.44, z0 - 0.92);
  // Tractora: bastidor, depósitos, guardabarros, quinta rueda
  p.par(caja(0.09, 0.26, 5.7), 'chasis', 0.42, 0.86, z0 - 3.2).par(cajaR(0.56, 0.56, 1.15, 0.12, 3), 'cromo', 0.92, 0.72, z0 - 3.15);
  p.par(new THREE.CylinderGeometry(0.58, 0.58, 0.62, 16, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 'plastico', 0.92, 0.52, z0 - 4.95);
  p.pon(caja(1.0, 0.1, 1.0), 'chasis', 0, 1.08, z0 - 4.8);
  // Semirremolque: caja de 13,6 m
  const zc = z0 - 2.72 - 6.8, H = 2.72, yc = 1.2 + H / 2, piel = frigo ? 'blanco' : 'lona';
  p.pon(cajaR(2.52, H, 13.6, 0.03, 1), piel, 0, yc, zc).pon(caja(2.56, 0.13, 13.62), 'chasis', 0, 1.2, zc).pon(caja(2.56, 0.07, 13.62), frigo ? 'llanta' : 'chasis', 0, 1.2 + H, zc);
  if (frigo) {
    p.pon(cajaR(2.0, 1.5, 0.45, 0.08), 'blanco', 0, 3.0, zc + 7.0).pon(caja(1.7, 0.5, 0.04), 'hueco', 0, 3.3, zc + 7.24);
    for (let i = 0; i < 10; i++) p.par(caja(0.012, H - 0.15, 0.02), 'llanta', 1.262, yc, zc - 6.1 + i * 1.36);
  } else {                                    // lona corredera: pliegues, tensores y postes
    for (let i = 0; i < 27; i++) p.par(caja(0.018, H - 0.2, 0.05), ['#aab0b5', 0.8, 0, 0], 1.262, yc, zc - 6.5 + i * 0.5);
    for (let i = 0; i < 20; i++) p.par(caja(0.02, 0.2, 0.035), 'chasis', 1.275, 1.24, zc - 6.4 + i * 0.675);
  }
  // Puertas traseras: cierres, bisagras, bandas reflectantes, pilotos y matrícula
  const zt = zc - 6.8;
  p.pon(caja(0.02, H - 0.1, 0.02), 'hueco', 0, yc, zt - 0.005);
  for (const x of [-0.85, -0.3, 0.3, 0.85]) p.pon(cil(0.017, H - 0.2, 8), 'cromo', x, yc, zt - 0.035);
  for (const y of [1.55, 2.4, 3.4]) p.par(caja(0.16, 0.05, 0.04), 'chasis', 1.16, y, zt - 0.02);
  p.par(caja(0.05, H - 0.2, 0.012), 'reflectante', 1.21, yc, zt - 0.012).pon(caja(2.42, 0.05, 0.012), 'reflectante', 0, 1.2 + H - 0.1, zt - 0.012);
  for (let i = 0; i < 12; i++) p.par(caja(0.012, 0.05, 0.6), 'reflectante', 1.285, 1.2, zc - 6.2 + i * 1.12);
  p.pon(caja(2.4, 0.16, 0.12), 'chasis', 0, 0.62, zt + 0.1).par(cajaR(0.46, 0.14, 0.06, 0.02, 1), 'piloto', 0.92, 0.92, zt + 0.02).pon(caja(1.3, 0.12, 0.04), 'chasis', 0, 0.92, zt + 0.05);
  matricula(p, 0.92, zt - 0.0, true);
  // Bajos: largueros, patas, protección lateral, cajón de palés y guardabarros
  p.par(caja(0.1, 0.32, 12.6), 'chasis', 0.48, 1.0, zc).par(caja(0.14, 0.95, 0.14), 'chasis', 0.78, 0.66, zc + 3.7).par(caja(0.3, 0.06, 0.3), 'chasis', 0.78, 0.2, zc + 3.7);
  for (const y of [0.55, 0.85]) p.par(cajaR(0.04, 0.11, 5.0, 0.01, 1), 'llanta', 1.22, y, zc + 0.6);
  for (const z of [zc - 1.7, zc + 0.6, zc + 2.9]) p.par(caja(0.05, 0.6, 0.07), 'chasis', 1.19, 0.86, z);
  const ejesR = [zc - 2.7, zc - 4.01, zc - 5.32];
  p.pon(caja(2.4, 0.05, 4.1), 'chasis', 0, 1.12, zc - 4.0);
  for (const z of [...ejesR, z0 - 1.42, z0 - 4.95]) p.pon(cilX(0.08, 1.9, 8), 'chasis', 0, R, z);
  const pint = mergeGeometries(cab.map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));
  pint.userData.compartida = true;
  return { pintura: pint, resto: p.fundir(), largo: 16.3,
    ejes: [{ geo: geoEje(R, 0.31, 2.08, 'camion'), z: z0 - 1.42, R }, { geo: geoEje(R, 0.27, 2.16, 'camion', true), z: z0 - 4.95, R }, ...ejesR.map((z) => ({ geo: geoEje(R, 0.36, 2.06, 'camion'), z, R }))] };
}

function modeloAutobus() {
  const p = new Piezas(), R = 0.49, L = 12.2, h = L / 2, W = 2.55;
  // Alzado lateral con pasos de rueda; morro algo tendido
  const izq = new THREE.Shape();
  izq.moveTo(-h, 0.45); izq.lineTo(-h + 0.12, 0.34);
  for (const z of [-3.1, 3.5]) { izq.lineTo(z - 0.6, 0.34); izq.absarc(z, R, 0.6, Math.PI + 0.26, -0.26, true); }
  izq.lineTo(h - 0.12, 0.34); izq.lineTo(h, 0.5); izq.lineTo(h - 0.02, 1.35); izq.quadraticCurveTo(h - 0.1, 2.7, h - 0.42, 3.3); izq.quadraticCurveTo(h - 0.55, 3.5, h - 0.9, 3.5);
  izq.lineTo(-h + 0.35, 3.5); izq.quadraticCurveTo(-h, 3.5, -h, 3.2); izq.closePath();
  const g = new THREE.ExtrudeGeometry(izq, { depth: W - 0.26, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelOffset: -0.1, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -(W - 0.26) / 2).rotateY(-Math.PI / 2);          // x del perfil → +z
  const pint = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(pint.attributes)) if (k !== 'position' && k !== 'normal') pint.deleteAttribute(k);
  pint.userData.compartida = true;
  // Lunas laterales corridas con juntas, parabrisas en dos piezas, luneta
  const n = 7, l0 = -5.55, l1 = 4.75, paso = (l1 - l0) / n;
  for (let i = 0; i < n; i++) p.par(cajaR(0.03, 1.12, paso - 0.035, 0.05, 2), 'cristal', W / 2 - 0.005, 2.3, l0 + paso * (i + 0.5));
  p.pon(cajaR(W - 0.2, 1.72, 0.06, 0.1, 2), 'cristal', 0, 2.12, h - 0.1, -0.13).pon(caja(0.03, 1.7, 0.07), 'hueco', 0, 2.12, h - 0.09, -0.13).pon(cajaR(W - 0.45, 0.95, 0.05, 0.08, 2), 'cristal', 0, 2.45, -h - 0.0);
  p.pon(cajaR(1.5, 0.24, 0.06, 0.03, 1), 'hueco', 0, 3.12, h - 0.31, -0.3).pon(caja(1.3, 0.13, 0.02), 'ambar', 0, 3.13, h - 0.27, -0.3);
  // Puertas (lado derecho = -x mirando a +z), maleteros, franja, faros, pilotos, rejilla del motor
  for (const z of [4.9, 0.2]) p.pon(cajaR(0.035, 2.2, z > 4 ? 0.85 : 1.15, 0.04, 2), 'cristal', -W / 2 - 0.004, 1.55, z).pon(caja(0.05, 2.2, 0.03), 'hueco', -W / 2 - 0.004, 1.55, z);
  for (const z of [-1.7, -0.75, 1.55, 2.4]) p.par(caja(0.012, 0.72, 0.015), 'hueco', W / 2 + 0.003, 0.82, z);
  p.par(caja(0.012, 0.07, 10.9), 'llanta', W / 2 + 0.002, 1.28, -0.3).par(caja(0.012, 0.16, 11.2), 'azul', W / 2 + 0.002, 1.5, -0.25);
  p.par(cajaR(0.46, 0.2, 0.14, 0.06, 3), 'faro', 0.92, 0.82, h - 0.05, 0, 0.3).pon(cajaR(1.1, 0.16, 0.05, 0.03, 1), 'hueco', 0, 0.62, h + 0.0).par(caja(0.08, 0.08, 0.08), 'ambar', 1.2, 0.82, h - 0.17);
  p.par(cajaR(0.13, 0.62, 0.07, 0.04, 2), 'piloto', 1.08, 1.25, -h - 0.01).par(caja(0.1, 0.1, 0.03), 'ambar', 1.08, 1.68, -h - 0.02).pon(cajaR(1.5, 0.55, 0.04, 0.03, 1), 'hueco', 0, 1.35, -h);
  for (let i = 0; i < 6; i++) p.pon(caja(1.45, 0.025, 0.03), 'chasis', 0, 1.14 + i * 0.085, -h - 0.02);
  matricula(p, 0.5, h + 0.02, false); matricula(p, 0.72, -h - 0.02, true);
  p.par(cajaR(0.12, 0.42, 0.18, 0.04), 'plastico', 1.42, 2.62, h + 0.18).par(caja(0.3, 0.05, 0.42), 'plastico', 1.28, 2.95, h - 0.0);
  p.pon(cajaR(1.9, 0.26, 2.4, 0.1, 2), 'blanco', 0, 3.6, -1.6).pon(cajaR(1.0, 0.1, 0.8, 0.04, 1), 'plastico', 0, 3.54, 2.6);
  for (const z of [3.5, -3.1]) p.par(cilX(0.58, 0.3, 18), 'hueco', W / 2 - 0.28, R, z);
  p.pon(caja(2.2, 0.3, 11.2), 'hueco', 0, 0.5, 0);
  return { pintura: pint, resto: p.fundir(), largo: L, ejes: [{ geo: geoEje(R, 0.3, 2.16, 'camion'), z: 3.5, R }, { geo: geoEje(R, 0.27, 2.2, 'camion', true), z: -3.1, R }] };
}

function modeloTractor() {
  const p = new Piezas(), cab = [];
  const prep = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
  const s = new THREE.Shape(); s.moveTo(0.05, 1.0); s.lineTo(1.75, 0.95); s.quadraticCurveTo(1.92, 1.2, 1.8, 1.45); s.quadraticCurveTo(1.5, 1.62, 0.05, 1.72); s.closePath();
  const capo = new THREE.ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelOffset: -0.05, bevelSegments: 3 });
  cab.push(prep(capo.translate(0, 0, -0.28).rotateY(-Math.PI / 2)));
  cab.push(prep(cajaR(1.5, 0.1, 1.55, 0.04).translate(0, 2.78, -0.62)));
  for (const x of [-1, 1]) {
    const g = new THREE.Shape(); g.absarc(0, 0, 0.95, 0.3, 2.5, false); g.absarc(0, 0, 0.9, 2.5, 0.3, true); g.closePath();
    cab.push(prep(new THREE.ExtrudeGeometry(g, { depth: 0.5, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.25).rotateY(-Math.PI / 2).translate(x * 0.84, 0.82, -0.92)));
  }
  p.pon(cajaR(1.28, 1.0, 1.3, 0.05), 'cristal', 0, 2.22, -0.62);
  for (const z of [-1.27, 0.03]) p.par(cil(0.035, 1.12, 8), 'hueco', 0.65, 2.2, z);
  p.pon(cajaR(1.32, 0.4, 1.35, 0.05), 'plastico', 0, 1.6, -0.62).pon(cajaR(0.72, 0.5, 3.0, 0.06), 'chasis', 0, 0.88, 0.2).pon(cajaR(0.5, 0.5, 0.1, 0.04), 'hueco', 0, 1.24, 1.86);
  p.par(cajaR(0.14, 0.09, 0.06, 0.02), 'faro', 0.2, 1.5, 1.84).pon(cil(0.045, 1.1, 10), 'hueco', 0.46, 1.95, 0.62).pon(cajaR(0.7, 0.45, 0.4, 0.05), 'chasis', 0, 0.78, 2.12);
  p.par(caja(0.12, 0.1, 0.04), 'piloto', 0.72, 1.58, -1.5).pon(cil(0.06, 0.14, 12), 'naranja', 0.52, 2.92, -1.1).par(caja(0.06, 0.05, 1.0), 'chasis', 0.35, 0.62, -1.9).pon(cilX(0.06, 1.7, 8), 'chasis', 0, 0.52, 1.35);
  p.par(cajaR(0.3, 0.05, 0.3, 0.02, 1), 'chasis', 0.78, 0.62, 0.05).par(cajaR(0.16, 0.24, 0.05, 0.02, 1), 'plastico', 0.95, 2.35, 0.1);
  const pint = mergeGeometries(cab); pint.userData.compartida = true;
  return { pintura: pint, resto: p.fundir(), largo: 4.2, ejes: [{ geo: geoEje(0.82, 0.46, 1.72, 'tractor'), z: -0.92, R: 0.82 }, { geo: geoEje(0.55, 0.34, 1.6, 'tractor'), z: 1.35, R: 0.55 }] };
}

// ---- Personas y bicicletas ----
const torno = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const ROPA = ['#8f2b25', '#2c4f86', '#b07a22', '#3e6b45', '#5b4a78', '#c9c6bd', '#22272e', '#a4552a'];
function pierna(color) {      // pivota en la cadera
  const p = new Piezas();
  p.pon(torno([[0.05, -0.84], [0.055, -0.7], [0.066, -0.55], [0.06, -0.44], [0.082, -0.2], [0.088, 0.0], [0.05, 0.05]]), color).pon(cajaR(0.1, 0.085, 0.27, 0.026), 'hueco', 0, -0.857, 0.045);
  return p.fundir();
}
function brazo(ropa) {
  const p = new Piezas();
  p.pon(torno([[0.036, -0.3], [0.046, -0.15], [0.056, -0.02], [0.03, 0.03]], 10), ropa).pon(torno([[0.028, -0.25], [0.036, -0.1], [0.036, 0]], 8), 'piel', 0, -0.29, 0.02, -0.25).pon(new THREE.SphereGeometry(0.042, 8, 6), 'piel', 0, -0.57, 0.09);
  return p.fundir();
}
function tronco(ropa, casco) {   // origen en la cadera
  const p = new Piezas(), cuerpo = torno([[0.125, 0], [0.135, 0.1], [0.13, 0.2], [0.16, 0.36], [0.165, 0.44], [0.11, 0.53], [0.05, 0.56]], 16); cuerpo.scale(1.15, 1, 0.74);
  p.pon(cuerpo, ropa).pon(cil(0.048, 0.1, 10), 'piel', 0, 0.58, 0.01);
  const cab = new THREE.SphereGeometry(0.105, 14, 12); cab.scale(0.86, 1.12, 0.98);
  p.pon(cab, 'piel', 0, 0.72, 0.02).pon(new THREE.ConeGeometry(0.018, 0.04, 6).rotateX(Math.PI / 2), 'piel', 0, 0.71, 0.13);
  const pelo = new THREE.SphereGeometry(casco ? 0.122 : 0.116, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52); pelo.scale(0.9, 1.1, casco ? 1.15 : 1.03);
  p.pon(pelo, casco ? 'blanco' : 'pelo', 0, 0.735, 0.0, -0.22);
  return p.fundir();
}
const cachePersona = new Map();
function piezasPersona(i) {
  const k = i % ROPA.length;
  if (!cachePersona.has(k)) { const ropa = [ROPA[k], 0.85, 0, 0]; cachePersona.set(k, { tronco: tronco(ropa, false), ciclista: tronco(ropa, true), brazo: brazo(ropa), pierna: pierna(k % 3 ? 'pantalon' : ['#5c5344', 0.9, 0, 0]) }); }
  return cachePersona.get(k);
}
const malla = (geo, mat, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; return m; };
function crearPersona(rnd) {
  const g = new THREE.Group(), q = piezasPersona(Math.floor(rnd() * 8)), t = malla(q.tronco, matResto);
  t.position.y = 0.9; g.add(t);
  const piernas = [], brazos = [];
  for (const s of [-1, 1]) {
    const p = malla(q.pierna, matResto), b = malla(q.brazo, matResto); p.position.set(s * 0.09, 0.9, 0); b.position.set(s * 0.196, 1.345, 0); b.rotation.z = s * 0.1;
    g.add(p, b); piernas.push(p); brazos.push(b);
  }
  g.scale.setScalar(0.94 + rnd() * 0.12);
  g.userData.animar = (t0) => { const a = Math.sin(t0 * 6.2) * 0.46; piernas[0].rotation.x = a; piernas[1].rotation.x = -a; brazos[0].rotation.x = -a * 0.8; brazos[1].rotation.x = a * 0.8; g.children[0].position.y = 0.9 + Math.abs(Math.cos(t0 * 6.2)) * 0.02; };
  return g;
}
let geoCuadro = null, geoRuedaBici = null;
function crearBici(rnd) {
  if (!geoCuadro) {
    const p = new Piezas(), tubo = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = cil(r, l, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); p.pon(g, m, ...A.add(B).multiplyScalar(0.5).toArray()); };
    const rojo = ['#9b1c1c', 0.3, 0.4, 0], bb = [0, 0.28, -0.05], sill = [0, 0.86, -0.24], dir = [0, 0.83, 0.38];
    tubo(bb, sill, 0.017, rojo); tubo(bb, [0, 0.72, 0.42], 0.02, rojo); tubo([0, 0.8, -0.22], dir, 0.016, rojo); tubo(dir, [0, 0.7, 0.43], 0.02, rojo);
    for (const s of [-0.05, 0.05]) { tubo([s, 0.34, -0.5], bb, 0.009, rojo); tubo([s, 0.34, -0.5], [0, 0.78, -0.21], 0.008, rojo); tubo([s, 0.34, 0.52], [s * 0.7, 0.72, 0.42], 0.011, 'plastico'); }
    tubo([0, 0.83, 0.38], [0, 0.95, 0.42], 0.014, 'plastico'); tubo([-0.21, 0.97, 0.44], [0.21, 0.97, 0.44], 0.012, 'plastico'); for (const s of [-1, 1]) tubo([s * 0.21, 0.97, 0.44], [s * 0.2, 0.86, 0.5], 0.013, 'goma');
    p.pon(cajaR(0.13, 0.05, 0.26, 0.02), 'hueco', 0, 0.94, -0.26).pon(cilX(0.09, 0.012, 20), 'cromo', 0.05, 0.28, -0.05).pon(caja(0.04, 0.03, 0.02), 'piloto', 0, 0.82, -0.3);
    geoCuadro = p.fundir();
    const r = new Piezas(); r.pon(new THREE.TorusGeometry(0.325, 0.015, 8, 30).rotateY(Math.PI / 2), 'goma').pon(new THREE.TorusGeometry(0.306, 0.009, 6, 30).rotateY(Math.PI / 2), 'llanta');
    for (let i = 0; i < 9; i++) r.pon(caja(0.003, 0.61, 0.003), 'cromo', 0, 0, 0, i / 9 * Math.PI);
    r.pon(cilX(0.02, 0.1, 8), 'cromo'); geoRuedaBici = r.fundir();
  }
  const g = new THREE.Group(), q = piezasPersona(Math.floor(rnd() * 8)), ruedas = [];
  g.add(malla(geoCuadro, matResto));
  for (const z of [0.52, -0.5]) { const r = malla(geoRuedaBici, matResto); r.position.set(0, 0.34, z); r.userData.R = 0.34; g.add(r); ruedas.push(r); }
  const t = malla(q.ciclista, matResto); t.position.set(0, 0.93, -0.24); t.rotation.x = 0.72; g.add(t);
  const piernas = [];
  for (const s of [-1, 1]) {
    const p = malla(q.pierna, matResto), b = malla(q.brazo, matResto);
    p.position.set(s * 0.085, 0.93, -0.22); p.scale.y = 0.72; b.position.set(s * 0.18, 1.26, 0.08); b.rotation.x = -0.72; b.scale.y = 0.82;
    g.add(p, b); piernas.push(p);
  }
  g.userData.ruedas = ruedas;
  g.userData.animar = (t0) => { piernas[0].rotation.x = -0.42 + Math.sin(t0 * 7) * 0.36; piernas[1].rotation.x = -0.42 - Math.sin(t0 * 7) * 0.36; };
  return g;
}

// ---- Catálogo ----
const COLOR = {     // los tonos más vistos en España: blancos, grises, negros y algo de azul y rojo
  coche: ['#e8eaea', '#e8eaea', '#e8eaea', '#1c1f23', '#1c1f23', '#8d9399', '#8d9399', '#4d5257', '#4d5257', '#23406e', '#7c1a1d', '#5e6b5a', '#8a5a3a'],
  camion: ['#e4e6e6', '#e4e6e6', '#8e1b1b', '#1f3f7a', '#2f5a3c', '#c9a227'], autobus: ['#e8eaea', '#d9dcdd', '#a3221f'], tractor: ['#2e6b33', '#2e6b33', '#a5281f', '#27548c'],
};
const cacheModelos = new Map();
function modelo(id) {
  if (!cacheModelos.has(id)) cacheModelos.set(id, id === 'autobus' ? modeloAutobus() : id === 'tractor' ? modeloTractor() : id.startsWith('camion') ? modeloCamion(id === 'camionFrigo') : modeloTurismo(TURISMOS[id]));
  return cacheModelos.get(id);
}
const uno = (l, rnd) => l[Math.floor(rnd() * l.length) % l.length];
/**
 * Vehículo o persona. clase: coche, furgoneta, camion, autobus, tractor, bici, peaton o servicio (el todoterreno de mantenimiento).
 * userData: ruedas (mallas que giran, con userData.R), animar(t) en bicis y personas, largo.
 */
export function crearVehiculo(clase, rnd = Math.random) {
  if (clase === 'peaton') return Object.assign(crearPersona(rnd), {});
  if (clase === 'bici') return crearBici(rnd);
  const id = clase === 'coche' ? uno(['compacto', 'compacto', 'berlina', 'suv', 'suv'], rnd) : clase === 'camion' ? uno(['camion', 'camionFrigo'], rnd) : clase === 'servicio' ? 'suv' : clase;
  const m = modelo(id), g = new THREE.Group();
  const color = clase === 'servicio' || clase === 'furgoneta' && rnd() < 0.75 ? '#e8eaea' : uno(COLOR[clase] || COLOR.coche, rnd);
  g.add(malla(m.pintura, pintura(color)), malla(m.resto, matResto));
  const ruedas = m.ejes.map((e) => { const r = malla(e.geo, matResto, false); r.position.set(0, e.R, e.z); r.userData.R = e.R; g.add(r); return r; });
  if (clase === 'servicio') g.add(malla(extraServicio(), matResto));
  g.userData = { ruedas, largo: m.largo };
  return g;
}
let geoServicio = null;
function extraServicio() {      // franja naranja, baca y puente de luces ámbar
  if (geoServicio) return geoServicio;
  const p = new Piezas();
  p.par(caja(0.012, 0.13, 1.72), 'naranja', 0.937, 0.82, -0.03).pon(cajaR(1.2, 0.04, 0.24, 0.015, 1), 'hueco', 0, 1.7, -0.3).pon(cajaR(1.16, 0.09, 0.2, 0.035), ['#e08a12', 0.25, 0, 1], 0, 1.765, -0.3);
  for (const z of [-0.5, -1.35]) p.pon(caja(1.3, 0.03, 0.05), 'llantaOsc', 0, 1.7, z);
  return (geoServicio = p.fundir());
}
/** Gira las ruedas lo que toca al avanzar `ds` metros. */
export function rodar(obj, ds) { for (const r of obj.userData.ruedas || []) r.rotation.x += ds / r.userData.R; }
