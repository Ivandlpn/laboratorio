import * as THREE from 'three';

// Ménsula de catenaria tendida de punto a punto en cada apoyo: tubo principal inclinado hasta el sustentador, tirante,
// tubo de atirantado con su brazo al hilo de contacto, aisladores en línea con los tubos y abrazaderas al poste.
// Alcance y descentramiento salen de la posición del poste (cartografía) y del zigzag; la forma, los diámetros y las
// alturas de las rótulas son los habituales, SUPUESTOS (no hay plano ni foto del modelo montado en la línea).
const H_ROTULA = 5.55, H_HILO = 5.30, H_ATIRANTADO = 5.74, LARGO_AISLADOR = 0.52;

/** Tubo de 1 m y radio 1 a lo largo de X: cada instancia le da su largo y su radio. */
export const GEO_TUBO = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2);
  g.userData.compartida = true;
  return g;
})();

const EJE_X = new THREE.Vector3(1, 0, 0), EJE_Y = new THREE.Vector3(0, 1, 0);

/**
 * @param {object} inst  listas de matrices de la tesela (tuboMensula, aislador, abrazadera, grapaSust)
 * @param {(E:number, N:number, Z:number) => number[]} L  UTM → coordenadas locales de la tesela
 */
export function crearTendedorMensulas(inst, L) {
  const punto = (E, N, Z) => new THREE.Vector3(...L(E, N, Z));
  function entre(a, b, radio = 1, largo = a.distanceTo(b)) {
    const x = b.clone().sub(a).normalize(), z = new THREE.Vector3().crossVectors(x, Math.abs(x.y) > 0.99 ? EJE_X : EJE_Y).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    return new THREE.Matrix4().makeBasis(x.multiplyScalar(largo), y.multiplyScalar(radio), z.multiplyScalar(radio)).setPosition(a.clone().add(b).multiplyScalar(0.5));
  }
  const tubo = (a, b, r) => { if (a.distanceToSquared(b) > 1e-4) inst.tuboMensula.push(entre(a, b, r)); };
  /** Aislador que sale de «a» hacia «b»; devuelve dónde acaba. */
  function aislador(a, b) {
    const fin = a.clone().add(b.clone().sub(a).setLength(LARGO_AISLADOR));
    inst.aislador.push(entre(a, fin, 1, 1));
    return fin;
  }
  /** Pieza con su cara +Z mirando en la dirección UTM (dE, dN). */
  const orientada = (p, dE, dN) => new THREE.Matrix4().makeRotationY(Math.atan2(dE, -dN)).setPosition(p);
  const abrazadera = (E, N, Z, dE, dN) => inst.abrazadera.push(orientada(punto(E, N, Z), dE, dN));

  /**
   * poste [E, N] · hilo [E, N] del contacto en el apoyo · Z cota de carril · hSust altura del sustentador
   * haciaPoste: el brazo tira del hilo hacia el poste (si no, hacia el lado contrario) · rotula: del eje del poste al bulón
   */
  function mensula({ poste, hilo, Z, hSust = 6.46, haciaPoste = true, rotula = 0.24, conAbrazadera = true }) {
    const D = Math.hypot(poste[0] - hilo[0], poste[1] - hilo[1]);
    if (D < 1) return;
    const uE = (poste[0] - hilo[0]) / D, uN = (poste[1] - hilo[1]) / D;
    const P = (t, h) => punto(hilo[0] + uE * t, hilo[1] + uN * t, Z + h);   // t: metros desde el hilo hacia el poste
    const hAlta = hSust + 0.3, tR = D - rotula;
    const baja = P(tR, H_ROTULA), alta = P(tR, hAlta), cabeza = P(0, hSust - 0.05);
    tubo(aislador(baja, cabeza), cabeza, 0.03);
    tubo(aislador(alta, cabeza), cabeza, 0.018);
    // Tubo de atirantado: nace en el tubo principal, se cuelga del sustentador y sujeta el brazo
    const tNace = tR * (1 - (H_ATIRANTADO - H_ROTULA) / (hSust - 0.05 - H_ROTULA));
    const lado = haciaPoste ? 1 : -1, tBrazo = Math.min(1.05, tNace - 0.15) * (haciaPoste ? 1 : 1.05 / Math.max(0.6, Math.min(1.05, tNace - 0.15)));
    const pBrazo = P(lado * tBrazo, H_ATIRANTADO), punta = P(haciaPoste ? 0.1 : -tBrazo - 0.12, H_ATIRANTADO);
    tubo(P(tNace, H_ATIRANTADO), punta, 0.021);
    tubo(punta, cabeza, 0.004);
    const codo = P(lado * tBrazo, H_HILO + 0.16);
    tubo(pBrazo, codo, 0.013);
    tubo(codo, P(0, H_HILO + 0.02), 0.011);
    inst.grapaSust.push(orientada(P(0, hSust), -uE, -uN));
    if (conAbrazadera) for (const h of [H_ROTULA, hAlta]) abrazadera(poste[0], poste[1], Z + h, -uE, -uN);
  }

  /**
   * Ménsula de dos vías (estaciones): brazo alto desde el poste con tirante, y de él una bajante junto a cada vía con su
   * ménsula corta. `hilos`: los dos hilos de contacto, del más cercano al poste al más lejano.
   */
  function mensulaDoble({ poste, hilos, Z }) {
    const lejos = hilos[1], D = Math.hypot(lejos[0] - poste[0], lejos[1] - poste[1]), uE = (lejos[0] - poste[0]) / D, uN = (lejos[1] - poste[1]) / D;
    const P = (t, h) => punto(poste[0] + uE * t, poste[1] + uN * t, Z + h);
    const H_BRAZO = 7.25, BAJANTE = 1.75, tFin = D - BAJANTE;
    tubo(P(0.12, H_BRAZO), P(tFin + 0.15, H_BRAZO), 0.055);
    tubo(P(0.12, H_BRAZO + 0.75), P(tFin * 0.72, H_BRAZO), 0.02);
    for (const h of [H_BRAZO, H_BRAZO + 0.75]) abrazadera(poste[0], poste[1], Z + h, uE, uN);
    for (const hilo of hilos) {
      const t = Math.hypot(hilo[0] - poste[0], hilo[1] - poste[1]) - BAJANTE;
      if (t < 0.4) { mensula({ poste, hilo, Z }); continue; }
      tubo(P(t, H_BRAZO + 0.06), P(t, H_ROTULA - 0.25), 0.045);
      mensula({ poste: [poste[0] + uE * t, poste[1] + uN * t], hilo, Z, rotula: 0.05, conAbrazadera: false });
    }
  }

  /** Aislador inclinado que sujeta el feeder por el lado de campo del poste (si la separación lo permite). */
  function soporteFeeder(poste, feeder, Z, hFeeder) {
    const g = Math.hypot(feeder[0] - poste[0], feeder[1] - poste[1]) - 0.12;
    if (g < 0.1 || g > 0.5) return;
    const k = 0.12 / (g + 0.12), h = hFeeder - Math.sqrt(LARGO_AISLADOR ** 2 - g * g);
    aislador(punto(poste[0] + (feeder[0] - poste[0]) * k, poste[1] + (feeder[1] - poste[1]) * k, Z + h), punto(feeder[0], feeder[1], Z + hFeeder));
  }

  return { mensula, mensulaDoble, abrazadera, soporteFeeder };
}
