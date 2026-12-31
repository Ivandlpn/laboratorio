import * as THREE from 'three';
import { U } from './cine.js';
import { crearAsientoViales } from './viales.js';
import { marcarShader } from './postproceso.js';

const MAX_HUECOS = 24;
const U_HUECOS = { value: Array.from({ length: MAX_HUECOS }, () => new THREE.Matrix4()) };
const U_N_HUECOS = { value: 0 };

// ---- Detalle del suelo de cerca ----
// La ortofoto da un píxel de 25 cm o más: a pie de vía el suelo salía borroso. Se le superpone un grano (guijarros y tierra
// donde la foto es parda, briznas donde es verde, casi nada en asfalto y hormigón) que solo aclara y oscurece: el color
// sigue siendo el de la foto. Es una textura supuesta, no cartografía, y se desvanece a los 130 m.
const LADO_DET = 512;
/** Textura repetible: R = tierra y guijarros, G = hierba, B = manchas suaves. Cada canal con media 0,5. */
function crearTexDetalle() {
  const n = LADO_DET, R = new Float32Array(n * n), G = new Float32Array(n * n), B = new Float32Array(n * n);
  let s = 4711; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ruido = (dst, celdas, amp) => {
    const v = Float32Array.from({ length: celdas * celdas }, az), paso = celdas / n;
    for (let y = 0; y < n; y++) {
      const fy = y * paso, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * celdas, b = ((y0 + 1) % celdas) * celdas;
      for (let x = 0; x < n; x++) {
        const fx = x * paso, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % celdas;
        const p = v[a + x0] + (v[a + x1] - v[a + x0]) * sx, q = v[b + x0] + (v[b + x1] - v[b + x0]) * sx;
        dst[y * n + x] += (p + (q - p) * sy - 0.5) * amp;
      }
    }
  };
  for (const [c, a] of [[8, 0.25], [32, 0.3], [128, 0.35], [256, 0.35]]) ruido(R, c, a);
  for (const [c, a] of [[8, 0.35], [24, 0.4], [96, 0.25]]) ruido(G, c, a);
  for (const [c, a] of [[4, 0.6], [9, 0.5], [21, 0.35], [64, 0.2]]) ruido(B, c, a);
  const en = (x, y) => ((y % n + n) % n) * n + ((x % n + n) % n);
  // Guijarros: cara al sol clara, contraria oscura y sombra al pie
  for (let i = 0; i < 900; i++) {
    const cx = az() * n, cy = az() * n, r = 1.2 + az() ** 4 * 7, ap = 0.65 + az() * 0.35, tono = (az() - 0.4) * 0.35;
    for (let dy = -Math.ceil(r + 2); dy <= r + 2; dy++) for (let dx = -Math.ceil(r + 2); dx <= r + 2; dx++) {
      const k = en(Math.floor(cx) + dx, Math.floor(cy) + dy), d = Math.hypot(dx, dy / ap) / r;
      if (d < 1) R[k] = tono - (dx + dy) / r * 0.22;
      else if (Math.hypot(dx - 1.2, (dy - 1.2) / ap) / r < 1) R[k] -= 0.3;
    }
  }
  // Briznas en matas: trazos cortos, claros en la punta y oscuros en el pie
  for (let m = 0; m < 420; m++) {
    const mx = az() * n, my = az() * n, vig = 0.5 + az() * 0.5;
    for (let b = 0; b < 16; b++) {
      const a = az() * 6.283, l = (5 + az() * 13) * vig, ox = mx + (az() - 0.5) * 12, oy = my + (az() - 0.5) * 12, cl = 0.12 + az() * 0.4;
      for (let t = 0; t < l; t++) G[en(Math.floor(ox + Math.cos(a) * t), Math.floor(oy + Math.sin(a) * t))] = -0.32 + (cl + 0.32) * t / l;
    }
  }
  const datos = new Uint8Array(n * n * 4);
  [R, G, B].forEach((c, i) => {
    let suma = 0; for (const v of c) suma += v;
    const med = suma / c.length;
    for (let k = 0; k < c.length; k++) datos[k * 4 + i] = Math.max(0, Math.min(255, 127.5 + (c[k] - med) * 200));
  });
  for (let k = 3; k < datos.length; k += 4) datos[k] = 255;
  const t = new THREE.DataTexture(datos, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** Fuerza de las sombras sobre la ortofoto: 1 con sol, menos con nubes, 0 de noche. */
export const U_SOMBRA_ORTO = { value: 1 };
const U_DETALLE = { value: null }, U_FUERZA_DETALLE = { value: 1 };
/** 0 apaga el detalle del suelo (calidad baja, GPU por software o ?sinDetalle). */
export function setDetalleSuelo(fuerza) { U_FUERZA_DETALLE.value = fuerza; }

/**
 * Inyecta el detalle del suelo de cerca y el recorte de cajas de hueco en el shader de un material de terreno
 * (necesario para pasos inferiores y bocas de túnel). `definitivo`: el color no pasa por el mapeo de tonos (postproceso.js).
 */
export function conHuecos(material, { definitivo = false, sombraPropia = false } = {}) {
  material.onBeforeCompile = (sh) => {
    U_DETALLE.value ??= crearTexDetalle();
    sh.uniforms.uDetalle = U_DETALLE;
    sh.uniforms.uFuerzaDetalle = U_FUERZA_DETALLE;
    sh.uniforms.uHuecos = U_HUECOS;
    sh.uniforms.uNHuecos = U_N_HUECOS;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosHueco;\nvarying vec2 vMetros;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvPosHueco = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvMetros = uv * ${TAM_BLOQUE}.0;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vPosHueco;
varying vec2 vMetros;
uniform sampler2D uDetalle;
uniform float uFuerzaDetalle;
uniform mat4 uHuecos[${MAX_HUECOS}];
uniform int uNHuecos;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  // Los periodos (4, 15 y 48 m) dividen los 480 m del bloque: no hay costuras entre bloques
  vec3 d1 = texture2D(uDetalle, vMetros / 4.0).rgb - 0.5;
  vec3 d2 = texture2D(uDetalle, vMetros.yx / 15.0).rgb - 0.5;
  float d3 = texture2D(uDetalle, vMetros / 48.0).b - 0.5;
  float dCam = distance(cameraPosition, vPosHueco);
  float k1 = 1.0 - smoothstep(10.0, 60.0, dCam), k2 = 1.0 - smoothstep(35.0, 130.0, dCam);
  vec3 c = diffuseColor.rgb;
  float cMax = max(c.r, max(c.g, c.b)), cMin = min(c.r, min(c.g, c.b));
  float hierba = smoothstep(-0.04, 0.05, (c.g - c.r) / (c.r + c.g + c.b + 0.01));
  float natural = mix(0.3, 1.0, smoothstep(0.08, 0.28, (cMax - cMin) / (cMax + 0.01)));
  float grano = mix(d1.r, d1.g, hierba) * 2.0 * k1 + mix(d2.r, d2.g, hierba) * 1.6 * k2 + d3 * 0.8 * k2;
  diffuseColor.rgb *= clamp(1.0 + grano * natural * uFuerzaDetalle, 0.3, 1.9);
}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for (int i = 0; i < ${MAX_HUECOS}; i++) {
  if (i >= uNHuecos) break;
  vec3 q = (uHuecos[i] * vec4(vPosHueco, 1.0)).xyz;
  if (abs(q.x) < 0.5 && abs(q.y) < 0.5 && abs(q.z) < 0.5) discard;
}`);
    if (sombraPropia) {     // la foto no se ilumina, pero sí la oscurecen las sombras de lo construido
      sh.uniforms.uSombraOrto = U_SOMBRA_ORTO;
      sh.uniforms.uFocosOrto = U.focosOrto;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define FOCOS_ORTO\nuniform float uSombraOrto;\nuniform float uFocosOrto;\nvec3 focosOrto = vec3(0.0);')
        .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <opaque_fragment>', `float sombraO = 1.0;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  sombraO = getShadowMask();
#endif
outgoingLight = diffuseColor.rgb * mix(vec3(1.0), mix(vec3(0.40, 0.45, 0.56), vec3(1.0), sombraO), uSombraOrto) + focosOrto * uFocosOrto;
#include <opaque_fragment>`);
    }
    if (definitivo) marcarShader(sh);
  };
  material.customProgramCacheKey = () => (sombraPropia ? 'huecos-terreno-foto-sombra' : definitivo ? 'huecos-terreno-foto' : 'huecos-terreno');
  return material;
}

export const TAM_BLOQUE = 480;
/** Luz que se aplica a la ortofoto (compartida por todos los bloques): blanco de día, más oscuro y cálido al amanecer, al atardecer, de noche o con mal tiempo. */
export const COLOR_ORTO = new THREE.Color(1, 1, 1);
const PASO_BLOQUE = 10;

const tonosTierra = ['#b79b70', '#aa8d63', '#c1a77e', '#9c8a5c', '#8b8f61'].map((c) => new THREE.Color(c));
const colRoca = new THREE.Color('#978c7a'), colMonte = new THREE.Color('#747b52'), colPinar = new THREE.Color('#556640');
const tmpCol = new THREE.Color();
export const hash2 = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

export function crearTerreno({
  escena, Eje3D, MdtCorredor, HashCotas, Ortofoto3D,
  W, UTMdeMundo, camara,
  matTerrenoTopo, matTerrenoRegional,
  PK_TERMINAL, VIADUCTOS_REALES,
  esGpuSoftware, getOrtofotoActiva, programarRepintadoPausa,
}) {
  const grupoTerrenoMalla = new THREE.Group();
  escena.add(grupoTerrenoMalla);
  const bloquesTerreno = new Map();
  const colaBloques = new Set();

  let pasosInfTerreno = [];
  let pasosSupTerreno = [];
  const HUECOS = [];
  let rayosXActivo = false;
  let lejano = null;
  let mallaRegional = null, bxRegPrev = -1e9, byRegPrev = -1e9;
  let bxObsActual = 0, byObsActual = 0;
  let genOrto = 0; // generación de la fuente de ortofoto; sube en cada reiniciarOrtofoto()

  // Semiancho de la explanada a cada lado del eje (cada 10 m de PK): 7,4 m en vía general, más donde hay apartados
  let explanada = null;
  function setPlataforma(lista) {
    if (!lista?.length) return;
    const n = Math.ceil((Eje3D.pkFin - Eje3D.pkIni) / 10) + 2;
    const crudo = [new Float32Array(n), new Float32Array(n)];
    for (const [pk, izq, der] of lista) {
      const i = Math.round((pk - Eje3D.pkIni) / 10);
      if (i < 0 || i >= n) continue;
      if (izq < 0) crudo[0][i] = 2.6 - izq;
      if (der > 0) crudo[1][i] = 2.6 + der;
    }
    // Transición suave de unos 30 m al empezar y acabar cada zona ancha
    explanada = crudo.map((c) => c.map((_, i) => {
      let v = 7.4;
      for (let k = -4; k <= 4; k++) { const w = c[i + k]; if (w > 7.4) v = Math.max(v, 7.4 + (w - 7.4) * Math.min(1, (5 - Math.abs(k)) / 4)); }
      return v;
    }));
  }
  function semianchoExplanada(q) {
    if (!explanada) return 7.4;
    const f = (q.pk - Eje3D.pkIni) / 10, i = Math.floor(f), a = explanada[q.of < 0 ? 0 : 1];
    if (i < 0 || i + 1 >= a.length) return 7.4;
    return a[i] + (a[i + 1] - a[i]) * (f - i);
  }

  function setPasosInfTerreno(pasos) { pasosInfTerreno = pasos; }
  // Pasos superiores: el MDT y los puntos de la cartografía toman la calzada del puente como suelo, y bajo el tablero
  // el terreno subía hasta él. Se guarda para cada paso su caja y el alcance de sus estribos.
  function setPasosSupTerreno(pasos) {
    pasosSupTerreno = pasos.map((ps) => {
      let E0 = Infinity, E1 = -Infinity, N0 = Infinity, N1 = -Infinity, ofMax = 0;
      for (const q of ps.p) {
        E0 = Math.min(E0, q[0]); E1 = Math.max(E1, q[0]); N0 = Math.min(N0, q[1]); N1 = Math.max(N1, q[1]);
        ofMax = Math.max(ofMax, Math.abs(q[4]));
      }
      const pad = alcanceLomo(ps.ancho);
      return { ps, E0: E0 - pad, E1: E1 + pad, N0: N0 - pad, N1: N1 + pad, ofMax };
    });
  }
  // El MDT de 5 m deja un lomo de unos 20 m a cada lado del tablero (medido en los 48 pasos), así que las cotas de
  // referencia se toman fuera de él.
  const alcanceLomo = (ancho) => ancho / 2 + 18;
  /**
   * Terreno sin el lomo del paso superior en (E, N), o null si no hay paso. Interpola a lo largo de la vía entre los dos
   * puntos que ya quedan fuera del lomo; hacia los estribos vuelve poco a poco al relieve, que ahí es su terraplén.
   */
  function terrenoBajoPaso(E, N, q) {
    for (const c of pasosSupTerreno) {
      if (E < c.E0 || E > c.E1 || N < c.N0 || N > c.N1) continue;
      let dMej = Infinity, p = null;
      for (const r of c.ps.p) { const d = Math.abs(r[4] - q.of); if (d < dMej) { dMej = d; p = r; } }
      if (dMej > 3) continue;
      const margen = c.ofMax - 4 - Math.abs(p[4]);
      if (margen <= 0) continue;
      const m = Eje3D.enPk(q.pk), s = (E - p[0]) * m.tx + (N - p[1]) * m.ty, R = alcanceLomo(p[3]), dT = Math.abs(s) - p[3] / 2 - 2.5;
      if (Math.abs(s) >= R) continue;
      const zA = cotaTerrenoUTM(E + m.tx * (R - s), N + m.ty * (R - s), true);
      const zB = cotaTerrenoUTM(E - m.tx * (R + s), N - m.ty * (R + s), true);
      const t = (s + R) / (2 * R), zNat = cotaTerrenoUTM(E, N, true);
      let z = Math.min(zNat, zB + (zA - zB) * t);
      if (dT <= 0) z = Math.min(z, p[2] - 3.2);
      const k = Math.max(Math.min(1, margen / 10), Math.min(1, Math.max(0, 1 - dT / 4)));
      return zNat + (z - zNat) * k;
    }
    return null;
  }
  function registrarHuecos(lista) { for (const h of lista) HUECOS.push(h); }

  function fondoPasoInferior(E, N, q) {
    for (const pi of pasosInfTerreno) {
      if (Math.abs(q.pk - pi.pk) > pi.ancho / 2 + 12) continue;
      const dE = E - pi.E, dN = N - pi.N;
      const sEje = dE * pi.ax + dN * pi.ay, lat = dE * pi.tx + dN * pi.ty;
      const hw = pi.ancho / 2;
      if (sEje >= -pi.finIzq - 2.0 && sEje <= pi.finDer + 2.0) {
        if (Math.abs(lat) <= hw + 0.35) return pi.suelo - 0.08;
      }
    }
    return null;
  }

  function bloqueTieneObraFina(E0, N0) {
    const E1 = E0 + TAM_BLOQUE, N1 = N0 + TAM_BLOQUE, pad = 28;
    for (const pi of pasosInfTerreno) {
      if (pi.E >= E0 - pad && pi.E <= E1 + pad && pi.N >= N0 - pad && pi.N <= N1 + pad) return true;
    }
    for (const c of pasosSupTerreno) {
      if (c.E1 >= E0 - pad && c.E0 <= E1 + pad && c.N1 >= N0 - pad && c.N0 <= N1 + pad) return true;
    }
    for (const g of pergolas?.lista || []) if (g.E1 >= E0 && g.E0 <= E1 && g.N1 >= N0 && g.N0 <= N1) return true;
    for (const t of Eje3D.tuneles) {
      for (const pkB of [t.pkIni, t.pkFin]) {
        const m = Eje3D.enPk(pkB);
        if (m.E >= E0 - pad && m.E <= E1 + pad && m.N >= N0 - pad && m.N <= N1 + pad) return true;
      }
    }
    return false;
  }

  const asientoViales = crearAsientoViales();
  let pergolas = null;
  function setPergolasTerreno(p) { pergolas = p.lista.length ? p : null; }
  function cotaTerrenoUTM(E, N, sinPasoSup = false) {
    const q = Eje3D.proyUTM(E, N), z = cotaSinPergolas(E, N, sinPasoSup, q);
    if (!pergolas) return z;
    const zp = pergolas.terreno(E, N, q, z);
    return zp > z ? asientoViales.asentar(E, N, zp) : zp;      // el terraplén de la autovía no tapa la carretera de al lado
  }
  function cotaSinPergolas(E, N, sinPasoSup, q) {
    // Bajo un paso superior, como bajo los viaductos: el terreno no sube al tablero. Sigue el talud que hay a ambos lados
    // del paso (a lo largo de la vía) y bajo la calzada queda al menos a 3,2 m (canto del tablero y holgura).
    if (!sinPasoSup && pasosSupTerreno.length && q.d > 7.4) {
      const z = terrenoBajoPaso(E, N, q);
      if (z !== null) return asientoViales.asentar(E, N, z);   // los caminos que pasan por debajo, a su cota
    }
    if (pasosInfTerreno.length) { const zF = fondoPasoInferior(E, N, q); if (zF !== null) return zF; }
    // Playa de vías de Alicante (PK y desplazamiento en el marco de la terminal): el terreno queda bajo el carril
    const qT = q.pk > PK_TERMINAL - 30 ? Eje3D.marcoTerminal.proyUTM(E, N) : null;
    if (qT && qT.pk > PK_TERMINAL && qT.pk < Eje3D.pkFin - 190 && qT.of > -82 && qT.of < 86) {
      const zM = MdtCorredor.cota(E, N);
      const zP = Math.min(zM !== null ? zM : q.Z, q.Z - 0.5);
      return Math.min(asientoViales.asentar(E, N, zP), q.Z - 0.5);
    }
    const mDxf = q.d < 210 ? HashCotas.interpolar(E, N) : null;
    const zMdt = MdtCorredor.cota(E, N);
    const zBasePaisaje = zMdt !== null ? zMdt : (q.Z - 0.56);
    const zMedida = mDxf ? mDxf.z * mDxf.confianza + zBasePaisaje * (1 - mDxf.confianza) : zBasePaisaje;
    const zNat = asientoViales.asentar(E, N, zMedida);

    if (q.enTunel) {
      const { pkIni, pkFin } = q.enTunel;
      const dBoca = Math.min(q.pk - pkIni, pkFin - q.pk);
      // Solo lo justo para tapar la bóveda (clave a 7,92 m): en los cuatro túneles el relieve real ya la cubre casi siempre.
      // Junto a las bocas, 9,65 m para que el terreno llegue a la boquilla.
      const cobMin = 9.65 - 1.05 * Math.min(1, Math.max(0, dBoca / 60));
      if (q.d >= 30) return zNat;
      const k = Math.max(0, (q.d - 13.5) / 16.5), s = k * k * (3 - 2 * k);
      const zCob = Math.max(zNat, q.Z + cobMin) * (1 - s) + zNat * s;
      // Una calle encima (la glorieta de Alicante, PK 485+3) manda sobre la cobertura, sin destapar la bóveda
      return Math.max(asientoViales.asentar(E, N, zCob), Math.min(zCob, q.Z + 8.2));
    }
    for (const t of Eje3D.tuneles) {
      const dFuera = q.pk < t.pkIni ? t.pkIni - q.pk : q.pk > t.pkFin ? q.pk - t.pkFin : 999;
      if (dFuera <= 48 && q.d < 11.5) {
        const k = Math.min(1, Math.max(0, (q.d - 7.8) / 3.7));
        const s = k * k * (3 - 2 * k);
        return (q.Z - 0.56) * (1 - s) + Math.max(zNat, q.Z + 2.6) * s;
      }
    }
    if (q.enViaducto) {
      const [va, vb] = q.enViaducto;
      const vr = VIADUCTOS_REALES.get(va);
      const fondo = vr ? vr.cotaFondo : 3.10;
      const dEst = Math.min(q.pk - va, vb - q.pk);
      if (dEst > 6) {
        // En viaducto el terreno queda por debajo del tablero (canto + gálibo inferior, adaptado al relieve real)
        const profMin = Math.min(16, fondo + 0.9 + Math.min(dEst, 80) * 0.12);
        const zHondonada = asientoViales.asentar(E, N, Math.min(zNat, q.Z - profMin), zMedida);
        if (q.d < 8.5) return zHondonada;
        if (q.d < 22) {
          const u = (q.d - 8.5) / 13.5, s = u * u * (3 - 2 * u);
          return zHondonada * (1 - s) + zNat * s;
        }
        return zNat;
      }
    }
    const sa = semianchoExplanada(q);
    if (q.d <= sa) return q.Z - 0.56;
    if (q.d < sa + 17) {
      const u = (q.d - sa) / 17.0, s = u * u * (3 - 2 * u);
      const zTalud = (q.Z - 0.56) * (1 - s) + zNat * s;
      // Una carretera al pie corta el talud de la vía; el borde de la explanada no se toca
      const zVial = asientoViales.asentar(E, N, zTalud, zMedida), kv = Math.min(1, (q.d - sa) / 2.5);
      return zTalud + (zVial - zTalud) * kv;
    }
    return zNat;
  }

  function actualizarMaterialBloque(entry) {
    if (!entry) return;
    if (getOrtofotoActiva() && entry.texOrto) {
      if (!entry.matOrto) {
        // La ortofoto ya trae la luz y las sombras del día del vuelo: se dibuja tal cual (sin volver a iluminarla ni
        // pasarla por el mapeo de tonos, que la blanqueaban) y solo se atenúa con la hora y el tiempo (COLOR_ORTO). Lo que sí se le añade es la sombra de las estructuras del modelo.
        entry.matOrto = conHuecos(new THREE.MeshLambertMaterial({
          map: entry.texOrto,
          side: THREE.DoubleSide,
          toneMapped: false,
        }), { definitivo: true, sombraPropia: true });
        entry.matOrto.color = COLOR_ORTO;
      }
      entry.matOrto.transparent = rayosXActivo;
      entry.matOrto.opacity = rayosXActivo ? 0.42 : 1;
      entry.matOrto.depthWrite = !rayosXActivo;
      entry.matOrto.needsUpdate = true;
      entry.mesh.material = entry.matOrto;
    } else {
      entry.mesh.material = matTerrenoTopo;
    }
  }

  function construirBloqueTerreno(bx, by, esCentral = true) {
    const clave = `${bx}|${by}`;
    const viejo = bloquesTerreno.get(clave);
    const texOrtoPrevia = viejo?.texOrto || null;
    const matOrtoPrevia = viejo?.matOrto || null;
    if (viejo) {
      grupoTerrenoMalla.remove(viejo.mesh);
      viejo.mesh.geometry.dispose();
    }

    const E0 = bx * TAM_BLOQUE, N0 = by * TAM_BLOQUE;
    const fino = MdtCorredor.tieneFina(bx, by) && Boolean(esCentral);
    const obraFina = Boolean(esCentral) && bloqueTieneObraFina(E0, N0);
    const PASO = obraFina ? 2 : fino ? 5 : PASO_BLOQUE;
    const nx = TAM_BLOQUE / PASO + 1, ny = nx;
    const Z = new Float32Array(nx * ny);
    let zSuma = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const zv = cotaTerrenoUTM(E0 + i * PASO, N0 + j * PASO);
      Z[j * nx + i] = zv; zSuma += zv;
    }
    const anclaE = E0 + TAM_BLOQUE * 0.5, anclaN = N0 + TAM_BLOQUE * 0.5, anclaZ = zSuma / (nx * ny);
    const pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), col = new Float32Array(nx * ny * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, E = E0 + i * PASO, N = N0 + j * PASO, z = Z[k];
      pos[k * 3] = E - anclaE; pos[k * 3 + 1] = z - anclaZ; pos[k * 3 + 2] = -(N - anclaN);
      uv[k * 2] = i / (nx - 1);
      uv[k * 2 + 1] = j / (ny - 1);
      const gx = (Z[j * nx + Math.min(nx - 1, i + 1)] - Z[j * nx + Math.max(0, i - 1)]) / (2 * PASO);
      const gy = (Z[Math.min(ny - 1, j + 1) * nx + i] - Z[Math.max(0, j - 1) * nx + i]) / (2 * PASO);
      const pend = Math.hypot(gx, gy);
      const r = (Math.sin(E * 0.025) + Math.sin(N * 0.031 + 1) + Math.sin((E + N) * 0.017 + 2)) / 6 + 0.5;
      const parc = hash2(Math.floor((E + 0.4 * N) / 85), Math.floor((N - 0.3 * E) / 70));
      tmpCol.copy(tonosTierra[Math.min(4, Math.floor((r * 0.5 + parc * 0.5) * 5))]);
      if (pend > 0.28) tmpCol.lerp(colRoca, Math.min(1, (pend - 0.28) / 0.42));
      else if (r > 0.56) tmpCol.lerp(colMonte, 0.34);
      if (z > 520 && pend > 0.1 && pend < 0.48) tmpCol.lerp(colPinar, 0.32);
      tmpCol.multiplyScalar(1 - Math.min(0.28, pend * 0.35));
      col[k * 3] = tmpCol.r; col[k * 3 + 1] = tmpCol.g; col[k * 3 + 2] = tmpCol.b;
    }
    const idx = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matTerrenoTopo);
    mesh.receiveShadow = true;
    mesh.position.copy(W(anclaE, anclaN, anclaZ));
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData = {
      capa: 'Terreno',
      origen: { clase: 'fuente', fuente: fino ? 'MDT05 LiDAR PNOA (IGN, CC BY 4.0); en Alicante, MDT LiDAR 1 m 2016 del ICV (Generalitat Valenciana, CC BY 4.0) a 2 m; y cartografía 3D de Adif junto a la vía' : 'MDT25 LiDAR PNOA (IGN, CC BY 4.0) y cartografía 3D de Adif junto a la vía' },
      nombre: fino ? 'Terreno real PNOA-LiDAR 5 m + Adif' : 'Terreno real PNOA-LiDAR + Adif',
      info: fino
        ? 'Superficie combinada de la cartografía 3D de Adif junto a la vía y el MDT05 LiDAR (malla de 5 m) + ortofoto PNOA del Instituto Geográfico Nacional (CC BY 4.0).'
        : 'Superficie combinada de la cartografía 3D de Adif junto a la vía y el MDT25 LiDAR + ortofoto PNOA del Instituto Geográfico Nacional (CC BY 4.0).',
    };
    grupoTerrenoMalla.add(mesh);

    const zoomBase = esCentral === 2 && !esGpuSoftware ? 18 : esCentral ? 17 : 16;
    const zoomDeseado = fino && esCentral && !esGpuSoftware ? zoomBase + 1 : zoomBase;

    // La entrada nueva hereda la descarga en vuelo del bloque viejo (su .then la resuelve
    // sobre bloquesTerreno.get(clave)), para no pedir dos veces la misma ortofoto.
    const entry = {
      bx, by, anclaE, anclaN, anclaZ, mesh, fino, texOrto: texOrtoPrevia, matOrto: matOrtoPrevia,
      zoomOrto: viejo?.zoomOrto || 0, cargandoOrto: viejo?.cargandoOrto || false, zoomOrtoDeseado: zoomDeseado,
    };
    bloquesTerreno.set(clave, entry);
    actualizarMaterialBloque(entry);

    if (getOrtofotoActiva() && entry.zoomOrto < zoomDeseado && !entry.cargandoOrto) {
      entry.cargandoOrto = true;
      const gen = genOrto;
      // Respuesta de una fuente anterior (reiniciarOrtofoto la saltó): se vuelve a pedir.
      const reencolarSiObsoleta = () => {
        if (gen === genOrto) return false;
        if (getOrtofotoActiva()) colaBloques.add(clave);
        return true;
      };
      Ortofoto3D.generarTexturaBloque(E0, N0, TAM_BLOQUE, zoomDeseado, () => bloquesTerreno.has(clave)).then((tex) => {
        const act = bloquesTerreno.get(clave);
        if (!act) { if (tex) tex.dispose(); return; }
        act.cargandoOrto = false;
        if (reencolarSiObsoleta()) { if (tex) tex.dispose(); return; }
        if (!tex) return;
        if (act.texOrto) act.texOrto.dispose();
        act.texOrto = tex;
        act.zoomOrto = zoomDeseado;
        if (act.matOrto) { act.matOrto.map = tex; act.matOrto.needsUpdate = true; }
        actualizarMaterialBloque(act);
        programarRepintadoPausa();
        // Si mientras volaba el bloque pasó a querer más zoom (se reconstruyó más cerca), se vuelve a pedir.
        if (act.zoomOrtoDeseado > act.zoomOrto && getOrtofotoActiva()) colaBloques.add(clave);
      }).catch((err) => {
        console.warn('Ortofoto del bloque', clave, err);
        const act = bloquesTerreno.get(clave);
        if (!act) return;
        act.cargandoOrto = false;
        reencolarSiObsoleta();
      });
    }
  }

  function colorSinFoto(c, z, pend) {
    c.set('#a89371');
    if (pend > 0.16) c.lerp(colMonte, Math.min(0.68, (pend - 0.16) * 2.1));
    if (pend > 0.34) c.lerp(colRoca, Math.min(0.75, (pend - 0.34) * 2.2));
    if (z > 760) c.lerp(colPinar, Math.min(0.45, (z - 760) / 500));
  }
  /** Paisaje lejano real; mientras carga, o si falta, queda la malla regional de color liso. */
  function setPaisajeLejano(crear) {
    lejano = crear({ cotaFina: MdtCorredor.cota, tenir: colorSinFoto, matSinFoto: matTerrenoRegional, alCambiar: () => {
      if (mallaRegional) { escena.remove(mallaRegional.mesh); mallaRegional.mesh.geometry.dispose(); mallaRegional = null; }
      programarRepintadoPausa();
    } });
    lejano.setFoto(getOrtofotoActiva());
    lejano.setVisible(!rayosXActivo);
    if (bxRegPrev > -1e8) { const b = [bxRegPrev, byRegPrev]; bxRegPrev = -1e9; actualizarMallaRegional(...b); }
  }

  function actualizarMallaRegional(bx0, by0) {
    if (lejano) {
      if (bx0 !== bxRegPrev || by0 !== byRegPrev) {
        bxRegPrev = bx0; byRegPrev = by0;
        lejano.actualizar((bx0 - 2) * TAM_BLOQUE, (by0 - 2) * TAM_BLOQUE, (bx0 + 3) * TAM_BLOQUE, (by0 + 3) * TAM_BLOQUE);
      }
      return;
    }
    if (bx0 === bxRegPrev && by0 === byRegPrev && mallaRegional) return;
    bxRegPrev = bx0; byRegPrev = by0;
    const PASO_P = 300, R_N = 34;
    const covMinE = (bx0 - 2) * TAM_BLOQUE, covMaxE = (bx0 + 3) * TAM_BLOQUE;
    const covMinN = (by0 - 2) * TAM_BLOQUE, covMaxN = (by0 + 3) * TAM_BLOQUE;
    const eBase = Math.round(((covMinE + covMaxE) * 0.5) / PASO_P) * PASO_P;
    const nBase = Math.round(((covMinN + covMaxN) * 0.5) / PASO_P) * PASO_P;
    const nx = R_N * 2 + 1, ny = nx;
    const Z = new Float32Array(nx * ny);
    let zSum = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const E = eBase + (i - R_N) * PASO_P, N = nBase + (j - R_N) * PASO_P;
      let z = MdtCorredor.cota(E, N);
      if (z === null) z = Eje3D.proyUTM(E, N).Z - 8;
      const penE = Math.min(E - (covMinE - 40), (covMaxE + 40) - E);
      const penN = Math.min(N - (covMinN - 40), (covMaxN + 40) - N);
      const pen = Math.min(penE, penN);
      if (pen > 0) {
        const t = Math.min(1, pen / 480);
        z -= 12 * t * t;
      }
      Z[j * nx + i] = z; zSum += z;
    }
    const anclaZ = zSum / (nx * ny);
    const pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, E = eBase + (i - R_N) * PASO_P, N = nBase + (j - R_N) * PASO_P, z = Z[k];
      pos[k * 3] = E - eBase; pos[k * 3 + 1] = z - anclaZ; pos[k * 3 + 2] = -(N - nBase);
      const gx = (Z[j * nx + Math.min(nx - 1, i + 1)] - Z[j * nx + Math.max(0, i - 1)]) / (2 * PASO_P);
      const gy = (Z[Math.min(ny - 1, j + 1) * nx + i] - Z[Math.max(0, j - 1) * nx + i]) / (2 * PASO_P);
      const pend = Math.hypot(gx, gy);
      colorSinFoto(tmpCol, z, pend);
      col[k * 3] = tmpCol.r; col[k * 3 + 1] = tmpCol.g; col[k * 3 + 2] = tmpCol.b;
    }
    const idx = [];
    const hMinE = covMinE + 560, hMaxE = covMaxE - 560;
    const hMinN = covMinN + 560, hMaxN = covMaxN - 560;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const Em = eBase + (i + 0.5 - R_N) * PASO_P, Nm = nBase + (j + 0.5 - R_N) * PASO_P;
      if (Em > hMinE && Em < hMaxE && Nm > hMinN && Nm < hMaxN) continue;
      const a = j * nx + i;
      idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (mallaRegional) { escena.remove(mallaRegional.mesh); mallaRegional.mesh.geometry.dispose(); }
    const mesh = new THREE.Mesh(g, matTerrenoRegional);
    mesh.position.copy(W(eBase, nBase, anclaZ));
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.visible = !rayosXActivo;
    escena.add(mesh);
    mallaRegional = { anclaE: eBase, anclaN: nBase, anclaZ, mesh };
  }

  function invalidarTerrenoEnCaja(minE, minN, maxE, maxN) {
    const bxA = Math.floor((minE - 120) / TAM_BLOQUE), bxB = Math.floor((maxE + 120) / TAM_BLOQUE);
    const byA = Math.floor((minN - 120) / TAM_BLOQUE), byB = Math.floor((maxN + 120) / TAM_BLOQUE);
    for (let bx = bxA; bx <= bxB; bx++) for (let by = byA; by <= byB; by++) {
      const k = `${bx}|${by}`;
      if (bloquesTerreno.has(k)) colaBloques.add(k);
    }
  }

  function actualizarVentanaTerreno(centroE, centroN) {
    const bx0 = Math.floor(centroE / TAM_BLOQUE), by0 = Math.floor(centroN / TAM_BLOQUE);
    bxObsActual = bx0; byObsActual = by0;
    const R = 2;
    const orto = getOrtofotoActiva();
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
      const k = `${bx0 + dx}|${by0 + dy}`;
      const b = bloquesTerreno.get(k);
      if (!b) colaBloques.add(k);
      else if (orto && Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && b.zoomOrto < 17 && !b.cargandoOrto) {
        colaBloques.add(k);
      } else if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && !b.fino && MdtCorredor.tieneFina(b.bx, b.by)) {
        colaBloques.add(k);
      }
    }
    for (const [k, b] of bloquesTerreno) {
      if (Math.abs(b.bx - bx0) > R + 1 || Math.abs(b.by - by0) > R + 1) {
        grupoTerrenoMalla.remove(b.mesh);
        b.mesh.geometry.dispose();
        if (b.texOrto) b.texOrto.dispose();
        if (b.matOrto) b.matOrto.dispose();
        bloquesTerreno.delete(k);
        colaBloques.delete(k);
      }
    }
    MdtCorredor.asegurarEntorno(centroE, centroN, (minE, minN, maxE, maxN) => invalidarTerrenoEnCaja(minE, minN, maxE, maxN));
    actualizarMallaRegional(bx0, by0);
  }

  const mTmpHueco = new THREE.Matrix4(), vXH = new THREE.Vector3(), vYH = new THREE.Vector3(0, 1, 0), vZH = new THREE.Vector3();
  const vXHs = new THREE.Vector3(), vYHs = new THREE.Vector3(), vZHs = new THREE.Vector3();
  function actualizarHuecos() {
    const camU = UTMdeMundo(camara.position);
    const cerca = HUECOS
      .map((h) => ({ h, d: Math.hypot(h.E - camU.E, h.N - camU.N) }))
      .filter((x) => x.d < 2500)
      .sort((a, b) => a.d - b.d)
      .slice(0, MAX_HUECOS);
    cerca.forEach(({ h }, i) => {
      vXH.set(h.ax, 0, -h.ay).normalize();
      vZH.crossVectors(vXH, vYH).normalize();
      const c = W(h.E, h.N, (h.z0 + h.z1) / 2);
      vXHs.copy(vXH).multiplyScalar(h.largo);
      vYHs.copy(vYH).multiplyScalar(h.z1 - h.z0);
      vZHs.copy(vZH).multiplyScalar(h.ancho);
      mTmpHueco.makeBasis(vXHs, vYHs, vZHs);
      mTmpHueco.setPosition(c);
      U_HUECOS.value[i].copy(mTmpHueco).invert();
    });
    U_N_HUECOS.value = cerca.length;
  }

  function procesarColaTerreno(soloCercanos = false) {
    if (!colaBloques.size) return;
    for (const k of [...colaBloques]) {
      const [bx, by] = k.split('|').map(Number);
      const dMax = Math.max(Math.abs(bx - bxObsActual), Math.abs(by - byObsActual));
      if (soloCercanos && dMax > 1) continue;
      colaBloques.delete(k);
      construirBloqueTerreno(bx, by, dMax === 0 ? 2 : dMax <= 1 ? 1 : 0);
    }
  }

  function procesarUnBloque() {
    if (!colaBloques.size) return;
    const k = colaBloques.values().next().value;
    colaBloques.delete(k);
    const [bx, by] = k.split('|').map(Number);
    const dMax = Math.max(Math.abs(bx - bxObsActual), Math.abs(by - byObsActual));
    construirBloqueTerreno(bx, by, dMax === 0 ? 2 : dMax <= 1 ? 1 : 0);
  }

  function reubicarTerreno() {
    for (const b of bloquesTerreno.values()) {
      b.mesh.position.copy(W(b.anclaE, b.anclaN, b.anclaZ));
      b.mesh.updateMatrix();
    }
    lejano?.reubicar();
    if (mallaRegional) {
      mallaRegional.mesh.position.copy(W(mallaRegional.anclaE, mallaRegional.anclaN, mallaRegional.anclaZ));
      mallaRegional.mesh.updateMatrix();
    }
  }

  function setRayosX(activo) {
    rayosXActivo = activo;
    matTerrenoTopo.transparent = rayosXActivo;
    matTerrenoTopo.opacity = rayosXActivo ? 0.34 : 1;
    matTerrenoTopo.depthWrite = !rayosXActivo;
    matTerrenoTopo.needsUpdate = true;
    if (mallaRegional) mallaRegional.mesh.visible = !rayosXActivo;
    lejano?.setVisible(!rayosXActivo);
    for (const b of bloquesTerreno.values()) actualizarMaterialBloque(b);
  }

  function reiniciarOrtofoto() {
    const orto = getOrtofotoActiva();
    genOrto++;
    lejano?.setFoto(orto);
    // Los bloques con descarga en vuelo no se encolan aquí: al llegar, su respuesta (ya obsoleta)
    // se descarta y el propio bloque se vuelve a encolar, sin duplicar descargas.
    for (const [k, b] of bloquesTerreno) {
      if (b.texOrto) { b.texOrto.dispose(); b.texOrto = null; }
      if (b.matOrto) { b.matOrto.dispose(); b.matOrto = null; }
      b.zoomOrto = 0;
      actualizarMaterialBloque(b);
      if (orto && !b.cargandoOrto) colaBloques.add(k);
    }
  }

  return {
    grupoTerrenoMalla,
    bloquesTerreno,
    setPasosInfTerreno,
    setPasosSupTerreno,
    registrarHuecos,
    cotaTerrenoUTM, asientoViales, setPergolasTerreno, setPlataforma,
    actualizarVentanaTerreno,
    invalidarTerrenoEnCaja,
    actualizarHuecos,
    procesarColaTerreno,
    procesarUnBloque,
    reubicarTerreno,
    setRayosX,
    reiniciarOrtofoto,
    setPaisajeLejano,
    /** Todo lo que se ve del terreno tiene ya su foto (para las capturas de comprobación). */
    terrenoListo: () => (!lejano || lejano.listo()) && !colaBloques.size && ![...bloquesTerreno.values()].some((b) => b.cargandoOrto),
  };
}
