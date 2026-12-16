/* ==========================================================================
   PORTAL MDC v5.3 — Accesos principales: anclados, grandes y editables
   Los enlaces por defecto salen de PORTAL_DATA.quickAccessBar; el usuario puede
   cambiarlos, añadir, reordenar y eliminar. Se guardan en localStorage.
   ========================================================================== */
(function () {
  'use strict';
  const DATA = window.PORTAL_DATA || {};
  const KEY = 'mdc_quick_access_v1';
  const COLORS = [
    { id: 'blue', hex: '#3B82F6', label: 'Azul' },
    { id: 'cyan', hex: '#06B6D4', label: 'Turquesa' },
    { id: 'green', hex: '#22C55E', label: 'Verde' },
    { id: 'amber', hex: '#F59E0B', label: 'Ámbar' },
    { id: 'violet', hex: '#8B5CF6', label: 'Violeta' },
    { id: 'red', hex: '#EF4444', label: 'Rojo' }
  ];
  const ICON_CHOICES = [
    ['globe', 'Web'], ['link', 'Enlace'], ['printer', 'Impresora'], ['scan', 'Escáner'], ['key', 'Contraseña'],
    ['userCheck', 'Usuario'], ['mail', 'Correo'], ['phone', 'Teléfono'], ['folder', 'Carpeta'], ['fileText', 'Documento'],
    ['map', 'Mapa'], ['calendar', 'Calendario'], ['book', 'Manual'], ['cloud', 'Nube'], ['building', 'Oficina'],
    ['wrench', 'Herramienta'], ['train', 'Tren'], ['video', 'Vídeo'], ['clock', 'Reloj'], ['shield', 'Seguridad'],
    ['database', 'Datos'], ['briefcase', 'Trabajo'], ['graduationCap', 'Formación'], ['users', 'Equipo']
  ];
  const ICON_ALIAS = { scanner: 'scan' };
  const DEFAULT_COLORS = ['blue', 'cyan', 'violet', 'green'];

  const state = { items: [], edit: false, editingId: null };
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icons = () => window.MDC_ICONS || {};
  const icon = (n) => { const I = icons(); return I[ICON_ALIAS[n] || n] || I.globe || ''; };

  function defaults() {
    return (DATA.quickAccessBar || []).map((it, i) => ({
      id: it.id, title: it.title, url: it.url, icon: ICON_ALIAS[it.icon] || it.icon || 'globe',
      badge: it.badge || '', color: DEFAULT_COLORS[i % DEFAULT_COLORS.length], custom: false,
      links: Array.isArray(it.links) ? it.links.map((l) => ({ title: l.title, url: l.url, icon: ICON_ALIAS[l.icon] || l.icon || 'globe' })) : undefined
    }));
  }
  /* Impresora + Escáner sueltos (versiones anteriores) -> un único desplegable */
  function migrate(items) {
    const iP = items.findIndex((x) => x.id === 'qa-impresora');
    const iE = items.findIndex((x) => x.id === 'qa-escaner');
    if (iP < 0 || iE < 0) return items;
    const g = defaults().find((x) => x.id === 'qa-oficina');
    if (!g) return items;
    g.color = items[iP].color || g.color;
    const out = items.slice();
    out[Math.min(iP, iE)] = g;
    return out.filter((x) => x.id !== 'qa-impresora' && x.id !== 'qa-escaner');
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && Array.isArray(raw.items) && raw.items.length) return migrate(raw.items);
    } catch { /* ignore */ }
    return defaults();
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify({ items: state.items })); } catch { /* ignore */ } }
  function announce(msg) {
    const el = $('#sr-announcer'); if (!el) return;
    el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30);
  }
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-visible');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('is-visible'), 2400);
  }
  function normalizeUrl(u) {
    const v = String(u || '').trim();
    if (!v) return '';
    if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
    if (/^[\w.-]+@[\w.-]+\.\w+$/.test(v)) return 'mailto:' + v;
    if (/^\/\//.test(v)) return 'https:' + v;
    return 'https://' + v;
  }
  function hostOf(u) {
    try {
      if (/^mailto:/i.test(u)) return 'Correo';
      if (/^tel:/i.test(u)) return 'Teléfono';
      return new URL(u).host.replace(/^www\./, '');
    } catch { return ''; }
  }
  const colorHex = (id) => (COLORS.find((c) => c.id === id) || COLORS[0]).hex;

  function groupTile(it, i, pencil) {
    const color = colorHex(it.color);
    return `
        <div class="qa-tile qa-group" data-qa-id="${esc(it.id)}" style="--qa-accent:${color}">
          <button type="button" class="quick-access-btn qa-link qa-group-btn" data-qa-group="${esc(it.id)}" aria-haspopup="menu" aria-expanded="false"
             title="${esc(it.title)} — desplegar" aria-label="${esc(it.title)}${state.edit ? ' (modo edición)' : ': abrir lista'}">
            <span class="qa-icon" aria-hidden="true">${icon(it.icon)}</span>
            <span class="qa-text">
              <strong class="quick-access-title">${esc(it.title)}</strong>
              <span class="qa-host">${it.links.length} accesos</span>
            </span>
            ${it.badge ? `<span class="quick-access-badge">${esc(it.badge)}</span>` : ''}
            <span class="qa-chevron" aria-hidden="true">▾</span>
          </button>
          ${state.edit ? `
          <div class="qa-controls" role="group" aria-label="Acciones de ${esc(it.title)}">
            <button type="button" class="qa-ctl" data-qa-act="left" ${i === 0 ? 'disabled' : ''} aria-label="Mover ${esc(it.title)} a la izquierda" title="Mover a la izquierda">◀</button>
            <button type="button" class="qa-ctl qa-ctl-danger" data-qa-act="del" aria-label="Eliminar ${esc(it.title)}" title="Eliminar">✕</button>
            <button type="button" class="qa-ctl" data-qa-act="right" ${i === state.items.length - 1 ? 'disabled' : ''} aria-label="Mover ${esc(it.title)} a la derecha" title="Mover a la derecha">▶</button>
          </div>` : ''}
        </div>`;
  }
  function closeMenu() {
    const m = $('#qa-menu'); if (m) m.remove();
    document.querySelectorAll('.qa-group-btn[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  function openMenu(btn) {
    const it = state.items.find((x) => x.id === btn.dataset.qaGroup); if (!it) return;
    closeMenu();
    const r = btn.getBoundingClientRect();
    const m = document.createElement('div');
    m.id = 'qa-menu'; m.className = 'qa-menu'; m.setAttribute('role', 'menu');
    m.style.cssText = `top:${Math.round(r.bottom + 6)}px;left:${Math.round(r.left)}px;min-width:${Math.round(r.width)}px;--qa-accent:${colorHex(it.color)}`;
    m.innerHTML = it.links.map((l) => `
      <a role="menuitem" class="qa-menu-item" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(hostOf(l.url))}">
        <span class="qa-icon" aria-hidden="true">${icon(l.icon)}</span><span>${esc(l.title)}</span>
      </a>`).join('');
    document.body.appendChild(m);
    btn.setAttribute('aria-expanded', 'true');
    const first = m.querySelector('a'); if (first) first.focus();
  }

  function render() {
    closeMenu();
    const bar = $('#quick-access-bar');
    if (!bar) return;
    bar.hidden = false;
    bar.classList.add('qa-sticky');
    bar.classList.toggle('is-editing', state.edit);
    const pencil = icons().edit || '';
    const tiles = state.items.map((it, i) => {
      if (it.links) return groupTile(it, i, pencil);
      const external = !/^(mailto:|tel:)/i.test(it.url);
      const color = colorHex(it.color);
      return `
        <div class="qa-tile" data-qa-id="${esc(it.id)}" style="--qa-accent:${color}">
          <a class="quick-access-btn qa-link" href="${state.edit ? '#' : esc(it.url)}"${external && !state.edit ? ' target="_blank" rel="noopener noreferrer"' : ''}
             title="${esc(it.title)}${it.badge ? ' (' + esc(it.badge) + ')' : ''} — ${esc(hostOf(it.url))}" aria-label="${esc(it.title)}${state.edit ? ' (modo edición)' : ''}">
            <span class="qa-icon" aria-hidden="true">${icon(it.icon)}</span>
            <span class="qa-text">
              <strong class="quick-access-title">${esc(it.title)}</strong>
              <span class="qa-host">${esc(hostOf(it.url))}</span>
            </span>
            ${it.badge ? `<span class="quick-access-badge">${esc(it.badge)}</span>` : ''}
          </a>
          ${state.edit ? `
          <div class="qa-controls" role="group" aria-label="Acciones de ${esc(it.title)}">
            <button type="button" class="qa-ctl" data-qa-act="left" ${i === 0 ? 'disabled' : ''} aria-label="Mover ${esc(it.title)} a la izquierda" title="Mover a la izquierda">◀</button>
            <button type="button" class="qa-ctl" data-qa-act="edit" aria-label="Editar ${esc(it.title)}" title="Editar">${pencil}</button>
            <button type="button" class="qa-ctl qa-ctl-danger" data-qa-act="del" aria-label="Eliminar ${esc(it.title)}" title="Eliminar">✕</button>
            <button type="button" class="qa-ctl" data-qa-act="right" ${i === state.items.length - 1 ? 'disabled' : ''} aria-label="Mover ${esc(it.title)} a la derecha" title="Mover a la derecha">▶</button>
          </div>` : ''}
        </div>`;
    }).join('');

    bar.innerHTML = `
      <div class="quick-access-inner qa-large">
        <div class="qa-head">
          <span class="quick-access-label">Accesos principales</span>
          <div class="qa-tools">
            ${state.edit ? `<button type="button" class="toolbar-subtle-btn compact-action-btn" id="qa-reset-btn" title="Volver a los accesos originales">Restablecer</button>` : ''}
            <button type="button" class="pinned-add-btn" id="qa-add-btn" title="Añadir un acceso principal">+ Añadir</button>
            <button type="button" class="toolbar-subtle-btn compact-action-btn${state.edit ? ' is-on' : ''}" id="qa-edit-btn" aria-pressed="${state.edit}" title="${state.edit ? 'Terminar edición' : 'Cambiar, ordenar o eliminar accesos'}">
              ${state.edit ? '✓ Listo' : pencil + '<span>Editar</span>'}
            </button>
          </div>
        </div>
        <div class="quick-access-list qa-grid">${tiles}</div>
      </div>`;
  }

  /* ---------- Modal añadir / editar ---------- */
  function ensureModal() {
    let m = $('#qa-modal');
    if (m) return m;
    m = document.createElement('div');
    m.className = 'modal-backdrop'; m.id = 'qa-modal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'qa-modal-title'); m.setAttribute('aria-hidden', 'true');
    m.innerHTML = `
      <div class="modal-dialog modal-dialog-sm">
        <div class="modal-header">
          <h3 class="modal-title" id="qa-modal-title">Añadir acceso principal</h3>
          <button type="button" class="modal-close" id="qa-close-btn" aria-label="Cerrar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
        </div>
        <form class="modal-body" id="qa-form" novalidate>
          <div class="form-field"><label for="qa-title">Nombre</label><input type="text" id="qa-title" class="modal-input" maxlength="32" required placeholder="Ej.: Parte de averías" /></div>
          <div class="form-field"><label for="qa-url">Enlace (web, correo o teléfono)</label><input type="text" id="qa-url" class="modal-input" required placeholder="https://… · nombre@correo.com · tel:…" /></div>
          <div class="form-field"><label for="qa-badge">Etiqueta corta (opcional)</label><input type="text" id="qa-badge" class="modal-input" maxlength="10" placeholder="Ej.: LAN, Okta, VPN" /></div>
          <div class="form-field"><label for="qa-icon">Icono</label><select id="qa-icon" class="modal-input">${ICON_CHOICES.map((c) => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select></div>
          <fieldset class="form-field qa-colors"><legend>Color</legend>
            ${COLORS.map((c, i) => `<label class="qa-color" title="${c.label}"><input type="radio" name="qa-color" value="${c.id}" ${i === 0 ? 'checked' : ''}/><span style="background:${c.hex}"></span><em class="sr-only">${c.label}</em></label>`).join('')}
          </fieldset>
          <p class="qa-form-error" id="qa-error" role="alert" hidden></p>
          <div class="modal-footer-actions">
            <div style="display:flex; gap:8px; margin-left:auto;">
              <button type="button" class="contact-action-btn" id="qa-cancel-btn">Cancelar</button>
              <button type="submit" class="btn-primary-sm" id="qa-save-btn">Guardar</button>
            </div>
          </div>
        </form>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(); });
    $('#qa-close-btn', m).addEventListener('click', closeModal);
    $('#qa-cancel-btn', m).addEventListener('click', closeModal);
    $('#qa-form', m).addEventListener('submit', (e) => { e.preventDefault(); save(); });
    return m;
  }
  let lastFocus = null;
  function openModal(id) {
    const m = ensureModal();
    lastFocus = document.activeElement;
    const it = id ? state.items.find((x) => x.id === id) : null;
    state.editingId = it ? it.id : null;
    $('#qa-modal-title', m).textContent = it ? 'Editar acceso principal' : 'Añadir acceso principal';
    $('#qa-title', m).value = it ? it.title : '';
    $('#qa-url', m).value = it ? it.url : '';
    $('#qa-badge', m).value = it ? it.badge || '' : '';
    $('#qa-icon', m).value = it ? (ICON_ALIAS[it.icon] || it.icon) : 'globe';
    const col = it ? it.color : COLORS[state.items.length % COLORS.length].id;
    const r = m.querySelector(`input[name="qa-color"][value="${col}"]`); if (r) r.checked = true;
    const err = $('#qa-error', m); err.hidden = true;
    m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('#qa-title', m).focus(), 20);
  }
  function closeModal() {
    const m = $('#qa-modal');
    if (!m || !m.classList.contains('is-open')) return;
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true');
    state.editingId = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function save() {
    const m = $('#qa-modal');
    const title = $('#qa-title', m).value.trim();
    const url = normalizeUrl($('#qa-url', m).value);
    const err = $('#qa-error', m);
    if (!title) { err.textContent = 'Escribe un nombre.'; err.hidden = false; $('#qa-title', m).focus(); return; }
    let ok = !!url;
    if (ok && /^https?:/i.test(url)) { try { new URL(url); } catch { ok = false; } }
    if (!ok) { err.textContent = 'El enlace no es válido.'; err.hidden = false; $('#qa-url', m).focus(); return; }
    const data = {
      title, url, badge: $('#qa-badge', m).value.trim(),
      icon: $('#qa-icon', m).value, color: (m.querySelector('input[name="qa-color"]:checked') || {}).value || 'blue'
    };
    if (state.editingId) {
      const it = state.items.find((x) => x.id === state.editingId);
      if (it) Object.assign(it, data);
      toast('Acceso actualizado');
    } else {
      state.items.push({ id: 'qa-u-' + Date.now().toString(36), custom: true, ...data });
      toast('Acceso añadido');
    }
    persist(); closeModal(); render();
    announce(`Acceso ${title} guardado`);
  }

  function move(id, dir) {
    const i = state.items.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.items.length) return;
    const [it] = state.items.splice(i, 1);
    state.items.splice(j, 0, it);
    persist(); render();
    const btn = document.querySelector(`.qa-tile[data-qa-id="${id}"] [data-qa-act="${dir < 0 ? 'left' : 'right'}"]`) || document.querySelector(`.qa-tile[data-qa-id="${id}"] .qa-ctl:not([disabled])`);
    if (btn) btn.focus();
    announce(`${it.title} movido a la posición ${j + 1} de ${state.items.length}`);
  }

  function onClick(e) {
    const bar = $('#quick-access-bar');
    if (!e.target.closest('#qa-menu, .qa-group-btn')) closeMenu();
    else if (e.target.closest('#qa-menu a')) setTimeout(closeMenu, 0);
    if (!bar || !bar.contains(e.target)) return;
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.id === 'qa-edit-btn') { state.edit = !state.edit; render(); const b = $('#qa-edit-btn'); if (b) b.focus(); announce(state.edit ? 'Modo edición de accesos activado' : 'Edición terminada'); return; }
    if (t.id === 'qa-add-btn') { openModal(null); return; }
    if (t.id === 'qa-reset-btn') {
      if (window.confirm('¿Restablecer los accesos principales a los originales? Se perderán tus cambios.')) {
        try { localStorage.removeItem(KEY); } catch { /* ignore */ }
        state.items = defaults(); state.edit = false; render(); toast('Accesos restablecidos');
      }
      return;
    }
    if (t.classList.contains('qa-group-btn')) {
      if (state.edit) return;
      if (t.getAttribute('aria-expanded') === 'true') closeMenu(); else openMenu(t);
      return;
    }
    const tile = t.closest('.qa-tile');
    if (!tile) return;
    const id = tile.dataset.qaId;
    if (t.classList.contains('qa-link') && state.edit) { e.preventDefault(); openModal(id); return; }
    const act = t.dataset.qaAct;
    if (act === 'edit') openModal(id);
    else if (act === 'left') move(id, -1);
    else if (act === 'right') move(id, 1);
    else if (act === 'del') {
      const it = state.items.find((x) => x.id === id);
      if (it && window.confirm(`¿Eliminar el acceso «${it.title}»?`)) {
        state.items = state.items.filter((x) => x.id !== id);
        persist(); render(); toast('Acceso eliminado'); announce(`${it.title} eliminado`);
      }
    }
  }

  /* Compactar cuando la barra queda anclada bajo la cabecera */
  function watchStuck() {
    let tick = false;
    const check = () => {
      tick = false;
      const bar = $('#quick-access-bar'); if (!bar) return;
      const top = parseFloat(getComputedStyle(bar).top) || 0;
      bar.classList.toggle('is-stuck', bar.getBoundingClientRect().top <= top + 1 && window.scrollY > 40);
    };
    window.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(check); } }, { passive: true });
  }

  function init() {
    state.items = load();
    render();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); const open = $('.qa-group-btn[aria-expanded="true"]'); closeMenu(); if (open) open.focus(); } });
    watchStuck();
    const reposition = () => {
      const m = $('#qa-menu'), b = $('.qa-group-btn[aria-expanded="true"]');
      if (!m || !b) return;
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) { closeMenu(); return; }
      m.style.top = Math.round(r.bottom + 6) + 'px'; m.style.left = Math.round(r.left) + 'px';
    };
    window.addEventListener('scroll', reposition, { passive: true });
    window.addEventListener('resize', reposition);
  }
  window.MDC_QA = { render };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
