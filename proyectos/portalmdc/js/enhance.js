/* ==========================================================================
   PORTAL MDC v5.2 — Capa de mejoras UI / Accesibilidad / UX por sección
   Se carga tras app.js y solo usa hash (#view=...) y el DOM; no toca el motor.
   ========================================================================== */
(function () {
  'use strict';
  const DATA = window.PORTAL_DATA || {};
  const CATS = (DATA.sections || []).map((s) => s.id);
  const WIDGETS = ['meteorologia', 'equipo', 'ubicacion', 'eventos', 'repositorio', 'contactos'];
  const BASE_ORDER = ['favoritos', ...CATS, ...WIDGETS];
  function orderNow() {
    const ids = Array.from(document.querySelectorAll('#sidebar-categories [data-nav-id]')).map((b) => b.getAttribute('data-nav-id'));
    return ids.length ? ['favoritos', ...ids] : BASE_ORDER;
  }
  const KEY_LAST = 'mdc_last_view';
  const LABELS = {
    favoritos: 'Favoritos y Enlaces', meteorologia: 'Meteo', equipo: 'Equipo',
    ubicacion: 'Ubicación', eventos: 'Calendario', repositorio: 'Repositorio Documental',
    contactos: 'Contactos H24'
  };
  (DATA.sections || []).forEach((s) => { LABELS[s.id] = s.title; });

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = () => document.documentElement.getAttribute('data-reduced-motion') === 'true' ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function currentView() {
    const m = /view=([^&]+)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]) : null;
  }
  function go(id) { location.hash = '#view=' + encodeURIComponent(id); }
  function announce(msg) {
    const el = $('#sr-announcer'); if (!el) return;
    el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30);
  }
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-visible');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('is-visible'), 2200);
  }
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

  /* UX-1 · Recordar la última sección al abrir sin hash */
  function restoreLastView() {
    if (location.hash && /view=/.test(location.hash)) return;
    const last = load(KEY_LAST, null);
    if (last && orderNow().includes(last)) go(last);
  }

  /* UA-3 · Landmarks: cada vista es una región con nombre */
  function labelRegions() {
    $$('.portal-block.view-pane').forEach((sec) => {
      sec.setAttribute('role', 'region');
      const h = $('.section-title', sec);
      if (h && h.id) sec.setAttribute('aria-labelledby', h.id);
    });
    const sc = $('#sections-container');
    if (sc) { sc.setAttribute('role', 'region'); sc.setAttribute('aria-label', 'Recursos de la categoría activa'); }
  }

  /* UX-3 · Botón "copiar enlace a esta sección" en cada cabecera */
  function addShareButtons() {
    $$('.portal-block.view-pane').forEach((sec) => {
      const right = $('.section-header-right', sec) || (() => {
        const hd = $('.section-header', sec); if (!hd) return null;
        const d = document.createElement('div'); d.className = 'section-header-right'; hd.appendChild(d); return d;
      })();
      if (!right || $('.section-share-btn', right)) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toolbar-subtle-btn compact-action-btn section-share-btn';
      b.title = 'Copiar enlace directo a esta sección';
      b.setAttribute('aria-label', 'Copiar enlace directo a esta sección');
      b.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>Enlace</span>';
      b.addEventListener('click', () => {
        const url = location.href.split('#')[0] + '#view=' + sec.id;
        const done = () => { toast('Enlace a la sección copiado'); announce('Enlace copiado'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done); else done();
      });
      right.appendChild(b);
    });
  }

  /* UI-3 · Entrada escalonada de tarjetas al mostrar una sección */
  function staggerIn(view) {
    if (reduced()) return;
    const root = document.getElementById(view) || $('#sections-container');
    if (!root) return;
    const items = $$('.member-card, .contact-card, .weather-card, .resource-card, .card, .repo-folder, .block-card, .location-aerial-gallery > *', root).slice(0, 36);
    items.forEach((el, i) => {
      el.style.setProperty('--stagger', Math.min(i, 14) * 38 + 'ms');
      el.classList.remove('is-entering'); void el.offsetWidth; el.classList.add('is-entering');
    });
  }

  /* UA-4 + UX-4 · Foco al encabezado, título de pestaña y animación */
  let lastView = null;
  function onViewChange() {
    const v = currentView() || lastView;
    if (!v || v === lastView) return;
    lastView = v; save(KEY_LAST, v);
    document.title = (LABELS[v] ? LABELS[v] + ' · ' : '') + 'PORTAL MDC · Ineco';
    requestAnimationFrame(() => {
      const sec = document.getElementById(v);
      const h = sec ? $('.section-title', sec) : $('#sections-container .section-title');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      staggerIn(v);
    });
  }

  /* UX-2 / UX-5 · Atajos Alt+←/→ (sección anterior/siguiente) y Alt+1..6 (widgets) */
  function keys(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const t = (e.target && e.target.tagName) || '';
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const ORDER = orderNow();
    const cur = currentView() || ORDER[1];
    let i = ORDER.indexOf(cur); if (i < 0) i = 1;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(ORDER[(i + 1) % ORDER.length]); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(ORDER[(i - 1 + ORDER.length) % ORDER.length]); }
    else if (/^[1-6]$/.test(e.key)) { e.preventDefault(); go(WIDGETS[Number(e.key) - 1]); }
  }

  /* UI-1 · Barra de progreso de lectura */
  function progressBar() {
    const bar = document.createElement('div');
    bar.className = 'read-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let tick = false;
    window.addEventListener('scroll', () => {
      if (tick) return; tick = true;
      requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
        tick = false;
      });
    }, { passive: true });
  }

  /* UA-2 · Anuncio de resultados al filtrar equipo/recursos */
  function liveCounts() {
    const badge = $('#team-count-badge');
    if (badge) badge.setAttribute('aria-live', 'polite');
    const rb = $('#repo-folder-count'); if (rb) rb.setAttribute('aria-live', 'polite');
    const eb = $('#events-count-badge'); if (eb) eb.setAttribute('aria-live', 'polite');
  }

  /* ---------- Equipo / Eventos: navegación con flechas dentro de las rejillas ---------- */
  function gridArrows(e) {
    const k = e.key;
    if (!/^Arrow(Left|Right|Up|Down)$/.test(k) || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target;
    if (!el || !el.closest) return;
    const cell = el.closest('.cal-day-cell:not(.is-empty), .member-card[role="listitem"], .folder-tile');
    if (!cell || el !== cell) return;
    const isCal = cell.classList.contains('cal-day-cell');
    const isFolder = cell.classList.contains('folder-tile');
    const scope = cell.closest(isCal ? '.cal-month-grid' : isFolder ? '.folders-grid' : '.team-grid');
    const group = $$(isCal ? '.cal-day-cell:not(.is-empty)' : isFolder ? '.folder-tile' : '.member-card[role="listitem"]', scope);
    const i = group.indexOf(cell);
    if (i < 0) return;
    let j = i;
    if (k === 'ArrowRight') j = i + 1;
    else if (k === 'ArrowLeft') j = i - 1;
    else {
      const r = cell.getBoundingClientRect();
      const dir = k === 'ArrowDown' ? 1 : -1;
      let best = null;
      let bestD = Infinity;
      group.forEach((g, n) => {
        if (n === i) return;
        const q = g.getBoundingClientRect();
        if (dir * (q.top - r.top) < 8) return;
        const d = Math.abs(q.left - r.left) + Math.abs(q.top - r.top) * 0.01;
        if (d < bestD) { bestD = d; best = n; }
      });
      if (best !== null) j = best;
    }
    if (j !== i && group[j]) {
      e.preventDefault();
      group[j].focus();
      group[j].scrollIntoView({ block: 'nearest' });
    }
  }

  /* ---------- Eventos: T = hoy, RePág/AvPág = mes anterior/siguiente ---------- */
  function shortcutsEvents(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = (e.target && e.target.tagName) || '';
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    if (currentView() !== 'eventos') return;
    const clickIf = (sel, msg) => {
      const b = $(sel);
      if (!b) return;
      e.preventDefault();
      b.click();
      if (msg) announce(msg);
    };
    if (e.key.toLowerCase() === 't') clickIf('#cal-today-btn', 'Calendario en hoy');
    else if (e.key === 'PageUp') clickIf('#cal-prev-btn');
    else if (e.key === 'PageDown') clickIf('#cal-next-btn');
  }

  /* ---------- Eventos: tira «Próximos 7 días» ---------- */
  function renderWeekStrip() {
    const host = $('#events-countdown-banner');
    if (!host || !host.parentNode) return;
    let strip = $('#events-week-strip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'events-week-strip';
      strip.className = 'events-week-strip';
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', 'Eventos de los próximos 7 días');
      host.parentNode.insertBefore(strip, host.nextSibling);
    }
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = {};
    for (let n = 0; n < 7; n++) {
      const d = new Date(start);
      d.setDate(d.getDate() + n);
      days[iso(d)] = d;
    }
    const evs = (DATA.events || []).filter((ev) => days[ev.date]).sort((a, b) => a.date.localeCompare(b.date));
    const fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric' });
    const clean = (t) => String(t).split('&').join('y').split('<').join('').split('>').join('');
    strip.innerHTML = '<strong>Próximos 7 días</strong>' + (evs.length
      ? evs.map((ev) => '<span class="events-week-chip"><b>' + fmt.format(days[ev.date]) + '</b>' + clean(ev.title) + '</span>').join('')
      : '<span class="events-week-empty">Sin eventos esta semana</span>');
  }


  /* ---------- Todos los enlaces externos se abren en una pestaña/ventana nueva ---------- */
  function externalLinksNewWindow(e) {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!/^https?:/i.test(href)) return;
    if (a.target !== '_blank') a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }

  function init() {
    restoreLastView();
    labelRegions(); addShareButtons(); liveCounts(); progressBar();
    window.addEventListener('hashchange', onViewChange);
    document.addEventListener('keydown', keys);
    ['click', 'auxclick', 'keydown', 'contextmenu'].forEach((t) => document.addEventListener(t, externalLinksNewWindow, true));
    document.addEventListener('keydown', gridArrows);
    document.addEventListener('keydown', shortcutsEvents);
    renderWeekStrip();
    // Re-etiquetar si el motor vuelve a pintar
    new MutationObserver(() => { labelRegions(); addShareButtons(); }).observe($('#main-content') || document.body, { childList: true, subtree: false });
    lastView = currentView();
    if (lastView) { document.title = (LABELS[lastView] ? LABELS[lastView] + ' · ' : '') + 'PORTAL MDC · Ineco'; staggerIn(lastView); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
