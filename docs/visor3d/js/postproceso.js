import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PaseVolumen } from './volumen.js';
import { CINE, FASES, U } from './cine.js';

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

/*
 * Gradación de color: último toque, ya en el espacio de la pantalla (después de ACES y sRGB), igual para todo lo que se ve.
 * El contraste gira alrededor de un gris oscuro y no llega a aplastar los negros; las sombras se enfrían y las luces se
 * templan sin cambiar la luminancia; la viñeta y el grano son casi imperceptibles (el grano además rompe las bandas del cielo).
 */
const GLSL_GRADACION = `
if ( uGrad.x > 0.0 ) {
  vec3 cG = gl_FragColor.rgb;
  float lG = dot( cG, vec3( 0.2126, 0.7152, 0.0722 ) );
  vec3 tinte = mix( vec3( -0.010, 0.000, 0.016 ), vec3( 0.014, 0.003, -0.012 ), smoothstep( 0.12, 0.62, lG ) ) * uGrad.w * smoothstep( 0.0, 0.06, lG ) * ( 1.0 - smoothstep( 0.85, 1.0, lG ) );
  vec3 gG = mix( vec3( lG ), cG, uGrad.y ) + tinte;
  // Curva en S con los extremos fijos: 0 sigue siendo 0 y 1 sigue siendo 1
  gG = clamp( gG, 0.0, 1.0 );
  gG = mix( gG, gG * gG * ( 3.0 - 2.0 * gG ), clamp( ( uGrad.z - 1.0 ) * 1.6, -0.5, 1.0 ) );
  vec2 qG = vUv - 0.5;
  gG *= 1.0 - uGrad2.x * smoothstep( 0.18, 0.62, dot( qG, qG ) * 1.4 );
  float rG = fract( sin( dot( gl_FragCoord.xy + uGrad2.z, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5;
  gG += rG * uGrad2.y * ( 1.0 - 0.6 * lG );
  gl_FragColor.rgb = mix( cG, clamp( gG, 0.0, 1.0 ), uGrad.x );
}`;

function sustituir(shader, busca, pon) {
  if (!shader.includes(busca)) { console.warn('Posproceso: no se encuentra en el shader de three:', busca); return shader; }
  return shader.replace(busca, pon);
}

export function crearPosproceso({ render, escena, camara, ancho, alto, muestras }) {
  const composer = new EffectComposer(render);
  composer.setPixelRatio(render.getPixelRatio());
  composer.setSize(ancho, alto);
  composer.addPass(new RenderPass(escena, camara));

  // Luz volumétrica: necesita la profundidad de la escena. Va antes del resplandor y no toca el alfa (la marca)
  composer.renderTarget2.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const volumen = new PaseVolumen(camara, composer.renderTarget2.depthTexture);
  composer.addPass(volumen);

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
  // Fase 6: gradación
  const uGrad = { value: new THREE.Vector4(0, 1, 1, 1) }, uGrad2 = { value: new THREE.Vector4() };
  Object.assign(salida.uniforms, { uGrad, uGrad2 });
  salida.material.fragmentShader = sustituir(salida.material.fragmentShader, 'varying vec2 vUv;', 'varying vec2 vUv;\nuniform vec4 uGrad;\nuniform vec4 uGrad2;');
  salida.material.fragmentShader = sustituir(salida.material.fragmentShader, 'gl_FragColor = sRGBTransferOETF( gl_FragColor );', 'gl_FragColor = sRGBTransferOETF( gl_FragColor );\n#endif\n#if 1' + GLSL_GRADACION);
  composer.addPass(salida);
  /** Cuánta gradación pide la hora: de día poca, para no alterar el color de la ortofoto. Lo fija aplicarTema. */
  const gradacion = { hora: 1 };

  /** Suavizado de bordes (MSAA): el antialias del lienzo no actúa cuando se pinta a un búfer. La escena va a renderTarget2. */
  function fijarMuestras(n) {
    const rt = composer.renderTarget2, m = Math.min(n, render.capabilities.maxSamples || 0);
    if (rt.samples === m) return;
    rt.samples = m;
    rt.dispose();   // se vuelve a crear con las muestras nuevas al pintar
  }
  fijarMuestras(muestras);

  function pintar() {
    // El compositor intercambia sus dos búferes en cada fotograma: sin esto la escena caía en el que no tiene suavizado
    // de bordes un fotograma sí y otro no
    composer.writeBuffer = composer.renderTarget1; composer.readBuffer = composer.renderTarget2;
    volumen.enabled = volumen.hayTrabajo();
    const g = CINE.color;
    uGrad.value.set(FASES.color ? Math.min(1, g.fuerza * gradacion.hora) : 0, g.saturacion, g.contraste, g.calidez);
    uGrad2.value.set(g.vineta, g.grano, (U.tiempo.value * 60) % 997, 0);
    U_CON_POSPROCESO.value = 1;
    try { composer.render(); } finally { U_CON_POSPROCESO.value = 0; }
  }

  return { composer, bloomPass, volumen, gradacion, fijarMuestras, pintar };
}
