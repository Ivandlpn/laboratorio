import * as THREE from 'three';
import { CINE, FASES } from './cine.js';

/*
 * Luces nocturnas: los faros del tren y del vehículo más próximos y las dos farolas más próximas alumbran de verdad.
 * El número de focos es fijo desde el arranque: añadir o quitar una luz obliga a three.js a recompilar todos los materiales
 * (unos 10 s de parón). Los focos se reparten entre las fuentes cercanas y cambian de una a otra apagándose antes.
 * De aquí salen también los haces que pinta js/volumen.js.
 */

// Una luz que no llega al píxel no se calcula: con eso, cuatro focos apagados de día cuestan muy poco
{
  const c = THREE.ShaderChunk.lights_fragment_begin, llamada = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const corte = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
  if (c.includes(llamada) && c.includes(corte)) {
    // FOCOS_ORTO: la ortofoto (js/terreno.js) no se ilumina con el sol, pero sí le suma estos focos
    THREE.ShaderChunk.lights_fragment_begin = c.split(llamada).join(`if ( directLight.visible ) { ${llamada} }`)
      .replace(corte, `#ifdef FOCOS_ORTO\n\tfocosOrto = reflectedLight.directDiffuse;\n#endif\n${corte}`);
  } else console.warn('Luces: ha cambiado lights_fragment_begin de three.js');
}

export const MAX_HACES = 8;
const TIPOS = {   // intensidad (cd), alcance (m), semiángulo, penumbra, caída · haz: alcance, semiángulo, fuerza
  tren: { cd: 420, alcance: 340, ang: 0.20, pen: 0.75, caida: 1.15, haz: [150, 0.085, 1.0], color: '#fff1d6' },
  coche: { cd: 95, alcance: 85, ang: 0.40, pen: 0.8, caida: 1.25, haz: [34, 0.17, 0.42], color: '#ffe9c4' },
  farola: { cd: 60, alcance: 24, ang: 1.08, pen: 0.85, caida: 1.4, haz: [9.5, 0.80, 0.045], color: '#ffc98a' },
};
for (const t of Object.values(TIPOS)) t.color = new THREE.Color(t.color);

export function crearLuces({ escena, flota, getTrafico, teselasCargadas, activas = true }) {
  const focos = [];
  if (activas) for (const tipo of ['tren', 'coche', 'farola', 'farola']) {
    const t = TIPOS[tipo], l = new THREE.SpotLight(t.color, 0, t.alcance, t.ang, t.pen, t.caida);
    escena.add(l, l.target);
    focos.push({ tipo, luz: l, fuente: null, k: 0 });
  }
  const haces = Array.from({ length: MAX_HACES }, () => ({ pos: new THREE.Vector3(), dir: new THREE.Vector3(), largo: 1, cos: 1, cosInt: 1, color: new THREE.Color(), fuerza: 0 }));
  let nHaces = 0;

  const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  const fuentes = { tren: [], coche: [], farola: [] };
  const lamparas = [];   // fuentes de farola reutilizadas
  let reloj = 0;

  /** Posición y dirección en el mundo de una fuente. Devuelve false si ya no existe. */
  function situar(f, pos, dir) {
    if (f.tipo === 'farola') { pos.copy(f.local); f.raiz.localToWorld(pos); dir.set(0, -1, 0); return Boolean(f.raiz.parent); }
    const o = f.tipo === 'tren' ? f.tr.modelo.grupo.userData.frente : f.a.obj;
    if (!o?.parent || (f.tipo === 'tren' && !f.tr.modelo.grupo.visible)) return false;
    o.getWorldQuaternion(_q);
    if (f.tipo === 'tren') { pos.copy(o.userData.faros[0]); pos.z = 0; dir.set(1, -0.012, 0); } else { pos.set(0, 0.72, f.a.largo / 2 + 0.05); dir.set(0, -0.045, 1); }
    o.localToWorld(pos); dir.applyQuaternion(_q).normalize();
    return true;
  }

  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  function buscar(camara) {
    for (const k in fuentes) fuentes[k].length = 0;
    for (const tr of flota) {
      const f = tr.fuenteLuz ??= { tipo: 'tren', tr, d: 0 };
      if (situar(f, pos, dir) && (f.d = pos.distanceTo(camara.position)) < 1400 && f.d > 5) fuentes.tren.push(f);
    }
    for (const a of getTrafico()?.agentes || []) {
      if (a.clase === 'bici' || a.clase === 'peaton') continue;
      const f = a.fuenteLuz ??= { tipo: 'coche', a, d: 0 };
      if (situar(f, pos, dir) && (f.d = pos.distanceTo(camara.position)) < 420) fuentes.coche.push(f);
    }
    let n = 0;
    for (const t of teselasCargadas.values()) for (const p of t.lamparas || []) {
      const f = lamparas[n] ??= { tipo: 'farola', local: new THREE.Vector3(), raiz: null, d: 0, id: null };
      _v.copy(p); t.raiz.localToWorld(_v);
      const d = _v.distanceTo(camara.position);
      if (d > 260) continue;
      n++; f.local.copy(p); f.raiz = t.raiz; f.d = d; f.id = p; fuentes.farola.push(f);
    }
    for (const k in fuentes) fuentes[k].sort((x, y) => x.d - y.d);
  }

  const mismo = (a, b) => a === b || (a && b && a.tipo === 'farola' && a.id === b.id);
  function actualizar(dt, { camara, noche }) {
    nHaces = 0;
    const encendidas = noche && FASES.luces, conHaz = noche && FASES.volumen;
    if (!encendidas && !conHaz) { for (const s of focos) { s.luz.intensity = 0; s.fuente = null; s.k = 0; } return; }
    if ((reloj -= dt) <= 0) { reloj = 0.25; buscar(camara); }

    let iFarola = 0;
    for (const s of focos) {
      const t = TIPOS[s.tipo], quiere = encendidas ? fuentes[s.tipo][s.tipo === 'farola' ? iFarola++ : 0] ?? null : null;
      const cerca = quiere && quiere.d < (s.tipo === 'tren' ? 900 : 230);
      if (cerca && mismo(s.fuente, quiere)) { s.k = Math.min(1, s.k + dt * 3); } else {
        s.k = Math.max(0, s.k - dt * 5);
        if (s.k === 0) s.fuente = !cerca ? null : quiere.tipo === 'farola' ? { ...quiere } : quiere;   // las de farola se reutilizan: copia
      }
      if (s.fuente && situar(s.fuente, pos, dir)) {
        s.luz.position.copy(pos);
        s.luz.target.position.copy(pos).addScaledVector(dir, 10);
        s.luz.intensity = t.cd * s.k * CINE.luces.faros;
      } else { s.luz.intensity = 0; s.k = 0; s.fuente = null; }
    }

    if (!conHaz) return;
    for (const [tipo, max] of [['tren', 2], ['coche', 3], ['farola', 3]]) {
      const [largo, ang, fuerza] = TIPOS[tipo].haz, tope = tipo === 'tren' ? 1400 : tipo === 'coche' ? 420 : 260;
      for (let i = 0; i < Math.min(max, fuentes[tipo].length) && nHaces < MAX_HACES; i++) {
        const f = fuentes[tipo][i], h = haces[nHaces];
        if (!situar(f, h.pos, h.dir)) continue;
        const d = h.pos.distanceTo(camara.position);
        h.largo = largo; h.cos = Math.cos(ang); h.cosInt = Math.cos(ang * 0.25);
        h.color.copy(TIPOS[tipo].color);
        h.fuerza = fuerza * CINE.volumen.haz * Math.min(1, Math.max(0, (tope - d) / (tope * 0.35))) * Math.min(1, Math.max(0, (d - 3) / 6));
        if (h.fuerza > 0) nHaces++;
      }
    }
  }
  return { actualizar, haces, focos, get nHaces() { return nHaces; } };
}
