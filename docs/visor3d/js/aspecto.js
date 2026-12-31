import { CINE, FASES, NOMBRE_FASE, aplicarCine, fase } from './cine.js';

/*
 * Panel oculto «Aspecto» (tecla A, buscador o `?cine`): apaga y enciende cada fase, compara antes y después y mueve los
 * parámetros principales de js/cine.js. No guarda nada: lo que guste se copia a mano a CINE.
 */
const MANDOS = [
  ['olas', 'altura', 'Oleaje', 0, 3, 0.05], ['olas', 'viento', 'Viento', 0, 3, 0.05],
  ['pbr', 'desgaste', 'Desgaste', 0, 2, 0.05],
  ['reflejos', 'fuerza', 'Reflejo', 0, 1.5, 0.05],
  ['luces', 'exposicion', 'Exposición', 0.5, 2, 0.02], ['luces', 'bloom', 'Resplandor', 0, 3, 0.05], ['luces', 'faros', 'Faros y farolas', 0, 3, 0.05],
  ['volumen', 'haz', 'Haz de luz', 0, 3, 0.05], ['volumen', 'niebla', 'Neblina', 0, 4, 0.05],
  ['color', 'fuerza', 'Gradación', 0, 1.5, 0.05], ['color', 'saturacion', 'Saturación', 0.6, 1.4, 0.01], ['color', 'contraste', 'Contraste', 1, 1.4, 0.01],
];

export function crearPanelAspecto({ conPosproceso }) {
  const INICIAL = structuredClone(CINE), ids = Object.keys(FASES);
  let el = null, guardadas = null;

  function crear() {
    el = document.createElement('section');
    el.id = 'panelAspecto';
    el.hidden = true;
    el.setAttribute('aria-label', 'Aspecto de la escena');
    el.innerHTML = `<div class="f-cab"><h2>Aspecto</h2>
      <button type="button" class="f-btn" data-as="cerrar" aria-label="Cerrar (Esc)"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <button type="button" class="as-comparar" data-as="comparar" aria-pressed="false">Ver el antes</button>
      ${conPosproceso ? '' : '<p class="as-nota">En este dispositivo no hay posproceso: el resplandor, los haces y la gradación no se ven.</p>'}
      ${ids.map((id) => `<fieldset><legend><label><input type="checkbox" data-fase="${id}"> ${NOMBRE_FASE[id]}</label></legend>
        ${MANDOS.filter((m) => m[0] === id).map(([g, k, t, a, b, paso]) => `<label class="as-mando"><span>${t}</span><input type="range" data-g="${g}" data-k="${k}" min="${a}" max="${b}" step="${paso}"><output></output></label>`).join('')}</fieldset>`).join('')}
      <button type="button" class="as-comparar" data-as="reponer">Valores iniciales</button>`;
    document.body.appendChild(el);
    el.addEventListener('input', (e) => {
      const { g, k, fase: id } = e.target.dataset;
      if (id) { guardadas = null; fase(id, e.target.checked); } else if (g) { CINE[g][k] = +e.target.value; aplicarCine(); }
      pintar();
    });
    el.addEventListener('click', (e) => {
      const que = e.target.closest('[data-as]')?.dataset.as;
      if (que === 'cerrar') alternar(false);
      else if (que === 'comparar') {
        if (guardadas) { Object.assign(FASES, guardadas); guardadas = null; aplicarCine(); } else { guardadas = { ...FASES }; fase('todas', false); }
        pintar();
      } else if (que === 'reponer') {
        for (const g of ids) Object.assign(CINE[g], INICIAL[g]);
        guardadas = null; fase('todas', true); pintar();
      }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); alternar(false); } });
  }
  function pintar() {
    for (const c of el.querySelectorAll('[data-fase]')) c.checked = FASES[c.dataset.fase];
    for (const r of el.querySelectorAll('[data-k]')) {
      r.value = CINE[r.dataset.g][r.dataset.k];
      r.nextElementSibling.textContent = (+r.value).toFixed(2).replace('.', ',');
    }
    const b = el.querySelector('[data-as="comparar"]');
    b.textContent = guardadas ? 'Volver al después' : 'Ver el antes';
    b.setAttribute('aria-pressed', String(!!guardadas));
  }
  function alternar(v) {
    if (!el) crear();
    el.hidden = !(v ?? el.hidden);
    if (!el.hidden) { pintar(); el.querySelector('[data-as="comparar"]').focus({ preventScroll: true }); }
  }
  return { alternar };
}
