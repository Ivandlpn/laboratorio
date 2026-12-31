import * as THREE from 'three';
import { U } from './cine.js';

// Materiales con textura fotográfica (Poly Haven, CC0; scripts/importar-texturas-cc0.py) sobre la geometría que ya hay.
// La textura no usa las UV: se proyecta en metros según el eje dominante de cada cara, en coordenadas de la tesela (fijas
// aunque se mueva el origen flotante). Da grano, relieve y manchas; el color de cada elemento sigue siendo el suyo, porque
// la foto se divide por su color medio. Es aspecto, no cartografía: todo lo que pone este módulo es supuesto.
const RUTA = './comun/texturas/pbr/';
const U_RELIEVE = { value: 1 };
const U_NOCHE = { value: 0 };
/** 0 quita el relieve (calidad baja). */
export function setRelieveMundo(v) { U_RELIEVE.value = v; }
/** 1 enciende parte de las ventanas de las fachadas. */
export function setNocheFachadas(v) { U_NOCHE.value = v; }

const GLSL_COMUN = `
varying vec3 vPosM;
varying vec2 vUvM;
uniform sampler2D uTexColor;
uniform sampler2D uTexRelieve;
uniform vec3 uMedia;
uniform vec4 uPar;       // 1/lado (m), fuerza del color, fuerza del relieve, rugosidad media
uniform float uContraste;
uniform float uListo;
uniform float uRelieveG;
uniform float uNoche;
uniform float uFase2, uDesgaste, uDesgMat, uMojado;
#ifdef M_DESGASTE
  #define LISTO (uListo * uFase2)      // los metales no llevaban textura antes de la fase 2: al apagarla vuelven a ser lisos
#else
  #define LISTO uListo
#endif
float azarM(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ruidoM(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azarM(i), azarM(i + vec2(1.0, 0.0)), f.x), mix(azarM(i + vec2(0.0, 1.0)), azarM(i + vec2(1.0, 1.0)), f.x), f.y);
}
#ifdef M_FACHADA
varying vec3 vEdif;      // semilla, tipo (0 liso, 1 viviendas, 2 nave), alto de la planta en m
vec3 tonoFachada(float s) {     // tonos de la zona, algo oscuros: con esta exposición el blanco se quema
  float k = fract(s * 7.31);
  if (k < 0.34) return vec3(0.74, 0.70, 0.62);
  if (k < 0.52) return vec3(0.66, 0.56, 0.41);
  if (k < 0.66) return vec3(0.58, 0.44, 0.31);
  if (k < 0.80) return vec3(0.52, 0.51, 0.48);
  if (k < 0.92) return vec3(0.36, 0.20, 0.135);
  return vec3(0.60, 0.41, 0.33);
}
#endif`;

const GLSL_COLOR = `
vec3 nGeoM = abs(normalize(cross(dFdx(vPosM), dFdy(vPosM))));
#ifdef M_UV
  vec2 uvM = vUvM * uPar.x;
#else
  vec2 uvM = (nGeoM.y * 1.1 >= max(nGeoM.x, nGeoM.z) ? vPosM.xz : (nGeoM.x > nGeoM.z ? vPosM.zy : vPosM.xy)) * uPar.x;
#endif
bool verticalM = nGeoM.y < 0.5;
float huecoM = 0.0;      // 1 en el vidrio de una ventana
float luzM = 0.0;
float oxM = 0.0;         // óxido
float mojM = 0.0, charcoM = 0.0;   // agua que empapa y agua que se queda encima
{
  vec3 detM = pow(texture2D(uTexColor, uvM).rgb / uMedia, vec3(uContraste));
  float granM = dot(texture2D(uTexColor, uvM * 0.117 + 0.37).rgb / uMedia, vec3(0.3333));
  vec3 fM = mix(vec3(1.0), detM, uPar.y) * mix(1.0, granM, 0.45 * uPar.y);
#ifdef M_CHORRETONES
  if (verticalM) {       // churretes de agua: finos en horizontal y largos en vertical
    vec2 h = vec2(uvM.x / uPar.x, uvM.y / uPar.x);
    float ch = ruidoM(vec2(h.x * 2.6, h.y * 0.10)) * 0.65 + ruidoM(vec2(h.x * 9.0, h.y * 0.22)) * 0.35;
    float nit = 1.0 - smoothstep(0.15, 0.5, fwidth(h.x) * 2.6);
    fM *= 1.0 - 0.17 * smoothstep(0.5, 0.85, ch) * nit;
  }
#endif
#ifdef M_OXIDO
  // Polvo de óxido de las ruedas junto a cada carril (uv.x: 0..1 en los 3,4 m de la banqueta)
  float dC = abs(abs(vUvM.x - 0.5) - 0.215);
  float ox = (1.0 - smoothstep(0.02, 0.15, dC)) * (0.55 + 0.45 * granM);
  fM *= mix(vec3(1.0), vec3(1.04, 0.80, 0.62), ox * 0.6);
#endif
#ifdef M_DESGASTE
  {
    // Suciedad y óxido (supuesto: aspecto, no estado medido): manchas donde se rompe la pintura y chorretones que bajan de ellas
    vec2 mD = uvM / uPar.x;
    float cercaD = 1.0 - smoothstep(0.02, 0.12, fwidth(mD.x) + fwidth(mD.y));
    float mancha = ruidoM(mD * 1.9 + 11.0) * 0.5 + ruidoM(mD * 6.3) * 0.3 + ruidoM(mD * 23.0) * 0.2;
    float ch = verticalM ? ruidoM(vec2(mD.x * 21.0, mD.y * 0.55)) * 0.6 + ruidoM(vec2(mD.x * 57.0, mD.y * 1.3)) * 0.4 : 0.0;
    oxM = (smoothstep(0.66, 0.80, mancha) * 0.9 + smoothstep(0.62, 0.86, ch) * smoothstep(0.40, 0.62, mancha) * 0.5) * mix(0.35, 1.0, cercaD);
    oxM = clamp(oxM * uDesgaste * uDesgMat, 0.0, 0.9);
    vec3 oxido = mix(vec3(0.17, 0.062, 0.025), vec3(0.34, 0.15, 0.062), ruidoM(mD * 31.0));
    float mugre = (verticalM ? 0.18 : 0.30) * smoothstep(0.35, 0.8, ruidoM(mD * 0.8 + 3.0) * 0.6 + ch * 0.4) * uDesgaste;
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - mugre), oxido, oxM);
  }
#endif
#ifdef M_FACHADA
  if (vEdif.y > 0.5) {
    if (verticalM) {
      diffuseColor.rgb = vEdif.y < 1.5 ? tonoFachada(vEdif.x) * 0.66 : mix(vec3(0.42, 0.43, 0.425), vec3(0.44, 0.40, 0.33), step(0.5, fract(vEdif.x * 3.7)));
      vec2 cel = floor(vUvM), q = fract(vUvM), aa = fwidth(vUvM) + 1e-5;
      float id = azarM(cel + vEdif.x * 91.0), nit = 1.0 - smoothstep(0.25, 0.7, max(aa.x, aa.y));
      if (vEdif.y < 1.5) {
        float baja = step(cel.y, 0.5);
        bool balcon = fract(vEdif.x * 13.7) > 0.55 && baja < 0.5;
        vec2 yM = (balcon ? vec2(0.12, 2.25) : vec2(1.0, 2.25)) / vEdif.z;      // antepecho y dintel en metros
        vec2 mn = vec2(balcon ? 0.25 : 0.30, yM.x), mx = vec2(1.0 - mn.x, min(yM.y, 0.88));
        vec2 b = smoothstep(mn - aa, mn + aa, q) * (1.0 - smoothstep(mx - aa, mx + aa, q));
        vec2 mr = vec2(0.035, 0.03), bm = smoothstep(mn - mr - aa, mn - mr + aa, q) * (1.0 - smoothstep(mx + mr - aa, mx + mr + aa, q));
        float vano = b.x * b.y, marco = bm.x * bm.y - vano;
        float media = (mx.x - mn.x) * (mx.y - mn.y);
        vano = mix(media, vano, nit); marco = marco * nit;
        float persiana = step(mix(mx.y, mn.y, step(0.35, id) * fract(id * 17.0)), q.y);
        vec3 cVano = mix(vec3(0.035, 0.045, 0.055), vec3(0.42, 0.40, 0.36), mix(0.35, persiana, nit));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.18, marco);
        // Forjado: línea fina entre plantas
        diffuseColor.rgb *= 1.0 - 0.13 * nit * (1.0 - smoothstep(0.02, 0.02 + aa.y * 2.0, q.y)) * step(0.5, cel.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, cVano, vano);
        fM = mix(fM, vec3(1.0), vano);
        huecoM = vano * (1.0 - mix(0.35, persiana, nit));
        luzM = huecoM * step(0.66, fract(id * 5.3));
      } else {
        // Nave: chapa grecada cada 25 cm
        float g = vUvM.x * 3.0 * 4.0, an = fwidth(g);
        diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.3, 0.9, an)) * smoothstep(0.55, 0.75, abs(fract(g) * 2.0 - 1.0));
      }
      // Zócalo sucio de salpicaduras
      diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.35, vUvM.y));
    } else {
      // Azotea: grava, rasillón o lámina clara
      float k = fract(vEdif.x * 5.17);
      diffuseColor.rgb = k < 0.45 ? vec3(0.27, 0.253, 0.226) : (k < 0.75 ? vec3(0.29, 0.176, 0.125) : vec3(0.36, 0.353, 0.332));
    }
  }
#endif
  diffuseColor.rgb *= mix(vec3(1.0), clamp(fM, 0.0, 3.0), LISTO);
  if (uMojado > 0.0) {
    mojM = uMojado * (verticalM ? 0.45 + 0.4 * ruidoM(vec2(uvM.x / uPar.x * 1.7, uvM.y / uPar.x * 0.2)) : 0.9);
#ifdef M_CHARCOS
    if (!verticalM) charcoM = uMojado * smoothstep(0.56, 0.66, ruidoM(vPosM.xz * 0.23) * 0.55 + ruidoM(vPosM.xz * 0.9) * 0.3 + ruidoM(vPosM.xz * 4.0) * 0.15);
#endif
#ifndef M_DESGASTE
    diffuseColor.rgb *= mix(1.0, 0.55, max(mojM, charcoM));   // el poro lleno de agua oscurece
#endif
  }
#ifdef M_FACHADA
  diffuseColor.rgb *= 1.0 - 0.6 * uNoche;   // el entorno no se atenúa de noche: sin esto la ciudad brillaba
#endif
}`;

const GLSL_RUGOSIDAD = `
vec3 relM = texture2D(uTexRelieve, uvM).rgb;
roughnessFactor = clamp(roughnessFactor * mix(1.0, relM.b / uPar.w, 0.7 * LISTO), 0.05, 1.0);
#ifdef M_FACHADA
roughnessFactor = mix(roughnessFactor, 0.12, huecoM);
#endif
roughnessFactor = mix(roughnessFactor, 0.88, oxM);
roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.46), mojM);
roughnessFactor = mix(roughnessFactor, 0.05, charcoM);`;

const GLSL_NORMAL = `
if (uRelieveG > 0.0) {
  vec3 q0M = dFdx(-vViewPosition), q1M = dFdy(-vViewPosition);
  vec2 s0M = dFdx(uvM), s1M = dFdy(uvM);
  vec3 p1M = cross(q1M, normal), p0M = cross(normal, q0M);
  vec3 tM = p1M * s0M.x + p0M * s1M.x, bM = p1M * s0M.y + p0M * s1M.y;
  float dM = max(dot(tM, tM), dot(bM, bM));
  if (dM > 0.0) {
    vec2 xyM = (relM.xy * 2.0 - 1.0) * uPar.z * LISTO * uRelieveG * faceDirection * inversesqrt(dM);
#ifdef M_FACHADA
    xyM *= 1.0 - huecoM;
#endif
    xyM *= 1.0 - 0.92 * charcoM;
    vec3 nLisa = normal;
    normal = normalize(normal + tM * xyM.x + bM * xyM.y);
#if NUM_DIR_LIGHTS > 0
    // Una cara de espaldas al sol no se ilumina por su relieve (saldría el moteado del mapa de sombras)
    vec3 lM = directionalLights[0].direction;
    float haciaSol = dot(normal, lM);
    if (dot(nLisa, lM) <= 0.02 && haciaSol > 0.0) normal = normalize(normal - lM * haciaSol);
#endif
  }
}`;

export async function cargarTexturasMundo({ anisotropia = 8, desactivado = false } = {}) {
  let indice = null;
  if (!desactivado) indice = await fetch(RUTA + 'indice.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const cargador = new THREE.TextureLoader();
  const juegos = new Map();
  const vacia = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  vacia.needsUpdate = true;

  /**
   * Metal pintado o galvanizado, generado aquí (no hay foto): color casi neutro con aguas, normales de la piel de naranja y los
   * golpes, y rugosidad en el azul. 256 px que cubren 1,2 m, sin costura.
   */
  function generarMetal() {
    const N = 256, h = new Float32Array(N * N), v = new Float32Array(N * N);
    const azar = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
    const ruido = (x, y, f, s) => {
      const X = x * f / N, Y = y * f / N, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
      const g = (p, q) => azar((p + f) % f, (q + f) % f, s);
      return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w;
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      v[y * N + x] = ruido(x, y, 5, 1) * 0.5 + ruido(x, y, 13, 2) * 0.3 + ruido(x, y, 41, 3) * 0.2;
      h[y * N + x] = ruido(x, y, 9, 4) * 1.6 + ruido(x, y, 90, 5) * 0.35 - Math.max(0, ruido(x, y, 24, 6) - 0.86) * 9;
    }
    const col = new Uint8Array(N * N * 4), rel = new Uint8Array(N * N * 4);
    let mc = 0, mr = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], l = Math.hypot(dx, dy, 2.4);
      const c = 150 + 60 * (v[k] - 0.5), r = 105 + 150 * (v[(k + 9973) % (N * N)] - 0.45);
      col.set([c, c, c, 255], k * 4); rel.set([(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, Math.max(30, Math.min(230, r)), 255], k * 4);
      mc += ((c / 255 + 0.055) / 1.055) ** 2.4; mr += r / 255;
    }
    const tex = (d, srgb) => {
      const t = new THREE.DataTexture(d, N, N);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true; t.anisotropy = anisotropia; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    };
    mc /= N * N; mr /= N * N;
    return { d: { lado: 1.2, media: [mc, mc, mc], rugosidad: mr }, color: { value: tex(col, true) }, relieve: { value: tex(rel, false) }, listo: { value: 1 } };
  }

  // Cada juego se pide la primera vez que un material lo usa; mientras llega, el material se ve con su color liso
  function juego(nombre) {
    if (juegos.has(nombre)) return juegos.get(nombre);
    if (nombre === 'metal') { juegos.set(nombre, generarMetal()); return juegos.get(nombre); }
    const d = indice.juegos[nombre];
    const j = { d, color: { value: vacia }, relieve: { value: vacia }, listo: { value: 0 } };
    juegos.set(nombre, j);
    const pedir = (sufijo, srgb) => cargador.loadAsync(`${RUTA}${nombre}-${sufijo}.webp`).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = anisotropia;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    Promise.all([pedir('color', true), pedir('relieve', false)]).then(([c, r]) => {
      j.color.value = c; j.relieve.value = r; j.listo.value = 1;
    }).catch((err) => console.warn('Textura de material no disponible:', nombre, err?.message || err));
    return j;
  }

  /**
   * Pone textura a un MeshStandardMaterial.
   * lado: metros que cubre la foto (por defecto, los reales) · color / relieve: fuerza · base: color propio en vez del que tenía
   * desgaste: 0-1, óxido y chorretones (metales) · charcos: con lluvia se forman charcos en lo horizontal
   * uv: usa las UV de la malla (en metros) · contraste: exagera el grano · oxido, chorretones, fachada: efectos (ver el shader)
   */
  function texturizar(material, nombre, op = {}) {
    if (!indice || (nombre !== 'metal' && !indice.juegos?.[nombre])) return material;
    const j = juego(nombre);
    const { color = 1, relieve = 1, lado = j.d.lado, base = null, uv = false, oxido = false, chorretones = false, fachada = false, contraste = 1, desgaste = 0, charcos = false } = op;
    material.bumpMap = null;
    if (base) { material.map = null; material.color.set(base); }
    const marcas = [uv && 'M_UV', oxido && 'M_OXIDO', chorretones && 'M_CHORRETONES', fachada && 'M_FACHADA', charcos && 'M_CHARCOS', desgaste && 'M_DESGASTE'].filter(Boolean);
    const defs = marcas.map((m) => `#define ${m}\n`).join('');
    const media = { value: new THREE.Vector3(...j.d.media) }, par = { value: new THREE.Vector4(1 / lado, color, relieve, j.d.rugosidad) };
    material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, {
        uTexColor: j.color, uTexRelieve: j.relieve, uListo: j.listo, uMedia: media, uContraste: { value: contraste }, uPar: par, uRelieveG: U_RELIEVE, uNoche: U_NOCHE,
        uFase2: U.fasePbr, uDesgaste: U.desgaste, uDesgMat: { value: desgaste }, uMojado: U.mojado,
      });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${defs}varying vec3 vPosM;\nvarying vec2 vUvM;\n#ifdef M_FACHADA\nattribute vec3 aEdif;\nvarying vec3 vEdif;\n#endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
vPosM = transformed;
#ifdef USE_INSTANCING
  vPosM = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
vUvM = uv;
#ifdef M_FACHADA
  vEdif = aEdif;
#endif`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${defs}${GLSL_COMUN}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${GLSL_COLOR}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${GLSL_RUGOSIDAD}`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.9 * oxM;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${GLSL_NORMAL}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.38) * 0.75 * luzM * uNoche;');
    };
    material.customProgramCacheKey = () => 'mundo|' + marcas.join('|');
    // three no copia onBeforeCompile al clonar: los clones (pilas, tramos en obras) vuelven a pasar por aquí
    material.clone = function clonar() {
      return texturizar(new this.constructor().copy(this), nombre, { ...op, base: null, oxido: false });
    };
    material.needsUpdate = true;
    return material;
  }

  return { texturizar, activas: Boolean(indice) };
}

/** Tipo y planta de un edificio de Catastro u OSM para el shader de fachadas (supuesto: ni uno ni otro dan los huecos). */
export function datosFachada({ alto, plantas = 0, area }) {
  const n = Math.max(1, plantas > 0 ? Math.min(plantas, Math.round(alto / 2.4)) : Math.round(alto / 3.1));
  const planta = alto / n;
  if (area < 32 || alto < 2.3) return { tipo: 0, n, planta };
  if ((area > 500 && alto / Math.max(1, plantas || n) > 4.4) || (area > 900 && n <= 2)) return { tipo: 2, n, planta };
  return { tipo: 1, n, planta };
}

/** Escribe en la malla las UV de fachada (celdas de ventana × plantas) de las paredes que acaba de añadir prisma(). */
export function vestirFachada(malla, desde, anillo, datos, semilla) {
  const n = anillo.length - 1, { tipo, n: plantas } = datos;
  for (let i = 0; i < n; i++) {
    const a = anillo[i], b = anillo[(i + 1) % n], largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const celdas = tipo === 1 ? (largo < 2 ? 0 : Math.max(1, Math.round(largo / 3))) : largo / 3;
    const k = (desde + i * 4) * 2;                     // prisma() añade 4 vértices por pared: b0, b1, t1, t0
    [[0, 0], [celdas, 0], [celdas, plantas], [0, plantas]].forEach(([u, v], q) => { malla.uv[k + q * 2] = u; malla.uv[k + q * 2 + 1] = v; });
  }
  marcarEdificio(malla, desde, semilla, tipo, datos.planta);
}

/** Atributo por vértice (semilla, tipo, alto de planta) desde el vértice `desde` hasta el final de la malla. */
export function marcarEdificio(malla, desde, semilla, tipo, planta = 3) {
  malla.edif ??= [];
  const fin = malla.pos.length / 3;
  while (malla.edif.length < desde * 3) malla.edif.push(0, 0, 3);
  malla.edif.length = desde * 3;
  for (let i = desde; i < fin; i++) malla.edif.push(semilla, tipo, planta);
}

/** Mapas de entorno (reflejos) con cielo fotográfico por hora; devuelve la textura o null mientras carga. */
export function crearCielosReflejo({ render, alLlegar }) {
  const hechos = {}, enCurso = new Set();
  return (hora) => {
    if (hechos[hora] || enCurso.has(hora)) return hechos[hora] || null;
    enCurso.add(hora);
    new THREE.TextureLoader().loadAsync(`${RUTA}cielo-${hora}.webp`).then((t) => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.colorSpace = THREE.SRGBColorSpace;
      const g = new THREE.PMREMGenerator(render);
      hechos[hora] = g.fromEquirectangular(t).texture;
      g.dispose(); t.dispose();
      alLlegar();
    }).catch(() => {});
    return null;
  };
}
