import * as THREE from 'three';

// Cabezas de los trenes por secciones transversales: cada una se define por el perfil lateral (techo y bajos), el semiancho en
// planta y lo redondeada que es la sección. La luna, los faros y las franjas son trozos de esa misma superficie, un poco por
// fuera, así que siempre van pegados a la chapa. Coordenadas de la carrocería: x hacia delante desde el final del costado
// recto, y = 0 a 0,78 m sobre el carril. Largos y proporciones, aproximados a las fotos públicas de cada serie: SUPUESTO.
//   techo, bajo, ancho: [x, metros] · n: [x, exponente de la sección] (más alto = más cuadrada)
//   luna: x donde empieza y acaba en el centro, y ángulo (desde el techo) hasta donde baja por el costado
const MORROS = {
  avril: {   // Talgo Avril S-106: hocico largo y plano y cabina retrasada
    largo: 5.6,
    techo: [[0, 3.26], [0.7, 3.2], [1.5, 2.88], [2.3, 2.3], [3.0, 1.82], [3.9, 1.47], [4.8, 1.16], [5.6, 0.86]],
    bajo: [[0, -0.27], [3, -0.3], [5.6, -0.08]],
    ancho: [[0, 1.475], [1.6, 1.46], [3.2, 1.36], [4.5, 1.14], [5.6, 0.86]],
    n: [[0, 4.6], [1.5, 3.2], [3.2, 2.7], [5.6, 2.5]],
    luna: { x0: 0.95, x1: 2.75, ang: 0.98 }, faro: { x0: 3.5, x1: 4.55, a0: 1.12, a1: 1.3 },
  },
  iryo: {   // ETR-1000: cuña larga y continua, sin escalón entre luna y capó
    largo: 5.0,
    techo: [[0, 3.17], [0.8, 3.06], [1.8, 2.68], [2.8, 2.12], [3.8, 1.52], [4.5, 1.1], [5.0, 0.8]],
    bajo: [[0, -0.27], [3, -0.32], [5.0, -0.12]],
    ancho: [[0, 1.475], [1.4, 1.45], [2.8, 1.33], [4.0, 1.1], [5.0, 0.8]],
    n: [[0, 4.6], [1.6, 3.1], [3.2, 2.5], [5.0, 2.3]],
    luna: { x0: 1.0, x1: 2.95, ang: 0.86 }, faro: { x0: 3.05, x1: 4.2, a0: 1.02, a1: 1.16 }, franja: { a0: 1.75, a1: 1.86, x1: 4.3 },
  },
  ouigo: {   // Euroduplex: capó marcado y luna de una pieza
    largo: 4.7,
    techo: [[0, 3.29], [0.6, 3.22], [1.25, 2.9], [2.0, 2.2], [2.6, 1.82], [3.5, 1.5], [4.2, 1.2], [4.7, 0.92]],
    bajo: [[0, -0.27], [2.8, -0.32], [4.7, -0.14]],
    ancho: [[0, 1.475], [1.4, 1.45], [2.7, 1.34], [3.8, 1.15], [4.7, 0.9]],
    n: [[0, 4.6], [1.4, 3.3], [2.8, 2.9], [4.7, 2.6]],
    luna: { x0: 0.8, x1: 2.2, ang: 0.8 }, faro: { x0: 3.2, x1: 4.05, a0: 1.02, a1: 1.2 }, franja: { a0: 1.71, a1: 1.86, x1: 3.9 },
  },
  avant: {   // S-114: morro corto y alto
    largo: 3.9,
    techo: [[0, 3.17], [0.7, 3.06], [1.5, 2.66], [2.3, 2.04], [3.1, 1.5], [3.9, 0.98]],
    bajo: [[0, -0.27], [2.4, -0.32], [3.9, -0.14]],
    ancho: [[0, 1.475], [1.2, 1.45], [2.3, 1.34], [3.2, 1.14], [3.9, 0.9]],
    n: [[0, 4.6], [1.3, 3.2], [2.6, 2.7], [3.9, 2.5]],
    luna: { x0: 0.85, x1: 2.25, ang: 0.86 }, faro: { x0: 2.6, x1: 3.4, a0: 1.05, a1: 1.22 },
  },
};
const REMATE = 0.55;   // los últimos metros se cierran en cuarto de elipse

/** Interpolación cúbica monótona (Fritsch-Carlson): sin rebabas entre los puntos del perfil. */
function curva(p) {
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return p[i][1] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + p[i + 1][1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
  };
}

/** Geometrías de la cabeza de un tren, con la punta hacia +X: { largo, chapa, luna, faros, franja, faldon }. */
export function crearMorro(tipo) {
  const d = MORROS[tipo === 'ave' || tipo === 'avlo' ? 'avril' : tipo] || MORROS.avant;
  const techo = curva(d.techo), bajo = curva(d.bajo), ancho = curva(d.ancho), nExp = curva(d.n), xR = d.largo - REMATE;
  // Punto de la chapa: a = ángulo desde el techo hacia el costado +Z
  const punto = (x, a, v) => {
    const k = x > xR ? Math.sqrt(Math.max(0, 1 - ((x - xR) / REMATE) ** 2)) : 1, e = 2 / nExp(x);
    const yT = techo(x), yB = bajo(x), c = Math.cos(a), s = Math.sin(a);
    return v.set(x, (yT + yB) / 2 + (yT - yB) / 2 * k * Math.sign(c) * Math.abs(c) ** e, ancho(x) * k * Math.sign(s) * Math.abs(s) ** e);
  };
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), nor = new THREE.Vector3();
  const normal = (x, a) => {
    const h = 0.012, xa = Math.min(x, d.largo - 0.02);
    p1.copy(punto(xa + h * 0.5, a, p2)).sub(punto(xa - h * 0.5, a, p0));
    nor.copy(punto(xa, a + h, p2)).sub(punto(xa, a - h, p0));
    return nor.cross(p1).normalize();
  };
  /** Trozo de superficie: `f(u, v)` da [x, a] con u, v de 0 a 1. */
  function parche(nu, nv, f, fuera = 0) {
    const pos = [], nrm = [], idx = [], q = new THREE.Vector3();
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [x, a] = f(i / nu, j / nv);
      const n = normal(x, a);
      punto(x, a, q).addScaledVector(n, fuera);
      pos.push(q.x, q.y, q.z); nrm.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(idx);
    return g;
  }
  // Reparto de ángulos más denso en las esquinas de la sección, donde se dobla la chapa
  const angulo = (v) => v * Math.PI * 2;
  const chapa = parche(34, 48, (u, v) => [d.largo * Math.sin(u * Math.PI / 2) ** 1.15, angulo(v)]);
  // Luna: bordes delantero y trasero curvos y esquinas redondeadas
  const L = d.luna, xm = (L.x0 + L.x1) / 2, sm = (L.x1 - L.x0) / 2;
  const luna = parche(14, 20, (u, v) => {
    const w = v * 2 - 1, r = Math.sqrt(Math.max(0, 1 - Math.abs(w) ** 5));
    return [xm + (u * 2 - 1) * sm * r - 0.34 * w * w, w * L.ang];
  }, 0.008);
  const F = d.faro;
  const faros = [-1, 1].map((s) => parche(8, 4, (u, v) => {
    const r = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 6)), am = (F.a0 + F.a1) / 2, da = (F.a1 - F.a0) / 2;
    const a = am + (s * (v * 2 - 1)) * da * r;
    return [F.x0 + (F.x1 - F.x0) * u, s * a];
  }, 0.01));
  const R = d.franja;
  const franja = R ? [-1, 1].map((s) => parche(18, 2, (u, v) => [R.x1 * u, s > 0 ? R.a0 + (R.a1 - R.a0) * v : -(R.a1 + (R.a0 - R.a1) * v)], 0.007)) : [];
  // Faldón oscuro: sigue el del costado y se recoge hacia la punta
  const faldon = parche(20, 16, (u, v) => { const x = (d.largo - 0.35) * u, a0 = 1.86 + 0.35 * u ** 3; return [x, a0 + (Math.PI * 2 - 2 * a0) * v]; }, 0.005);
  return { largo: d.largo, chapa, luna, faros, franja, faldon };
}
