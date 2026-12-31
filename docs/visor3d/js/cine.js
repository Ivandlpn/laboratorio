import * as THREE from 'three';

/*
 * Aspecto cinematográfico: TODOS los parámetros y los interruptores de las seis fases están aquí.
 *   1 olas · 2 pbr · 3 reflejos · 4 luces · 5 volumen · 6 color
 * Panel oculto: tecla A, buscador (Ctrl K → «Aspecto») o `?cine` en la dirección.
 * Para comparar: `?sinFases=todas`, `?sinFases=3,5`… o `__env.cine.fase('olas', false)` en la consola.
 */
export const CINE = {
  olas: {
    altura: 1,          // multiplica la altura de todas las ondas (1 = unos 25 cm de seno a cresta en la laguna)
    velocidad: 1,       // 1 = la que da la física para esa longitud de onda y 1,2 m de fondo
    direccion: 28,      // hacia dónde corre la ola, en grados desde el este hacia el sur
    espuma: 0.6,        // crestas y rompiente de la orilla
    viento: 1,          // balanceo de árboles y carrizo
  },
  pbr: {
    desgaste: 1,        // óxido, chorretones y suciedad de los metales
    humedad: 1,         // cuánto moja la lluvia el hormigón, el asfalto y el balasto
  },
  reflejos: {
    fuerza: 1,          // reflejo de la escena en la laguna
    distorsion: 1,      // cuánto lo rompen las olas
    escala: 0.5,        // resolución del reflejo respecto a la pantalla
    cada: 2,            // se repinta cada tantos fotogramas
    distancia: 2500,    // m: más lejos de la laguna, refleja solo el cielo
  },
  luces: {
    exposicion: 1,      // multiplica la exposición de cada hora
    bloom: 1,           // multiplica el resplandor de cada hora
    faros: 1,           // luz real de faros y farolas
  },
  volumen: {
    haz: 1,             // intensidad de los haces
    niebla: 1,          // neblina baja nocturna y del amanecer
    polvo: 0.5,         // motas dentro de los haces
  },
  color: {
    fuerza: 1,          // toda la gradación (0 = ninguna)
    saturacion: 1.04,
    contraste: 1.1,
    calidez: 1,         // separación de sombras azules y luces cálidas
    vineta: 0.16,
    grano: 0.012,
  },
};

export const FASES = { olas: true, pbr: true, reflejos: true, luces: true, volumen: true, color: true };
export const NOMBRE_FASE = { olas: '1 · Olas y viento', pbr: '2 · Texturas PBR', reflejos: '3 · Reflejos', luces: '4 · Luces', volumen: '5 · Luz volumétrica', color: '6 · Color' };
{
  const p = new URLSearchParams(location.search).get('sinFases');
  if (p !== null) Object.keys(FASES).forEach((id, i) => { if (p === '' || p === 'todas' || p.split(',').includes(String(i + 1)) || p.split(',').includes(id)) FASES[id] = false; });
}

// ---- Ondas de la laguna: longitud (m), amplitud (m), giro respecto al viento (°) y afilado de la cresta (0-1) ----
const ONDAS = [
  [11.0, 0.034, 0, 0.75], [7.3, 0.030, 24, 0.75], [5.1, 0.022, -31, 0.7], [3.4, 0.015, 47, 0.7],
  [2.3, 0.010, -12, 0.65], [1.45, 0.006, 63, 0.6], [0.92, 0.0036, -55, 0.6],
];
export const N_ONDAS = ONDAS.length;
const FONDO = 1.2;

/** Uniforms compartidos por todos los materiales: se cambian aquí y nadie tiene que recompilar. */
export const U = {
  tiempo: { value: 0 }, tiempoOla: { value: 0 },
  onda: { value: ONDAS.map(() => new THREE.Vector4()) },      // dirección x, z · número de onda k · amplitud
  ondaExtra: { value: ONDAS.map(() => new THREE.Vector2()) }, // frecuencia angular · afilado
  vientoDir: { value: new THREE.Vector2(1, 0) },
  viento: { value: 1 }, espuma: { value: 1 },
  fasePbr: { value: 1 }, desgaste: { value: 1 }, mojado: { value: 0 },
  faseReflejos: { value: 1 }, reflejo: { value: 1 }, distorsion: { value: 1 },
  focosOrto: { value: 0 },
};

let lluvia = 0;
const oyentes = [];
/** Avisa cuando cambia una fase o un parámetro (también se llama al registrarlo). */
export function alCambiarCine(f) { oyentes.push(f); f(); }
/** 0-1: lo mojado que deja el suelo el tiempo elegido. */
export function ponerLluvia(v) { lluvia = v; aplicarCine(); }

export function aplicarCine() {
  const rad = Math.PI / 180, { olas, pbr, reflejos } = CINE;
  ONDAS.forEach(([largo, amp, giro, afilado], i) => {
    const a = (olas.direccion + giro) * rad, k = 2 * Math.PI / largo;
    U.onda.value[i].set(Math.cos(a), Math.sin(a), k, FASES.olas ? amp * olas.altura : 0);
    U.ondaExtra.value[i].set(Math.sqrt(9.81 * k * Math.tanh(k * FONDO)), afilado);
  });
  U.vientoDir.value.set(Math.cos(olas.direccion * rad), Math.sin(olas.direccion * rad));
  U.viento.value = FASES.olas ? olas.viento : 0;
  U.espuma.value = FASES.olas ? olas.espuma : 0;
  U.fasePbr.value = FASES.pbr ? 1 : 0;
  U.desgaste.value = FASES.pbr ? pbr.desgaste : 0;
  U.mojado.value = FASES.pbr ? lluvia * pbr.humedad : 0;
  U.faseReflejos.value = FASES.reflejos ? 1 : 0;
  U.reflejo.value = reflejos.fuerza;
  U.distorsion.value = reflejos.distorsion;
  for (const f of oyentes) f();
}

const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function avanzarCine(dt) {
  if (QUIETO) return;
  U.tiempo.value += dt;
  U.tiempoOla.value += dt * CINE.olas.velocidad;
}

export function fase(id, activa) {
  if (id === 'todas') for (const k of Object.keys(FASES)) FASES[k] = activa;
  else if (id in FASES) FASES[id] = activa;
  aplicarCine();
}

// ---- Balanceo con el viento de una malla instanciada (árboles, carrizo) ----
/**
 * Desplaza cada instancia en horizontal según su altura. `flexion`: m que se dobla la punta por metro de alto;
 * `temblor`: agitación de las hojas. Encadena el onBeforeCompile que ya tuviera el material.
 */
export function mecerConViento(material, { flexion = 0.02, temblor = 0.012, clave }) {
  const previo = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    previo?.call(material, sh, r);
    Object.assign(sh.uniforms, { uVT: U.tiempo, uVD: U.vientoDir, uVF: U.viento });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uVT;\nuniform vec2 uVD;\nuniform float uVF;')
      .replace('#include <project_vertex>', `
vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  {
    vec2 baseV = instanceMatrix[3].xz;
    float altoV = max(0.0, mvPosition.y - instanceMatrix[3].y);
    float faseV = dot(baseV, uVD) * 0.045 + dot(baseV, vec2(0.71, 1.37));
    // Racha que recorre el campo, más el vaivén propio de cada pie: el conjunto pesa, las hojas tiemblan
    float rachaV = 0.55 + 0.45 * sin(uVT * 0.42 - dot(baseV, uVD) * 0.045);
    float vaivenV = 0.6 + 0.4 * sin(uVT * 1.25 + faseV) + 0.18 * sin(uVT * 2.9 + faseV * 1.7);
    vec2 despV = uVD * altoV * ${flexion.toFixed(4)} * rachaV * vaivenV;
    despV += vec2(sin(uVT * 5.3 + position.x * 9.0 + faseV), cos(uVT * 4.7 + position.z * 9.0 + faseV)) * min(altoV, 3.0) * ${temblor.toFixed(4)} * rachaV;
    mvPosition.xz += despV * uVF;
  }
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => 'viento|' + clave;
  return material;
}

aplicarCine();
