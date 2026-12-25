import * as THREE from 'three';
import { COLOR_ORTO } from './terreno.js';
import { marcarColorDefinitivo } from './postproceso.js';

// Paisaje lejano real (relieve MDT200 y PNOA del IGN, scripts/importar-paisaje-lejano.py) más allá de los bloques de
// terreno de 480 m. Dos mallas: «media», 20,5 km de lado con foto a 10 m/píxel y malla de 160 m, y «fondo», 61 km de lado
// con foto a 80 m/píxel y malla de 640 m, para las sierras del horizonte.
const RUTA = './datos/albali/lejano';
const PASO_MEDIA = 160, PASO_FONDO = 640, HUNDIR_FONDO = 60;

export async function cargarPaisajeLejano() {
  try {
    const idx = await (await fetch(`${RUTA}/index.json`)).json();
    const bmp = await createImageBitmap(await (await fetch(`${RUTA}/relieve.png`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const { paso, nx, ny, base } = idx.relieve;
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0);
    const px = cx.getImageData(0, 0, nx, ny).data, Z = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {   // la imagen va de norte a sur
      const k = ((ny - 1 - j) * nx + i) * 4;
      Z[j * nx + i] = px[k] * 256 + px[k + 1] + base;
    }
    return { ...idx, claves: new Set(idx.teselas), paso, nx, ny, Z };
  } catch (err) {
    console.warn('Paisaje lejano no disponible:', err);
    return null;
  }
}

const cargarImagen = (url) => new Promise((res) => {
  const im = new Image();
  im.onload = () => res(im); im.onerror = () => res(null);
  im.src = url;
});

/**
 * @param {object} datos  lo que devuelve cargarPaisajeLejano()
 * @param {(E:number, N:number) => number|null} cotaFina  relieve de 40 m, para casar con los bloques cercanos
 * @param {(col, z, pend) => void} tenir  color del terreno cuando no hay foto
 */
export function crearPaisajeLejano({ datos, escena, W, cotaFina, tenir, matSinFoto, pxMedia = 2048, alCambiar = () => {} }) {
  const { tam, claves } = datos;
  const LADO = tam * 4, N_MEDIA = LADO / PASO_MEDIA + 1;
  let media = null, fondo = null, claveMedia = '', conFoto = true, visible = true, ventana = null, texRegion = null, turno = 0;

  const cota = (E, N) => {
    const fx = Math.max(0, Math.min(datos.nx - 1.001, (E - datos.e0) / datos.paso)), fy = Math.max(0, Math.min(datos.ny - 1.001, (N - datos.n0) / datos.paso));
    const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, a = j * datos.nx + i, Z = datos.Z;
    return (Z[a] * (1 - tx) + Z[a + 1] * tx) * (1 - ty) + (Z[a + datos.nx] * (1 - tx) + Z[a + datos.nx + 1] * tx) * ty;
  };
  const textura = (img) => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  const materialFoto = (map) => {
    const m = marcarColorDefinitivo(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }), { value: 1 });
    m.color = COLOR_ORTO;
    return m;
  };

  function malla(e0, n0, n, paso, uvDe) {
    const pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), col = new Float32Array(n * n * 3), Zb = new Float32Array(n * n), c = new THREE.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) Zb[j * n + i] = cota(e0 + i * paso, n0 + j * paso);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, z = Zb[k];
      pos[k * 3] = i * paso; pos[k * 3 + 1] = z; pos[k * 3 + 2] = -j * paso;
      const [u, v] = uvDe(e0 + i * paso, n0 + j * paso);
      uv[k * 2] = u; uv[k * 2 + 1] = v;
      const gx = (Zb[j * n + Math.min(n - 1, i + 1)] - Zb[j * n + Math.max(0, i - 1)]) / (2 * paso), gy = (Zb[Math.min(n - 1, j + 1) * n + i] - Zb[Math.max(0, j - 1) * n + i]) / (2 * paso);
      tenir(c, z, Math.hypot(gx, gy));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { e0, n0, n, paso, Zb, g };
  }
  /** Índices de la malla sin las celdas que descarta `fuera(E, N)` (centro de la celda). */
  function indices(m, fuera) {
    const idx = [];
    for (let j = 0; j < m.n - 1; j++) for (let i = 0; i < m.n - 1; i++) {
      if (fuera(m.e0 + (i + 0.5) * m.paso, m.n0 + (j + 0.5) * m.paso)) continue;
      const a = j * m.n + i;
      idx.push(a, a + 1, a + m.n, a + 1, a + m.n + 1, a + m.n);
    }
    m.g.setIndex(idx);
  }
  function montar(m, mat) {
    m.mat = mat;
    m.g.computeVertexNormals();
    m.g.computeBoundingSphere();
    m.mesh = new THREE.Mesh(m.g, conFoto && texRegion ? mat : matSinFoto);
    m.mesh.matrixAutoUpdate = false;
    m.mesh.visible = visible;
    m.mesh.userData.paisajeLejano = true;
    colocar(m);
    escena.add(m.mesh);
  }
  const colocar = (m) => { m.mesh.position.copy(W(m.e0, m.n0, 0)); m.mesh.updateMatrix(); };
  function quitar(m, conTextura) {
    if (!m) return;
    escena.remove(m.mesh); m.g.dispose();
    if (conTextura) m.mat.map?.dispose();
    m.mat.dispose();
  }

  /** Hueco y hundido bajo los bloques cercanos; en su borde toma la cota del relieve fino para que casen. */
  function encajarVentana() {
    if (!media || !ventana) return;
    const { E0, E1, N0, N1 } = ventana, m = media, p = m.g.attributes.position;
    for (const k of m.tocados) p.array[k * 3 + 1] = m.Zb[k];
    m.tocados.length = 0;
    const R = 640, a = (v, o) => Math.max(0, Math.min(m.n - 1, Math.round((v - o) / m.paso)));
    for (let j = a(N0 - R, m.n0); j <= a(N1 + R, m.n0); j++) for (let i = a(E0 - R, m.e0); i <= a(E1 + R, m.e0); i++) {
      const E = m.e0 + i * m.paso, N = m.n0 + j * m.paso, k = j * m.n + i;
      const pen = Math.min(E - E0, E1 - E, N - N0, N1 - N) + 40;
      const zF = cotaFina(E, N), peso = Math.min(1, Math.max(0, 1 + pen / R));
      let z = zF === null ? m.Zb[k] : m.Zb[k] + (zF - m.Zb[k]) * peso;
      if (pen > 0) { const t = Math.min(1, pen / 480); z -= 3 + 12 * t; }
      p.array[k * 3 + 1] = z;
      m.tocados.push(k);
    }
    p.needsUpdate = true;
    indices(m, (E, N) => E > E0 + 560 && E < E1 - 560 && N > N0 + 560 && N < N1 - 560);
  }

  async function construir(ie, iN) {
    const mio = ++turno, e0 = (ie - 2) * tam, n0 = (iN - 2) * tam;
    if (!texRegion) { const im = await cargarImagen(`${RUTA}/region.webp`); texRegion = im && textura(im); }
    // Composición de la foto media: debajo, la de la región, por si falta alguna tesela lejos de la vía
    const cv = document.createElement('canvas'); cv.width = cv.height = pxMedia;
    const cx = cv.getContext('2d'), lp = pxMedia / 4;
    if (texRegion) {
      const im = texRegion.image, k = im.width / (datos.e1 - datos.e0);
      cx.drawImage(im, (e0 - datos.e0) * k, (datos.n1 - n0 - LADO) * k, LADO * k, LADO * k, 0, 0, pxMedia, pxMedia);
    }
    const pedidas = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const c = `${ie - 2 + i}_${iN - 2 + j}`;
      if (claves.has(c)) pedidas.push(cargarImagen(`${RUTA}/${c}.webp`).then((im) => { if (im) cx.drawImage(im, i * lp, (3 - j) * lp, lp, lp); }));
    }
    await Promise.all(pedidas);
    if (mio !== turno) return;

    const m = malla(e0, n0, N_MEDIA, PASO_MEDIA, (E, N) => [(E - e0) / LADO, (N - n0) / LADO]);
    m.tocados = [];
    indices(m, () => false);
    // Fondo: solo dentro de la región; bajo la malla media se recorta dejando una celda de solape hundida
    const nF = (tam * 12) / PASO_FONDO + 1, eF = (ie - 6) * tam, nF0 = (iN - 6) * tam;
    const f = malla(eF, nF0, nF, PASO_FONDO, (E, N) => [(E - datos.e0) / (datos.e1 - datos.e0), (N - datos.n0) / (datos.n1 - datos.n0)]);
    const p = f.g.attributes.position.array;
    for (let j = 0; j < nF; j++) for (let i = 0; i < nF; i++) {
      const E = eF + i * PASO_FONDO, N = nF0 + j * PASO_FONDO;
      if (E > e0 && E < e0 + LADO && N > n0 && N < n0 + LADO) p[(j * nF + i) * 3 + 1] -= HUNDIR_FONDO;
    }
    indices(f, (E, N) => E < datos.e0 || E > datos.e1 || N < datos.n0 || N > datos.n1
      || (E > e0 + PASO_FONDO && E < e0 + LADO - PASO_FONDO && N > n0 + PASO_FONDO && N < n0 + LADO - PASO_FONDO));
    quitar(media, true); quitar(fondo, false);
    media = m; fondo = f;
    montar(media, materialFoto(textura(cv)));
    montar(fondo, materialFoto(texRegion));
    encajarVentana();
    alCambiar();
  }

  return {
    /** Ventana de bloques cercanos (UTM): se llama cada vez que cambia. */
    actualizar(E0, N0, E1, N1) {
      ventana = { E0, N0, E1, N1 };
      const ie = Math.round((E0 + E1) / 2 / tam), iN = Math.round((N0 + N1) / 2 / tam), c = `${ie}_${iN}`;
      if (c !== claveMedia) { claveMedia = c; construir(ie, iN); }
      encajarVentana();
    },
    reubicar() { for (const m of [media, fondo]) if (m) colocar(m); },
    setFoto(si) { conFoto = si; for (const m of [media, fondo]) if (m) m.mesh.material = si && texRegion ? m.mat : matSinFoto; },
    setVisible(si) { visible = si; for (const m of [media, fondo]) if (m) m.mesh.visible = si; },
    listo: () => Boolean(media),
  };
}
