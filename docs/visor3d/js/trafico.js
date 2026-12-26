import * as THREE from 'three';
import { crearVehiculo, rodar } from './vehiculos.js';

/*
 * Tráfico de las carreteras y caminos cargados (SUPUESTO: los vehículos son ilustrativos; el trazado, el ancho y la rasante por los
 * que ruedan son los de la cartografía, js/viales.js). El tipo sale de la capa de Adif:
 *   - autovía: coches, furgonetas, camiones y autobuses, en el sentido de cada calzada
 *   - carretera o calle: coches y furgonetas, algún camión, autobús y ciclista
 *   - camino: tractores, ciclistas, personas andando y algún coche
 * Van por la derecha, frenan en las curvas, guardan distancia y, donde acaba una carretera, siguen por la que empieza al lado.
 */
const RADIO = 1300;                 // m alrededor de la cámara
const VEL = { coche: 25, furgoneta: 23, autobus: 22, camion: 21, tractor: 6.5, bici: 5, peaton: 1.35 };
const TOPE = { a: 30, c: 17, r: 8 };
const ANCHO = { coche: 1.85, furgoneta: 2, autobus: 2.55, camion: 2.55, tractor: 2.2, bici: 0.6, peaton: 0.6 };
const HUECO = { a: 95, c: 170, r: 650 };      // m de carretera por vehículo
const NOMBRE = { coche: 'Turismo', furgoneta: 'Furgoneta', autobus: 'Autobús', camion: 'Camión articulado', tractor: 'Tractor', bici: 'Ciclista', peaton: 'Persona andando' };
const TIPO = { a: 'autovía', c: 'carretera', r: 'camino' };
const ALTO = { a: 0.06, c: 0.06, r: 0.045 };

export function crearTrafico({ escena, W, vialesPorKm, reducido = false }) {
  const grupo = new THREE.Group();
  grupo.name = 'Tráfico';
  escena.add(grupo);
  const MAXIMO = reducido ? 12 : 26;
  let semilla = 4242;
  const rnd = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

  // ---- Rutas: cada vial entero, uniendo sus trozos de los km cargados ----
  let rutas = new Map(), firma = '';
  function montarRutas() {
    const f = [...vialesPorKm.keys()].sort().join();
    if (f === firma) return;
    firma = f;
    const trozos = new Map();
    for (const lista of vialesPorKm.values()) for (const v of lista) { if (!trozos.has(v.i)) trozos.set(v.i, []); trozos.get(v.i).push(v); }
    const nuevas = new Map();
    for (const [i, ts] of trozos) {
      ts.sort((a, b) => a.V[0].s - b.V[0].s);
      // Trozos seguidos forman una ruta; si falta un km por medio, empieza otra
      let P = null;
      const cierra = () => { if (P && P.length > 5 && P[P.length - 1].s - P[0].s > 30) nuevas.set(`${i}:${Math.round(P[0].s)}`, hacerRuta(`${i}:${Math.round(P[0].s)}`, ts[0], P)); P = null; };
      for (const t of ts) {
        if (P && Math.abs(t.V[0].s - P[P.length - 1].s) < 1) P.push(...t.V.slice(1)); else { cierra(); P = t.V.slice(); }
      }
      cierra();
    }
    rutas = nuevas;
    for (const a of [...agentes]) if (!recolocar(a)) quitar(a);
  }
  function hacerRuta(id, v, P) {
    const n = P.length, tope = new Float32Array(n);
    let ancho = 0;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], giro = Math.abs(Math.atan2(a.nx * b.ny - a.ny * b.nx, a.nx * b.nx + a.ny * b.ny)), l = Math.max(1, b.s - a.s);
      tope[i] = Math.min(TOPE[v.t], Math.max(2.6, Math.sqrt(1.9 * l / Math.max(1e-4, giro))));    // 1,9 m/s² de lateral
      ancho += (P[i].wi + P[i].wd) / n;
    }
    for (let i = n - 2; i >= 0; i--) tope[i] = Math.min(tope[i], Math.sqrt(tope[i + 1] ** 2 + 2 * 1.6 * (P[i + 1].s - P[i].s)));     // frenada
    const inv = tope.slice();
    for (let i = 1; i < n; i++) inv[i] = Math.min(inv[i], Math.sqrt(inv[i - 1] ** 2 + 2 * 1.6 * (P[i].s - P[i - 1].s)));
    return { id, t: v.t, d: v.d, P, ancho, s0: P[0].s, s1: P[n - 1].s, tope, inv, cerrada: Math.hypot(P[0].E - P[n - 1].E, P[0].N - P[n - 1].N) < 6 };
  }
  // Los agentes siguen por su vial cuando cambian los km cargados
  function recolocar(a) {
    const i = a.ruta.id.split(':')[0];
    for (const r of rutas.values()) if (r.id.split(':')[0] === i && a.s >= r.s0 && a.s <= r.s1) { a.ruta = r; return true; }
    return false;
  }
  const indice = (r, s) => { let a = 0, b = r.P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (r.P[m].s <= s) a = m; else b = m; } return a; };
  /** Punto de la ruta a la distancia s y `lat` metros a la derecha del sentido de marcha; [E, N, Z] */
  function enRuta(r, s, sentido, latFn) {
    const i = indice(r, s), a = r.P[i], b = r.P[i + 1], u = Math.min(1, Math.max(0, (s - a.s) / ((b.s - a.s) || 1)));
    const mz = (k) => a[k] + (b[k] - a[k]) * u, lat = latFn(mz('wi'), mz('wd')) * -sentido;       // la normal mira a la izquierda
    return [mz('E') + mz('nx') * lat, mz('N') + mz('ny') * lat, mz('Z') + ALTO[r.t]];
  }

  // ---- Agentes ----
  const agentes = [];
  function elegir(r) {
    const u = rnd();
    if (r.t === 'a') return u < 0.62 ? 'coche' : u < 0.74 ? 'furgoneta' : u < 0.95 ? 'camion' : 'autobus';
    if (r.t === 'c') return r.ancho < 4.6 ? (u < 0.7 ? 'coche' : u < 0.85 ? 'furgoneta' : 'bici') : u < 0.68 ? 'coche' : u < 0.84 ? 'furgoneta' : u < 0.9 && r.ancho > 6 ? 'camion' : u < 0.94 && r.ancho > 6 ? 'autobus' : 'bici';
    return u < 0.3 ? 'tractor' : u < 0.52 ? 'bici' : u < 0.8 ? 'peaton' : 'coche';
  }
  /** Desplazamiento a la derecha del centro del carril según el ancho a cada lado del eje dibujado (en el sentido de marcha). */
  function carril(a) {
    const r = a.ruta, w = ANCHO[a.clase], borde = a.clase === 'peaton' || a.clase === 'bici';
    return (wi, wd) => {
      const der = a.sentido > 0 ? wd : wi, izq = a.sentido > 0 ? wi : wd, tot = der + izq;
      if (borde) return der - 0.55;
      if (r.d) {                                             // calzada de un solo sentido: arcenes de 2,5 y 1 m en autovía
        const ad = r.t === 'a' ? Math.min(2.5, tot * 0.22) : 0.5, ai = r.t === 'a' ? Math.min(1, tot * 0.09) : 0.5, util = tot - ad - ai, n = Math.max(1, Math.round(util / 3.6));
        return der - ad - util / n * (Math.min(a.pista, n - 1) + 0.5);
      }
      return (der - izq) / 2 + (tot < 5 ? Math.min(0.35, Math.max(0, tot / 2 - w / 2)) : Math.min(tot / 4, tot / 2 - w / 2 - 0.35));
    };
  }
  function crear(r, s) {
    const clase = elegir(r), obj = crearVehiculo(clase, rnd), extra = obj.userData;
    const a = { obj, clase, ruta: r, s, sentido: r.d || (rnd() < 0.5 ? 1 : -1), pista: r.t === 'a' && clase !== 'camion' && rnd() < 0.35 ? 1 : 0, vel: VEL[clase] * (0.88 + rnd() * 0.24), v: 0, largo: extra.largo || 1.8, fase: rnd() * 6, enlace: 0, nuevo: true };
    a.v = Math.min(a.vel, TOPE[r.t]);
    const ficha = {
      capa: 'Tráfico (supuesto)', nombre: `${NOMBRE[clase]} en ${TIPO[r.t]}`,
      info: `${r.t === 'a' ? 'Autovía' : r.t === 'c' ? 'Carretera' : 'Camino'} de ${r.ancho.toFixed(1)} m de ancho medido en la cartografía. El vehículo es ilustrativo: modelo genérico, sin marca.`,
    };
    obj.traverse((n) => { if (n.isMesh) n.userData = { ...ficha, R: n.userData.R }; });
    obj.userData = { ...extra, ...ficha };
    grupo.add(obj);
    agentes.push(a);
    return a;
  }
  // Las geometrías y los materiales son compartidos entre vehículos: aquí solo se suelta el objeto
  function quitar(a) { grupo.remove(a.obj); agentes.splice(agentes.indexOf(a), 1); }

  const UTM = { E: 0, N: 0, lista: false };
  const lejos = (E, N) => Math.hypot(E - UTM.E, N - UTM.N);
  function poblar(primera) {
    // Puntos de aparición: estaciones de las rutas cercanas, con más peso cuanto más tráfico lleva la vía
    const sitios = [];
    for (const r of rutas.values()) {
      let largo = 0, cerca = null;
      for (let i = 0; i < r.P.length; i += 8) {
        const d = lejos(r.P[i].E, r.P[i].N);
        if (d < RADIO) { largo += 24; if (!cerca || d < cerca) cerca = d; }
      }
      if (largo) sitios.push({ r, n: Math.max(cerca < 500 && r.t !== 'r' ? 1 : 0, largo / HUECO[r.t]), cerca });
    }
    sitios.sort((a, b) => a.cerca - b.cerca);
    let total = 0;
    for (const { r, n } of sitios) {
      if (total >= MAXIMO) break;
      const quiere = Math.min(MAXIMO - total, Math.floor(n + (parseInt(r.id, 10) * 0.618) % 1), r.t === 'a' ? 7 : 4);
      total += quiere;
      let hay = agentes.filter((a) => a.ruta === r).length;
      for (let k = 0; hay < quiere && k < 6; k++) {
        const i = Math.floor(rnd() * (r.P.length - 1)), q = r.P[i], d = lejos(q.E, q.N);
        // Con la escena ya a la vista, los nuevos aparecen lejos
        if (d > RADIO || (!primera && d < 420) || agentes.some((a) => a.ruta === r && Math.abs(a.s - q.s) < 28)) continue;
        if (agentes.length >= MAXIMO) return;
        crear(r, q.s + rnd() * 2); hay++;
      }
    }
  }
  /** Al acabarse la carretera: la que pasa o empieza a menos de 9 m, a ser posible sin dar la vuelta. */
  function seguir(a, E, N, dx, dy) {
    let mejor = null;
    for (const r of rutas.values()) {
      if (r === a.ruta || (r.t === 'r' && a.ruta.t !== 'r' && !['tractor', 'bici', 'peaton'].includes(a.clase))) continue;
      const A = r.P[0], B = r.P[r.P.length - 1];
      if (r.P.length > 60 && Math.min(Math.hypot(A.E - E, A.N - N), Math.hypot(B.E - E, B.N - N)) > r.s1 - r.s0 + 20) continue;
      for (let i = 0; i < r.P.length; i++) {
        const q = r.P[i], d = Math.hypot(q.E - E, q.N - N);
        if (d > 9 + Math.max(q.wi, q.wd) * 0.5) continue;
        for (const s of r.d ? [r.d] : [1, -1]) {
          if ((s > 0 ? r.s1 - q.s : q.s - r.s0) < 25) continue;
          const c = (q.ny * dx - q.nx * dy) * s, nota = d - 7 * c + rnd() * 3;       // tangente = (ny, -nx)
          if (c > -0.3 && (!mejor || nota < mejor.nota)) mejor = { r, s: q.s, sentido: s, nota };
        }
      }
    }
    return mejor;
  }

  const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _arriba = new THREE.Vector3(0, 1, 0);
  let t = 0, tRev = -9;
  function actualizar(dt, utm) {
    if (!grupo.visible) return;
    dt = Math.min(dt, 0.1); t += dt;
    if (utm) {
      const salto = !UTM.lista || Math.hypot(utm.E - UTM.E, utm.N - UTM.N) > 600;
      UTM.E = utm.E; UTM.N = utm.N; UTM.lista = true;
      if (salto) { for (const a of [...agentes]) if (lejos(a.ruta.P[indice(a.ruta, a.s)].E, a.ruta.P[indice(a.ruta, a.s)].N) > RADIO) quitar(a); }
      if (t - tRev > 1.2 || salto) { const antes = rutas.size; montarRutas(); poblar(salto || !antes || rutas.size !== antes && agentes.length < 4); tRev = t; }
    }
    for (const a of [...agentes]) {
      const r = a.ruta, i = indice(r, a.s);
      let obj = Math.min(a.vel, (a.sentido > 0 ? r.tope : r.inv)[i]);
      // Distancia con el de delante
      for (const b of agentes) {
        if (b === a || b.ruta !== r || b.sentido !== a.sentido || b.pista !== a.pista || (b.clase === 'peaton' || b.clase === 'bici') !== (a.clase === 'peaton' || a.clase === 'bici')) continue;
        const libre = (b.s - a.s) * a.sentido - (a.largo + b.largo) / 2;
        if ((b.s - a.s) * a.sentido > 0 && libre < 6 + a.v * 1.6) obj = Math.min(obj, Math.max(0, b.v + (libre - 5 - a.v * 0.8) * 0.4));
      }
      a.v += Math.max(-4 * dt, Math.min(1.6 * dt, obj - a.v));
      a.s += a.v * dt * a.sentido;
      if (a.s > r.s1 || a.s < r.s0) {
        if (r.cerrada) a.s += a.s > r.s1 ? r.s0 - r.s1 : r.s1 - r.s0;
        const q = r.P[a.sentido > 0 ? r.P.length - 1 : 0], sig = r.cerrada && rnd() < 0.5 ? null : seguir(a, q.E, q.N, q.ny * a.sentido, -q.nx * a.sentido);
        if (sig) { a.ruta = sig.r; a.s = sig.s; a.sentido = sig.sentido; a.enlace = 1; a.desde = a.obj.position.clone(); a.v = Math.min(a.v, 7); a.dir = new THREE.Vector3(0, 0, 1).applyQuaternion(a.obj.quaternion); }
        else if (!r.cerrada) { quitar(a); continue; }
      }
      const lat = carril(a), media = Math.min(2.2, a.largo * 0.32);
      const S = (d) => Math.min(a.ruta.s1, Math.max(a.ruta.s0, a.s + d * a.sentido));
      const p = enRuta(a.ruta, S(-media), a.sentido, lat), d = enRuta(a.ruta, S(media), a.sentido, lat);
      if (lejos(p[0], p[1]) > RADIO + 150) { quitar(a); continue; }
      _p.copy(W(...p)); _a.copy(W(...d));
      const pos = _p.clone().add(_a).multiplyScalar(0.5);
      if (_a.distanceToSquared(_p) < 1e-3) continue;
      _m.lookAt(_a, _p, _arriba); _q.setFromRotationMatrix(_m);      // +Z hacia delante
      if (a.enlace > 0) {      // paso de una carretera a otra: curva suave entre las dos posiciones
        a.enlace = Math.max(0, a.enlace - dt / 1.6);
        const k = 1 - a.enlace, u = k * k * (3 - 2 * k);
        a.desde.addScaledVector(a.dir, a.v * dt * (1 - u));
        pos.lerpVectors(a.desde, pos, u);
      }
      const ds = a.nuevo ? 0 : a.v * dt;
      a.obj.position.copy(pos);
      a.obj.quaternion.slerp(_q, a.nuevo ? 1 : Math.min(1, dt * (a.enlace > 0 ? 4 : 9)));
      a.nuevo = false;
      rodar(a.obj, ds);
      a.obj.userData.animar?.(t + a.fase);
    }
  }
  return { grupo, actualizar, agentes, get rutas() { return rutas; } };
}
