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

const suave = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/**
 * Descifra `datos/albali/viales/<km>.json` (scripts/generar-viales.py): enteros en cm, cada fila por diferencia con la anterior.
 * viales: { i: número en toda la línea, t: 'a' autovía | 'c' carretera o calle | 'r' camino, d: sentido único (1, -1) o 0,
 *   V: [{ E, N, Z, s, wi, wd, nx, ny, sup }] }; wi y wd son el ancho a la izquierda y a la derecha, (nx, ny) mira a la izquierda.
 */
export function leerViales(j) {
  if (!j) return { viales: [], marcas: [], biondas: [] };
  const filas = (d, n, desde = 0) => {
    const out = [], ac = new Array(n).fill(0);
    for (let i = desde; i + n <= d.length; i += n) { for (let k = 0; k < n; k++) ac[k] += d[i + k]; out.push(ac.map((v, k) => v / 100 + (k < 3 ? j.o[k] : 0))); }
    return out;
  };
  const viales = j.v.map((v) => {
    const P = filas(v.p, 5), n = P.length, sup = new Set(v.x || []);
    let s = v.s;
    const V = P.map(([E, N, Z, wi, wd], i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], ang = i === 0 ? v.n[0] : i === n - 1 ? v.n[1] : Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (i) s += Math.hypot(E - P[i - 1][0], N - P[i - 1][1]);
      return { E, N, Z, s, wi, wd, nx: -Math.sin(ang), ny: Math.cos(ang), sup: sup.has(i) };
    });
    return { i: v.i, t: v.t, d: v.d, V };
  });
  const marcas = [];
  for (const [l, supuesta] of [[j.m, false], [j.u, true]]) for (const m of l) marcas.push({ relleno: m[0] === 1, supuesta, P: filas(m, 3, 1) });
  return { viales, marcas, biondas: (j.b || []).map((b) => filas(b, 3)) };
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
    for (const { V, ancho = 0, via = false } of viales) V.forEach((v, i) => {
      const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)];
      const k = `${Math.floor(v.E / CELDA)}|${Math.floor(v.N / CELDA)}`;
      if (!rejilla.has(k)) rejilla.set(k, []);
      rejilla.get(k).push({ km, via, E: v.E, N: v.N, Z: v.Z, nx: v.nx, ny: v.ny, hi: v.wi ?? ancho / 2, hd: v.wd ?? ancho / 2, g: (b.Z - a.Z) / ((b.s - a.s) || 1) });
      claves.add(k);
    });
    clavesKm.set(km, claves);
  }
  function asentar(E, N, zNat, zRef = zNat) {
    if (!rejilla.size) return zNat;
    const ce = Math.floor(E / CELDA), cn = Math.floor(N / CELDA);
    let mejor = null, dMin = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of rejilla.get(`${ce + i}|${cn + j}`) || []) {
      if (Math.abs(p.Z - zRef) > (p.via ? 14 : 5.5)) continue;      // va en puente o en túnel: el de abajo es el que manda
      const dE = E - p.E, dN = N - p.N, d = Math.hypot(dE, dN) - (dE * p.nx + dN * p.ny > 0 ? p.hi : p.hd);
      if (d < dMin) { dMin = d; mejor = p; }
    }
    if (!mejor) return zNat;
    const dE = E - mejor.E, dN = N - mejor.N, largo = dE * mejor.ny - dN * mejor.nx, lat = dE * mejor.nx + dN * mejor.ny;
    const d = (Math.abs(largo) < 2.5 ? Math.abs(lat) : Math.hypot(dE, dN)) - (lat > 0 ? mejor.hi : mejor.hd);   // desde el borde del firme
    const alcance = mejor.via ? ALCANCE + 2 : ALCANCE;      // el terraplén del tren llega a 7 m de alto
    if (d > alcance) return zNat;
    const zV = mejor.Z + mejor.g * Math.max(-3, Math.min(3, largo)) - 0.12, talud = Math.max(0, d - BERMA) * (mejor.via ? 0.72 : 0.66);
    const z = Math.min(zV + talud, Math.max(zV - talud, zNat));
    // Muy por encima o por debajo no hay terraplén que valga: es un puente, o el relieve no se corresponde
    const k = (mejor.via ? 1 : 1 - suave((Math.abs(zV - zRef) - 2.5 - talud) / 2.5)) * (1 - suave((d - alcance + 4) / 4));
    return zNat + (z - zNat) * k;
  }
  return { ponerKm, quitarKm, asentar };
}

/** Rasante suave de los pasos superiores medidos (p = [E, N, z, ancho, distancia al eje]): los puntos traen baches de unos cm a dm. */
export function alisarTableros(pasos, cruces) {
  for (const ps of pasos) {
    // La calzada que cruza trae su rasante ya casada con la carretera (viales/cruces.json); la losa queda 7 cm por debajo
    const zv = cruces?.tableros?.[ps.pk];
    if (zv?.length === ps.p.length) { ps.p.forEach((q, i) => { q[2] = zv[i] + 0.05; }); continue; }
    const s = [0];
    for (let i = 1; i < ps.p.length; i++) s.push(s[i - 1] + Math.hypot(ps.p[i][0] - ps.p[i - 1][0], ps.p[i][1] - ps.p[i - 1][1]));
    const z = suavizarPerfil(s, suavizarPerfil(s, ps.p.map((q) => q[2]), 14), 14);
    ps.p.forEach((q, i) => { q[2] = z[i]; });
  }
  return pasos;
}

/**
 * Cruces de caminos: la cartografía corta los márgenes donde se juntan y cada camino acababa en seco a unos metros del otro.
 * Reúne los cabos sueltos que se miran a menos de 14 m (o el borde del camino que tienen delante) y devuelve la explanada que los une:
 * { borde: [[E, N, Z]…] convexo, c: [E, N, Z], V: tramos para asentar el terreno }. SUPUESTO: la forma del cruce.
 * vale(E, N) descarta puntos (la vía, el corte entre kilómetros).
 */
export function crucesDeCaminos(viales, vale) {
  const HUECO = 14, cabos = [];
  for (const o of viales) {
    if (o.t !== 'r' || o.V.length < 3) continue;
    for (const [k, k2] of [[0, 1], [o.V.length - 1, o.V.length - 2]]) {
      const q = o.V[k], r = o.V[k2], l = Math.hypot(q.E - r.E, q.N - r.N) || 1;
      if (vale(q.E, q.N)) cabos.push({ o, q, dx: (q.E - r.E) / l, dy: (q.N - r.N) / l, grupo: cabos.length, lado: [] });
    }
  }
  const orillas = (q) => [[q.E + q.nx * q.wi, q.N + q.ny * q.wi, q.Z], [q.E - q.nx * q.wd, q.N - q.ny * q.wd, q.Z]];
  const media = (q) => (q.wi + q.wd) / 2;
  const raiz = (i) => { while (cabos[i].grupo !== i) i = cabos[i].grupo; return i; };
  const delante = (c, E, N) => { const x = E - c.q.E, y = N - c.q.N; return x * c.dx + y * c.dy > -0.2 * Math.hypot(x, y); };
  cabos.forEach((c, i) => {
    for (let j = i + 1; j < cabos.length; j++) {
      const b = cabos[j], d = Math.hypot(b.q.E - c.q.E, b.q.N - c.q.N);
      if (b.o === c.o || d - media(c.q) - media(b.q) > HUECO || Math.abs(b.q.Z - c.q.Z) > 0.3 + d * 0.12) continue;
      if (delante(c, b.q.E, b.q.N) && delante(b, c.q.E, c.q.N)) cabos[raiz(j)].grupo = raiz(i);
    }
    // El costado del camino o la carretera que tiene enfrente
    let mejor = null;
    for (const o of viales) if (o !== c.o) for (let k = 1; k < o.V.length - 1; k++) {
      const q = o.V[k], d = Math.hypot(q.E - c.q.E, q.N - c.q.N) - media(q);
      if (d < (mejor ? mejor.d : HUECO) && Math.abs(q.Z - c.q.Z) < 0.3 + d * 0.12 && delante(c, q.E, q.N)) mejor = { q, d };
    }
    if (mejor) {
      const { q } = mejor, s = (c.q.E - q.E) * q.nx + (c.q.N - q.N) * q.ny > 0 ? q.wi - 0.4 : 0.4 - q.wd, h = Math.min(3, media(c.q) + 0.5);
      c.lado = [-1, 1].map((e) => [q.E + q.nx * s + q.ny * h * e, q.N + q.ny * s - q.nx * h * e, q.Z]);
    }
  });
  const grupos = new Map();
  cabos.forEach((c, i) => { const g = raiz(i); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(c); });
  const out = [];
  for (const g of grupos.values()) {
    const P = g.flatMap((c) => [...orillas(c.q), ...c.lado]);
    if (P.length < 4) continue;
    // Envolvente convexa (cadena monótona), en sentido antihorario
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const gira = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const media1 = (L) => { const h = []; for (const p of L) { while (h.length > 1 && gira(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const borde = [...media1(P), ...media1([...P].reverse())];
    if (borde.length < 3) continue;
    let area = 0;
    borde.forEach((a, i) => { const b = borde[(i + 1) % borde.length]; area += (a[0] * b[1] - b[0] * a[1]) / 2; });
    const c = [0, 1, 2].map((k) => borde.reduce((s, p) => s + p[k], 0) / borde.length);
    if (area < 2 || area > 550 || !vale(c[0], c[1]) || !borde.every((p) => vale(p[0], p[1]) && Math.hypot(p[0] - c[0], p[1] - c[1]) < 22)) continue;
    const V = g.map(({ q }) => {
      const l = Math.hypot(c[0] - q.E, c[1] - q.N), n = Math.max(1, Math.ceil(l / 2)), nx = -(c[1] - q.N) / (l || 1), ny = (c[0] - q.E) / (l || 1), h = media(q);
      return Array.from({ length: n + 1 }, (_, i) => ({ E: q.E + (c[0] - q.E) * i / n, N: q.N + (c[1] - q.N) * i / n, Z: q.Z + (c[2] - q.Z) * i / n, s: l * i / n, nx, ny, wi: h, wd: h }));
    });
    out.push({ borde, c, V });
  }
  return out;
}
