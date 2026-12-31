import * as THREE from 'three';
import { CINE, FASES, N_ONDAS, U, alCambiarCine } from './cine.js';

/*
 * Agua. Las ondas son una suma de Gerstner (js/cine.js, ONDAS): la cresta se afila porque el punto también se mueve en
 * horizontal. El vértice levanta la malla y el fragmento calcula la normal exacta por derivadas, así que el detalle no
 * depende de lo fina que sea la malla. Una onda más corta que el píxel (o que la celda) se apaga y pasa a rugosidad:
 * de lejos no hay moaré, hay un brillo más ancho.
 */
export const GLSL_ONDAS = `
uniform vec4 uOnda[${N_ONDAS}];
uniform vec2 uOndaExtra[${N_ONDAS}];
uniform float uTOla;
float azarA(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ruidoA(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azarA(i), azarA(i + vec2(1.0, 0.0)), f.x), mix(azarA(i + vec2(0.0, 1.0)), azarA(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Rachas: zonas más y menos agitadas que avanzan con el viento
float rachaA(vec2 p) { return 0.45 + 0.75 * ruidoA(p * 0.021 - uOnda[0].xy * uTOla * 0.05) + 0.25 * ruidoA(p * 0.09 - uOnda[0].xy * uTOla * 0.11); }
// Los frentes de ola se curvan y se rompen en grupos: sin esto se ven rayas rectas de orilla a orilla
vec2 torcerA(vec2 p) { return p + vec2(ruidoA(p * 0.031 + 3.1), ruidoA(p * 0.027 + 17.3)) * 9.0 + vec2(ruidoA(p.yx * 0.11), ruidoA(p * 0.12 + 5.0)) * 1.6; }
vec3 desplazarA(vec2 p, float celda, float amp) {
  p = torcerA(p);
  vec3 d = vec3(0.0);
  for (int i = 0; i < ${N_ONDAS}; i++) {
    vec4 o = uOnda[i];
    float a = o.w * amp * smoothstep(2.5, 5.0, 6.2832 / (o.z * celda));
    float f = o.z * dot(o.xy, p) - uOndaExtra[i].x * uTOla;
    d.y += a * sin(f);
    d.xz += o.xy * (uOndaExtra[i].y * a * cos(f));
  }
  return d;
}
// Pendiente x, pendiente z, compresión de la cresta, varianza de lo que no cabe en el píxel
vec4 pendienteA(vec2 p, float pixel, float amp) {
  p = torcerA(p);
  vec4 r = vec4(0.0);
  for (int i = 0; i < ${N_ONDAS}; i++) {
    vec4 o = uOnda[i];
    float w = smoothstep(1.6, 4.5, 6.2832 / (o.z * pixel)), ka = o.z * o.w * amp;
    float f = o.z * dot(o.xy, p) - uOndaExtra[i].x * uTOla;
    r.xy += o.xy * (ka * w * cos(f));
    r.z += uOndaExtra[i].y * ka * w * sin(f);
    r.w += ka * ka * 0.5 * (1.0 - w * w);
  }
  return r;
}
// Rizos de viento por debajo de 90 cm: gradiente de ruido en dos capas que se cruzan
vec2 rizosA(vec2 p, float pixel) {
  vec2 g = vec2(0.0), e = vec2(0.35, 0.0), v = uOnda[0].xy;
  vec2 q = p * 3.1 - v * uTOla * 1.3, s = p.yx * 6.7 + v.yx * uTOla * 1.1;
  g += vec2(ruidoA(q + e.xy) - ruidoA(q - e.xy), ruidoA(q + e.yx) - ruidoA(q - e.yx)) * (1.0 - smoothstep(0.06, 0.22, pixel));
  g += vec2(ruidoA(s + e.yx) - ruidoA(s - e.yx), ruidoA(s + e.xy) - ruidoA(s - e.xy)) * 0.6 * (1.0 - smoothstep(0.03, 0.11, pixel));
  return g;
}
`;

export const uniformsOndas = (sh) => Object.assign(sh.uniforms, { uOnda: U.onda, uOndaExtra: U.ondaExtra, uTOla: U.tiempoOla });

/**
 * Agua de la cartografía (balsas, ríos y arroyos): lámina plana, porque son superficies pequeñas y su malla tiene pocos
 * vértices; las ondas van solo en la normal, con un tercio de la altura de la laguna.
 */
export function crearMatAgua() {
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    uniformsOndas(sh);
    sh.uniforms.uReflA = U.faseReflejos;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosA;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPosA = transformed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPosA;\nuniform float uReflA;\n${GLSL_ONDAS}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float pixelA = max(length(dFdx(vPosA.xz)), length(dFdy(vPosA.xz)));
float agitA = step(1e-5, uOnda[0].w);
vec4 pendA = pendienteA(vPosA.xz * 1.7, pixelA * 1.7, 0.33);
pendA.xy += rizosA(vPosA.xz, pixelA) * 0.05 * agitA;
roughnessFactor = sqrt(roughnessFactor * roughnessFactor + pendA.w * 2.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize((viewMatrix * vec4(normalize(vec3(-pendA.x, 1.0, -pendA.y)), 0.0)).xyz);`)
      // Fresnel también en la transparencia: de frente se ve el fondo, rasante solo el cielo
      .replace('#include <opaque_fragment>', `float freA = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 5.0);
diffuseColor.a = mix(diffuseColor.a, 1.0, freA * uReflA);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'agua-cartografia';
  alCambiarCine(() => {
    // Sin la fase de materiales, el azul liso de antes
    if (FASES.pbr) { m.color.set('#2f4a45'); m.roughness = 0.07; m.metalness = 0; m.opacity = 0.9; }
    else { m.color.set('#2b7bbb'); m.roughness = 0.12; m.metalness = 0.38; m.opacity = 0.88; }
  });
  return m;
}

/** Malla polar centrada en la cámara: celdas de centímetros a los pies y de decenas de metros en el horizonte. */
export function mallaPolar(rMax, anillos = 150, sectores = 192) {
  const pos = new Float32Array(((anillos + 1) * sectores + 1) * 3), idx = [];
  const r0 = 0.5, paso = Math.log(rMax / r0) / anillos;
  pos.set([0, 0, 0], 0);
  for (let i = 0; i <= anillos; i++) for (let j = 0; j < sectores; j++) {
    const r = r0 * Math.exp(i * paso), a = (j / sectores) * Math.PI * 2, k = (1 + i * sectores + j) * 3;
    pos[k] = r * Math.cos(a); pos[k + 1] = r * Math.max(paso, 2 * Math.PI / sectores); pos[k + 2] = r * Math.sin(a);   // y: tamaño de la celda
  }
  for (let j = 0; j < sectores; j++) {
    const s = (j + 1) % sectores;
    idx.push(0, 1 + s, 1 + j);
    for (let i = 0; i < anillos; i++) { const a = 1 + i * sectores; idx.push(a + j, a + s, a + sectores + j, a + s, a + sectores + s, a + sectores + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/**
 * Lámina de la laguna: olas de Gerstner con volumen, color según la distancia a la orilla, espuma en crestas y rompiente.
 * `mapa`: color y alfa de siempre (sirve para la orilla seca). `distancias`: R = m hasta la orilla desde el agua / 60,
 * G = m hasta el agua desde tierra / 12. Coordenadas locales: x este, z sur, con el origen en el ancla de la laguna.
 */
export function crearLaminaLaguna({ mapa, distancias, ancho, alto }) {
  const uCam = { value: new THREE.Vector2() }, uTexReflejo = { value: null }, uMatReflejo = { value: new THREE.Matrix4() }, uHayReflejo = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.05, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 });
  m.onBeforeCompile = (sh) => {
    uniformsOndas(sh);
    Object.assign(sh.uniforms, {
      uCam, uCaja: { value: new THREE.Vector2(ancho / 2, alto / 2) }, uMapaL: { value: mapa }, uDistL: { value: distancias },
      uFasePbrL: U.fasePbr, uFaseReflL: U.faseReflejos, uFuerzaRefl: U.reflejo, uDistorsion: U.distorsion, uEspuma: U.espuma,
      uTexReflejo, uMatReflejo, uHayReflejo,
    });
    const comun = `uniform vec2 uCaja;\nuniform sampler2D uDistL;\nvarying vec2 vP;\nvarying vec3 vMundoL;\n${GLSL_ONDAS}
vec2 uvL(vec2 p) { return vec2(p.x / uCaja.x, -p.y / uCaja.y) * 0.5 + 0.5; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uCam;\n${comun}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `vP = clamp(uCam + position.xz, -uCaja, uCaja);
float hondoL = texture2D(uDistL, uvL(vP)).r * 60.0;
vec3 transformed = vec3(vP.x, 0.0, vP.y) + desplazarA(vP, position.y, smoothstep(0.0, 22.0, hondoL) * rachaA(vP));`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMundoL = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uMapaL;\nuniform sampler2D uTexReflejo;\nuniform mat4 uMatReflejo;
uniform float uFasePbrL, uFaseReflL, uFuerzaRefl, uDistorsion, uEspuma, uHayReflejo;
${comun}`)
      .replace('#include <map_fragment>', `
vec2 dL = texture2D(uDistL, uvL(vP)).rg * vec2(60.0, 12.0);
float pixelL = max(length(dFdx(vP)), length(dFdy(vP)));
float batiL = ruidoA(vP * 0.13 + 7.0);
// La orilla avanza y retrocede con cada ola que llega
float orillaL = dL.r - dL.g + 0.55 * sin(uTOla * 0.75 + batiL * 9.0) * step(1e-5, uOnda[0].w) + (batiL - 0.5) * 1.6;
float aguaL = smoothstep(-0.35, 0.35, orillaL);
vec4 fotoL = texture2D(uMapaL, uvL(vP));
vec3 hondaL = mix(vec3(0.115, 0.118, 0.074), vec3(0.030, 0.056, 0.053), 1.0 - exp(-max(0.0, orillaL) / 16.0));
hondaL *= 0.85 + 0.3 * ruidoA(vP * 0.017);
float alfaL = mix(0.55, 0.97, 1.0 - exp(-max(0.0, orillaL) / 5.0));
vec4 secaL = vec4(vec3(0.47, 0.43, 0.34) * (0.55 + 0.45 * smoothstep(0.0, 3.5, -orillaL)), max(fotoL.a, 0.92 * step(0.01, dL.r)));   // barro mojado junto al agua
diffuseColor = mix(fotoL, mix(secaL, vec4(hondaL, alfaL), aguaL), uFasePbrL);
if (diffuseColor.a < 0.01) discard;
vec4 pendL = pendienteA(vP, pixelL, smoothstep(0.0, 22.0, dL.r) * rachaA(vP));
float espumaL = 0.0;
if (uEspuma > 0.0) {
  float grumoL = ruidoA(vP * 2.3 + uTOla * 0.12) * 0.6 + ruidoA(vP * 7.1 - uTOla * 0.2) * 0.4;
  grumoL = mix(grumoL, 0.5, smoothstep(0.15, 0.8, pixelL));
  float crestaL = smoothstep(0.062, 0.12, pendL.z) * smoothstep(0.45, 0.75, grumoL);
  float rompeL = smoothstep(-0.2, 0.25, orillaL) * (1.0 - smoothstep(0.3, 1.9, orillaL)) * smoothstep(0.35, 0.7, grumoL);
  float hiloL = (1.0 - smoothstep(0.0, 0.35, abs(orillaL - 2.6 - 1.2 * sin(uTOla * 0.45 + batiL * 11.0)))) * smoothstep(0.5, 0.8, grumoL) * 0.6;
  espumaL = clamp((crestaL * 0.4 + rompeL * 0.8 + hiloL) * uEspuma, 0.0, 0.8);
  diffuseColor = mix(diffuseColor, vec4(vec3(0.62, 0.64, 0.60), 0.95), espumaL);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(0.75, sqrt(roughnessFactor * roughnessFactor + pendL.w * 2.0), aguaL);
roughnessFactor = mix(roughnessFactor, 0.85, espumaL);`)
      .replace('#include <normal_fragment_maps>', `
vec2 pL = pendL.xy + rizosA(vP, pixelL) * 0.055 * aguaL * step(1e-5, uOnda[0].w) * rachaA(vP);
vec3 nMundoL = normalize(vec3(-pL.x, 1.0 - pendL.z, -pL.y));
normal = normalize((viewMatrix * vec4(nMundoL, 0.0)).xyz);`)
      .replace('#include <opaque_fragment>', `
if (uFaseReflL > 0.5) {
  // Reflejo planar: la escena vista desde debajo del agua, movida por la pendiente de la ola. El sol y los focos ya vienen en directSpecular.
  float cosL = saturate(dot(normal, normalize(vViewPosition)));
  float freL = (0.02 + 0.98 * pow(1.0 - cosL, 5.0)) * (1.0 - espumaL) * aguaL * uFuerzaRefl;
  vec3 refleL = reflectedLight.indirectSpecular / max(0.03, 0.02 + 0.98 * pow(1.0 - cosL, 5.0));
  refleL = min(refleL, vec3(1.2));
  if (uHayReflejo > 0.0) {
    vec4 q = uMatReflejo * vec4(vMundoL.x, vMundoL.y, vMundoL.z, 1.0);
    vec2 uvR = q.xy / q.w;
    float distR = length(vViewPosition);
    vec3 nV = (viewMatrix * vec4(nMundoL - vec3(0.0, 1.0, 0.0), 0.0)).xyz;
    vec2 movR = vec2(nV.x * 0.55, abs(nV.y) * 0.25 + nV.z * 0.6) * uDistorsion;
    float estR = (0.010 + 0.55 * sqrt(pendL.w)) * uDistorsion;         // lo que no se resuelve alarga el reflejo hacia el observador
    float lodR = clamp(log2(1.0 + estR * 140.0), 0.0, 4.0);
    vec3 r = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float k = (float(i) - 2.0) * 0.5;
      r += texture2D(uTexReflejo, clamp(uvR + movR + vec2(0.0, k * estR), 0.002, 0.998), lodR).rgb;
    }
    refleL = mix(refleL, r / 5.0, uHayReflejo);
  }
  vec3 cuerpoL = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  outgoingLight = mix(cuerpoL, refleL, saturate(freL)) + reflectedLight.directSpecular * aguaL;
  diffuseColor.a = mix(diffuseColor.a, 1.0, saturate(freL));
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'laguna-olas';
  const malla = new THREE.Mesh(mallaPolar(Math.hypot(ancho, alto)), m);
  malla.frustumCulled = false;
  malla.renderOrder = 2;
  return { malla, uCam, uTexReflejo, uMatReflejo, uHayReflejo };
}

/**
 * Reflejo planar de la laguna: se vuelve a pintar la escena desde la cámara simétrica respecto al agua (como Reflector de
 * three.js, pero con el dibujo del agua aparte, a media resolución, cada varios fotogramas y solo con la laguna a la vista).
 * Se elige frente al SSR porque lo que más se refleja a ras de agua (cielo, sierras, un tren lejano) suele quedar fuera de
 * pantalla o tapado, y ahí el SSR no tiene de dónde sacarlo. Fuera de estas condiciones queda el reflejo del cielo (entorno).
 */
export function crearReflejoAgua() {
  const cam = new THREE.PerspectiveCamera(), plano = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  const tronco = new THREE.Frustum(), vp = new THREE.Matrix4(), esfera = new THREE.Sphere(), tam = new THREE.Vector2();
  const espejo = new THREE.Matrix4();
  let rt = null, n = 0;

  /** Devuelve true si hay reflejo que usar. `radio`: m que ocupa el agua alrededor de su centro. */
  function pintar({ render, escena, camara, lamina, centro, radio, lento = false }) {
    const y = lamina.malla.position.y;
    camara.updateMatrixWorld();
    esfera.set(centro, radio);
    vp.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse);
    const sirve = lamina.malla.visible && FASES.reflejos && camara.position.y > y + 0.05
      && camara.position.distanceTo(centro) < CINE.reflejos.distancia && tronco.setFromProjectionMatrix(vp).intersectsSphere(esfera);
    if (!sirve) { lamina.uHayReflejo.value = 0; n = 0; return false; }
    if (n++ % (CINE.reflejos.cada * (lento ? 2 : 1)) !== 0) return true;

    render.getDrawingBufferSize(tam).multiplyScalar(CINE.reflejos.escala).floor();
    if (!rt) {
      rt = new THREE.WebGLRenderTarget(tam.x, tam.y, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      lamina.uTexReflejo.value = rt.texture;
    } else if (rt.width !== tam.x || rt.height !== tam.y) rt.setSize(tam.x, tam.y);

    // Cámara simétrica: la misma vista con la altura cambiada de signo respecto al agua
    cam.copy(camara, false);
    cam.up.set(0, -1, 0).applyQuaternion(camara.quaternion); cam.up.x *= -1; cam.up.z *= -1;
    cam.position.set(camara.position.x, 2 * y - camara.position.y, camara.position.z);
    const mira = new THREE.Vector3(0, 0, -1).applyQuaternion(camara.quaternion);
    cam.lookAt(cam.position.x + mira.x, cam.position.y - mira.y, cam.position.z + mira.z);
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camara.projectionMatrix);
    espejo.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    lamina.uMatReflejo.value.copy(espejo);
    // Plano cercano oblicuo (Lengyel): no se cuela en el reflejo lo que está bajo el agua
    plano.normal.set(0, 1, 0); plano.constant = -(y - 0.05);
    plano.applyMatrix4(cam.matrixWorldInverse);
    clip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const e = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;

    const destino = render.getRenderTarget(), sombras = render.shadowMap.autoUpdate;
    lamina.malla.visible = false;
    render.shadowMap.autoUpdate = false;
    render.setRenderTarget(rt);
    render.clear();
    render.render(escena, cam);
    render.setRenderTarget(destino);
    render.shadowMap.autoUpdate = sombras;
    lamina.malla.visible = true;
    lamina.uHayReflejo.value = 1;
    return true;
  }
  return { pintar, get textura() { return rt; } };
}
