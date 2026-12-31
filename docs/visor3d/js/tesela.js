import { crearMatAgua } from './agua.js';
import * as THREE from 'three';
import { crucesDeCaminos, leerViales, suavizarPerfil } from './viales.js';
import { GEO_TUBO, crearTendedorMensulas } from './mensula.js';
import { datosFachada, marcarEdificio, vestirFachada } from './pbr-mundo.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { fmtPk, lonlatAUTM, utmALonlat } from './proyeccion.js';
import { Malla, cinta, extruirSeccion, cajaOrientada, prisma, lamina, rectMinimo, cubiertaInclinada } from './geometria.js';
import { decodificarArboles } from './arboles.js';
import { hash2 } from './terreno.js';
import { cargarEdificiosOsmKm } from './entorno-osm.js';
import { construirCentroTraccion } from './centros-traccion.js';
import { origen as declarar } from './origen.js';

// Ancho supuesto del firme de cada tipo de vial (la cartografía trae el eje)

// Puntos cada 3 m como mucho: los recortes miran punto a punto, y un tramo largo con un vértice a cada lado de la
// vía la cruzaba a ras de suelo sin que ninguno de los dos cayera dentro del gálibo
const densificar = (coords) => {
  const out = [];
  for (let i = 0; i < coords.length; i++) {
    if (i > 0) {
      const a = coords[i - 1], b = coords[i], [Ea, Na] = lonlatAUTM(a[0], a[1]), [Eb, Nb] = lonlatAUTM(b[0], b[1]);
      const n = Math.ceil(Math.hypot(Eb - Ea, Nb - Na) / 3);
      for (let k = 1; k < n; k++) out.push(a.map((v, j) => (Number.isFinite(b[j]) ? v + (b[j] - v) * k / n : v)));
    }
    out.push(coords[i]);
  }
  return out;
};

export function crearGestorTeselas(ctx) {
  const {
    RUTA, meta, capasMeta, gruposVisibles, entornoKms, escena, Eje3D, Catenaria, MdtCorredor, HashCotas, W, cotaTerrenoUTM, asientoViales, actualizarVentanaTerreno, invalidarTerrenoEnCaja, MODELOS, ARB, matTejaArabe, PK_TERMINAL, viasCartografia, VIADUCTOS_REALES, viaductoReal, PERFIL_VIADUCTO, PERFIL_CAJON_VIAD, ESTACION_VILLENA, enZonaEstacion, PASOS_INF, PASOS_SUP, enPasoSuperior, PERGOLAS, RAMALES, CENTROS_TRACCION_CORREDOR, edificiosPorKm, COLOR_CAT_EDIF, fichaElemento, datosDePunto, mostrarFicha, ALTO_VALLA, mat, MAT_ALI, GEO_ROTULO, MAT_EST, valla, vallaRecinto, MAT_MALLA_VALLA, MAT_PUERTA_VALLA, matFoco, matBalizaRoja, matLumTunel, matSalidaEmerg, matCobreContacto, matBalasto, matSubbalasto, matCanaleta, matHormigonViad, matTunelBoveda, matFachada, texturizar, matEdifCivil, matEdifTecnico, matCubiertaPlana, matAndenGranito, matCarrilAlma, matCarrilCabeza, MAT_GRAPA, MAT_PLACA_GUIA, MAT_TIRAFONDO, carrilUIC60, matTraviesa, GEO,
  } = ctx;

  // Pilas de viaductos y pasos superiores: mismo hormigón visto pero en gris (el del tablero tira a beige)
  const matHormigonPila = matHormigonViad.clone();
  matHormigonPila.color.set('#a3abb4');
  // Los mat() van cacheados por color y opciones: cada uno de estos lleva una marca propia para no texturizar otros iguales
  const matAgua = crearMatAgua();
  const matLed = mat('#fff1c4', 1, { emissive: '#fff1c4', emissiveIntensity: 0.9 });
  // Metales con textura y desgaste propios: aparte de los mat(), que se comparten por color con otros elementos
  const cacheMetal = new Map();
  function metal(color, extra = {}, desgaste = 0.5) {
    const k = `${color}|${desgaste}|${JSON.stringify(extra)}`;
    if (!cacheMetal.has(k)) cacheMetal.set(k, texturizar(new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide, ...extra }), 'metal', { relieve: 0.5, desgaste }));
    return cacheMetal.get(k);
  }
  const matFirme = texturizar(new THREE.MeshStandardMaterial({ color: '#4a4b4c', roughness: 0.92, side: THREE.DoubleSide }), 'asfalto', { color: 0.9, charcos: true });
  const matAsfalto = matFirme.clone();
  Object.assign(matAsfalto, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const matCamino = texturizar(new THREE.MeshStandardMaterial({ color: '#a8987c', roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'zahorra');
  const matMarca = new THREE.MeshStandardMaterial({ color: '#dfe1df', roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const matGravaCT = texturizar(new THREE.MeshStandardMaterial({ color: '#a99d87', roughness: 1, side: THREE.DoubleSide }), 'zahorra');
  const matBancal = texturizar(new THREE.MeshStandardMaterial({ color: '#94866f', roughness: 1, side: THREE.DoubleSide }), 'zahorra');
  for (const m of [matHormigonPila, matFirme, matAsfalto, matCamino, matMarca, matGravaCT, matBancal]) m.userData.compartida = true;
  const cacheMatHilos = new Map();
  // Eje de vía más alejado a cada lado (cada 10 m de PK) donde hay apartados: scripts/derivar-ejes-via.mjs
  const distASegmento = (E, N, a, b) => {
    const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((E - a[0]) * vx + (N - a[1]) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(E - a[0] - t * vx, N - a[1] - t * vy);
  };
  const anchoPlataforma = new Map((viasCartografia?.plataforma || []).map(([pk, izq, der]) => [pk, [izq, der]]));
  const GEO_TRAVIESA_LEJOS = new THREE.BoxGeometry(0.25, 0.2, 2.6).translate(0, -0.1, 0);
  GEO_TRAVIESA_LEJOS.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(GEO_TRAVIESA_LEJOS.attributes.position.count * 3).fill(0.88), 3));
  GEO_TRAVIESA_LEJOS.userData.compartida = true;
  const matConoCamara = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  matConoCamara.userData.compartida = true;

  const teselasDisponibles = new Set();
  for (let k = Math.floor(Eje3D.pkIni / 1000); k <= Math.floor(Eje3D.pkFin / 1000); k++) teselasDisponibles.add(k);
  const teselasCargadas = new Map();
  const teselasEnVuelo = new Set();
  const caminosPorKm = new Map(), vialesPorKm = new Map();
  const grupoTeselas = new THREE.Group();
  escena.add(grupoTeselas);
  const MAX_TESELAS_CACHE = 12;
  const RADIO_TESELAS = 2;
  let ultimoKmCentral = -1;

  // Placas de PK Adif en los postes de catenaria (formato actual): rectángulo azul horizontal con el km en cifras grandes,
  // el hectómetro en cifra mediana y los metros en pequeño («428 7 63» = PK 428+763), y arriba a la derecha un recuadro
  // con borde amarillo con el número de vía. Cacheadas por metro y vía.
  const GEO_PLACA_PK = new THREE.PlaneGeometry(0.66, 0.34);
  GEO_PLACA_PK.userData.compartida = true;
  const cacheMatPlacaPk = new Map();
  function materialPlacaPk(pkM, via) {
    const pkR = Math.round(pkM);
    const clave = pkR * 10 + via;
    let m = cacheMatPlacaPk.get(clave);
    if (m) return m;
    const km = String(Math.floor(pkR / 1000)), resto = pkR % 1000;
    const hm = String(Math.floor(resto / 100)), mts = String(resto % 100).padStart(2, '0');
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 132;
    const x = cv.getContext('2d');
    x.fillStyle = '#1626e6';
    x.fillRect(0, 0, 256, 132);
    x.fillStyle = '#ffffff';
    x.textBaseline = 'alphabetic';
    x.textAlign = 'left';
    const fuente = (px) => `700 ${px}px "Arial Narrow", "Roboto Condensed", Arial, sans-serif`;
    // Cifras estrechas y altas, como en la placa real
    const texto = (t, px, cx, base, estrecho = 0.78) => {
      x.save(); x.font = fuente(px); x.translate(cx, base); x.scale(estrecho, 1); x.fillText(t, 0, 0);
      const w = x.measureText(t).width * estrecho; x.restore(); return w;
    };
    let cx = 12;
    cx += texto(km, 92, cx, 116) + 10;
    cx += texto(hm, 64, cx, 116) + 8;
    texto(mts, 48, cx, 116);
    // Recuadro de vía con borde amarillo
    x.strokeStyle = '#f5c400'; x.lineWidth = 3;
    x.strokeRect(206, 6, 44, 40);
    x.font = fuente(20); x.textAlign = 'center';
    x.fillText(String(via), 228, 25);
    x.font = fuente(13);
    x.fillText('VÍA', 228, 41);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    m = new THREE.MeshBasicMaterial({ map: tex });
    cacheMatPlacaPk.set(clave, m);
    return m;
  }

  // Puertas de acceso en el vallado perimetral (provisionales aleatorias; sustituibles por listado exacto PK + lado)
  const PUERTAS_VALLADO = (() => {
    const lista = [];
    let s = 1337;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let pk = Eje3D.pkIni + 650; pk < Eje3D.pkFin - 750; pk += 1100 + Math.round(rnd() * 650)) {
      lista.push({ pk, lado: rnd() < 0.5 ? 1 : -1 });
    }
    return lista;
  })();

  // ---- Niveles de detalle del entorno real (distancias en m desde la cámara al centro de cada celda de 300 m) ----
  const CELDA_LOD = 300;
  const LOD_EDIF_MEDIO = 400, LOD_EDIF_FUERA = 1700;
  const LOD_ARB_MEDIO = 300, LOD_ARB_FUERA = 1300;
  // Copa lejana: icosaedro de 20 triángulos en la unidad de copa (x, z en [-1, 1], y en [0, 1]) con color de vértice
  const COPA_LEJANA = (() => {
    const g = new THREE.IcosahedronGeometry(1, 0).scale(0.9, 0.5, 0.9).translate(0, 0.5, 0);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = 0.62 + 0.38 * g.attributes.position.getY(i); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = t; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // Normales esféricas desde el centro de la copa: sin ellas las caras de espaldas al sol salían casi negras
    const p = g.attributes.position, nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i) / 0.9, y = (p.getY(i) - 0.5) / 0.5, z = p.getZ(i) / 0.9, l = Math.hypot(x, y, z) || 1;
      nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.userData.compartida = true;
    return g;
  })();

  // Cota de carril medida de las vías que no son las generales (scripts/importar-cotas-otras-vias.py), una sola descarga
  let pOtrasVias = null;
  const otrasVias = (km) => (pOtrasVias ||= fetch(`${RUTA}/cotas-otras-vias.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null))
    .then((j) => (j?.km?.[km] || []).map((d) => {
      const P = [], s = [];
      let E = 0, N = 0, Z = 0;
      for (let i = 0; i + 2 < d.length; i += 3) {
        E += d[i]; N += d[i + 1]; Z += d[i + 2];
        s.push(i ? s[s.length - 1] + Math.hypot(d[i], d[i + 1]) / 100 : 0);
        P.push([E / 100, N / 100, Z / 100]);
      }
      const z = suavizarPerfil(s, P.map((p) => p[2]), 20);
      return P.map((p, i) => ({ E: p[0], N: p[1], Z: z[i], s: s[i] }));
    }));

  async function cargarTeselaKm(km) {
    if (!teselasDisponibles.has(km) || teselasCargadas.has(km) || teselasEnVuelo.has(km)) return;
    teselasEnVuelo.add(km);
    try {
      const [rGeo, rTer, rEnt, { viales, marcas, biondas }, viasMedidas] = await Promise.all([
        fetch(`${RUTA}/km/${km}.geojson`).then((r) => (r.ok ? r.json() : { features: [] })).catch(() => ({ features: [] })),
        fetch(`${RUTA}/km/${km}-terreno.geojson`).then((r) => (r.ok ? r.json() : { features: [] })).catch(() => ({ features: [] })),
        entornoKms.has(km) ? fetch(`${RUTA}/entorno/${km}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null,
        fetch(`${RUTA}/viales/${km}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then(leerViales),
        otrasVias(km),
      ]);
      // Con entorno real (Catastro + LiDAR) no se siembran los árboles genéricos de la cartografía
      const entornoReal = !!rEnt;
      const arbolesReal = entornoReal ? decodificarArboles(rEnt) : null;
      if (arbolesReal) await MdtCorredor.asegurarCaja(arbolesReal.minE, arbolesReal.minN, arbolesReal.maxE, arbolesReal.maxN);

      const pkCentro = km * 1000 + 500;
      const pAncla = Eje3D.enPk(Math.max(Eje3D.pkIni, Math.min(Eje3D.pkFin, pkCentro)));
      const anclaE = pAncla.E, anclaN = pAncla.N, anclaZ = pAncla.Z;
      const L = (E, N, Z) => [E - anclaE, Z - anclaZ, -(N - anclaN)];

      // 1. Cotas topográficas de precisión del levantamiento DXF de Adif
      const ptsCota = [];
      let minE = 1e15, maxE = -1e15, minN = 1e15, maxN = -1e15;
      for (const f of rTer.features || []) {
        const g = f.geometry; if (!g) continue;
        if (g.type === 'Point') {
          const [lon, lat, z] = g.coordinates;
          if (!Number.isFinite(z) || z <= 5) continue;
          const [E, N] = lonlatAUTM(lon, lat);
          ptsCota.push([E, N, z, km]);
          if (E < minE) minE = E; if (E > maxE) maxE = E;
          if (N < minN) minN = N; if (N > maxN) maxN = N;
        } else if (g.type === 'LineString') {
          const cs = g.coordinates;
          for (let i = 0; i < cs.length; i += 3) {
            const [lon, lat, z] = cs[i];
            if (!Number.isFinite(z) || z <= 5) continue;
            const [E, N] = lonlatAUTM(lon, lat);
            ptsCota.push([E, N, z, km]);
            if (E < minE) minE = E; if (E > maxE) maxE = E;
            if (N < minN) minN = N; if (N > maxN) maxN = N;
          }
        }
      }
      if (ptsCota.length) {
        HashCotas.insertarKm(km, ptsCota);
        invalidarTerrenoEnCaja(minE, minN, maxE, maxN);
      }
      // Un retal de margen entre las dos calzadas de la pérgola no es una carretera: ahí solo pasa la autovía
      for (let i = viales.length - 1; i >= 0; i--) { const { t, V } = viales[i], q = V[V.length >> 1]; if (t !== 'a' && PERGOLAS.dentro(q.E, q.N)) viales.splice(i, 1); }
      // ¿Cae el punto en el firme de un vial? (árboles del LiDAR y vallas no van en medio de la carretera)
      // Explanadas donde se juntan los caminos: nunca sobre la vía ni en el corte entre dos kilómetros (allí el camino sigue)
      const explanadasCruce = crucesDeCaminos(viales, (E, N) => { const q = Eje3D.proyUTM(E, N); return q.d > 8.5 && Math.min(q.pk - km * 1000, km * 1000 + 1000 - q.pk) > 8; });
      const tramosCruce = explanadasCruce.flatMap((x) => x.V.map((V) => ({ V })));
      const rejaFirme = new Map();
      for (const { V } of [...viales, ...tramosCruce]) for (const v of V) {
        const k = `${Math.floor(v.E / 12)},${Math.floor(v.N / 12)}`;
        if (!rejaFirme.has(k)) rejaFirme.set(k, []);
        rejaFirme.get(k).push(v);
      }
      const enFirme = (E, N, margen = 0) => {
        const cx = Math.floor(E / 12), cy = Math.floor(N / 12);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of rejaFirme.get(`${cx + i},${cy + j}`) || []) {
          const dE = E - v.E, dN = N - v.N, lat = dE * v.nx + dN * v.ny;
          if (Math.abs(dE * v.ny - dN * v.nx) < 1.8 && lat < v.wi + margen && lat > -v.wd - margen) return v;
        }
        return null;
      };

      // 1 bis. El terreno se asienta a las carreteras y caminos, con la rasante medida por Adif (scripts/generar-viales.py)
      {
        let e0 = 1e15, e1 = -1e15, n0 = 1e15, n1 = -1e15;
        for (const { V } of viales) for (const v of V) { e0 = Math.min(e0, v.E); e1 = Math.max(e1, v.E); n0 = Math.min(n0, v.N); n1 = Math.max(n1, v.N); }
        // Las cabezas de los pasos superiores también asientan el terreno: si no, asomaba unos centímetros por su firme
        const cabezas = [];
        for (const ps of PASOS_SUP) {
          if (ps.km !== km) continue;
          const P = ps.p, n = P.length;
          for (const [q, r] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
            const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, ux = (q[0] - r[0]) / l, uy = (q[1] - r[1]) / l, g = (q[2] - r[2]) / l;
            const V = [-1, 0.5, 2, 3.5].map((d, i) => ({ E: q[0] + ux * d, N: q[1] + uy * d, Z: q[2] - 0.17 + g * d, s: i * 1.5, nx: -uy, ny: ux }));
            cabezas.push({ V, ancho: ps.ancho });
            for (const v of V) { e0 = Math.min(e0, v.E); e1 = Math.max(e1, v.E); n0 = Math.min(n0, v.N); n1 = Math.max(n1, v.N); }
          }
        }
        // Explanada y taludes de las otras vías a su cota medida: el relieve del IGN no trae el terraplén de la línea paralela
        const explanadas = [];
        for (const P of viasMedidas) {
          let V = [];
          const cierra = () => { if (V.length > 1) explanadas.push({ V, ancho: 4, via: true }); V = []; };
          P.forEach((p, i) => {
            const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.E - a.E, b.N - a.N) || 1;
            const v = { ...p, Z: p.Z - 0.6, nx: -(b.N - a.N) / l, ny: (b.E - a.E) / l }, bajo = enFirme(p.E, p.N, 3);
            // Ni sobre un tablero, ni donde pasa una carretera por debajo, ni junto a la vía general (tiene su explanada)
            if (Eje3D.proyUTM(p.E, p.N).d < 18 || RAMALES.cotaCarril(p.E, p.N) !== null || (bajo && p.Z - bajo.Z > 2.5)) { cierra(); return; }
            V.push(v);
            e0 = Math.min(e0, p.E); e1 = Math.max(e1, p.E); n0 = Math.min(n0, p.N); n1 = Math.max(n1, p.N);
          });
          cierra();
        }
        if (viales.length || cabezas.length || explanadas.length) {
          // Con el relieve fino ya bajado: con el provisional, un vial podría parecer un puente
          await MdtCorredor.asegurarCaja(e0 - 20, n0 - 20, e1 + 20, n1 + 20, invalidarTerrenoEnCaja);
          asientoViales.ponerKm(km, [...viales, ...tramosCruce, ...cabezas, ...explanadas]);
          invalidarTerrenoEnCaja(e0 - 20, n0 - 20, e1 + 20, n1 + 20);
        }
      }

      const raiz = new THREE.Group();
      raiz.position.copy(W(anclaE, anclaN, anclaZ));
      const grupos = {};
      for (const g of meta.grupos) {
        const grp = new THREE.Group();
        grp.visible = gruposVisibles[g.id];
        grupos[g.id] = grp;
        raiz.add(grp);
      }
      const etiquetas = [], etiquetasEdif = [], centrosPoligEdif = [], btsConstruidas = new Set(), centrosTraccionConstruidos = new Set();
      // BTS de la cartografía en este km: punto BTS (la torre) y los contornos cerrados de sus casetas a menos de 25 m
      const btsCartoKm = [];
      {
        const contornosBts = [];
        for (const f of rGeo.features || []) {
          if (f.properties?.c !== '050075' || !f.geometry) continue;
          const g = f.geometry;
          if (g.type === 'Point') {
            const [E, N] = lonlatAUTM(g.coordinates[0], g.coordinates[1]);
            btsCartoKm.push({ E, N, contornos: [] });
          } else {
            const cs = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates;
            if (cs?.length >= 4) contornosBts.push(cs);
          }
        }
        for (const cs of contornosBts) {
          const [E, N] = lonlatAUTM(cs[0][0], cs[0][1]);
          let mejor = null, dMin = 25;
          for (const b of btsCartoKm) { const d = Math.hypot(b.E - E, b.N - N); if (d < dMin) { dMin = d; mejor = b; } }
          if (mejor) mejor.contornos.push(cs);
        }
        // Las BTS del eje (btsInfo) que ya trae la cartografía no se vuelven a construir con el modelo tipo
        for (const b of btsCartoKm) {
          for (const bi of Eje3D.btsInfo || []) if (Math.hypot(bi.e - b.E, bi.n - b.N) < 80) btsConstruidas.add(bi);
        }
      }

      const mSubbal = new Malla(), mBal = new Malla(), mCarAlma = new Malla(), mCarCab = new Malla();
      const mHiloContacto = new Malla(), mApoyoViad = new Malla();
      const mViadTablero = new Malla(), mPretil = new Malla(), mAceroGalv = new Malla();
      const mPilaGris = new Malla(); // pilas de viaductos y pasos superiores: hormigón gris
      const mTunelBoveda = new Malla(), mTunelAcera = new Malla(), mBarandillaTunel = new Malla();
      const lamparas = [];   // farolas del km, en coordenadas de la tesela (js/luces.js)
      const mHormigonObra = new Malla(), mBancal = new Malla(), mCanaleta = new Malla(), mCuneta = new Malla();
      const mAsfalto = new Malla(), mMarcaVial = new Malla(), mMallaAntivand = new Malla(), mBionda = new Malla(), mCamino = new Malla(), mMarca = new Malla(), mMarcaSup = new Malla();
      const mPantalla = new Malla(), mValla = new Malla(), mPuerta = new Malla(), mAlambreValla = new Malla();
      const mEdif = new Malla(), mEdifTec = new Malla(), mCubierta = new Malla(), mTejaAdif = new Malla(), mMarquesina = new Malla(), mAnden = new Malla();
      const mArmarioVia = new Malla(), mSubest = new Malla(), mTrafo = new Malla(), mAisladorAT = new Malla(), mCajaControl = new Malla(), mAgua = new Malla();
      // Centros de tracción (ATI, ATF y subestaciones): paneles blancos, juntas, puertas, grava, bloque, autotransformador…
      const mCT = { panel: new Malla(), junta: new Malla(), puerta: new Malla(), grava: new Malla(), bloque: new Malla(), trafo: new Malla(),
        aisladorGris: new Malla(), barandilla: new Malla(), bajante: new Malla(), rejilla: new Malla() };
      const caminosKm = [];
      const registrarCamino = (vial, zOff = 0.08) => {
        const len = vial.length ? vial[vial.length - 1].s : 0;
        if (len >= 45) caminosKm.push({ km, pts: vial.map((v) => ({ E: v.E, N: v.N, Z: v.Z + zOff, s: v.s })), len });
      };
      const mConoCamara = new Malla();
      const agregarConoCamara = (ox, oy, oz, tx, ty, tz) => {
        const dx = tx - ox, dy = ty - oy, dz = tz - oz;
        const d = Math.hypot(dx, dy, dz) || 1;
        const fx = dx / d, fy = dy / d, fz = dz / d;
        let rx = -fz, rz = fx;
        const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
        const ux = fy * rz, uy = fz * rx - fx * rz, uz = -fy * rx;
        const dist = Math.min(d, 75), hw = dist * Math.tan(24 * Math.PI / 180), hh = hw * 9 / 16;
        const cx = ox + fx * dist, cy = oy + fy * dist, cz = oz + fz * dist;
        const vo = mConoCamara.v(ox, oy, oz);
        const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) =>
          mConoCamara.v(cx + rx * sx * hw + ux * sy * hh, cy + uy * sy * hh, cz + rz * sx * hw + uz * sy * hh)
        );
        mConoCamara.tri(vo, esq[0], esq[1]);
        mConoCamara.tri(vo, esq[1], esq[2]);
        mConoCamara.tri(vo, esq[2], esq[3]);
        mConoCamara.tri(vo, esq[3], esq[0]);
      };

      // Acumuladores de hilos 3D (LineSegments en coordenadas locales)
      const segContacto = [], segSustent = [], segPendolas = [], segFeeder = [], segLineaElec = [];
      const viasTerminal = [];   // ejes de vía cartografiados de la terminal de Alicante: { pts: [E, N, Z], acum, apoyos }
      const torresElecCarto = [], lineasElecCarto = [];
      const linSeg = (arr, a, b) => { arr.push(a[0], a[1], a[2], b[0], b[1], b[2]); };

      const inst = {
        traviesa: [], traviesaLejos: [], placaAsiento: [], poste: [], cimientoPoste: [], placaPoste: [], contrapeso: [], tuboMensula: [], abrazadera: [], grapaSust: [], aislador: [],
        senalPoste: [], senalFoco: [], baculoCamara: [], casetaVia: [], baliza: [], armario: [], arqueta: [], hitoPk: [],
        tronco: [], copa: [], copaOlivo: [], farola: [], foco: [], posteValla: [], lumTunel: [], cartelTunel: [],
        torreElectrica: [], sujecion: new Map(),
      };
      const baculosCarto = [];
      const baculosCctvMeta = [];
      const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
      const EJE_Y = new THREE.Vector3(0, 1, 0);
      const matInst = (pos, yaw, sx = 1, sy = 1, sz = 1) => M4.compose(V3.set(pos[0], pos[1], pos[2]), Q4.setFromAxisAngle(EJE_Y, yaw), S3.set(sx, sy, sz)).clone();
      const tendedor = crearTendedorMensulas(inst, (E, N, Z) => L(E, N, Z));

      // 2. Superestructura continua de doble vía AV (entreeje 4,70 m, paso Hermite 5 m) + viaductos + túneles + catenaria tensa EAC-350
      const pk0 = Math.max(Eje3D.pkIni, km * 1000);
      const pk1 = Math.min(Eje3D.pkFin, (km + 1) * 1000);
      if (pk1 > pk0) {
        const PASO_M = 5;
        const muestras = [];
        for (let pk = Math.max(Eje3D.pkIni, pk0 - PASO_M); pk <= Math.min(Eje3D.pkFin, pk1 + PASO_M); pk += PASO_M) {
          muestras.push(Eje3D.enPk(pk));
        }
        const muestrasVia = muestras.filter((m) => m.pk <= PK_TERMINAL);

        // 2a. Subbalasto de coronación (13,8 m), canaletas longitudinales ADIF (±5,92 m), balasto y carriles UIC 60
        let trSub = [], trCanI = [], trCanD = [];
        const flushSub = () => { if (trSub.length >= 2) cinta(mSubbal, trSub, 13.8, -0.56, -0.43, 0.75, 0.14); trSub = []; };
        const flushCanI = () => { if (trCanI.length >= 2) cinta(mCanaleta, trCanI, 0.52, -0.54, -0.25, 0.02, 2.0); trCanI = []; };
        const flushCanD = () => { if (trCanD.length >= 2) cinta(mCanaleta, trCanD, 0.52, -0.54, -0.25, 0.02, 2.0); trCanD = []; };
        const flushCan = () => { flushCanI(); flushCanD(); };
        for (const m of muestrasVia) {
          if (!m.enViaducto && !m.enTunel) trSub.push(L(m.E, m.N, m.Z));
          else flushSub();
          if (!m.enTunel) {
            const nx = -m.ty, ny = m.tx, offC = m.sep * 0.5 + 3.57, zC = m.enViaducto ? m.Z + 0.12 : m.Z;
            // Donde hay una vía de apartado, la canaleta tipo caería bajo su balasto: ahí va por fuera (capa 050150)
            const anc = anchoPlataforma.get(Math.round(m.pk / 10) * 10);
            if (anc && anc[0] < -5) flushCanI(); else trCanI.push(L(m.E - nx * offC, m.N - ny * offC, zC));
            if (anc && anc[1] > 5) flushCanD(); else trCanD.push(L(m.E + nx * offC, m.N + ny * offC, zC));
          } else flushCan();
        }
        flushSub();
        flushCan();

        for (const signo of [-1, 1]) {
          const ptsVia = muestrasVia.map((m) => {
            const nx = -m.ty, ny = m.tx, off = signo * (m.sep * 0.5);
            return L(m.E + nx * off, m.N + ny * off, m.Z);
          });
          cinta(mBal, ptsVia, 3.45, -0.44, -0.23, 0.85, 0.25);
          for (const rOff of [-0.7175, 0.7175]) {
            const ptsR = muestrasVia.map((m) => {
              const nx = -m.ty, ny = m.tx, off = signo * (m.sep * 0.5) + rOff;
              return L(m.E + nx * off, m.N + ny * off, m.Z);
            });
            carrilUIC60(mCarAlma, mCarCab, ptsR);
          }
          // Cinta 3D continua de cobre-plata para el hilo de contacto a Z + 5,300 m, en zigzag de ±20 cm entre apoyos (fuera de túneles)
          let trContacto = [];
          const flushContacto = () => {
            if (trContacto.length >= 2) cinta(mHiloContacto, trContacto, 0.024, 5.292, 5.312, 0, 0.5);
            trContacto = [];
          };
          const pksHilo = [...muestrasVia.map((m) => m.pk), ...Catenaria.apoyosEntre(muestrasVia[0]?.pk ?? pk0, muestrasVia[muestrasVia.length - 1]?.pk ?? pk1, signo).map((a) => a.pk)]
            .sort((x, y) => x - y);
          for (const pk of pksHilo) {
            const m = Eje3D.enPk(pk);
            const nx = -m.ty, ny = m.tx, off = signo * (m.sep * 0.5) + Catenaria.descentramiento(pk, signo);
            if (!m.enTunel) trContacto.push(L(m.E + nx * off, m.N + ny * off, m.Z));
            else flushContacto();
          }
          flushContacto();
        }

        // 2b. Traviesas AI-04 + sujeciones Vossloh SKL-14 a su espaciado real de 0,6 m, en una rejilla global de PK (la misma
        // del tramo dinámico de los trabajos de mantenimiento y de las pisadas de la inspección a pie)
        for (let iT = Math.ceil(pk0 / 0.6); iT * 0.6 < Math.min(pk1, PK_TERMINAL); iT++) {
          const pk = iT * 0.6;
          const m = Eje3D.enPk(pk);
          const yaw = Math.atan2(m.ty, m.tx), nx = -m.ty, ny = m.tx;
          for (const signo of [-1, 1]) {
            const off = signo * (m.sep * 0.5);
            // Cara superior de la traviesa = cabeza de carril (Z + 0,022) - 172 mm de carril - 10 mm de placa
            const p = L(m.E + nx * off, m.N + ny * off, m.Z - 0.16);
            const mt = matInst(p, yaw);
            inst.traviesa.push(mt);
            const tramo = Math.floor(pk / 100);
            if (!inst.sujecion.has(tramo)) inst.sujecion.set(tramo, { mats: [], p });
            inst.sujecion.get(tramo).mats.push(mt);
          }
        }
        // (Las arquetas genéricas cada 55 m se retiraron el 2026-11-15: solo se dibujan las del listado de fibra óptica)
        for (let pkH = Math.ceil(pk0 / 200) * 200; pkH < Math.min(pk1, PK_TERMINAL); pkH += 200) {
          const m = Eje3D.enPk(pkH);
          const yaw = Math.atan2(m.ty, m.tx), nx = -m.ty, ny = m.tx;
          const pH = L(m.E + nx * (m.sep * 0.5 + 3.12), m.N + ny * (m.sep * 0.5 + 3.12), m.Z - 0.35);
          inst.hitoPk.push(matInst(pH, yaw));
          if (pkH % 500 === 0) {
            const el = document.createElement('div');
            el.className = 'etq';
            el.textContent = 'PK ' + fmtPk(pkH);
            const obj = new CSS2DObject(el);
            obj.position.set(pH[0], pH[1] + 2.35, pH[2]);
            obj.userData = { pk: pkH, enTunel: Boolean(m.enTunel) };
            raiz.add(obj);
            etiquetas.push(obj);
          }
        }

        // 2c. Viaductos de cajón pretensado con impostas, pantallas, apoyos pot, juntas de dilatación, estribos y pilas
        let tramoV = [];
        const cerrarViad = () => {
          if (tramoV.length < 2) { tramoV = []; return; }
          const ptsV = tramoV.map((m) => L(m.E, m.N, m.Z));
          const vReal = viaductoReal(tramoV[0].enViaducto);
          extruirSeccion(mViadTablero, ptsV, vReal ? vReal.perfil : PERFIL_CAJON_VIAD, true, 0.08);
          extruirSeccion(mViadTablero, ptsV, PERFIL_VIADUCTO, true, 0.08);
          for (const s of [-1, 1]) {
            const ptsP = tramoV.map((m) => L(m.E + (-m.ty) * s * 6.98, m.N + m.tx * s * 6.98, m.Z));
            cinta(mPretil, ptsP, 0.10, -0.08, 1.54, 0, 0.25);
            // Acera de mantenimiento e imposta de borde + pasamanos metálico doble
            const ptsAc = tramoV.map((m) => L(m.E + (-m.ty) * s * 6.55, m.N + m.tx * s * 6.55, m.Z));
            cinta(mHormigonObra, ptsAc, 0.72, -0.14, 0.04, 0, 0.2);
            cinta(mAceroGalv, ptsP, 0.05, 1.52, 1.58, 0, 0.3);
            cinta(mAceroGalv, ptsP, 0.04, 0.92, 0.96, 0, 0.3);
          }
          for (let i = 0; i < tramoV.length; i += 2) {
            const m = tramoV[i], ux = m.tx, uz = -m.ty;
            for (const s of [-1, 1]) {
              const pm = L(m.E + (-m.ty) * s * 6.98, m.N + m.tx * s * 6.98, m.Z);
              cajaOrientada(mAceroGalv, pm[0], pm[2], pm[1] - 0.12, pm[1] + 1.58, ux, uz, 0.14, 0.16);
            }
          }
          tramoV = [];
        };
        for (const m of muestras) { if (m.enViaducto) tramoV.push(m); else cerrarViad(); }
        cerrarViad();

        // Estribos con juntas de dilatación en extremos de viaducto y pilas intermedias cada 42 m con aparatos de apoyo pot
        for (const [va, vb] of Eje3D.viaductos) {
          if (vb < pk0 || va > pk1) continue;
          const vr = VIADUCTOS_REALES.get(va);
          if (vr) {
            // Viaducto medido: estribos cerrados entre el borde del tablero y el eje de apoyos, y pilas en su PK real
            for (const [pkApoyo, pkBorde] of [[vr.pkEstribo1, va], [vr.pkEstribo2, vb]]) {
              const pkMed = (pkApoyo + pkBorde) / 2;
              if (pkMed < pk0 || pkMed >= pk1) continue;
              const me = Eje3D.enPk(pkMed), pE = L(me.E, me.N, me.Z);
              const ux = me.tx, uz = -me.ty, nx = -uz, nz = ux, largo = Math.abs(pkApoyo - pkBorde) + 1.2;
              const zTer = cotaTerrenoUTM(me.E, me.N) - anclaZ;
              // Cuerpo del estribo bajo la losa de transición
              cajaOrientada(mViadTablero, pE[0], pE[2], Math.min(zTer - 1.5, pE[1] - 4), pE[1] - 0.45, ux, uz, largo, 14.4);
              // Aletas laterales que contienen el terraplén de acceso
              for (const s of [-1, 1]) {
                cajaOrientada(mViadTablero, pE[0] + nx * s * 7.05, pE[2] + nz * s * 7.05, Math.min(zTer - 1, pE[1] - 3.5), pE[1] - 0.2, ux, uz, largo, 0.6);
              }
              // Aparatos de apoyo y junta con aparato de dilatación de vía en el eje de apoyos
              const ma = Eje3D.enPk(pkApoyo), pA = L(ma.E, ma.N, ma.Z);
              for (const s of [-2.4, 0, 2.4]) {
                cajaOrientada(mApoyoViad, pA[0] + nx * s, pA[2] + nz * s, pA[1] - vr.cotaFondo - 0.32, pA[1] - vr.cotaFondo + 0.02, ma.tx, -ma.ty, 0.8, 0.8);
              }
            }
            vr.pilasPk.forEach((pkP, iP) => {
              if (pkP < pk0 || pkP >= pk1) return;
              const vp = Eje3D.enPk(pkP), pC = L(vp.E, vp.N, vp.Z);
              const ux = vp.tx, uz = -vp.ty, nx = -uz, nz = ux;
              const ySuelo = cotaTerrenoUTM(vp.E, vp.N) - anclaZ;
              const yFondo = pC[1] - vr.cotaFondo, yCoron = yFondo - 0.35;
              // Dos apoyos bajo la losa; en las tres pilas centrales, puntos fijos (apoyo fijo más grande)
              const fijo = vr.pilas.puntosFijos?.includes(iP + 1);
              for (const s of [-1, 1]) {
                cajaOrientada(mApoyoViad, pC[0] + nx * s * 1.6, pC[2] + nz * s * 1.6, yCoron, yFondo + 0.02, ux, uz, fijo ? 1.2 : 0.85, fijo ? 1.2 : 0.85);
              }
              // Fuste de pila de 5,2 m de ancho con aristas achaflanadas (dos cajas cruzadas) hasta 1 m bajo el terreno
              const yPie = ySuelo - 1.0;
              cajaOrientada(mPilaGris, pC[0], pC[2], yPie, yCoron, ux, uz, vr.pilas.grueso, vr.pilas.ancho - 0.5);
              cajaOrientada(mPilaGris, pC[0], pC[2], yPie, yCoron, ux, uz, vr.pilas.grueso - 0.5, vr.pilas.ancho);
              // Encepado enterrado (solo se ve en modo Rayos X)
              cajaOrientada(mHormigonObra, pC[0], pC[2], yPie - 1.6, yPie, ux, uz, 4.2, 7.6);
            });
            continue;
          }
          for (const [pkEst, dirAleta] of [[va, -1], [vb, 1]]) {
            if (pkEst >= pk0 && pkEst < pk1) {
              const me = Eje3D.enPk(pkEst), pE = L(me.E, me.N, me.Z), zTer = cotaTerrenoUTM(me.E, me.N) - anclaZ;
              const ux = me.tx, uz = -me.ty, nx = -uz, nz = ux;
              cajaOrientada(mViadTablero, pE[0] + ux * dirAleta * 2.3, pE[2] + uz * dirAleta * 2.3, Math.min(zTer - 1.5, pE[1] - 6.5), pE[1] - 0.42, ux, uz, 4.8, 14.6);
              cajaOrientada(mApoyoViad, pE[0], pE[2], pE[1] - 0.44, pE[1] - 0.06, ux, uz, 0.34, 14.1);
              for (const s of [-1, 1]) {
                cajaOrientada(mViadTablero, pE[0] + ux * dirAleta * 6.4 + nx * s * 6.95, pE[2] + uz * dirAleta * 6.4 + nz * s * 6.95, Math.min(zTer - 1.0, pE[1] - 4.5), pE[1] - 0.22, ux, uz, 7.8, 0.68);
              }
            }
          }
          const largoViad = vb - va;
          const vanos = Math.max(2, Math.round(largoViad / 36));
          const pasoLuz = largoViad / vanos;
          for (let iv = 1; iv < vanos; iv++) {
            const pkP = va + iv * pasoLuz;
            if (pkP < pk0 || pkP >= pk1) continue;
            const vp = Eje3D.enPk(pkP), pC = L(vp.E, vp.N, vp.Z);
            const zMinPier = Math.min(
              cotaTerrenoUTM(vp.E, vp.N),
              cotaTerrenoUTM(vp.E - vp.ty * 4.2, vp.N + vp.tx * 4.2),
              cotaTerrenoUTM(vp.E + vp.ty * 4.2, vp.N - vp.tx * 4.2),
            );
            const yCajon = pC[1] - 3.10;
            const yTer = Math.min((zMinPier - 1.2) - anclaZ, yCajon - 2.8);
            const ux = vp.tx, uz = -vp.ty, nx = -uz, nz = ux;
            // Aparatos de apoyo elastoméricos / pot entre capitel y cajón
            const yTopCap = yCajon - 0.22;
            for (const s of [-1, 1]) {
              cajaOrientada(mApoyoViad, pC[0] + nx * s * 2.15, pC[2] + nz * s * 2.15, yTopCap, yCajon + 0.03, ux, uz, 0.96, 0.96);
            }
            // Capitel abocinado superior con imposta biselada
            const yBaseCap = Math.max(yTer + 0.8, yTopCap - 1.85);
            cajaOrientada(mPilaGris, pC[0], pC[2], yBaseCap, yTopCap + 0.02, ux, uz, 2.7, 5.0, 3.6, 9.2);
            // Fuste esbelto achaflanado de hormigón visto hasta terreno
            if (yBaseCap > yTer + 0.35) {
              cajaOrientada(mPilaGris, pC[0], pC[2], yTer + 0.35, yBaseCap + 0.04, ux, uz, 2.9, 5.4, 2.5, 4.8);
              if (yBaseCap - yTer > 14) {
                cajaOrientada(mApoyoViad, pC[0], pC[2], yTer + 0.35, yBaseCap - 2.0, ux, uz, 3.0, 0.45);
              }
            }
            // Zapata masiva de cimentación enterrada
            cajaOrientada(mHormigonObra, pC[0], pC[2], yTer - 1.8, yTer + 0.45, ux, uz, 5.8, 9.2);
          }
        }

        // 2c bis. Viaductos de ramal de las bifurcaciones (vía única), dibujados enteros en la tesela de su primer km
        for (const r of RAMALES.lista) {
          if (r.km[0] !== km) continue;
          const pts = r.p.map((q) => L(q[0], q[1], q[2] + 0.3)); // a cota de carril
          const wMed = r.p.reduce((s, q) => s + q[3], 0) / r.p.length, a = wMed / 2;
          // Sección de losa de vía única (canto 1,8 m supuesto) escalada al ancho medido entre impostas
          const perfil = [[-a, -0.45], [a, -0.45], [a - 0.05, -0.7], [a * 0.55, -0.95], [a * 0.42, -2.25], [-a * 0.42, -2.25], [-a * 0.55, -0.95], [-a + 0.05, -0.7]];
          extruirSeccion(mViadTablero, pts, perfil, true, 0.08);
          if (!r.vias) cinta(mBal, pts, 3.4, -0.45, -0.18, 0.5, 0.25);   // con vías propias, el balasto va con cada una
          // Pilas cada 32 m (separación supuesta), corridas al punto más próximo que no caiga en la plataforma de la vía
          // principal (donde el ramal la cruza por encima)
          const pilas = new Set();
          for (let i = 12; i < r.p.length - 5; i += 8) {
            const j = [i, i + 1, i - 1, i + 2, i - 2, i + 3, i - 3].find((k) => {
              const [E, N] = r.p[k];
              // Ni en la vía principal ni en la calzada (o el tablero) de una carretera que pase por debajo
              return Eje3D.proyUTM(E, N).d >= (r.vias ? 8.5 : 7) && !enFirme(E, N, 2.2) && !PASOS_SUP.some((ps) => ps.p.some((q) => Math.hypot(q[0] - E, q[1] - N) < q[3] / 2 + 3));
            });
            if (j !== undefined) pilas.add(j);
          }
          for (let i = 0; i < r.p.length; i++) {
            const q = r.p[i], qn = r.p[Math.min(i + 1, r.p.length - 1)], qp = r.p[Math.max(i - 1, 0)];
            const tx = qn[0] - qp[0], ty = qn[1] - qp[1], lt = Math.hypot(tx, ty) || 1, nx = -ty / lt, ny = tx / lt;
            for (const s of [-1, 1]) {
              const pm = L(q[0] + nx * s * (q[3] / 2 - 0.1), q[1] + ny * s * (q[3] / 2 - 0.1), q[2] + 0.3);
              if (i % 2 === 0) cajaOrientada(mAceroGalv, pm[0], pm[2], pm[1] - 0.45, pm[1] + 1.1, tx / lt, -ty / lt, 0.12, 0.14);
            }
            // Pilas cada 32 m (separación supuesta; la cartografía no trae pilas): fuste ovalado con capitel y zapata
            if (pilas.has(i)) {
              const zSuelo = Math.min(cotaTerrenoUTM(q[0], q[1]), cotaTerrenoUTM(q[0] - ny * 2.5, q[1] + nx * 2.5), cotaTerrenoUTM(q[0] + ny * 2.5, q[1] - nx * 2.5));
              const yFondo = q[2] + 0.3 - 2.25;
              if (yFondo - zSuelo < 1.5) continue;
              const pC = L(q[0], q[1], 0), ux = tx / lt, uz = -ty / lt;
              const yZap = zSuelo - 1.4 - anclaZ;
              cajaOrientada(mHormigonObra, pC[0], pC[2], yZap, zSuelo + 0.45 - anclaZ, ux, uz, 3.6, 4.6);
              cajaOrientada(mPilaGris, pC[0], pC[2], zSuelo + 0.4 - anclaZ, yFondo - 1.2 - anclaZ, ux, uz, 2.0, 3.2);
              cajaOrientada(mPilaGris, pC[0], pC[2], Math.max(zSuelo + 0.4 - anclaZ, yFondo - 1.25 - anclaZ), yFondo - 0.28 - anclaZ, ux, uz, 2.0, 3.2, 2.6, 4.0);
              const nx2 = -uz, nz2 = ux;
              for (const s of [-1, 1]) cajaOrientada(mApoyoViad, pC[0] + nx2 * s * 0.9, pC[2] + nz2 * s * 0.9, yFondo - 0.3 - anclaZ, yFondo + 0.02 - anclaZ, ux, uz, 0.7, 0.7);
            }
          }
        }

        PERGOLAS.construir(km, { grupo: grupos.estructuras, L, anclaZ, cotaTerrenoUTM, mats: { hormigon: matHormigonPila, viga: matHormigonViad, firme: matFirme, marca: mat('#f1f5f9', 1, { roughness: 0.5 }), balasto: matBalasto, traviesa: mat('#a9a69d', 1, { roughness: 0.9 }), carril: mat('#5c4537', 1, { metalness: 0.5, roughness: 0.55 }) } });

        // 2c ter. Pasos superiores reconstruidos: tablero, calzada, pretiles, malla antivandálica, pilas y estribos
        for (const ps of PASOS_SUP) {
          if (ps.km !== km) continue;
          const mTab = new Malla(), mPret = new Malla(), mPilaPs = new Malla();
          // Detector de caída de objetos (DCO), como en el entorno 3D «paso-superior»: panel de lamas, malla, panel superior
          // inclinado hacia la vía, montantes verdes, dos tubos con fibra óptica y cajas terminales
          const mDcoLamas = new Malla(), mDcoMalla = new Malla(), mDcoVerde = new Malla(), mFibraA = new Malla(), mFibraB = new Malla(), mCajaDco = new Malla(), mFarola = new Malla(), mLed = new Malla();
          const P = ps.p; // [E, N, z, ancho, distancia firmada al eje], ordenados de un estribo al otro
          const zTab = (q) => q[2] - 0.12;
          const pts = P.map((q) => L(q[0], q[1], zTab(q)));
          const a = ps.ancho / 2;
          // Canto supuesto de losa o vigas: luz/20 con el vano mayor (3 vanos ≈ 0,45 L; 2 ≈ 0,5 L; 1 = L)
          const luz = ps.vanos === 1 ? ps.longitud : ps.vanos === 2 ? ps.longitud * 0.5 : ps.longitud * 0.45;
          let canto = Math.min(2.2, Math.max(1.15, luz / 20));
          // Pilas: nunca en la plataforma de la vía principal (±9,8 m) ni sobre el tablero de un ramal que pase por debajo
          const sobreRamal = (E, N, margen) => RAMALES.lista.some((r) => r.p.some((q) => Math.hypot(q[0] - E, q[1] - N) < q[3] / 2 + margen));
          const libre = (q) => Math.abs(q[4]) >= 9.8 && !sobreRamal(q[0], q[1], 2.5);
          const sAc = [0];
          for (let i = 1; i < P.length; i++) sAc.push(sAc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
          const sTot = sAc[sAc.length - 1];
          // Pasos largos (más de 100 m, como el de la salida de Alicante): pilas cada ~30 m y tablero de canto variable,
          // fino en el centro del vano y creciendo hacia las pilas (intradós en arco)
          const largo = sTot > 100;
          const apoyos = [];
          if (largo) {
            const n = Math.max(ps.vanos, Math.round(sTot / 30));
            for (let k = 1; k < n; k++) {
              const obj = sTot * k / n;
              let iMej = -1;
              P.forEach((q, i) => { if (libre(q) && Math.abs(sAc[i] - obj) < 11 && (iMej < 0 || Math.abs(sAc[i] - obj) < Math.abs(sAc[iMej] - obj))) iMej = i; });
              if (iMej > 0 && iMej < P.length - 1 && !apoyos.includes(iMej)) apoyos.push(iMej);
            }
            apoyos.sort((x, y) => x - y);
          }
          const sop = [0, ...apoyos.map((i) => sAc[i]), sTot];
          const luzMax = Math.max(...sop.slice(1).map((v, k) => v - sop[k]));
          const cantoPila = largo ? Math.min(4.2, Math.max(2.6, luzMax / 11)) : canto;
          if (largo) canto = Math.min(1.8, Math.max(1.3, luzMax / 26));
          const cantoEn = (i) => {
            if (!largo) return canto;
            let k = 0; while (k < sop.length - 2 && sAc[i] > sop[k + 1]) k++;
            const u = (sAc[i] - sop[k]) / Math.max(1, sop[k + 1] - sop[k]);
            return canto + (cantoPila - canto) * Math.abs(2 * u - 1) ** 3;
          };
          // Losa con imposta vertical de 0,9 m y voladizo de 0,6 m (antes el canto achaflanado se leía como un tubo)
          extruirSeccion(mTab, pts, [[-a, 0], [a, 0], [a, -0.9], [a - 0.6, -0.95], [-(a - 0.6), -0.95], [-a, -0.9]], true, 0.08);
          // Alma bajo la losa, de canto variable en los pasos largos
          {
            const b = a - 0.6;
            let prev = null;
            P.forEach((q, i) => {
              const [tx, ty] = (() => { const q1 = P[Math.min(i + 1, P.length - 1)], q0 = P[Math.max(i - 1, 0)]; const dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; })();
              const c = cantoEn(i), z = zTab(q), u = sAc[i] * 0.08;
              const pI = L(q[0] - ty * b, q[1] + tx * b, z), pD = L(q[0] + ty * b, q[1] - tx * b, z);
              const v = {
                si: mTab.v(pI[0], pI[1] - 0.95, pI[2], 0, u), sd: mTab.v(pD[0], pD[1] - 0.95, pD[2], 1, u),
                ii: mTab.v(pI[0], pI[1] - c, pI[2], 0, u), id: mTab.v(pD[0], pD[1] - c, pD[2], 1, u),
              };
              if (prev) {
                mTab.quad(prev.si, prev.ii, v.ii, v.si);
                mTab.quad(prev.id, prev.sd, v.sd, v.id);
                mTab.quad(prev.ii, prev.id, v.id, v.ii);
              }
              prev = v;
            });
          }
          // El firme y sus marcas los pone la carretera, que cruza el tablero sin cortes (js/viales.js)
          const tangente = (i) => {
            const q1 = P[Math.min(i + 1, P.length - 1)], q0 = P[Math.max(i - 1, 0)];
            const tx = q1[0] - q0[0], ty = q1[1] - q0[1], l = Math.hypot(tx, ty) || 1;
            return [tx / l, ty / l];
          };
          // Zona protegida por el DCO: proyección de la plataforma (±7,4 m) más 8 m a cada lado
          const ZONA_DCO = 15.4;
          const enZona = P.map((q) => Math.abs(q[4]) < ZONA_DCO);
          const tramos = (cond) => { // índices consecutivos que cumplen cond
            const out = []; let cur = null;
            P.forEach((_, i) => { if (cond(i)) { if (!cur) out.push(cur = []); cur.push(i); } else cur = null; });
            return out.filter((t) => t.length >= 2);
          };
          for (const s of [-1, 1]) {
            const pt = (i, off, dz = 0) => { const q = P[i], [tx, ty] = tangente(i); return L(q[0] - ty * s * off, q[1] + tx * s * off, zTab(q) + dz); };

            const off = a - 0.25;
            // Pretil de hormigón y bionda metálica de contención fuera de la zona del DCO
            for (const t of tramos((i) => !enZona[i])) {
              cinta(mPret, t.map((i) => pt(i, off)), 0.42, 0.0, 1.05, 0, 0.2);
              cinta(mBionda, t.map((i) => pt(i, off - 0.38, 0)), 0.08, 0.52, 0.78, 0, 0.2);
              for (let k = 0; k < t.length; k += 2) {
                const i = t[k], [tx, ty] = tangente(i), pb = pt(i, off - 0.38, 0);
                cajaOrientada(mBionda, pb[0], pb[2], pb[1], pb[1] + 0.80, tx, -ty, 0.08, 0.12);
              }
            }
            for (const t of tramos((i) => enZona[i])) {
              const base = t.map((i) => pt(i, off));
              cinta(mDcoLamas, base, 0.06, 0.0, 1.22, 0, 0.5);          // panel antivandálico de lamas
              cinta(mDcoMalla, base, 0.02, 1.22, 2.52, 0, 0.5);          // malla de protección intermedia
              // Panel superior de malla de 1,35 m inclinado 38° hacia la vía (vuela hacia fuera del tablero)
              const vuelo = 1.35 * Math.sin(38 * Math.PI / 180), sube = 1.35 * Math.cos(38 * Math.PI / 180);
              let prev = null;
              for (const i of t) {
                const b0 = pt(i, off, 2.52), b1 = pt(i, off + vuelo, 2.52 + sube);
                const v0 = mDcoMalla.v(b0[0], b0[1], b0[2]), v1 = mDcoMalla.v(b1[0], b1[1], b1[2]);
                if (prev) mDcoMalla.quad(prev[0], v0, v1, prev[1]);
                prev = [v0, v1];
              }
              for (const [o, z] of [[off, 1.22], [off, 2.52], [off + vuelo, 2.52 + sube]]) cinta(mDcoVerde, t.map((i) => pt(i, o, z)), 0.05, -0.025, 0.025, 0, 0.5); // marcos
              cinta(mFibraA, t.map((i) => pt(i, off + 0.07, 1.65)), 0.05, -0.025, 0.025, 0, 0.5);  // fibra óptica (circuito amarillo)
              cinta(mFibraB, t.map((i) => pt(i, off + 0.07, 2.5)), 0.05, -0.025, 0.025, 0, 0.5);   // fibra óptica (circuito azul)
              // Montantes verdes cada ~2,3 m con brazo hasta el panel superior
              let acum = 2.3;
              t.forEach((i, k) => {
                if (k) acum += Math.hypot(P[i][0] - P[t[k - 1]][0], P[i][1] - P[t[k - 1]][1]);
                if (acum < 2.3 && k !== t.length - 1) return;
                acum = 0;
                const [tx, ty] = tangente(i), p0 = pt(i, off, 0), pb = pt(i, off + vuelo * 0.9, 2.52 + sube * 0.9);
                cajaOrientada(mDcoVerde, p0[0], p0[2], p0[1], p0[1] + 2.7, tx, -ty, 0.09, 0.09);
                cajaOrientada(mDcoVerde, (p0[0] + pb[0]) / 2, (p0[2] + pb[2]) / 2, p0[1] + 2.45, pb[1], tx, -ty, 0.05, 0.05);
              });
              // Cajas terminales de la fibra en los dos extremos de la barrera
              for (const i of [t[0], t[t.length - 1]]) {
                const [tx, ty] = tangente(i), c = pt(i, off - 0.2, 0);
                cajaOrientada(mCajaDco, c[0], c[2], c[1] + 0.92, c[1] + 1.32, tx, -ty, 0.24, 0.32);
              }
            }
            // Visera de protección eléctrica de catenaria sobre las vías (25 kV): faldón inferior y bandeja metálica volada 0,85 m
            for (const t of tramos((i) => Math.abs(P[i][4]) < 8.5)) {
              cinta(mAceroGalv, t.map((i) => pt(i, off + 0.04, 0)), 0.06, -0.26, 0.05, 0, 0.5);
              let prevV = null;
              for (const i of t) {
                const vIn = pt(i, off + 0.04, 0.02), vOut = pt(i, off + 0.88, -0.06);
                const aV = mAceroGalv.v(vIn[0], vIn[1], vIn[2]), bV = mAceroGalv.v(vOut[0], vOut[1], vOut[2]);
                if (prevV) { mAceroGalv.quad(prevV[0], aV, bV, prevV[1]); mAceroGalv.quad(prevV[1], bV, aV, prevV[0]); }
                prevV = [aV, bV];
              }
            }
          }
          // Farolas de 7 m en los extremos del tablero, una a cada lado, con su brazo y luminaria LED
          for (const [i, s] of [[1, -1], [P.length - 2, 1]]) {
            const q = P[i], [tx, ty] = tangente(i), nx = -ty * s, ny = tx * s;
            const pie = L(q[0] + nx * (a - 0.55), q[1] + ny * (a - 0.55), zTab(q));
            cajaOrientada(mFarola, pie[0], pie[2], pie[1], pie[1] + 7.0, tx, -ty, 0.14, 0.14, 0.09, 0.09);
            const brazo = L(q[0] + nx * (a - 1.35), q[1] + ny * (a - 1.35), zTab(q));
            cajaOrientada(mFarola, brazo[0], brazo[2], pie[1] + 6.95, pie[1] + 7.07, nx, -ny, 1.6, 0.07);
            const led = L(q[0] + nx * (a - 2.0), q[1] + ny * (a - 2.0), zTab(q));
            cajaOrientada(mLed, led[0], led[2], pie[1] + 6.85, pie[1] + 6.97, nx, -ny, 0.6, 0.3);
            lamparas.push(new THREE.Vector3(led[0], pie[1] + 6.8, led[2]));
          }
          // Pilas fuera de la plataforma (a ±11 m del eje) y estribos en los extremos, hasta el terreno real
          const suelo = (q) => cotaTerrenoUTM(q[0], q[1]);
          const pila = (q, i) => {
            if (!libre(q)) return; // nunca invadir el gálibo ferroviario (±9,8 m) ni un ramal
            const zs = suelo(q), yFondo = zTab(q) - cantoEn(i);
            if (yFondo - zs < 1.2) return;
            const [tx, ty] = tangente(i), c = L(q[0], q[1], 0);
            // Fuste + zapata de cimentación enterrada 1,8 m + apoyos de neopreno bajo tablero
            cajaOrientada(mPilaPs, c[0], c[2], zs - 1.8 - anclaZ, zs + 0.35 - anclaZ, tx, -ty, 2.2, ps.ancho - 0.8);
            cajaOrientada(mPilaPs, c[0], c[2], zs - 0.2 - anclaZ, yFondo - 0.14 - anclaZ, tx, -ty, 1.1, ps.ancho - 2.0, 1.1, ps.ancho - 1.6);
            for (const sb of [-0.32, 0.32]) {
              const ca = L(q[0] - ty * sb * (ps.ancho - 2.2), q[1] + tx * sb * (ps.ancho - 2.2), 0);
              cajaOrientada(mApoyoViad, ca[0], ca[2], yFondo - 0.14 - anclaZ, yFondo + 0.02 - anclaZ, tx, -ty, 0.65, 0.65);
            }
          };
          if (largo) for (const i of apoyos) pila(P[i], i);
          else if (ps.vanos >= 2) {
            for (const lado of (ps.vanos === 3 ? [-1, 1] : [P[0][4] < -P[P.length - 1][4] ? -1 : 1])) {
              let iMej = -1, dMej = Infinity;
              P.forEach((q, i) => {
                if (!libre(q)) return;
                const d = Math.abs(q[4] - lado * 11.2);
                if (d < dMej) { dMej = d; iMej = i; }
              });
              if (iMej >= 0 && dMej < 4.5) pila(P[iMej], iMej);
            }
          }
          for (const i of [0, P.length - 1]) {
            const q = P[i];
            if (Math.abs(q[4]) < 10.5) continue; // nunca colocar un estribo sobre las vías
            const zs = suelo(q), yFondo = zTab(q) - cantoEn(i);
            const [tx, ty] = tangente(i), dir = i === 0 ? -1 : 1, c = L(q[0] + tx * dir * 1.2, q[1] + ty * dir * 1.2, 0);
            const yBaseEst = Math.min(zs, yFondo) - 1.8 - anclaZ;
            // Estribo cerrado (hasta el terreno del terraplén de acceso) y aletas laterales abocinadas 25°
            const q2 = P[i === 0 ? 1 : i - 1], cae = Math.max(0, (q2[2] - q[2]) / (Math.hypot(q2[0] - q[0], q2[1] - q[1]) || 1)) * 4;   // con pendiente, su canto exterior asomaba por el firme
            cajaOrientada(mTab, c[0], c[2], yBaseEst, zTab(q) - 0.05 - cae - anclaZ, tx, -ty, 2.8, ps.ancho + 0.5);
            for (const s of [-1, 1]) {
              const ang = s * 0.436 * dir;
              const ax = tx * Math.cos(ang) - ty * Math.sin(ang);
              const ay = tx * Math.sin(ang) + ty * Math.cos(ang);
              const ca = L(q[0] + tx * dir * 2.2 + ax * dir * 2.8 - ty * s * (a + 0.15), q[1] + ty * dir * 2.2 + ay * dir * 2.8 + tx * s * (a + 0.15), 0);
              cajaOrientada(mTab, ca[0], ca[2], yBaseEst, zTab(q) + 0.6 - anclaZ, ax, -ay, 6.2, 0.48, 6.2, 0.48);
            }
          }
          const ficha = {
            capa: 'Estructuras',
            origen: declarar('adif', 'Cartografía 3D de Adif: largo, ancho, gálibo y esviaje', 'vanos, canto, pilas, estribos y pretiles tipo'),
            nombre: `Paso superior PK ${fmtPk(ps.pk)}`,
            info: `Medido en la cartografía 3D de Adif: ${ps.longitud.toFixed(0)} m de largo, ${ps.ancho.toFixed(1)} m de ancho, gálibo ${ps.galibo.toFixed(1)} m sobre el carril y esviaje de ${ps.esviaje.toFixed(0)}°. `
              + (largo ? `Supuesto: ${apoyos.length + 1} vanos de hasta ${luzMax.toFixed(0)} m, canto de ${canto.toFixed(1)} m en el centro del vano a ${cantoPila.toFixed(1)} m sobre las pilas, estribos y pretiles tipo. ` : `Supuesto: ${ps.vanos} vano(s), canto de ${canto.toFixed(1)} m, pilas a ±11 m del eje, estribos y pretiles tipo. `)
              + `Sobre las vías (proyección de la plataforma más 8 m a cada lado), detector de caída de objetos (DCO): panel de lamas, malla, panel superior inclinado hacia la vía y dos circuitos de fibra óptica que se cortan si un objeto abate la barrera.`,
          };
          for (const [m, material, sombra] of [
            [mTab, matHormigonPila, true], [mPilaPs, matHormigonPila, true], [mPret, matHormigonViad, true],

            [mDcoLamas, metal('#2f4d3b', { roughness: 0.6, metalness: 0.3 }, 0.4), true],
            [mDcoMalla, mat('#cfd6d8', 0.32, { roughness: 0.6, depthWrite: false }), false],
            [mDcoVerde, metal('#2d4a3a', { metalness: 0.3, roughness: 0.6 }, 0.4), true],
            [mFibraA, mat('#ffd23a', 1, { emissive: '#ffb000', emissiveIntensity: 0.35 }), false],
            [mFibraB, mat('#35c8ff', 1, { emissive: '#1da8e0', emissiveIntensity: 0.35 }), false],
            [mCajaDco, mat('#dfe2e4', 1, { roughness: 0.5 }), true],
            [mFarola, metal('#3b4148', { metalness: 0.5, roughness: 0.45 }, 0.4), true],
            [mLed, matLed, false],
          ]) {
            if (m.vacia || !grupos.estructuras) continue;
            const mesh = new THREE.Mesh(m.construir(true), material);
            mesh.castShadow = sombra; mesh.receiveShadow = true;
            mesh.userData = ficha;
            grupos.estructuras.add(mesh);
          }
        }

        // 2d. Túneles de sección doble vía ADIF AV (85–100 m²): boquillas monumentales + bóveda dovelada + aceras + barandilla amarilla
        for (const tun of Eje3D.tuneles) {
          for (const [pkBoca, sFuera] of [[tun.pkIni, -1], [tun.pkFin, 1]]) {
            if (pkBoca >= pk0 && pkBoca < pk1) {
              const mb = Eje3D.enPk(pkBoca), pb = L(mb.E, mb.N, mb.Z);
              const ux = mb.tx, uz = -mb.ty, nx = -uz, nz = ux;
              for (const s of [-1, 1]) {
                cajaOrientada(mHormigonObra, pb[0] + nx * s * 7.45, pb[2] + nz * s * 7.45, pb[1] - 0.65, pb[1] + 8.75, ux, uz, 3.8, 1.65);
                cajaOrientada(mHormigonObra, pb[0] + ux * sFuera * 8.4 + nx * s * 7.95, pb[2] + uz * sFuera * 8.4 + nz * s * 7.95, pb[1] - 0.65, pb[1] + 5.4, ux, uz, 15.0, 0.88, 15.0, 0.58);
                // Albardilla metálica sobre aleta y baliza de gálibo en jamba
                cajaOrientada(mApoyoViad, pb[0] + ux * sFuera * 8.4 + nx * s * 7.95, pb[2] + uz * sFuera * 8.4 + nz * s * 7.95, pb[1] + 5.38, pb[1] + 5.52, ux, uz, 15.1, 0.68);
                cajaOrientada(mMarcaVial, pb[0] + ux * sFuera * 1.95 + nx * s * 6.58, pb[2] + uz * sFuera * 1.95 + nz * s * 6.58, pb[1] + 0.4, pb[1] + 2.6, ux, uz, 0.08, 0.24);
              }
              cajaOrientada(mHormigonObra, pb[0], pb[2], pb[1] + 7.45, pb[1] + 9.15, ux, uz, 4.0, 16.8);
              cajaOrientada(mHormigonObra, pb[0] + ux * sFuera * 0.25, pb[2] + uz * sFuera * 0.25, pb[1] + 9.05, pb[1] + 9.65, ux, uz, 4.6, 17.8, 4.2, 17.4);
              cajaOrientada(mApoyoViad, pb[0] + ux * sFuera * 0.25, pb[2] + uz * sFuera * 0.25, pb[1] + 9.63, pb[1] + 9.77, ux, uz, 4.3, 17.6);
            }
          }
        }

        // 2e. Pasos inferiores: marco de hormigón (solera, hastiales, losa y tímpanos) y aletas que siguen la ladera
        for (const pi of PASOS_INF) {
          if (pi.pk < pk0 || pi.pk >= pk1) continue;
          const ux = pi.ax, uz = -pi.ay;             // eje del paso en coordenadas locales (x = E, z = -N)
          const vx = pi.tx, vz = -pi.ty;             // dirección de la vía
          const punto = (sOff, lat) => L(pi.E + pi.ax * sOff + pi.tx * lat, pi.N + pi.ay * sOff + pi.ty * lat, pi.suelo);
          const y0 = pi.suelo - 0.5 - anclaZ + anclaZ; // cotas absolutas pasadas por L()
          const sIzq = -pi.bocaIzq, sDer = pi.bocaDer, hw = pi.ancho / 2;
          const yS = punto(0, 0)[1];                 // cota local del fondo
          const yLosa = yS + pi.galibo;
          // Solera y camino a lo largo de todo el paso
          const sc = (-pi.finIzq - 1 + pi.finDer + 1) / 2, largoTot = pi.finIzq + pi.finDer + 2;
          const pc = punto(sc, 0);
          // Bajo un puente ancho el suelo que sobra a los lados de la carretera es tierra; en un marco estrecho, la solera de hormigón
          const mSuelo = pi.ancho > 9 ? mCamino : mHormigonObra;
          cajaOrientada(mSuelo, pc[0], pc[2], yS - 0.45, yS + 0.02, ux, uz, largoTot, pi.ancho + 1.0);
          // De hastial a hastial, junto al camino y a su rasante
          for (const { V } of viales) {
            let prev = null;
            for (const q of V) {
              const s = (q.E - pi.E) * pi.ax + (q.N - pi.N) * pi.ay, l = (q.E - pi.E) * pi.tx + (q.N - pi.N) * pi.ty;
              if (Math.abs(l) > hw || s < -pi.finIzq - 1 || s > pi.finDer + 1 || Math.abs(q.Z - pi.suelo) > 3) { prev = null; continue; }
              const v = [-1, 1].map((e) => { const p = punto(s, e * (hw + 0.05)), y = q.Z - anclaZ + 0.02; return mSuelo.v(p[0], y, p[2], e, s * 0.25); });
              if (prev) { if ((q.E - prev.E) * pi.ax + (q.N - prev.N) * pi.ay > 0) mSuelo.quad(prev.v[0], v[0], v[1], prev.v[1]); else mSuelo.quad(prev.v[1], v[1], v[0], prev.v[0]); }
              prev = { v, E: q.E, N: q.N };
            }
          }
          // Marco bajo la plataforma
          const pm = punto((sIzq + sDer) / 2, 0), largoM = sDer - sIzq;
          for (const s of [-1, 1]) {
            const ph = punto((sIzq + sDer) / 2, s * (hw + 0.25));
            cajaOrientada(mHormigonObra, ph[0], ph[2], yS, yLosa, ux, uz, largoM, 0.5);
            // Cartela estructural interior en la unión hastial–losa superior
            const pcrt = punto((sIzq + sDer) / 2, s * (hw - 0.18));
            cajaOrientada(mHormigonObra, pcrt[0], pcrt[2], yLosa - 0.42, yLosa, ux, uz, largoM, 0.12, largoM, 0.42);
          }
          cajaOrientada(mHormigonObra, pm[0], pm[2], yLosa, yLosa + 0.6, ux, uz, largoM, pi.ancho + 1.0);
          // Tímpanos sobre la abertura, hasta la plataforma, con imposta de coronación
          const yTop = pi.zCarril - 0.55 - anclaZ;
          for (const sb of [sIzq, sDer]) {
            const pt = punto(sb, 0);
            if (yTop > yLosa + 0.6) {
              cajaOrientada(mHormigonObra, pt[0], pt[2], yLosa + 0.6, yTop, ux, uz, 0.4, pi.ancho + 1.0);
              cajaOrientada(mApoyoViad, pt[0], pt[2], yTop - 0.02, yTop + 0.10, ux, uz, 0.52, pi.ancho + 1.15);
            }
          }
          // Aletas: de la boca al final, a cada lado, con la coronación siguiendo el terreno que contienen
          const coronacion = (sOff, lado) => {
            const Ew = pi.E + pi.ax * sOff + pi.tx * lado * (hw + 1.2), Nw = pi.N + pi.ay * sOff + pi.ty * lado * (hw + 1.2);
            return Math.min(pi.zCarril - 0.5, Math.max(pi.suelo + 0.6, cotaTerrenoUTM(Ew, Nw) + 0.25)) - anclaZ;
          };
          for (const [s0, s1] of [[-pi.finIzq - 1, sIzq], [sDer, pi.finDer + 1]]) {
            const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 1.5));
            for (const lado of [-1, 1]) {
              for (let k = 0; k < n; k++) {
                const sa = s0 + (s1 - s0) * (k / n), sb = s0 + (s1 - s0) * ((k + 1) / n);
                const ya = coronacion(sa, lado), yb = coronacion(sb, lado);
                // Prisma de 0,5 m de espesor con la coronación inclinada entre sa y sb
                const v = [];
                for (const [sv, yTopv] of [[sa, ya], [sb, yb]]) {
                  for (const e of [-0.25, 0.25]) {
                    const b = punto(sv, lado * (hw + 0.25 + e));
                    v.push([b[0], yS - 0.3, b[2]], [b[0], yTopv, b[2]]);
                  }
                }
                // v: [a-in-bajo, a-in-alto, a-out-bajo, a-out-alto, b-in-bajo, b-in-alto, b-out-bajo, b-out-alto]
                const i = v.map((q) => mHormigonObra.v(q[0], q[1], q[2], q[0] * 0.25, q[1] * 0.25));
                mHormigonObra.quad(i[0], i[4], i[5], i[1]); // cara interior
                mHormigonObra.quad(i[2], i[3], i[7], i[6]); // cara exterior
                mHormigonObra.quad(i[1], i[5], i[7], i[3]); // coronación
                if (k === 0) mHormigonObra.quad(i[0], i[1], i[3], i[2]);
                if (k === n - 1) mHormigonObra.quad(i[4], i[6], i[7], i[5]);
              }
            }
          }
          void y0; void vx; void vz;
        }

        // 2f. Estación de Villena AV
        if (pk0 <= 435700 && pk1 > 435700) {
          const zR = Eje3D.enPk(435600).Z;                   // cota de carril en la estación
          const P = (pkP, of, z) => { const m = Eje3D.enPk(pkP); return L(m.E - m.ty * of, m.N + m.tx * of, z); };
          const Y = (z) => z - anclaZ;
          const anillo = (lista, z = zR) => { const a = lista.map(([pkP, of]) => { const q = P(pkP, of, z); return [q[0], q[2]]; }); a.push(a[0]); return a; };
          // Banda entre dos desplazamientos laterales a lo largo de [pa, pb], con puntos cada 20 m (sigue la curva)
          const banda = (pa, pb, of0, of1) => {
            const ks = []; for (let k = pa; k < pb; k += 20) ks.push(k); ks.push(pb);
            return anillo([...ks.map((k) => [k, of0]), ...ks.slice().reverse().map((k) => [k, of1])]);
          };
          const M = {}; for (const k of Object.keys(MAT_EST)) M[k] = new Malla();
          const rotulos = [];
          const yA = Y(zR + 0.76);                            // andén de 760 mm sobre carril (altura Adif para AV)
          // Andenes: de 10,42 m (1,72 m del eje de la vía de andén, a ±8,7 m) a 18,25 m; PK 435+379 a 435+690
          for (const sg of [1, -1]) {
            prisma(M.anden, banda(435379, 435690, sg * 10.42, sg * 18.25), Y(zR - 0.6), yA);
            prisma(M.bordeBlanco, banda(435379, 435690, sg * 10.42, sg * 10.62), yA, yA + 0.012);
            prisma(M.bandaRoja, banda(435379, 435690, sg * 10.62, sg * 11.3), yA, yA + 0.01);
            // Marquesina: losa oscura de 7,4 m a 4,2 m sobre el andén, pilares a 16,6 m cada 8,8 m (030051)
            const pmA = 435508, pmB = sg > 0 ? 435688 : 435688;
            prisma(M.marquesina, banda(pmA, pmB, sg * 10.7, sg * 18.1), yA + 4.2, yA + 4.55);
            for (let k = pmA + 4; k < pmB; k += 8.8) {
              const c = P(k, sg * 16.6, 0), m = Eje3D.enPk(k);
              cajaOrientada(M.pilar, c[0], c[2], yA, yA + 4.2, m.tx, -m.ty, 0.3, 0.3);
            }
            // Rótulos «Villena AV» colgados de la marquesina cada 45 m, de cara a la vía
            for (let k = pmA + 20; k < pmB; k += 45) {
              const c = P(k, sg * 12.6, 0), m = Eje3D.enPk(k);
              cajaOrientada(M.pilar, c[0], c[2], yA + 3.3, yA + 4.2, m.tx, -m.ty, 0.06, 0.06);
              rotulos.push({ x: c[0], y: yA + 3.02, z: c[2], yaw: Math.atan2(m.ty, m.tx) });
            }
            // Mobiliario de andén: bancos, papeleras y paneles informativos bajo la marquesina
            for (let k = pmA + 12; k < pmB - 8; k += 24) {
              const m = Eje3D.enPk(k);
              const cb = P(k, sg * 15.1, 0);
              cajaOrientada(M.pilar, cb[0], cb[2], yA, yA + 0.44, m.tx, -m.ty, 2.4, 0.52);
              cajaOrientada(M.chapa, cb[0], cb[2], yA + 0.44, yA + 0.50, m.tx, -m.ty, 2.5, 0.56);
              const cp = P(k + 2.2, sg * 15.3, 0);
              cajaOrientada(M.pilar, cp[0], cp[2], yA, yA + 0.85, m.tx, -m.ty, 0.42, 0.42);
            }
            for (let k = pmA + 32; k < pmB - 12; k += 50) {
              const m = Eje3D.enPk(k), ci = P(k, sg * 13.8, 0);
              cajaOrientada(M.pilar, ci[0], ci[2], yA + 3.1, yA + 4.2, m.tx, -m.ty, 0.06, 0.06);
              cajaOrientada(M.chapa, ci[0], ci[2], yA + 2.75, yA + 3.25, m.tx, -m.ty, 1.8, 0.14);
            }
          }
          // Vestíbulo-puente sobre las cuatro vías (PK 435+684 a 435+720, de -17,6 a +18,4 m): losa, fachadas de vidrio, cubierta
          const yP0 = Y(zR + 7.0), yP1 = Y(zR + 7.6), yP2 = Y(zR + 10.3);
          prisma(M.cubierta, anillo([[435684, -17.6], [435720, -17.6], [435720, 18.4], [435684, 18.4]]), yP0, yP1);
          for (const pkF of [435684.3, 435719.7]) {
            prisma(M.vidrio, anillo([[pkF - 0.08, -17.6], [pkF + 0.08, -17.6], [pkF + 0.08, 18.4], [pkF - 0.08, 18.4]]), yP1, yP2);
            for (let of = -17.6; of <= 18.4; of += 3) {
              const c = P(pkF, of, 0), m = Eje3D.enPk(pkF);
              cajaOrientada(M.pilar, c[0], c[2], yP1, yP2, m.tx, -m.ty, 0.12, 0.12);
            }
          }
          // Edificio de viajeros (lado aparcamiento): huella real 030001, zócalo de chapa y volumen alto de vidrio en mosaico
          const huellaEdif = [[435720, 18.4], [435720, 66.3], [435664, 66.5], [435664, 58.7], [435661, 58.7], [435661, 48.3], [435664, 48.3],
            [435664, 42.5], [435648, 42.6], [435648, 34.2], [435664, 34.2], [435664, 24.4], [435677, 24.4], [435680, 34.3], [435692, 34.2],
            [435692, 29], [435684, 29.1], [435684, 19.9], [435692, 19.9], [435692, 18.4]];
          const zSueloEd = Math.min(zR - 0.5, cotaTerrenoUTM(...(() => { const m = Eje3D.enPk(435690); return [m.E - m.ty * 45, m.N + m.tx * 45]; })()));
          prisma(M.chapa, anillo(huellaEdif), Y(zSueloEd - 0.3), Y(zR + 3.4));
          prisma(M.fachada, anillo(huellaEdif), Y(zR + 3.4), Y(zR + 10.3));
          prisma(M.vidrio, anillo([[435664.2, 24.6], [435676.8, 24.6], [435676.8, 33.9], [435664.2, 33.9]]), Y(zSueloEd), Y(zR + 3.4));
          // Torre de escaleras y ascensores del otro andén (huella real), de vidrio blanco
          prisma(M.vidrioBlanco, anillo([[435684, -17.6], [435720, -17.7], [435720, -29.5], [435688, -29.6], [435688, -29], [435684, -28.8], [435684, -19.5], [435688, -19.4], [435688, -17.6]]), Y(zR - 0.5), yP2);
          // Núcleos interiores de comunicación vertical (escaleras y huecos de ascensor) en ambos lados del vestíbulo-puente
          {
            const mV = Eje3D.enPk(435702);
            for (const ofCore of [-23.5, 21.8]) {
              const cAsc = P(435692, ofCore, 0);
              cajaOrientada(M.pilar, cAsc[0], cAsc[2], yA, yP2 - 0.3, mV.tx, -mV.ty, 2.6, 2.6);
              cajaOrientada(M.chapa, cAsc[0], cAsc[2], yA + 0.2, yA + 2.5, mV.tx, -mV.ty, 2.1, 2.1);
              for (let e = 0; e < 16; e++) {
                const u = e / 16, ce = P(435699 + u * 16, ofCore, 0);
                cajaOrientada(M.anden, ce[0], ce[2], yA + u * (yP0 - yA), yA + (u + 0.08) * (yP0 - yA), mV.tx, -mV.ty, 1.3, 2.2);
              }
            }
          }
          // Gran cubierta de celosía sobre puente y edificio: losa oscura con rejilla de vigas en diagonal por debajo
          const cub = [[435676, -32], [435728, -32], [435728, 70], [435676, 70]];
          prisma(M.cubierta, anillo(cub), Y(zR + 10.6), Y(zR + 11.0));
          {
            const m = Eje3D.enPk(435702), ux = m.tx, uz = -m.ty, nx = -uz, nz = ux;
            const d1x = (ux + nx) / Math.SQRT2, d1z = (uz + nz) / Math.SQRT2, d2x = (ux - nx) / Math.SQRT2, d2z = (uz - nz) / Math.SQRT2;
            for (let k = 435679; k < 435726; k += 6) {
              for (let of = -29; of < 68; of += 6) {
                const c = P(k, of, 0);
                cajaOrientada(M.celosia, c[0], c[2], Y(zR + 10.25), Y(zR + 10.6), d1x, d1z, 8.4, 0.18);
                cajaOrientada(M.celosia, c[0], c[2], Y(zR + 10.25), Y(zR + 10.6), d2x, d2z, 8.4, 0.18);
              }
            }
            // Pilares de la cubierta en el lado de la vía general y en el aparcamiento
            for (const of of [-31, 68]) {
              for (const k of [435680, 435702, 435724]) {
                const c = P(k, of, 0), zS = cotaTerrenoUTM(...(() => { const q = Eje3D.enPk(k); return [q.E - q.ty * of, q.N + q.tx * of]; })());
                cajaOrientada(M.pilar, c[0], c[2], Y(Math.min(zS, zR) - 0.3), Y(zR + 10.6), ux, uz, 0.45, 0.45);
              }
            }
          }
          // Explanada de aparcamiento asfaltada y glorieta ovalada de acceso (según plano arquitectónico de Villena AV)
          {
            const mmAp = Eje3D.enPk(435760);
            const zAp = cotaTerrenoUTM(mmAp.E - mmAp.ty * 46, mmAp.N + mmAp.tx * 46);
            prisma(mAsfalto, banda(435718, 435828, 19.5, 70.0), Y(zAp - 0.15), Y(zAp + 0.04));
            prisma(mAsfalto, banda(435638, 435726, 40.0, 72.0), Y(zAp - 0.15), Y(zAp + 0.04));
            // Isleta ajardinada ovalada central frente al edificio de viajeros
            const isleta = [];
            for (let i = 0; i < 20; i++) {
              const ang = (i / 20) * Math.PI * 2;
              isleta.push([435682 + Math.cos(ang) * 30, 56 + Math.sin(ang) * 10.5]);
            }
            isleta.push(isleta[0]);
            prisma(mHormigonObra, anillo(isleta), Y(zAp + 0.02), Y(zAp + 0.22));
            prisma(M.anden, anillo(isleta.map(([kp, op]) => [435682 + (kp - 435682) * 0.94, 56 + (op - 56) * 0.90])), Y(zAp + 0.20), Y(zAp + 0.26));
            for (const kp of [435662, 435675, 435688, 435701]) {
              const pAr = P(kp, 56, zAp + 0.26);
              inst.tronco.push(matInst(pAr, 0, 0.85, 2.2, 0.85));
              inst.copa.push(matInst([pAr[0], pAr[1] + 2.0, pAr[2]], kp * 0.1, 2.3, 2.1, 2.3));
            }
          }
          // Pérgolas fotovoltaicas del aparcamiento (5 bloques en 3 filas según plano: 2 + 2 + 1)
          for (const [pa, pb, o0, o1] of [
            [435721, 435766, 33.4, 38.6], [435772, 435820, 33.4, 38.6],
            [435729, 435768, 43.4, 53.4], [435774, 435815, 43.4, 53.4],
            [435773, 435815, 58.2, 63.4],
          ]) {
            const mm = Eje3D.enPk((pa + pb) / 2);
            const zS = cotaTerrenoUTM(mm.E - mm.ty * (o0 + o1) / 2, mm.N + mm.tx * (o0 + o1) / 2);
            prisma(M.placaSolar, banda(pa, pb, o0, o1), Y(zS + 2.9), Y(zS + 3.05));
            for (let k = pa + 2; k < pb; k += 7.5) {
              const c = P(k, (o0 + o1) / 2, 0), m = Eje3D.enPk(k);
              cajaOrientada(M.pilar, c[0], c[2], Y(zS - 0.2), Y(zS + 2.9), m.tx, -m.ty, 0.18, 0.18);
            }
          }
          // Pasarela cubierta de acceso desde el aparcamiento hacia el edificio de viajeros
          prisma(M.marquesina, banda(435720, 435816, 26.5, 31.0), Y(zR + 3.2), Y(zR + 3.45));
          const fichaEst = {
            capa: 'Estación de viajeros', nombre: 'Estación de Villena AV',
            origen: declarar('adif', 'Cartografía 3D de Adif: huellas y alturas; acabados según el proyecto de INES Ingenieros', 'celosía y pilares de cubierta'),
            info: 'PK 435+526 de la L042. Andenes de 7,8 m a 760 mm sobre carril con banda de borde, marquesinas, vestíbulo-puente acristalado sobre las cuatro vías, edificio de viajeros y torre de comunicación vertical en sus huellas de la cartografía 3D de Adif. Alturas de la cartografía (cubierta a unos 10,4 m sobre carril); acabados según las fotos del proyecto de INES Ingenieros para Adif. Celosía y pilares de cubierta, supuestos.',
          };
          for (const [k, malla] of Object.entries(M)) {
            if (malla.vacia || !grupos.edificios) continue;
            const mesh = new THREE.Mesh(malla.construir(true), MAT_EST[k]);
            mesh.castShadow = k !== 'vidrio'; mesh.receiveShadow = true;
            mesh.userData = fichaEst;
            grupos.edificios.add(mesh);
          }
          for (const r of rotulos) {
            if (!grupos.edificios) break;
            const mesh = new THREE.Mesh(GEO_ROTULO, MAT_EST.rotulo);
            mesh.position.set(r.x, r.y, r.z);
            mesh.rotation.y = r.yaw;
            mesh.userData = fichaEst;
            grupos.edificios.add(mesh);
          }
        }

        // 2g. Estación de Alicante-Terminal (fin del corredor)
        if (pk0 <= 485980 && pk1 > 485980) {
          const zR = Eje3D.enPk(485950).Z;                     // cota de carril en la playa de vías
          // PK y desplazamiento en el marco de la terminal (el eje anterior), en el que se midió la estación
          const P = (pkP, of, z) => { const m = Eje3D.marcoTerminal.enPk(pkP); return L(m.E - m.ty * of, m.N + m.tx * of, z); };
          const Y = (z) => z - anclaZ;
          const anillo = (lista) => { const a = lista.map(([pkP, of]) => { const q = P(pkP, of, 0); return [q[0], q[2]]; }); a.push(a[0]); return a; };
          const M = {}; for (const k of Object.keys(MAT_ALI)) M[k] = new Malla();
          // Vías de la terminal (desplazamiento del eje de cada vía en PK 485+800, 485+900, 485+960 y, las del lado izquierdo,
          // 486+000), medidas en la cartografía. Por el ancho entre carriles: L1-L5 y R1 ibérico; R2-R6 ancho estándar (AV),
          // bajo la marquesina histórica. Las del lado derecho acaban en topes en 485+977; las del izquierdo, en 486+007.
          const VIAS = {
            L1: [-24.8, -24.1, -21.9, -20.3], L2: [-21.3, -15.5, -13.8, -12.8], L3: [-13.6, -10.8, -9.1, -8.0],
            L4: [-5.5, -2.5, -0.9, 0.2], L5: [-3.1, 2.2, 3.9, 5.0],
            R1: [26.6, 37.1, 43.3], R2: [36.2, 46.7, 53.0], R3: [40.1, 50.6, 57.0], R4: [53.5, 64.0, 69.5], R5: [57.5, 68.0, 73.5], R6: [66.8, 77.3, 83.5],
          };
          const PKS_VIA = [485800, 485900, 485960, 486000];
          const ofVia = (id, pkP) => {
            const v = VIAS[id], n = v.length;
            let i = 0;
            while (i < n - 2 && pkP > PKS_VIA[i + 1]) i++;
            return v[i] + (v[i + 1] - v[i]) * (pkP - PKS_VIA[i]) / (PKS_VIA[i + 1] - PKS_VIA[i]);
          };
          // Andenes entre vías: [vía izquierda, vía derecha (o ancho fijo), PK inicio, PK fin, altura sobre carril]
          const ANDENES = [
            ['L1', 'L2', 485872, 486006, 0.68], ['L3', 'L4', 485800, 486006, 0.68], ['L5', 5.7, 485890, 486006, 0.68],
            ['R1', 'R2', 485790, 485976, 0.68], ['R3', 'R4', 485790, 485976, 0.76], ['R5', 'R6', 485790, 485976, 0.76],
          ];
          for (const [va, vb, pA, pB, h] of ANDENES) {
            const ks = []; for (let k = pA; k < pB; k += 15) ks.push(k); ks.push(pB);
            const izq = ks.map((k) => [k, ofVia(va, k) + 1.7]);
            const der = ks.map((k) => [k, typeof vb === 'number' ? ofVia(va, k) + 1.7 + vb : ofVia(vb, k) - 1.7]);
            prisma(M.anden, anillo([...izq, ...der.slice().reverse()]), Y(zR - 0.6), Y(zR + h));
            const banda = (lado, d0, d1) => anillo([...lado.map(([k, o]) => [k, o + d0]), ...lado.slice().reverse().map(([k, o]) => [k, o + d1])]);
            prisma(M.bordeAnden, banda(izq, 0.6, 0.8), Y(zR + h), Y(zR + h + 0.01));
            prisma(M.bordeAnden, banda(der, -0.8, -0.6), Y(zR + h), Y(zR + h + 0.01));
          }
          // Topes al final de cada vía
          for (const id of Object.keys(VIAS)) {
            const pkT = id[0] === 'L' ? 486007 : 485977.5;
            const c = P(pkT, ofVia(id, pkT), 0), m = Eje3D.enPk(pkT);
            cajaOrientada(M.tope, c[0], c[2], Y(zR - 0.1), Y(zR + 1.1), m.tx, -m.ty, 0.8, 2.6);
          }
          // Marquesinas de los andenes de alta velocidad (lado derecho, como en la vista aérea): una losa plana sobre cada
          // andén, ceñida a su ancho y sin cubrir las vías, sobre una fila de pilares centrales con vigas transversales
          for (const [va, vb, pA, pB, h] of ANDENES.filter((a) => a[0][0] === 'R')) {
            const ks = []; for (let k = pA; k < pB; k += 15) ks.push(k); ks.push(pB);
            const izq = ks.map((k) => [k, ofVia(va, k) + 1.95]);
            const der = ks.map((k) => [k, ofVia(vb, k) - 1.95]);
            const yT = Y(zR + h + 4.7);
            prisma(M.marqAV, anillo([...izq, ...der.slice().reverse()]), yT, yT + 0.32);
            for (let k = pA + 6; k < pB - 2; k += 10.5) {
              const oA = ofVia(va, k) + 1.95, oB = ofVia(vb, k) - 1.95;
              const c = P(k, (oA + oB) / 2, 0), m = Eje3D.enPk(k);
              cajaOrientada(M.hierro, c[0], c[2], Y(zR + h), yT, m.tx, -m.ty, 0.36, 0.36);
              cajaOrientada(M.hierro, c[0], c[2], yT - 0.42, yT, m.tx, -m.ty, 0.28, Math.max(1, oB - oA - 0.3));
            }
          }
          // Marquesinas blancas de los andenes del lado izquierdo (030051), sobre pilares
          for (const [pa, pb, o0, o1, desde] of [[485901, 486001, 4.2, 9.9, 0], [485989, 486002, -6.2, -1.5, 0]]) {
            void desde;
            prisma(M.marqAV, anillo([[pa, o0], [pb, o0 + (pa === 485901 ? 2.9 : 0.4)], [pb, o1], [pa, o1 - (pa === 485901 ? 2.9 : 0)]]), Y(zR + 0.68 + 3.9), Y(zR + 0.68 + 4.2));
            for (let k = pa + 3; k < pb; k += 9) {
              const c = P(k, (o0 + o1) / 2, 0), m = Eje3D.enPk(k);
              cajaOrientada(M.hierro, c[0], c[2], Y(zR + 0.68), Y(zR + 0.68 + 3.9), m.tx, -m.ty, 0.25, 0.25);
            }
          }
          // Edificio de viajeros en U (030001): cuerpo central hacia la avenida de Salamanca, dos alas hacia las vías y
          // vestíbulo acristalado entre ellas. Alturas de la cartografía: unos 12,4 m el cuerpo, 10 m las alas y 8,3 m el frente.
          const cuerpo = [[486037, 20.1], [486118, 22.6], [486118, 38.7], [486133, 39], [486137, 36.2], [486137, 33.2], [486138, 32.2],
            [486139, 23.2], [486140, 11], [486141, 3.6], [486142, -2.6], [486142, -10.2], [486142, -22.2], [486106, -23.4],
            [486106, -30.4], [486092, -30.6], [486063, -30.7], [486039, -31.4], [486038, -17.5]];
          const alaIzq = [[486009, -32.2], [486038, -31.2], [486038, -17.5], [486009, -17.5]];
          const alaDer = [[485979, 43.6], [485974, 87], [486034, 93.2], [486036, 62.7], [486037, 46.6], [486007, 46.6]];
          const vestibulo = [[486008, -17.5], [486037, -17.5], [486037, 46.6], [486007, 46.6]];
          const yS = Y(zR - 0.4);
          for (const [huella, hEd] of [[cuerpo, 12.4], [alaIzq, 10], [alaDer, 10]]) {
            prisma(M.fachada, anillo(huella), yS, Y(zR + hEd));
            prisma(M.cornisa, anillo(huella), Y(zR + hEd), Y(zR + hEd + 0.45));
            prisma(M.cubiertaEd, anillo(huella), Y(zR + hEd + 0.45), Y(zR + hEd + 0.6));
          }
          prisma(M.vestibulo, anillo(vestibulo), yS, Y(zR + 8.3));
          prisma(M.cornisa, anillo(vestibulo), Y(zR + 8.3), Y(zR + 8.7));
          const fichaAli = {
            capa: 'Estación de viajeros', nombre: 'Estación de Alicante-Terminal',
            origen: declarar('adif', 'Cartografía 3D de Adif: huellas, aleros y alturas', 'fachada, lucernario, cerchas y cubierta del edificio'),
            info: 'PK 485+975, fin de la L042. Edificio de viajeros de la MZA (1858), neoclásico y en planta en U, con su cuerpo central hacia la avenida de Salamanca; vías de ancho estándar (alta velocidad) según el ancho entre carriles de la cartografía, con una marquesina plana sobre cada andén que deja las vías al descubierto (como en la vista aérea); a su izquierda, las vías de ancho ibérico con marquesinas blancas. Seis andenes entre las vías reales y topes al final de cada una. Huellas, aleros y alturas de la cartografía 3D de Adif; fachada, lucernario, cerchas y cubierta del edificio, supuestos a partir de la descripción del catálogo municipal de protecciones.',
          };
          for (const [k, malla] of Object.entries(M)) {
            if (malla.vacia || !grupos.edificios) continue;
            const mesh = new THREE.Mesh(malla.construir(true), MAT_ALI[k]);
            mesh.castShadow = k !== 'vestibulo' && k !== 'lucernario'; mesh.receiveShadow = true;
            mesh.userData = fichaAli;
            grupos.edificios.add(mesh);
          }
        }

        let tramoT = [];
        const cerrarTunel = () => {
          if (tramoT.length < 2) { tramoT = []; return; }
          const NA = 28, R_INT = 6.85, R_EXT = 7.38;
          const profBov = [];
          for (let k = 0; k <= NA; k++) {
            const ang = -0.13 + (Math.PI + 0.26) * (k / NA);
            profBov.push([Math.cos(ang) * R_INT, 1.20 + Math.sin(ang) * 6.25]);
          }
          for (let k = NA; k >= 0; k--) {
            const ang = -0.13 + (Math.PI + 0.26) * (k / NA);
            profBov.push([Math.cos(ang) * R_EXT, 1.20 + Math.sin(ang) * 6.72]);
          }
          const ptsT = tramoT.map((m) => L(m.E, m.N, m.Z));
          extruirSeccion(mTunelBoveda, ptsT, profBov, true, 0.14);
          // Solera de hormigón continuo de vía en placa
          cinta(mHormigonObra, ptsT, 13.8, -0.62, -0.43, 0, 0.2);
          // Pasillos de evacuación a ambos lados (hastial izquierdo y derecho) con acera elevada, bordillo amarillo, barandilla y bandejas de cables
          for (const s of [-1, 1]) {
            const ptsAc = tramoT.map((m) => L(m.E + (-m.ty) * s * 5.80, m.N + m.tx * s * 5.80, m.Z));
            cinta(mTunelAcera, ptsAc, 1.45, -0.50, 0.35, 0, 0.2);
            const ptsBord = tramoT.map((m) => L(m.E + (-m.ty) * s * 5.06, m.N + m.tx * s * 5.06, m.Z));
            cinta(mBarandillaTunel, ptsBord, 0.14, 0.34, 0.38, 0, 0.2);
            const ptsBar = tramoT.map((m) => L(m.E + (-m.ty) * s * 5.12, m.N + m.tx * s * 5.12, m.Z));
            cinta(mBarandillaTunel, ptsBar, 0.08, 0.35, 1.38, 0, 0.2);
            cinta(mBarandillaTunel, ptsBar, 0.05, 0.82, 0.88, 0, 0.2);
            // Bandejas portacables de señalización y fibra óptica en el hastial
            const ptsBand = tramoT.map((m) => L(m.E + (-m.ty) * s * 6.45, m.N + m.tx * s * 6.45, m.Z));
            cinta(mAceroGalv, ptsBand, 0.28, 1.48, 1.54, 0, 0.2);
            cinta(mAceroGalv, ptsBand, 0.22, 1.92, 1.97, 0, 0.2);
          }
          // Luminarias en ambos hastiales del túnel, soportes de bóveda de catenaria cada 20 m y carteles de salida de emergencia cada 60 m
          for (let i = 0; i < tramoT.length; i += 4) {
            const m = tramoT[i], yaw = Math.atan2(m.ty, m.tx);
            const ux = m.tx, uz = -m.ty, nx = -m.ty, ny = m.tx;
            // Catenaria de túnel según plano oficial Adif: péndolas centrales dobles ancladas a clave de bóveda,
            // tirantes inclinados, ménsulas hacia ambas vías y aisladores de feeder en ambos hastiales
            for (const s of [-1, 1]) {
              const pS = L(m.E + nx * s * 0.42, m.N + ny * s * 0.42, m.Z);
              cajaOrientada(mAceroGalv, pS[0], pS[2], pS[1] + 5.25, pS[1] + 7.45, ux, uz, 0.11, 0.11);
              cajaOrientada(mAceroGalv, pS[0], pS[2], pS[1] + 7.36, pS[1] + 7.48, ux, uz, 0.24, 0.24);
              // Tirante diagonal desde la parte alta de la bóveda hasta el soporte central
              const pBov = L(m.E + nx * s * 1.65, m.N + ny * s * 1.65, m.Z + 7.12);
              const pSop = L(m.E + nx * s * 0.42, m.N + ny * s * 0.42, m.Z + 5.55);
              linSeg(segSustent, pBov, pSop);
              // Ménsula hacia la vía correspondiente, desde el soporte central
              const dT = Catenaria.descentramiento(m.pk, s), oHT = s * m.sep * 0.5 + dT;
              tendedor.mensula({ poste: [m.E + nx * s * 0.42, m.N + ny * s * 0.42], hilo: [m.E + nx * oHT, m.N + ny * oHT], Z: m.Z, hSust: 6.18, haciaPoste: dT * s < 0, rotula: 0.07, conAbrazadera: false });
              // Soporte y aislador de feeder en el hastial
              const pHas = L(m.E + nx * s * 6.08, m.N + ny * s * 6.08, m.Z);
              cajaOrientada(mAceroGalv, pHas[0], pHas[2], pHas[1] + 4.36, pHas[1] + 4.44, -ny, nx, 0.62, 0.08);
              inst.aislador.push(matInst(L(m.E + nx * s * 5.85, m.N + ny * s * 5.85, m.Z + 4.62), yaw));
            }
            // Luminarias en el hastial izquierdo y derecho (a 2,65 m sobre carril en la pared curva)
            for (const s of [-1, 1]) {
              const pL = L(m.E + nx * s * 6.48, m.N + ny * s * 6.48, m.Z + 2.65);
              inst.lumTunel.push(matInst(pL, yaw + (s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5)));
            }
            // Carteles luminosos verdes de salida de emergencia cada 60 m
            if (i % 12 === 0) {
              for (const s of [-1, 1]) {
                const pCart = L(m.E + nx * s * 6.55, m.N + ny * s * 6.55, m.Z + 2.05);
                inst.cartelTunel.push(matInst(pCart, yaw + (s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5)));
              }
            }
          }
          tramoT = [];
        };
        for (const m of muestras) { if (m.enTunel) tramoT.push(m); else cerrarTunel(); }
        cerrarTunel();

        // 2e. Catenaria EAC-350: postes HEB, contrapesos, ménsulas, brazos de atirantado, sustentador, péndolas e hilo en zigzag
        // Postes: en la posición y cota de la cartografía de Adif (capa 040242, bloque 2253); solo si un km no los trae
        // se generan cada 55 m como antes.
        const postesCarto = (rGeo.features || []).filter((f) => f.properties?.c === '040242' && f.properties?.b === '2253' && f.geometry?.type === 'Point');
        const usarPostesCarto = postesCarto.length > 0;

        // Terminal de Alicante: ejes de vía de la cartografía (050147 y 050117) con su longitud acumulada, para colgar
        // la catenaria de los postes reales y para descartar los «árboles» del LiDAR que caen sobre las vías.
        if (pk1 > PK_TERMINAL) for (const f of rGeo.features || []) {
          const c = f.properties?.c;
          if ((c !== '050147' && c !== '050117') || f.geometry?.type !== 'LineString') continue;
          const pts = f.geometry.coordinates.map((q) => {
            const [E, N] = lonlatAUTM(q[0], q[1]);
            return [E, N, q.length > 2 && Number.isFinite(q[2]) && q[2] > 5 ? q[2] : Eje3D.proyUTM(E, N).Z];
          });
          const acum = [0];
          for (let k = 1; k < pts.length; k++) acum.push(acum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
          if (acum[acum.length - 1] > 1 && Eje3D.proyUTM(pts[pts.length >> 1][0], pts[pts.length >> 1][1]).pk > PK_TERMINAL) viasTerminal.push({ pts, acum, apoyos: [] });
        }
        // Punto de una vía a la distancia s de su origen
        const enVia = (via, d) => {
          const { pts, acum } = via;
          let k = 1;
          while (k < pts.length - 1 && acum[k] < d) k++;
          const t = Math.max(0, Math.min(1, (d - acum[k - 1]) / (acum[k] - acum[k - 1] || 1))), a = pts[k - 1], b = pts[k];
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        };
        // Ménsula de un poste de la terminal: sale en la dirección del giro del bloque en la cartografía y llega a las
        // vías que encuentra (SUPUESTO: hasta 10 m y dos vías, como las ménsulas dobles de estación).
        const mensulaTerminal = (E, N, giro) => {
          if (!Number.isFinite(giro) || !viasTerminal.length) return;
          const ang = giro * Math.PI / 180, dx = Math.cos(ang), dy = Math.sin(ang);
          const cortes = [];
          for (const via of viasTerminal) {
            let mejor = null;
            for (let k = 1; k < via.pts.length; k++) {
              const ax = via.pts[k - 1][0] - E, ay = via.pts[k - 1][1] - N, bx = via.pts[k][0] - E, by = via.pts[k][1] - N;
              const la = -ax * dy + ay * dx, lb = -bx * dy + by * dx;
              if (la * lb > 0 || la === lb) continue;
              const u = la / (la - lb), t = (ax + u * (bx - ax)) * dx + (ay + u * (by - ay)) * dy;
              if (t > 1 && t <= 10 && (!mejor || t < mejor.t)) mejor = { t, via, d: via.acum[k - 1] + u * (via.acum[k] - via.acum[k - 1]) };
            }
            if (mejor) cortes.push(mejor);
          }
          if (!cortes.length) return;
          cortes.sort((a, b) => a.t - b.t);
          const t1 = cortes[0].t;
          const segunda = cortes.find((c) => c.t >= t1 + 3 && c.t <= t1 + 5.5);
          const tFin = segunda ? segunda.t : t1;
          // Apoyo en cada vía alcanzada (las que casi coinciden con otra son ramas del mismo desvío)
          for (const c of cortes) if (c.t <= tFin + 1.5) c.via.apoyos.push(c.d);
          const zHilo = enVia(cortes[0].via, cortes[0].d)[2];
          const enBrazo = (t) => [E + dx * t, N + dy * t];
          if (segunda) tendedor.mensulaDoble({ poste: [E, N], hilos: [enBrazo(t1), enBrazo(tFin)], Z: zHilo });
          else tendedor.mensula({ poste: [E, N], hilo: enBrazo(t1), Z: zHilo });
        };
        // lado: +1 izquierda del sentido creciente de PK, −1 derecha. Supuesto: vía 1 a la derecha y vía 2 a la izquierda.
        const agregarPlacaPkPoste = (E, N, zBase, tx, ty, yaw, pkM, lado = -1) => {
          if (!grupos.catenaria) return;
          const via = lado > 0 ? 2 : 1;
          const matP = materialPlacaPk(pkM, via);
          for (const dir of [1, -1]) {
            const pPl = L(E + tx * dir * 0.185, N + ty * dir * 0.185, zBase + 3.6);
            const mesh = new THREE.Mesh(GEO_PLACA_PK, matP);
            mesh.position.set(pPl[0], pPl[1], pPl[2]);
            mesh.rotation.y = yaw + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            mesh.userData = { placaPk: Math.round(pkM) * 10 + via, capa: 'Catenaria y señalización', origen: declarar('deducido', 'Una por poste de la cartografía; PK calculado sobre el eje', 'número de vía según el lado'), nombre: `Placa PK ${fmtPk(Math.round(pkM))}`, info: `PK ${fmtPk(pkM)} · Placa kilométrica azul Adif en poste de catenaria (km, hectómetro y metros). Supuesto: número de vía según el lado (vía ${via}).` };
            grupos.catenaria.add(mesh);
          }
        };
        if (usarPostesCarto) {
          postesCarto.forEach((f, iP) => {
            const c = f.geometry.coordinates, [E0, N0] = lonlatAUTM(c[0], c[1]);
            const q = Eje3D.proyUTM(E0, N0);
            if (q.enTunel || q.d < 3.2) return;
            if (PASOS_SUP.some((ps) => Math.abs(ps.pk - q.pk) < 16 && q.d < 5.8)) return;
            if (Eje3D.tuneles.some((t) => Math.min(Math.abs(q.pk - t.pkIni), Math.abs(q.pk - t.pkFin)) < 14 && q.d < 6.5)) return;
            const m = Eje3D.enPk(q.pk), yaw = Math.atan2(m.ty, m.tx), nx = -m.ty, ny = m.tx;
            const s = Math.sign((E0 - m.E) * nx + (N0 - m.N) * ny) || 1;   // lado de la vía (+ izquierda)
            // La peana cilíndrica (r = 0,43 m) va siempre al interior de la canaleta (offCan - 0,26 m) y adosada a ella, nunca encima
            const offCan = m.sep * 0.5 + 3.57;
            const maxDInterior = offCan - 0.69;
            let E = E0, N = N0, dPoste = q.d;
            if (!m.enViaducto && q.pk <= PK_TERMINAL && q.d > maxDInterior && q.d < offCan + 0.70) {
              dPoste = maxDInterior;
              E = m.E + nx * s * dPoste;
              N = m.N + ny * s * dPoste;
            }
            let zBase = Number.isFinite(f.properties.z) && f.properties.z > 5 ? f.properties.z : m.Z - 0.14;
            if (!m.enViaducto && q.pk <= PK_TERMINAL && dPoste <= 8.5) zBase = Math.max(zBase, m.Z - 0.14);
            const mtP = matInst(L(E, N, zBase), yaw);
            inst.poste.push(mtP);
            inst.cimientoPoste.push(mtP);
            inst.placaPoste.push(mtP);
            if (dPoste <= 12) agregarPlacaPkPoste(E, N, zBase, m.tx, m.ty, yaw, q.pk, s);
            if (q.pk > PK_TERMINAL) { mensulaTerminal(E, N, f.properties.g); return; }
            if (dPoste > 12) return; // poste de otra línea o de un ramal: sin ménsula hacia esta vía
            if (iP % 20 === 0) inst.contrapeso.push(mtP);
            // Ménsula desde el poste hasta el eje de la vía más cercana (a sep/2 del eje de la línea)
            const alcance = Math.max(1.2, dPoste - m.sep * 0.5 - s * Catenaria.descentramiento(q.pk, s));
            tendedor.mensula({ poste: [E, N], hilo: [E - nx * s * alcance, N - ny * s * alcance], Z: m.Z, haciaPoste: Catenaria.descentramiento(q.pk, s) * s > 0 });
            const oF = s * (m.sep * 0.5 + 3.28);
            tendedor.soporteFeeder([E, N], [m.E + nx * oF, m.N + ny * oF], m.Z, 7.36);
          });
        }
        // Hilos de la terminal: sobre el eje de cada vía, de apoyo en apoyo. Fuera de los apoyos (hasta la boca del túnel
        // y hasta 6 m antes del final de la vía, bajo las marquesinas) solo hilo de contacto, SUPUESTO.
        for (const via of viasTerminal) {
          const ap = via.apoyos.sort((a, b) => a - b).filter((d, k, l) => k === 0 || d - l[k - 1] > 5);
          if (ap.length < 2) continue;
          const largo = via.acum[via.acum.length - 1];
          const tramo = (dA, dB, conSustentador) => {
            const nSub = Math.max(2, Math.round((dB - dA) / 4.5)), flecha = 0.38 * Math.min(1, (dB - dA) / 55) ** 2;
            let c0 = null, s0 = null;
            for (let k = 0; k <= nSub; k++) {
              const u = k / nSub, q = enVia(via, dA + (dB - dA) * u);
              const c1 = L(q[0], q[1], q[2] + 5.30), s1 = L(q[0], q[1], q[2] + 6.46 - flecha * 4 * u * (1 - u));
              if (c0) { linSeg(segContacto, c0, c1); if (conSustentador) linSeg(segSustent, s0, s1); }
              if (conSustentador && k > 0 && k < nSub) linSeg(segPendolas, c1, s1);
              c0 = c1; s0 = s1;
            }
          };
          for (let k = 1; k < ap.length; k++) tramo(ap[k - 1], ap[k], ap[k] - ap[k - 1] <= 80);
          if (ap[0] > 9 && ap[0] < 256) tramo(6, ap[0], false);
          if (largo - ap[ap.length - 1] > 9 && largo - ap[ap.length - 1] < 256) tramo(ap[ap.length - 1], largo - 6, false);
        }

        // Vanos de apoyo a apoyo de cada vía. El hilo de contacto y el sustentador (catenaria vertical) van en zigzag:
        // ±20 cm del eje de la vía en cada apoyo, alternando, y rectos entre apoyos (js/catenaria.js). El feeder, recto.
        const desc = (pk, s) => Catenaria.descentramiento(pk, s);
        for (const s of [-1, 1]) {
          const aps = Catenaria.apoyosEntre(Math.max(Eje3D.pkIni, pk0 - 90), Math.min(PK_TERMINAL, pk1 + 90), s);
          for (let j = 0; j < aps.length; j++) {
            const { pk: a } = aps[j];
            const mA = Eje3D.enPk(a);
            // Postes HEB y equipos de compensación cada 20 vanos, solo donde la cartografía no trae postes
            if (!usarPostesCarto && a >= pk0 && a < pk1 && !mA.enTunel) {
              const yaw = Math.atan2(mA.ty, mA.tx), nx = -mA.ty, ny = mA.tx;
              const offPoste = s * (mA.sep * 0.5 + 2.88);
              const alcance = 2.88 - s * desc(a, s);
              const mtP = matInst(L(mA.E + nx * offPoste, mA.N + ny * offPoste, mA.Z - 0.14), yaw);
              inst.poste.push(mtP);
              inst.cimientoPoste.push(mtP);
              inst.placaPoste.push(mtP);
              agregarPlacaPkPoste(mA.E + nx * offPoste, mA.N + ny * offPoste, mA.Z - 0.14, mA.tx, mA.ty, yaw, a, s);
              if (Math.round(a / 55) % 20 === 0) inst.contrapeso.push(mtP);
              const enLat = (o) => [mA.E + nx * o, mA.N + ny * o];
              tendedor.mensula({ poste: enLat(offPoste), hilo: enLat(offPoste - s * alcance), Z: mA.Z, haciaPoste: desc(a, s) * s > 0 });
              tendedor.soporteFeeder(enLat(offPoste), enLat(s * (mA.sep * 0.5 + 3.28)), mA.Z, 7.36);
            }
            if (j === aps.length - 1) break;
            const b = aps[j + 1].pk, mB = Eje3D.enPk(b);
            if (b - a < 2) continue;
            const enTunTramo = mA.enTunel || mB.enTunel;
            const nSub = Math.max(2, Math.round((b - a) / 4.6));
            const flecha = (enTunTramo ? 0.14 : 0.38) * Math.min(1, (b - a) / 55) ** 2;
            const flechaF = (enTunTramo ? 0.12 : 0.28) * Math.min(1, (b - a) / 55) ** 2;
            let c0 = null, s0 = null, f0 = null;
            for (let k = 0; k <= nSub; k++) {
              const u = k / nSub, pk = a + (b - a) * u, m = Eje3D.enPk(pk);
              const nx = -m.ty, ny = m.tx, o = s * m.sep * 0.5 + desc(pk, s);
              const enTun = Boolean(m.enTunel);
              const oF = enTun ? s * 5.85 : s * (m.sep * 0.5 + 3.28);
              const zSust = enTun ? 6.18 : 6.46;
              const zFeed = enTun ? 4.80 : 7.36;
              const enTesela = pk >= pk0 - 0.01 && pk <= pk1 + 0.01;
              const c1 = L(m.E + nx * o, m.N + ny * o, m.Z + 5.30);
              const s1 = L(m.E + nx * o, m.N + ny * o, m.Z + zSust - flecha * 4 * u * (1 - u));
              const f1 = L(m.E + nx * oF, m.N + ny * oF, m.Z + zFeed - flechaF * 4 * u * (1 - u));
              const pkMed = pk - (b - a) / nSub * 0.5;
              if (c0 && pkMed >= pk0 && pkMed < pk1) {
                linSeg(segContacto, c0, c1);
                linSeg(segSustent, s0, s1);
                linSeg(segFeeder, f0, f1);
              }
              if (k > 0 && k < nSub && enTesela && pk >= pk0 && pk < pk1) linSeg(segPendolas, c1, s1);
              c0 = c1; s0 = s1; f0 = f1;
            }
          }
        }


        // 2h. Puertas de acceso en el vallado perimetral (provisionales; sustituibles por listado exacto PK + lado)
        for (const pv of PUERTAS_VALLADO) {
          if (pv.pk < pk0 || pv.pk >= pk1) continue;
          const m = Eje3D.enPk(pv.pk);
          if (m.enTunel || m.enViaducto) continue;
          const eP = m.E + (-m.ty) * pv.lado * 11.4, nP = m.N + m.tx * pv.lado * 11.4;
          const zS = cotaTerrenoUTM(eP, nP);
          const pC = L(eP, nP, zS), yaw = Math.atan2(m.ty, m.tx);
          cajaOrientada(mPuerta, pC[0], pC[2], pC[1], pC[1] + 2.2, m.tx, -m.ty, 4.0, 0.14);
          cajaOrientada(mHormigonObra, pC[0], pC[2], pC[1] - 0.15, pC[1] + 0.04, m.tx, -m.ty, 4.6, 1.4);
          for (const sg of [-1, 1]) inst.posteValla.push(matInst(L(eP + m.tx * sg * 2.05, nP + m.ty * sg * 2.05, zS), yaw));
        }
      }

      // 3. Cartografía vectorial 3D de Adif (201 teselas DXF: viales, drenaje, estructuras, BTS, subestaciones, señalización, cultivos…)
      // Carreteras y caminos (js/viales.js): firme de ancho medido, nivelado de lado a lado. Los laterales bajan en talud hasta el terreno;
      // donde va a más de 2,6 m del suelo es un puente: losa de 1,1 m y pilas (supuestas) cada 22 m, lejos de la vía
      const ALZA = { a: 0.06, c: 0.06, r: 0.045 };
      const enTablero = (q) => PASOS_SUP.some((ps) => Math.abs(ps.km - km) < 2 && ps.p.some((p) => Math.abs(p[2] - q.Z) < 1.5 && Math.hypot(p[0] - q.E, p[1] - q.N) < p[3] / 2));
      const calzada = (malla, V, alzado, extra = 0, losa = false) => {
        let prev = null, sPila = -11;
        for (const q of V) {
          const borde = (s) => {
            const h = (s > 0 ? q.wi : q.wd) + extra, Eb = q.E + q.nx * h * s, Nb = q.N + q.ny * h * s;
            const pie = q.tablero ? q.Z - 0.05 : q.puente ? q.Z - (losa ? 1.1 : 0.05) : Math.min(q.Z, cotaTerrenoUTM(Eb, Nb)) - 0.35;
            const sale = q.tablero || q.puente ? 0 : 0.25 + Math.min(2, Math.max(0, q.Z - pie - 0.5));
            return { sup: L(Eb, Nb, q.Z + alzado), inf: L(Eb + q.nx * s * sale, Nb + q.ny * s * sale, pie) };
          };
          const u = q.s * 0.15, bi = borde(1), bd = borde(-1);
          const v = {
            ti: malla.v(bi.sup[0], bi.sup[1], bi.sup[2], 0, u), td: malla.v(bd.sup[0], bd.sup[1], bd.sup[2], 1, u),
            si: malla.v(bi.sup[0], bi.sup[1], bi.sup[2], 0, u), sd: malla.v(bd.sup[0], bd.sup[1], bd.sup[2], 1, u),
            bi: malla.v(bi.inf[0], bi.inf[1], bi.inf[2], -0.3, u), bd: malla.v(bd.inf[0], bd.inf[1], bd.inf[2], 1.3, u),
          };
          if (prev) {
            malla.quad(prev.ti, prev.td, v.td, v.ti);
            malla.quad(prev.bi, prev.si, v.si, v.bi);
            malla.quad(prev.sd, prev.bd, v.bd, v.sd);
            if (losa) malla.quad(prev.bd, prev.bi, v.bi, v.bd);
          }
          prev = v;
          if (losa && q.alto > 3.5 && q.s - sPila >= 22 && Eje3D.proyUTM(q.E, q.N).d > 9.8) {
            sPila = q.s;
            const p = L(q.E, q.N, q.Z);
            cajaOrientada(mPilaGris, p[0], p[2], p[1] - q.alto - 0.8, p[1] - 0.9, q.ny, q.nx, 1.1, (q.wi + q.wd) * 0.6);
          }
        }
      };
      for (const { t, V } of viales) {
        for (const q of V) { q.alto = q.Z - cotaTerrenoUTM(q.E, q.N); q.tablero = PERGOLAS.pisa(q.E, q.N) || (q.alto > 1 && enTablero(q)); q.puente = !q.tablero && q.alto > 2.6; }
        calzada(t === 'r' ? mCamino : mAsfalto, V, ALZA[t]);
        let tr = [];
        const cierra = () => { if (tr.length > 1) calzada(mHormigonObra, tr, 0.02, 0.5, true); tr = []; };
        for (const q of V) { if (q.puente) tr.push(q); else cierra(); }
        cierra();
        const medio = V[V.length >> 1];
        if (t === 'r' && Eje3D.proyUTM(medio.E, medio.N).d < 90) registrarCamino(V, ALZA.r);
      }
      for (const { borde, c } of explanadasCruce) {
        const y = ALZA.r - 0.012, centro = mCamino.v(...L(c[0], c[1], c[2] + y)), puntos = () => borde.map(([E, N, Z]) => mCamino.v(...L(E, N, Z + y))), alto = puntos(), canto = puntos(), pie = borde.map(([E, N, Z]) => mCamino.v(...L(E, N, Math.min(Z, cotaTerrenoUTM(E, N)) - 0.3)));
        borde.forEach((_, i) => { const k = (i + 1) % borde.length; mCamino.tri(centro, alto[i], alto[k]); mCamino.quad(canto[i], pie[i], pie[k], canto[k]); });
      }
      // Señalización horizontal: líneas de 12 cm y figuras (flechas, cebreados, cedas)
      for (const { relleno, supuesta, P } of marcas) {
        const malla = supuesta ? mMarcaSup : mMarca, y = ALZA.c + 0.012, Q = P.map(([E, N, Z]) => L(E, N, Z + y));
        if (relleno) {
          Q.pop();
          const v = Q.map((q) => malla.v(...q));
          for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(Q.map((q) => new THREE.Vector2(q[0], q[2])), [])) malla.tri(v[a], v[c], v[b]);
          continue;
        }
        let prev = null;
        Q.forEach((q, i) => {
          const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l * 0.06, nz = (b[0] - a[0]) / l * 0.06;
          const v = [malla.v(q[0] - nx, q[1], q[2] - nz), malla.v(q[0] + nx, q[1], q[2] + nz)];
          if (prev) malla.quad(prev[0], prev[1], v[1], v[0]);
          prev = v;
        });
      }
      // Biondas: valla de doble onda (simplificada) y postes cada 4 m. Sobre los pasos reconstruidos y la pérgola ya están sus pretiles
      for (const B of biondas) {
        let tr = [];
        const cierra = () => {
          if (tr.length > 1) {
            cinta(mBionda, tr, 0.07, 0.46, 0.76, 0, 0.4);
            tr.forEach((q, i) => { const r = tr[i + 1] || tr[i - 1], l = Math.hypot(r[0] - q[0], r[2] - q[2]) || 1; cajaOrientada(mBionda, q[0], q[2], q[1] - 0.4, q[1] + 0.7, (r[0] - q[0]) / l, (r[2] - q[2]) / l, 0.1, 0.13); });
          }
          tr = [];
        };
        for (const [E, N, Z] of B) { if (enPasoSuperior(E, N, km) || PERGOLAS.dentro(E, N)) cierra(); else tr.push(L(E, N, Z)); }
        cierra();
      }
      // Capas de puente (040011, 050235): son los bordes del tablero, partidos en trozos, no su eje. Los que van pegados a la vía son las
      // impostas del viaducto ferroviario, que ya está construido; los contornos cerrados se dibujan como losa y los sueltos como imposta
      const bordesPuente = [];
      const construirPuentes = () => {
        const cadenas = [];
        for (const C of bordesPuente) {
          if (!C.every((c) => c[2] > 5)) continue;
          const c = cadenas.find((o) => Math.hypot(o[o.length - 1][0] - C[0][0], o[o.length - 1][1] - C[0][1]) < 0.6);
          if (c) c.push(...C.slice(1)); else cadenas.push([...C]);
        }
        for (const C of cadenas) {
          const deLaVia = C.filter(([E, N, Z]) => { const q = Eje3D.proyUTM(E, N); return q.d < 14 && Math.abs(Z - q.Z) < 3; }).length;
          if (deLaVia > C.length / 2 || C.filter(([E, N]) => enPasoSuperior(E, N, km)).length > C.length / 2) continue;
          const n = C.length - 1, cerrado = n > 2 && Math.hypot(C[0][0] - C[n][0], C[0][1] - C[n][1]) < 0.6;
          if (!cerrado) { if (n > 1) cinta(mHormigonObra, C.map((c) => L(...c)), 0.4, -0.9, 0.1); continue; }
          const P = C.slice(0, n).map((c) => L(...c));
          const arriba = P.map((q) => mHormigonObra.v(q[0], q[1], q[2], q[0] * 0.25, q[2] * 0.25));
          const abajo = P.map((q) => mHormigonObra.v(q[0], q[1] - 0.9, q[2], q[0] * 0.25, q[2] * 0.25));
          for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q[0], q[2])), [])) {
            mHormigonObra.tri(arriba[a], arriba[c], arriba[b]);
            mHormigonObra.tri(abajo[a], abajo[b], abajo[c]);
          }
          P.forEach((q, k) => {
            const r = P[(k + 1) % n], v = (o, dz, u) => mHormigonObra.v(o[0], o[1] + dz, o[2], u, dz * 0.25);
            mHormigonObra.quad(v(q, 0, 0), v(q, -0.9, 0), v(r, -0.9, 1), v(r, 0, 1));
          });
        }
      };
      // zProp: la cota (o el rango [mín, máx]) que trae la línea en la cartografía, para no subir al tablero de un ramal
      // las vías que pasan por debajo de él
      const aLoc = (cs, modoZ = 'terreno', zExtra = 0, zProp = null) => cs.map((c) => {
        const zMaxProp = Array.isArray(zProp) ? Math.max(...zProp) : Number.isFinite(zProp) ? zProp : null;
        const [E, N] = lonlatAUTM(c[0], c[1]);
        let z = c.length > 2 && Number.isFinite(c[2]) && c[2] > 5 ? c[2] : null;
        // Vías de ramal sobre su viaducto: a la cota del tablero, no a la de la vía principal
        if (z === null && (modoZ === 'via' || modoZ === 'carril') && RAMALES.lista.length) {
          const zR = RAMALES.cotaCarril(E, N);
          if (zR !== null && (zMaxProp === null || zMaxProp > zR - 2.5)) z = zR;
        }
        // Vía lejos del eje y fuera de todo tablero: a la cota del terreno (no a la de la vía principal, que puede ir
        // en trinchera 10 m más abajo, como a la salida de Alicante)
        // «carril»: además, 0,42 m por encima del terreno para que quepan el balasto y la traviesa
        if (z === null && modoZ === 'carril') { const q = Eje3D.proyUTM(E, N); z = q.d > 16 ? Math.min(cotaTerrenoUTM(E, N) + 0.42, Math.max(q.Z, cotaTerrenoUTM(E, N) + 0.3)) : q.Z; }
        if (z === null && modoZ === 'via') { const q = Eje3D.proyUTM(E, N); z = q.d > 16 ? cotaTerrenoUTM(E, N) : q.Z; }
        if (z === null) z = cotaTerrenoUTM(E, N);
        return L(E, N, z + zExtra);
      });

      // Modelo oficial de estación base GSM-R ADIF + caseta de operadores + torre celosía 30 m + bandeja Rejiband
      // Exacto al modelo de ingeniería Adif (public/visor3d/caseta-gsmr): UNA SOLA TORRE ENTRE LAS DOS CASETAS
      function construirComplejoBtsGsmr(cx, cz, zSuelo, ux, uz, nombreBts, pkBts) {
        const activo = document.getElementById('chkBtsModelos')?.checked ?? true;
        if (!activo) return;
        const nz = ux; void -uz;

        // Coordenadas canónicas relativas (Torre centrada en tx, tz = cx, cz):
        // - Torre de 30 m: exactamente en el centro (0, 0)
        // - Caseta GSM-R ADIF: a la izquierda (-5.58 m)
        // - Caseta Operadores comerciales: a la derecha (+8.53 m)
        // - Recinto perimetral: centrado (+1.45 m) englobando ambas casetas y la torre central
        const tx = cx, tz = cz;
        const cxG = cx - 5.58 * ux, czG = cz - 0.43 * nz;
        const cxO = cx + 8.53 * ux, czO = cz - 0.43 * nz;
        const cRecX = cx + 1.45 * ux, cRecZ = cz - 0.43 * nz;

        // 1. Recinto perimetral: losa técnica de grava con bordillo perimetral (24.9 × 7.0 m)
        cajaOrientada(mSubest, cRecX, cRecZ, zSuelo - 0.25, zSuelo + 0.12, ux, uz, 24.9, 7.0);
        cajaOrientada(mHormigonObra, cRecX, cRecZ, zSuelo + 0.08, zSuelo + 0.18, ux, uz, 25.2, 7.3);

        // Vallado perimetral con cancelas metálicas de acceso GSM-R y Operadores
        const vY0 = zSuelo + 0.18, vY1 = zSuelo + 2.18;
        vallaRecinto(mValla, mAlambreValla, inst.posteValla, cRecX, cRecZ, vY0, ux, uz, 24.9, 7.0, ALTO_VALLA, matInst);
        // Cancelas de acceso verde Adif
        cajaOrientada(mPuerta, cRecX - 6.5 * ux, cRecZ + 3.5 * nz, vY0, vY1, ux, uz, 2.75, 0.14);
        cajaOrientada(mPuerta, cRecX + 6.5 * ux, cRecZ + 3.5 * nz, vY0, vY1, ux, uz, 2.78, 0.14);

        // 2. ÚNICA TORRE CENTRAL de celosía 30 m troncopiramidal metálica (entre ambas casetas)
        torreGsmr(tx, tz, zSuelo, ux, uz);
        casetaGsmr(cxG, czG, zSuelo, ux, uz, 2.76, 2.48, tx, tz);
        casetaGsmr(cxO, czO, zSuelo, ux, uz, 8.28, 2.43, tx, tz);
      }

      /** Torre de celosía GSM-R de 30 m con escalera, plataforma, antenas GSM-R y de operadores, pararrayos y baliza. */
      function torreGsmr(tx, tz, zSuelo, ux, uz) {
        const nx = -uz, nz = ux;
        cajaOrientada(mHormigonObra, tx, tz, zSuelo - 0.45, zSuelo + 0.18, ux, uz, 5.4, 5.4);
        const H_TOR = 30.0, TRAMOS_TOR = 8;
        for (let t = 0; t < TRAMOS_TOR; t++) {
          const u0 = t / TRAMOS_TOR, u1 = (t + 1) / TRAMOS_TOR;
          const y0 = zSuelo + 0.18 + u0 * H_TOR, y1 = zSuelo + 0.18 + u1 * H_TOR;
          const w0 = 1.20 * (1 - u0 * 0.50), w1 = 1.20 * (1 - u1 * 0.50);
          const esq0 = [[-w0, -w0], [w0, -w0], [w0, w0], [-w0, w0]].map(([dx, dz]) => [tx + dx * ux + dz * nx, tz + dx * uz + dz * nz]);
          const esq1 = [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]].map(([dx, dz]) => [tx + dx * ux + dz * nx, tz + dx * uz + dz * nz]);
          for (let c = 0; c < 4; c++) {
            const c2 = (c + 1) % 4;
            cajaOrientada(mAceroGalv, (esq0[c][0] + esq1[c][0]) * 0.5, (esq0[c][1] + esq1[c][1]) * 0.5, y0, y1, ux, uz, 0.12, 0.12);
            linSeg(segSustent, [esq1[c][0], y1, esq1[c][1]], [esq1[c2][0], y1, esq1[c2][1]]);
            linSeg(segSustent, [esq0[c][0], y0, esq0[c][1]], [esq1[c2][0], y1, esq1[c2][1]]);
            linSeg(segSustent, [esq0[c2][0], y0, esq0[c2][1]], [esq1[c][0], y1, esq1[c][1]]);
          }
        }

        // Escalera vertical con quitamiedos adosada
        const yEscTop = zSuelo + 0.18 + H_TOR - 2.2;
        const eEscX = tx + 0.68 * nx, eEscZ = tz + 0.68 * nz;
        linSeg(segPendolas, [eEscX - 0.22 * ux, zSuelo + 0.2, eEscZ - 0.22 * uz], [eEscX - 0.22 * ux, yEscTop, eEscZ - 0.22 * uz]);
        linSeg(segPendolas, [eEscX + 0.22 * ux, zSuelo + 0.2, eEscZ + 0.22 * uz], [eEscX + 0.22 * ux, yEscTop, eEscZ + 0.22 * uz]);
        for (let yh = zSuelo + 0.6; yh < yEscTop; yh += 0.35) {
          linSeg(segPendolas, [eEscX - 0.22 * ux, yh, eEscZ - 0.22 * uz], [eEscX + 0.22 * ux, yh, eEscZ + 0.22 * uz]);
        }

        // Plataforma superior de trabajo a 25/28 m con barandilla
        const yPlat = zSuelo + 0.18 + H_TOR - 2.0;
        cajaOrientada(mAceroGalv, tx, tz, yPlat - 0.08, yPlat, ux, uz, 2.1, 2.1);
        cajaOrientada(mAceroGalv, tx, tz + 1.05 * nz, yPlat, yPlat + 1.1, ux, uz, 2.1, 0.06);
        cajaOrientada(mAceroGalv, tx, tz - 1.05 * nz, yPlat, yPlat + 1.1, ux, uz, 2.1, 0.06);
        cajaOrientada(mAceroGalv, tx - 1.05 * ux, tz, yPlat, yPlat + 1.1, nx, nz, 2.1, 0.06);
        cajaOrientada(mAceroGalv, tx + 1.05 * ux, tz, yPlat, yPlat + 1.1, nx, nz, 2.1, 0.06);

        // Antenas sectoriales GSM-R orientadas a la traza ferroviaria (+ux y -ux)
        cajaOrientada(mEdifTec, tx + 1.25 * ux, tz + 1.25 * uz, yPlat + 0.1, yPlat + 2.0, ux, uz, 0.30, 0.15);
        cajaOrientada(mEdifTec, tx - 1.25 * ux, tz - 1.25 * uz, yPlat + 0.1, yPlat + 2.0, ux, uz, 0.30, 0.15);

        // Soportes y antenas de Operadores comerciales (Telefónica, Orange, Vodafone)
        for (const sAng of [-0.6, 0.6, 2.4]) {
          const sDx = Math.cos(sAng) * 1.35, sDz = Math.sin(sAng) * 1.35;
          cajaOrientada(mEdifTec, tx + sDx * ux + sDz * nx, tz + sDx * uz + sDz * nz, yPlat + 1.2, yPlat + 2.8, sDx, sDz, 0.24, 0.14);
          linSeg(segSustent, [tx, yPlat + 2.0, tz], [tx + sDx * ux + sDz * nx, yPlat + 2.0, tz + sDx * uz + sDz * nz]);
        }

        // Pararrayos Franklin de 2,2 m + baliza luminosa destellante aeronáutica
        cajaOrientada(mAceroGalv, tx, tz, zSuelo + H_TOR + 0.18, zSuelo + H_TOR + 2.38, ux, uz, 0.08, 0.08);
        inst.foco.push(matInst([tx, zSuelo + H_TOR + 2.45, tz], 0, 1.2, 1.2, 1.2));
      }

      /**
       * Caseta prefabricada de hormigón (GSM-R de Adif u operadores) de `largo` × `ancho` con su eje largo en (ux, uz):
       * solera, cuerpo, cubierta, puerta en la fachada larga, climatizadores en los testeros y bandeja de cables a la torre.
       */
      function casetaGsmr(cx, cz, zSuelo, ux, uz, largo, ancho, tx, tz) {
        const nx = -uz, nz = ux;
        cajaOrientada(mHormigonObra, cx, cz, zSuelo - 0.25, zSuelo + 0.16, ux, uz, largo + 1.0, ancho + 1.0);
        cajaOrientada(mEdifTec, cx, cz, zSuelo + 0.16, zSuelo + 2.90, ux, uz, largo, ancho);
        cajaOrientada(mCubierta, cx, cz, zSuelo + 2.90, zSuelo + 3.12, ux, uz, largo + 0.27, ancho + 0.28);
        // Puerta en la fachada larga que no mira a la torre
        const lado = ((tx - cx) * nx + (tz - cz) * nz) > 0 ? -1 : 1;
        cajaOrientada(mAceroGalv, cx + nx * lado * (ancho / 2 + 0.01), cz + nz * lado * (ancho / 2 + 0.01), zSuelo + 0.16, zSuelo + 2.16, nx, nz, 0.08, 0.85);
        for (const s of [-1, 1]) cajaOrientada(mEdifTec, cx + ux * s * (largo / 2 + 0.2), cz + uz * s * (largo / 2 + 0.2), zSuelo + 0.95, zSuelo + 1.95, ux, uz, 0.38, 0.95);
        // Bandeja portacables a +2,4 m desde el testero más cercano a la torre
        const s = ((tx - cx) * ux + (tz - cz) * uz) > 0 ? 1 : -1;
        const ex = cx + ux * s * largo / 2, ez = cz + uz * s * largo / 2;
        const dx = tx - ex, dz = tz - ez, d = Math.hypot(dx, dz);
        if (d > 0.8) {
          const vx = dx / d, vz = dz / d, l = d - 0.7, mx = ex + vx * l / 2, mz = ez + vz * l / 2;
          cajaOrientada(mAceroGalv, mx, mz, zSuelo + 2.36, zSuelo + 2.46, vx, vz, l, 0.35);
          cajaOrientada(mAceroGalv, mx, mz, zSuelo + 0.16, zSuelo + 2.36, vx, vz, 0.12, 0.12);
          cajaOrientada(mHormigonObra, mx, mz, zSuelo + 0.08, zSuelo + 0.22, vx, vz, 0.5, 0.5);
        }
      }

      /**
       * BTS según la cartografía de Adif: la torre en el punto BTS (capa 050075, bloque BTS) y cada caseta sobre su contorno
       * real (rectángulos de 4,1 × 2,6 m GSM-R y 6,5 × 2,6 m de operadores), con su tamaño y orientación.
       */
      function construirBtsCartografia(ptE, ptN, contornos) {
        const activo = document.getElementById('chkBtsModelos')?.checked ?? true;
        if (!activo) return;
        const zS = cotaTerrenoUTM(ptE, ptN), pT = L(ptE, ptN, zS);
        const casetas = [];
        for (const cs of contornos) {
          const xy = cs.map((c) => lonlatAUTM(c[0], c[1]));
          if (xy.length < 4) continue;
          // Lado largo y centro del rectángulo
          let iL = 0, lMax = 0;
          for (let i = 0; i < xy.length - 1; i++) { const l = Math.hypot(xy[i + 1][0] - xy[i][0], xy[i + 1][1] - xy[i][1]); if (l > lMax) { lMax = l; iL = i; } }
          const vx = (xy[iL + 1][0] - xy[iL][0]) / lMax, vy = (xy[iL + 1][1] - xy[iL][1]) / lMax;
          const pts = xy.slice(0, -1);
          const cE = pts.reduce((a, p) => a + p[0], 0) / pts.length, cN = pts.reduce((a, p) => a + p[1], 0) / pts.length;
          let ancho = 0;
          for (const p of pts) ancho = Math.max(ancho, Math.abs((p[0] - cE) * -vy + (p[1] - cN) * vx) * 2);
          if (lMax < 3 || lMax > 12 || ancho < 1.5) continue;
          casetas.push({ cE, cN, ux: vx, uz: -vy, largo: lMax, ancho });
        }
        // Torre orientada como las casetas (o como la vía si no hay)
        const m = Eje3D.enPk(Eje3D.proyUTM(ptE, ptN).pk);
        const ux = casetas[0]?.ux ?? m.tx, uz = casetas[0]?.uz ?? -m.ty;
        torreGsmr(pT[0], pT[2], zS - anclaZ, ux, uz);
        for (const c of casetas) {
          const zC = cotaTerrenoUTM(c.cE, c.cN), pc = L(c.cE, c.cN, zC);
          casetaGsmr(pc[0], pc[2], zC - anclaZ, c.ux, c.uz, c.largo, c.ancho, pT[0], pT[2]);
        }
      }

      // Centros de tracción 2×25 kV del inventario (js/centros-traccion.js) en su recinto y con su edificio reales
      const dentroMarco = (E, N, F, margen = 0) => {
        const dE = E - F.E, dN = N - F.N;
        return Math.abs(dE * F.ux + dN * F.uy) <= F.A + margen && Math.abs(-dE * F.uy + dN * F.ux) <= F.B + margen;
      };
      // Huellas de la cartografía que el modelo ya dibuja (edificio del centro y lo que hay dentro de su recinto)
      const enCentroTraccion = (E, N, soloEdificio = false) => (CENTROS_TRACCION_CORREDOR || []).some((ct) =>
        Math.abs(ct.pk - km * 1000 - 500) < 1500 && (soloEdificio ? dentroMarco(E, N, ct.edificio, 2.5) : dentroMarco(E, N, ct.recinto, 1)));
      const marcoLocal = (F) => {
        const p = L(F.E, F.N, 0);
        return { cx: p[0], cz: p[2], ux: F.ux, uz: -F.uy, A: F.A, B: F.B };
      };
      function construirCentro(ct) {
        if (!(document.getElementById('chkBtsModelos')?.checked ?? true)) return;
        // Explanada a la cota media del recinto (la plataforma real está nivelada)
        const cotas = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [0.5, 0], [-0.5, 0]].map(([a, b]) =>
          cotaTerrenoUTM(ct.recinto.E + (a * ct.recinto.ux - b * ct.recinto.uy) * ct.recinto.A * 0.8, ct.recinto.N + (a * ct.recinto.uy + b * ct.recinto.ux) * ct.recinto.B * 0.8));
        const zSuelo = cotas.reduce((x, y) => x + y, 0) / cotas.length;
        const R = marcoLocal(ct.recinto), Ed = marcoLocal(ct.edificio);
        const trafosLoc = ct.trafos.map(([E, N]) => { const q = L(E, N, 0); return [q[0], q[2]]; });
        const M = { ...mCT, hormigon: mHormigonObra, acero: mAceroGalv, aislador: mAisladorAT, cubierta: mCubierta, armario: mArmarioVia };
        const extra = construirCentroTraccion(M, { ...ct, trafosLoc }, R, Ed, zSuelo - anclaZ, [ct.haciaVia[0], -ct.haciaVia[1]],
          (F) => vallaRecinto(mValla, mAlambreValla, inst.posteValla, F.cx, F.cz, zSuelo - anclaZ + 0.05, F.ux, F.uz, 2 * F.A, 2 * F.B, 2.27, matInst));
        for (const m of extra) {
          m.userData = { ...fichaElemento('050012', null, ct.pk), nombre: ct.nombre, info: ct.info, origen: ct.origenDato };
          grupos.estructuras?.add(m);
        }
      }

      let numSenal = 0;
      // Capas cuyas huellas la cartografía dibuja a menudo como líneas cerradas (no como polígonos): arquetas, armarios de
      // vía, edificios, casetas, marquesinas, naves y subestaciones. Se tratan como polígonos para levantarlas en su sitio.
      const CAPAS_HUELLA = new Set(['050134', '050035', '030001', '030025', '030051', '030067', '030129', '030235', '050012']);
      // Coser segmentos LineString abiertos (p. ej. edificios técnicos/PB/PAET dibujados por aristas sueltas en DXF)
      const featuresGeo = (rGeo.features || []).slice();
      {
        const porCapa = new Map();
        for (const f of featuresGeo) {
          const id = f.properties?.c;
          if (!CAPAS_HUELLA.has(id) || f.geometry?.type !== 'LineString') continue;
          const cs = f.geometry.coordinates;
          if (!cs || cs.length < 2) continue;
          const a = cs[0], b = cs[cs.length - 1];
          if (cs.length >= 4 && Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7) continue;
          if (!porCapa.has(id)) porCapa.set(id, []);
          porCapa.get(id).push({ f, cs });
        }
        for (const [id, lista] of porCapa) {
          const usados = new Set();
          for (let i = 0; i < lista.length; i++) {
            if (usados.has(i)) continue;
            usados.add(i);
            const chain = lista[i].cs.slice();
            let cambio = true;
            while (cambio) {
              cambio = false;
              const fin = chain[chain.length - 1], ini = chain[0];
              if (chain.length >= 4 && Math.hypot(fin[0] - ini[0], fin[1] - ini[1]) < 6e-6) break;
              let bestJ = -1, bestRev = false, bestEnd = true, bestD = 7e-6;
              for (let j = 0; j < lista.length; j++) {
                if (usados.has(j)) continue;
                const seg = lista[j].cs, s0 = seg[0], s1 = seg[seg.length - 1];
                let d = Math.hypot(fin[0] - s0[0], fin[1] - s0[1]); if (d < bestD) { bestD = d; bestJ = j; bestRev = false; bestEnd = true; }
                d = Math.hypot(fin[0] - s1[0], fin[1] - s1[1]); if (d < bestD) { bestD = d; bestJ = j; bestRev = true; bestEnd = true; }
                d = Math.hypot(ini[0] - s1[0], ini[1] - s1[1]); if (d < bestD) { bestD = d; bestJ = j; bestRev = false; bestEnd = false; }
                d = Math.hypot(ini[0] - s0[0], ini[1] - s0[1]); if (d < bestD) { bestD = d; bestJ = j; bestRev = true; bestEnd = false; }
              }
              if (bestJ >= 0) {
                usados.add(bestJ);
                const seg = lista[bestJ].cs.slice();
                if (bestRev) seg.reverse();
                if (bestEnd) chain.push(...seg.slice(1));
                else chain.unshift(...seg.slice(0, -1));
                cambio = true;
              }
            }
            if (chain.length >= 4 && Math.hypot(chain[0][0] - chain[chain.length - 1][0], chain[0][1] - chain[chain.length - 1][1]) < 2.2e-5) {
              chain[chain.length - 1] = chain[0];
              featuresGeo.push({ type: 'Feature', properties: { ...lista[i].f.properties, c: id }, geometry: { type: 'Polygon', coordinates: [chain] } });
            }
          }
        }
      }
      // Vías de la cartografía aparte de las dos generales: apartados, escapes, desvíos y línea convencional paralela.
      // Cada eje lleva balasto y traviesas, y sus carriles van en su planta real a la cota de ese eje. (La terminal de
      // Alicante, km 485 en adelante, sigue su propio camino más abajo.)
      if (km >= 485) {
        for (const v of viasCartografia?.ejes?.[km] || []) {
          featuresGeo.push({ type: 'Feature', properties: { c: '050147', z: v.z }, geometry: { type: 'LineString', coordinates: v.p.map(([E, N]) => utmALonlat(E, N)) } });
        }
      }
      const viasPropias = km * 1000 + 1000 <= PK_TERMINAL && km < 485;
      if (viasPropias) {
        const PASO_EJE = 2.5, CEL = 2;
        const utmDe = (f) => f.geometry.coordinates.map((c) => lonlatAUTM(c[0], c[1]));
        const densificar = (pts, paso) => {
          const o = [pts[0]];
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso));
            for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
          }
          return o;
        };
        const rejilla = () => {
          const m = new Map();
          return {
            meter(p) { const k = `${Math.floor(p[0] / CEL)},${Math.floor(p[1] / CEL)}`; const a = m.get(k); if (a) a.push(p); else m.set(k, [p]); },
            cerca(E, N, r) {
              const gx = Math.floor(E / CEL), gy = Math.floor(N / CEL); let mej = null, d2 = r * r;
              for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of m.get(`${gx + i},${gy + j}`) || []) {
                const d = (p[0] - E) ** 2 + (p[1] - N) ** 2; if (d < d2) { d2 = d; mej = p; }
              }
              return mej;
            },
          };
        };
        const deCapa = (c) => featuresGeo.filter((f) => f.properties?.c === c && f.geometry?.type === 'LineString' && f.geometry.coordinates.length > 1);
        const rango = (z) => { const a = [].concat(z ?? []).filter(Number.isFinite); return a.length ? [Math.min(...a), Math.max(...a)] : null; };
        const rejMedida = rejilla();
        for (const P of viasMedidas) for (let i = 1; i < P.length; i++) {
          const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil((b.s - a.s) / 1.2));
          for (let k = i > 1 ? 1 : 0; k <= n; k++) rejMedida.meter([a.E + (b.E - a.E) * k / n, a.N + (b.N - a.N) * k / n, a.Z + (b.Z - a.Z) * k / n]);
        }
        /** Cota de carril a lo largo de una vía: la medida por Adif; si falta, la de la línea en su explanada, la del tablero en un ramal y, lejos, el relieve alisado. */
        const cotasDeVia = (pts, z) => {
          const zr = rango(z), n = pts.length, zt = new Float32Array(n), w = new Float32Array(n), zv = new Float32Array(n), ram = [];
          for (let i = 0; i < n; i++) {
            const [E, N] = pts[i], q = Eje3D.proyUTM(E, N);
            const zR = RAMALES.lista.length ? RAMALES.cotaCarril(E, N) : null;
            if (zR !== null && (!zr || zr[1] > zR - 2.5)) { ram[i] = zR; }
            zv[i] = q.Z;
            w[i] = zr && (q.Z < zr[0] - 1.5 || q.Z > zr[1] + 1.5) ? 0 : Math.max(0, Math.min(1, (20 - q.d) / 5));
            zt[i] = w[i] < 1 ? cotaTerrenoUTM(E, N) + 0.42 : q.Z;
          }
          const VENT = Math.round(20 / PASO_EJE);
          return pts.map((p, i) => {
            const med = w[i] < 1 && (ram[i] === undefined || RAMALES.propias(p[0], p[1])) ? rejMedida.cerca(p[0], p[1], 1.3) : null;
            if (med) return med[2] + (zv[i] - med[2]) * w[i];
            if (ram[i] !== undefined) return ram[i];
            if (w[i] >= 1) return zv[i];
            // Ventana simétrica: en los extremos se estrecha, para que dos tramos (o dos kilómetros) seguidos casen en cota
            const v = Math.min(VENT, i, n - 1 - i);
            let s = 0, c = 0;
            for (let k = i - v; k <= i + v; k++) { s += zt[k]; c++; }
            const zl = s / c;
            return zl + (zv[i] - zl) * w[i];
          });
        };
        const carriles = deCapa('050177').map((f) => ({ z: f.properties.z, pts: densificar(utmDe(f), PASO_EJE) }));
        const rejCarril = rejilla(), rejEje = rejilla();
        for (const c of carriles) for (const p of c.pts) rejCarril.meter(p);
        const ejesVia = [
          ...['050117', '050147', '050207'].flatMap((c) => deCapa(c).map((f) => ({ c, z: f.properties.z, pts: utmDe(f) }))),
          ...(viasCartografia?.ejes?.[km] || []).map((v) => ({ c: '050177', z: v.z, pts: v.p })),
        ];
        for (const via of ejesVia) {
          const pts = densificar(via.pts, PASO_EJE), zs = cotasDeVia(pts, via.z);
          // Si un extremo toca una vía ya puesta, se ajusta a su cota en los primeros 30 m
          const alcance = Math.min(12, pts.length - 1);
          const salto = [0, pts.length - 1].map((i) => { const e = rejEje.cerca(pts[i][0], pts[i][1], 1.6), d = e ? e[2] - zs[i] : 0; return Math.abs(d) < 1 ? d : 0; });
          for (let i = 0; i < pts.length; i++) zs[i] += salto[0] * Math.max(0, 1 - i / alcance) + salto[1] * Math.max(0, 1 - (pts.length - 1 - i) / alcance);
          const nueva = pts.map(([E, N]) => {
            const q = Eje3D.proyUTM(E, N), sep = Eje3D.enPk(q.pk).sep * 0.5;
            if (Math.min(Math.abs(q.of - sep), Math.abs(q.of + sep)) <= 0.85) return false;   // vía general
            return !rejEje.cerca(E, N, 1.6);                                                  // ya puesta desde otra capa
          });
          const tramo = (i0, i1) => {
            // El balasto solapa dos puntos por cada lado con el del tramo vecino
            const ib0 = Math.max(0, i0 - 2), ib1 = Math.min(pts.length - 1, i1 + 2), idx = [];
            for (let i = ib0; i <= ib1; i += 4) idx.push(i);
            if (idx[idx.length - 1] !== ib1) idx.push(ib1);
            const p3 = idx.map((i) => L(pts[i][0], pts[i][1], zs[i]));
            const [Em, Nm] = pts[(i0 + i1) >> 1], qm = Eje3D.proyUTM(Em, Nm), lejos = qm.d > 20;
            const enTablero = Boolean(qm.enViaducto) || (RAMALES.lista.length && RAMALES.cotaCarril(Em, Nm) !== null);
            cinta(mBal, p3, 3.45, enTablero ? (RAMALES.propias(Em, Nm) ? -1.2 : -0.44) : lejos ? -0.95 : -0.6, -0.23, lejos ? 1.3 : 0.85, 0.25);
            if (!lejos && !enTablero && !qm.enTunel) cinta(mSubbal, p3, 5.6, -0.62, -0.445, 0.6, 0.14);
            let resto = 0;
            for (let i = i0; i < i1; i++) {
              const a = L(pts[i][0], pts[i][1], zs[i]), b = L(pts[i + 1][0], pts[i + 1][1], zs[i + 1]);
              const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.01) continue;
              const yaw = Math.atan2(-dz, dx); let d = resto;
              for (; d < l; d += 0.6) {
                const t = d / l, pT = [a[0] + dx * t, a[1] + (b[1] - a[1]) * t - 0.16, a[2] + dz * t], mt = matInst(pT, yaw);
                (lejos ? inst.traviesaLejos : inst.traviesa).push(mt);
                if (via.c === '050117') {
                  const clave = `T${Math.round(a[0] / 100)}|${Math.round(a[2] / 100)}`;
                  if (!inst.sujecion.has(clave)) inst.sujecion.set(clave, { mats: [], p: pT });
                  inst.sujecion.get(clave).mats.push(mt);
                }
              }
              resto = d - l;
            }
            // Eje sin carriles dibujados en la cartografía: se ponen a su ancho
            const semi = via.c === '050207' && lejos ? 0.87 : 0.7525;
            let j0 = -1;
            for (let i = i0; i <= i1 + 1; i++) {
              const falta = i <= i1 && !rejCarril.cerca(pts[i][0], pts[i][1], 1.9);
              if (falta && j0 < 0) j0 = i;
              if (!falta && j0 >= 0) {
                // Dos puntos más por cada lado, para que solape con el carril de la cartografía y no quede un hueco
                const ja = Math.max(0, j0 - 2), jb = Math.min(pts.length, i + 2);
                if (jb - ja >= 2) for (const s of [-1, 1]) carrilUIC60(mCarAlma, mCarCab, pts.slice(ja, jb).map((p, k) => {
                  const a = pts[Math.max(0, ja + k - 1)], b = pts[Math.min(pts.length - 1, ja + k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
                  return L(p[0] - (b[1] - a[1]) / l * semi * s, p[1] + (b[0] - a[0]) / l * semi * s, zs[ja + k]);
                }));
                j0 = -1;
              }
            }
          };
          let ini = -1;
          for (let i = 0; i <= pts.length; i++) {
            if (i < pts.length && nueva[i]) { if (ini < 0) ini = Math.max(0, i - 1); } else if (ini >= 0) { const fin = Math.min(pts.length - 1, i); if (fin - ini >= 1) tramo(ini, fin); ini = -1; }
          }
          for (let i = 0; i < pts.length; i++) if (nueva[i]) rejEje.meter([pts[i][0], pts[i][1], zs[i]]);
        }
        for (const c of carriles) {
          // Umbral ajustado (0,22 m) para conservar íntegras las agujas y ramas divergentes de los desvíos.
          let maxDev = 0;
          const dup = c.pts.map(([E, N]) => {
            const q = Eje3D.proyUTM(E, N);
            if (q.d > 7) { maxDev = Infinity; return false; }
            const sep = Eje3D.enPk(q.pk).sep * 0.5;
            const dMin = Math.min(...[sep - 0.7175, sep + 0.7175, -sep - 0.7175, -sep + 0.7175].map((o) => Math.abs(q.of - o)));
            if (dMin > maxDev) maxDev = dMin;
            return dMin < 0.22;
          });
          if (maxDev < 0.30) continue;
          const zs = cotasDeVia(c.pts, c.z);
          const p3 = c.pts.map(([E, N], i) => { const e = rejEje.cerca(E, N, 1.9); return L(E, N, e ? e[2] : zs[i]); });
          let ini = -1;
          for (let i = 0; i <= p3.length; i++) {
            if (i < p3.length && !dup[i]) { if (ini < 0) ini = Math.max(0, i - 1); } else if (ini >= 0) {
              const fin = Math.min(p3.length - 1, i), tr = [];
              for (let k = ini; k < fin; k += 2) tr.push(p3[k]);
              tr.push(p3[fin]);
              if (tr.length >= 2) carrilUIC60(mCarAlma, mCarCab, tr);
              ini = -1;
            }
          }
        }
      }
      for (const f of featuresGeo) {
        const id = f.properties?.c;
        let g = f.geometry;
        if (!id || !g) continue;
        if (viasPropias && g.type === 'LineString' && (id === '050117' || id === '050147' || id === '050177' || id === '050207')) continue;
        // En las bocas de túnel la cartografía dibuja la boquilla como contorno de edificio: la boquilla ya tiene su modelo
        if ((id === '030001' || id === '030051') && ESTACION_VILLENA.cubre(g)) {
          const pkF = f.properties?.pk ?? 0;
          if (id === '030051' || (pkF >= 435640 && pkF <= 435750)) continue;
        }
        if (id === '030001' || id === '030175') {
          const cs0 = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'LineString' ? g.coordinates : null;
          if (cs0?.length) {
            let sx = 0, sy = 0;
            for (const c of cs0) { sx += c[0]; sy += c[1]; }
            const [E0, N0] = lonlatAUTM(sx / cs0.length, sy / cs0.length);
            const q0 = Eje3D.proyUTM(E0, N0);
            if (q0.d < 25 && Eje3D.tuneles.some((t) => Math.min(Math.abs(q0.pk - t.pkIni), Math.abs(q0.pk - t.pkFin)) < 45)) continue;
          }
        }
        if (g.type === 'LineString' && CAPAS_HUELLA.has(id)) {
          const cs = g.coordinates, a = cs[0], b = cs[cs.length - 1];
          if (cs.length >= 4 && Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7) g = { type: 'Polygon', coordinates: [cs] };
        }
        const metaCapa = capasMeta[id];

        if (g.type === 'Point') {
          const [E, N] = lonlatAUTM(g.coordinates[0], g.coordinates[1]);
          const q = Eje3D.proyUTM(E, N);
          const zDxf = g.coordinates.length > 2 && g.coordinates[2] > 5 ? g.coordinates[2] : null;
          const zTer = cotaTerrenoUTM(E, N);
          const zBase = zDxf ?? (q.d < 7.5 && !q.enTunel ? q.Z - 0.25 : zTer);
          const p = L(E, N, zBase);
          const pSup = L(E, N, Math.max(zTer, zDxf ?? zTer));
          const mRef = Eje3D.enPk(q.pk);
          const yawVia = Math.atan2(mRef.ty, mRef.tx);

          if (id === '040235') {
            // Si la cartografía marca «Señal vertical semáforo» junto a un paso superior (fuera del gálibo ±4,8 m),
            // corresponde a un báculo verde con cámara fija, foco infrarrojo y armario a media altura (ref. VisorLAV).
            const psCerca = PASOS_SUP.find((ps) => Math.abs(ps.pk - q.pk) <= 130);
            if (psCerca && Math.abs(q.of) >= 4.8 && Math.abs(q.of) <= 28) {
              const mPs = Eje3D.enPk(psCerca.pk);
              // El modelo mira a +X y L() lleva el norte a -z: un giro θ en Y apunta a (cos θ, sin θ) en (E, N)
              const yawCam = Math.atan2(mPs.N - N, mPs.E - E);
              const zBac = Math.max(zTer, zDxf ?? zTer);
              inst.baculoCamara.push(matInst(pSup, yawCam));
              const pMira = L(mPs.E, mPs.N, mPs.Z + 5.2);
              agregarConoCamara(pSup[0] + Math.cos(yawCam) * 0.9, pSup[1] + 9.05, pSup[2] - Math.sin(yawCam) * 0.9, pMira[0], pMira[1], pMira[2]);
              baculosCarto.push({ pk: q.pk, lado: Math.sign(q.of) });
              baculosCctvMeta.push({ pk: q.pk, E, N, Z: zBac, yaw: yawCam, miraE: mPs.E, miraN: mPs.N, miraZ: mPs.Z + 5.2, nombre: `Báculo CCTV · PS PK ${Math.round(psCerca.pk)}` });
            } else {
              inst.senalPoste.push(matInst(p, yawVia));
              inst.senalFoco.push(matInst(p, yawVia));
            }
            numSenal++;
          } else if (id === '050247') {
            inst.baliza.push(matInst(L(E, N, q.Z + 0.02), yawVia));
          } else if (id === '050035') {
            inst.armario.push(matInst(p, yawVia));
          } else if (id === '050134') {
            // Solo se dibujan las arquetas de fibra óptica del listado (js/arquetas.js), no las de la cartografía
          } else if (id === '040191' || f.properties?.b === '2405' || f.properties?.b === '2409') {
            inst.farola.push(matInst(pSup, yawVia));
            lamparas.push(new THREE.Vector3(pSup[0] + Math.cos(yawVia) * 1.1, pSup[1] + 7.3, pSup[2] - Math.sin(yawVia) * 1.1));
            inst.foco.push(matInst([pSup[0] + Math.cos(yawVia) * 1.1, pSup[1] + 7.45, pSup[2] - Math.sin(yawVia) * 1.1], 0, 0.72, 0.45, 0.72));
          } else if (id === '040023') {
            torresElecCarto.push({ E, N, z: zTer, giro: f.properties?.g, span: 3.1 });
          } else if (id === '090092') {
            if (entornoReal) continue;
            // Parcela agrícola mediterránea (olivar / almendral en marco real de plantación)
            for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
              const dE = E + ox * 7.5 + (hash2(E + ox, N + oz) - 0.5) * 1.8;
              const dN = N + oz * 7.5 + (hash2(N + oz, E - ox) - 0.5) * 1.8;
              const qO = Eje3D.proyUTM(dE, dN);
              if (!qO.enTunel && qO.d < 14) continue;
              const pO = L(dE, dN, cotaTerrenoUTM(dE, dN));
              const hO = 2.2 + hash2(dE, dN) * 1.4;
              inst.tronco.push(matInst(pO, 0, 0.85, hO * 0.48, 0.85));
              inst.copaOlivo.push(matInst([pO[0], pO[1] + hO * 0.36, pO[2]], hash2(dN, dE) * 6.28, hO * 0.72, hO * 0.62, hO * 0.72));
            }
          } else if (f.properties?.b === '2504' || f.properties?.b === '2506' || id === '030080') {
            if (entornoReal) continue;
            const cercaBocaTunel = Eje3D.tuneles.some((t) => Math.min(Math.abs(q.pk - t.pkIni), Math.abs(q.pk - t.pkFin)) < 45);
            if (!q.enTunel && q.d < (cercaBocaTunel ? 16 : 9)) continue;
            const h = 3.6 + ((Math.abs(Math.sin(E * 0.37 + N * 0.23)) * 4.5));
            inst.tronco.push(matInst(pSup, 0, 1, h * 0.45, 1));
            inst.copa.push(matInst([pSup[0], pSup[1] + h * 0.38, pSup[2]], E % 3.14, h * 0.44, h * 0.52, h * 0.44));
          }
        } else if (g.type === 'LineString') {
          const cs = g.coordinates; if (cs.length < 2) continue;
          if ((id === '050147' || id === '050117') && PK_TERMINAL < Infinity) {
            // Balasto y traviesas para ejes de vía reales en terminal (pk > PK_TERMINAL) y en desvíos / vías de apartado de PAET y PB
            const ptsRaw = aLoc(cs, 'carril', 0, f.properties?.z);
            const esExtra = cs.map((c) => {
              const [E, N] = lonlatAUTM(c[0], c[1]);
              const q = Eje3D.proyUTM(E, N);
              if (q.pk > PK_TERMINAL) return true;
              const sep = Eje3D.enPk(q.pk).sep * 0.5;
              return Math.min(Math.abs(q.of - sep), Math.abs(q.of + sep)) > 0.85;
            });
            const tramos = [];
            let cur = [];
            for (let i = 0; i < ptsRaw.length; i++) {
              if (esExtra[i]) {
                if (!cur.length && i > 0) cur.push(ptsRaw[i - 1]);
                cur.push(ptsRaw[i]);
              } else {
                if (cur.length) { cur.push(ptsRaw[i]); if (cur.length >= 2) tramos.push(cur); cur = []; }
              }
            }
            if (cur.length >= 2) tramos.push(cur);
            for (const ptsEje of tramos) {
              cinta(mBal, ptsEje, 3.45, -0.44, -0.23, 0.85, 0.25);
              let resto = 0;
              for (let i = 0; i < ptsEje.length - 1; i++) {
                const a = ptsEje[i], b = ptsEje[i + 1];
                const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
                if (l < 0.01) continue;
                const yaw = Math.atan2(-dz, dx);
                let d = resto;
                for (; d < l; d += 0.6) {
                  const t = d / l, pT = [a[0] + dx * t, a[1] + (b[1] - a[1]) * t - 0.16, a[2] + dz * t];
                  const mt = matInst(pT, yaw);
                  inst.traviesa.push(mt);
                  if (id === '050117') {
                    const clave = 'T' + Math.floor(i / 4) + '|' + Math.round(a[0] / 100) + '|' + Math.round(a[2] / 100);
                    if (!inst.sujecion.has(clave)) inst.sujecion.set(clave, { mats: [], p: pT });
                    inst.sujecion.get(clave).mats.push(mt);
                  }
                }
                resto = d - l;
              }
            }
          } else if (id === '050177') {
            // Hilos de carril reales del DXF (desvíos, escapes y vías de apartado en PAET y estaciones).
            // Umbral ajustado (0,22 m) para conservar íntegras las agujas y ramas divergentes de los desvíos.
            const ptsH = aLoc(cs, 'carril', 0, f.properties?.z);
            let maxDev = 0;
            const dup = cs.map((c) => {
              const [E, N] = lonlatAUTM(c[0], c[1]);
              const q = Eje3D.proyUTM(E, N);
              if (q.d > 7 || q.pk > PK_TERMINAL) { maxDev = Infinity; return false; }
              const sep = Eje3D.enPk(q.pk).sep * 0.5;
              const dMin = Math.min(...[sep - 0.7175, sep + 0.7175, -sep - 0.7175, -sep + 0.7175].map((o) => Math.abs(q.of - o)));
              if (dMin > maxDev) maxDev = dMin;
              return dMin < 0.22;
            });
            if (maxDev < 0.30) continue;
            let tramo = [];
            for (let i = 0; i < ptsH.length; i++) {
              if (!dup[i]) {
                if (!tramo.length && i > 0) tramo.push(ptsH[i - 1]); // arranca desde el último punto común (desvío)
                tramo.push(ptsH[i]);
              } else {
                if (tramo.length) { tramo.push(ptsH[i]); if (tramo.length >= 2) carrilUIC60(mCarAlma, mCarCab, tramo); }
                tramo = [];
              }
            }
            if (tramo.length >= 2) carrilUIC60(mCarAlma, mCarCab, tramo);
          } else if (id === '050207') {
            // Eje de vía convencional adyacente (ancho ibérico)
            const ptsIb = aLoc(cs, 'terreno', 0.16);
            cinta(mBal, ptsIb, 3.3, -0.36, -0.08, 0.7, 0.25);
            cinta(mCarCab, ptsIb, 1.72, -0.08, -0.02, 0, 0.4);
          } else if (id === '030175') {
            // Tapia en su sitio, salvo donde va sobre el tablero de un ramal (son sus pretiles: los pone el viaducto) o
            // sobre la plataforma de la vía principal (no puede cruzar las vías a ras de suelo)
            let seg = [];
            const tapia = () => { if (seg.length >= 2) cinta(mEdif, aLoc(seg, 'terreno'), 0.28, -0.2, 1.85, 0, 0.25); seg = []; };
            for (const c of cs) {
              const [Ev, Nv] = lonlatAUTM(c[0], c[1]);
              if (Eje3D.proyUTM(Ev, Nv).d < 6.5 || (RAMALES.lista.length && RAMALES.cotaCarril(Ev, Nv) !== null)) tapia();
              else seg.push(c);
            }
            tapia();
          } else if (id === '050150') {
            const [Em, Nm] = lonlatAUTM(cs[cs.length >> 1][0], cs[cs.length >> 1][1]);
            const qm = Eje3D.proyUTM(Em, Nm);
            // La vía principal ya genera una única canaleta continua a cada lado; evitar duplicados de cartografía
            if (qm.pk > PK_TERMINAL || qm.d >= 10) {
              cinta(mCanaleta, aLoc(cs, 'via', -0.32, f.properties?.z), 0.52, -0.26, 0.08, 0.04, 2.0);
            }
          } else if (id === '050185') {
            // Pantalla que cruza el eje: es la del borde de un paso superior (o del cajón / falso túnel), a la cota
            // de su tablero (campo z), no a la del carril. Bajada a la vía salía como un muro verde de 3,65 m
            // atravesando la plataforma. El paso superior ya modela sus pantallas (DCO), así que se descarta.
            const ofs = cs.map((c) => Eje3D.proyUTM(...lonlatAUTM(c[0], c[1])).of);
            if (Math.min(...ofs) < -2 && Math.max(...ofs) > 2) continue;
            // Lo mismo con los tramos de esa pantalla que no llegan a cruzar el eje: están sobre el tablero, no en el suelo
            // (las que solo lo pisan en parte son pantallas reales junto a la vía y se dibujan)
            if (PASOS_SUP.length && cs.every((c) => enPasoSuperior(...lonlatAUTM(c[0], c[1]), km))) continue;
            const [Em, Nm] = lonlatAUTM(cs[cs.length >> 1][0], cs[cs.length >> 1][1]);
            const qm = Eje3D.proyUTM(Em, Nm);
            const ptsP = aLoc(cs, qm.d < 12 ? 'via' : 'terreno');
            cinta(mPantalla, ptsP, 0.22, -0.25, 3.65, 0, 0.25);
            for (let i = 0; i < ptsP.length; i++) {
              cajaOrientada(mAceroGalv, ptsP[i][0], ptsP[i][2], ptsP[i][1] - 0.3, ptsP[i][1] + 3.72, 1, 0, 0.26, 0.26);
            }
          } else if (id === '030002' || id === '030253') {
            const [Em, Nm] = lonlatAUTM(cs[cs.length >> 1][0], cs[cs.length >> 1][1]);
            const qm = Eje3D.proyUTM(Em, Nm);
            if (qm.enViaducto && qm.d < 18) continue;
            // Vallado perimetral: nunca cruzar por encima de las vías ni invadir bocas de túnel o pasos superiores
            const ptsV = aLoc(cs, 'terreno');
            let seg = [];
            for (let i = 0; i < cs.length; i++) {
              const [Ev, Nv] = lonlatAUTM(cs[i][0], cs[i][1]);
              const qv = Eje3D.proyUTM(Ev, Nv);
              const cercaBocaValla = Eje3D.tuneles.some((t) => Math.min(Math.abs(qv.pk - t.pkIni), Math.abs(qv.pk - t.pkFin)) < 24);
              const cercaPSValla = PASOS_SUP.some((ps) => Math.abs(ps.pk - qv.pk) < 18);
              const libreDeVia = !PERGOLAS.dentro(Ev, Nv) && !enFirme(Ev, Nv, -0.4) && qv.d >= 7.8 && !cercaBocaValla && !(cercaPSValla && qv.d < 12);
              if (libreDeVia) {
                seg.push(ptsV[i]);
              } else {
                if (seg.length >= 2) valla(mValla, mAlambreValla, inst.posteValla, seg, ALTO_VALLA, matInst);
                seg = [];
              }
            }
            if (seg.length >= 2) valla(mValla, mAlambreValla, inst.posteValla, seg, ALTO_VALLA, matInst);
          } else if (id === '050215') {
            const ptsG = aLoc(cs, 'terreno');
            cinta(mPuerta, ptsG, 0.12, 0, 2.25, 0, 0.3);
            cajaOrientada(mAceroGalv, ptsG[0][0], ptsG[0][2], ptsG[0][1] - 0.1, ptsG[0][1] + 2.4, 1, 0, 0.22, 0.22);
            const uG = ptsG[ptsG.length - 1];
            cajaOrientada(mAceroGalv, uG[0], uG[2], uG[1] - 0.1, uG[1] + 2.4, 1, 0, 0.22, 0.22);
          } else if (id === '040243') {
            continue;      // con su cota medida, en `biondas` (scripts/generar-viales.py)
          } else if (id === '050197') {
            // Los pasos reconstruidos (pasos-superiores.json) se dibujan enteros en 2c ter; aquí solo los que no lo están
            const [Em, Nm] = lonlatAUTM(cs[cs.length >> 1][0], cs[cs.length >> 1][1]);
            if (cs.some((c) => PERGOLAS.dentro(...lonlatAUTM(c[0], c[1]), 12))) continue;
            // Si cualquier vértice cae sobre un paso reconstruido, es ese mismo paso: no se dibuja otro tablero (antes
            // solo se miraba el punto medio y quedaba un segundo tablero a la cota del terreno, bajo el del DCO)
            if (PASOS_SUP.length && cs.some((c) => enPasoSuperior(...lonlatAUTM(c[0], c[1]), km))) continue;
            if (viales.some(({ V }) => V.some((v) => Math.hypot(v.E - Em, v.N - Nm) < Math.max(v.wi, v.wd) + 2.5))) continue;   // el tablero de esa carretera ya está hecho
            const qm = Eje3D.proyUTM(Em, Nm);
            // Descartar fragmentos cortos o pegados a una boca de túnel (ej. pretil sobre boca de Alicante PK 485+327)
            if (Eje3D.tuneles.some((t) => Math.min(Math.abs(qm.pk - t.pkIni), Math.abs(qm.pk - t.pkFin)) < 32)) continue;
            let longPs = 0, minOfPs = Infinity, maxOfPs = -Infinity;
            for (let i = 0; i < cs.length; i++) {
              const [Ep, Np] = lonlatAUTM(cs[i][0], cs[i][1]);
              const qp = Eje3D.proyUTM(Ep, Np);
              if (qp.of < minOfPs) minOfPs = qp.of;
              if (qp.of > maxOfPs) maxOfPs = qp.of;
              if (i > 0) {
                const [E0, N0] = lonlatAUTM(cs[i - 1][0], cs[i - 1][1]);
                longPs += Math.hypot(Ep - E0, Np - N0);
              }
            }
            if (longPs < 14 || !(minOfPs < -6 && maxOfPs > 6)) continue;
            // Paso superior: tablero hormigón + calzada asfaltada + marcas viales + pilas + pantallas antivandálicas azules sobre la vía
            const ptsPS = aLoc(cs, 'terreno', 0.14);
            cinta(mHormigonObra, ptsPS, 10.6, -1.05, -0.02, 0.18, 0.12);
            cinta(mAsfalto, ptsPS, 9.2, -0.02, 0.08, 0, 0.15);
            for (const s of [-1, 1]) {
              const ptsBorde = cs.map((c, idx) => {
                const c2 = cs[Math.min(cs.length - 1, idx + 1)], c0 = cs[Math.max(0, idx - 1)];
                const [E, N] = lonlatAUTM(c[0], c[1]);
                const [E2, N2] = lonlatAUTM(c2[0], c2[1]), [E0, N0] = lonlatAUTM(c0[0], c0[1]);
                let dx = E2 - E0, dy = N2 - N0, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
                const z = (c.length > 2 && c[2] > 5 ? c[2] : cotaTerrenoUTM(E, N)) + 0.15;
                return { E: E - dy * s * 4.95, N: N + dx * s * 4.95, z, dVia: Eje3D.proyUTM(E, N).d };
              });
              cinta(mMarcaVial, ptsBorde.map((b) => L(b.E, b.N, b.z)), 0.18, 0.07, 0.095, 0, 0.2);
              cinta(mBionda, ptsBorde.map((b) => L(b.E, b.N, b.z)), 0.14, 0.35, 0.82, 0, 0.3);
              // Pantalla antivandálica azul Adif en el vano sobre las vías (dVia < 24 m)
              const vanoVia = ptsBorde.filter((b) => b.dVia < 24);
              if (vanoVia.length >= 2) {
                cinta(mMallaAntivand, vanoVia.map((b) => L(b.E, b.N, b.z)), 0.08, 0.08, 2.38, 0, 0.25);
              }
            }
            // Pilas de apoyo en márgenes de la vía (10 m < dVia < 26 m)
            for (let i = 1; i < cs.length - 1; i++) {
              const [E, N] = lonlatAUTM(cs[i][0], cs[i][1]);
              const q = Eje3D.proyUTM(E, N);
              const zSuelo = cotaTerrenoUTM(E, N);
              const zTab = cs[i].length > 2 && cs[i][2] > 5 ? cs[i][2] : zSuelo;
              if (q.d > 9.5 && q.d < 25 && zTab - zSuelo > 2.8) {
                const pPila = L(E, N, zTab);
                cajaOrientada(mPilaGris, pPila[0], pPila[2], (zSuelo - 0.8) - anclaZ, pPila[1] - 0.9, 1, 0, 1.4, 3.8);
              }
            }
          } else if (id === '040011' || id === '050235') {
            bordesPuente.push(cs.map((c) => [...lonlatAUTM(c[0], c[1]), c[2]]));
          } else if (id === '040031' || id === '040217' || id === '030197') {
            continue;      // ya dibujadas con `viales`
          } else if (id === '010127' || id === '050021' || id === '010047') {
            const partirFueraGalibo = (coords) => {
              const out = []; let cur = [];
              for (const c of densificar(coords)) {
                const [Ev, Nv] = lonlatAUTM(c[0], c[1]);
                const qv = Eje3D.proyUTM(Ev, Nv);
                const cercaBoca = Eje3D.tuneles.some((t) => Math.min(Math.abs(qv.pk - t.pkIni), Math.abs(qv.pk - t.pkFin)) < 24);
                const cercaPS = PASOS_SUP.some((ps) => Math.abs(ps.pk - qv.pk) < 18);
                // Sobre el tablero de un paso superior reconstruido la calzada ya la dibuja el paso
                const sobrePS = PASOS_SUP.length && enPasoSuperior(Ev, Nv, km);
                if (qv.d >= 4.9 && !cercaBoca && !(cercaPS && qv.d < 5.8) && !sobrePS && !PERGOLAS.pisa(Ev, Nv)) {
                  cur.push(c);
                } else {
                  if (cur.length >= 2) out.push(cur);
                  cur = [];
                }
              }
              if (cur.length >= 2) out.push(cur);
              return out;
            };
            for (const seg of partirFueraGalibo(cs)) {
              cinta(mCuneta, aLoc(seg, 'terreno', -0.18), 1.15, -0.35, 0.04, 0.35, 0.25);
            }
          } else if (id === '050135' && PASOS_INF.some((pi) => Math.abs((f.properties.pk ?? 0) - pi.pk) < (pi.pkFin - pi.pkIni) / 2 + Math.max(pi.finIzq, pi.finDer) + 5)) {
            continue;
          } else if (id === '050135' || id === '030020' || id === '030203') {
            const [Em, Nm] = lonlatAUTM(cs[cs.length >> 1][0], cs[cs.length >> 1][1]);
            const qm = Eje3D.proyUTM(Em, Nm);
            if (qm.enViaducto && qm.d < 15) continue;
            // Los «muros de contención» lejos de la vía (o encima de un túnel) son bancales de cultivo: piedra y poca altura (supuesto)
            const bancal = id === '030203' && (qm.d > 40 || qm.enTunel);
            const altoMuro = bancal ? 0.9 : id === '030203' ? 2.85 : 1.35;
            const partirFueraGalibo = (coords) => {
              const out = []; let cur = [];
              for (const c of densificar(coords)) {
                const [Ev, Nv] = lonlatAUTM(c[0], c[1]);
                const qv = Eje3D.proyUTM(Ev, Nv);
                const cercaBoca = Eje3D.tuneles.some((t) => Math.min(Math.abs(qv.pk - t.pkIni), Math.abs(qv.pk - t.pkFin)) < 24);
                const cercaPS = PASOS_SUP.some((ps) => Math.abs(ps.pk - qv.pk) < 18);
                // Sobre el tablero de un paso superior reconstruido la calzada ya la dibuja el paso
                const sobrePS = PASOS_SUP.length && enPasoSuperior(Ev, Nv, km);
                if (qv.d >= 4.9 && !cercaBoca && !(cercaPS && qv.d < 5.8) && !sobrePS && !PERGOLAS.pisa(Ev, Nv)) {
                  cur.push(c);
                } else {
                  if (cur.length >= 2) out.push(cur);
                  cur = [];
                }
              }
              if (cur.length >= 2) out.push(cur);
              return out;
            };
            for (const seg of partirFueraGalibo(cs)) {
              cinta(bancal ? mBancal : mHormigonObra, aLoc(seg, 'terreno', 0), id === '030203' ? 0.55 : 1.15, -0.95, altoMuro, 0.12, 0.18);
            }
          } else if ((id === '050012' || id === '030240') && cs.length >= 4 && cs[0][0] === cs[cs.length - 1][0] && cs[0][1] === cs[cs.length - 1][1]) {
            // Dentro de un centro de tracción ya lo dibuja su modelo
            const [Ec, Nc] = lonlatAUTM(cs[0][0], cs[0][1]);
            centrosPoligEdif.push([Ec, Nc]);
          } else if (id === '040023') {
            let sE = 0, sN = 0, minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
            const nV = cs.length > 2 && cs[0][0] === cs[cs.length - 1][0] && cs[0][1] === cs[cs.length - 1][1] ? cs.length - 1 : cs.length;
            for (let i = 0; i < nV; i++) {
              const [E, N] = lonlatAUTM(cs[i][0], cs[i][1]);
              sE += E; sN += N;
              if (E < minE) minE = E; if (E > maxE) maxE = E;
              if (N < minN) minN = N; if (N > maxN) maxN = N;
            }
            const cE = sE / nV, cN = sN / nV;
            torresElecCarto.push({ E: cE, N: cN, z: cotaTerrenoUTM(cE, cN), giro: null, span: Math.max(maxE - minE, maxN - minN) });
          } else if (id === '040230') {
            lineasElecCarto.push(cs.map((c) => {
              const [E, N] = lonlatAUTM(c[0], c[1]);
              return [E, N, cotaTerrenoUTM(E, N)];
            }));
          }
        } else if (g.type === 'Polygon') {
          const ext = g.coordinates[0]; if (!ext || ext.length < 4) continue;
          const pts2 = [];
          let sE = 0, sN = 0, sZ = 0, nP = 0;
          for (const c of ext) {
            const [E, N] = lonlatAUTM(c[0], c[1]);
            const z = c.length > 2 && c[2] > 5 ? c[2] : cotaTerrenoUTM(E, N);
            const pl = L(E, N, z);
            pts2.push([pl[0], pl[2]]);
            sE += E; sN += N; sZ += z; nP++;
          }
          const cE = sE / nP, cN = sN / nP;
          const zBase = (sZ / nP) - anclaZ;
          const cLoc = L(cE, cN, sZ / nP);

          if (id === '050075') {
            centrosPoligEdif.push([cE, cN]);
            if (btsCartoKm.length) continue; // ya la construye construirBtsCartografia con sus elementos reales
            // Solo construir UN complejo completo por estación BTS en este kilómetro (UNA SOLA TORRE ENTRE LAS DOS CASETAS)
            let nombreBts = 'Estación Base GSM-R', pkBts = '';
            let btsCercana = null, distMinBts = Infinity;
            for (const b of (Eje3D.btsInfo || [])) {
              const d = Math.hypot(b.e - cE, b.n - cN);
              if (d < distMinBts) { distMinBts = d; btsCercana = b; }
            }
            if (btsCercana && distMinBts < 450) {
              nombreBts = btsCercana.nombre;
              pkBts = `PK ${fmtPk(btsCercana.pk)}`;
              if (!btsConstruidas.has(btsCercana)) {
                btsConstruidas.add(btsCercana);
                const mTang = Eje3D.enPk(btsCercana.pk);
                const ux = mTang.tx, uz = -mTang.ty;
                construirComplejoBtsGsmr(cLoc[0], cLoc[2], zBase, ux, uz, nombreBts, pkBts);
              }
            }
          } else if (id === '050012' || id === '030240') {
            centrosPoligEdif.push([cE, cN]);
            // Los de los centros de tracción los dibuja su modelo; el resto, como recinto técnico bajo
            if (!enCentroTraccion(cE, cN)) {
              prisma(mEdifTec, pts2, zBase, zBase + (id === '030240' ? 2.6 : 4.2));
              prisma(mCubierta, pts2, zBase + (id === '030240' ? 2.55 : 4.15), zBase + (id === '030240' ? 2.6 : 4.2));
            }
          } else if (id === '030051') {
            centrosPoligEdif.push([cE, cN]);
            // Andén de granito con banda podotáctil amarilla + marquesina acristalada sobre soportes metálicos
            prisma(mAnden, pts2, zBase - 0.45, zBase + 0.96);
            prisma(mMarquesina, pts2, zBase + 4.55, zBase + 4.92);
            for (let k = 0; k < pts2.length - 1; k += 2) {
              cajaOrientada(mAceroGalv, pts2[k][0], pts2[k][1], zBase + 0.92, zBase + 4.6, 1, 0, 0.24, 0.24);
            }
          } else if (id === '050134') {
            // Huellas de arqueta de la cartografía: no se dibujan (solo las del listado de fibra óptica)
          } else if (id === '050035') {
            // Armario de vía en su huella real: cuerpo metálico de 1,5 m sobre peana de hormigón
            prisma(mHormigonObra, pts2, zBase - 0.2, zBase + 0.15);
            prisma(mArmarioVia, pts2, zBase + 0.15, zBase + 1.55);
          } else if (metaCapa?.grupo === 'edificios') {
            centrosPoligEdif.push([cE, cN]);
            if (enCentroTraccion(cE, cN, true)) continue;
            // Edificios y casetas junto a la vía en 3D (modelo Blender caseta-via.glb para casetas; cubiertas inclinadas / petos para edificios)
            const hEd = id === '030025' ? 3.0 : id === '030067' ? 3.5 : id === '030235' ? 6.5 : id === '030129' ? 1.2 : 5.0;
            let areaPol = 0;
            for (let i = 0; i < pts2.length - 1; i++) areaPol += pts2[i][0] * pts2[i + 1][1] - pts2[i + 1][0] * pts2[i][1];
            areaPol = Math.abs(areaPol) / 2;
            const rect = rectMinimo(pts2);
            const esCaseta = id === '030025' || id === '030067' || (id === '030001' && areaPol < 55);
            if (esCaseta && MODELOS.casetaVia && rect && rect.A > 0.6 && rect.B > 0.6) {
              const cxR = rect.sc * rect.ux - rect.tc * rect.uz, czR = rect.sc * rect.uz + rect.tc * rect.ux;
              const yawR = Math.atan2(-rect.uz, rect.ux);
              inst.casetaVia.push(matInst([cxR, zBase, czR], yawR, rect.A * 2, hEd, rect.B * 2));
            } else {
              const mMuro = (id === '030235' || id === '030025' || id === '030067') ? mEdifTec : id === '030129' ? mHormigonObra : mEdif;
              prisma(mMuro, pts2, zBase, zBase + hEd);
              if (rect && areaPol < 750 && areaPol / rect.area > 0.78 && rect.B > 1.2 && id !== '030235' && id !== '030129') {
                cubiertaInclinada(mMuro, mTejaAdif, rect, zBase + hEd, areaPol < 140 ? 'dos' : 'cuatro');
              } else {
                prisma(mCubierta, pts2, zBase + hEd - 0.05, zBase + hEd);
                if (id !== '030129') {
                  for (let i = 0; i < pts2.length - 1; i++) {
                    const [xa, za] = pts2[i], [xb, zb] = pts2[i + 1], u = Math.hypot(xb - xa, zb - za) / 4;
                    mMuro.quad(mMuro.v(xa, zBase + hEd, za, 0, 0), mMuro.v(xb, zBase + hEd, zb, u, 0), mMuro.v(xb, zBase + hEd + 0.45, zb, u, 0.1), mMuro.v(xa, zBase + hEd + 0.45, za, 0, 0.1));
                  }
                }
              }
            }
          } else if (id === '020005' || id === '020135' || id === '020137' || id === '020153') {
            lamina(mAgua, pts2, zBase + 0.12);
          } else if (id === '030080' && !entornoReal) {
            const qArb = Eje3D.proyUTM(cE, cN);
            if (qArb.d < 7.2 || qArb.enTunel || qArb.enViaducto || PERGOLAS.dentro(cE, cN, 60, 4.5)) continue;
            const cercaBocaArb = Eje3D.tuneles.some((t) => Math.min(Math.abs(qArb.pk - t.pkIni), Math.abs(qArb.pk - t.pkFin)) < 30);
            if (cercaBocaArb && qArb.d < 14) continue;
            const cercaPSArb = PASOS_SUP.some((ps) => Math.abs(ps.pk - qArb.pk) < 22 && qArb.d < 12);
            if (cercaPSArb) continue;
            const pArb = L(cE, cN, cotaTerrenoUTM(cE, cN));
            const hArb = 4.5 + (Math.abs(cE * 0.13 + cN * 0.17) % 3.5);
            inst.tronco.push(matInst(pArb, 0, 1.1, hArb * 0.45, 1.1));
            inst.copa.push(matInst([pArb[0], pArb[1] + hArb * 0.38, pArb[2]], cE % 3.14, hArb * 0.52, hArb * 0.56, hArb * 0.52));
          } else if (id === '040023') {
            let minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
            for (const c of ext) {
              const [E, N] = lonlatAUTM(c[0], c[1]);
              if (E < minE) minE = E; if (E > maxE) maxE = E;
              if (N < minN) minN = N; if (N > maxN) maxN = N;
            }
            torresElecCarto.push({ E: cE, N: cN, z: cotaTerrenoUTM(cE, cN), giro: null, span: Math.max(maxE - minE, maxN - minN) });
          }
        }
      }

      // Torres metálicas de líneas eléctricas (040023): agrupar punto + huella/cruz en una sola torre por apoyo
      {
        const torresUnicas = [];
        for (const t of torresElecCarto) {
          const ex = torresUnicas.find((u) => Math.hypot(u.E - t.E, u.N - t.N) < 7);
          if (ex) {
            if (ex.giro == null && t.giro != null) ex.giro = t.giro;
            if (t.span > ex.span) ex.span = t.span;
          } else {
            torresUnicas.push({ ...t });
          }
        }
        for (const t of torresUnicas) {
          // En ATI, ATF y subestaciones no existen torres de celosía de línea eléctrica: solo los pórticos hacia la vía
          if ((CENTROS_TRACCION_CORREDOR || []).some((ct) => Math.abs(ct.pk - km * 1000 - 500) < 1500 && dentroMarco(t.E, t.N, ct.recinto, 4))) continue;
          let yaw = Number.isFinite(t.giro) ? (t.giro * Math.PI) / 180 : null;
          if (yaw == null) {
            let bestD = 30;
            for (const ln of lineasElecCarto) {
              for (let i = 1; i < ln.length; i++) {
                const ax = ln[i - 1][0], ay = ln[i - 1][1], bx = ln[i][0], by = ln[i][1];
                const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
                const u = Math.max(0, Math.min(1, ((t.E - ax) * dx + (t.N - ay) * dy) / l2));
                const d = Math.hypot(t.E - (ax + u * dx), t.N - (ay + u * dy));
                if (d < bestD) { bestD = d; yaw = Math.atan2(dy, dx); }
              }
            }
          }
          if (yaw == null) {
            const mRef = Eje3D.enPk(Eje3D.proyUTM(t.E, t.N).pk);
            yaw = Math.atan2(mRef.ty, mRef.tx);
          }
          const sBase = Math.max(0.75, Math.min(1.5, (t.span || 3.1) / 3.1));
          inst.torreElectrica.push(matInst(L(t.E, t.N, t.z), yaw, sBase, 1, sBase));
        }
        // Conductores aéreos de líneas eléctricas (040230): 6 fases en 3 crucetas + cable de tierra en cúpula
        const FASES = [[11.1, -3.1], [11.1, 3.1], [13.7, -3.5], [13.7, 3.5], [16.1, -2.7], [16.1, 2.7], [19.4, 0]];
        for (const ln of lineasElecCarto) {
          for (let i = 1; i < ln.length; i++) {
            const [e0, n0, z0] = ln[i - 1], [e1, n1, z1] = ln[i];
            const len = Math.hypot(e1 - e0, n1 - n0);
            if (len < 2) continue;
            const nx = -(n1 - n0) / len, ny = (e1 - e0) / len;
            const nSub = Math.max(3, Math.min(14, Math.round(len / 20)));
            const flecha = Math.min(4.5, 0.015 * len);
            for (const [hC, off] of FASES) {
              let p0 = null;
              for (let k = 0; k <= nSub; k++) {
                const u = k / nSub;
                const p1 = L(e0 + (e1 - e0) * u + nx * off, n0 + (n1 - n0) * u + ny * off, z0 + (z1 - z0) * u + hC - flecha * 4 * u * (1 - u));
                if (p0) linSeg(segLineaElec, p0, p1);
                p0 = p1;
              }
            }
          }
        }
      }

      // Garantizar báculos con cámara en todos los pasos superiores (±50 m) cuando no haya ya uno de la cartografía (040235) en ese lado
      for (const ps of PASOS_SUP) {
        if (ps.km !== km) continue;
        const mPs = Eje3D.enPk(ps.pk);
        for (const sPk of [-1, 1]) {
          const pkB = Math.max(Eje3D.pkIni, Math.min(Eje3D.pkFin, ps.pk + sPk * 50));
          const yaCarto = baculosCarto.some((b) => Math.abs(b.pk - pkB) < 40);
          if (yaCarto) continue;
          const mB = Eje3D.enPk(pkB);
          const ofB = sPk > 0 ? 7.8 : -7.8;
          const EB = mB.E - mB.ty * ofB, NB = mB.N + mB.tx * ofB;
          const zBac = Math.max(mB.Z - 0.35, cotaTerrenoUTM(EB, NB));
          const pB = L(EB, NB, zBac);
          const yawCam = Math.atan2(mPs.N - NB, mPs.E - EB); // ver nota en los báculos de la cartografía
          inst.baculoCamara.push(matInst(pB, yawCam));
          const pMira = L(mPs.E, mPs.N, mPs.Z + 5.2);
          agregarConoCamara(pB[0] + Math.cos(yawCam) * 0.9, pB[1] + 9.05, pB[2] - Math.sin(yawCam) * 0.9, pMira[0], pMira[1], pMira[2]);
          baculosCctvMeta.push({ pk: pkB, E: EB, N: NB, Z: zBac, yaw: yawCam, miraE: mPs.E, miraN: mPs.N, miraZ: mPs.Z + 5.2, nombre: `Báculo CCTV · PS PK ${Math.round(ps.pk)}` });
        }
      }

      // Complejos oficiales de telecomunicaciones GSM-R + Operadores para todas las BTS oficiales de este km.
      // Si la cartografía trae la BTS (punto BTS + contornos de las casetas), se construye tal cual; si no, el modelo tipo.
      for (const b of btsCartoKm) {
        construirBtsCartografia(b.E, b.N, b.contornos);
      }
      for (const b of (Eje3D.btsInfo || [])) {
        if (Math.floor(b.pk / 1000) === km && !btsConstruidas.has(b)) {
          const zSueloBts = cotaTerrenoUTM(b.e, b.n);
          const pB = L(b.e, b.n, zSueloBts);
          const mTang = Eje3D.enPk(b.pk);
          const ux = mTang.tx, uz = -mTang.ty;
          construirComplejoBtsGsmr(pB[0], pB[2], zSueloBts - anclaZ, ux, uz, b.nombre, `PK ${fmtPk(b.pk)}`);
          btsConstruidas.add(b);
        }
      }

      // Complejos oficiales de tracción y autotransformación 2×25 kV (ATI / ATF / Subestaciones) para este km
      for (const ct of (CENTROS_TRACCION_CORREDOR || [])) {
        if (Math.floor(ct.pk / 1000) === km && !centrosTraccionConstruidos.has(ct)) {
          centrosTraccionConstruidos.add(ct);
          construirCentro(ct);
        }
      }

      // 3b. Etiquetas flotantes 3D (.etq-edif) ancladas a edificios e instalaciones oficiales georreferenciadas
      for (const ed of edificiosPorKm.get(km) || []) {
        const zSuelo = cotaTerrenoUTM(ed.e, ed.n);

        const el = document.createElement('div');
        el.className = 'etq-edif';
        el.dataset.cat = ed.cat || 'civil';
        const dot = document.createElement('span');
        dot.className = 'etq-dot';
        dot.style.color = COLOR_CAT_EDIF[ed.cat] || '#eab308';
        dot.style.background = COLOR_CAT_EDIF[ed.cat] || '#eab308';
        const box = document.createElement('div');
        box.className = 'etq-txt';
        const bNom = document.createElement('span');
        bNom.className = 'etq-nom';
        bNom.textContent = ed.nombre;
        const bSub = document.createElement('span');
        bSub.className = 'etq-sub';
        bSub.textContent = ed.sub || `PK ${fmtPk(ed.pk)}`;
        box.append(bNom, bSub);
        el.append(dot, box);
        el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const pt = datosDePunto(ed.e, ed.n, cotaTerrenoUTM(ed.e, ed.n));
          // Datos del inventario de emplazamientos fusionados con este edificio (ver fusionarEmplazamientosConEdificios)
          const filasEmp = [];
          if (ed.emp?.length) {
            filasEmp.push(['Inventario', [...new Set(ed.emp.map((x) => x.tipo))].join(' · ')]);
            const ids = [...new Set(ed.emp.map((x) => x.id).filter(Boolean))];
            if (ids.length) filasEmp.push(['ID Pidame', ids.join(' · ')]);
            const base = ed.emp.find((x) => x.base)?.base;
            if (base) filasEmp.push(['Base', base]);
            const vias = ed.emp.find((x) => x.vias)?.vias;
            if (vias) filasEmp.push(['Vías', vias]);
          }
          mostrarFicha(
            ed.cat === 'energia' ? 'Tracción y Autotransformación 2×25 kV' : ed.cat === 'bts' ? 'Comunicaciones GSM-R' : 'Edificación / Instalación ADIF',
            ed.nombre,
            ed.cat === 'energia'
              ? `${ed.info || ed.sub || ''} · Centro técnico de tracción 2×25 kV 50 Hz. Alimentación directa a hilo de contacto (+25 kV), retorno de carril neutro (0 kV) y feeder (-25 kV).`
              : (ed.sub || ''),
            [...filasEmp, ...pt.filas], pt,
            ed.origenDato || (ed.supuesto
              ? declarar('supuesto', 'Caseta BTS sin edificio en la cartografía', 'posición y código')
              : declarar('adif', 'Catálogo de edificios e instalaciones de Adif, georreferenciado')));
        });
        const obj = new CSS2DObject(el);
        const pLbl = L(ed.e, ed.n, zSuelo + (ed.h || 4.5));
        obj.position.set(pLbl[0], pLbl[1], pLbl[2]);
        obj.userData = { esEdificio: true, ed, anclaZ };
        raiz.add(obj);
        etiquetasEdif.push(obj);
      }

      // 3c. Entorno real: edificios de Catastro con su altura LiDAR y cada árbol medido en el LiDAR del IGN.
      // Se agrupan en celdas de 300 m con tres niveles de detalle (THREE.LOD): completo cerca, simplificado a media
      // distancia y oculto lejos (la ortofoto ya los muestra). Así cada celda también se descarta sola si queda fuera de cámara.
      const celdasEnt = new Map();
      const celdaEnt = (x, z) => {
        const k = `${Math.floor(x / CELDA_LOD)},${Math.floor(z / CELDA_LOD)}`;
        let c = celdasEnt.get(k);
        if (!c) {
          c = {
            x: (Math.floor(x / CELDA_LOD) + 0.5) * CELDA_LOD, z: (Math.floor(z / CELDA_LOD) + 0.5) * CELDA_LOD, ySum: 0, yN: 0,
            mEdif: new Malla(), mTeja: new Malla(), mAzotea: new Malla(), mSimple: new Malla(), nEdif: 0,
            arb: { olivo: { tr: [], co: [], col: [] }, almendro: { tr: [], co: [], col: [] }, pino: { tr: [], co: [], col: [] } }, lejos: [], colLejos: [],
          };
          celdasEnt.set(k, c);
        }
        return c;
      };
      let nEdifReal = 0;
      const pisaVia = (pts, plantas) => {
        const q0 = Eje3D.proyUTM(pts[0][0], pts[0][1]);
        if (q0.d > 60 || q0.enTunel) return false;
        const lim = plantas ? 0 : 7.4;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
          for (let k = 0; k < n; k++) {
            const E = a[0] + (b[0] - a[0]) * k / n, N = a[1] + (b[1] - a[1]) * k / n;
            if (lim && Eje3D.proyUTM(E, N).d < lim) return true;
            // En la terminal las vías no siguen el eje: se mira cada vía de la cartografía
            if (viasTerminal.some(({ pts: pv }) => { for (let j = 1; j < pv.length; j++) if (distASegmento(E, N, pv[j - 1], pv[j]) < 2.3) return true; return false; })) return true;
          }
        }
        return false;
      };
      for (const ed of (entornoReal && rEnt.edificios) || []) {
        const a = ed.a; if (!a || a.length < 6) continue;
        const ptsUtm = [];
        let sE = 0, sN = 0;
        for (let i = 0; i < a.length; i += 2) {
          const E = rEnt.e0 + a[i] * 0.1, N = rEnt.n0 + a[i + 1] * 0.1;
          ptsUtm.push([E, N]); sE += E; sN += N;
        }
        const cE = sE / ptsUtm.length, cN = sN / ptsUtm.length;
        // Las instalaciones de Adif ya salen, con su forma propia, de la cartografía de la línea
        if (centrosPoligEdif.some(([e, n]) => (e - cE) ** 2 + (n - cN) ** 2 < 225)) continue;
        if (enZonaEstacion(cE, cN)) continue;
        // Restos de Catastro que pisan la vía general: no son edificios (el tablero de un viaducto, p. ej., sin plantas)
        if (pisaVia(ptsUtm, ed.pl)) continue;
        let zMin = Infinity;
        for (const [E, N] of ptsUtm) zMin = Math.min(zMin, cotaTerrenoUTM(E, N));
        const anillo = ptsUtm.map(([E, N]) => { const p = L(E, N, 0); return [p[0], p[2]]; });
        anillo.push(anillo[0]);
        const y0 = zMin - 0.4 - anclaZ, y1 = zMin + ed.h * 0.1 - anclaZ;
        let cxL = 0, czL = 0;
        for (let i = 0; i < anillo.length - 1; i++) { cxL += anillo[i][0]; czL += anillo[i][1]; }
        const cel = celdaEnt(cxL / (anillo.length - 1), czL / (anillo.length - 1));
        cel.ySum += y0; cel.yN++; cel.nEdif++;
        const mEdifReal = cel.mEdif, mTejaReal = cel.mTeja, mAzoteaReal = cel.mAzotea;
        const iMuro = mEdifReal.pos.length / 3;
        prisma(mEdifReal, anillo, y0, y1);
        // Cubierta (Catastro no la da): teja a dos o cuatro aguas en las casas bajas y casi rectangulares;
        // azotea con peto en naves grandes, bloques y plantas irregulares
        let areaPol = 0;
        for (let i = 0; i < anillo.length - 1; i++) areaPol += anillo[i][0] * anillo[i + 1][1] - anillo[i + 1][0] * anillo[i][1];
        areaPol = Math.abs(areaPol) / 2;
        const rect = rectMinimo(anillo), azar = hash2(cE, cN);
        const fachada = datosFachada({ alto: ed.h * 0.1, plantas: ed.pl, area: areaPol });
        vestirFachada(mEdifReal, iMuro, anillo, fachada, azar);
        const iRemate = mEdifReal.pos.length / 3;
        const inclinada = rect && ed.h <= 90 && areaPol < 650 && areaPol / rect.area > 0.82 && rect.B > 1.5 && azar < 0.8;
        if (inclinada) {
          cubiertaInclinada(mEdifReal, mTejaReal, rect, y1, azar < 0.45 ? 'dos' : 'cuatro');
        } else {
          const iAz = mAzoteaReal.pos.length / 3;
          lamina(mAzoteaReal, anillo, y1 + 0.02);
          marcarEdificio(mAzoteaReal, iAz, azar, 2);
          // Peto perimetral de 50 cm: solo paredes (la tapa de prisma() taparía la azotea)
          for (let i = 0; i < anillo.length - 1; i++) {
            const [xa, za] = anillo[i], [xb, zb] = anillo[i + 1], u = Math.hypot(xb - xa, zb - za) / 5.2;
            mEdifReal.quad(mEdifReal.v(xa, y1, za, 0, 0), mEdifReal.v(xb, y1, zb, u, 0), mEdifReal.v(xb, y1 + 0.5, zb, u, 0.09), mEdifReal.v(xa, y1 + 0.5, za, 0, 0.09));
          }
        }
        // Hastiales y petos: del color de la fachada pero sin huecos (celda 0 de ancho nulo)
        for (let i = iRemate; i < mEdifReal.pos.length / 3; i++) { mEdifReal.uv[i * 2] = 0; mEdifReal.uv[i * 2 + 1] = 1; }
        marcarEdificio(mEdifReal, iRemate, azar, fachada.tipo, fachada.planta);
        const iMedio = cel.mSimple.pos.length / 3;
        // Nivel medio: caja del rectángulo mínimo (o la huella con la mitad de vértices si no es rectangular)
        if (rect && areaPol / rect.area > 0.7) {
          const P = (s, t) => [s * rect.ux - t * rect.uz, s * rect.uz + t * rect.ux];
          const caja = [P(rect.sc - rect.A, rect.tc - rect.B), P(rect.sc + rect.A, rect.tc - rect.B), P(rect.sc + rect.A, rect.tc + rect.B), P(rect.sc - rect.A, rect.tc + rect.B)];
          caja.push(caja[0]);
          prisma(cel.mSimple, caja, y0, y1);
          vestirFachada(cel.mSimple, iMedio, caja, fachada, azar);
        } else {
          const red = anillo.length > 13 ? anillo.filter((_, i) => i % 2 === 0) : anillo.slice();
          if (red[red.length - 1] !== red[0]) red.push(red[0]);
          prisma(cel.mSimple, red, y0, y1);
          vestirFachada(cel.mSimple, iMedio, red, fachada, azar);
        }
        nEdifReal++;
      }
      if (arbolesReal && grupos.entorno) {
        const { n, dat, e0, n0 } = arbolesReal;
        // Especie (no la da el LiDAR): por encima de 6 m pino carrasco; por debajo, olivo o almendro, igual en toda
        // la parcela (celdas de ~45 m en la orientación dominante de los bancales) para que cada finca sea homogénea
        const cTmp = new THREE.Color();
        // Terminal de Alicante: el LiDAR toma por árboles los postes y pórticos de la playa de vías. Se descarta todo
        // «árbol» a menos de 3,2 m de un eje de vía de la cartografía (050147 y 050117).
        const sobreVia = (E, N) => viasTerminal.some(({ pts }) => {
          for (let k = 1; k < pts.length; k++) {
            const ax = pts[k - 1][0], ay = pts[k - 1][1], vx = pts[k][0] - ax, vy = pts[k][1] - ay;
            const t = Math.max(0, Math.min(1, ((E - ax) * vx + (N - ay) * vy) / (vx * vx + vy * vy || 1)));
            if ((E - ax - t * vx) ** 2 + (N - ay - t * vy) ** 2 < 3.2 * 3.2) return true;
          }
          return false;
        });
        for (let i = 0; i < n; i++) {
          const E = e0 + dat[i * 4] * 0.1, N = n0 + dat[i * 4 + 1] * 0.1, r = dat[i * 4 + 3] * 0.1;
          if ((viasTerminal.length && sobreVia(E, N)) || enFirme(E, N, 0.4)) continue;
          const qArb = Eje3D.proyUTM(E, N);
          if (qArb.d < 7.2 || qArb.enTunel || qArb.enViaducto || PERGOLAS.dentro(E, N, 60, 4.5)) continue;
          const cercaBocaArb = Eje3D.tuneles.some((t) => Math.min(Math.abs(qArb.pk - t.pkIni), Math.abs(qArb.pk - t.pkFin)) < 30);
          if (cercaBocaArb && qArb.d < 14) continue;
          const cercaPSArb = PASOS_SUP.some((ps) => Math.abs(ps.pk - qArb.pk) < 22 && qArb.d < 12);
          if (cercaPSArb) continue;
          // El MDS normalizado viene en metros enteros: un olivo de 2,4 m llega como 2. Copa nunca más plana que 0,9 × radio
          const h = Math.max(1.4, dat[i * 4 + 2] * 0.1 + 0.4, r * 1.25);
          const p = L(E, N, cotaTerrenoUTM(E, N));
          const yaw = hash2(E, N) * 6.28, var1 = hash2(N, E), var2 = hash2(E * 0.7, N * 1.3);
          const tipo = h >= 6 ? 'pino' : hash2(Math.floor((E + 0.35 * N) / 45), Math.floor((N - 0.35 * E) / 45)) < 0.58 ? 'olivo' : 'almendro';
          const cel = celdaEnt(p[0], p[2]);
          cel.ySum += p[1]; cel.yN++;
          const s = cel.arb[tipo];
          let altoCopa, fuste, rTr;
          if (tipo === 'pino') { altoCopa = h * (0.38 + var2 * 0.12); fuste = h - altoCopa * 0.7; rTr = 0.12 + h * 0.012; }
          else if (tipo === 'olivo') { altoCopa = Math.min(h * 0.8, Math.max(1.0, r * 1.5)); fuste = h - altoCopa * 0.85; rTr = 0.09 + r * 0.05; }
          else { altoCopa = Math.min(h * 0.75, Math.max(1.0, r * 1.6)); fuste = h - altoCopa * 0.8; rTr = 0.07 + r * 0.035; }
          fuste = Math.max(0.35, fuste);
          s.tr.push(matInst(p, yaw, rTr, fuste + altoCopa * 0.25, rTr));
          const rx = r * (0.9 + var1 * 0.2), rz = r * (0.9 + var2 * 0.2);
          s.co.push(matInst([p[0], p[1] + h - altoCopa, p[2]], yaw, rx, altoCopa, rz));
          s.col.push(cTmp.copy(ARB.tinte[tipo]).offsetHSL((var1 - 0.5) * 0.04, (var2 - 0.5) * 0.1, (var1 - 0.5) * 0.1).clone());
          // Nivel medio: una sola copa sencilla (20 triángulos) por árbol, sin tronco
          cel.lejos.push(matInst([p[0], p[1] + h - altoCopa, p[2]], yaw, rx, altoCopa, rz));
          cel.colLejos.push(s.col[s.col.length - 1]);
        }
      }

      // Montaje de las celdas: un THREE.LOD por celda y por familia (edificios en su grupo, árboles en el de entorno)
      const fichaEd = {
        capa: 'Edificios',
        origen: declarar('fuente', 'Catastro INSPIRE (huella y plantas) y LiDAR PNOA del IGN (altura)', 'cubierta, ventanas y color de fachada'),
        nombre: 'Edificaciones del entorno (Catastro)',
        info: `${nEdifReal} edificios en este kilómetro: huella y plantas de Catastro INSPIRE, altura medida con el LiDAR PNOA del IGN (MDS normalizado de edificación, 2,5 m). La cubierta, las ventanas y el color de las fachadas son supuestos.`,
      };
      const fichaArb = {
        capa: 'Entorno',
        origen: declarar('fuente', 'LiDAR PNOA del IGN: posición, altura y copa de cada árbol', 'especie'),
        nombre: 'Arbolado real (LiDAR PNOA, IGN)',
        info: `${arbolesReal?.n || 0} árboles en este kilómetro, cada uno en su sitio y con su altura y copa medidas: máximos locales del MDS normalizado de vegetación del IGN (2,5 m). La especie es supuesta: pino por encima de 6 m; olivo o almendro por parcela.`,
      };
      // En los km urbanos (miles de edificios) sin sombra proyectada; la ortofoto ya trae la sombra real
      const sombraEdif = nEdifReal < 600;
      const mallaCelda = (m, material, c, cy, sombra) => {
        const g = m.construir(true);
        g.translate(-c.x, -cy, -c.z);
        const mesh = new THREE.Mesh(g, material);
        mesh.castShadow = sombra; mesh.receiveShadow = true;
        mesh.userData = fichaEd;
        return mesh;
      };
      const instCelda = (arr, cols, geo, material, c, cy, sombra) => {
        if (!arr.length) return null;
        const im = new THREE.InstancedMesh(geo, material, arr.length);
        for (let i = 0; i < arr.length; i++) {
          const mt = arr[i];
          mt.elements[12] -= c.x; mt.elements[13] -= cy; mt.elements[14] -= c.z;
          im.setMatrixAt(i, mt);
          if (cols) im.setColorAt(i, cols[i]);
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
        im.castShadow = sombra; im.receiveShadow = true;
        im.userData = fichaArb;
        return im;
      };
      for (const c of celdasEnt.values()) {
        const cy = c.yN ? c.ySum / c.yN : 0;
        if (c.nEdif && grupos.edificios) {
          const cerca = new THREE.Group(), media = new THREE.Group();
          for (const [m, mat] of [[c.mEdif, matFachada], [c.mTeja, matTejaArabe], [c.mAzotea, matFachada]]) {
            if (!m.vacia) cerca.add(mallaCelda(m, mat, c, cy, sombraEdif));
          }
          if (!c.mSimple.vacia) media.add(mallaCelda(c.mSimple, matFachada, c, cy, false));
          const lod = new THREE.LOD();
          lod.addLevel(cerca, 0);
          lod.addLevel(media, LOD_EDIF_MEDIO);
          lod.addLevel(new THREE.Object3D(), LOD_EDIF_FUERA);
          lod.position.set(c.x, cy, c.z);
          grupos.edificios.add(lod);
        }
        if (c.lejos.length && grupos.entorno) {
          const cerca = new THREE.Group(), media = new THREE.Group();
          const a = c.arb;
          // Olivos y almendros sin sombra proyectada: son miles (medido en PK 439+860: 36 fps sin entorno, 26 con
          // sombra, 31 sin ella); la ortofoto ya trae su sombra real
          for (const im of [
            instCelda(a.olivo.tr, null, ARB.troncoOlivo, ARB.matTronco, c, cy, false),
            instCelda(a.almendro.tr, null, ARB.troncoRecto, ARB.matTronco, c, cy, false),
            instCelda(a.pino.tr, null, ARB.troncoRecto, ARB.matTronco, c, cy, true),
            instCelda(a.olivo.co, a.olivo.col, ARB.copaOlivo, ARB.matCopa, c, cy, false),
            instCelda(a.almendro.co, a.almendro.col, ARB.copaAlmendro, ARB.matCopa, c, cy, false),
            instCelda(a.pino.co, a.pino.col, ARB.copaPino, ARB.matCopa, c, cy, true),
          ]) if (im) cerca.add(im);
          const imL = instCelda(c.lejos, c.colLejos, COPA_LEJANA, ARB.matCopa, c, cy, false);
          if (imL) media.add(imL);
          const lod = new THREE.LOD();
          lod.addLevel(cerca, 0);
          lod.addLevel(media, LOD_ARB_MEDIO);
          lod.addLevel(new THREE.Object3D(), LOD_ARB_FUERA);
          lod.position.set(c.x, cy, c.z);
          grupos.entorno.add(lod);
        }
      }

      // 4. Empaquetar geometrías acumuladas en mallas optimizadas por los 7 grupos oficiales de meta.json
      const addMalla = (malla, material, idGrupo, idCapaRef, sombra = false, conUV = false) => {
        if (malla.vacia || !grupos[idGrupo]) return;
        const mesh = new THREE.Mesh(malla.construir(conUV), material);
        mesh.castShadow = sombra;
        mesh.receiveShadow = true;
        mesh.userData = fichaElemento(idCapaRef, null, pkCentro);
        grupos[idGrupo].add(mesh);
      };
      const addHilos = (arrSeg, colorHex, idGrupo, nombre, info) => {
        if (!arrSeg.length || !grupos[idGrupo]) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(arrSeg, 3));
        let matHilo = cacheMatHilos.get(colorHex);
        if (!matHilo) {
          matHilo = new THREE.LineBasicMaterial({ color: colorHex });
          matHilo.userData.compartida = true;
          cacheMatHilos.set(colorHex, matHilo);
        }
        const ln = new THREE.LineSegments(g, matHilo);
        ln.userData = { capa: 'Catenaria y señalización', nombre, info, origen: nombre.startsWith('Línea eléctrica') ? declarar('adif', 'Cartografía 3D de Adif · capa 040230') : declarar('deducido', 'Generado entre los apoyos de la catenaria de la cartografía', 'tipo de cable y flecha') };
        grupos[idGrupo].add(ln);
      };

      addMalla(mSubbal, matSubbalasto, 'plataforma', '050055', false, true);
      addMalla(mBal, matBalasto, 'via', '050117', false, true);
      addMalla(mCarAlma, matCarrilAlma, 'via', '050177', false, true);
      addMalla(mCarCab, matCarrilCabeza, 'via', '050177', false, true);
      addMalla(mHiloContacto, matCobreContacto, 'catenaria', '040242', false, true);

      addMalla(mViadTablero, matHormigonViad, 'estructuras', '050025', true, true);
      addMalla(mPilaGris, matHormigonPila, 'estructuras', '050025', true, true);
      addMalla(mApoyoViad, metal('#272b33', { metalness: 0.55, roughness: 0.45 }, 0.6), 'estructuras', '050025');
      addMalla(mPretil, mat('#cbd5e1', 0.78, { roughness: 0.35, metalness: 0.25 }), 'estructuras', '050025');
      addMalla(mAceroGalv, metal('#94a3b8', { metalness: 0.65, roughness: 0.35 }, 0.45), 'estructuras', '050025', true);
      addMalla(mTunelBoveda, matTunelBoveda, 'estructuras', '050020', false, true);
      addMalla(mTunelAcera, mat('#9ca3af', 1, { roughness: 0.85 }), 'estructuras', '050020', false, true);
      addMalla(mBarandillaTunel, mat('#eab308', 1, { metalness: 0.35, roughness: 0.4 }), 'estructuras', '050020');
      construirPuentes();
      addMalla(mHormigonObra, matHormigonViad, 'estructuras', '030203', true, true);
      addMalla(mBancal, matBancal, 'estructuras', '030203', true, true);
      if (!mBancal.vacia && grupos.estructuras) grupos.estructuras.children.at(-1).userData = { capa: 'Estructuras', nombre: 'Muro de bancal', info: 'Muro de contención de la cartografía 3D de Adif, apartado de la vía. Supuesto: altura de 0,9 m y piedra.', origen: declarar('adif', 'Cartografía 3D de Adif: trazado del muro (030203)', 'altura y material') };

      addHilos(segContacto, '#5f4632', 'catenaria', 'Hilo de contacto EAC-350 (Cu-Ag)', `Altura constante de 5,30 m sobre el carril. Descentramiento de ±20 cm: en cada ménsula el brazo de atirantado lleva el hilo a un lado y otro del eje de la vía, alternando, y entre postes va recto. Así barre las bandas de carbón del pantógrafo de lado a lado (desgaste uniforme) y gana rigidez frente al viento. Apoyos en los postes de la cartografía de Adif.`);
      addHilos(segSustent, '#475569', 'catenaria', 'Cable sustentador y celosía EAC-350', `Sustentador de bronce compensado mecánicamente y arriostramientos.`);
      addHilos(segPendolas, '#64748b', 'catenaria', 'Péndolas equipotenciales EAC-350', `Péndolas verticales de bronce cada 4,6 m entre sustentador e hilo de contacto.`);
      addHilos(segFeeder, '#334155', 'catenaria', 'Feeder negativo 2×25 kV', `Conductor de retorno/alimentación suspendido en cabeza de poste.`);
      addHilos(segLineaElec, '#1e293b', 'catenaria', 'Línea eléctrica aérea (040230)', `Conductores aéreos de alta/media tensión sobre apoyos de celosía metálica.`);

      addMalla(mCanaleta, matCanaleta, 'plataforma', '050150', false, true);
      addMalla(mCuneta, mat('#9ba3ab'), 'plataforma', '010127', false, true);
      // Desfase de profundidad: el asfalto se dibuja sobre el terreno coplanario sin que este asome a trozos
      addMalla(mAsfalto, matAsfalto, 'viales', '040217', false, true);
      for (const [malla, material, nombre, info, org] of [
        [mAsfalto, null, 'Carretera', 'Firme con la planta, el ancho y la rasante de la cartografía. Los tramos que la cartografía corta bajo las estructuras se han unido.', declarar('adif', 'Cartografía 3D de Adif: ejes, márgenes y cotas (040217, 040031, 030197, 040001, 040006)', 'tramos tapados por estructuras, textura del firme y pilas de los puentes')],
        [mCamino, matCamino, 'Camino', 'Camino con la planta, el ancho y la rasante de la cartografía.', declarar('adif', 'Cartografía 3D de Adif: márgenes y cotas (040002)', 'firme de zahorra, tramos tapados por estructuras y explanada donde se juntan varios caminos')],
        [mMarca, matMarca, 'Señalización horizontal', 'Marcas viales dibujadas en la cartografía.', declarar('adif', 'Cartografía 3D de Adif · capa 040245', 'ancho de línea de 12 cm')],
        [mMarcaSup, matMarca, 'Señalización horizontal supuesta', 'La cartografía no dibuja marcas en esta carretera: bordes continuos y eje discontinuo tipo (2 m de trazo y 5,5 m de vano).', declarar('supuesto', 'Marcas tipo de la norma 8.2-IC', 'bordes y eje')],
      ]) {
        if (material) addMalla(malla, material, 'viales', '040217', false, true);
        if (!malla.vacia && grupos.viales) grupos.viales.children[grupos.viales.children.length - 1].userData = { capa: 'Viales', nombre, info, origen: org };
      }
      addMalla(mMarcaVial, mat('#f1f5f9', 1, { roughness: 0.5 }), 'viales', '050197');
      addMalla(mMallaAntivand, mat('#1d4ed8', 0.62, { metalness: 0.3, roughness: 0.4 }), 'estructuras', '050197');
      addMalla(mBionda, metal('#aeb7c2', { metalness: 0.72, roughness: 0.32 }, 0.5), 'viales', '040243');
      addMalla(mPantalla, mat('#2d7a6e', 1, { roughness: 0.65 }), 'estructuras', '050185', true, true);
      // Vallado: malla de simple torsión con textura en rombo (como el entorno de la caseta GSM-R)
      addMalla(mValla, MAT_MALLA_VALLA, 'viales', '030002', false, true);
      addMalla(mAlambreValla, mat('#9aa3a6', 1, { metalness: 0.5, roughness: 0.45 }), 'viales', '030002');
      addMalla(mPuerta, MAT_PUERTA_VALLA, 'viales', '050215', true);
      addMalla(mEdif, matEdifCivil, 'edificios', '030001', true, true);
      addMalla(mEdifTec, matEdifTecnico, 'edificios', '030235', true, true);
      addMalla(mCubierta, matCubiertaPlana, 'edificios', '030001', true, true);
      addMalla(mTejaAdif, matTejaArabe, 'edificios', '030001', true, true);
      addMalla(mAnden, matAndenGranito, 'edificios', '030051', false, true);
      addMalla(mMarquesina, mat('#dbe4ee', 0.86, { metalness: 0.45, roughness: 0.22 }), 'edificios', '030051', true, true);
      addMalla(mSubest, mat('#a8a29e'), 'estructuras', '050012', true, true);
      addMalla(mArmarioVia, metal('#94a3b8', { metalness: 0.35, roughness: 0.5 }, 0.35), 'catenaria', '050035', true);
      addMalla(mTrafo, metal('#2d3748', { metalness: 0.65, roughness: 0.35 }, 0.5), 'estructuras', '050012', true);
      addMalla(mAisladorAT, mat('#854d0e', 1, { roughness: 0.28, metalness: 0.15 }), 'estructuras', '050012', true);
      addMalla(mCajaControl, mat('#be123c', 1, { metalness: 0.15, roughness: 0.45 }), 'estructuras', '050012', true);
      addMalla(mCT.panel, mat('#eeede8', 1, { roughness: 0.82 }), 'estructuras', '050012', true);
      addMalla(mCT.junta, mat('#c7c6c0', 1, { roughness: 0.9 }), 'estructuras', '050012');
      addMalla(mCT.puerta, metal('#4b5157', { metalness: 0.45, roughness: 0.5 }, 0.35), 'estructuras', '050012', true);
      addMalla(mCT.grava, matGravaCT, 'estructuras', '050012');
      addMalla(mCT.bloque, mat('#8f8578', 1, { roughness: 0.92 }), 'estructuras', '050012', true);
      addMalla(mCT.trafo, metal('#3d6b8f', { metalness: 0.4, roughness: 0.45 }, 0.5), 'estructuras', '050012', true);
      addMalla(mCT.aisladorGris, mat('#9aa1a8', 1, { roughness: 0.35 }), 'estructuras', '050012');
      addMalla(mCT.barandilla, mat('#26292c', 1, { metalness: 0.5, roughness: 0.5 }), 'estructuras', '050012');
      addMalla(mCT.bajante, mat('#5b6168', 1, { metalness: 0.3, roughness: 0.55 }), 'estructuras', '050012');
      addMalla(mCT.rejilla, mat('#30353a', 1, { metalness: 0.4, roughness: 0.6 }), 'estructuras', '050012');
      addMalla(mAgua, matAgua, 'entorno', '020137', false, true);

      const addInst = (arr, geo, material, idGrupo, idCapaRef, sombra = false) => {
        if (!arr.length || !grupos[idGrupo]) return null;
        const im = new THREE.InstancedMesh(geo, material, arr.length);
        for (let i = 0; i < arr.length; i++) im.setMatrixAt(i, arr[i]);
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = sombra;
        im.receiveShadow = true;
        im.userData = fichaElemento(idCapaRef, null, pkCentro);
        grupos[idGrupo].add(im);
        return im;
      };

      addInst(inst.traviesa, GEO.traviesa, matTraviesa, 'via', '050117');
      addInst(inst.traviesaLejos, GEO_TRAVIESA_LEJOS, matTraviesa, 'via', '050207');
      // Sujeciones: un InstancedMesh por tramo de 100 m y pieza; se encienden solo a menos de DIST_SUJECION de la cámara
      const sujeciones = [];
      if (grupos.via) {
        for (const { mats, p } of inst.sujecion.values()) {
          const tramo = new THREE.Group();
          tramo.userData = { centro: new THREE.Vector3(p[0], p[1], p[2]) };
          for (const [geo, matS] of [[GEO.placaAsiento, MAT_PLACA_GUIA], [GEO.grapa, MAT_GRAPA], [GEO.tirafondo, MAT_TIRAFONDO]]) {
            const im = new THREE.InstancedMesh(geo, matS, mats.length);
            for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
            im.instanceMatrix.needsUpdate = true;
            im.computeBoundingSphere();
            im.userData = fichaElemento('050117', null, pkCentro);
            im.userData.nombre = 'Sujeción de carril';
            im.userData.origen = declarar('deducido', 'Generada sobre cada traviesa a lo largo del eje de vía', 'modelo tipo de la sujeción');
            im.userData.info = 'Sujeción elástica tipo Vossloh SKL sobre traviesa monobloque: grapa de varilla en verde Adif, placa guía acodada, tirafondo con arandela y placa de asiento de 10 mm bajo el patín del carril UIC 60. Una por traviesa y carril, cada 0,6 m.';
            tramo.add(im);
          }
          for (const c of tramo.children) c.visible = false;
          grupos.via.add(tramo);
          sujeciones.push(tramo);
        }
      }
      if (MODELOS.baculoCamara) {
        for (const parte of MODELOS.baculoCamara) {
          const im = addInst(inst.baculoCamara, parte.geo, parte.mat, 'catenaria', '040235', parte.nombre === 'VerdeBaculo');
          if (im) im.userData.baculosCctv = baculosCctvMeta;
        }
      } else {
        const im = addInst(inst.baculoCamara, GEO.poste, mat('#0f4336', 1, { metalness: 0.05, roughness: 0.5 }), 'catenaria', '040235', true);
        if (im) im.userData.baculosCctv = baculosCctvMeta;
      }
      if (MODELOS.casetaVia) {
        for (const parte of MODELOS.casetaVia) addInst(inst.casetaVia, parte.geo, parte.mat, 'edificios', '030025', true);
      }
      addInst(inst.hitoPk, GEO.hitoPk, mat('#f8fafc'), 'via', '050155');
      if (MODELOS.poste) {
        // Poste HEB 240 modelado en Blender (fuste, placa de anclaje, pernos, cartelas, macizo, abrazaderas,
        // placa de Adif y cable de tierra): una instancia por material
        for (const parte of MODELOS.poste) addInst(inst.poste, parte.geo, parte.mat, 'catenaria', '040242', parte.nombre === 'PinturaVerdeAdif');
      } else {
        // Postes pintados en verde Adif (RAL 6005 verde musgo)
        addInst(inst.poste, GEO.poste, mat('#0f4336', 1, { metalness: 0.05, roughness: 0.5 }), 'catenaria', '040242', true);
        addInst(inst.cimientoPoste, GEO.cimientoPoste, mat('#b8b4aa'), 'catenaria', '040242');
        addInst(inst.placaPoste, GEO.placaPoste, mat('#1d4ed8', 1, { roughness: 0.4 }), 'catenaria', '040242');
      }
      addInst(inst.contrapeso, GEO.contrapeso, metal('#62645f', { metalness: 0.3, roughness: 0.7 }, 0.7), 'catenaria', '040242');
      const matTuboMensula = mat('#8d969e', 1, { metalness: 0.55, roughness: 0.42 });
      const fichaMensula = (im) => {
        if (!im) return;
        im.userData.nombre = 'Ménsula de catenaria';
        im.userData.origen = declarar('deducido', 'Tendida del poste de la cartografía al hilo de contacto', 'forma, diámetros y alturas de las rótulas');
      };
      fichaMensula(addInst(inst.tuboMensula, GEO_TUBO, matTuboMensula, 'catenaria', '040242'));
      for (const [lista, modelo] of [[inst.abrazadera, MODELOS.abrazadera], [inst.grapaSust, MODELOS.grapaSust]]) {
        for (const parte of modelo || []) fichaMensula(addInst(lista, parte.geo, parte.mat, 'catenaria', '040242'));
      }
      if (MODELOS.aislador) {
        // Aislador compuesto modelado en Blender (campanas de silicona y herrajes) en lugar del cilindro cian
        for (const parte of MODELOS.aislador) addInst(inst.aislador, parte.geo, parte.mat, 'catenaria', '040242');
      } else {
        addInst(inst.aislador, GEO.aislador, mat('#38bdf8', 0.88, { roughness: 0.22, metalness: 0.1 }), 'catenaria', '040242');
      }
      addInst(inst.senalPoste, GEO.senalPoste, metal('#334155', { metalness: 0.45, roughness: 0.45 }, 0.4), 'catenaria', '040235', true);
      addInst(inst.senalFoco, GEO.senalFoco, numSenal % 3 === 0 ? matBalizaRoja : matSalidaEmerg, 'catenaria', '040235');
      addInst(inst.baliza, GEO.baliza, mat('#eab308', 1, { roughness: 0.4 }), 'catenaria', '050247');
      addInst(inst.armario, GEO.armario, metal('#94a3b8', { metalness: 0.35, roughness: 0.5 }, 0.35), 'catenaria', '050035', true);
      addInst(inst.arqueta, GEO.arqueta, mat('#949ca6', 1, { metalness: 0.25, roughness: 0.65 }), 'plataforma', '050134');
      addInst(inst.posteValla, GEO.posteValla, mat('#9aa3a6', 1, { metalness: 0.5, roughness: 0.45 }), 'viales', '030002', true);
      addInst(inst.tronco, GEO.tronco, mat('#6b4f35'), 'entorno', '030080');
      addInst(inst.copa, GEO.copa, mat('#4a6e3d', 1, { roughness: 0.92 }), 'entorno', '030080', true);
      addInst(inst.copaOlivo, GEO.copaOlivo, mat('#6c7d56', 1, { roughness: 0.90 }), 'entorno', '090092', true);
      addInst(inst.farola, GEO.farola, metal('#64748b', { metalness: 0.6 }, 0.45), 'viales', '040191', true);
      addInst(inst.foco, GEO.foco, inst.foco.length === 1 ? matBalizaRoja : matFoco, 'viales', '040191');
      addInst(inst.lumTunel, GEO.lumTunel, matLumTunel, 'estructuras', '050020');
      addInst(inst.cartelTunel, GEO.cartelTunel, matSalidaEmerg, 'estructuras', '050020');
      addInst(inst.torreElectrica, GEO.torreElectrica, metal('#64748b', { metalness: 0.72, roughness: 0.36 }, 0.4), 'catenaria', '040023', true);

      let meshConosCamara = null;
      if (!mConoCamara.vacia) {
        meshConosCamara = new THREE.Mesh(mConoCamara.construir(false), matConoCamara);
        meshConosCamara.visible = Boolean(ctx.getConosCamara?.());
        meshConosCamara.renderOrder = 5;
        raiz.add(meshConosCamara);
      }

      grupoTeselas.add(raiz);
      teselasCargadas.set(km, { km, anclaE, anclaN, anclaZ, raiz, grupos, etiquetas, etiquetasEdif, sujeciones, meshConosCamara, lamparas });
      if (!entornoReal && grupos.edificios) {
        cargarEdificiosOsmKm({
          km, anclaE, anclaN, anclaZ,
          utmALonlat, lonlatAUTM, cotaTerrenoUTM,
          enZonaEstacion, Eje3D,
          THREE, Malla, prisma, lamina, matFachada,
          grupoEdificios: grupos.edificios,
          vivo: () => teselasCargadas.has(km),
        });
      }
      caminosPorKm.set(km, caminosKm);
      vialesPorKm.set(km, viales);
      if (ultimoKmCentral >= 0) recortarCacheTeselas(ultimoKmCentral);
    } catch (err) {
      console.error('Error al construir tesela ' + km + ':', err);
    } finally {
      teselasEnVuelo.delete(km);
    }
  }


  function recortarCacheTeselas(kmCentral) {
    if (teselasCargadas.size <= MAX_TESELAS_CACHE) return;
    const orden = [...teselasCargadas.keys()].sort((a, b) => Math.abs(b - kmCentral) - Math.abs(a - kmCentral));
    while (teselasCargadas.size > MAX_TESELAS_CACHE && orden.length) {
      const kmBorrar = orden.shift();
      if (Math.abs(kmBorrar - kmCentral) <= RADIO_TESELAS) break;
      const t = teselasCargadas.get(kmBorrar);
      if (!t) continue;
      for (const e of t.etiquetas) t.raiz.remove(e);
      for (const e of t.etiquetasEdif || []) t.raiz.remove(e);
      t.raiz.traverse((o) => {
        if ((o.isMesh || o.isLineSegments) && o.geometry && !o.geometry.userData?.compartida) o.geometry.dispose();
        // InstancedMesh guarda su propia textura de matrices (y de colores): se libera aparte de la geometría
        if (o.isInstancedMesh) o.dispose();
        // Placas de PK: una textura por poste, se liberan con su km
        if (o.userData?.placaPk && cacheMatPlacaPk.has(o.userData.placaPk)) {
          o.material.map?.dispose(); o.material.dispose(); cacheMatPlacaPk.delete(o.userData.placaPk);
        }
      });
      grupoTeselas.remove(t.raiz);
      teselasCargadas.delete(kmBorrar);
      caminosPorKm.delete(kmBorrar);
      vialesPorKm.delete(kmBorrar);
      HashCotas.quitarKm(kmBorrar);
      asientoViales.quitarKm(kmBorrar);
    }
  }

  function gestionarStreaming(pkObs) {
    const kmC = Math.floor(pkObs / 1000);
    if (kmC !== ultimoKmCentral) {
      ultimoKmCentral = kmC;
      for (let d = 0; d <= RADIO_TESELAS; d++) {
        cargarTeselaKm(kmC + d);
        if (d > 0) cargarTeselaKm(kmC - d);
      }
      recortarCacheTeselas(kmC);
    }
    const p = Eje3D.enPk(pkObs);
    actualizarVentanaTerreno(p.E, p.N);
  }


  return {
    matLed,
    teselasCargadas,
    caminosPorKm,
    vialesPorKm,
    grupoTeselas,
    cargarTeselaKm,
    recortarCacheTeselas,
    gestionarStreaming,
  };
}
