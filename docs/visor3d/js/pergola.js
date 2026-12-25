import * as THREE from 'three';
import { Malla, cinta, cajaOrientada } from './geometria.js';
import { fmtPk } from './proyeccion.js';
import { origen as declarar } from './origen.js';

/**
 * Pérgolas: una carretera cruza la vía con mucho esviaje sobre una fila de vigas transversales apoyadas en dos muros.
 * Datos de `pergolas.json` (scripts/importar-pergolas.py). Este módulo dice al terreno dónde hay caja (el suelo queda a la
 * cota de la vía) y dónde va la calzada en terraplén, y construye muros, vigas, losa, asfalto y las vías que quedan debajo.
 */
const CANTO_VIGA = 0.95, GROSOR_MURO = 1.0, ALCANCE = 60;
const BERMA = 2.9;   // el terreno es una malla de 2 m: el terraplén empieza a esta distancia del muro para no atravesarlo

const interp = (t, x) => {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
  return t[t.length - 1][1];
};

export function crearPergolas(datos, Eje3D) {
  const lista = (datos?.pergolas || []).map((g) => {
    let E0 = Infinity, E1 = -Infinity, N0 = Infinity, N1 = -Infinity;
    for (const c of g.calzadas) for (const q of c) { E0 = Math.min(E0, q[0]); E1 = Math.max(E1, q[0]); N0 = Math.min(N0, q[1]); N1 = Math.max(N1, q[1]); }
    return { ...g, km: Math.floor(g.pk / 1000), E0: E0 - 30, E1: E1 + 30, N0: N0 - 30, N1: N1 + 30 };
  });
  /** Suelo dentro de la caja: bajo el balasto de la vía general o del ramal. */
  const sueloCaja = (g, c, q) => {
    if (c.der[0][1] < 0) return q.Z - 0.56;
    const [a, b] = g.vias[0], t = ((q.E - a[0]) * (b[0] - a[0]) + (q.N - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
    return a[2] + (b[2] - a[2]) * t - 0.56;
  };
  const enCajaDe = (g, q, margen = 0, lado = 0.1) => g.cajas.find((c) => q.pk >= c.pkIni - margen && q.pk <= c.pkFin + margen && q.of >= interp(c.der, q.pk) - lado && q.of <= interp(c.izq, q.pk) + lado);
  const cerca = (E, N) => lista.find((g) => E > g.E0 && E < g.E1 && N > g.N0 && N < g.N1);
  /** Cota de la calzada (o de su terraplén, talud 3H:2V) en un punto; -Infinity si queda lejos. */
  const cotaRelleno = (g, E, N) => {
    let mejor = -Infinity;
    for (const c of g.calzadas) {
      let d2 = Infinity, p = null;
      for (const q of c) { const d = (q[0] - E) ** 2 + (q[1] - N) ** 2; if (d < d2) { d2 = d; p = q; } }
      const fuera = Math.sqrt(d2) - p[3] / 2 - 1.2;
      if (fuera < 16) mejor = Math.max(mejor, p[2] - 0.12 - Math.max(0, fuera) * 0.66);
    }
    return mejor;
  };

  /** Corrige la cota del terreno `z` en (E, N); `q` es la proyección del punto sobre el eje. */
  function terreno(E, N, q, z) {
    const g = cerca(E, N);
    if (!g) return z;
    const pto = { pk: q.pk, of: q.of, Z: q.Z, E, N };
    const c = enCajaDe(g, pto, 3);
    if (c) return sueloCaja(g, c, pto);
    if (enCajaDe(g, pto, ALCANCE, BERMA)) return z;
    return Math.max(z, cotaRelleno(g, E, N));
  }

  /** ¿El punto cae dentro de una caja? Ahí la carretera, sus barreras y las vallas las dibuja la pérgola. */
  function dentro(E, N, margen = 1.2, lado = 0.1) {
    const g = cerca(E, N);
    return Boolean(g && enCajaDe(g, Eje3D.proyUTM(E, N), margen, lado));
  }
  /** ¿El eje de una carretera pasa tan cerca de la caja que su calzada la pisa? Ese tramo lo dibuja la pérgola. */
  const pisa = (E, N) => dentro(E, N, 8, 8);

  // El terreno (malla de 2 m) hace cuña al pie de los muros: dentro de las cajas se recorta
  const huecos = [];
  for (const g of lista) for (const c of g.cajas) {
    const n = 3, paso = (c.pkFin - c.pkIni) / n;
    for (let i = 0; i < n; i++) {
      const pk = c.pkIni + paso * (i + 0.5), m = Eje3D.enPk(pk), a = interp(c.der, pk), b = interp(c.izq, pk), of = (a + b) / 2;
      const E = m.E - m.ty * of, N = m.N + m.tx * of, s = sueloCaja(g, c, { pk, of, Z: m.Z, E, N });
      huecos.push({ E, N, z0: s + 0.12, z1: interp(c.z, pk) + 0.5, ax: m.tx, ay: m.ty, largo: paso, ancho: b - a + 0.8 });
    }
  }

  function construir(km, { grupo, L, anclaZ, cotaTerrenoUTM, mats }) {
    for (const g of lista) {
      if (g.km !== km || !grupo) continue;
      const mHorm = new Malla(), mViga = new Malla(), mFirme = new Malla(), mMarca = new Malla(), mBalasto = new Malla(), mTrav = new Malla(), mCarril = new Malla(), mAcera = new Malla();
      const en = (pk, of) => { const m = Eje3D.enPk(pk); return { E: m.E - m.ty * of, N: m.N + m.tx * of, tx: m.tx, ty: m.ty, Z: m.Z }; };
      for (const c of g.cajas) {
        const suelo = (pk, of) => { const p = en(pk, of); return sueloCaja(g, c, { pk, of, Z: p.Z, E: p.E, N: p.N }); };
        // Vigas transversales de muro a muro, todas con el paso y el ancho medidos
        for (let pk = c.viga[0]; pk + c.viga[2] <= c.pkFin + 0.3; pk += c.viga[1]) {
          const pc = pk + c.viga[2] / 2, a = interp(c.der, pc), b = interp(c.izq, pc), p = en(pc, (a + b) / 2), z = interp(c.z, pc), q = L(p.E, p.N, z);
          cajaOrientada(mViga, q[0], q[2], z - CANTO_VIGA - anclaZ, z - anclaZ, p.tx, -p.ty, c.viga[2], b - a + 0.6);
        }
        for (const [lado, s] of [[c.der, -1], [c.izq, 1]]) {
          // Muro de apoyo, con el remate por encima de las vigas
          const pts = [], alero = [], pie = [];
          for (let pk = c.pkIni; pk < c.pkFin + 3.9; pk += 4) {
            const k = Math.min(pk, c.pkFin), of = interp(lado, k), p = en(k, of + s * GROSOR_MURO / 2), z = interp(c.z, k);
            pts.push([p, suelo(k, of) - 0.8, z - CANTO_VIGA]); alero.push([p, z - CANTO_VIGA, z + 0.05]);
            const w = en(k, of - s * 0.55); pie.push(L(w.E, w.N, suelo(k, of) + 0.35));
          }
          for (const t of [pts, alero]) for (let i = 1; i < t.length; i++) {
            const [a, za, zb] = t[i - 1], b = t[i][0], l = Math.hypot(b.E - a.E, b.N - a.N), o = L((a.E + b.E) / 2, (a.N + b.N) / 2, 0);
            cajaOrientada(mHorm, o[0], o[2], za - anclaZ, zb - anclaZ, (b.E - a.E) / l, -(b.N - a.N) / l, l + 0.02, GROSOR_MURO);
          }
          cinta(mAcera, pie, 1.1, -0.9, 0);
          for (let pk = c.pkIni + 2; pk < c.pkFin; pk += 4) {
            const of = interp(lado, pk) + s * (GROSOR_MURO + BERMA / 2 - 0.1), p = en(pk, of), f = en(pk, of + s * BERMA / 2), z = Math.min(cotaTerrenoUTM(f.E, f.N), interp(c.z, pk)) - anclaZ, o = L(p.E, p.N, 0);
            cajaOrientada(mHorm, o[0], o[2], z - 0.8, z - 0.02, p.tx, -p.ty, 4.02, BERMA);
          }
          // Aletas: donde el terraplén de la carretera queda alto junto a la plataforma, fuera de la caja
          for (const [k0, dir] of [[c.pkIni, -1], [c.pkFin, 1]]) {
            const muro = [], berma = [];
            for (let d = 0; d <= ALCANCE; d += 3) {
              const pk = k0 + dir * d, of = interp(lado, k0), p = en(pk, of + s * 0.3), f = en(pk, of + s * (BERMA + 0.6)), w = en(pk, of + s * (0.6 + BERMA / 2));
              const z = Math.min(cotaTerrenoUTM(f.E, f.N) + 0.4, interp(c.z, k0) + 0.05);
              if (z < p.Z + 0.4) break;
              muro.push(L(p.E, p.N, z)); berma.push(L(w.E, w.N, z - 0.4));
            }
            if (muro.length < 2) continue;
            cinta(mHorm, muro, 0.6, -10.5, 0);
            cinta(mHorm, berma, BERMA, -1.2, 0);   // berma entre el muro y el terraplén
          }
        }
      }
      // Calzadas: losa sobre las vigas y asfalto en las cajas y en el tramo que queda entre ellas
      for (const c of g.calzadas) {
        const tramos = [];
        let t = [];
        c.forEach((q, i) => {
          const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = q[3] / 2 + 0.9;
const enObra = dentro(q[0], q[1], 9.5, 9.5);
          if (enObra) t.push({ q, nx, ny, w }); else { if (t.length > 1) tramos.push(t); t = []; }
        });
        if (t.length > 1) tramos.push(t);
        for (const tr of tramos) {
          const ancho = tr.reduce((s, x) => s + x.q[3], 0) / tr.length, desp = (o, dz) => tr.map(({ q, nx, ny }) => L(q[0] + nx * o, q[1] + ny * o, q[2] + dz));
          cinta(mHorm, desp(0, 0), ancho + 1.8, -0.3, 0);
          // Cara inferior de la losa, que se ve desde la vía entre viga y viga
          const izq = desp(ancho / 2 + 0.9, -0.3), der = desp(-ancho / 2 - 0.9, -0.3);
          let prev = null;
          izq.forEach((p, i) => { const v = [mHorm.v(...p), mHorm.v(...der[i])]; if (prev) mHorm.quad(prev[0], v[0], v[1], prev[1]); prev = v; });
          cinta(mFirme, desp(0, 0), ancho, -0.02, 0.05, 0, 0.15);
          for (const s of [-1, 1]) {
            cinta(mHorm, desp(s * (ancho / 2 + 0.6), 0), 0.42, 0, 0.85, 0.06);
            cinta(mMarca, desp(s * (ancho / 2 - (s > 0 ? 1.0 : 2.4)), 0), 0.15, 0.05, 0.062);
          }
          const eje = desp(-0.7, 0);
          for (let i = 0; i + 2 < eje.length; i += 5) cinta(mMarca, eje.slice(i, i + 3), 0.12, 0.05, 0.062);
        }
      }
      // Vías del ramal bajo su caja
      for (const [a, b] of g.vias) {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
        const pto = (s, o, dz) => L(a[0] + tx * s - ty * o, a[1] + ty * s + tx * o, a[2] + (b[2] - a[2]) * s / l + dz);
        cinta(mBalasto, [pto(0, 0, 0), pto(l, 0, 0)], 3.2, -0.6, -0.2, 0.5, 0.14);
        for (const o of [-0.7535, 0.7535]) cinta(mCarril, [pto(0, o, 0), pto(l, o, 0)], 0.072, -0.16, 0.012);
        for (let s = 0.3; s < l; s += 0.6) { const c = pto(s, 0, 0); cajaOrientada(mTrav, c[0], c[2], c[1] - 0.36, c[1] - 0.16, tx, -ty, 0.28, 2.6); }
      }
      const c0 = g.cajas[0], ficha = (que, supuesto) => ({
        capa: 'Estructuras', nombre: g.nombre,
        info: `${que} La autovía cruza sobre las vías con mucho esviaje, apoyada en vigas transversales: ${g.cajas.map((c) => `${(c.pkFin - c.pkIni).toFixed(0)} m sobre ${c.nombre === 'ramal' ? 'el ramal' : `la vía general (PK ${fmtPk(c0.pkIni)} a ${fmtPk(c0.pkFin)})`}`).join(' y ')}.`,
        origen: declarar('adif', 'Cartografía 3D de Adif: vigas (050023) y bordes de calzada (040006)', supuesto),
      });
      const est = ficha('Pérgola de vigas de hormigón.', 'vigas centrales, muros, aletas, canto de las vigas y pretiles');
      const via = ficha('Vía del ramal bajo la pérgola.', 'trazado recto entre los ejes cartografiados a cada lado');
      for (const [m, material, datosFicha] of [
        [mHorm, mats.hormigon, est], [mViga, mats.viga, est], [mAcera, mats.hormigon, est], [mFirme, mats.firme, est], [mMarca, mats.marca, est],
        [mBalasto, mats.balasto, via], [mTrav, mats.traviesa, via], [mCarril, mats.carril, via],
      ]) {
        if (m.vacia) continue;
        const malla = new THREE.Mesh(m.construir(true), material);
        malla.castShadow = malla.receiveShadow = true;
        malla.userData = datosFicha;
        grupo.add(malla);
      }
    }
  }
  return { lista, terreno, dentro, pisa, huecos, construir };
}
