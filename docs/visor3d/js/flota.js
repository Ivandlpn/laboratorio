import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearInterior } from './interior.js';
import { crearMorro } from './morros.js';

// Pantalla del portátil del pasajero: captura de visorlav.web.app (no se puede incrustar: su CSP lo impide)
let texPantallaVisorLav = null;
let texMovilMiPk = null;
const pantallaMiPk = () => {
  if (!texMovilMiPk) { texMovilMiPk = new THREE.TextureLoader().load('./comun/texturas/mipk.jpg'); texMovilMiPk.colorSpace = THREE.SRGBColorSpace; }
  return texMovilMiPk;
};
const pantallaVisorLav = () => {
  if (!texPantallaVisorLav) {
    texPantallaVisorLav = new THREE.TextureLoader().load('./comun/texturas/visorlav.jpg');
    texPantallaVisorLav.colorSpace = THREE.SRGBColorSpace;
  }
  return texPantallaVisorLav;
};

const LIBREAS_L042 = {
  // Librea nueva de los AVE (2026): azul marino, puertas azul acero, ondas de bandas verticales y «AVE» en blanco
  ave:   { cuerpo: '#16294b', techo: '#1d3358', franja: '#a9bcd2', bajos: '#0e1626', nombre: 'Renfe AVE S-106 (Talgo Avril)' },
  avant: { cuerpo: '#16294b', techo: '#1d3358', franja: '#a9bcd2', bajos: '#0e1626', nombre: 'Renfe Avant S-114' },
  iryo:  { cuerpo: '#b90e24', techo: '#22262e', franja: '#dce2ea', bajos: '#1b1f26', nombre: 'Iryo ETR-1000 (Frecciarossa)' },
  avlo:  { cuerpo: '#16294b', techo: '#1d3358', franja: '#5ee3b8', bajos: '#0e1626', nombre: 'Renfe Avlo S-106 (Talgo Avril)' },
  ouigo: { cuerpo: '#f8fafc', techo: '#cbd5e1', franja: '#00a8e8', bajos: '#242933', nombre: 'Ouigo España TGV Euroduplex (2 pisos)' },
};

const DIST_BOGIE_STD = 5.85;

// Composición real de cada tren: número de coches (cabezas incluidas) y largo de cabeza y de coche intermedio, en m.
// Con el fuelle de 0,72 m entre coches salen los largos reales: S-106 Avril 2 cabezas + 12 coches ≈ 200 m,
// ETR-1000 8 coches ≈ 202 m, Euroduplex 2 cabezas + 8 remolques ≈ 200 m, S-114 4 coches ≈ 107 m.
export const COMPOSICION = {
  ave:   { coches: 14, cabeza: 16.4, coche: 13.2 },
  avlo:  { coches: 14, cabeza: 16.4, coche: 13.2 },
  iryo:  { coches: 8, cabeza: 26.2, coche: 24.2 },
  ouigo: { coches: 10, cabeza: 22.15, coche: 18.7 },
  avant: { coches: 4, cabeza: 27.2, coche: 25.4 },
};

// Luz de los coches de noche: cada ventanilla se pinta también en una textura aparte que solo se enciende al caer el sol
const MATS_LATERAL = new Set();
let nocheTrenes = 0;
export function setNocheTrenes(v) {
  nocheTrenes = v;
  for (const m of MATS_LATERAL) m.emissiveIntensity = 0.8 * v;
}

function dibujarVentana(x, vx, vy, vw, vh, radio = 4) {
  x.ventanas?.push([vx, vy, vw, vh, radio]);
  x.beginPath();
  x.roundRect(vx, vy, vw, vh, radio);
  x.fillStyle = '#0e1726';
  x.fill();
  // Reflejo vítreo sutil
  const g = x.createLinearGradient(vx, vy, vx + vw, vy + vh);
  g.addColorStop(0, 'rgba(148, 197, 240, 0.26)');
  g.addColorStop(0.55, 'rgba(30, 58, 95, 0.08)');
  g.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  x.fillStyle = g;
  x.fill();
  x.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  x.lineWidth = 1.5;
  x.stroke();
}

function crearTexturaLateralCoche(tipo, esMotriz) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 256;
  const x = cv.getContext('2d');
  x.ventanas = [];
  const lib = LIBREAS_L042[tipo] || LIBREAS_L042.ave;

  // Fondo base de la carrocería
  x.fillStyle = lib.cuerpo;
  x.fillRect(0, 0, 1024, 256);

  // Faldón inferior oscuro
  x.fillStyle = lib.bajos;
  x.fillRect(0, 214, 1024, 42);

  if (tipo === 'avlo') {
    // Librea nueva Avlo (Talgo Avril): azul marino con grandes manchas redondeadas verde menta en los coches
    // y el rótulo «avlo» gigante en menta en las cabezas
    const MENTA = '#5ee3b8';
    const mancha = (mx, my, mw, mh, r, alfa = 1) => {
      x.globalAlpha = alfa; x.fillStyle = MENTA;
      x.beginPath(); x.roundRect(mx, my, mw, mh, r); x.fill(); x.globalAlpha = 1;
    };
    if (!esMotriz) {
      // Manchas de menta repartidas por el coche, algunas bajo la banda de ventanas
      mancha(110, 30, 220, 120, 40);
      mancha(300, 120, 140, 88, 44);
      mancha(470, 26, 90, 70, 35);
      mancha(600, 110, 200, 100, 50);
      mancha(820, 40, 80, 60, 30, 0.9);
      x.fillStyle = '#0a1222';
      x.beginPath(); x.roundRect(110, 62, 800, 62, 12); x.fill();
      for (let i = 0; i < 9; i++) dibujarVentana(x, 120 + i * 87, 66, 78, 54, 6);
      // Puertas en menta
      for (const px of [36, 932]) {
        mancha(px, 40, 56, 172, 6);
        x.fillStyle = '#16294b'; x.fillRect(px + 27, 46, 2, 160);
        dibujarVentana(x, px + 13, 64, 30, 50, 8);
      }
      x.save(); x.fillStyle = MENTA; x.font = '800 30px "Segoe UI", Arial, sans-serif'; x.textBaseline = 'middle';
      x.fillText('avlo', 470, 176); x.restore();
    } else {
      // Ventanilla pequeña junto a la cabina y el rótulo «avlo» ocupando casi todo el costado
      dibujarVentana(x, 860, 66, 100, 58, 10);
      x.save(); x.fillStyle = MENTA; x.textBaseline = 'middle';
      x.font = '800 168px "Segoe UI", "Arial Rounded MT Bold", Arial, sans-serif';
      try { x.letterSpacing = '-6px'; } catch { /* sin letterSpacing */ }
      x.fillText('avl', 260, 118);
      // La «o» del logotipo es un trazo curvo abierto por arriba
      const ox = 260 + x.measureText('avl').width + 52;
      x.strokeStyle = MENTA; x.lineWidth = 24; x.lineCap = 'round';
      x.beginPath(); x.arc(ox, 112, 36, Math.PI * 0.05, Math.PI * 0.95); x.stroke();
      x.beginPath(); x.moveTo(ox + 36, 112); x.lineTo(ox + 36, 72); x.stroke();
      x.restore();
    }
  } else if (tipo === 'ave' || tipo === 'avant') {
    const marca = tipo === 'avant' ? 'Avant' : 'AVE';
    // Librea nueva de Renfe (AVE, y también Avant) (Talgo Avril S-106): azul marino, ondas de bandas verticales azul claro que crecen y menguan,
    // gran banda acristalada oscura, puertas azul acero y «AVE» en blanco
    const ondas = (x0, x1, fase) => {
      const n = Math.floor((x1 - x0) / 30);
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1), bx = x0 + i * 30;
        const amp = Math.sin(Math.PI * t + fase);
        const top = 26 + 34 * (1 - amp), bot = 206 - 46 * (1 - Math.abs(Math.sin(Math.PI * t * 1.4 + fase)));
        const g = x.createLinearGradient(0, top, 0, bot);
        g.addColorStop(0, 'rgba(96, 132, 184, 0.85)');
        g.addColorStop(1, 'rgba(52, 84, 134, 0.85)');
        x.fillStyle = g;
        x.beginPath(); x.roundRect(bx, top, 22, bot - top, [2, 2, 11, 11]); x.fill();
      }
    };
    const puerta = (px) => {
      x.fillStyle = '#9fb4cc';
      x.beginPath(); x.roundRect(px, 40, 56, 172, 6); x.fill();
      x.strokeStyle = '#6f87a3'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#16294b'; x.fillRect(px + 27, 46, 2, 160);
      dibujarVentana(x, px + 13, 64, 30, 50, 8);
    };
    const rotulo = (cx, cy, alto) => {
      // «AVE» con el trazo del logotipo nuevo (la A y la V partidas por una barra) en blanco
      x.save(); x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.textBaseline = 'middle';
      x.font = `600 ${alto}px "Segoe UI", Arial, sans-serif`;
      try { x.letterSpacing = `${alto * 0.04}px`; } catch { /* sin letterSpacing */ }
      const w = x.measureText(marca).width;
      x.fillText(marca, cx - w / 2, cy);
      x.restore();
    };
    if (!esMotriz) {
      ondas(500, 920, 0.2);
      // Banda acristalada continua con las ventanillas
      x.fillStyle = '#0a1222';
      x.beginPath(); x.roundRect(110, 62, 800, 66, 12); x.fill();
      for (let i = 0; i < 9; i++) dibujarVentana(x, 120 + i * 87, 67, 78, 56, 6);
      puerta(36);
      puerta(932);
      rotulo(250, 176, 34);
    } else {
      ondas(120, 420, 0.6);
      // «renfe» grande en blanco con «AVE» debajo, como en el costado de las cabezas nuevas
      x.save(); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'italic 700 58px "Segoe UI", Arial, sans-serif'; x.fillText('renfe', 590, 92);
      x.restore();
      rotulo(600, 146, 30);
      puerta(800);
      rotulo(930, 170, 34);
    }
  } else if (tipo === 'iryo') {
    // Iryo ETR-1000 Frecciarossa: rojo intenso, techo y banda negra continua, filetes plata
    x.fillStyle = '#22262e';
    x.fillRect(0, 0, 1024, 34);
    x.fillStyle = '#0c111b';
    x.fillRect(72, 62, 880, 68);
    x.fillStyle = '#e2e8f0';
    x.fillRect(0, 56, 1024, 5);
    x.fillRect(0, 131, 1024, 5);
    if (!esMotriz) {
      for (let i = 0; i < 9; i++) {
        dibujarVentana(x, 118 + i * 88, 67, 76, 58, 4);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        dibujarVentana(x, 130 + i * 92, 67, 76, 58, 4);
      }
    }
    // Puertas oscuras integradas
    for (const px of [24, 952]) {
      x.fillStyle = '#1b1f26';
      x.fillRect(px, 50, 48, 162);
      dibujarVentana(x, px + 12, 68, 24, 54, 4);
    }
    // Logo iryo blanco sobre rojo
    x.fillStyle = '#ffffff';
    x.font = '800 38px sans-serif';
    x.fillText('iryo', 472, 188);
  } else if (tipo === 'ouigo') {
    // Ouigo España TGV Euroduplex: blanco con turquesa y fucsia + 2 PISOS de ventanillas en remolques
    x.fillStyle = '#00a8e8';
    x.fillRect(0, 192, 1024, 22);
    // Burbujas decorativas características de Ouigo España
    x.fillStyle = '#e6007e';
    x.beginPath(); x.arc(170, 152, 22, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(855, 138, 18, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#00b4d8';
    x.beginPath(); x.arc(215, 168, 14, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(815, 158, 13, 0, Math.PI * 2); x.fill();

    if (!esMotriz) {
      // DOBLE PISO: fila superior + fila inferior de ventanillas
      for (let i = 0; i < 8; i++) {
        dibujarVentana(x, 136 + i * 94, 34, 72, 46, 7);   // piso superior
        dibujarVentana(x, 136 + i * 94, 124, 72, 46, 7);  // piso inferior
      }
      // Puerta rosa fucsia característica en piso inferior
      x.fillStyle = '#e6007e';
      x.fillRect(40, 106, 62, 106);
      dibujarVentana(x, 56, 122, 30, 44, 5);
      // Branding OUIGO
      x.fillStyle = '#00a8e8';
      x.font = '900 34px sans-serif';
      x.fillText('OUIGO', 446, 110);
    } else {
      // Motriz de 1 piso
      x.fillStyle = '#e6007e';
      x.fillRect(60, 140, 190, 52);
      x.fillStyle = '#334155';
      for (let i = 0; i < 4; i++) x.fillRect(280 + i * 115, 76, 84, 48);
      x.fillStyle = '#00a8e8';
      x.font = '900 36px sans-serif';
      x.fillText('OUIGO', 450, 180);
    }
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const cvLuz = document.createElement('canvas');
  cvLuz.width = 512; cvLuz.height = 128;
  const y = cvLuz.getContext('2d');
  y.fillStyle = '#000'; y.fillRect(0, 0, 512, 128);
  y.scale(0.5, 0.5);
  for (const [vx, vy, vw, vh, r] of x.ventanas) {
    // Techo del coche más claro que los asientos, que tapan la parte baja
    const g = y.createLinearGradient(0, vy, 0, vy + vh);
    g.addColorStop(0, '#fff0d2'); g.addColorStop(0.55, '#e6c795'); g.addColorStop(1, '#6d5637');
    y.fillStyle = g;
    y.beginPath(); y.roundRect(vx + 2, vy + 2, vw - 4, vh - 4, r); y.fill();
  }
  const tLuz = new THREE.CanvasTexture(cvLuz);
  tLuz.colorSpace = THREE.SRGBColorSpace;
  tLuz.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({
    map: t,
    roughness: 0.24,
    metalness: 0.16,
    emissive: '#ffffff', emissiveMap: tLuz, emissiveIntensity: 0.8 * nocheTrenes,
  });
  MATS_LATERAL.add(m);
  return m;
}

function crearMatSombraTren() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(64, 32, 6, 64, 32, 58);
  g.addColorStop(0.0, 'rgba(8, 12, 18, 0.68)');
  g.addColorStop(0.62, 'rgba(8, 12, 18, 0.38)');
  g.addColorStop(1.0, 'rgba(8, 12, 18, 0.0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 64);
  const t = new THREE.CanvasTexture(cv);
  return new THREE.MeshBasicMaterial({
    map: t, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}

function crearCajaCurvaSimetrica(largo, alto) {
  // Sección transversal simétrica y curva en ambos costados (-Z y +Z)
  const h = alto;
  const forma = new THREE.Shape();
  forma.moveTo(-1.26, 0);
  forma.lineTo(1.26, 0);
  forma.quadraticCurveTo(1.47, 0.02, 1.47, 0.28);
  forma.lineTo(1.47, h - 0.52);
  forma.quadraticCurveTo(1.47, h - 0.10, 1.02, h);
  forma.quadraticCurveTo(0, h + 0.12, -1.02, h);
  forma.quadraticCurveTo(-1.47, h - 0.10, -1.47, h - 0.52);
  forma.lineTo(-1.47, 0.28);
  forma.quadraticCurveTo(-1.47, 0.02, -1.26, 0);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false, curveSegments: 8 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-largo * 0.5, 0, 0);
  return geo;
}

export function crearFlota({ escena, Eje3D, Catenaria, W, mat, matFoco, matPilotoRojo, pkArranque }) {
  const grupoFlota = new THREE.Group();
  escena.add(grupoFlota);
  const matSombraTren = crearMatSombraTren();

  // Materiales y geometrías compartidos del pantógrafo
  const matCarbon = mat('#25282b', 1, { roughness: 0.85, metalness: 0.1 });
  const matAisladorPanto = mat('#c9ccc8', 1, { roughness: 0.3, metalness: 0.05 });
  const matNeumatico = mat('#1b1d20', 1, { roughness: 0.7, metalness: 0.05 });
  const gAisladorPanto = new THREE.CylinderGeometry(0.06, 0.075, 0.34, 10);
  const gMarcaContacto = new THREE.BoxGeometry(0.4, 0.004, 0.035);
  const matMarcaContacto = new THREE.MeshBasicMaterial({ color: '#e8b26a' });
  const gChispa = new THREE.SphereGeometry(0.05, 10, 8);
  const matChispa = new THREE.MeshBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: 0.9, depthWrite: false });

  function crearModeloTren(tipo = 'ave') {
    const lib = LIBREAS_L042[tipo] || LIBREAS_L042.ave;
    const comp = COMPOSICION[tipo] || COMPOSICION.ave;
    const nCoches = comp.coches;
    const tren = new THREE.Group();
    const matCuerpo = mat(lib.cuerpo, 1, { roughness: 0.22, metalness: 0.16 });
    const matTecho = mat(lib.techo, 1, { roughness: 0.30, metalness: 0.55 });
    const matFranja = mat(lib.franja, 1, { roughness: 0.28, metalness: 0.22 });
    const matBajos = mat(lib.bajos, 1, { roughness: 0.68, metalness: 0.28 });
    const matLatMotriz = crearTexturaLateralCoche(tipo, true);
    const matLatRemolque = crearTexturaLateralCoche(tipo, false);

    const matAceroRueda = mat('#777a7d', 1, { roughness: 0.45, metalness: 0.6 });
    const matBastidorBogie = mat('#1e232b', 1, { roughness: 0.64, metalness: 0.45 });
    const matBanda = mat('#0c111b', 1, { roughness: 0.22, metalness: 0.4 });
    const matLuna = mat('#10161e', 1, { roughness: 0.05, metalness: 0.9, envMapIntensity: 1.6 });
    const matFuelle = mat('#16191f', 1, { roughness: 0.88, metalness: 0.05 });
    const matPanto = mat('#64748b', 1, { roughness: 0.30, metalness: 0.80 });
    const matPlata = mat('#cbd5e1', 1, { roughness: 0.26, metalness: 0.68 });

    const avril = tipo === 'ave' || tipo === 'avlo';
    const morro = crearMorro(tipo);
    const largoCabeza = comp.cabeza, largoMotriz = largoCabeza - morro.largo;   // costado recto de la cabeza, sin el morro
    const largoRemolque = comp.coche;
    // En los coches largos la librea (un coche de unos 13 m con sus puertas y 9 ventanillas) se repite en vez de estirarse
    for (const [m, l] of [[matLatMotriz, largoMotriz], [matLatRemolque, largoRemolque]]) {
      const rep = Math.max(1, Math.floor(l / 12));
      if (rep > 1) { m.map.wrapS = THREE.RepeatWrapping; m.map.repeat.x = rep; }
    }
    const altoMotriz = avril ? 2.95 : (tipo === 'ouigo' ? 2.98 : 2.86);
    const altoRemolque = avril ? 2.52 : (tipo === 'ouigo' ? 3.44 : 2.86);

    const gCajaMot = crearCajaCurvaSimetrica(largoMotriz, altoMotriz);
    const gCajaRem = crearCajaCurvaSimetrica(largoRemolque, altoRemolque);
    const gTechoMot = new THREE.CylinderGeometry(1.44, 1.44, largoMotriz, 16, 1, false, 0, Math.PI);
    gTechoMot.rotateZ(Math.PI / 2); gTechoMot.scale(1, 0.34, 1);
    const gTechoRem = new THREE.CylinderGeometry(1.44, 1.44, largoRemolque, 16, 1, false, 0, Math.PI);
    gTechoRem.rotateZ(Math.PI / 2); gTechoRem.scale(1, 0.34, 1);

    const gPanelMot = new THREE.PlaneGeometry(largoMotriz - 0.5, altoMotriz - 0.35);
    const gPanelRem = new THREE.PlaneGeometry(largoRemolque - 0.4, altoRemolque - 0.32);

    const gSombraMot = new THREE.PlaneGeometry(largoMotriz + 0.8, 3.35); gSombraMot.rotateX(-Math.PI / 2);
    const gSombraRem = new THREE.PlaneGeometry(largoRemolque + 0.8, 3.35); gSombraRem.rotateX(-Math.PI / 2);
    const gBajosMot = new THREE.BoxGeometry(largoMotriz - 0.6, 0.62, 2.66);
    const gBajosRem = new THREE.BoxGeometry(largoRemolque - 0.5, 0.62, 2.66);
    const gCarenado = new THREE.BoxGeometry(4.2, 0.24, 1.65);
    const gFuelle = new THREE.BoxGeometry(0.95, 2.52, 2.62);
    // Bogie en dos piezas (bastidor y ruedas) y rodal del Talgo: el Avril no lleva bogies entre las cabezas, sino un solo par
    // de ruedas independientes entre cada dos coches.
    const cajaEn = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).translate(x, y, z);
    const cilZ = (r, l, x, y, z, n = 18) => new THREE.CylinderGeometry(r, r, l, n).rotateX(Math.PI / 2).translate(x, y, z);
    const cilY = (r, l, x, y, z, n = 8) => new THREE.CylinderGeometry(r, r, l, n).translate(x, y, z);
    const unir = (l) => { const g = mergeGeometries(l, false); for (const q of l) q.dispose(); return g; };
    const gBogieBast = unir([
      cajaEn(0, 0.60, 0, 0.46, 0.24, 2.08),
      ...[-1, 1].flatMap((z) => [
        cajaEn(0, 0.50, z * 0.98, 1.3, 0.2, 0.18), cajaEn(-1.0, 0.62, z * 0.98, 1.05, 0.16, 0.16), cajaEn(1.0, 0.62, z * 0.98, 1.05, 0.16, 0.16),
        cilY(0.2, 0.34, 0, 0.78, z * 0.98, 12),
        ...[-1.25, 1.25].flatMap((x) => [cajaEn(x, 0.46, z * 0.98, 0.34, 0.24, 0.2), cilY(0.085, 0.24, x - 0.2, 0.62, z * 1.0), cilY(0.085, 0.24, x + 0.2, 0.62, z * 1.0)]),
      ]),
      ...[-1.25, 1.25].map((x) => cilZ(0.082, 2.04, x, 0.46, 0, 10)),
    ]);
    const ruedas = (x, r) => [-1, 1].flatMap((z) => [cilZ(r, 0.135, x, r, z * 0.7175), cilZ(r + 0.035, 0.028, x, r, z * 0.652)]);
    const gBogieRued = unir([-1.25, 1.25].flatMap((x) => [...ruedas(x, 0.46), cilZ(0.3, 0.09, x, 0.46, -0.28), cilZ(0.3, 0.09, x, 0.46, 0.28)]));
    const gRodalBast = unir([-1, 1].flatMap((z) => [cajaEn(0, 0.62, z * 0.95, 0.42, 0.66, 0.2), cajaEn(0, 0.86, z * 0.95, 0.9, 0.12, 0.16)]).concat([cajaEn(0, 0.28, 0, 0.3, 0.12, 1.9)]));
    const gRodalRued = unir(ruedas(0, 0.44));
    const montarRodadura = (gB, gR) => {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(gB, matBastidorBogie), new THREE.Mesh(gR, matAceroRueda));
      return b;
    };
    const crearBogie = () => montarRodadura(gBogieBast, gBogieRued);

    // Pantógrafo monobrazo (tipo Faiveley CX / Schunk WBL): bastidor sobre tres aisladores, brazo inferior doble,
    // brazo superior, mesilla con dos bandas de carbón y trompas. El muelle neumático lo empuja contra el hilo: la cara
    // de las bandas queda justo a la altura del hilo de contacto (5,29 m sobre la cabeza de carril). El hilo no va por el
    // centro: con el descentramiento barre las bandas de lado a lado; la marca de contacto sigue ese punto (posicionarTren).
    const ALTURA_HILO_CARROC = 5.292 - 0.022 - 0.78;   // cara inferior del hilo, en coordenadas de la carrocería
    function tubo(r, a, b, matT) {
      const d = new THREE.Vector3().subVectors(b, a), L = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), matT);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return m;
    }
    function crearPantografo(yBase) {
      const p = new THREE.Group();
      const yB = yBase + 0.34;                              // bastidor sobre los aisladores
      const yCara = ALTURA_HILO_CARROC;                     // cara superior de las bandas de carbón
      const yCab = yCara - 0.075;                           // tubo de la mesilla
      // Aisladores de apoyo y bastidor
      for (const [x, z] of [[-0.75, -0.42], [-0.75, 0.42], [0.55, 0]]) {
        const ais = new THREE.Mesh(gAisladorPanto, matAisladorPanto);
        ais.position.set(x, yBase + 0.17, z);
        p.add(ais);
      }
      const bast = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.95), matPanto);
      bast.position.set(-0.1, yB, 0);
      p.add(bast);
      // Articulación inferior y rodilla: brazo inferior largo hacia delante hasta la rodilla, que queda más allá de la
      // mesilla y por debajo de ella, y brazo superior corto de vuelta hasta la mesilla
      const H = new THREE.Vector3(-0.85, yB + 0.1, 0), P = new THREE.Vector3(0.1, yCab, 0);
      const K = new THREE.Vector3(1.05, H.y + 0.5 * (P.y - H.y), 0);
      // Brazo inferior: dos tubos que convergen en la rodilla; barra de guiado y muelle neumático
      for (const z of [-0.2, 0.2]) p.add(tubo(0.032, new THREE.Vector3(H.x, H.y, z), new THREE.Vector3(K.x, K.y, z * 0.3), matPanto));
      p.add(tubo(0.012, new THREE.Vector3(H.x + 0.18, H.y - 0.04, 0), new THREE.Vector3(K.x - 0.06, K.y - 0.12, 0), matPanto));
      p.add(tubo(0.045, new THREE.Vector3(H.x - 0.05, yB + 0.07, 0.3), new THREE.Vector3(H.x + 0.4, yB + 0.09, 0.3), matNeumatico));
      p.add(tubo(0.03, new THREE.Vector3(H.x, H.y, -0.24), new THREE.Vector3(H.x, H.y, 0.24), matPanto));
      // Brazo superior (más fino) y su barra de equilibrio de la mesilla
      p.add(tubo(0.024, K, P, matPanto));
      p.add(tubo(0.009, new THREE.Vector3(K.x - 0.05, K.y + 0.06, 0), new THREE.Vector3(P.x - 0.14, P.y - 0.04, 0), matPanto));
      // Mesilla: tubo transversal, dos bandas de carbón con su soporte de aluminio y trompas inclinadas
      p.add(tubo(0.022, new THREE.Vector3(P.x, yCab, -0.62), new THREE.Vector3(P.x, yCab, 0.62), matPanto));
      for (const x of [-0.16, 0.16]) {
        const sop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 1.16), matPlata);
        sop.position.set(P.x + x, yCara - 0.045, 0);
        const banda = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 1.1), matCarbon);
        banda.position.set(P.x + x, yCara - 0.014, 0);
        p.add(sop, banda);
        for (const z of [-1, 1]) p.add(tubo(0.014, new THREE.Vector3(P.x + x, yCara - 0.03, z * 0.58), new THREE.Vector3(P.x + x * 0.6, yCara - 0.2, z * 0.86), matPlata));
      }
      // Punto de contacto (barre las bandas con el zigzag) y chispa de arco ocasional
      const marca = new THREE.Mesh(gMarcaContacto, matMarcaContacto);
      marca.position.set(P.x, yCara + 0.002, 0);
      const chispa = new THREE.Mesh(gChispa, matChispa);
      chispa.position.copy(marca.position);
      chispa.visible = false;
      p.add(marca, chispa);
      p.userData.contacto = { marca, chispa, t: 0 };
      return p;
    }

    // Calcular posiciones acumuladas por longitud de coche para evitar huecos
    const largos = [];
    for (let i = 0; i < nCoches; i++) {
      largos.push((i === 0 || i === nCoches - 1) ? largoCabeza : largoRemolque);
    }
    const pasoGap = 0.72;
    const totalLen = largos.reduce((a, b) => a + b, 0) + pasoGap * (nCoches - 1);
    const offsetsX = [];
    let cursor = totalLen * 0.5;
    for (let i = 0; i < nCoches; i++) {
      cursor -= largos[i] * 0.5;
      offsetsX.push(cursor);
      cursor -= largos[i] * 0.5 + pasoGap;
    }

    const coches = [];
    let interior = null;
    for (let i = 0; i < nCoches; i++) {
      const c = new THREE.Group();
      let pantoCoche = null;
      const esMotriz = i === 0 || i === nCoches - 1;
      // El centro de la cabeza es el del vehículo entero; su costado recto queda desplazado hacia dentro medio morro
      const largoC = largos[i], dirM = i === 0 ? 1 : -1, xCaja = esMotriz ? -dirM * morro.largo * 0.5 : 0;
      const talgo = avril && !esMotriz;
      const altoC = esMotriz ? altoMotriz : altoRemolque;
      const dBogie = talgo ? (largoC + pasoGap) * 0.5 : largoC > 20 ? largoC * 0.35 : (esMotriz ? 4.4 : Math.min(DIST_BOGIE_STD, largoC * 0.36));

      const sombra = new THREE.Mesh(esMotriz ? gSombraMot : gSombraRem, matSombraTren);
      sombra.position.y = 0.008;
      // Avril: cada coche lleva el rodal de su extremo trasero; el primero, además, el delantero
      const bog1 = !talgo ? crearBogie() : i === 1 ? montarRodadura(gRodalBast, gRodalRued) : null;
      const bog2 = talgo ? montarRodadura(gRodalBast, gRodalRued) : crearBogie();
      bog1?.position.set(dBogie, 0, 0); bog2.position.set(-dBogie, 0, 0);
      sombra.position.x = xCaja;
      c.add(sombra, bog2);
      if (bog1) c.add(bog1);

      const carroceria = new THREE.Group();
      carroceria.position.y = 0.78;
      const caja = new THREE.Mesh(esMotriz ? gCajaMot : gCajaRem, matCuerpo);
      caja.castShadow = true;
      const techo = new THREE.Mesh(esMotriz ? gTechoMot : gTechoRem, matTecho);
      techo.position.y = altoC - 0.16;
      const bajos = new THREE.Mesh(esMotriz ? gBajosMot : gBajosRem, matBajos);
      bajos.position.y = 0.04;
      const carenado = new THREE.Mesh(gCarenado, matTecho);
      carenado.position.y = altoC + 0.24;
      for (const m of [caja, techo, bajos, carenado]) m.position.x = xCaja;
      carroceria.add(caja, techo, bajos, carenado);

      // Paneles laterales con librea, ventanillas reales y puertas del operador
      const gPanel = esMotriz ? gPanelMot : gPanelRem;
      const matPanel = esMotriz ? matLatMotriz : matLatRemolque;
      const panD = new THREE.Mesh(gPanel, matPanel);
      panD.position.set(xCaja, altoC * 0.46, 1.474);
      const panI = new THREE.Mesh(gPanel, matPanel);
      panI.position.set(xCaja, altoC * 0.46, -1.474);
      panI.rotation.y = Math.PI;
      carroceria.add(panD, panI);

      if (i < nCoches - 1) {
        const fuelle = new THREE.Mesh(gFuelle, matFuelle);
        fuelle.position.set(-(largoC * 0.5 + pasoGap * 0.5), 1.32, 0);
        carroceria.add(fuelle);
      }

      if (esMotriz) {
        const cabeza = new THREE.Group();
        cabeza.position.x = xCaja + dirM * largoMotriz * 0.5;
        if (dirM < 0) cabeza.rotation.y = Math.PI;
        const chapa = new THREE.Mesh(morro.chapa, matCuerpo);
        chapa.castShadow = true;
        cabeza.add(chapa, new THREE.Mesh(morro.luna, matLuna), new THREE.Mesh(morro.faldon, matBajos));
        for (const g of morro.faros) cabeza.add(new THREE.Mesh(g, i === 0 ? matFoco : matPilotoRojo));
        if (i === 0) {   // de aquí salen la luz y el haz nocturnos (js/luces.js)
          cabeza.userData.faros = morro.faros.map((g) => { g.computeBoundingBox(); return g.boundingBox.getCenter(new THREE.Vector3()); });
          tren.userData.frente = cabeza;
        }
        for (const g of morro.franja) cabeza.add(new THREE.Mesh(g, matFranja));
        if (morro.librea) cabeza.add(new THREE.Mesh(morro.librea.techo, matTecho), new THREE.Mesh(morro.librea.banda, matBanda), new THREE.Mesh(morro.librea.filetes, matFranja));
        carroceria.add(cabeza);
        if (i === nCoches - 1) {
          const panto = crearPantografo(altoMotriz + 0.28);
          panto.position.set(2.0, 0, 0);
          carroceria.add(panto);
          pantoCoche = panto;
        }
      }

      if (avril && i === 3) {
        const int = crearInterior({ texPantalla: pantallaVisorLav(), texMovil: pantallaMiPk() });
        int.grupo.visible = false;
        carroceria.add(int.grupo);
        // Por dentro la carrocería no debe tapar las ventanas: solo sus caras exteriores
        caja.material = matCuerpo.clone(); caja.material.side = THREE.FrontSide;
        interior = { ...int, coche: c, carroceria };
      }
      c.add(carroceria);
      const ud = {
        capa: 'Circulación Alta Velocidad',
        nombre: lib.nombre,
        info: `${lib.nombre} · Composición articulada con bogies UIC 1.435 mm sobre cabeza de carril UIC 60 y pantógrafo en contacto con hilo a 5,30 m.`,
      };
      c.userData = ud;
      carroceria.userData = ud;
      c.traverse((n) => { if (n.isMesh && !n.userData?.capa) n.userData = ud; });
      c.userData.bog1 = bog1;
      c.userData.bog2 = bog2;
      c.userData.carroceria = carroceria;
      c.userData.panto = pantoCoche;
      c.userData.offsetX = offsetsX[i];
      c.userData.distBogie = dBogie;
      c.userData.esMotriz = esMotriz;
      c.userData.esCola = i === nCoches - 1;
      c.userData.tieneInterior = Boolean(avril && i === 3);
      c.userData.tipoTren = tipo;
      tren.add(c);
      coches.push(c);
    }
    const semilargo = Math.max(...offsetsX.map(Math.abs)) + 13;
    return { grupo: tren, coches, interior, semilargo };
  }

  const faroCabina = new THREE.SpotLight(0xfff5d6, 0, 260, 0.44, 0.45, 1.1);
  escena.add(faroCabina, faroCabina.target);

  const PARADAS_CORREDOR = [
    { pk: 435650, nombre: 'Villena AV', espera: 14 },
    { pk: 485905, nombre: 'Alicante-Terminal', espera: 16, enTopes: true },
  ];
  // Topes de las vías de alta velocidad de Alicante. El PK del tren es el de su centro: para a 12 m de los topes según su largo
  const PK_TOPES = 485977;
  const pkCentroMax = (tr) => PK_TOPES - 4 - (tr.modelo.semilargo || 100);
  const pkParada = (par, tr) => (par.enTopes ? pkCentroMax(tr) - 8 : par.pk);

  const flota = [
    { pk: pkArranque - 420, sentido: 1, velBase: 83.3, velActual: 69.4, viaSigno: -1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren('ave') },
    { pk: pkArranque + 320, sentido: -1, velBase: 83.3, velActual: 69.4, viaSigno: 1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren('iryo') },
    { pk: 355400, sentido: 1, velBase: 83.3, velActual: 75.0, viaSigno: -1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren('ouigo') },
    { pk: 465200, sentido: -1, velBase: 75.0, velActual: 64.0, viaSigno: 1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren('avant') },
    { pk: 405000, sentido: 1, velBase: 83.3, velActual: 72.0, viaSigno: -1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren('avlo') },
  ];
  for (const tr of flota) grupoFlota.add(tr.modelo.grupo);

  // Los trenes se dibujan con la librea y el largo reales de cada composición. Antes se sustituía cada coche por un
  // modelo de Blender (modelos/tren_*.glb), que nunca se publicó: era blanco (librea antigua) y de largo fijo.

  function actualizarFlota(dt, pkTerminal, trenSeguido = null) {
    for (const tr of flota) {
      if (tr === trenSeguido || tr.real) continue;
      const pkTope = pkCentroMax(tr) - 6;
      if (tr.paradaTimer > 0) {
        tr.paradaTimer = Math.max(0, tr.paradaTimer - dt);
        tr.velActual = 0;
        tr.estadoTxt = `Estacionado en ${tr.ultimaParada?.nombre || 'estación'} (${Math.ceil(tr.paradaTimer)} s)`;
        continue;
      }

      const vLimMs = Eje3D.velocidadFrenado(tr.pk, tr.sentido) / 3.6;
      let vObj = Math.min(tr.velBase, vLimMs);
      let proxParada = null;

      // Cantonamiento ERTMS: mantener distancia de seguridad respecto al tren precedente en la misma vía
      let minDist = Infinity;
      for (const otro of flota) {
        if (otro === tr || otro.viaSigno !== tr.viaSigno || otro.sentido !== tr.sentido) continue;
        const dOtro = (otro.pk - tr.pk) * tr.sentido;
        if (dOtro > 0 && dOtro < minDist) minDist = dOtro;
      }
      if (minDist < 2200) {
        vObj = Math.min(vObj, Math.sqrt(2 * 0.45 * Math.max(0, minDist - 340)));
      }

      for (const par of PARADAS_CORREDOR) {
        const d = (pkParada(par, tr) - tr.pk) * tr.sentido;
        if (d >= -10 && d < 1200 && tr.ultimaParada !== par) {
          proxParada = par;
          if (d <= 12) {
            tr.paradaTimer = par.espera;
            tr.ultimaParada = par;
            tr.velActual = 0;
            vObj = 0;
          } else {
            vObj = Math.min(vObj, Math.max(6, Math.sqrt(2 * 0.55 * d)));
          }
          break;
        }
      }
      if (tr.ultimaParada && Math.abs(tr.pk - tr.ultimaParada.pk) > 1600) {
        tr.ultimaParada = null;
      }

      if (tr.paradaTimer <= 0) {
        const acel = vObj > tr.velActual ? 0.52 : 0.72;
        if (tr.velActual < vObj) tr.velActual = Math.min(vObj, tr.velActual + acel * 12 * dt);
        else tr.velActual = Math.max(vObj, tr.velActual - acel * 12 * dt);

        tr.pk += tr.sentido * tr.velActual * dt;
        if (tr.pk > pkTope) { tr.pk = pkTope; tr.sentido = -1; tr.velActual = Math.min(tr.velActual, 22); }
        if (tr.pk < Eje3D.pkIni + 200) { tr.pk = Eje3D.pkIni + 200; tr.sentido = 1; tr.velActual = Math.min(tr.velActual, 22); }

        const kmh = Math.round(tr.velActual * 3.6);
        tr.estadoTxt = proxParada ? `Aproximación a ${proxParada.nombre} · ${kmh} km/h` : `En marcha · ${kmh} km/h`;
      }
      posicionarTren(tr);
    }
  }

  const _uX = new THREE.Vector3(), _uY = new THREE.Vector3(), _uZ = new THREE.Vector3(), _vUp = new THREE.Vector3(0, 1, 0), _matCoche = new THREE.Matrix4();
  const semiejeEnPk = (pk, sep) => {
    const base = sep * 0.5;
    if (pk < 435050 || pk > 436050) return base;
    let u = 1;
    if (pk < 435280) { const t = (pk - 435050) / 230; u = t * t * (3 - 2 * t); }
    else if (pk > 435820) { const t = 1 - (pk - 435820) / 230; u = t * t * (3 - 2 * t); }
    return base + (8.7 - base) * u;
  };
  function posicionarTren(tr) {
    const nC = tr.modelo.coches.length, pkTren = Math.min(tr.pk, pkCentroMax(tr));
    for (let i = 0; i < nC; i++) {
      const coche = tr.modelo.coches[i];
      const dBogie = coche.userData.distBogie || DIST_BOGIE_STD;
      const pkC = Math.max(Eje3D.pkIni + dBogie + 1, Math.min(Eje3D.pkFin - dBogie - 1, pkTren + tr.sentido * (coche.userData.offsetX || 0)));
      const pkDel = pkC + tr.sentido * dBogie;
      const pkTras = pkC - tr.sentido * dBogie;
      const pD = Eje3D.enPk(pkDel);
      const pT = Eje3D.enPk(pkTras);
      const pM = Eje3D.enPk(pkC);
      const offD = tr.viaSigno * semiejeEnPk(pkDel, pD.sep);
      const offT = tr.viaSigno * semiejeEnPk(pkTras, pT.sep);
      const wD = W(pD.E + (-pD.ty) * offD, pD.N + pD.tx * offD, pD.Z + 0.022);
      const wT = W(pT.E + (-pT.ty) * offT, pT.N + pT.tx * offT, pT.Z + 0.022);

      coche.position.copy(wD).add(wT).multiplyScalar(0.5);
      _uX.copy(wD).sub(wT).normalize();
      _uZ.crossVectors(_uX, _vUp).normalize();
      _uY.crossVectors(_uZ, _uX).normalize();
      _matCoche.makeBasis(_uX, _uY, _uZ);
      coche.quaternion.setFromRotationMatrix(_matCoche);

      const yawCuerda = Math.atan2(-_uX.z, _uX.x);
      const normAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      if (coche.userData.bog1) coche.userData.bog1.rotation.y = normAng(Math.atan2(pD.ty * tr.sentido, pD.tx * tr.sentido) - yawCuerda);
      if (coche.userData.bog2) coche.userData.bog2.rotation.y = normAng(Math.atan2(pT.ty * tr.sentido, pT.tx * tr.sentido) - yawCuerda);
      if (coche.userData.carroceria) coche.userData.carroceria.rotation.x = -pM.peralte * tr.sentido * 0.55;
      if (coche.userData.panto && Catenaria) seguirHilo(tr, coche, pkC);
    }
  }
  // El hilo de contacto, en zigzag, pasa por el pantógrafo a un lado u otro del centro: la marca de contacto sigue ese
  // punto sobre las bandas de carbón (±20 cm en los apoyos) y, con el tren lanzado, salta de vez en cuando un arco
  const _pH = new THREE.Vector3();
  function seguirHilo(tr, coche, pkC) {
    const panto = coche.userData.panto, ct = panto.userData.contacto;
    const pkP = pkC + tr.sentido * 2.0;
    const m = Eje3D.enPk(pkP);
    const off = tr.viaSigno * semiejeEnPk(pkP, m.sep) + Catenaria.descentramiento(pkP, tr.viaSigno);
    _pH.copy(W(m.E - m.ty * off, m.N + m.tx * off, m.Z + 5.30));
    coche.updateMatrixWorld(true);
    panto.worldToLocal(_pH);
    const z = Math.max(-0.52, Math.min(0.52, _pH.z));
    ct.marca.position.z = z;
    ct.chispa.position.z = z;
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - (ct.tAnt || ahora)) / 1000);
    ct.tAnt = ahora;
    const v = tr.velActual || 0;
    if (ct.t > 0) { ct.t -= dt; ct.chispa.scale.setScalar(0.5 + Math.random()); }
    else if (v > 30 && Math.random() < dt * 0.6 * (v / 83)) ct.t = 0.05 + Math.random() * 0.06;
    ct.chispa.visible = ct.t > 0;
  }
  for (const tr of flota) posicionarTren(tr);

  /** Tren real (Renfe en tiempo real): lo mueve tiempo-real.js, no la simulación. */
  function crearTrenReal({ tipo = 'ave', pk, sentido = 1 }) {
    const tr = { real: true, pk, sentido, velBase: 0, velActual: 0, viaSigno: sentido > 0 ? -1 : 1, paradaTimer: 0, ultimaParada: null, estadoTxt: 'En marcha', modelo: crearModeloTren(tipo) };
    flota.push(tr);
    grupoFlota.add(tr.modelo.grupo);
    posicionarTren(tr);
    return tr;
  }
  function quitarTren(tr) {
    const i = flota.indexOf(tr);
    if (i >= 0) flota.splice(i, 1);
    grupoFlota.remove(tr.modelo.grupo);
    const matsCompartidos = new Set([matFoco, matPilotoRojo]);
    tr.modelo.grupo.traverse((n) => {
      if (n.isMesh) {
        if (n.geometry && !n.geometry.userData?.compartida) n.geometry.dispose();
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        for (const m of mats) {
          if (m && !matsCompartidos.has(m) && !m.userData?.compartida) {
            m.map?.dispose();
            if (m.emissiveMap && m.emissiveMap !== m.map) m.emissiveMap.dispose();
            MATS_LATERAL.delete(m);
            m.dispose();
          }
        }
      }
    });
  }

  return { grupoFlota, flota, faroCabina, posicionarTren, actualizarFlota, crearTrenReal, quitarTren };
}
