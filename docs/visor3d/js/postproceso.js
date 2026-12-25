import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Con posproceso, three aplica el mapeo de tonos (ACES) al final y a toda la imagen: `toneMapped: false` no sirve de nada y
// la ortofoto y el cielo, que ya traen su color definitivo, salían aclarados. Esos materiales escriben alfa 0 en el búfer
// (marca de «color definitivo»): el paso final los deja tal cual y el resplandor no los toma como fuente de luz. Lo
// translúcido que se pinta encima (cristales, humo) sube el alfa en su proporción y se mapea en la misma medida.
// Solo se escribe mientras pinta el compositor: el lienzo de three tiene alfa, y sin posproceso la marca lo dejaría transparente.
const U_CON_POSPROCESO = { value: 0 };

/** Añade la marca al shader de un material; `uActiva` (opcional) la enciende y la apaga. */
export function marcarShader(sh, uActiva = { value: 1 }) {
  sh.uniforms.uConPosproceso = U_CON_POSPROCESO;
  sh.uniforms.uDefinitivo = uActiva;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uConPosproceso;\nuniform float uDefinitivo;')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n#ifdef OPAQUE\n  gl_FragColor.a = 1.0 - uDefinitivo * uConPosproceso;\n#endif');
}

/** Marca un material opaco de three como «color definitivo» mientras `uActiva.value` valga 1 (0: se mapea como los demás). */
export function marcarColorDefinitivo(material, uActiva) {
  material.onBeforeCompile = (sh) => marcarShader(sh, uActiva);
  material.customProgramCacheKey = () => 'color-definitivo';
  return material;
}

function sustituir(shader, busca, pon) {
  if (!shader.includes(busca)) { console.warn('Posproceso: no se encuentra en el shader de three:', busca); return shader; }
  return shader.replace(busca, pon);
}

export function crearPosproceso({ render, escena, camara, ancho, alto, muestras }) {
  const composer = new EffectComposer(render);
  composer.setPixelRatio(render.getPixelRatio());
  composer.setSize(ancho, alto);
  composer.addPass(new RenderPass(escena, camara));

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(ancho, alto), 0.20, 0.35, 0.90);
  const filtroBrillo = bloomPass.materialHighPassFilter;
  filtroBrillo.fragmentShader = sustituir(filtroBrillo.fragmentShader, 'vec4 texel = texture2D( tDiffuse, vUv );',
    'vec4 texel = texture2D( tDiffuse, vUv );\ntexel.rgb = min( max( texel.rgb, 0.0 ), 65000.0 ) * clamp( texel.a, 0.0, 1.0 );');
  // min/max descartan también los NaN: un solo píxel inválido, al difuminarse, dejaba en negro la imagen entera
  // El resplandor se suma al color sin tocar el alfa, que lleva la marca
  Object.assign(bloomPass.blendMaterial, {
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  composer.addPass(bloomPass);

  const salida = new OutputPass();
  salida.material.fragmentShader = sustituir(salida.material.fragmentShader,
    'gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );',
    'gl_FragColor.rgb = mix( clamp( gl_FragColor.rgb, 0.0, 1.0 ), ACESFilmicToneMapping( gl_FragColor.rgb ), clamp( gl_FragColor.a, 0.0, 1.0 ) );\ngl_FragColor.a = 1.0;');
  composer.addPass(salida);

  /** Suavizado de bordes (MSAA): el antialias del lienzo no actúa cuando se pinta a un búfer. La escena va a renderTarget2. */
  function fijarMuestras(n) {
    const rt = composer.renderTarget2, m = Math.min(n, render.capabilities.maxSamples || 0);
    if (rt.samples === m) return;
    rt.samples = m;
    rt.dispose();   // se vuelve a crear con las muestras nuevas al pintar
  }
  fijarMuestras(muestras);

  function pintar() {
    U_CON_POSPROCESO.value = 1;
    try { composer.render(); } finally { U_CON_POSPROCESO.value = 0; }
  }

  return { composer, bloomPass, fijarMuestras, pintar };
}
