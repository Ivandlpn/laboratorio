import * as THREE from 'three';
import { utmALonlat, lonlatAMercPx } from './proyeccion.js';

// Cargador asíncrono de Ortofoto Aérea PNOA (local del proyecto, IGN WMTS y respaldo Esri) sobre bloques UTM
export function crearOrtofoto3D({ maxAnisotropy, getFondoTerreno, getEje3D, getPasosSup }) {
  const cacheImg = new Map();
  const URL_PNOA = (z, x, y) => `https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix=${z}&tilerow=${y}&tilecol=${x}&format=image/jpeg`;
  const URL_ESRI = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

  let catalogoOrtoLocal = null;
  const cargarCatalogoLocal = (() => {
    let p = null;
    return () => {
      if (!p) {
        p = Promise.all([
          fetch('./datos/ortofotos/042.DES.V1.447_670/teselas.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('./datos/ortofotos/albali-orto/teselas.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('./datos/albali/mascara-orto/index.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]).then(([r042, rAlb, masc]) => {
          catalogoOrtoLocal = {
            pkg042: r042?.niveles || {},
            pkgAlbali: rAlb?.niveles || {},
            mascara: masc ? { z: masc.z, parciales: masc.parciales, vacias: new Set(masc.vacias) } : null,
          };
          return catalogoOrtoLocal;
        });
      }
      return p;
    };
  })();

  function existeEnNiveles(niveles, z, x, y) {
    if (!niveles) return false;
    const n = niveles[String(z)];
    if (!n || !n.cols) return false;
    const col = n.cols[x - n.x0];
    if (!col) return false;
    for (let i = 0; i < col.length; i += 2) {
      if (y >= col[i] && y <= col[i + 1]) return true;
    }
    return false;
  }

  function descargarImg(url) {
    return new Promise((res) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = url;
    });
  }

  /** ¿La tesela de la línea está entera dentro del vuelo? (máscara de scripts/generar-mascara-orto.py) */
  function teselaEntera(z, x, y) {
    const m = catalogoOrtoLocal?.mascara;
    if (!m) return true;
    if (z < m.z) return false;
    const n = 2 ** (z - m.z), k = `${Math.floor(x / n)}_${Math.floor(y / n)}`;
    if (m.vacias.has(k)) return false;
    const hex = m.parciales[k];
    if (!hex) return true;
    // Un bit por tesela de nivel 19
    const lado = Math.max(1, 8 / n), cx = Math.floor((x % n) * 8 / n), cy = Math.floor((y % n) * 8 / n);
    for (let j = cy; j < cy + lado; j++) for (let i = cx; i < cx + lado; i++) {
      const b = j * 8 + i;
      if (!((parseInt(hex[b >> 2], 16) >> (3 - (b & 3))) & 1)) return false;
    }
    return true;
  }

  /** capa: 'base' (la mejor foto disponible), 'ign' (PNOA o Esri), 'linea' (vuelo de la línea) o 'elda' (10 cm). */
  function obtenerTesela(z, x, y, capa = 'base') {
    const fuente = getFondoTerreno();
    const k = `${fuente}/${capa}/${z}/${x}/${y}`;
    if (cacheImg.has(k)) return cacheImg.get(k);
    const p = (async () => {
      if (fuente === 'esri') return descargarImg(URL_ESRI(z, x, y));
      if (capa === 'linea') return descargarImg(`./datos/ortofotos/albali-orto/${z}/${x}/${y}.webp`);
      if (capa === 'elda') return descargarImg(`./datos/ortofotos/042.DES.V1.447_670/${z}/${x}/${y}.webp`);
      if (capa === 'mascara') return descargarImg(`./datos/albali/mascara-orto/${x}_${y}.webp`);
      if (capa === 'base' && fuente === 'proyecto') {
        await cargarCatalogoLocal();
        if (catalogoOrtoLocal) {
          if (existeEnNiveles(catalogoOrtoLocal.pkg042, z, x, y)) {
            const im = await descargarImg(`./datos/ortofotos/042.DES.V1.447_670/${z}/${x}/${y}.webp`);
            if (im) return im;
          }
          if (existeEnNiveles(catalogoOrtoLocal.pkgAlbali, z, x, y)) {
            const im = await descargarImg(`./datos/ortofotos/albali-orto/${z}/${x}/${y}.webp`);
            if (im) return im;
          }
        }
      }
      const imPnoa = await descargarImg(URL_PNOA(z, x, y));
      if (imPnoa) return imPnoa;
      return descargarImg(URL_ESRI(z, x, y));
    })();
    cacheImg.set(k, p);
    p.then((im) => { if (!im && cacheImg.get(k) === p) cacheImg.delete(k); });
    if (cacheImg.size > 320) cacheImg.delete(cacheImg.keys().next().value);
    return p;
  }

  // Solo unos pocos bloques a la vez: sin tope, un viaje rápido pedía miles de teselas y agotaba la red del navegador
  const MAX_BLOQUES = 8, enEspera = [];
  let enMarcha = 0;
  /** `vigente()` dice, al llegarle el turno, si el bloque sigue en escena; si no, se descarta sin descargar nada. */
  async function generarTexturaBloque(E0, N0, tamBloque, zoom, vigente = () => true) {
    if (enMarcha >= MAX_BLOQUES) await new Promise((res) => { enEspera.push(res); });
    else enMarcha++;
    try {
      return vigente() ? await componerBloque(E0, N0, tamBloque, zoom) : null;
    } finally {
      const sig = enEspera.shift();   // el turno pasa al siguiente; si no hay nadie, queda libre
      if (sig) sig(); else enMarcha--;
    }
  }

  async function componerBloque(E0, N0, tamBloque, zoom) {
    const W_CV = zoom >= 19 ? 2048 : zoom === 18 ? 1024 : zoom === 17 ? 768 : 512;
    const pNW = lonlatAMercPx(utmALonlat(E0, N0 + tamBloque), zoom);
    const pNE = lonlatAMercPx(utmALonlat(E0 + tamBloque, N0 + tamBloque), zoom);
    const pSW = lonlatAMercPx(utmALonlat(E0, N0), zoom);
    const pSE = lonlatAMercPx(utmALonlat(E0 + tamBloque, N0), zoom);

    const txMin = Math.floor(Math.min(pNW[0], pNE[0], pSW[0], pSE[0]) / 256);
    const txMax = Math.floor(Math.max(pNW[0], pNE[0], pSW[0], pSE[0]) / 256);
    const tyMin = Math.floor(Math.min(pNW[1], pNE[1], pSW[1], pSE[1]) / 256);
    const tyMax = Math.floor(Math.max(pNW[1], pNE[1], pSW[1], pSE[1]) / 256);

    // En el borde del vuelo de la línea la foto acaba a medias: ahí se pone debajo la del IGN y se funde con la máscara
    const conCapas = getFondoTerreno() === 'proyecto';
    if (conCapas) await cargarCatalogoLocal();
    const pedidos = [], pedidosLinea = [], pedidosElda = [];
    let aMedias = false;
    if (conCapas && catalogoOrtoLocal.mascara) {
      for (let tx = txMin; tx <= txMax; tx++) for (let ty = tyMin; ty <= tyMax; ty++) {
        if (!existeEnNiveles(catalogoOrtoLocal.pkgAlbali, zoom, tx, ty) || !teselaEntera(zoom, tx, ty)) aMedias = true;
      }
    }
    for (let tx = txMin; tx <= txMax; tx++) for (let ty = tyMin; ty <= tyMax; ty++) {
      const pon = (lista, capa) => lista.push(obtenerTesela(zoom, tx, ty, capa).then((im) => ({ tx, ty, im })));
      if (!aMedias) { pon(pedidos, 'base'); continue; }
      const enLinea = existeEnNiveles(catalogoOrtoLocal.pkgAlbali, zoom, tx, ty);
      if (enLinea) pon(pedidosLinea, 'linea');
      if (!enLinea || !teselaEntera(zoom, tx, ty)) pon(pedidos, 'ign');
      if (existeEnNiveles(catalogoOrtoLocal.pkg042, zoom, tx, ty)) pon(pedidosElda, 'elda');
    }
    const [teselas, deLinea, deElda] = await Promise.all([pedidos, pedidosLinea, pedidosElda].map((p) => Promise.all(p)));
    if (![...teselas, ...deLinea, ...deElda].some((t) => t.im)) return null;

    const cv = document.createElement('canvas');
    cv.width = cv.height = W_CV;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#9c8a6b';
    ctx.fillRect(0, 0, W_CV, W_CV);

    const dxU = pNE[0] - pNW[0], dyU = pNE[1] - pNW[1];
    const dxV = pSW[0] - pNW[0], dyV = pSW[1] - pNW[1];
    const det = dxU * dyV - dyU * dxV || 1;
    // Píxeles de Mercator (al zoom de la foto, por «esc» si vienen de otro nivel) → lienzo de lado W
    const ponerTransf = (cx, W, esc = 1) => {
      const a = (W * dyV) / det, c = (-W * dxV) / det, b = (-W * dyU) / det, d = (W * dxU) / det;
      cx.setTransform(a * esc, b * esc, c * esc, d * esc, -(a * pNW[0] + c * pNW[1]), -(b * pNW[0] + d * pNW[1]));
    };
    const pintar = (cx, lista) => {
      ponerTransf(cx, W_CV);
      for (const { tx, ty, im } of lista) if (im) cx.drawImage(im, tx * 256 - 0.45, ty * 256 - 0.45, 256.9, 256.9);
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
    pintar(ctx, teselas);
    if (deLinea.length) {
      const m = catalogoOrtoLocal.mascara, esc = 2 ** (zoom - m.z), W_M = 512;
      const cm = document.createElement('canvas');
      cm.width = cm.height = W_M;
      const cxm = cm.getContext('2d'), partes = [];
      const desde = (t) => Math.floor(t / esc), hasta = (t) => Math.ceil((t + 1) / esc) - 1;
      for (let x = desde(txMin); x <= hasta(txMax); x++) for (let y = desde(tyMin); y <= hasta(tyMax); y++) {
        const k = `${x}_${y}`;
        if (m.vacias.has(k) || !existeEnNiveles(catalogoOrtoLocal.pkgAlbali, m.z, x, y)) continue;
        if (m.parciales[k]) partes.push(obtenerTesela(m.z, x, y, 'mascara').then((im) => ({ x, y, im })));
        else partes.push({ x, y, entera: true });
      }
      const listas = await Promise.all(partes);
      ponerTransf(cxm, W_M, esc);
      for (const { x, y, im, entera } of listas) {
        if (im) cxm.drawImage(im, x * 256 - 0.25, y * 256 - 0.25, 256.5, 256.5);
        else if (entera) cxm.fillRect(x * 256 - 0.25, y * 256 - 0.25, 256.5, 256.5);
      }
      const cl = document.createElement('canvas');
      cl.width = cl.height = W_CV;
      const cxl = cl.getContext('2d');
      pintar(cxl, deLinea);
      cxl.globalCompositeOperation = 'destination-in';
      cxl.drawImage(cm, 0, 0, W_CV, W_CV);
      ctx.drawImage(cl, 0, 0);
      cl.width = cl.height = 0;   // libera ya la memoria del lienzo auxiliar
    }
    pintar(ctx, deElda);

    // Enmascarar la ortofoto del tablero bajo los viaductos copiando terreno adyacente (±16..24 m) para evitar duplicado 2D/3D
    const eje = getEje3D?.();
    if (eje?.viaductos?.length) {
      const pxPorM = W_CV / tamBloque;
      const rPatch = Math.max(4, Math.round(7.5 * pxPorM));
      const pad = 28;
      for (const [va, vb] of eje.viaductos) {
        for (let pk = va + 4; pk <= vb - 4; pk += 7) {
          const m = eje.enPk(pk);
          if (m.E < E0 - pad || m.E > E0 + tamBloque + pad || m.N < N0 - pad || m.N > N0 + tamBloque + pad) continue;
          const cx = (m.E - E0) * pxPorM;
          const cy = (1 - (m.N - N0) / tamBloque) * W_CV;
          const nx = -m.ty, ny = m.tx;
          for (const lado of [-1, 1]) {
            const sx = Math.max(0, Math.min(W_CV - rPatch * 2, Math.round(cx + nx * lado * 19 * pxPorM - rPatch)));
            const sy = Math.max(0, Math.min(W_CV - rPatch * 2, Math.round(cy - ny * lado * 19 * pxPorM - rPatch)));
            for (const off of [1.5, 5.5]) {
              const dx = Math.round(cx + nx * lado * off * pxPorM - rPatch);
              const dy = Math.round(cy - ny * lado * off * pxPorM - rPatch);
              ctx.globalAlpha = off < 3 ? 0.92 : 0.72;
              ctx.drawImage(cv, sx, sy, rPatch * 2, rPatch * 2, dx, dy, rPatch * 2, rPatch * 2);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // Pasos superiores: la foto lleva el tablero (y su sombra) pintado sobre el suelo. Se tapa cada mitad con el terreno
    // que hay a su lado siguiendo la vía, así la explanada y los taludes casan.
    const pasos = eje ? (getPasosSup?.() || []) : [];
    if (pasos.length) {
      const pxPorM = W_CV / tamBloque;
      const px = (E, N) => [(E - E0) * pxPorM, (1 - (N - N0) / tamBloque) * W_CV];
      for (const ps of pasos) {
        const ofMax = Math.max(...ps.p.map((q) => Math.abs(q[4]))) - 4;
        const P = ps.p.filter((q) => Math.abs(q[4]) < ofMax);
        if (P.length < 2 || !P.some((q) => q[0] > E0 - 40 && q[0] < E0 + tamBloque + 40 && q[1] > N0 - 40 && q[1] < N0 + tamBloque + 40)) continue;
        const copia = document.createElement('canvas');
        copia.width = copia.height = W_CV;
        copia.getContext('2d').drawImage(cv, 0, 0);
        const m = eje.enPk(ps.pk), semi = ps.ancho / 2, salto = semi + 9;
        const franja = (l0, l1) => {
          ctx.beginPath();
          P.forEach((q, i) => { const [x, y] = px(q[0] + m.tx * l0, q[1] + m.ty * l0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
          for (let i = P.length - 1; i >= 0; i--) ctx.lineTo(...px(P[i][0] + m.tx * l1, P[i][1] + m.ty * l1));
          ctx.closePath();
        };
        for (const lado of [-1, 1]) for (const [borde, alfa] of [[8, 0.35], [6.5, 0.5], [5, 1]]) {
          ctx.save();
          franja(lado * -0.4, lado * (semi + borde));
          ctx.clip();
          for (const s of [-lado, lado]) {   // la foto de su lado manda; la del otro solo rellena si aquella cae fuera del bloque
            const d = s === lado ? salto : semi * 2 + 9;
            ctx.globalAlpha = alfa;
            ctx.drawImage(copia, -m.tx * s * d * pxPorM, m.ty * s * d * pxPorM);
          }
          ctx.restore();
        }
      }
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(16, maxAnisotropy || 8);
    return tex;
  }

  return { generarTexturaBloque, vaciarCache: () => cacheImg.clear() };
}
