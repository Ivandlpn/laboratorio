import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { CINE, FASES } from './cine.js';
import { MAX_HACES } from './luces.js';

/*
 * Luz volumétrica. En cada píxel se recorre el rayo de la cámara hasta lo primero que toca (con la profundidad de la escena) y
 * se suma la luz que el aire devuelve dentro de cada haz. No hay conos dibujados: el haz se corta solo donde hay un objeto, no
 * tiene borde y brilla más mirando hacia el foco que desde atrás (fase de Henyey-Greenstein).
 * Las muestras se reparten por ángulo visto desde el foco (muestreo equiangular): con 8 basta aunque el haz mida 150 m.
 * Los haces se pintan a media resolución; la neblina baja, analítica, a resolución completa.
 */
const VERT = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RAYO = `
uniform sampler2D tProf;
uniform mat4 uProyInv, uCamMundo;
varying vec2 vUv;
vec3 rayoV, camV; float lejosV;
void leerRayo() {
  camV = uCamMundo[3].xyz;      // cameraPosition sería la de la cámara del cuadro que se pinta
  float z = texture2D(tProf, vUv).x;
  vec4 v = uProyInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  v.xyz /= v.w;
  lejosV = z >= 1.0 ? 1e5 : length(v.xyz);
  rayoV = normalize((uCamMundo * vec4(v.xyz, 0.0)).xyz);
}`;

const FRAG_HACES = `
${RAYO}
uniform int uN;
uniform vec4 uP[${MAX_HACES}];      // foco · alcance
uniform vec4 uD[${MAX_HACES}];      // dirección · coseno del borde
uniform vec4 uC[${MAX_HACES}];      // color por fuerza · coseno del núcleo
uniform float uPolvo, uT;
float azarV(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float ruidoV(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(azarV(i), azarV(i + vec3(1,0,0)), f.x), mix(azarV(i + vec3(0,1,0)), azarV(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(azarV(i + vec3(0,0,1)), azarV(i + vec3(1,0,1)), f.x), mix(azarV(i + vec3(0,1,1)), azarV(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  leerRayo();
  vec3 suma = vec3(0.0);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int h = 0; h < ${MAX_HACES}; h++) {
    if (h >= uN) break;
    vec3 P = uP[h].xyz, D = uD[h].xyz; float L = uP[h].w, c0 = uD[h].w;
    // Esfera que encierra el sector del haz: casi todos los píxeles se descartan aquí
    float r = c0 > 0.7071 ? 0.5 * L / c0 : L * sqrt(1.0 - c0 * c0);
    vec3 C = P + D * (c0 > 0.7071 ? r : L * c0), oc = camV - C;
    float b = dot(oc, rayoV), disc = b * b - dot(oc, oc) + r * r;
    if (disc <= 0.0) continue;
    float s = sqrt(disc), t0 = max(0.0, -b - s), t1 = min(lejosV, -b + s);
    // Tramo del rayo dentro del cono (cuádrica): sin acotarlo, un haz de 10° se escapa entre muestra y muestra
    vec3 co = camV - P;
    float rD = dot(rayoV, D), oD = dot(co, D), c2 = c0 * c0;
    float qa = rD * rD - c2, qb = rD * oD - c2 * dot(rayoV, co), qc = oD * oD - c2 * dot(co, co), qd = qb * qb - qa * qc;
    if (qd > 0.0 && abs(qa) > 1e-6) {
      float qs = sqrt(qd), r1 = (-qb - qs) / qa, r2 = (-qb + qs) / qa, rMin = min(r1, r2), rMax = max(r1, r2);
      if (qa < 0.0) { if (oD + rD * 0.5 * (rMin + rMax) < 0.0) continue; t0 = max(t0, rMin); t1 = min(t1, rMax); }
      else if (rD > 0.0) t0 = max(t0, rMax);
      else t1 = min(t1, rMin);
    } else if (qa < 0.0) continue;
    if (t1 <= t0) continue;
    float cercaT = dot(P - camV, rayoV);
    float dist = max(0.12, length(camV + rayoV * cercaT - P));
    float a0 = atan((t0 - cercaT) / dist), a1 = atan((t1 - cercaT) / dist);
    float ac = 0.0;
    for (int i = 0; i < 8; i++) {
      float t = cercaT + dist * tan(mix(a0, a1, (float(i) + j) / 8.0));
      vec3 x = camV + rayoV * t, l = x - P;
      float d = length(l); l /= max(d, 1e-3);
      float cono = smoothstep(c0, uC[h].w, dot(l, D)), v = max(0.0, 1.0 - (d * d) / (L * L));
      float g = 0.62, fase = (1.0 - g * g) / pow(1.0 + g * g + 2.0 * g * dot(l, rayoV), 1.5);
      float motas = 1.0 + uPolvo * 1.8 * (ruidoV(x * 1.7 + vec3(uT * 0.35, uT * 0.07, uT * 0.2)) * 0.6 + ruidoV(x * 6.1 - vec3(uT * 0.3, 0.0, uT * 0.1)) * 0.4 - 0.5);
      ac += cono * v * v * min(fase, 3.0) * motas;
    }
    suma += uC[h].rgb * ac * (a1 - a0) / (8.0 * dist);
  }
  gl_FragColor = vec4(min(suma, vec3(4.0)), 1.0);
}`;

const FRAG_SUMA = `
${RAYO}
uniform sampler2D tEscena, tHaces;
uniform vec2 uPaso;
uniform float uHayHaces, uNiebla, uSuelo, uAltoNiebla;
uniform vec3 uColNiebla;
void main() {
  vec4 c = texture2D(tEscena, vUv);
  leerRayo();
  if (uNiebla > 0.0) {
    // Neblina que pesa hacia el suelo: integral exacta de una densidad que cae con la altura
    float t = min(lejosV, 5000.0), ry = abs(rayoV.y) < 1e-4 ? 1e-4 : rayoV.y;
    float h = clamp((camV.y - uSuelo) / uAltoNiebla, -1.0, 60.0);
    float prof = uNiebla * exp(-h) * (1.0 - exp(clamp(-ry * t / uAltoNiebla, -30.0, 8.0))) / (ry / uAltoNiebla);
    float f = 0.55 * (1.0 - exp(-max(0.0, prof)));
    c.rgb = mix(c.rgb, uColNiebla, f);
  }
  if (uHayHaces > 0.5) {
    vec3 h = texture2D(tHaces, vUv + uPaso * vec2(-0.5, -0.5)).rgb + texture2D(tHaces, vUv + uPaso * vec2(0.5, -0.5)).rgb
           + texture2D(tHaces, vUv + uPaso * vec2(-0.5, 0.5)).rgb + texture2D(tHaces, vUv + uPaso * vec2(0.5, 0.5)).rgb;
    c.rgb += h * 0.25;
  }
  gl_FragColor = c;
}`;

export class PaseVolumen extends Pass {
  constructor(camara, profundidad) {
    super();
    this.camara = camara;
    this.luces = null;
    this.niebla = 0;                         // la fija aplicarTema según la hora y el tiempo
    this.suelo = 0;                          // altura del suelo en la cámara, en el mundo
    this.tiempo = 0;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    const comunes = { tProf: { value: profundidad }, uProyInv: { value: camara.projectionMatrixInverse }, uCamMundo: { value: camara.matrixWorld } };
    const base = { vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false };
    const vec = () => ({ value: Array.from({ length: MAX_HACES }, () => new THREE.Vector4()) });
    this.mHaces = new THREE.ShaderMaterial({ ...base, fragmentShader: FRAG_HACES, uniforms: { ...comunes, uN: { value: 0 }, uP: vec(), uD: vec(), uC: vec(), uPolvo: { value: 0 }, uT: { value: 0 } } });
    this.mSuma = new THREE.ShaderMaterial({ ...base, fragmentShader: FRAG_SUMA, uniforms: { ...comunes, tEscena: { value: null }, tHaces: { value: this.rt.texture }, uPaso: { value: new THREE.Vector2() }, uHayHaces: { value: 0 }, uNiebla: { value: 0 }, uSuelo: { value: 0 }, uAltoNiebla: { value: 14 }, uColNiebla: { value: new THREE.Color(0.02, 0.03, 0.05) } } });
    this.quad = new FullScreenQuad(this.mHaces);
  }
  /** ¿Hay algo que pintar? Si no, el pase se salta entero. */
  hayTrabajo() { return FASES.volumen && ((this.luces?.nHaces || 0) > 0 || this.niebla * CINE.volumen.niebla > 0); }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.mSuma.uniforms.uPaso.value.set(2 / w, 2 / h); }
  render(render, escribir, leer) {
    const n = this.luces?.nHaces || 0, uh = this.mHaces.uniforms, us = this.mSuma.uniforms;
    if (n) {
      for (let i = 0; i < n; i++) {
        const h = this.luces.haces[i], k = h.fuerza * 7;   // densidad del aire: a ojo, para que un faro se lea a 100 m sin tapar lo de detrás
        uh.uP.value[i].set(h.pos.x, h.pos.y, h.pos.z, h.largo);
        uh.uD.value[i].set(h.dir.x, h.dir.y, h.dir.z, h.cos);
        uh.uC.value[i].set(h.color.r * k, h.color.g * k, h.color.b * k, h.cosInt);
      }
      uh.uN.value = n; uh.uPolvo.value = CINE.volumen.polvo; uh.uT.value = this.tiempo;
      render.setRenderTarget(this.rt);
      this.quad.material = this.mHaces; this.quad.render(render);
    }
    us.uHayHaces.value = n ? 1 : 0;
    us.uNiebla.value = this.niebla * CINE.volumen.niebla;
    us.uSuelo.value = this.suelo;
    us.tEscena.value = leer.texture;
    render.setRenderTarget(this.renderToScreen ? null : escribir);
    this.quad.material = this.mSuma; this.quad.render(render);
  }
}
