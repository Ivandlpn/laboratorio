// Trazado de carreteras y caminos. El terreno trae el ruido de su medida: si el firme lo copia punto a punto se retuerce y sube y
// baja a saltos. Aquí cada vial lleva la sección nivelada de lado a lado y una rasante suave, como una carretera de verdad.

/** Regresión lineal local (peso tricúbico, radio R en metros) de z sobre la distancia s: quita baches sin aplanar las rampas. */
export function suavizarPerfil(s, z, R) {
  const n = s.length, out = new Array(n);
  // Cada punto pesa por el tramo que representa: los vértices apretados no tiran más que los espaciados
  const paso = s.map((v, i) => (s[Math.min(n - 1, i + 1)] - s[Math.max(0, i - 1)]) / 2);
  let j0 = 0;
  for (let i = 0; i < n; i++) {
    while (s[i] - s[j0] > R) j0++;
    let w = 0, x = 0, y = 0, xx = 0, xy = 0;
    for (let j = j0; j < n && s[j] - s[i] < R; j++) {
      const d = s[j] - s[i], k = 1 - Math.abs(d / R) ** 3, p = k * k * k * (paso[j] + 0.05);
      w += p; x += p * d; y += p * z[j]; xx += p * d * d; xy += p * d * z[j];
    }
    const det = w * xx - x * x;
    out[i] = w < 1e-9 ? z[i] : det > 1e-6 * w * w ? (y * xx - x * xy) / det : y / w;
  }
  return out;
}

const mediana = (v) => { const o = [...v].sort((a, b) => a - b); return o[o.length >> 1]; };
const suave = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/**
 * Rasante de un vial.
 * @param {number[][]} puntos [E, N, z] cada 3 m como mucho; z es la cota de la cartografía (si falta, sale del terreno)
 * @param {number} ancho
 * @param {(E: number, N: number) => number} cota terreno
 * @param {(E: number, N: number) => (number|null)} [cotaTablero] cota del paso superior con el que enlaza un extremo
 * @returns {{E, N, Z, s, nx, ny}[]} (nx, ny) es la normal en planta, hacia la izquierda
 */
export function trazarVial(puntos, ancho, cota, cotaTablero = () => null) {
  // Sin vértices repetidos: dejaban la normal a cero y torcían el borde
  const eje = puntos.filter((p, i) => !i || Math.hypot(p[0] - puntos[i - 1][0], p[1] - puntos[i - 1][1]) > 0.05);
  const n = eje.length, V = [];
  for (let i = 0; i < n; i++) {
    const a = eje[Math.max(0, i - 1)], b = eje[Math.min(n - 1, i + 1)], [E, N] = eje[i];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    V.push({ E, N, Z: 0, s: i ? V[i - 1].s + Math.hypot(E - eje[i - 1][0], N - eje[i - 1][1]) : 0, nx: -ty / l, ny: tx / l });
  }
  if (eje.every((p) => p[2] > 5)) return conCota(V, eje.map((p) => p[2]), cotaTablero);
  const s = V.map((v) => v.s), zc = V.map((v) => cota(v.E, v.N));
  const limpio = zc.map((_, i) => mediana(zc.slice(Math.max(0, i - 4), i + 5)));
  let z = suavizarPerfil(s, i3(limpio, zc), 40);
  // Lo que el terreno asoma por encima del firme en todo el ancho se salva subiendo la rasante, también con suavidad
  const falta = V.map((v, i) => {
    let t = zc[i];
    for (const o of [-0.5, -0.25, 0.25, 0.5]) t = Math.max(t, Math.min(z[i] + 0.7, cota(v.E + v.nx * o * ancho, v.N + v.ny * o * ancho)));
    return Math.max(0, Math.min(1.2, t - z[i]));
  });
  const techo = s.map((si) => { let m = 0; for (let j = 0; j < n; j++) if (Math.abs(s[j] - si) <= 15) m = Math.max(m, falta[j]); return m; });
  const sube = suavizarPerfil(s, techo, 15);
  z = z.map((v, i) => v + Math.max(0, sube[i]));
  // Extremos: a la cota del tablero si enlaza con un paso superior; si no, a una que solo depende del punto, para que dos
  // tramos seguidos (la cartografía los parte en cada km) empalmen sin escalón
  const total = s[n - 1], L = Math.min(30, total / 2);
  for (const k of [0, n - 1]) {
    const v = V[k];
    let zE = cotaTablero(v.E, v.N);
    const largo = zE !== null ? Math.min(60, total) : L;
    if (zE === null) {
      let m = cota(v.E, v.N), c = 1;
      for (let g = 0; g < 8; g++) { m += cota(v.E + 5 * Math.cos(g * Math.PI / 4), v.N + 5 * Math.sin(g * Math.PI / 4)); c++; }
      zE = m / c + 0.1;
    }
    const dz = zE - z[k];
    if (largo > 0) for (let i = 0; i < n; i++) z[i] += dz * (1 - suave(Math.abs(s[i] - s[k]) / largo));
  }
  V.forEach((v, i) => { v.Z = z[i]; });
  return V;
}
/** Rasante medida por Adif: solo se redondean los quiebros entre vértices. Los extremos quedan en su cota, para empalmar. */
function conCota(V, zM, cotaTablero) {
  const n = V.length, s = V.map((v) => v.s), total = s[n - 1], z = suavizarPerfil(s, suavizarPerfil(s, zM, 15), 15);
  for (const k of [0, n - 1]) {
    const zT = cotaTablero(V[k].E, V[k].N), enlaza = zT !== null && Math.abs(zT - zM[k]) < 1.5;
    const dz = (enlaza ? zT : zM[k]) - z[k], largo = Math.min(enlaza ? 40 : 18, total);
    if (largo > 0) for (let i = 0; i < n; i++) z[i] += dz * (1 - suave(Math.abs(s[i] - s[k]) / largo));
  }
  V.forEach((v, i) => { v.Z = z[i]; });
  return V;
}

/**
 * Asienta el terreno a los viales cargados: explanada bajo el firme y, a los lados, desmonte o terraplén 3H:2V hasta el terreno
 * natural. Sin esto el relieve asomaba por el asfalto o lo dejaba en el aire.
 */
export function crearAsientoViales() {
  const CELDA = 16, rejilla = new Map(), clavesKm = new Map();
  const BERMA = 3.5, ALCANCE = 15;
  function quitarKm(km) {
    for (const k of clavesKm.get(km) || []) {
      const l = (rejilla.get(k) || []).filter((p) => p.km !== km);
      if (l.length) rejilla.set(k, l); else rejilla.delete(k);
    }
    clavesKm.delete(km);
  }
  function ponerKm(km, viales) {
    quitarKm(km);
    const claves = new Set();
    for (const { V, ancho } of viales) V.forEach((v, i) => {
      const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)];
      const k = `${Math.floor(v.E / CELDA)}|${Math.floor(v.N / CELDA)}`;
      if (!rejilla.has(k)) rejilla.set(k, []);
      rejilla.get(k).push({ km, E: v.E, N: v.N, Z: v.Z, nx: v.nx, ny: v.ny, h: ancho / 2, g: (b.Z - a.Z) / ((b.s - a.s) || 1) });
      claves.add(k);
    });
    clavesKm.set(km, claves);
  }
  function asentar(E, N, zNat, zRef = zNat) {
    if (!rejilla.size) return zNat;
    const ce = Math.floor(E / CELDA), cn = Math.floor(N / CELDA);
    let mejor = null, dMin = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of rejilla.get(`${ce + i}|${cn + j}`) || []) {
      const d = Math.hypot(p.E - E, p.N - N) - p.h;
      if (d < dMin) { dMin = d; mejor = p; }
    }
    if (!mejor) return zNat;
    const dE = E - mejor.E, dN = N - mejor.N, largo = dE * mejor.ny - dN * mejor.nx, lat = Math.abs(dE * mejor.nx + dN * mejor.ny);
    const d = (Math.abs(largo) < 2.5 ? lat : Math.hypot(dE, dN)) - mejor.h;   // desde el borde del firme
    if (d > ALCANCE) return zNat;
    const zV = mejor.Z + mejor.g * Math.max(-3, Math.min(3, largo)) - 0.12, talud = Math.max(0, d - BERMA) * 0.66;
    const z = Math.min(zV + talud, Math.max(zV - talud, zNat));
    // Muy por encima o por debajo no hay terraplén que valga: es un puente, o el relieve no se corresponde
    const k = (1 - suave((Math.abs(zV - zRef) - 2.5 - talud) / 2.5)) * (1 - suave((d - ALCANCE + 4) / 4));
    return zNat + (z - zNat) * k;
  }
  return { ponerKm, quitarKm, asentar };
}

// En los dos extremos la mediana no tiene vecinos a un lado: se deja la cota medida
function i3(limpio, zc) { const o = limpio.slice(); o[0] = zc[0]; o[o.length - 1] = zc[zc.length - 1]; return o; }

/** Rasante suave de los pasos superiores medidos (p = [E, N, z, ancho, distancia al eje]): los puntos traen baches de unos cm a dm. */
export function alisarTableros(pasos) {
  for (const ps of pasos) {
    const s = [0];
    for (let i = 1; i < ps.p.length; i++) s.push(s[i - 1] + Math.hypot(ps.p[i][0] - ps.p[i - 1][0], ps.p[i][1] - ps.p[i - 1][1]));
    const z = suavizarPerfil(s, suavizarPerfil(s, ps.p.map((q) => q[2]), 14), 14);
    ps.p.forEach((q, i) => { q[2] = z[i]; });
  }
  return pasos;
}
