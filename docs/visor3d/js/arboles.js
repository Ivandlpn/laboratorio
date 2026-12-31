import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { b64Int16 } from './proyeccion.js';
import { mecerConViento } from './cine.js';

/** Árboles del entorno real de un km: Int16 [dE, dN, h, r] en dm + caja UTM que ocupan (con los edificios). */
export function decodificarArboles(ent) {
  const dat = ent.arboles ? b64Int16(ent.arboles) : new Int16Array(0);
  const n = Math.floor(dat.length / 4);
  let minE = Infinity, minN = Infinity, maxE = -Infinity, maxN = -Infinity;
  const ampliar = (E, N) => { if (E < minE) minE = E; if (E > maxE) maxE = E; if (N < minN) minN = N; if (N > maxN) maxN = N; };
  for (let i = 0; i < n; i++) ampliar(ent.e0 + dat[i * 4] * 0.1, ent.n0 + dat[i * 4 + 1] * 0.1);
  for (const ed of ent.edificios || []) for (let i = 0; i < ed.a.length; i += 2) ampliar(ent.e0 + ed.a[i] * 0.1, ent.n0 + ed.a[i + 1] * 0.1);
  if (!Number.isFinite(minE)) return null;
  return { n, dat, e0: ent.e0, n0: ent.n0, minE, minN, maxE, maxN };
}

/**
 * Atlas de follaje (gris, sin color): mitad izquierda, hojas tupidas para el interior de la copa; mitad derecha, un ramillete
 * con transparencia para las tarjetas del contorno. La esquina (0, 0) es lisa: ahí leen las copas lejanas, que no llevan uv.
 */
function crearTexFollaje(az) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  const hoja = (px, py, l, v) => {
    x.save(); x.translate(px, py); x.rotate(az() * 6.283);
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.beginPath(); x.ellipse(0, 0, l, l * 0.42, 0, 0, 6.283); x.fill(); x.restore();
  };
  x.fillStyle = 'rgb(112,112,112)'; x.fillRect(0, 0, 256, 256);
  x.save(); x.beginPath(); x.rect(0, 0, 252, 256); x.clip();
  for (let i = 0; i < 1500; i++) hoja(az() * 256, az() * 256, 6 + az() * 6, 110 + (i / 1500) * 90 + az() * 55 | 0);
  x.restore();
  for (let i = 0; i < 230; i++) {
    const a = az() * 6.283, r = Math.sqrt(az()) * 108;
    hoja(384 + Math.cos(a) * r, 128 + Math.sin(a) * r, 8 + az() * 7, 105 + (i / 230) * 95 + az() * 55 | 0);
  }
  x.fillStyle = 'rgb(181,181,181)'; x.fillRect(0, 248, 8, 8);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// Árboles del entorno real: modelos por especie (copa de lóbulos y ramilletes de hojas con normales suaves, ~280 triángulos)
export function crearArboles() {
  let sd = 9137;
  const az = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ruido = (x, y, z) => { const h = Math.sin(x * 91.7 + y * 47.3 + z * 13.1) * 43758.5453; return h - Math.floor(h); };

  function copa(lobulos, nRamilletes, tam) {
    const partes = [];
    for (const [cx, cy, cz, rx, ry, rz] of lobulos) {
      const g = new THREE.IcosahedronGeometry(1, 0);
      const p = g.attributes.position, nor = new Float32Array(p.count * 3), col = new Float32Array(p.count * 3);
      const sombraLobulo = 0.9 + az() * 0.14;
      for (let i = 0; i < p.count; i++) {
        const ox = p.getX(i), oy = p.getY(i), oz = p.getZ(i);
        const j = 0.74 + ruido(ox, oy, oz) * 0.28;
        const x = cx + ox * rx * j, y = cy + oy * ry * j, z = cz + oz * rz * j;
        p.setXYZ(i, x, y, z);
        const l1 = Math.hypot(ox, oy, oz) || 1, gx = x, gy = y - 0.45, gz = z, l2 = Math.hypot(gx, gy, gz) || 1;
        const nx = ox / l1 * 0.55 + gx / l2 * 0.45, ny = oy / l1 * 0.55 + gy / l2 * 0.45, nz = oz / l1 * 0.55 + gz / l2 * 0.45;
        const ln = Math.hypot(nx, ny, nz) || 1;
        nor[i * 3] = nx / ln; nor[i * 3 + 1] = ny / ln; nor[i * 3 + 2] = nz / ln;
        const s = (0.58 + 0.42 * Math.min(1, Math.max(0, y))) * sombraLobulo * (0.92 + ruido(oz, ox, oy) * 0.16);
        col[i * 3] = s; col[i * 3 + 1] = s; col[i * 3 + 2] = s;
      }
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      // Cada cara, proyectada en su plano dominante sobre la mitad tupida del atlas
      const uv = new Float32Array(p.count * 2), dir = new THREE.IcosahedronGeometry(1, 0).attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        const m = [0, 1, 2].map((e) => Math.abs(dir.array[i * 3 + e] + dir.array[i * 3 + 3 + e] + dir.array[i * 3 + 6 + e]));
        const e = m.indexOf(Math.max(...m)), u = (e + 1) % 3, v = (e + 2) % 3;
        for (let k = i; k < i + 3; k++) { uv[k * 2] = 0.25 + dir.array[k * 3 + u] * 0.22; uv[k * 2 + 1] = 0.5 + dir.array[k * 3 + v] * 0.44; }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      partes.push(g);
    }
    // Ramilletes: tarjetas con hojas repartidas por la superficie de los lóbulos, que rompen el contorno facetado
    const pos = [], nor = [], col = [], uv = [];
    const n = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Vector3();
    for (let k = 0; k < nRamilletes; k++) {
      const [cx, cy, cz, rx, ry, rz] = lobulos[k % lobulos.length];
      const a = az() * 6.283, h = -0.45 + az() * 1.45, s = Math.sqrt(Math.max(0, 1 - h * h));
      n.set(Math.cos(a) * s, h, Math.sin(a) * s);
      const px = cx + n.x * rx * 0.86, py = cy + n.y * ry * 0.86, pz = cz + n.z * rz * 0.86;
      // Mira hacia fuera, con un giro al azar para que de canto también se vean hojas
      q.set(n.x + (az() - 0.5) * 1.3, n.y + (az() - 0.5) * 1.3, n.z + (az() - 0.5) * 1.3).normalize();
      t1.set(az() - 0.5, az() - 0.5, az() - 0.5).cross(q).normalize(); t2.crossVectors(q, t1);
      const l = tam * (0.75 + az() * 0.5), gris = (0.62 + 0.38 * Math.min(1, Math.max(0, py))) * (0.9 + az() * 0.2);
      const gx = px, gy = py - 0.35, gz = pz, lg = Math.hypot(gx, gy, gz) || 1;
      q.set(n.x * 0.5 + gx / lg * 0.5, n.y * 0.5 + gy / lg * 0.5 + 0.15, n.z * 0.5 + gz / lg * 0.5).normalize();
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        pos.push(px + (t1.x * i + t2.x * j) * l, py + (t1.y * i + t2.y * j) * l * 0.8, pz + (t1.z * i + t2.z * j) * l);
        nor.push(q.x, q.y, q.z); col.push(gris, gris, gris); uv.push(0.75 + i * 0.24, 0.5 + j * 0.48);
      }
    }
    const gr = new THREE.BufferGeometry();
    for (const [nom, arr, tamA] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) gr.setAttribute(nom, new THREE.Float32BufferAttribute(arr, tamA));
    partes.push(gr);
    const g = mergeGeometries(partes, false);
    partes.forEach((x) => x.dispose());
    g.userData.compartida = true;
    return g;
  }

  function anillo(n, radio, y, dy, rx, ry, rz, fase = 0) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = fase + (k / n) * Math.PI * 2 + (az() - 0.5) * 0.7;
      const rr = radio * (0.8 + az() * 0.35);
      out.push([Math.cos(a) * rr, y + (az() - 0.5) * dy, Math.sin(a) * rr, rx * (0.85 + az() * 0.3), ry * (0.85 + az() * 0.3), rz * (0.85 + az() * 0.3)]);
    }
    return out;
  }

  function tronco(retorcido) {
    const g = new THREE.CylinderGeometry(0.7, 1, 1, 6, retorcido ? 3 : 1, true).translate(0, 0.5, 0);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (retorcido) {
        const a = y * 1.6, c = Math.cos(a), s = Math.sin(a), x = p.getX(i), z = p.getZ(i);
        p.setXYZ(i, x * c - z * s + Math.sin(y * 4) * 0.9, y, x * s + z * c + Math.cos(y * 3) * 0.5);
      }
      const t = 0.72 + y * 0.28;
      col[i * 3] = t; col[i * 3 + 1] = t; col[i * 3 + 2] = t;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    g.userData.compartida = true;
    return g;
  }

  const copaOlivo = copa([[0, 0.5, 0, 0.62, 0.36, 0.62], ...anillo(5, 0.5, 0.5, 0.3, 0.46, 0.34, 0.46)], 78, 0.25);
  const copaAlmendro = copa([[0, 0.62, 0, 0.5, 0.34, 0.5], ...anillo(5, 0.48, 0.58, 0.25, 0.42, 0.36, 0.42, 0.4)], 78, 0.24);
  const copaPino = copa([
    [0.05, 0.78, -0.05, 0.6, 0.2, 0.55],
    ...anillo(3, 0.5, 0.62, 0.2, 0.45, 0.2, 0.42, 0.3),
    ...anillo(2, 0.4, 0.35, 0.15, 0.36, 0.18, 0.34, 1.2),
  ], 78, 0.2);

  const matCopa = new THREE.MeshStandardMaterial({ vertexColors: true, map: crearTexFollaje(az), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.93, metalness: 0 });
  matCopa.color.setScalar(1.42);   // el atlas es gris medio: se compensa para conservar el tinte de cada especie
  // Las tarjetas se iluminan con la normal de la copa por las dos caras (three.js la invertiría en la de atrás)
  matCopa.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  mecerConViento(matCopa, { flexion: 0.012, temblor: 0.008, clave: 'copa' });
  const matTronco = new THREE.MeshStandardMaterial({ color: '#7a6450', vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  return {
    copaOlivo, copaAlmendro, copaPino, troncoOlivo: tronco(true), troncoRecto: tronco(false), matCopa, matTronco,
    tinte: { olivo: new THREE.Color('#545c46'), almendro: new THREE.Color('#56653e'), pino: new THREE.Color('#4f6b3c') },
  };
}
