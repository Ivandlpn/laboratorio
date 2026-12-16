/* ==========================================================================
   INECO — PORTAL MDC · Base de Mantenimiento Monforte del Cid
   Motor interactivo Vanilla JS (zero-dependency, compatible file:// y HTTP)
   ========================================================================== */

(() => {
  'use strict';

  const DATA = window.PORTAL_DATA || {};

  /* ------------------------------------------------------------------------
     1. Biblioteca Ampliada de Iconos SVG Inline (Estilo Lucide, stroke 1.75)
     ------------------------------------------------------------------------ */
  const ICONS = {
    // Ferroviario / Infraestructura / Campo
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>',
    railTrack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2v20"/><path d="M17 2v20"/><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>',
    box3d: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    locateFixed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/></svg>',
    radar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg>',
    blueprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/><path d="M14 14h4"/><path d="M14 17h2"/></svg>',
    trafficSignal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="4"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    medicalCross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2a2 2 0 0 0-2 2v5H4a2 2 0 0 0-2 2v2c0 1.1.9 2 2 2h5v5c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2v-5h5a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-5V4a2 2 0 0 0-2-2h-2z"/></svg>',

    // Seguridad / Contraseñas / Identidad
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    shieldCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    userCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',

    // Organización / Mapas / Comunicación
    network: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    mapPin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    phoneCall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M15.05 5A5 5 0 0 1 19 8.95M15.05 1A9 9 0 0 1 23 8.94"/><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',

    // Oficina / IA / Corporativo
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    hardDrive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',

    // Operaciones / Datos / Documentación / Normativa
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    fileText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    fileSpreadsheet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h2"/><path d="M8 17h2"/><path d="M14 13h2"/><path d="M14 17h2"/></svg>',
    fileSearch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3"/><circle cx="6" cy="14" r="3"/><path d="m9 17-1.5-1.5"/></svg>',
    barChart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    alertTriangle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    calendarCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    bookOpen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    euro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/></svg>',

    // Flota / Utilidades / Formación / Carpetas
    smartphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    umbrella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12a10.06 10.06 1 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/></svg>',
    graduationCap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    playCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
    folderOpen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    checkSquare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    externalLink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFilled: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    cloudRain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    panelLeftClose: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><path d="m16 15-3-3 3-3"/></svg>',
    panelLeftOpen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><path d="m14 9 3 3-3 3"/></svg>',
    trendingUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
    stickyNote: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="4.2" fill="#FF0000"/><polygon points="10,8.7 16,12 10,15.3" fill="#FFFFFF"/></svg>',
    inecoMini: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="3" width="4.5" height="18" rx="1.2" fill="#184487"/><rect x="8.2" y="3" width="4.2" height="18" rx="0.8" fill="#2B4284"/><rect x="14.1" y="3" width="3.5" height="18" rx="0.6" fill="#6E3361"/><rect x="19.2" y="3" width="2.8" height="18" rx="1" fill="#D3222A"/></svg>',
    adifMini: '<img class="org-logo-mini" src="assets/logos/adif-icon.svg" alt="" width="12" height="12" />'
  };

  ICONS.scanner = ICONS.scan;

  Object.keys(ICONS).forEach((k) => {
    ICONS[k] = ICONS[k].replace('<svg ', '<svg width="18" height="18" aria-hidden="true" ');
  });

  window.MDC_ICONS = ICONS;
  function getIcon(name) {
    return ICONS[name] || ICONS.globe;
  }

  /* Icono específico por Subgrupo */
  const SUBGROUP_ICONS = {
    'Visores y PK': 'radar',
    'Tiras y Planos': 'blueprint',
    'Visores': 'radar',
    'Didáctica': 'trophy',
    'Utilidades': 'wrench',
    'Circulación, Didáctica y PRL': 'train',
    'CRC Albacete': 'radio',
    'Horarios Operadores': 'clock',
    'SISAC H24': 'alertTriangle',
    'Power BI H24': 'barChart',
    'Suite SIOS (INECO)': 'database',
    'Gestión Documental': 'fileSearch',
    'Normativa Técnica': 'bookOpen',
    'Vínculos INECO': 'building',
    'Vínculos ADIF': 'shieldCheck',
    'Seguridad y Circulación ADIF': 'train',
    'Seguimiento de Circulaciones': 'train',
    'Contraseñas y Okta': 'key',
    'Oficina Base e IA': 'printer',
    'LAV Este': 'network',
    'Personas': 'users',
    'Gestiones de Base': 'truck',
    'Otros Vínculos': 'globe',
    'Mapas Ferroviarios': 'map',
    'Ejes LAV': 'mapPin',
    'INECO Formación': 'graduationCap',
    'Structuralia': 'video',
    'ADIF Formación': 'bookOpen'
  };

  /* ------------------------------------------------------------------------
     2. Utilidades (Escape, Búsqueda NFD sin tildes, Highlight, Storage, ARIA)
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(str) {
    return String(str ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function highlightText(text, query) {
    const raw = String(text ?? '');
    const q = normalizeText((query || '').trim());
    if (!q) return escapeHtml(raw);

    // Build normalized string with character index mapping so accents highlight accurately
    const chars = Array.from(raw);
    const normChars = [];
    const indexMap = [];
    chars.forEach((ch, idx) => {
      const stripped = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      for (let i = 0; i < stripped.length; i++) {
        normChars.push(stripped[i]);
        indexMap.push(idx);
      }
    });
    const normStr = normChars.join('');
    const ranges = [];
    let pos = 0;
    while (pos <= normStr.length - q.length) {
      const found = normStr.indexOf(q, pos);
      if (found === -1) break;
      const startOrig = indexMap[found];
      const endOrig = indexMap[found + q.length - 1] + 1;
      ranges.push([startOrig, endOrig]);
      pos = found + q.length;
    }

    if (!ranges.length) return escapeHtml(raw);

    let out = '';
    let cursor = 0;
    ranges.forEach(([s, e]) => {
      if (s > cursor) out += escapeHtml(chars.slice(cursor, s).join(''));
      out += `<mark>${escapeHtml(chars.slice(s, e).join(''))}</mark>`;
      cursor = e;
    });
    if (cursor < chars.length) out += escapeHtml(chars.slice(cursor).join(''));
    return out;
  }

  const STORAGE_KEYS = {
    theme: 'monmur_theme',
    contrast: 'monmur_contrast',
    fontScale: 'monmur_font_scale',
    density: 'monmur_density',
    reducedMotion: 'monmur_reduced_motion',
    sidebarWidth: 'monmur_sidebar_width',
    sidebarCollapsed: 'monmur_sidebar_collapsed',
    favorites: 'monmur_favorites',
    recent: 'monmur_recent',
    usage: 'monmur_usage_counts',
    view: 'monmur_view',
    collapsed: 'monmur_collapsed',
    checklist: 'monmur_checklist',
    dismissed: 'monmur_dismissed_notices',
    notes: 'monmur_notes',
    customLinks: 'monmur_custom_links',
    personalEvents: 'monmur_personal_events',
    searchHistory: 'monmur_search_history',
    networkFilter: 'monmur_network_filter'
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Ignore storage quota / private mode errors */
    }
  }

  function announce(msg) {
    const el = document.getElementById('sr-announcer');
    if (!el) return;
    el.textContent = '';
    requestAnimationFrame(() => {
      el.textContent = msg;
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
    }
    announce(msg);
  }

  function copyText(text, successMsg, onSuccess) {
    const msg = successMsg || 'Copiado al portapapeles';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => {
          showToast(msg);
          if (onSuccess) onSuccess();
        },
        () => {
          fallbackCopy(text, msg);
          if (onSuccess) onSuccess();
        }
      );
    } else {
      fallbackCopy(text, msg);
      if (onSuccess) onSuccess();
    }
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(msg);
    } catch {
      showToast('No se pudo copiar automáticamente');
    }
    document.body.removeChild(ta);
  }

  /* Detección de enlaces internos (Intranet / VPN) */
  const INTERNAL_HOSTS = [
    'impresora.local',
    'escaner.local',
    'pidame.adif',
    'segurcir.adif.es',
    'tomcat.pro.sso.adif.es',
    'ager.circulacion.sso.adif.es',
    'inicia.adif.es',
    'inet.ineco.es',
    'storage.ineco.es',
    'siosinv.ineco.es',
    'siosgdoc.ineco.es'
  ];

  function isInternalNetworkUrl(url) {
    const lower = String(url || '').toLowerCase();
    return INTERNAL_HOSTS.some((h) => lower.includes(h));
  }

  function getBadgeTypeClass(badgeType) {
    const map = {
      'PDF': 'badge-type-pdf',
      'Power BI': 'badge-type-powerbi',
      'SharePoint': 'badge-type-sharepoint',
      'Excel': 'badge-type-excel',
      'App Web': 'badge-type-appweb',
      'ADIF': 'badge-type-adif',
      'INECO': 'badge-type-ineco',
      'Okta': 'badge-type-okta',
      'YouTube': 'badge-type-youtube',
      'Red Local': 'badge-type-local',
      'Correo': 'badge-type-correo'
    };
    return map[badgeType] || 'badge-type-appweb';
  }

  /* ------------------------------------------------------------------------
     3. Estado de la Aplicación
     ------------------------------------------------------------------------ */
  const allResources = [];
  const resourceMap = new Map();

  (DATA.sections || []).forEach((sec) => {
    (sec.items || []).forEach((item) => {
      const enriched = {
        ...item,
        sectionId: sec.id,
        sectionTitle: sec.title,
        sectionAccent: sec.accent || 'blue',
        sectionIcon: sec.icon || 'globe',
        isInternalNet: isInternalNetworkUrl(item.url)
      };
      allResources.push(enriched);
      resourceMap.set(item.id, enriched);
    });
  });

  const WIDGET_VIEW_IDS = ['meteorologia', 'equipo', 'ubicacion', 'eventos', 'repositorio', 'contactos'];
  const CATEGORY_VIEW_IDS = (DATA.sections || []).map((s) => s.id);
  const DEFAULT_VIEW_ID = CATEGORY_VIEW_IDS[0] || 'recorridos';
  const VIEW_ALIASES = {
    sistemas: 'sistemas-normativa',
    corporativo: 'corporativo-accesos',
    organizacion: 'lav-este-gestiones',
    mapas: 'mapas-ejes',
    'sec-recorridos': 'recorridos'
  };
  const VIEW_LABELS = {
    favoritos: 'Favoritos y Enlaces',
    meteorologia: 'Meteo',
    equipo: 'Equipo',
    ubicacion: 'Ubicación',
    eventos: 'Calendario',
    repositorio: 'Repositorio',
    contactos: 'Contactos H24'
  };
  (DATA.sections || []).forEach((s) => {
    VIEW_LABELS[s.id] = s.title;
  });

  function resolveViewId(raw) {
    const clean = String(raw || '').replace(/^#/, '').trim();
    const mapped = VIEW_ALIASES[clean] || clean;
    if (mapped === 'favoritos') return mapped;
    if (CATEGORY_VIEW_IDS.includes(mapped) || WIDGET_VIEW_IDS.includes(mapped)) return mapped;
    return DEFAULT_VIEW_ID;
  }
  const SIDEBAR_MIN = 72;
  const SIDEBAR_MAX = 380;
  const SIDEBAR_DEFAULT = 268;
  const SIDEBAR_SNAP_COLLAPSE = 110;

  const savedSidebarWidth = Number(loadJSON(STORAGE_KEYS.sidebarWidth, SIDEBAR_DEFAULT));
  const initialSidebarWidth = Number.isFinite(savedSidebarWidth)
    ? Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, savedSidebarWidth))
    : SIDEBAR_DEFAULT;

  const state = {
    theme: loadJSON(STORAGE_KEYS.theme, null),
    contrast: loadJSON(STORAGE_KEYS.contrast, 'normal'),
    fontScale: loadJSON(STORAGE_KEYS.fontScale, 'md'),
    density: loadJSON(STORAGE_KEYS.density, 'compact'),
    reducedMotion: Boolean(loadJSON(STORAGE_KEYS.reducedMotion, false)),
    sidebarWidth: initialSidebarWidth,
    lastExpandedWidth: initialSidebarWidth >= SIDEBAR_SNAP_COLLAPSE ? initialSidebarWidth : SIDEBAR_DEFAULT,
    sidebarCollapsed: Boolean(loadJSON(STORAGE_KEYS.sidebarCollapsed, false)),
    mobileDrawerOpen: false,
    favorites: loadJSON(STORAGE_KEYS.favorites, []),
    recent: loadJSON(STORAGE_KEYS.recent, []),
    usage: loadJSON(STORAGE_KEYS.usage, {}),
    viewMode: loadJSON(STORAGE_KEYS.view, 'cards'),
    notes: loadJSON(STORAGE_KEYS.notes, {}),
    customLinks: loadJSON(STORAGE_KEYS.customLinks, []),
    personalEvents: loadJSON(STORAGE_KEYS.personalEvents, []),
    searchHistory: loadJSON(STORAGE_KEYS.searchHistory, []),
    stripTab: 'favorites',
    activeView: DEFAULT_VIEW_ID,
    activeCategory: DEFAULT_VIEW_ID,
    searchQuery: '',
    activeWidgetSpy: '',
    repoFilter: '',
    repoGroup: 'all',
    teamRole: (loadJSON('mdc_team_prefs', {}) || {}).role || 'all',
    teamSearch: '',
    teamSort: (loadJSON('mdc_team_prefs', {}) || {}).sort || 'default',
    teamView: (loadJSON('mdc_team_prefs', {}) || {}).view || 'grid',
    activeMapProvider: 'osm',
    weatherCache: {},
    activeSolarCityId: 'w-monforte',
    activeRadarLayer: 'rain',
    eventsFilter: 'all',
    eventsSort: 'date-asc',
    eventsView: 'month',
    eventsCursorDate: new Date().toISOString().slice(0, 10),
    eventsSelectedDate: new Date().toISOString().slice(0, 10),
    cmdSelectedIndex: 0,
    cmdResults: [],
    lastFocusedEl: null,
    editingNoteId: null,
    editingCustomLinkId: null,
    contextCardId: null
  };

  /* ------------------------------------------------------------------------
     4. Tema, Alto Contraste, Tamaño de Texto, Densidad y Movimiento Reducido
     ------------------------------------------------------------------------ */
  function initPreferences() {
    if (!state.theme) {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      state.theme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(state.theme, false);
    applyContrast(state.contrast, false);
    applyFontScale(state.fontScale, false);
    applyDensity(state.density, false);
    applyReducedMotion(state.reducedMotion, false);
  }

  function applyTheme(theme, notify) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    saveJSON(STORAGE_KEYS.theme, theme);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
      btn.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Cambiar a Modo Día (tecla D)' : 'Cambiar a Modo Noche / Banda de Mantenimiento (tecla D)'
      );
      btn.setAttribute('title', theme === 'dark' ? 'Modo Día (D)' : 'Modo Noche · Banda de Mantenimiento (D)');
    }
    if (notify) {
      showToast(theme === 'dark' ? 'Modo Noche activado (Banda de Mantenimiento)' : 'Modo Día activado');
    }
  }

  function applyContrast(mode, notify) {
    state.contrast = mode === 'high' ? 'high' : 'normal';
    document.documentElement.setAttribute('data-contrast', state.contrast);
    saveJSON(STORAGE_KEYS.contrast, state.contrast);
    const btn = document.getElementById('contrast-toggle-btn');
    if (btn) {
      const isHigh = state.contrast === 'high';
      btn.setAttribute('aria-pressed', String(isHigh));
      btn.setAttribute('aria-label', isHigh ? 'Desactivar modo Alto Contraste' : 'Activar modo Alto Contraste (WCAG AAA)');
    }
    if (notify) {
      showToast(state.contrast === 'high' ? 'Alto Contraste (WCAG AAA) activado' : 'Contraste estándar activado');
    }
  }

  function applyFontScale(scale, notify) {
    const valid = ['sm', 'md', 'lg'].includes(scale) ? scale : 'md';
    state.fontScale = valid;
    document.documentElement.setAttribute('data-font-scale', valid);
    saveJSON(STORAGE_KEYS.fontScale, valid);
    document.querySelectorAll('.font-scale-btn[data-font-scale]').forEach((btn) => {
      const active = btn.getAttribute('data-font-scale') === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (notify) {
      const names = { sm: 'Pequeño (A-)', md: 'Normal (A)', lg: 'Grande (A+)' };
      showToast(`Tamaño de texto: ${names[valid]}`);
    }
  }

  function applyDensity(density, notify) {
    const valid = density === 'comfortable' ? 'comfortable' : 'compact';
    state.density = valid;
    document.documentElement.setAttribute('data-density', valid);
    saveJSON(STORAGE_KEYS.density, valid);
    const compBtn = document.getElementById('density-compact-btn');
    const comfBtn = document.getElementById('density-comfortable-btn');
    if (compBtn) {
      compBtn.classList.toggle('is-active', valid === 'compact');
      compBtn.setAttribute('aria-pressed', String(valid === 'compact'));
    }
    if (comfBtn) {
      comfBtn.classList.toggle('is-active', valid === 'comfortable');
      comfBtn.setAttribute('aria-pressed', String(valid === 'comfortable'));
    }
    if (notify) {
      const names = { compact: 'Densidad Compacta', comfortable: 'Densidad Cómoda' };
      showToast(names[valid]);
    }
  }

  function applyActiveViewVisibility(animate) {
    const isSearching = Boolean(state.searchQuery.trim());
    const favView = document.getElementById('favoritos');
    const toolbar = document.getElementById('recursos');
    const sectionsEl = document.getElementById('sections-container');

    const showEl = (el) => {
      if (!el) return;
      const wasHidden = el.hidden;
      el.hidden = false;
      if (animate && wasHidden) {
        el.classList.remove('view-fade-in');
        void el.offsetWidth;
        el.classList.add('view-fade-in');
      }
    };
    const hideEl = (el) => {
      if (el) el.hidden = true;
    };

    // Hide all widget panes by default
    WIDGET_VIEW_IDS.forEach((id) => hideEl(document.getElementById(id)));

    if (isSearching) {
      hideEl(favView);
      showEl(toolbar);
      showEl(sectionsEl);
      return;
    }

    if (state.activeView === 'favoritos') {
      showEl(favView);
      hideEl(toolbar);
      hideEl(sectionsEl);
      return;
    }

    if (WIDGET_VIEW_IDS.includes(state.activeView)) {
      hideEl(favView);
      hideEl(toolbar);
      hideEl(sectionsEl);
      showEl(document.getElementById(state.activeView));
      return;
    }

    // Resource category view or 'all'
    hideEl(favView);
    showEl(toolbar);
    showEl(sectionsEl);
  }

  function setActiveView(viewId, opts) {
    const options = opts || {};
    const resolved = resolveViewId(viewId);
    state.activeView = resolved;
    if (CATEGORY_VIEW_IDS.includes(resolved)) {
      state.activeCategory = resolved;
    }
    if (options.clearSearch !== false && state.searchQuery) {
      state.searchQuery = '';
      const inp = document.getElementById('inline-search-input');
      if (inp) inp.value = '';
      updateInlineClearBtn();
    }
    applyActiveViewVisibility(options.animate !== false);
    renderSidebar();
    renderSections();
    renderViewPager();

    if (options.scrollTop !== false) {
      window.scrollTo(0, 0);
    }
    if (options.syncHash !== false) {
      syncHashFromState();
    }
    if (options.announce !== false) {
      announce(`Sección activa: ${VIEW_LABELS[resolved] || resolved}`);
    }
  }

  function renderViewPager() {
    const pager = document.getElementById('view-pager');
    if (!pager) return;
    if (state.searchQuery.trim()) {
      pager.hidden = true;
      return;
    }
    const ordered = ['favoritos', ...getSidebarOrder()];
    const idx = ordered.indexOf(state.activeView);
    if (idx < 0) {
      pager.hidden = true;
      return;
    }
    pager.hidden = false;
    const prevId = idx > 0 ? ordered[idx - 1] : ordered[ordered.length - 1];
    const nextId = idx < ordered.length - 1 ? ordered[idx + 1] : ordered[0];

    pager.innerHTML = `
      <button type="button" class="view-pager-btn" data-pager-view="${escapeHtml(prevId)}">
        <span>← ${escapeHtml(VIEW_LABELS[prevId] || prevId)}</span>
      </button>
      <span class="view-pager-pos">${idx + 1} / ${ordered.length}</span>
      <button type="button" class="view-pager-btn" data-pager-view="${escapeHtml(nextId)}">
        <span>${escapeHtml(VIEW_LABELS[nextId] || nextId)} →</span>
      </button>
    `;

    pager.querySelectorAll('[data-pager-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveView(btn.getAttribute('data-pager-view'));
      });
    });
  }

  function applyReducedMotion(enabled, notify) {
    state.reducedMotion = Boolean(enabled);
    document.documentElement.setAttribute('data-reduced-motion', String(state.reducedMotion));
    saveJSON(STORAGE_KEYS.reducedMotion, state.reducedMotion);
    if (notify) {
      showToast(state.reducedMotion ? 'Movimiento reducido activado' : 'Animaciones estándar activadas');
    }
  }

  /* ------------------------------------------------------------------------
     5. Barra Lateral Izquierda: Colapsable, Expandible, Redimensionable (4 Tiers)
     ------------------------------------------------------------------------ */
  function getSidebarTier(width) {
    if (width <= 100) return 'tier-rail';
    if (width <= 195) return 'tier-compact';
    if (width <= 279) return 'tier-normal';
    return 'tier-wide';
  }

  function applySidebarLayout(width, collapsed, persist) {
    const sidebar = document.getElementById('portal-sidebar');
    const resizer = document.getElementById('sidebar-resizer');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    const widthPill = document.getElementById('sidebar-width-pill');
    if (!sidebar) return;

    const isMobile = window.innerWidth < 1024;
    const clamped = Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, Math.round(width)));
    state.sidebarCollapsed = Boolean(collapsed);
    const effectiveWidth = state.sidebarCollapsed ? SIDEBAR_MIN : clamped;

    if (!state.sidebarCollapsed && effectiveWidth >= SIDEBAR_SNAP_COLLAPSE) {
      state.lastExpandedWidth = effectiveWidth;
    }
    state.sidebarWidth = effectiveWidth;

    document.documentElement.style.setProperty('--sidebar-width', `${effectiveWidth}px`);

    // On mobile drawer, always show wide tier inside the slide-out drawer
    const tier = isMobile ? 'tier-wide' : getSidebarTier(effectiveWidth);
    sidebar.classList.remove('tier-rail', 'tier-compact', 'tier-normal', 'tier-wide');
    sidebar.classList.add(tier);

    if (resizer) {
      resizer.setAttribute('aria-valuenow', String(effectiveWidth));
    }
    if (widthPill) {
      widthPill.textContent = `${effectiveWidth} px`;
    }
    if (collapseBtn) {
      collapseBtn.innerHTML = state.sidebarCollapsed ? ICONS.panelLeftOpen : ICONS.panelLeftClose;
      collapseBtn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
      collapseBtn.setAttribute(
        'aria-label',
        state.sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral a modo iconos'
      );
      collapseBtn.setAttribute(
        'title',
        state.sidebarCollapsed ? 'Expandir barra lateral ([)' : 'Contraer barra lateral ([)'
      );
    }

    if (persist) {
      saveJSON(STORAGE_KEYS.sidebarWidth, state.lastExpandedWidth);
      saveJSON(STORAGE_KEYS.sidebarCollapsed, state.sidebarCollapsed);
    }
  }

  function toggleSidebarCollapse() {
    if (window.innerWidth < 1024) {
      closeMobileDrawer();
      return;
    }
    if (state.sidebarCollapsed) {
      const target = Math.max(SIDEBAR_SNAP_COLLAPSE, state.lastExpandedWidth || SIDEBAR_DEFAULT);
      applySidebarLayout(target, false, true);
      announce('Barra lateral expandida');
    } else {
      applySidebarLayout(SIDEBAR_MIN, true, true);
      announce('Barra lateral contraída en modo iconos');
    }
  }

  function openMobileDrawer() {
    const sidebar = document.getElementById('portal-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const toggleBtn = document.getElementById('mobile-sidebar-toggle');
    if (!sidebar) return;
    state.lastFocusedEl = document.activeElement;
    state.mobileDrawerOpen = true;
    sidebar.classList.add('is-mobile-open');
    sidebar.classList.remove('tier-rail', 'tier-compact', 'tier-normal');
    sidebar.classList.add('tier-wide');
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
    const firstFocusable = sidebar.querySelector('button, a');
    if (firstFocusable) firstFocusable.focus();
  }

  function closeMobileDrawer() {
    const sidebar = document.getElementById('portal-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const toggleBtn = document.getElementById('mobile-sidebar-toggle');
    if (!sidebar || !state.mobileDrawerOpen) return;
    state.mobileDrawerOpen = false;
    sidebar.classList.remove('is-mobile-open');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function initSidebarInteractions() {
    const sidebar = document.getElementById('portal-sidebar');
    const resizer = document.getElementById('sidebar-resizer');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    const backdrop = document.getElementById('sidebar-backdrop');
    const favShortcut = document.getElementById('sidebar-fav-shortcut');

    applySidebarLayout(state.sidebarCollapsed ? SIDEBAR_MIN : state.sidebarWidth, state.sidebarCollapsed, false);

    if (collapseBtn) {
      collapseBtn.addEventListener('click', toggleSidebarCollapse);
    }

    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        if (state.mobileDrawerOpen) closeMobileDrawer();
        else openMobileDrawer();
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', closeMobileDrawer);
    }

    if (favShortcut) {
      favShortcut.addEventListener('click', () => {
        setActiveView('favoritos');
        closeMobileDrawer();
      });
    }

    // Drag-to-resize with Pointer Events (mouse + touch)
    if (resizer && sidebar) {
      let dragging = false;

      resizer.addEventListener('pointerdown', (e) => {
        if (window.innerWidth < 1024) return;
        dragging = true;
        sidebar.classList.add('is-resizing');
        document.body.classList.add('is-sidebar-resizing');
        try {
          resizer.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      });

      resizer.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rect = sidebar.getBoundingClientRect();
        const rawWidth = e.clientX - rect.left;
        if (rawWidth < SIDEBAR_SNAP_COLLAPSE) {
          applySidebarLayout(SIDEBAR_MIN, true, false);
        } else {
          applySidebarLayout(rawWidth, false, false);
        }
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        sidebar.classList.remove('is-resizing');
        document.body.classList.remove('is-sidebar-resizing');
        try {
          resizer.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        saveJSON(STORAGE_KEYS.sidebarWidth, state.lastExpandedWidth);
        saveJSON(STORAGE_KEYS.sidebarCollapsed, state.sidebarCollapsed);
      };

      resizer.addEventListener('pointerup', endDrag);
      resizer.addEventListener('pointercancel', endDrag);

      // Double-click resets to default 268px
      resizer.addEventListener('dblclick', () => {
        applySidebarLayout(SIDEBAR_DEFAULT, false, true);
        showToast(`Ancho de barra lateral restablecido (${SIDEBAR_DEFAULT} px)`);
      });

      // Full keyboard accessibility on separator
      resizer.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 32 : 16;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = state.sidebarCollapsed ? 160 : Math.min(SIDEBAR_MAX, state.sidebarWidth + step);
          applySidebarLayout(next, false, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = state.sidebarWidth - step;
          if (next < SIDEBAR_SNAP_COLLAPSE) applySidebarLayout(SIDEBAR_MIN, true, true);
          else applySidebarLayout(next, false, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          applySidebarLayout(SIDEBAR_MIN, true, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          applySidebarLayout(SIDEBAR_MAX, false, true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSidebarCollapse();
        }
      });
    }

    // Floating tooltip for tier-rail mode (unclipped by sidebar overflow)
    const tooltip = document.getElementById('sidebar-tooltip');
    if (sidebar && tooltip) {
      const showTip = (target) => {
        if (!sidebar.classList.contains('tier-rail') || window.innerWidth < 1024) return;
        const item = target.closest('[data-tooltip]');
        if (!item) return;
        const text = item.getAttribute('data-tooltip');
        if (!text) return;
        const rect = item.getBoundingClientRect();
        tooltip.textContent = text;
        tooltip.style.left = `${rect.right + 10}px`;
        tooltip.style.top = `${rect.top + rect.height / 2}px`;
        tooltip.classList.add('is-visible');
        tooltip.setAttribute('aria-hidden', 'false');
      };

      const hideTip = () => {
        tooltip.classList.remove('is-visible');
        tooltip.setAttribute('aria-hidden', 'true');
      };

      sidebar.addEventListener('pointerover', (e) => showTip(e.target));
      sidebar.addEventListener('pointerout', (e) => {
        if (!e.relatedTarget || !sidebar.contains(e.relatedTarget)) hideTip();
        else if (!e.relatedTarget.closest('[data-tooltip]')) hideTip();
      });
      sidebar.addEventListener('focusin', (e) => showTip(e.target));
      sidebar.addEventListener('focusout', hideTip);
    }

    // Re-evaluate tier on window resize
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && state.mobileDrawerOpen) {
        closeMobileDrawer();
      }
      applySidebarLayout(state.sidebarCollapsed ? SIDEBAR_MIN : state.sidebarWidth, state.sidebarCollapsed, false);
    });
  }

  /* ---- Orden libre de la barra lateral (se guarda por usuario) ---- */
  const SIDEBAR_ORDER_KEY = 'mdc_sidebar_order_v1';
  function getSidebarOrder() {
    const defaults = [...CATEGORY_VIEW_IDS, ...WIDGET_VIEW_IDS];
    const saved = loadJSON(SIDEBAR_ORDER_KEY, []);
    const valid = Array.isArray(saved) ? saved.filter((id, i) => defaults.includes(id) && saved.indexOf(id) === i) : [];
    return [...valid, ...defaults.filter((id) => !valid.includes(id))];
  }
  function hasCustomSidebarOrder() {
    const d = [...CATEGORY_VIEW_IDS, ...WIDGET_VIEW_IDS];
    return getSidebarOrder().some((id, i) => id !== d[i]);
  }

  function renderSidebar() {
    const catNav = document.getElementById('sidebar-categories');
    const secNav = document.getElementById('sidebar-sections');
    const favCountEl = document.getElementById('sidebar-fav-count');
    const favShortcut = document.getElementById('sidebar-fav-shortcut');

    const validFavCount = state.favorites.filter((id) => resourceMap.has(id)).length;
    const totalPersonal = validFavCount + (state.customLinks || []).length;
    if (favCountEl) favCountEl.textContent = String(totalPersonal);
    if (favShortcut) {
      const isFavActive = state.activeView === 'favoritos' && !state.searchQuery.trim();
      favShortcut.classList.toggle('is-active', isFavActive);
      if (isFavActive) favShortcut.setAttribute('aria-current', 'page');
      else favShortcut.removeAttribute('aria-current');
      favShortcut.setAttribute('data-tooltip', `Favoritos y Enlaces (${totalPersonal})`);
    }
    const favTotalBadge = document.getElementById('favoritos-total-badge');
    if (favTotalBadge) favTotalBadge.textContent = `${totalPersonal} accesos`;

    // Todas las secciones (categorías + widgets) en una sola lista reordenable
    if (catNav) {
      const teamCount = (DATA.team && DATA.team.members && DATA.team.members.length) || 14;
      const items = {};
      (DATA.sections || []).forEach((sec, i) => {
        items[sec.id] = {
          kind: 'cat', id: sec.id, title: sec.title, sub: sec.shortDesc || sec.description || '',
          icon: sec.icon || 'globe', accent: sec.accent || 'blue', count: (sec.items || []).length, shortcut: String(i + 1)
        };
      });
      [
        { id: 'meteorologia', title: 'Meteo', sub: '4 puntos · En vivo', icon: 'cloudRain', accent: 'cyan', count: (DATA.weather || []).length },
        { id: 'equipo', title: 'Equipo', sub: `${teamCount} miembros MDC`, icon: 'users', accent: 'green', count: teamCount },
        { id: 'ubicacion', title: 'Ubicación', sub: 'Mapa Cv. 825 y rutas', icon: 'mapPin', accent: 'indigo', count: '' },
        { id: 'eventos', title: 'Calendario', sub: 'Festivos, santoral y .ics', icon: 'calendarCheck', accent: 'amber', count: (DATA.events || []).length },
        { id: 'repositorio', title: 'Repositorio', sub: '21 carpetas documentales', icon: 'folderOpen', accent: 'blue', count: (DATA.repository && DATA.repository.folders && DATA.repository.folders.length) || 21 },
        { id: 'contactos', title: 'Contactos H24', sub: 'Incidencias y soporte', icon: 'phoneCall', accent: 'red', count: (DATA.contacts || []).length }
      ].forEach((w) => { items[w.id] = { kind: 'widget', ...w }; });

      catNav.removeAttribute('role');
      catNav.setAttribute('aria-label', 'Secciones del portal (arrastra para reordenar)');
      catNav.innerHTML = getSidebarOrder()
        .map((id) => items[id])
        .filter(Boolean)
        .map((c) => {
          const active = state.activeView === c.id && !state.searchQuery.trim();
          const hint = c.kind === 'cat' ? ` · Atajo teclado: ${c.shortcut}` : '';
          return `
          <button
            type="button"
            class="sidebar-item ${active ? 'is-active' : ''}"
            ${active ? 'aria-current="page"' : ''}
            data-nav-id="${escapeHtml(c.id)}"
            ${c.kind === 'cat' ? `data-cat-id="${escapeHtml(c.id)}"` : `data-widget-view="${escapeHtml(c.id)}"`}
            data-accent="${escapeHtml(c.accent)}"
            data-tooltip="${escapeHtml(c.title)}${c.count ? ` (${c.count})` : ''}"
            title="${escapeHtml(c.title)}${hint} · Arrastra para reordenar (o Alt+↑/↓)"
          >
            <span class="sidebar-item-icon" aria-hidden="true">${getIcon(c.icon)}</span>
            <span class="sidebar-item-text">
              <span class="sidebar-item-label">${escapeHtml(c.title)}</span>
              <span class="sidebar-item-sub">${escapeHtml(c.sub)}</span>
            </span>
            ${c.count ? `<span class="sidebar-item-count">${c.count}</span>` : ''}
          </button>`;
        })
        .join('') + (hasCustomSidebarOrder() ? '<button type="button" class="sidebar-order-reset" id="sidebar-order-reset" title="Volver al orden original">↺ Restablecer orden</button>' : '');
    }
    if (secNav) {
      secNav.innerHTML = '';
      const g = secNav.closest('.sidebar-group');
      if (g) g.hidden = true;
    }
  }

  /* Arrastrar (ratón/táctil) o Alt+↑/↓ para reordenar la barra lateral */
  function initSidebarReorder() {
    const nav = document.getElementById('sidebar-categories');
    if (!nav) return;
    const save = (ids) => {
      saveJSON(SIDEBAR_ORDER_KEY, ids);
      renderSidebar();
      renderViewPager();
    };
    const currentIds = () => Array.from(nav.querySelectorAll('[data-nav-id]')).map((b) => b.getAttribute('data-nav-id'));

    nav.addEventListener('click', (e) => {
      if (nav.dataset.justDragged) { e.preventDefault(); e.stopPropagation(); return; }
      const reset = e.target.closest('#sidebar-order-reset');
      if (reset) {
        localStorage.removeItem(SIDEBAR_ORDER_KEY);
        renderSidebar();
        renderViewPager();
        announce('Orden de la barra lateral restablecido');
        return;
      }
      const btn = e.target.closest('[data-nav-id]');
      if (btn) {
        setActiveView(btn.getAttribute('data-nav-id'));
        closeMobileDrawer();
      }
    }, true);

    // Teclado: Alt+↑ / Alt+↓ sobre un elemento enfocado
    nav.addEventListener('keydown', (e) => {
      if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      const btn = e.target.closest('[data-nav-id]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const ids = currentIds();
      const id = btn.getAttribute('data-nav-id');
      const i = ids.indexOf(id);
      const j = i + (e.key === 'ArrowUp' ? -1 : 1);
      if (j < 0 || j >= ids.length) return;
      ids.splice(j, 0, ids.splice(i, 1)[0]);
      save(ids);
      const again = nav.querySelector(`[data-nav-id="${CSS.escape(id)}"]`);
      if (again) again.focus();
      announce(`${VIEW_LABELS[id] || id} movida a la posición ${j + 1} de ${ids.length}`);
    }, true);

    // Ratón y táctil con Pointer Events
    let drag = null;
    nav.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const btn = e.target.closest('[data-nav-id]');
      if (!btn) return;
      drag = { btn, id: btn.getAttribute('data-nav-id'), x: e.clientX, y: e.clientY, active: false, pid: e.pointerId, touch: e.pointerType === 'touch', timer: null };
      if (drag.touch) {
        drag.timer = setTimeout(() => { if (drag) startDrag(); }, 350);
      }
    });

    function startDrag() {
      if (!drag || drag.active) return;
      drag.active = true;
      drag.btn.classList.add('is-dragging');
      nav.classList.add('is-reordering');
      try { nav.setPointerCapture(drag.pid); } catch { /* ignore */ }
      if (navigator.vibrate) navigator.vibrate(10);
    }

    nav.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.active) {
        const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
        if (drag.touch) { if (moved > 8) { clearTimeout(drag.timer); drag = null; } return; }
        if (moved < 6) return;
        startDrag();
      }
      e.preventDefault();
      const items = Array.from(nav.querySelectorAll('[data-nav-id]')).filter((b) => b !== drag.btn);
      let before = null;
      for (const it of items) {
        const r = it.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) { before = it; break; }
      }
      const reset = nav.querySelector('#sidebar-order-reset');
      nav.insertBefore(drag.btn, before || reset || null);
      // desplazamiento automático en los bordes
      const sc = document.getElementById('sidebar-scroll');
      if (sc) {
        const r = sc.getBoundingClientRect();
        if (e.clientY < r.top + 36) sc.scrollTop -= 10;
        else if (e.clientY > r.bottom - 36) sc.scrollTop += 10;
      }
    });

    const finish = (cancel) => {
      if (!drag) return;
      clearTimeout(drag.timer);
      const was = drag.active;
      const id = drag.id;
      drag.btn.classList.remove('is-dragging');
      nav.classList.remove('is-reordering');
      try { nav.releasePointerCapture(drag.pid); } catch { /* ignore */ }
      drag = null;
      if (was) {
        nav.dataset.justDragged = '1';
        setTimeout(() => { delete nav.dataset.justDragged; }, 80);
        if (cancel) { renderSidebar(); return; }
        const ids = currentIds();
        if (ids.join() === getSidebarOrder().join()) return;
        save(ids);
        announce(`${VIEW_LABELS[id] || id} movida a la posición ${ids.indexOf(id) + 1} de ${ids.length}`);
      }
    };
    nav.addEventListener('pointerup', () => finish(false));
    nav.addEventListener('pointercancel', () => finish(true));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag && drag.active) finish(true); });
  }

  function initScrollSpyAndBackToTop() {
    const topBtn = document.getElementById('back-to-top-btn');
    if (topBtn) {
      window.addEventListener(
        'scroll',
        () => {
          topBtn.classList.toggle('is-visible', window.scrollY > 360);
        },
        { passive: true }
      );
      topBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Reloj Local España (Europe/Madrid)
     ------------------------------------------------------------------------ */
  function updateClock() {
    const now = new Date();
    const timeEl = document.getElementById('live-clock');
    const dateEl = document.getElementById('live-date');

    try {
      const timeStr = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(now);

      const dateStr = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(now);

      if (timeEl) timeEl.textContent = timeStr;
      if (dateEl) dateEl.textContent = dateStr;
    } catch {
      if (timeEl) timeEl.textContent = now.toLocaleTimeString('es-ES');
    }
  }

  /* ------------------------------------------------------------------------
     7. Renderizado de Cabecera, Hero y Pie
     ------------------------------------------------------------------------ */
  function renderStaticShell() {
    const meta = DATA.meta || {};
    if (meta.portalTitle) document.title = meta.portalTitle;

    const unitTitle = document.getElementById('brand-unit-title');
    const unitLoc = document.getElementById('brand-unit-location');
    const unitCode = document.getElementById('brand-unit-code');
    if (unitTitle && meta.unitName) unitTitle.textContent = meta.unitName;
    if (unitLoc && meta.unitLocation) unitLoc.textContent = meta.unitLocation;
    if (unitCode && meta.unitCode) unitCode.textContent = meta.unitCode;

    // Hero limpio PORTAL MDC
    const hero = DATA.hero || {};
    const eyebrowEl = document.getElementById('hero-eyebrow');
    const titleEl = document.getElementById('hero-title');
    const subEl = document.getElementById('hero-subtitle');
    if (eyebrowEl) eyebrowEl.textContent = hero.eyebrow || 'INECO · LAV ESTE';
    if (titleEl) titleEl.textContent = hero.title || 'PORTAL MDC';
    if (subEl) subEl.textContent = hero.subtitle || 'Base de Mantenimiento · Monforte del Cid';

    // Footer
    const verEl = document.getElementById('footer-version');
    const updEl = document.getElementById('footer-updated');
    const linksEl = document.getElementById('footer-links');
    if (verEl && meta.version) verEl.textContent = `Versión ${meta.version}`;
    if (updEl && meta.lastUpdated) updEl.textContent = `Actualizado: ${meta.lastUpdated}`;
    if (linksEl) {
      const parts = [];
      if (meta.documentsUrl) {
        parts.push(`<a class="footer-link-btn" href="${escapeHtml(meta.documentsUrl)}" target="_blank" rel="noopener noreferrer">Documentos ↗</a>`);
      }
      parts.push(`<button type="button" class="footer-link-btn" id="footer-help-btn">Ajustes y Atajos (?)</button>`);
      linksEl.innerHTML = parts.join('');
      const fHelp = document.getElementById('footer-help-btn');
      if (fHelp) fHelp.addEventListener('click', openHelpModal);
    }

    renderQuickAccessBar();
  }

  function renderQuickAccessBar() {
    // v5.3: los accesos principales los gestiona js/quickaccess.js (editables y anclados)
    if (window.MDC_QA) { window.MDC_QA.render(); return; }
    const bar = document.getElementById('quick-access-bar');
    const items = DATA.quickAccessBar || [];
    if (!bar) return;
    if (!items.length) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    bar.innerHTML = `
      <div class="quick-access-inner">
        <span class="quick-access-label">Accesos Base</span>
        <div class="quick-access-list">
          ${items
            .map((item) => {
              const isExternal = item.external && !String(item.url || '').startsWith('mailto:');
              const targetAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
              return `
              <a
                class="quick-access-btn"
                id="${escapeHtml(item.id)}"
                href="${escapeHtml(item.url)}"${targetAttrs}
                title="${escapeHtml(item.title)} (${escapeHtml(item.badge || '')})"
                aria-label="${escapeHtml(item.title)}"
              >
                <span class="quick-access-icon" aria-hidden="true">${getIcon(item.icon)}</span>
                <span class="quick-access-title">${escapeHtml(item.title)}</span>
                ${item.badge ? `<span class="quick-access-badge">${escapeHtml(item.badge)}</span>` : ''}
              </a>`;
            })
            .join('')}
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------------
     8. Favoritos Fijados, Más Usados y Recientes (localStorage)
     ------------------------------------------------------------------------ */
  function toggleFavorite(id) {
    const idx = state.favorites.indexOf(id);
    if (idx >= 0) {
      state.favorites.splice(idx, 1);
      showToast('Recurso quitado de Mis Accesos Fijados');
    } else {
      state.favorites.unshift(id);
      showToast('Recurso fijado en Mis Accesos Fijados ★');
    }
    saveJSON(STORAGE_KEYS.favorites, state.favorites);
    renderPinnedStrip();
    renderSidebar();
    renderSections();
  }

  function recordVisit(id) {
    if (!resourceMap.has(id)) return;
    state.recent = state.recent.filter((r) => r.id !== id);
    state.recent.unshift({ id, visitedAt: Date.now() });
    if (state.recent.length > 10) state.recent = state.recent.slice(0, 10);
    saveJSON(STORAGE_KEYS.recent, state.recent);

    state.usage[id] = (state.usage[id] || 0) + 1;
    saveJSON(STORAGE_KEYS.usage, state.usage);
    renderPinnedStrip();
  }

  function renderPinnedStrip() {
    const favCountEl = document.getElementById('favorites-count');
    const customCountEl = document.getElementById('custom-count');
    const freqCountEl = document.getElementById('frequent-count');
    const recCountEl = document.getElementById('recent-count');
    const bodyEl = document.getElementById('pinned-strip-body');
    const clearBtn = document.getElementById('clear-strip-btn');
    const tabFav = document.getElementById('tab-favorites');
    const tabCustom = document.getElementById('tab-custom');
    const tabFreq = document.getElementById('tab-frequent');
    const tabRec = document.getElementById('tab-recent');

    const validFavs = state.favorites.map((id) => resourceMap.get(id)).filter(Boolean);
    const validCustom = Array.isArray(state.customLinks) ? state.customLinks : [];
    const validRecs = state.recent.map((r) => resourceMap.get(r.id)).filter(Boolean);
    const validFreqs = Object.entries(state.usage || {})
      .filter(([id, count]) => count > 0 && resourceMap.has(id))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id, count]) => ({ ...resourceMap.get(id), visitCount: count }));

    if (favCountEl) favCountEl.textContent = String(validFavs.length);
    if (customCountEl) customCountEl.textContent = String(validCustom.length);
    if (freqCountEl) freqCountEl.textContent = String(validFreqs.length);
    if (recCountEl) recCountEl.textContent = String(validRecs.length);

    if (tabFav) {
      tabFav.classList.toggle('is-active', state.stripTab === 'favorites');
      tabFav.setAttribute('aria-selected', String(state.stripTab === 'favorites'));
    }
    if (tabCustom) {
      tabCustom.classList.toggle('is-active', state.stripTab === 'custom');
      tabCustom.setAttribute('aria-selected', String(state.stripTab === 'custom'));
    }
    if (tabFreq) {
      tabFreq.classList.toggle('is-active', state.stripTab === 'frequent');
      tabFreq.setAttribute('aria-selected', String(state.stripTab === 'frequent'));
    }
    if (tabRec) {
      tabRec.classList.toggle('is-active', state.stripTab === 'recent');
      tabRec.setAttribute('aria-selected', String(state.stripTab === 'recent'));
    }

    const list =
      state.stripTab === 'favorites'
        ? validFavs
        : state.stripTab === 'custom'
        ? validCustom
        : state.stripTab === 'frequent'
        ? validFreqs
        : validRecs;

    if (clearBtn) clearBtn.hidden = list.length === 0;
    if (!bodyEl) return;

    if (!list.length) {
      const emptyMap = {
        favorites: `${ICONS.star}<span>Pulsa ★ en cualquier recurso para fijarlo aquí (puedes arrastrar para reordenar).</span>`,
        custom: `${ICONS.link}<span>Añade tus propios marcadores personales con <strong>+ Añadir enlace</strong> (guardados en este navegador y buscables en Ctrl+K).</span>`,
        frequent: `${ICONS.trendingUp}<span>Tus accesos más utilizados aparecerán aquí automáticamente ordenados por frecuencia.</span>`,
        recent: `${ICONS.clock}<span>Aquí aparecerán automáticamente los últimos recursos que abras en este navegador.</span>`
      };
      bodyEl.innerHTML = `<div class="pinned-empty">${emptyMap[state.stripTab] || emptyMap.favorites}</div>`;
      return;
    }

    if (state.stripTab === 'custom') {
      bodyEl.innerHTML = `<div class="pinned-list">${validCustom
        .map((c) => {
          const isMail = String(c.url || '').startsWith('mailto:');
          const targetAttrs = isMail ? '' : ' target="_blank" rel="noopener noreferrer"';
          return `
          <span class="pinned-chip" data-accent="indigo" title="${escapeHtml(c.note || c.url)}">
            <span class="pinned-chip-dot" style="background: var(--cat-indigo)"></span>
            <a href="${escapeHtml(c.url)}"${targetAttrs}>${escapeHtml(c.title)}</a>
            <button type="button" class="pinned-chip-edit" data-edit-custom="${escapeHtml(c.id)}" aria-label="Editar ${escapeHtml(c.title)}" title="Editar">${ICONS.edit}</button>
            <button type="button" class="pinned-chip-unpin" data-del-custom="${escapeHtml(c.id)}" aria-label="Eliminar ${escapeHtml(c.title)}" title="Eliminar">×</button>
          </span>`;
        })
        .join('')}</div>`;

      bodyEl.querySelectorAll('[data-edit-custom]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          openCustomLinkModal(btn.getAttribute('data-edit-custom'));
        });
      });
      bodyEl.querySelectorAll('[data-del-custom]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          deleteCustomLink(btn.getAttribute('data-del-custom'));
        });
      });
      return;
    }

    const isFavTab = state.stripTab === 'favorites';
    bodyEl.innerHTML = `<div class="pinned-list">${list
      .map((item) => {
        const isMail = item.url.startsWith('mailto:');
        const targetAttrs = isMail ? '' : ' target="_blank" rel="noopener noreferrer"';
        return `
        <span class="pinned-chip" data-accent="${escapeHtml(item.sectionAccent)}" ${isFavTab ? `draggable="true" data-drag-fav-id="${escapeHtml(item.id)}" title="Arrastra para reordenar"` : ''}>
          <span class="pinned-chip-dot" style="background: var(--section-accent)"></span>
          <a href="${escapeHtml(item.url)}"${targetAttrs} data-visit-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</a>
          ${item.visitCount ? `<span class="strip-count">${item.visitCount}×</span>` : ''}
          ${
            isFavTab
              ? `<button type="button" class="pinned-chip-unpin" data-unpin-id="${escapeHtml(item.id)}" aria-label="Quitar ${escapeHtml(item.title)} de fijados" title="Quitar">×</button>`
              : ''
          }
        </span>`;
      })
      .join('')}</div>`;

    bodyEl.querySelectorAll('[data-unpin-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleFavorite(btn.getAttribute('data-unpin-id'));
      });
    });

    bodyEl.querySelectorAll('[data-visit-id]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('data-visit-id');
        const res = resourceMap.get(id);
        if (res && res.modalType === 'mutua') {
          e.preventDefault();
          recordVisit(id);
          openMutuaModal();
          return;
        }
        recordVisit(id);
      });
    });

    // Drag-and-drop reordering of pinned favorites (B12)
    if (isFavTab) {
      let draggedId = null;
      bodyEl.querySelectorAll('[data-drag-fav-id]').forEach((chip) => {
        chip.addEventListener('dragstart', (e) => {
          draggedId = chip.getAttribute('data-drag-fav-id');
          chip.classList.add('is-dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedId);
          }
        });
        chip.addEventListener('dragover', (e) => {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          chip.classList.add('is-drag-over');
        });
        chip.addEventListener('dragleave', () => {
          chip.classList.remove('is-drag-over');
        });
        chip.addEventListener('drop', (e) => {
          e.preventDefault();
          chip.classList.remove('is-drag-over');
          const targetId = chip.getAttribute('data-drag-fav-id');
          if (!draggedId || !targetId || draggedId === targetId) return;
          const fromIdx = state.favorites.indexOf(draggedId);
          const toIdx = state.favorites.indexOf(targetId);
          if (fromIdx < 0 || toIdx < 0) return;
          state.favorites.splice(fromIdx, 1);
          state.favorites.splice(toIdx, 0, draggedId);
          saveJSON(STORAGE_KEYS.favorites, state.favorites);
          renderPinnedStrip();
          showToast('Orden de favoritos actualizado');
        });
        chip.addEventListener('dragend', () => {
          chip.classList.remove('is-dragging');
          draggedId = null;
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. Filtrado y Secciones con Subgrupos Visuales
     ------------------------------------------------------------------------ */
  function matchesFilter(item) {
    const q = normalizeText(state.searchQuery.trim());
    // Cross-portal search searches ALL categories when a search query is typed
    if (!q && item.sectionId !== state.activeCategory) {
      return false;
    }
    if (q) {
      const noteText = state.notes[item.id] || '';
      const haystack = normalizeText(
        [
          item.title,
          item.description,
          item.sectionTitle,
          item.subgroup || '',
          item.badgeType || '',
          item.code || '',
          item.url || '',
          noteText,
          ...(item.tags || [])
        ].join(' ')
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  }

  function resetAllFilters() {
    state.searchQuery = '';
    const inp = document.getElementById('inline-search-input');
    if (inp) inp.value = '';
    updateInlineClearBtn();
    applyActiveViewVisibility(false);
    renderSidebar();
    renderSections();
    renderViewPager();
    syncHashFromState();
    announce('Búsqueda limpiada.');
  }

  function renderSections() {
    const container = document.getElementById('sections-container');
    if (!container) return;

    const q = state.searchQuery.trim();
    const sectionsToRender = (DATA.sections || [])
      .map((sec) => {
        const filteredItems = (sec.items || [])
          .map((item) => resourceMap.get(item.id))
          .filter(Boolean)
          .filter(matchesFilter);
        return { sec, items: filteredItems };
      })
      .filter((entry) => entry.items.length > 0);

    const totalMatched = sectionsToRender.reduce((acc, s) => acc + s.items.length, 0);
    if (q) {
      announce(`${totalMatched} recurso${totalMatched === 1 ? '' : 's'} visible${totalMatched === 1 ? '' : 's'}`);
    }

    if (!sectionsToRender.length) {
      const suggestions = ['Visor MDC', 'PIDAME', 'SIOS', 'Malla', 'Horarios', 'Tickelia'];
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.search}</div>
          <h3>Sin resultados para "${escapeHtml(q)}"</h3>
          <p>No hemos encontrado recursos con esa búsqueda. Prueba con una sugerencia o limpia el filtro.</p>
          <div class="empty-suggestions">
            ${suggestions
              .map((s) => `<button type="button" class="tag-chip" data-suggest="${escapeHtml(s)}">${escapeHtml(s)}</button>`)
              .join('')}
            <button type="button" class="btn-primary-sm" id="reset-filters-btn">Limpiar búsqueda</button>
          </div>
        </div>`;

      container.querySelectorAll('[data-suggest]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-suggest');
          state.searchQuery = val;
          const inp = document.getElementById('inline-search-input');
          if (inp) inp.value = val;
          updateInlineClearBtn();
          applyActiveViewVisibility(false);
          renderSidebar();
          renderSections();
          renderViewPager();
        });
      });

      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
      return;
    }

    const isCompact = state.viewMode === 'compact';

    container.innerHTML = sectionsToRender
      .map(({ sec, items }) => {
        // Agrupar visualmente por subgroup manteniendo el orden
        const subgroupMap = new Map();
        items.forEach((item) => {
          const sg = item.subgroup || sec.title;
          if (!subgroupMap.has(sg)) subgroupMap.set(sg, []);
          subgroupMap.get(sg).push(item);
        });

        const subgroupsHtml = Array.from(subgroupMap.entries())
          .map(([sgName, sgItems]) => {
            const sgIconName = SUBGROUP_ICONS[sgName] || sec.icon || 'folder';
            return `
            <div class="subgroup-block">
              <div class="subgroup-header">
                <div class="subgroup-header-left">
                  <span class="subgroup-icon" aria-hidden="true">${getIcon(sgIconName)}</span>
                  <h3 class="subgroup-title">${escapeHtml(sgName)}</h3>
                </div>
                <div class="subgroup-header-right">
                  <span class="subgroup-count">${sgItems.length}</span>
                </div>
              </div>
              <div class="cards-grid ${isCompact ? 'is-compact' : ''}">
                ${sgItems.map((item) => renderResourceCard(item, q)).join('')}
              </div>
            </div>`;
          })
          .join('');

        return `
        <section class="resource-section" id="sec-${escapeHtml(sec.id)}" data-accent="${escapeHtml(sec.accent || 'blue')}">
          <div class="section-header">
            <div class="section-header-left">
              <span class="ineco-bars-marker" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
              <div class="section-title-group">
                <div class="section-title-row">
                  <h2 class="section-title">${escapeHtml(sec.title)}</h2>
                  <span class="section-count-badge">${items.length}</span>
                </div>
                <p class="section-desc">${escapeHtml(sec.description || '')}</p>
              </div>
            </div>
          </div>
          <div class="subgroups-stack">
            ${subgroupsHtml}
          </div>
        </section>`;
      })
      .join('');

    container.querySelectorAll('[data-pin-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(btn.getAttribute('data-pin-id'));
      });
    });

    container.querySelectorAll('[data-note-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openNoteModal(btn.getAttribute('data-note-id'));
      });
    });

    container.querySelectorAll('[data-copy-url]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const url = btn.getAttribute('data-copy-url');
        copyText(url, 'Enlace copiado al portapapeles', () => {
          btn.classList.add('is-copied');
          btn.innerHTML = ICONS.check;
          setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.innerHTML = ICONS.copy;
          }, 1600);
        });
      });
    });

    container.querySelectorAll('[data-visit-id]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('data-visit-id');
        const res = resourceMap.get(id);
        if (res && res.modalType === 'mutua') {
          e.preventDefault();
          recordVisit(id);
          openMutuaModal();
          return;
        }
        recordVisit(id);
      });
    });

    // Right-click custom context menu on cards (B13)
    container.querySelectorAll('.resource-card[data-card-id]').forEach((card) => {
      card.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openCardContextMenu(card.getAttribute('data-card-id'), e.clientX, e.clientY);
      });
    });
  }

  function renderResourceCard(item, query) {
    const isPinned = state.favorites.includes(item.id);
    const noteText = state.notes[item.id] || '';
    const hasNote = Boolean(noteText.trim());
    const isMail = item.url.startsWith('mailto:');
    const isMutua = item.modalType === 'mutua';
    const isYoutube = Boolean(item.isYoutube || item.icon === 'youtube');
    const targetAttrs = isMail || isMutua ? '' : ' target="_blank" rel="noopener noreferrer"';

    const isAdifLink = item.badgeType === 'ADIF' || /V[ií]nculos ADIF|ADIF Formaci/i.test(item.subgroup || '');
    const cardLogo = item.logo || (isAdifLink ? 'assets/logos/adif-mark.png' : '');

    const metaParts = [];
    if (item.badgeType) metaParts.push(escapeHtml(item.badgeType));
    if (item.code) metaParts.push(highlightText(item.code, query));
    if (item.isInternalNet) metaParts.push('<span class="card-micro-net" title="Requiere red corporativa INECO/ADIF o VPN">Intranet</span>');

    return `
      <article
        class="resource-card${isYoutube ? ' is-youtube-card' : ''}${isMutua ? ' is-mutua-card' : ''}"
        tabindex="0"
        data-card-id="${escapeHtml(item.id)}"
        data-accent="${escapeHtml(item.sectionAccent)}"
        ${hasNote ? `title="Nota personal: ${escapeHtml(noteText)}"` : ''}
      >
        <div class="card-top">
          ${cardLogo
            ? `<div class="card-icon card-icon-logo" aria-hidden="true"><img src="${escapeHtml(cardLogo)}" alt="" loading="lazy" /></div>`
            : `<div class="card-icon${isYoutube ? ' is-youtube-icon' : ''}" aria-hidden="true">${getIcon(isYoutube ? 'youtube' : (item.icon || item.sectionIcon))}</div>`}
          <div class="card-head-meta">
            <h4 class="card-title">
              <a href="${escapeHtml(item.url)}"${targetAttrs} data-visit-id="${escapeHtml(item.id)}">
                ${highlightText(item.title, query)}
              </a>
            </h4>
            <div class="card-micro-meta">
              ${hasNote ? `<span class="card-note-dot" title="Nota: ${escapeHtml(noteText)}"></span>` : ''}
              <span>${metaParts.join(' · ')}</span>
            </div>
          </div>
          <div class="card-hover-actions">
            <button
              type="button"
              class="card-act-btn card-note-btn ${hasNote ? 'has-note' : ''}"
              data-note-id="${escapeHtml(item.id)}"
              aria-label="${hasNote ? 'Editar nota personal' : 'Añadir nota personal'}: ${escapeHtml(item.title)}"
              title="${hasNote ? `Nota: ${escapeHtml(noteText)}` : 'Añadir nota personal'}"
            >${ICONS.stickyNote}</button>
            <button
              type="button"
              class="card-act-btn"
              data-copy-url="${escapeHtml(item.url)}"
              aria-label="Copiar enlace de ${escapeHtml(item.title)}"
              title="Copiar URL (tecla C)"
            >${ICONS.copy}</button>
            <button
              type="button"
              class="card-act-btn card-pin-btn"
              data-pin-id="${escapeHtml(item.id)}"
              aria-pressed="${isPinned}"
              aria-label="${isPinned ? 'Quitar de fijados' : 'Fijar en Mis Accesos Fijados'}: ${escapeHtml(item.title)}"
              title="${isPinned ? 'Quitar de fijados (F)' : 'Fijar arriba (F)'}"
            >${isPinned ? ICONS.starFilled : ICONS.star}</button>
          </div>
        </div>

        <p class="card-desc">${highlightText(item.description || '', query)}</p>
      </article>`;
  }

  /* ------------------------------------------------------------------------
     10. WIDGET 1: Centro Meteorológico Visual y Animado (Open-Meteo + Windy)
     ------------------------------------------------------------------------ */
  function mapWeatherCode(code) {
    if (code === 0) return { label: 'Despejado', icon: 'sun', cond: 'sunny' };
    if (code === 1 || code === 2) return { label: 'Poco nuboso', icon: 'partly', cond: 'sunny' };
    if (code === 3) return { label: 'Cubierto', icon: 'cloud', cond: 'cloudy' };
    if (code === 45 || code === 48) return { label: 'Niebla', icon: 'cloud', cond: 'cloudy' };
    if (code >= 51 && code <= 67) return { label: 'Lluvia / Llovizna', icon: 'rain', cond: 'rain' };
    if (code >= 71 && code <= 77) return { label: 'Nieve', icon: 'rain', cond: 'rain' };
    if (code >= 80 && code <= 82) return { label: 'Chubascos', icon: 'rain', cond: 'rain' };
    if (code >= 95) return { label: 'Tormenta', icon: 'storm', cond: 'storm' };
    return { label: 'Variable', icon: 'partly', cond: 'cloudy' };
  }

  function getAnimatedWeatherSvg(iconType, isDay) {
    if (iconType === 'sun') {
      if (isDay === 0) {
        return `<svg class="w-anim-svg w-anim-moon" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
          <path d="M29.5 11.5A12.5 12.5 0 1 0 36.5 31a10 10 0 1 1-7-19.5Z" fill="#93C5FD" stroke="#60A5FA" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="34" cy="14" r="1.6" fill="#FDE68A" class="w-star-twinkle"/>
          <circle cx="38" cy="21" r="1.2" fill="#FDE68A" class="w-star-twinkle-2"/>
        </svg>`;
      }
      return `<svg class="w-anim-svg w-anim-sun" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
        <g class="w-sun-rays" stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round">
          <line x1="24" y1="5" x2="24" y2="10"/>
          <line x1="24" y1="38" x2="24" y2="43"/>
          <line x1="5" y1="24" x2="10" y2="24"/>
          <line x1="38" y1="24" x2="43" y2="24"/>
          <line x1="10.6" y1="10.6" x2="14.2" y2="14.2"/>
          <line x1="33.8" y1="33.8" x2="37.4" y2="37.4"/>
          <line x1="37.4" y1="10.6" x2="33.8" y2="14.2"/>
          <line x1="14.2" y1="33.8" x2="10.6" y2="37.4"/>
        </g>
        <circle cx="24" cy="24" r="9.5" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6" class="w-sun-core"/>
      </svg>`;
    }
    if (iconType === 'partly') {
      return `<svg class="w-anim-svg w-anim-partly" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
        <g class="w-sun-rays-sm">
          <circle cx="19" cy="18" r="7" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.4"/>
          <line x1="19" y1="6" x2="19" y2="9" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
          <line x1="7" y1="18" x2="10" y2="18" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
          <line x1="10.5" y1="9.5" x2="12.8" y2="11.8" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
          <line x1="27.5" y1="9.5" x2="25.2" y2="11.8" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
        </g>
        <path class="w-cloud-drift" d="M16 35h20a7 7 0 0 0 1.4-13.86A9.5 9.5 0 0 0 19.3 18.6 6.5 6.5 0 0 0 16 35Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    }
    if (iconType === 'rain') {
      return `<svg class="w-anim-svg w-anim-rain" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
        <path class="w-cloud-drift" d="M13 29h22a7 7 0 0 0 1.5-13.8A9.5 9.5 0 0 0 18 13.4 6.8 6.8 0 0 0 13 29Z" fill="#CBD5E1" stroke="#64748B" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="17" y1="32" x2="15" y2="39" stroke="#3B82F6" stroke-width="2.2" stroke-linecap="round" class="w-rain-drop w-drop-1"/>
        <line x1="24" y1="33" x2="22" y2="41" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" class="w-rain-drop w-drop-2"/>
        <line x1="31" y1="32" x2="29" y2="39" stroke="#3B82F6" stroke-width="2.2" stroke-linecap="round" class="w-rain-drop w-drop-3"/>
      </svg>`;
    }
    if (iconType === 'storm') {
      return `<svg class="w-anim-svg w-anim-storm" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
        <path class="w-cloud-drift" d="M13 28h22a7 7 0 0 0 1.5-13.8A9.5 9.5 0 0 0 18 12.4 6.8 6.8 0 0 0 13 28Z" fill="#94A3B8" stroke="#475569" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="25,27 19,36 24,36 21,44 31,33 26,33 29,27" fill="#FBBF24" stroke="#D97706" stroke-width="1" class="w-bolt-flash"/>
      </svg>`;
    }
    return `<svg class="w-anim-svg w-anim-cloud" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
      <path class="w-cloud-drift-slow" d="M11 26h18a5.5 5.5 0 0 0 1-10.9A7.5 7.5 0 0 0 15.5 14 5.5 5.5 0 0 0 11 26Z" fill="#CBD5E1" opacity="0.7"/>
      <path class="w-cloud-drift" d="M14 34h21a6.8 6.8 0 0 0 1.4-13.4A9 9 0 0 0 19 18.8 6.4 6.4 0 0 0 14 34Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`;
  }

  function degToCompass(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    const val = Number(deg);
    if (!Number.isFinite(val)) return '—';
    return dirs[Math.round(((val % 360) / 45)) % 8];
  }

  function formatDurationHours(seconds) {
    const secs = Number(seconds);
    if (!Number.isFinite(secs) || secs <= 0) return '--';
    const h = Math.floor(secs / 3600);
    const m = Math.round((secs % 3600) / 60);
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function extractTimeHHMM(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return '--:--';
    const idx = isoStr.indexOf('T');
    return idx >= 0 ? isoStr.slice(idx + 1, idx + 6) : isoStr;
  }

  function getMadridMinutesNow() {
    try {
      const parts = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      const h = parseInt((parts.find((p) => p.type === 'hour') || { value: '12' }).value, 10);
      const m = parseInt((parts.find((p) => p.type === 'minute') || { value: '0' }).value, 10);
      return h * 60 + m;
    } catch {
      const d = new Date();
      return d.getHours() * 60 + d.getMinutes();
    }
  }

  function hhmmToMinutes(hhmm) {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
    return h * 60 + m;
  }

  function renderSolarPanel() {
    const panel = document.getElementById('weather-solar-panel');
    const locations = DATA.weather || [];
    if (!panel || !locations.length) return;

    const activeLoc = locations.find((l) => l.id === state.activeSolarCityId) || locations[1] || locations[0];
    state.activeSolarCityId = activeLoc.id;
    const data = state.weatherCache[activeLoc.id];

    const sunriseStr = data && data.daily && data.daily.sunrise ? extractTimeHHMM(data.daily.sunrise[0]) : '--:--';
    const sunsetStr = data && data.daily && data.daily.sunset ? extractTimeHHMM(data.daily.sunset[0]) : '--:--';
    const daylightStr = data && data.daily && data.daily.daylight_duration ? formatDurationHours(data.daily.daylight_duration[0]) : '--';
    const sunshineStr = data && data.daily && data.daily.sunshine_duration ? formatDurationHours(data.daily.sunshine_duration[0]) : '--';

    const riseMin = hhmmToMinutes(sunriseStr);
    const setMin = hhmmToMinutes(sunsetStr);
    const nowMin = getMadridMinutesNow();
    let progress = 0.5;
    let isDayNow = true;
    if (setMin > riseMin) {
      if (nowMin < riseMin) {
        progress = 0;
        isDayNow = false;
      } else if (nowMin > setMin) {
        progress = 1;
        isDayNow = false;
      } else {
        progress = (nowMin - riseMin) / (setMin - riseMin);
        isDayNow = true;
      }
    }

    // Semicircle arc centered at (140, 118), radius 102, from angle PI (left) to 0 (right)
    const cx = 140;
    const cy = 118;
    const r = 102;
    const theta = Math.PI * (1 - progress);
    const sunX = (cx + r * Math.cos(theta)).toFixed(1);
    const sunY = (cy - r * Math.sin(theta)).toFixed(1);
    const arcLen = Math.PI * r;
    const dashOffset = (arcLen * (1 - progress)).toFixed(1);

    panel.innerHTML = `
      <div class="solar-panel-head">
        <div class="solar-panel-title-wrap">
          <span class="solar-panel-icon" aria-hidden="true">${ICONS.sun}</span>
          <div>
            <h3 class="solar-panel-title">Ciclo Solar y Luz Diurna</h3>
            <span class="solar-panel-sub">Posición solar en vivo · ${escapeHtml(activeLoc.city)} (${isDayNow ? 'Luz diurna' : 'Noche'})</span>
          </div>
        </div>
        <div class="solar-city-tabs" role="tablist" aria-label="Seleccionar municipio para ciclo solar">
          ${locations
            .map(
              (l) => `
            <button type="button" class="solar-city-tab ${l.id === activeLoc.id ? 'is-active' : ''}" role="tab" aria-selected="${l.id === activeLoc.id}" data-solar-city="${escapeHtml(l.id)}">
              ${escapeHtml(l.city)}
            </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="solar-panel-body">
        <div class="solar-arc-wrap">
          <svg class="solar-arc-svg" viewBox="0 0 280 138" width="280" height="138" role="img" aria-label="Arco solar de ${escapeHtml(activeLoc.city)}: amanecer ${sunriseStr}, anochecer ${sunsetStr}">
            <defs>
              <linearGradient id="solar-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#F59E0B"/>
                <stop offset="50%" stop-color="#FBBF24"/>
                <stop offset="100%" stop-color="#EA580C"/>
              </linearGradient>
              <radialGradient id="solar-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#FDE047" stop-opacity="0.95"/>
                <stop offset="55%" stop-color="#F59E0B" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <!-- Horizonte -->
            <line x1="18" y1="${cy}" x2="262" y2="${cy}" stroke="var(--border-default)" stroke-width="1.5" stroke-dasharray="4 4"/>
            <!-- Arco base -->
            <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="var(--border-subtle)" stroke-width="3" stroke-linecap="round"/>
            <!-- Progreso solar -->
            <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="url(#solar-arc-grad)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${arcLen.toFixed(1)}" stroke-dashoffset="${dashOffset}" class="solar-arc-progress"/>
            <!-- Posición del sol -->
            <g class="solar-sun-marker ${isDayNow ? 'is-day' : 'is-night'}">
              <circle cx="${sunX}" cy="${sunY}" r="18" fill="url(#solar-glow)" class="solar-sun-halo"/>
              <circle cx="${sunX}" cy="${sunY}" r="7.5" fill="${isDayNow ? '#FBBF24' : '#64748B'}" stroke="#FFFFFF" stroke-width="2"/>
            </g>
            <!-- Etiquetas amanecer / anochecer -->
            <text x="${cx - r}" y="134" text-anchor="middle" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${sunriseStr}</text>
            <text x="${cx + r}" y="134" text-anchor="middle" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${sunsetStr}</text>
          </svg>
        </div>

        <div class="solar-stats-grid">
          <div class="solar-stat-card">
            <span class="solar-stat-label">Amanecer</span>
            <strong class="solar-stat-value mono">${sunriseStr}</strong>
          </div>
          <div class="solar-stat-card">
            <span class="solar-stat-label">Anochecer</span>
            <strong class="solar-stat-value mono">${sunsetStr}</strong>
          </div>
          <div class="solar-stat-card">
            <span class="solar-stat-label">Horas de luz</span>
            <strong class="solar-stat-value mono">${daylightStr}</strong>
          </div>
          <div class="solar-stat-card">
            <span class="solar-stat-label">Horas de sol</span>
            <strong class="solar-stat-value mono">${sunshineStr}</strong>
          </div>
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-solar-city]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSolarCityId = btn.getAttribute('data-solar-city');
        renderSolarPanel();
      });
    });
  }

  const RADAR_LAYERS = [
    { id: 'rain', label: 'Radar / Lluvia' },
    { id: 'wind', label: 'Viento' },
    { id: 'clouds', label: 'Nubes' },
    { id: 'temp', label: 'Temperatura' }
  ];

  function renderRadarPanel() {
    const panel = document.getElementById('weather-radar-panel');
    if (!panel) return;

    const layer = RADAR_LAYERS.some((l) => l.id === state.activeRadarLayer) ? state.activeRadarLayer : 'rain';
    const windySrc = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km/h&zoom=9&overlay=${encodeURIComponent(layer)}&product=ecmwf&level=surface&lat=38.407&lon=-0.694`;

    panel.innerHTML = `
      <div class="radar-panel-head">
        <div class="radar-title-wrap">
          <span class="radar-icon" aria-hidden="true">${ICONS.radar}</span>
          <div>
            <h3 class="solar-panel-title">Mapa y Radar Meteorológico · Corredor MDC</h3>
            <span class="solar-panel-sub">Centrado en Monforte del Cid (38.41° N, 0.69° O) · Windy ECMWF</span>
          </div>
        </div>
        <div class="radar-layer-tabs" role="tablist" aria-label="Capas del radar meteorológico">
          ${RADAR_LAYERS.map(
            (l) => `
            <button type="button" class="solar-city-tab ${l.id === layer ? 'is-active' : ''}" role="tab" aria-selected="${l.id === layer}" data-radar-layer="${l.id}">
              ${escapeHtml(l.label)}
            </button>`
          ).join('')}
        </div>
      </div>

      <div class="radar-iframe-wrap">
        <iframe
          class="radar-iframe"
          title="Mapa meteorológico interactivo Windy centrado en Monforte del Cid"
          src="${windySrc}"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
        ></iframe>
      </div>

      <div class="radar-links-bar">
        <a class="weather-link-btn" href="https://www.aemet.es/es/eltiempo/observacion/radar?w=1&p=va" target="_blank" rel="noopener noreferrer">
          <span>AEMET Radar Valencia</span>${ICONS.externalLink}
        </a>
        <a class="weather-link-btn" href="https://www.aemet.es/es/eltiempo/prediccion/avisos?l=7703" target="_blank" rel="noopener noreferrer">
          <span>AEMET Avisos Alicante</span>${ICONS.externalLink}
        </a>
        <a class="weather-link-btn" href="https://www.aemet.es/es/eltiempo/prediccion/avisos?l=7202" target="_blank" rel="noopener noreferrer">
          <span>AEMET Avisos Albacete</span>${ICONS.externalLink}
        </a>
        <a class="weather-link-btn" href="https://www.windy.com/38.407/-0.694?${encodeURIComponent(layer)},38.407,-0.694,9" target="_blank" rel="noopener noreferrer">
          <span>Windy.com</span>${ICONS.externalLink}
        </a>
      </div>
    `;

    panel.querySelectorAll('[data-radar-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeRadarLayer = btn.getAttribute('data-radar-layer');
        renderRadarPanel();
      });
    });
  }

  function buildHourlySparkStrip(hourly) {
    if (!hourly || !Array.isArray(hourly.time) || !hourly.time.length) return '';

    // Find current Madrid hour index
    let nowIsoPrefix = '';
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false
      }).formatToParts(now);
      const getP = (t) => (parts.find((p) => p.type === t) || {}).value || '00';
      nowIsoPrefix = `${getP('year')}-${getP('month')}-${getP('day')}T${getP('hour')}:00`;
    } catch {
      nowIsoPrefix = '';
    }

    let startIdx = nowIsoPrefix ? hourly.time.findIndex((t) => t >= nowIsoPrefix) : 0;
    if (startIdx < 0) startIdx = 0;

    const slice = [];
    for (let i = startIdx; i < Math.min(startIdx + 12, hourly.time.length); i += 1) {
      slice.push({
        hour: extractTimeHHMM(hourly.time[i]).slice(0, 2),
        temp: Math.round(hourly.temperature_2m[i]),
        prob: Math.round(hourly.precipitation_probability ? hourly.precipitation_probability[i] || 0 : 0)
      });
    }
    if (!slice.length) return '';

    return `
      <div class="weather-hourly-wrap" aria-label="Previsión próximas 12 horas">
        <div class="weather-hourly-head">
          <span>Próximas 12h</span>
          <span class="mono">Temp · % lluvia</span>
        </div>
        <div class="weather-hourly-strip">
          ${slice
            .map(
              (h) => `
            <div class="weather-hour-col" title="${h.hour}:00 · ${h.temp}°C · Prob. lluvia ${h.prob}%">
              <span class="weather-hour-temp mono">${h.temp}°</span>
              <span class="weather-hour-bar-track">
                <span class="weather-hour-bar-fill" style="height:${Math.max(8, h.prob)}%"></span>
              </span>
              <span class="weather-hour-lbl mono">${h.hour}h</span>
            </div>`
            )
            .join('')}
        </div>
      </div>`;
  }

  function getWorkabilityStatus(cur, daily) {
    const wind = Number(cur.wind_speed_10m ?? 0);
    const rain = Number(cur.precipitation ?? cur.rain ?? 0);
    const precipSum = daily && daily.precipitation_sum ? Number(daily.precipitation_sum[0] || 0) : rain;
    const precipProb = daily && daily.precipitation_probability_max ? Number(daily.precipitation_probability_max[0] || 0) : 0;
    const code = Number(cur.weather_code ?? 0);

    if (code >= 95 || rain >= 1.5 || precipSum >= 4 || precipProb >= 65) {
      return { level: 'danger', label: 'Alerta lluvia', detail: `Lluvia ${precipSum.toFixed(1)} mm (${precipProb}%)` };
    }
    if (wind >= 30 || (daily && daily.wind_speed_10m_max && Number(daily.wind_speed_10m_max[0]) >= 38)) {
      return { level: 'warn', label: 'Precaución viento', detail: `Viento ${Math.round(wind)} km/h` };
    }
    return { level: 'ok', label: 'Apto trabajos en vía', detail: `Viento ${Math.round(wind)} km/h · Seco` };
  }

  function renderWeatherAlertsBanner() {
    const banner = document.getElementById('weather-alerts-banner');
    const locations = DATA.weather || [];
    if (!banner || !locations.length) return;

    const entries = locations
      .map((loc) => {
        const json = state.weatherCache[loc.id];
        if (!json || !json.current) return null;
        const st = getWorkabilityStatus(json.current, json.daily || {});
        return {
          loc,
          temp: Math.round(json.current.temperature_2m),
          wind: Math.round(json.current.wind_speed_10m ?? 0),
          precipProb: json.daily && json.daily.precipitation_probability_max ? Math.round(json.daily.precipitation_probability_max[0] || 0) : 0,
          status: st
        };
      })
      .filter(Boolean);

    if (!entries.length) {
      banner.innerHTML = `<div class="weather-alert-summary is-loading">Evaluando operatividad en vía del corredor Alicante – Bonete…</div>`;
      return;
    }

    const hasDanger = entries.some((e) => e.status.level === 'danger');
    const hasWarn = entries.some((e) => e.status.level === 'warn');
    const overall = hasDanger
      ? { level: 'danger', title: 'Alerta lluvia en tramo LAV', sub: 'Revisar drenajes, visibilidad y trabajos en vía' }
      : hasWarn
      ? { level: 'warn', title: 'Precaución viento en corredor', sub: 'Atención a trabajos en altura, catenaria y pórticos' }
      : { level: 'ok', title: 'Apto trabajos en vía · Corredor favorable', sub: 'Condiciones estables entre Alicante y Bonete' };

    banner.innerHTML = `
      <div class="weather-alerts-shell" data-alert-level="${overall.level}">
        <div class="weather-alerts-head">
          <span class="weather-alert-pill is-${overall.level}">${overall.level === 'ok' ? ICONS.check : ICONS.alertTriangle}<span>${escapeHtml(overall.title)}</span></span>
          <span class="weather-alert-sub">${escapeHtml(overall.sub)}</span>
        </div>
        <div class="weather-alerts-stations">
          ${entries
            .map(
              (e) => `
            <div class="weather-station-chip is-${e.status.level}" title="${escapeHtml(e.loc.city)}: ${escapeHtml(e.status.detail)}">
              <span class="weather-station-dot" aria-hidden="true"></span>
              <strong>${escapeHtml(e.loc.city)}</strong>
              <span class="mono">${e.temp}° · ${e.wind} km/h · ${e.precipProb}%</span>
              <span class="weather-station-tag">${escapeHtml(e.status.label)}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>`;
  }

  function renderCorridorProfileChart() {
    const locations = DATA.weather || [];
    const weatherSec = document.getElementById('meteorologia');
    const radarPanel = document.getElementById('weather-radar-panel');
    if (!weatherSec || !locations.length) return;

    let profileEl = document.getElementById('weather-corridor-profile');
    if (!profileEl) {
      profileEl = document.createElement('div');
      profileEl.id = 'weather-corridor-profile';
      profileEl.className = 'weather-corridor-profile block-card';
      profileEl.setAttribute('aria-label', 'Perfil térmico y de lluvia del corredor');
      if (radarPanel) weatherSec.insertBefore(profileEl, radarPanel);
      else weatherSec.appendChild(profileEl);
    }

    const pts = locations.slice().reverse().map((loc) => {
      const json = state.weatherCache[loc.id];
      const cur = json && json.current ? json.current : null;
      const daily = json && json.daily ? json.daily : null;
      return {
        city: loc.city,
        temp: cur ? Math.round(cur.temperature_2m) : null,
        wind: cur ? Math.round(cur.wind_speed_10m ?? 0) : 0,
        prob: daily && daily.precipitation_probability_max ? Math.round(daily.precipitation_probability_max[0] || 0) : 0
      };
    });

    if (pts.some((p) => p.temp === null)) return;

    const temps = pts.map((p) => p.temp);
    const minT = Math.min(...temps) - 2;
    const maxT = Math.max(...temps) + 2;
    const spanT = Math.max(4, maxT - minT);

    const w = 640;
    const h = 150;
    const padX = 76;
    const padTop = 28;
    const padBottom = 38;
    const plotW = w - padX * 2;
    const plotH = h - padTop - padBottom;

    const coords = pts.map((p, idx) => {
      const x = padX + (plotW * idx) / Math.max(1, pts.length - 1);
      const y = padTop + plotH - ((p.temp - minT) / spanT) * plotH;
      const barH = Math.max(4, Math.round((p.prob / 100) * 44));
      return { ...p, x, y, barH };
    });

    const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPoints = `${coords[0].x.toFixed(1)},${padTop + plotH} ${polyPoints} ${coords[coords.length - 1].x.toFixed(1)},${padTop + plotH}`;

    profileEl.innerHTML = `
      <div class="corridor-profile-head">
        <div>
          <h3 class="solar-panel-title">Perfil Térmico y Lluvia del Corredor · Bonete → Alicante</h3>
          <span class="solar-panel-sub">Comparativa instantánea de temperatura (°C), probabilidad de lluvia (%) y viento en los 4 puntos del tramo</span>
        </div>
      </div>
      <div class="corridor-svg-wrap">
        <svg class="corridor-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico comparativo de temperatura y lluvia entre Bonete, Villena, Monforte del Cid y Alicante, de izquierda a derecha">
          <defs>
            <linearGradient id="corridor-temp-area" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          <line x1="${padX - 24}" y1="${padTop + plotH}" x2="${w - padX + 24}" y2="${padTop + plotH}" stroke="var(--border-subtle)" stroke-width="1"/>
          <polygon points="${areaPoints}" fill="url(#corridor-temp-area)"/>
          <polyline points="${polyPoints}" fill="none" stroke="#0EA5E9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          ${coords
            .map(
              (c) => `
            <rect x="${(c.x - 10).toFixed(1)}" y="${(padTop + plotH - c.barH).toFixed(1)}" width="20" height="${c.barH}" rx="4" fill="#3B82F6" opacity="0.25"/>
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="2"/>
            <text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="700" font-family="var(--font-mono)">${c.temp}°C</text>
            <text x="${c.x.toFixed(1)}" y="${h - 18}" text-anchor="middle" fill="var(--text-primary)" font-size="11.5" font-weight="600" font-family="var(--font-sans)">${escapeHtml(c.city)}</text>
            <text x="${c.x.toFixed(1)}" y="${h - 5}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">💧 ${c.prob}% · 💨 ${c.wind} km/h</text>
          `
            )
            .join('')}
        </svg>
      </div>`;
  }

  function buildSevenDayStrip(daily) {
    if (!daily || !Array.isArray(daily.time) || !daily.time.length) return '';
    const daysEs = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const days = daily.time.slice(0, 7).map((iso, idx) => {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const label = idx === 0 ? 'Hoy' : daysEs[dt.getDay()];
      const tMax = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[idx]) : '--';
      const tMin = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[idx]) : '--';
      const prob = daily.precipitation_probability_max ? Math.round(daily.precipitation_probability_max[idx] || 0) : 0;
      return `
        <div class="weather-7d-col" title="${iso}: Mín ${tMin}° / Máx ${tMax}° · Lluvia ${prob}%">
          <span class="weather-7d-day">${label}</span>
          <span class="weather-7d-temps mono"><strong>${tMax}°</strong><span>${tMin}°</span></span>
          <span class="weather-7d-prob mono">${prob}%</span>
        </div>`;
    });

    return `
      <div class="weather-7d-wrap" aria-label="Previsión extendida 7 días">
        <div class="weather-hourly-head">
          <span>Previsión 7 días</span>
          <span class="mono">Máx/Mín · % lluvia</span>
        </div>
        <div class="weather-7d-strip">${days.join('')}</div>
      </div>`;
  }

  /* Resumen meteorológico del tramo para pegar en un parte o mensaje */
  function copyWeatherSummary() {
    const locs = (DATA.weather && DATA.weather.locations) || DATA.weather || [];
    const lines = [];
    (Array.isArray(locs) ? locs : []).forEach((loc) => {
      const j = state.weatherCache[loc.id];
      if (!j || !j.current) return;
      const c = j.current;
      lines.push(`${loc.city}: ${Math.round(c.temperature_2m)}°C · viento ${Math.round(c.wind_speed_10m)} km/h ${degToCompass(Math.round(c.wind_direction_10m || 0))} · humedad ${Math.round(c.relative_humidity_2m)}% · ${mapWeatherCode(c.weather_code).label}`);
    });
    if (!lines.length) { showToast('Aún no hay datos meteorológicos que copiar'); return; }
    const hhmm = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    copyText(`Meteorología tramo MDC (${hhmm})\n${lines.join('\n')}`, 'Resumen meteorológico copiado');
  }

  /* Actualización automática cada 10 min con cuenta atrás visible */
  const WEATHER_REFRESH_MS = 10 * 60 * 1000;
  let weatherNextAt = Date.now() + WEATHER_REFRESH_MS;
  function resetWeatherCountdown() { weatherNextAt = Date.now() + WEATHER_REFRESH_MS; }
  function startWeatherCountdown() {
    const el = document.getElementById('weather-countdown');
    setInterval(() => {
      const left = weatherNextAt - Date.now();
      if (left <= 0) {
        if (document.visibilityState === 'visible') renderWeather(false);
        resetWeatherCountdown();
        return;
      }
      if (el && state.activeView === 'meteorologia') {
        const m = Math.floor(left / 60000);
        const sec = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
        el.textContent = `Próxima en ${m}:${sec}`;
      }
    }, 1000);
  }

  function renderWeather(notify) {
    const grid = document.getElementById('weather-grid');
    const updatedEl = document.getElementById('weather-updated-at');
    const locations = DATA.weather || [];
    if (!grid || !locations.length) return;

    renderWeatherAlertsBanner();
    renderSolarPanel();
    renderRadarPanel();

    grid.innerHTML = locations
      .map(
        (loc) => `
      <article class="weather-card weather-card-rich" id="weather-card-${escapeHtml(loc.id)}" data-weather-cond="cloudy">
        <div class="weather-card-head">
          <h3 class="weather-city">${escapeHtml(loc.city)}</h3>
          <span class="weather-city-minmax mono" id="weather-minmax-${escapeHtml(loc.id)}">--° / --°</span>
        </div>
        <div class="weather-temp-row" id="weather-live-${escapeHtml(loc.id)}">
          <span class="weather-icon-wrap weather-icon-anim" aria-hidden="true">${getAnimatedWeatherSvg('cloud', 1)}</span>
          <div style="flex:1;">
            <div class="weather-skeleton weather-skeleton-lg"></div>
            <div class="weather-skeleton weather-skeleton-sm"></div>
          </div>
        </div>
        <div class="weather-metrics-body" id="weather-metrics-${escapeHtml(loc.id)}"></div>
        <div class="weather-links">
          <a class="weather-link-btn" href="${escapeHtml(loc.msnUrl)}" target="_blank" rel="noopener noreferrer">
            <span>MSN</span>${ICONS.externalLink}
          </a>
          <a class="weather-link-btn" href="${escapeHtml(loc.aemetUrl)}" target="_blank" rel="noopener noreferrer">
            <span>AEMET</span>${ICONS.externalLink}
          </a>
        </div>
      </article>`
      )
      .join('');

    let completed = 0;
    locations.forEach((loc) => {
      const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,cloud_cover,wind_speed_10m,wind_direction_10m,surface_pressure,dew_point_2m,weather_code,is_day&daily=sunrise,sunset,daylight_duration,sunshine_duration,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,wind_speed_10m_max&hourly=temperature_2m,precipitation_probability,cloud_cover,wind_speed_10m&timezone=Europe%2FMadrid&forecast_days=7`;
      const paint = (json, cachedAt) => {
          state.weatherCache[loc.id] = json;
          if (loc.id === state.activeSolarCityId) {
            renderSolarPanel();
          }

          const card = document.getElementById(`weather-card-${loc.id}`);
          const box = document.getElementById(`weather-live-${loc.id}`);
          const metricsEl = document.getElementById(`weather-metrics-${loc.id}`);
          const minmaxEl = document.getElementById(`weather-minmax-${loc.id}`);
          if (!box || !json.current) return;

          const cur = json.current;
          const daily = json.daily || {};
          const temp = Math.round(cur.temperature_2m);
          const feels = Math.round(cur.apparent_temperature ?? cur.temperature_2m);
          const humidity = Math.round(cur.relative_humidity_2m ?? 0);
          const wind = Math.round(cur.wind_speed_10m ?? 0);
          const windDir = Math.round(cur.wind_direction_10m ?? 0);
          const windCompass = degToCompass(windDir);
          const pressure = cur.surface_pressure != null ? Math.round(cur.surface_pressure) : '--';
          const dewPoint = cur.dew_point_2m != null ? Math.round(cur.dew_point_2m) : '--';
          const cloudCover = Math.round(cur.cloud_cover ?? 0);
          const precip = Number(cur.precipitation ?? cur.rain ?? 0);
          const precipSum = daily.precipitation_sum ? Number(daily.precipitation_sum[0] || 0) : precip;
          const precipProb = daily.precipitation_probability_max ? Math.round(daily.precipitation_probability_max[0] || 0) : 0;
          const uvMax = daily.uv_index_max ? Number(daily.uv_index_max[0] || 0).toFixed(1) : '--';
          const tMin = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0]) : null;
          const tMax = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0]) : null;
          const info = mapWeatherCode(cur.weather_code);

          if (minmaxEl && tMin !== null && tMax !== null) {
            minmaxEl.textContent = `${tMin}° / ${tMax}°`;
          }
          if (card) {
            card.setAttribute('data-weather-cond', info.cond);
            card.setAttribute(
              'title',
              `${loc.city}: ${temp}°C (${info.label}) · Sensación ${feels}°C · Viento ${wind} km/h (${windCompass}) · Presión ${pressure} hPa · Rocío ${dewPoint}°C · Lluvia ${precip.toFixed(1)} mm (${precipProb}%)`
            );
          }

          box.setAttribute('role', 'group');
          box.setAttribute('aria-label', `${loc.city}: ${temp} grados, ${info.label}, sensación ${feels}, viento ${wind} kilómetros por hora ${windCompass}, humedad ${humidity} por ciento`);
          box.innerHTML = `
            <span class="weather-icon-wrap weather-icon-anim" aria-hidden="true">${getAnimatedWeatherSvg(info.icon, cur.is_day)}</span>
            <div style="min-width:0; flex:1;">
              <div class="weather-temp-val" data-band="${temp <= 8 ? 'cold' : temp <= 18 ? 'cool' : temp <= 27 ? 'warm' : 'hot'}">${temp}°C</div>
              <div class="weather-cond">${escapeHtml(info.label)}</div>
              <div class="weather-meta">Sensación ${feels}°C · Humedad ${humidity}%</div>
            </div>`;

          if (metricsEl) {
            const rainPct = Math.max(0, Math.min(100, precipProb));
            const cloudPct = Math.max(0, Math.min(100, cloudCover));
            metricsEl.innerHTML = `
              <div class="weather-bars-stack">
                <div class="weather-bar-row">
                  <div class="weather-bar-label">
                    <span>Lluvia</span>
                    <span class="mono">${precipSum.toFixed(1)} mm · ${rainPct}%</span>
                  </div>
                  <div class="weather-bar-track">
                    <span class="weather-bar-fill is-rain" style="width:${rainPct}%"></span>
                  </div>
                </div>
                <div class="weather-bar-row">
                  <div class="weather-bar-label">
                    <span>Nubosidad</span>
                    <span class="mono">${cloudPct}%</span>
                  </div>
                  <div class="weather-bar-track">
                    <span class="weather-bar-fill is-cloud" style="width:${cloudPct}%"></span>
                  </div>
                </div>
              </div>

              <div class="weather-mini-metrics">
                <div class="weather-mini-pill" title="Viento: ${wind} km/h dirección ${windCompass} (${windDir}°)">
                  <span class="wind-compass-arrow" style="transform: rotate(${windDir}deg)" aria-hidden="true">↑</span>
                  <span class="mono"><strong>${wind}</strong> km/h ${windCompass}</span>
                </div>
                <div class="weather-mini-pill" title="Índice UV máximo">
                  <span>UV</span>
                  <strong class="mono">${uvMax}</strong>
                </div>
                <div class="weather-mini-pill" title="Humedad relativa">
                  <span>Hum</span>
                  <strong class="mono">${humidity}%</strong>
                </div>
                <div class="weather-mini-pill" title="Presión atmosférica en superficie">
                  <span>Pres</span>
                  <strong class="mono">${pressure} hPa</strong>
                </div>
                <div class="weather-mini-pill" title="Punto de rocío">
                  <span>Rocío</span>
                  <strong class="mono">${dewPoint}°C</strong>
                </div>
              </div>

              ${buildHourlySparkStrip(json.hourly)}
              ${buildSevenDayStrip(daily)}
            `;
          }
          if (cachedAt) {
            const hhmm = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(cachedAt));
            box.insertAdjacentHTML('beforeend', `<div class="weather-stale-tag" role="note">Sin conexión · datos de las ${hhmm}</div>`);
            if (card) card.classList.add('is-stale');
          } else if (card) {
            card.classList.remove('is-stale');
          }
      };

      fetch(apiUrl)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP'))))
        .then((json) => {
          try { localStorage.setItem(`mdc_weather_${loc.id}`, JSON.stringify({ t: Date.now(), json })); } catch { /* ignore */ }
          paint(json, null);
        })
        .catch(() => {
          let cached = null;
          try { cached = JSON.parse(localStorage.getItem(`mdc_weather_${loc.id}`)); } catch { /* ignore */ }
          if (cached && cached.json && cached.json.current) { paint(cached.json, cached.t); return; }
          const box = document.getElementById(`weather-live-${loc.id}`);
          if (!box) return;
          box.innerHTML = `
            <span class="weather-icon-wrap weather-icon-anim" aria-hidden="true">${getAnimatedWeatherSvg('sun', 1)}</span>
            <div>
              <div class="weather-cond">Consulta directa</div>
              <div class="weather-meta">MSN o AEMET abajo</div>
            </div>`;
        })
        .finally(() => {
          completed += 1;
          if (completed === locations.length) {
            renderWeatherAlertsBanner();
            renderSolarPanel();
            renderCorridorProfileChart();
            const nowStr = new Intl.DateTimeFormat('es-ES', {
              timeZone: 'Europe/Madrid',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false
            }).format(new Date());
            if (updatedEl) updatedEl.textContent = `Actualizado ${nowStr}`;
            if (notify) showToast(`Meteo actualizada (${nowStr})`);
          }
        });
    });
  }

  /* ------------------------------------------------------------------------
     11. WIDGET 2: Explorador Visual del Repositorio SharePoint (Iconos Tinted)
     ------------------------------------------------------------------------ */
  function getFolderMeta(folderName) {
    const f = normalizeText(folderName);
    if (f.includes('organigrama')) return { icon: 'network', accent: 'green' };
    if (f.includes('mapa')) return { icon: 'map', accent: 'amber' };
    if (f.includes('calendario')) return { icon: 'umbrella', accent: 'green' };
    if (f.includes('malla')) return { icon: 'activity', accent: 'red' };
    if (f.includes('formacion')) return { icon: 'graduationCap', accent: 'purple' };
    if (f.includes('horario')) return { icon: 'clock', accent: 'red' };
    if (f.includes('puerta')) return { icon: 'key', accent: 'blue' };
    if (f.includes('procedimiento')) return { icon: 'bookOpen', accent: 'indigo' };
    if (f.includes('teleco')) return { icon: 'radio', accent: 'cyan' };
    if (f.includes('vpn') || f.includes('okta')) return { icon: 'shieldCheck', accent: 'blue' };
    if (f.includes('instruccion')) return { icon: 'fileText', accent: 'indigo' };
    if (f.includes('tira')) return { icon: 'blueprint', accent: 'cyan' };
    if (f.includes('ambito')) return { icon: 'layers', accent: 'green' };
    if (f.includes('pidame')) return { icon: 'wrench', accent: 'red' };
    if (f.includes('circulacion')) return { icon: 'train', accent: 'red' };
    if (f.includes('5g')) return { icon: 'radar', accent: 'cyan' };
    if (f.includes('aplicacion')) return { icon: 'grid', accent: 'blue' };
    if (f.includes('asistente')) return { icon: 'sparkles', accent: 'purple' };
    if (f.includes('mipk')) return { icon: 'locateFixed', accent: 'cyan' };
    if (f.includes('video')) return { icon: 'video', accent: 'purple' };
    return { icon: 'folderOpen', accent: 'blue' };
  }

  function getFolderGroup(folderName) {
    const f = normalizeText(folderName);
    if (f.includes('malla') || f.includes('horario') || f.includes('tira') || f.includes('circulacion') || f.includes('pidame') || f.includes('mapa') || f.includes('5g') || f.includes('teleco') || f.includes('puerta')) {
      return 'operacion';
    }
    if (f.includes('procedimiento') || f.includes('instruccion') || f.includes('formacion') || f.includes('video')) {
      return 'documentacion';
    }
    if (f.includes('organigrama') || f.includes('calendario') || f.includes('ambito') || f.includes('general')) {
      return 'organizacion';
    }
    return 'herramientas';
  }

  const REPO_GROUPS = [
    { id: 'all', label: 'Todas' },
    { id: 'operacion', label: 'Operación y Vía' },
    { id: 'documentacion', label: 'Documentación' },
    { id: 'organizacion', label: 'Organización' },
    { id: 'herramientas', label: 'Herramientas' }
  ];

  function renderRepository() {
    const container = document.getElementById('repository-container');
    const repo = DATA.repository;
    if (!container || !repo) return;

    const allFolders = repo.folders || [];
    const countBadge = document.getElementById('repo-folder-count');
    if (countBadge) countBadge.textContent = `${allFolders.length} carpetas`;

    const q = normalizeText(state.repoFilter.trim());
    const filteredFolders = allFolders.filter((f) => {
      const grpOk = state.repoGroup === 'all' || getFolderGroup(f) === state.repoGroup;
      const qOk = !q || normalizeText(f).includes(q);
      return grpOk && qOk;
    });

    const favs = loadJSON('mdc_repo_favs', []);
    const recents = loadJSON('mdc_repo_recent', []);
    filteredFolders.sort((a, b) => (favs.includes(b) - favs.includes(a)) || (recents.indexOf(a) < 0 ? 99 : recents.indexOf(a)) - (recents.indexOf(b) < 0 ? 99 : recents.indexOf(b)));
    const repoPath = (f) => `SharePoint › MONMUR › Documentos compartidos › ${f}`;

    container.innerHTML = `
      <nav class="repo-breadcrumb" aria-label="Ruta del repositorio">
        <span>SharePoint</span><i aria-hidden="true">›</i><span>MONMUR</span><i aria-hidden="true">›</i><strong>Documentos compartidos</strong>
        ${recents.length ? `<span class="repo-recent-note">Recientes: ${recents.slice(0, 3).map((r) => escapeHtml(r)).join(' · ')}</span>` : ''}
      </nav>
      <div class="repo-shortcuts">
        ${(repo.shortcuts || [])
          .map(
            (s) => `
          <a class="repo-shortcut-card" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">
            <span class="repo-shortcut-icon" aria-hidden="true">${getIcon(s.icon)}</span>
            <span>
              <strong class="repo-shortcut-title">${escapeHtml(s.title)} ↗</strong>
              <span class="repo-shortcut-sub">${escapeHtml(s.subtitle)}</span>
            </span>
          </a>`
          )
          .join('')}
      </div>

      <div class="repo-folders-header">
        <div class="repo-group-pills" role="group" aria-label="Filtrar carpetas por grupo">
          ${REPO_GROUPS.map((g) => {
            const cnt = g.id === 'all' ? allFolders.length : allFolders.filter((f) => getFolderGroup(f) === g.id).length;
            return `<button type="button" class="tag-chip ${state.repoGroup === g.id ? 'is-active' : ''}" data-repo-group="${g.id}">${escapeHtml(g.label)} (${cnt})</button>`;
          }).join('')}
        </div>
        <input
          type="search"
          class="repo-filter-input"
          id="repo-filter-input"
          placeholder="Filtrar carpetas (${filteredFolders.length}/${allFolders.length})..."
          value="${escapeHtml(state.repoFilter)}"
          aria-label="Filtrar carpetas del repositorio"
        />
      </div>

      <p class="repo-results-status" role="status" aria-live="polite">${filteredFolders.length === 0 ? 'Ninguna carpeta coincide con el filtro' : `${filteredFolders.length} ${filteredFolders.length === 1 ? 'carpeta' : 'carpetas'}`}${favs.length ? ` · ${favs.length} fijadas` : ''}</p>
      <div class="folders-grid" role="list" aria-label="Carpetas del repositorio">
        ${filteredFolders
          .map((folder) => {
            const folderUrl = `${repo.baseFolderUrl}${encodeURIComponent(folder)}`;
            const meta = getFolderMeta(folder);
            const isFav = favs.includes(folder);
            return `
            <div class="folder-item ${isFav ? 'is-fav' : ''}" role="listitem">
              <a class="folder-tile" href="${escapeHtml(folderUrl)}" data-folder="${escapeHtml(folder)}" target="_blank" rel="noopener noreferrer" data-accent="${meta.accent}" title="${escapeHtml(repoPath(folder))}" aria-label="${escapeHtml(folder)}, ${escapeHtml(REPO_GROUPS.find((g) => g.id === getFolderGroup(folder)).label)}${isFav ? ', fijada' : ''}. Se abre en pestaña nueva">
                <span class="folder-tile-icon" aria-hidden="true">${getIcon(meta.icon)}</span>
                <span class="folder-tile-name">${highlightText(folder, state.repoFilter)}</span>
              </a>
              <span class="folder-item-actions">
                <button type="button" class="folder-act ${isFav ? 'is-on' : ''}" data-repo-fav="${escapeHtml(folder)}" aria-pressed="${isFav}" aria-label="${isFav ? 'Quitar de fijadas' : 'Fijar'} ${escapeHtml(folder)}" title="${isFav ? 'Quitar de fijadas' : 'Fijar arriba'}">${isFav ? '★' : '☆'}</button>
                <button type="button" class="folder-act" data-repo-copy="${escapeHtml(folder)}" aria-label="Copiar ruta de ${escapeHtml(folder)}" title="Copiar ruta SharePoint">${ICONS.copy}</button>
              </span>
            </div>`;
          })
          .join('')}
      </div>

      ${
        repo.rootFiles && repo.rootFiles.length
          ? `<div class="repo-root-files">
              <span>Raíz:</span>
              ${repo.rootFiles.map((f) => `<span class="repo-root-pill">${escapeHtml(f)}</span>`).join('')}
            </div>`
          : ''
      }
    `;

    container.querySelectorAll('[data-repo-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.getAttribute('data-repo-fav');
        const cur = loadJSON('mdc_repo_favs', []);
        const next = cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f];
        saveJSON('mdc_repo_favs', next);
        renderRepository();
        const again = container.querySelector(`[data-repo-fav="${CSS.escape(f)}"]`);
        if (again) again.focus();
        showToast(next.includes(f) ? `Carpeta fijada: ${f}` : `Carpeta desfijada: ${f}`);
      });
    });
    container.querySelectorAll('[data-repo-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(repoPath(btn.getAttribute('data-repo-copy')), 'Ruta SharePoint copiada'));
    });
    container.querySelectorAll('.folder-tile[data-folder]').forEach((a) => {
      a.addEventListener('click', () => {
        const f = a.getAttribute('data-folder');
        saveJSON('mdc_repo_recent', [f, ...loadJSON('mdc_repo_recent', []).filter((x) => x !== f)].slice(0, 5));
      });
    });

    container.querySelectorAll('[data-repo-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.repoGroup = btn.getAttribute('data-repo-group');
        renderRepository();
      });
    });

    const input = document.getElementById('repo-filter-input');
    if (input) {
      input.addEventListener('input', (e) => {
        state.repoFilter = e.target.value;
        renderRepository();
        const fresh = document.getElementById('repo-filter-input');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     12. WIDGET 3: Miembros de la Base Monforte (Anillos por Rol)
     ------------------------------------------------------------------------ */
  function getInitials(name) {
    const parts = name.replace(',', ' ').split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return (name.slice(0, 2) || 'BM').toUpperCase();
  }

  function getTeamCategory(member) {
    const r = normalizeText(member && member.role);
    if (r.includes('jefe') || r.includes('cuadro tecnico')) return 'jefatura';
    if (r.includes('infra y via')) return 'infra';
    return 'especialidades';
  }

  function getRoleTier(member) {
    if (member && normalizeText(member.org) === 'adif') return 'adif';
    const cat = getTeamCategory(member);
    if (cat === 'jefatura') return 'jefatura';
    if (cat === 'especialidades') return 'especialidad';
    return 'infra';
  }

  const TEAM_FILTERS = [
    { id: 'all', label: 'Todos', match: () => true },
    { id: 'ineco', label: 'INECO', match: (m) => normalizeText(m.org) === 'ineco' },
    { id: 'adif', label: 'ADIF', match: (m) => normalizeText(m.org) === 'adif' },
    { id: 'jefatura', label: 'Jefatura / CT', match: (m) => getTeamCategory(m) === 'jefatura' },
    { id: 'especialidades', label: 'Especialidades', match: (m) => getTeamCategory(m) === 'especialidades' },
    { id: 'infra', label: 'Infra y Vía', match: (m) => getTeamCategory(m) === 'infra' }
  ];

  const MONTHS_MAP_ES = {
    ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5,
    jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11
  };

  function parseBirthdayDaysRemaining(birthdayStr) {
    if (!birthdayStr) return null;
    const parts = normalizeText(birthdayStr).trim().split(/\s+/);
    if (parts.length < 2) return null;
    const day = parseInt(parts[0], 10);
    const mon = MONTHS_MAP_ES[parts[1].slice(0, 3)];
    if (!Number.isFinite(day) || mon === undefined) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let target = new Date(today.getFullYear(), mon, day);
    if (target < today) {
      target = new Date(today.getFullYear() + 1, mon, day);
    }
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }

  /* Cumpleaños cercano: hoy / esta semana */
  function birthdayHint(m) {
    const d = parseBirthdayDaysRemaining(m.birthday);
    if (d === null) return null;
    if (d === 0) return { cls: 'is-today', txt: '¡Hoy!' };
    if (d === 1) return { cls: 'is-soon', txt: 'Mañana' };
    if (d <= 7) return { cls: 'is-soon', txt: `en ${d} d` };
    return null;
  }

  /* vCard 3.0 de un miembro (descarga local .vcf) */
  function downloadVCard(m) {
    const parts = String(m.name || '').split(',').map((x) => x.trim());
    const last = parts[0] || '';
    const first = parts[1] || '';
    const full = first ? `${first} ${last}` : last;
    const tel = String(m.mobile || '').replace(/\D/g, '');
    const lines = [
      'BEGIN:VCARD', 'VERSION:3.0',
      `N:${last};${first};;;`, `FN:${full}`,
      `ORG:${String(m.org || 'INECO').toUpperCase()};Base MDC Monforte del Cid`,
      m.role ? `TITLE:${m.role}` : '',
      tel ? `TEL;TYPE=CELL:${tel.length === 9 ? '+34' + tel : tel}` : '',
      m.extension ? `TEL;TYPE=WORK:${m.extension}` : '',
      m.email ? `EMAIL;TYPE=WORK:${m.email}` : '',
      'END:VCARD'
    ].filter(Boolean);
    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${full.replace(/[^\w]+/g, '-').toLowerCase() || 'contacto'}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Contacto guardado: ${full}`);
  }

  function renderTeam() {
    const container = document.getElementById('team-container');
    const descEl = document.getElementById('team-description');
    const countEl = document.getElementById('team-count-badge');
    const team = DATA.team;
    if (!container || !team) return;

    const members = team.members || [];
    if (descEl) descEl.textContent = team.description || '';
    if (countEl) countEl.textContent = `${members.length} personas`;

    const inecoCount = members.filter((m) => normalizeText(m.org) === 'ineco').length;
    const adifCount = members.filter((m) => normalizeText(m.org) === 'adif').length;

    // Next upcoming birthday
    let nextBday = null;
    members.forEach((m) => {
      const days = parseBirthdayDaysRemaining(m.birthday);
      if (days !== null && (!nextBday || days < nextBday.days)) {
        nextBday = { member: m, days };
      }
    });

    // Update external controls bar (#team-controls-bar)
    const filterBtns = document.querySelectorAll('#team-filters [data-team-filter]');
    filterBtns.forEach((btn) => {
      const fid = btn.getAttribute('data-team-filter');
      const fObj = TEAM_FILTERS.find((f) => f.id === fid);
      const cnt = fObj ? members.filter(fObj.match).length : members.length;
      const baseLbl = fObj ? fObj.label : btn.textContent.replace(/\s*\(\d+\)$/, '');
      btn.textContent = `${baseLbl} (${cnt})`;
      const active = state.teamRole === fid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const sortSel = document.getElementById('team-sort-select');
    if (sortSel) sortSel.value = state.teamSort || 'default';
    const gridViewBtn = document.getElementById('team-view-grid-btn');
    const listViewBtn = document.getElementById('team-view-list-btn');
    if (gridViewBtn) {
      gridViewBtn.classList.toggle('is-active', state.teamView === 'grid');
      gridViewBtn.setAttribute('aria-pressed', String(state.teamView === 'grid'));
    }
    if (listViewBtn) {
      listViewBtn.classList.toggle('is-active', state.teamView === 'list');
      listViewBtn.setAttribute('aria-pressed', String(state.teamView === 'list'));
    }

    const activeFilter = TEAM_FILTERS.find((f) => f.id === state.teamRole) || TEAM_FILTERS[0];
    state.teamRole = activeFilter.id;
    saveJSON('mdc_team_prefs', { role: state.teamRole, sort: state.teamSort, view: state.teamView });
    const q = normalizeText(state.teamSearch.trim());

    const filtered = members
      .filter((m) => {
        const roleOk = activeFilter.match(m);
        const hay = normalizeText(`${m.name} ${m.role} ${m.org || ''} ${m.extension || ''} ${m.mobile || ''} ${m.email || ''}`);
        const qOk = !q || hay.includes(q);
        return roleOk && qOk;
      })
      .slice();

    if (state.teamSort === 'name' || state.teamSort === 'alpha') {
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    } else if (state.teamSort === 'org') {
      filtered.sort((a, b) => String(a.org || '').localeCompare(String(b.org || ''), 'es') || a.name.localeCompare(b.name, 'es'));
    } else if (state.teamSort === 'birthday') {
      filtered.sort((a, b) => {
        const da = parseBirthdayDaysRemaining(a.birthday);
        const db = parseBirthdayDaysRemaining(b.birthday);
        if (da === null && db === null) return 0;
        if (da === null) return 1;
        if (db === null) return -1;
        return da - db;
      });
    }

    const formatMobile = (num) => {
      const clean = String(num || '').replace(/\D/g, '');
      if (clean.length === 9) return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
      if (clean.length === 6) return `${clean.slice(0, 3)} ${clean.slice(3)}`;
      return clean;
    };

    const formatTelHref = (num) => {
      const clean = String(num || '').replace(/\D/g, '');
      return clean.length === 9 ? `tel:+34${clean}` : `tel:${clean}`;
    };

    const spotlightHtml = `
      <div class="team-summary-spotlight">
        <div class="team-entity-summary">
          <span class="team-summary-total"><strong>${members.length}</strong> miembros</span>
          <span class="team-entity-pill is-ineco">${ICONS.inecoMini}<span><strong>${inecoCount}</strong> INECO</span></span>
          <span class="team-entity-pill is-adif">${ICONS.adifMini}<span><strong>${adifCount}</strong> ADIF</span></span>
        </div>
        ${
          nextBday
            ? `<div class="team-birthday-spotlight" title="Próximo cumpleaños del equipo">
                <span class="team-bday-icon" aria-hidden="true">🎂</span>
                <span>Próximo cumpleaños: <strong>${escapeHtml(nextBday.member.name)}</strong> (${escapeHtml(nextBday.member.birthday)}) · <em>${nextBday.days === 0 ? '¡Hoy!' : nextBday.days === 1 ? 'Mañana' : `en ${nextBday.days} días`}</em></span>
              </div>`
            : ''
        }
      </div>`;

    const searchBarHtml = `
      <div class="team-search-row">
        <input
          type="search"
          class="repo-filter-input"
          id="team-search-input"
          placeholder="Buscar compañero, función, entidad, ext. o correo..."
          value="${escapeHtml(state.teamSearch)}"
          aria-label="Buscar miembro del equipo"
        />
        <span class="team-showing-count mono" role="status" aria-live="polite">${filtered.length} / ${members.length}</span>
      </div>`;

    let bodyHtml = '';
    if (!filtered.length) {
      bodyHtml = `<div class="empty-state" style="padding:28px;"><p>No hay miembros que coincidan con el filtro actual.</p></div>`;
    } else if (state.teamView === 'list') {
      bodyHtml = `
        <div class="team-table-wrap">
          <table class="team-table" aria-label="Directorio del equipo Base Monforte">
            <thead>
              <tr>
                <th scope="col">Miembro</th>
                <th scope="col">Entidad</th>
                <th scope="col">Función</th>
                <th scope="col">Ext.</th>
                <th scope="col">Móvil</th>
                <th scope="col">Correo</th>
                <th scope="col" class="team-table-actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((m) => {
                  const orgUpper = String(m.org || 'INECO').toUpperCase();
                  const isAdif = orgUpper === 'ADIF';
                  const mobileFormatted = formatMobile(m.mobile);
                  const copySummary = [m.name, m.role, orgUpper, m.extension ? `Ext. ${m.extension}` : '', mobileFormatted, m.email].filter(Boolean).join(' · ');
                  return `
                  <tr class="team-table-row ${isAdif ? 'is-adif' : 'is-ineco'}">
                    <td>
                      <div class="team-table-person">
                        <span class="team-table-name">${highlightText(m.name, state.teamSearch)}</span>
                        ${m.birthday ? `<span class="member-birthday-badge${(birthdayHint(m) || {}).cls ? ' ' + birthdayHint(m).cls : ''}">🎂 ${escapeHtml(m.birthday)}${birthdayHint(m) ? ` · ${birthdayHint(m).txt}` : ''}</span>` : ''}
                      </div>
                    </td>
                    <td>
                      <span class="member-org-badge ${isAdif ? 'is-adif' : 'is-ineco'}">
                        ${isAdif ? ICONS.adifMini : ICONS.inecoMini}
                        <span>${escapeHtml(orgUpper)}</span>
                      </span>
                    </td>
                    <td><span class="member-role-badge">${highlightText(m.role, state.teamSearch)}</span></td>
                    <td class="mono">${m.extension ? highlightText(m.extension, state.teamSearch) : '—'}</td>
                    <td class="mono">${m.mobile ? `<a href="${escapeHtml(formatTelHref(m.mobile))}" class="team-table-link">${highlightText(mobileFormatted, state.teamSearch)}</a>` : '—'}</td>
                    <td>${m.email ? `<a href="mailto:${escapeHtml(m.email)}" class="team-table-link">${highlightText(m.email, state.teamSearch)}</a>` : '—'}</td>
                    <td class="team-table-actions">
                      ${m.mobile ? `<a class="member-copy-mini" href="${escapeHtml(formatTelHref(m.mobile))}" title="Llamar" aria-label="Llamar a ${escapeHtml(m.name)}">${ICONS.phoneCall}</a>` : ''}
                      ${m.email ? `<a class="member-copy-mini" href="mailto:${escapeHtml(m.email)}" title="Enviar correo" aria-label="Enviar correo a ${escapeHtml(m.name)}">${ICONS.mail}</a>` : ''}
                      <button type="button" class="member-copy-mini" data-copy-val="${escapeHtml(copySummary)}" data-copy-label="Contacto copiado: ${escapeHtml(m.name)}" title="Copiar contacto completo" aria-label="Copiar contacto de ${escapeHtml(m.name)}">${ICONS.copy}</button>
                    </td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      bodyHtml = `
      <div class="team-grid team-grid-rich" role="list" aria-label="Miembros del equipo">
        ${filtered
          .map((m) => {
            const initials = escapeHtml(getInitials(m.name));
            const roleTier = getRoleTier(m);
            const orgUpper = String(m.org || 'INECO').toUpperCase();
            const isAdif = orgUpper === 'ADIF';
            const orgClass = isAdif ? 'is-adif' : 'is-ineco';
            const mobileFormatted = formatMobile(m.mobile);
            const copySummary = [m.name, m.role, orgUpper, m.extension ? `Ext. ${m.extension}` : '', mobileFormatted, m.email].filter(Boolean).join(' · ');
            const avatarInner = m.avatar
              ? `<img class="member-avatar-img" src="${escapeHtml(m.avatar)}" alt="${escapeHtml(m.name)}" loading="lazy" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';" /><span class="member-avatar-fallback" style="display:none">${initials}</span>`
              : `<span class="member-avatar-fallback">${initials}</span>`;
            return `
          <article class="member-card member-card-rich ${orgClass}" data-org="${escapeHtml(orgUpper)}" role="listitem" tabindex="0" aria-label="${escapeHtml(m.name)}, ${escapeHtml(m.role || '')}, ${escapeHtml(orgUpper)}">
            <div class="member-card-top team-card-header">
              <div class="member-avatar member-avatar-portrait" data-role-tier="${roleTier}">${avatarInner}</div>
              <div class="member-info">
                <strong class="member-name" title="${escapeHtml(m.name)}">${highlightText(m.name, state.teamSearch)}</strong>
                <div class="member-org-line">
                  <span class="member-org-badge ${orgClass}">
                    ${isAdif ? ICONS.adifMini : ICONS.inecoMini}
                    <span>${escapeHtml(orgUpper)}</span>
                  </span>
                  ${m.birthday ? `<span class="member-birthday-badge${(birthdayHint(m) || {}).cls ? ' ' + birthdayHint(m).cls : ''}" title="Cumpleaños">🎂 ${escapeHtml(m.birthday)}${birthdayHint(m) ? ` · ${birthdayHint(m).txt}` : ''}</span>` : ''}
                </div>
              </div>
              <div class="member-quick-actions">
                ${m.mobile ? `<a class="member-act-btn" href="${escapeHtml(formatTelHref(m.mobile))}" title="Llamar" aria-label="Llamar a ${escapeHtml(m.name)}">${ICONS.phone}</a>` : ''}
                <button type="button" class="member-act-btn" data-vcard="${escapeHtml(m.name)}" title="Guardar en contactos (.vcf)" aria-label="Guardar a ${escapeHtml(m.name)} en contactos (vCard)">${ICONS.download}</button>
                ${m.email ? `<a class="member-act-btn" href="mailto:${escapeHtml(m.email)}" title="Enviar correo" aria-label="Enviar correo a ${escapeHtml(m.name)}">${ICONS.mail}</a>` : ''}
                <button type="button" class="member-act-btn" data-copy-val="${escapeHtml(copySummary)}" data-copy-label="Contacto copiado: ${escapeHtml(m.name)}" title="Copiar contacto" aria-label="Copiar contacto de ${escapeHtml(m.name)}">${ICONS.copy}</button>
              </div>
            </div>

            <div class="member-meta-row team-role-row">
              <span class="member-role-badge">${highlightText(m.role, state.teamSearch)}</span>
            </div>

            <div class="member-card-divider" aria-hidden="true"></div>

            <div class="member-contact-list">
              <div class="member-contact-row ${m.extension ? '' : 'is-empty'}">
                ${
                  m.extension
                    ? `<button type="button" class="member-contact-link" data-copy-val="${escapeHtml(m.extension)}" data-copy-label="Extensión copiada: ${escapeHtml(m.extension)}" title="Copiar extensión ${escapeHtml(m.extension)}">
                        <span class="member-contact-icon" aria-hidden="true">${ICONS.phoneCall}</span>
                        <span class="member-contact-tag">Ext.</span>
                        <span class="mono">${highlightText(m.extension, state.teamSearch)}</span>
                      </button>
                      <button type="button" class="member-copy-mini" data-copy-val="${escapeHtml(m.extension)}" data-copy-label="Extensión copiada: ${escapeHtml(m.extension)}" title="Copiar extensión" aria-label="Copiar extensión de ${escapeHtml(m.name)}">${ICONS.copy}</button>`
                    : `<span class="member-contact-link is-muted">
                        <span class="member-contact-icon" aria-hidden="true">${ICONS.phoneCall}</span>
                        <span class="member-contact-tag">Ext.</span>
                        <span class="mono">—</span>
                      </span>`
                }
              </div>

              <div class="member-contact-row ${m.mobile ? '' : 'is-empty'}">
                ${
                  m.mobile
                    ? `<a class="member-contact-link" href="${escapeHtml(formatTelHref(m.mobile))}" title="Llamar al ${escapeHtml(mobileFormatted)}">
                        <span class="member-contact-icon" aria-hidden="true">${ICONS.smartphone}</span>
                        <span class="mono">${highlightText(mobileFormatted, state.teamSearch)}</span>
                      </a>
                      <button type="button" class="member-copy-mini" data-copy-val="${escapeHtml(m.mobile)}" data-copy-label="Teléfono copiado: ${escapeHtml(mobileFormatted)}" title="Copiar teléfono" aria-label="Copiar teléfono de ${escapeHtml(m.name)}">${ICONS.copy}</button>`
                    : `<span class="member-contact-link is-muted"><span class="member-contact-icon" aria-hidden="true">${ICONS.smartphone}</span><span class="mono">—</span></span>`
                }
              </div>

              <div class="member-contact-row ${m.email ? '' : 'is-empty'}">
                ${
                  m.email
                    ? `<a class="member-contact-link member-contact-email" href="mailto:${escapeHtml(m.email)}" title="Enviar correo a ${escapeHtml(m.email)}">
                        <span class="member-contact-icon" aria-hidden="true">${ICONS.mail}</span>
                        <span>${highlightText(m.email, state.teamSearch)}</span>
                      </a>
                      <button type="button" class="member-copy-mini" data-copy-val="${escapeHtml(m.email)}" data-copy-label="Correo copiado: ${escapeHtml(m.email)}" title="Copiar correo" aria-label="Copiar correo de ${escapeHtml(m.name)}">${ICONS.copy}</button>`
                    : `<span class="member-contact-link is-muted"><span class="member-contact-icon" aria-hidden="true">${ICONS.mail}</span><span>—</span></span>`
                }
              </div>
            </div>
          </article>`;
          })
          .join('')}
      </div>`;
    }

    container.innerHTML = spotlightHtml + searchBarHtml + bodyHtml;

    container.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-copy-val');
        const lbl = btn.getAttribute('data-copy-label') || `Copiado: ${val}`;
        copyText(val, lbl);
      });
    });

    container.querySelectorAll('[data-vcard]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mem = (DATA.team.members || []).find((x) => x.name === btn.getAttribute('data-vcard'));
        if (mem) downloadVCard(mem);
      });
    });

    const input = document.getElementById('team-search-input');
    if (input) {
      input.addEventListener('input', (e) => {
        state.teamSearch = e.target.value;
        renderTeam();
        const fresh = document.getElementById('team-search-input');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     13. WIDGET 4: Ubicación de la Base (Multi-Mapa + Specs + Galería Aérea + Vídeo)
     ------------------------------------------------------------------------ */
  function openAerialLightbox(item) {
    if (!item) return;
    state.lastFocusedEl = document.activeElement;
    let modal = document.getElementById('aerial-lightbox-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'aerial-lightbox-modal';
      modal.className = 'modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'aerial-lightbox-title');
      modal.setAttribute('aria-hidden', 'true');
      modal.innerHTML = `
        <div class="modal-dialog modal-dialog-wide">
          <div class="modal-header">
            <h3 class="modal-title" id="aerial-lightbox-title"></h3>
            <button type="button" class="modal-close" id="aerial-lightbox-close" aria-label="Cerrar vista aérea">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <div class="modal-body" id="aerial-lightbox-body"></div>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAerialLightbox();
      });
      modal.addEventListener('keydown', (e) => trapFocusInModal(modal, e));
      const closeBtn = document.getElementById('aerial-lightbox-close');
      if (closeBtn) closeBtn.addEventListener('click', closeAerialLightbox);
    }

    const titleEl = document.getElementById('aerial-lightbox-title');
    const bodyEl = document.getElementById('aerial-lightbox-body');
    if (titleEl) titleEl.textContent = `${item.title} · Vista Aérea Base MDC`;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="aerial-lightbox-stage" data-accent="${escapeHtml(item.accent || 'indigo')}">
          <div class="aerial-lightbox-graphic">${buildAerialIllustrationSvg(item.id)}</div>
          <div class="aerial-lightbox-meta">
            <span class="aerial-tag">${escapeHtml(item.tag || 'Base MDC')}</span>
            <span class="mono aerial-coords">${escapeHtml(item.coords || '')}</span>
          </div>
          <p class="aerial-lightbox-desc">${escapeHtml(item.subtitle || '')}</p>
          <div class="aerial-lightbox-actions">
            ${item.url ? `<a class="btn-primary-sm" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${ICONS.externalLink}<span>Abrir en SharePoint / Visor</span></a>` : ''}
            <a class="contact-action-btn" href="https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/02%20Mapas" target="_blank" rel="noopener noreferrer">${ICONS.map}<span>Carpeta 02 Mapas</span></a>
          </div>
        </div>`;
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const closeBtn = document.getElementById('aerial-lightbox-close');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 20);
  }

  function closeAerialLightbox() {
    const modal = document.getElementById('aerial-lightbox-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function buildAerialIllustrationSvg(id) {
    if (id === 'ag-playa-vias') {
      return `<svg viewBox="0 0 240 110" width="100%" height="110" fill="none" aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="rgba(14,165,233,0.10)"/>
        <path d="M10 34h220M10 48h220M10 62h220M10 76h220" stroke="#0284C7" stroke-width="2" stroke-dasharray="8 4"/>
        <path d="M60 48 L120 34 M120 62 L180 76" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="85" y="42" width="42" height="12" rx="3" fill="#184487"/>
        <rect x="140" y="56" width="34" height="12" rx="3" fill="#D3222A"/>
      </svg>`;
    }
    if (id === 'ag-nave-gruas') {
      return `<svg viewBox="0 0 240 110" width="100%" height="110" fill="none" aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="rgba(24,68,135,0.10)"/>
        <rect x="38" y="34" width="96" height="44" rx="4" fill="#184487" opacity="0.88"/>
        <rect x="46" y="42" width="36" height="28" rx="2" fill="#60A5FA" opacity="0.45"/>
        <rect x="88" y="42" width="38" height="28" rx="2" fill="#93C5FD" opacity="0.35"/>
        <path d="M150 28h56v52h-56z" stroke="#D3222A" stroke-width="2.2" stroke-dasharray="4 3"/>
        <line x1="150" y1="45" x2="206" y2="45" stroke="#F59E0B" stroke-width="3"/>
        <line x1="150" y1="62" x2="206" y2="62" stroke="#F59E0B" stroke-width="3"/>
      </svg>`;
    }
    if (id === 'ag-acceso-cv825') {
      return `<svg viewBox="0 0 240 110" width="100%" height="110" fill="none" aria-hidden="true">
        <rect width="240" height="110" rx="10" fill="rgba(99,102,241,0.10)"/>
        <path d="M12 85 Q 90 78 135 55 T 228 24" stroke="#475569" stroke-width="14" stroke-linecap="round"/>
        <path d="M12 85 Q 90 78 135 55 T 228 24" stroke="#F8FAFC" stroke-width="1.5" stroke-dasharray="6 6"/>
        <circle cx="135" cy="55" r="8" fill="#184487" stroke="#FFFFFF" stroke-width="2"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 240 110" width="100%" height="110" fill="none" aria-hidden="true">
      <rect width="240" height="110" rx="10" fill="rgba(245,158,11,0.10)"/>
      <path d="M14 78 C 70 72, 130 42, 226 30" stroke="#D3222A" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M135 55 C 165 62, 195 76, 226 84" stroke="#184487" stroke-width="2.6" stroke-dasharray="5 4"/>
      <circle cx="135" cy="55" r="6" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2"/>
    </svg>`;
  }

  function renderLocation() {
    const container = document.getElementById('location-container');
    const matrixEl = document.getElementById('location-travel-matrix');
    const galleryEl = document.getElementById('location-aerial-gallery');
    const loc = DATA.location;
    if (!container || !loc) return;

    const delta = 0.006;
    const bbox = `${loc.lon - delta},${loc.lat - delta},${loc.lon + delta},${loc.lat + delta}`;
    const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${loc.lat},${loc.lon}`;
    const gmapsSatUrl = `https://maps.google.com/maps?q=${loc.lat},${loc.lon}&t=k&z=17&output=embed`;
    const ormUrl = `https://www.openrailwaymap.org/?lang=es&lat=${loc.lat}&lon=${loc.lon}&zoom=16&style=standard`;

    const providers = [
      { id: 'osm', label: 'OpenStreetMap', src: osmUrl, title: 'Mapa OpenStreetMap de la Base MDC' },
      { id: 'sat', label: 'Satélite (Google)', src: gmapsSatUrl, title: 'Vista Satélite Google Maps de la Base MDC' },
      { id: 'rail', label: 'OpenRailwayMap (Vía)', src: ormUrl, title: 'OpenRailwayMap Infraestructura Ferroviaria Base MDC' }
    ];
    const activeProv = providers.find((p) => p.id === state.activeMapProvider) || providers[0];
    state.activeMapProvider = activeProv.id;

    const coordsStr = `${loc.lat}, ${loc.lon}`;
    const wazeUrl = `https://waze.com/ul?ll=${loc.lat},${loc.lon}&navigate=yes`;
    const appleMapsUrl = `https://maps.apple.com/?daddr=${loc.lat},${loc.lon}`;
    const specs = loc.specs || {};

    container.innerHTML = `
      <div class="location-specs-strip" aria-label="Especificaciones técnicas de la Base">
        ${specs.pk ? `<div class="location-spec-pill"><span>PK</span><strong class="mono">${escapeHtml(specs.pk)}</strong></div>` : ''}
        ${specs.carretera ? `<div class="location-spec-pill"><span>Acceso</span><strong>${escapeHtml(specs.carretera)}</strong></div>` : ''}
        ${specs.cp ? `<div class="location-spec-pill"><span>CP</span><strong class="mono">${escapeHtml(specs.cp)}</strong></div>` : ''}
        ${specs.municipio ? `<div class="location-spec-pill"><span>Municipio</span><strong>${escapeHtml(specs.municipio)}</strong></div>` : ''}
        ${specs.coordenadas ? `<div class="location-spec-pill"><span>GPS</span><strong class="mono">${escapeHtml(specs.coordenadas)}</strong></div>` : ''}
      </div>

      <div class="location-layout">
        <div class="location-map-col">
          <div class="location-map-tabs" role="tablist" aria-label="Seleccionar capa o proveedor de mapa">
            ${providers
              .map(
                (p) => `
              <button type="button" class="solar-city-tab ${p.id === activeProv.id ? 'is-active' : ''}" role="tab" aria-selected="${p.id === activeProv.id}" data-map-provider="${p.id}">
                ${escapeHtml(p.label)}
              </button>`
              )
              .join('')}
          </div>
          <p class="sr-only" id="map-desc">Mapa de la ubicación de ${escapeHtml(loc.name)}, ${escapeHtml(loc.address)}, coordenadas ${escapeHtml(coordsStr)}. Usa los enlaces de ruta a la derecha si prefieres no usar el mapa.</p>
          <div class="map-frame-wrap" role="tabpanel" aria-describedby="map-desc">
            <iframe
              class="map-iframe"
              title="${escapeHtml(activeProv.title)}"
              src="${activeProv.src}"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>

        <div class="location-side">
          <div class="location-info-card">
            <h3>${escapeHtml(loc.name)}</h3>
            <p class="location-address">${escapeHtml(loc.address)}</p>
            <span class="location-coords-pill">${ICONS.mapPin}<span>${escapeHtml(coordsStr)}</span></span>
            <p class="from-here-result" id="from-here-result" role="status" aria-live="polite" hidden></p>
            <div class="location-actions">
              <a class="btn-primary-sm" href="${escapeHtml(loc.directionsUrl)}" target="_blank" rel="noopener noreferrer">
                ${ICONS.compass}<span>Google Maps</span>
              </a>
              <a class="contact-action-btn" href="${escapeHtml(wazeUrl)}" target="_blank" rel="noopener noreferrer" title="Abrir ruta en Waze">
                ${ICONS.car}<span>Waze</span>
              </a>
              <a class="contact-action-btn" href="${escapeHtml(appleMapsUrl)}" target="_blank" rel="noopener noreferrer" title="Abrir en Apple Maps">
                ${ICONS.map}<span>Apple Maps</span>
              </a>
              <button type="button" class="contact-action-btn" id="share-location-btn" title="Copiar dirección y enlace de Maps para Teams o WhatsApp">
                ${ICONS.link}<span>Compartir</span>
              </button>
              <button type="button" class="contact-action-btn" id="from-here-btn" title="Calcular distancia y tiempo estimado desde tu posición actual">
                ${ICONS.locateFixed || ICONS.mapPin}<span>Desde mi posición</span>
              </button>
              <button type="button" class="contact-action-btn" id="copy-address-btn" title="Copiar dirección postal">
                ${ICONS.copy}<span>Dirección</span>
              </button>
              <button type="button" class="contact-action-btn" id="copy-coords-btn" title="Copiar coordenadas GPS">
                ${ICONS.mapPin}<span>GPS</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    `;

    container.querySelectorAll('[data-map-provider]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeMapProvider = btn.getAttribute('data-map-provider');
        renderLocation();
      });
    });

    const shareBtn = document.getElementById('share-location-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const msg = `${loc.name}\n${loc.address}\nGPS: ${coordsStr}\nGoogle Maps: ${loc.googleMapsUrl}`;
        copyText(msg, 'Ubicación completa copiada para compartir');
      });
    }

    const fromBtn = document.getElementById('from-here-btn');
    if (fromBtn) {
      fromBtn.addEventListener('click', () => {
        const out = document.getElementById('from-here-result');
        if (!navigator.geolocation) { showToast('Tu navegador no ofrece geolocalización'); return; }
        out.hidden = false;
        out.textContent = 'Obteniendo tu posición…';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const R = 6371;
            const rad = (x) => (x * Math.PI) / 180;
            const dLat = rad(loc.lat - pos.coords.latitude);
            const dLon = rad(loc.lon - pos.coords.longitude);
            const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(pos.coords.latitude)) * Math.cos(rad(loc.lat)) * Math.sin(dLon / 2) ** 2;
            const straight = 2 * R * Math.asin(Math.sqrt(a));
            const road = straight * 1.3;
            const mins = Math.round((road / 70) * 60);
            const t = mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`;
            out.textContent = `A unos ${Math.round(road)} km por carretera · ≈ ${t} (estimación; usa Google Maps para la ruta exacta)`;
          },
          () => { out.textContent = 'No se pudo obtener tu posición. Comprueba el permiso de ubicación del navegador.'; },
          { timeout: 8000, maximumAge: 60000 }
        );
      });
    }

    // Pestañas de mapa: flechas izquierda/derecha
    const tabsEl = container.querySelector('.location-map-tabs');
    if (tabsEl) {
      tabsEl.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const tabs = Array.from(tabsEl.querySelectorAll('[role="tab"]'));
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        const nxt = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        state.activeMapProvider = nxt.getAttribute('data-map-provider');
        renderLocation();
        const f = container.querySelector(`[data-map-provider="${state.activeMapProvider}"]`);
        if (f) f.focus();
      });
    }

    const addrBtn = document.getElementById('copy-address-btn');
    if (addrBtn) addrBtn.addEventListener('click', () => copyText(loc.address, 'Dirección copiada al portapapeles'));

    const coordBtn = document.getElementById('copy-coords-btn');
    if (coordBtn) coordBtn.addEventListener('click', () => copyText(coordsStr, 'Coordenadas GPS copiadas'));

    // Travel Matrix
    if (matrixEl && Array.isArray(loc.travelMatrix)) {
      matrixEl.innerHTML = `
        <div class="travel-matrix-head">
          <div>
            <h3 class="solar-panel-title">Matriz de Distancias y Tiempos desde Base Monforte</h3>
            <span class="solar-panel-sub">Conexiones por carretera hacia estaciones AV y aeropuerto</span>
          </div>
        </div>
        <div class="travel-matrix-grid">
          ${loc.travelMatrix
            .map(
              (t) => `
            <div class="travel-matrix-card">
              <span class="travel-cat-badge">${escapeHtml(t.category || 'Destino')}</span>
              <strong class="travel-dest">${escapeHtml(t.destination)}</strong>
              <div class="travel-stats mono">
                <span class="travel-duration" data-speed="${(() => { const m = String(t.duration).match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*min)?/i); const mm = (+(m && m[1]) || 0) * 60 + (+(m && m[2]) || 0); return mm <= 25 ? 'fast' : mm <= 50 ? 'mid' : 'slow'; })()}">${escapeHtml(t.duration)}</span>
                <span>·</span>
                <span>${escapeHtml(t.distance)}</span>
              </div>
              <span class="travel-route">${escapeHtml(t.route)}</span>
            </div>`
            )
            .join('')}
        </div>`;
    }

    // Aerial Gallery
    if (galleryEl && Array.isArray(loc.aerialGallery)) {
      galleryEl.innerHTML = `
        <div class="aerial-gallery-head">
          <div>
            <h3 class="solar-panel-title">Galería Aérea y Puntos Clave de la Base</h3>
            <span class="solar-panel-sub">Pulsa cualquier tarjeta para ampliar la vista aérea o abrir el repositorio</span>
          </div>
          <div class="aerial-gallery-links">
            <a class="weather-link-btn" href="https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/02%20Mapas" target="_blank" rel="noopener noreferrer">
              ${ICONS.map}<span>02 Mapas</span>
            </a>
          </div>
        </div>
        <div class="aerial-gallery-grid">
          ${loc.aerialGallery
            .map(
              (g) => `
            <button type="button" class="aerial-card" aria-label="Ampliar vista aérea: ${escapeHtml(g.title)}" data-aerial-id="${escapeHtml(g.id)}" data-accent="${escapeHtml(g.accent || 'indigo')}">
              <div class="aerial-card-visual">${buildAerialIllustrationSvg(g.id)}</div>
              <div class="aerial-card-body">
                <div class="aerial-card-top">
                  <span class="aerial-tag">${escapeHtml(g.tag)}</span>
                  <span class="aerial-coords mono">${escapeHtml(g.coords)}</span>
                </div>
                <strong class="aerial-card-title">${escapeHtml(g.title)}</strong>
                <p class="aerial-card-sub">${escapeHtml(g.subtitle)}</p>
              </div>
            </button>`
            )
            .join('')}
        </div>`;

      galleryEl.querySelectorAll('[data-aerial-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = loc.aerialGallery.find((x) => x.id === btn.getAttribute('data-aerial-id'));
          if (item) openAerialLightbox(item);
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     14. WIDGET 5: Calendario de Eventos + Descarga .ics en 1 clic
     ------------------------------------------------------------------------ */
  const MONTHS_ES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

  /* Sábados y domingos = no laborables (sombreados en el calendario) */
  function isWeekendIso(iso) {
    const d = new Date(`${iso}T12:00:00`).getDay();
    return d === 0 || d === 6;
  }

  function downloadICS(ev) {
    const dtStart = ev.date.replace(/-/g, '');
    const d = new Date(`${ev.date}T00:00:00`);
    const next = new Date(d.getTime() + 86400000);
    const dtEnd = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(next.getDate()).padStart(2, '0')}`;
    const cleanTitle = ev.title.replace(/[\r\n]/g, ' ');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Ineco//PORTAL MDC//ES',
      'BEGIN:VEVENT',
      `UID:${ev.id}@mdc.ineco`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${cleanTitle}`,
      'DESCRIPTION:Evento de PORTAL MDC · Base de Mantenimiento Monforte del Cid',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Mañana: ${cleanTitle}`, 'TRIGGER:-PT15H', 'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.id}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Evento "${ev.title}" descargado (.ics)`);
  }

  const EVENT_TYPE_META = {
    cumple: { label: 'Cumpleaños', badge: 'Cumpleaños', color: '#8B5CF6' },
    nacional: { label: 'Nacional', badge: 'Festivo Nacional', color: '#D3222A' },
    autonomico: { label: 'Autonómico', badge: 'Autonómico CV', color: '#184487' },
    local: { label: 'Local', badge: 'Festivo Local', color: '#0D9488' },
    personal: { label: 'Personal', badge: 'Mi Evento', color: '#4F46E5' }
  };

  function getAllEventsCombined() {
    const base = Array.isArray(DATA.events) ? DATA.events : [];
    const personal = Array.isArray(state.personalEvents) ? state.personalEvents : [];
    return [...base, ...personal];
  }

  function getFilteredEvents() {
    const all = getAllEventsCombined();
    const filter = state.eventsFilter || 'all';
    const filtered = all.filter((ev) => filter === 'all' || ev.type === filter);
    const sort = state.eventsSort || 'date-asc';
    return filtered.slice().sort((a, b) => {
      if (sort === 'type') {
        return String(a.type || '').localeCompare(String(b.type || '')) || a.date.localeCompare(b.date);
      }
      if (sort === 'title') {
        return a.title.localeCompare(b.title, 'es');
      }
      return a.date.localeCompare(b.date);
    });
  }

  function getSantoralForDate(isoDate) {
    const map = DATA.santoral || {};
    const mmdd = String(isoDate || '').slice(5, 10);
    return map[mmdd] || 'Feria del día · Consulta calendario litúrgico';
  }

  function formatDateEs(isoDate) {
    const [y, m, d] = String(isoDate).split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    const dt = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(dt);
  }

  function renderEventsCountdownBanner(events) {
    const banner = document.getElementById('events-countdown-banner');
    if (!banner) return;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const upcoming = events
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .find((ev) => {
        const [y, m, d] = ev.date.split('-').map(Number);
        return new Date(y, m - 1, d) >= todayStart;
      });

    if (!upcoming) {
      banner.innerHTML = `<div class="events-countdown-inner"><span>No hay eventos próximos programados en el filtro actual.</span></div>`;
      return;
    }

    const [y, m, d] = upcoming.date.split('-').map(Number);
    const target = new Date(y, m - 1, d, 0, 0, 0);
    const diffMs = Math.max(0, target.getTime() - now.getTime());
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs % 86400000) / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    const isToday = target.toDateString() === now.toDateString();
    const meta = EVENT_TYPE_META[upcoming.type] || EVENT_TYPE_META.local;

    banner.innerHTML = `
      <div class="events-countdown-inner" data-event-type="${escapeHtml(upcoming.type || 'local')}">
        <div class="events-countdown-left">
          <span class="events-countdown-eyebrow">Próximo evento</span>
          <strong class="events-countdown-title">${escapeHtml(upcoming.title)}</strong>
          <span class="events-countdown-date">${escapeHtml(formatDateEs(upcoming.date))}${upcoming.scope ? ` · ${escapeHtml(upcoming.scope)}` : ''}</span>
        </div>
        <div class="events-countdown-right">
          <span class="event-type-pill is-${escapeHtml(upcoming.type || 'local')}">${escapeHtml(meta.label)}</span>
          <div class="events-countdown-timer mono" aria-label="Cuenta atrás">
            ${isToday ? '<strong>¡HOY!</strong>' : `<strong>${days}d</strong> <span>${String(hours).padStart(2, '0')}h</span> <span>${String(mins).padStart(2, '0')}m</span>`}
          </div>
        </div>
      </div>`;
  }

  function renderEventsSantoralBanner(targetIsoDate) {
    const banner = document.getElementById('events-santoral-banner');
    if (!banner) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const iso = targetIsoDate || todayIso;
    const santo = getSantoralForDate(iso);
    const isToday = iso === todayIso;
    banner.innerHTML = `
      <div class="events-santoral-inner">
        <span class="events-santoral-badge">${isToday ? 'Santoral de hoy' : `Santoral · ${escapeHtml(iso)}`}</span>
        <strong class="events-santoral-name">${escapeHtml(santo)}</strong>
      </div>`;
  }

  function downloadAllICS() {
    const events = getFilteredEvents();
    if (!events.length) return;
    const vevents = events
      .map((ev) => {
        const dtStart = ev.date.replace(/-/g, '');
        const d = new Date(`${ev.date}T00:00:00`);
        const next = new Date(d.getTime() + 86400000);
        const dtEnd = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(next.getDate()).padStart(2, '0')}`;
        const cleanTitle = ev.title.replace(/[\r\n]/g, ' ');
        return [
          'BEGIN:VEVENT',
          `UID:${ev.id}@mdc.ineco`,
          `DTSTART;VALUE=DATE:${dtStart}`,
          `DTEND;VALUE=DATE:${dtEnd}`,
          `SUMMARY:${cleanTitle}`,
          'DESCRIPTION:Evento de PORTAL MDC · Base de Mantenimiento Monforte del Cid',
          'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Mañana: ${cleanTitle}`, 'TRIGGER:-PT15H', 'END:VALARM',
          'END:VEVENT'
        ].join('\r\n');
      })
      .join('\r\n');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Ineco//PORTAL MDC//ES',
      vevents,
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mdc-eventos.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Descargados ${events.length} eventos en calendario (.ics)`);
  }

  function openAddEventModal() {
    state.lastFocusedEl = document.activeElement;
    let modal = document.getElementById('add-event-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'add-event-modal';
      modal.className = 'modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'add-event-modal-title');
      modal.setAttribute('aria-hidden', 'true');
      modal.innerHTML = `
        <div class="modal-dialog modal-dialog-sm">
          <div class="modal-header">
            <h3 class="modal-title" id="add-event-modal-title">Añadir evento personal</h3>
            <button type="button" class="modal-close" id="add-event-close-btn" aria-label="Cerrar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form class="modal-body" id="add-event-form">
            <div class="form-field">
              <label for="personal-event-title">Título del evento</label>
              <input type="text" id="personal-event-title" class="modal-input" required placeholder="Ej.: Inspección vía tramo Villena" />
            </div>
            <div class="form-field">
              <label for="personal-event-date">Fecha</label>
              <input type="date" id="personal-event-date" class="modal-input" required />
            </div>
            <div class="form-field">
              <label for="personal-event-type">Categoría</label>
              <select id="personal-event-type" class="modal-input">
                <option value="personal">Personal / Guardia</option>
                <option value="cumple">Cumpleaños</option>
                <option value="local">Local</option>
              </select>
            </div>
            <div class="modal-footer-actions">
              <div style="display:flex; gap:8px; margin-left:auto;">
                <button type="button" class="contact-action-btn" id="add-event-cancel-btn">Cancelar</button>
                <button type="submit" class="btn-primary-sm">Guardar evento</button>
              </div>
            </div>
          </form>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAddEventModal();
      });
      modal.addEventListener('keydown', (e) => trapFocusInModal(modal, e));
      document.getElementById('add-event-close-btn').addEventListener('click', closeAddEventModal);
      document.getElementById('add-event-cancel-btn').addEventListener('click', closeAddEventModal);
      document.getElementById('add-event-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('personal-event-title').value || '').trim();
        const date = document.getElementById('personal-event-date').value;
        const type = document.getElementById('personal-event-type').value || 'personal';
        if (!title || !date) return;
        state.personalEvents.push({
          id: `ev-pers-${Date.now()}`,
          date,
          title,
          allDay: true,
          type,
          scope: 'Personal (Navegador)',
          isPersonal: true
        });
        saveJSON(STORAGE_KEYS.personalEvents, state.personalEvents);
        state.eventsCursorDate = date;
        state.eventsSelectedDate = date;
        closeAddEventModal();
        renderEvents();
        showToast('Evento personal añadido al calendario');
      });
    }
    const dateInput = document.getElementById('personal-event-date');
    const titleInput = document.getElementById('personal-event-title');
    if (dateInput) dateInput.value = state.eventsSelectedDate || new Date().toISOString().slice(0, 10);
    if (titleInput) titleInput.value = '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (titleInput) setTimeout(() => titleInput.focus(), 20);
  }

  function closeAddEventModal() {
    const modal = document.getElementById('add-event-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function renderEvents() {
    const grid = document.getElementById('events-grid');
    const calContainer = document.getElementById('events-calendar-container');
    const badge = document.getElementById('events-count-badge');
    if (!grid) return;

    const allEvents = getAllEventsCombined();
    const events = getFilteredEvents();
    if (badge) badge.textContent = `${events.length} fechas`;

    // Sync filter pills, sort select, and view tabs
    document.querySelectorAll('#events-type-filters [data-event-type]').forEach((btn) => {
      const t = btn.getAttribute('data-event-type');
      const active = (state.eventsFilter || 'all') === t;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const sortSel = document.getElementById('events-sort-select');
    if (sortSel) sortSel.value = state.eventsSort || 'date-asc';
    document.querySelectorAll('#events-view-tabs [data-events-view]').forEach((btn) => {
      const v = btn.getAttribute('data-events-view');
      const active = (state.eventsView || 'month') === v;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    renderEventsCountdownBanner(allEvents);
    const view = state.eventsView || 'month';
    const cursorIso = state.eventsCursorDate || new Date().toISOString().slice(0, 10);
    const [curY, curM, curD] = cursorIso.split('-').map(Number);
    const cursorDate = new Date(curY, curM - 1, curD);
    const todayIso = new Date().toISOString().slice(0, 10);

    renderEventsSantoralBanner(view === 'day' ? state.eventsSelectedDate || cursorIso : todayIso);

    const eventsByDate = new Map();
    events.forEach((ev) => {
      if (!eventsByDate.has(ev.date)) eventsByDate.set(ev.date, []);
      eventsByDate.get(ev.date).push(ev);
    });

    const legendHtml = `
      <div class="events-legend" aria-label="Leyenda de tipos de fecha">
        <span class="events-legend-item"><span class="ev-dot is-nacional"></span>Nacional</span>
        <span class="events-legend-item"><span class="ev-dot is-autonomico"></span>Autonómico CV</span>
        <span class="events-legend-item"><span class="ev-dot is-local"></span>Local</span>
        <span class="events-legend-item"><span class="ev-dot is-cumple"></span>Cumpleaños</span>
        <span class="events-legend-item"><span class="ev-dot is-personal"></span>Personal</span>
        <span class="events-legend-item"><span class="ev-dot is-weekend"></span>Sáb/Dom no laborable</span>
      </div>`;

    if (calContainer) {
      if (view === 'list') {
        calContainer.innerHTML = legendHtml;
      } else if (view === 'month') {
        const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const firstDay = new Date(curY, curM - 1, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(curY, curM, 0).getDate();
        const cells = [];
        for (let i = 0; i < startOffset; i += 1) cells.push(null);
        for (let d = 1; d <= daysInMonth; d += 1) {
          cells.push(`${curY}-${String(curM).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
        }
        while (cells.length % 7 !== 0) cells.push(null);

        calContainer.innerHTML = `
          <div class="cal-nav-bar">
            <div class="cal-nav-controls">
              <button type="button" class="toolbar-subtle-btn" id="cal-prev-btn">‹ Anterior</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-today-btn">Hoy</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-next-btn">Siguiente ›</button>
            </div>
            <strong class="cal-period-title" role="status" aria-live="polite">${monthNames[curM - 1]} ${curY}</strong>
            ${legendHtml}
          </div>
          <div class="cal-month-grid" role="grid" aria-label="${monthNames[curM - 1]} ${curY}">
            ${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((wd, i) => `<div class="cal-weekday-head${i > 4 ? ' is-weekend' : ''}">${wd}</div>`).join('')}
            ${cells
              .map((iso) => {
                if (!iso) return '<div class="cal-day-cell is-empty"></div>';
                const dayNum = Number(iso.slice(8, 10));
                const dayEvents = eventsByDate.get(iso) || [];
                const isToday = iso === todayIso;
                const isSelected = iso === state.eventsSelectedDate;
                return `
                <button type="button" class="cal-day-cell ${isWeekendIso(iso) ? 'is-weekend' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${dayEvents.length ? 'has-events' : ''}" data-cal-day="${iso}" aria-label="${escapeHtml(new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00`)))}${isToday ? ', hoy' : ''}${dayEvents.length ? `, ${dayEvents.length} ${dayEvents.length === 1 ? 'evento' : 'eventos'}: ${escapeHtml(dayEvents.map((e) => e.title).join('; '))}` : ', sin eventos'}" aria-pressed="${isSelected}">
                  <span class="cal-day-num mono">${dayNum}</span>
                  ${dayEvents.length ? `<span class="cal-dots" aria-hidden="true">${dayEvents.slice(0, 4).map((e) => `<i class="is-${escapeHtml(e.type || 'local')}"></i>`).join('')}</span>` : ''}
                  <div class="cal-day-chips">
                    ${dayEvents.slice(0, 2).map((ev) => `<span class="cal-ev-chip is-${escapeHtml(ev.type || 'local')}" title="${escapeHtml(ev.title)}">${escapeHtml(ev.title)}</span>`).join('')}
                    ${dayEvents.length > 2 ? `<span class="cal-ev-more">+${dayEvents.length - 2}</span>` : ''}
                  </div>
                </button>`;
              })
              .join('')}
          </div>`;
      } else if (view === 'week') {
        const dow = (cursorDate.getDay() + 6) % 7;
        const monday = new Date(cursorDate);
        monday.setDate(cursorDate.getDate() - dow);
        const days = Array.from({ length: 7 }, (_, i) => {
          const dt = new Date(monday);
          dt.setDate(monday.getDate() + i);
          const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          return { dt, iso };
        });

        calContainer.innerHTML = `
          <div class="cal-nav-bar">
            <div class="cal-nav-controls">
              <button type="button" class="toolbar-subtle-btn" id="cal-prev-btn">‹ Semana ant.</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-today-btn">Hoy</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-next-btn">Semana sig. ›</button>
            </div>
            <strong class="cal-period-title">Semana del ${days[0].iso} al ${days[6].iso}</strong>
            ${legendHtml}
          </div>
          <div class="cal-week-grid">
            ${days
              .map(({ dt, iso }) => {
                const dayEvents = eventsByDate.get(iso) || [];
                const isToday = iso === todayIso;
                const wd = new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(dt);
                return `
                <div class="cal-week-col ${isWeekendIso(iso) ? 'is-weekend' : ''} ${isToday ? 'is-today' : ''}">
                  <div class="cal-week-col-head">
                    <span class="cal-week-wd">${wd}</span>
                    <strong class="mono">${dt.getDate()} ${MONTHS_ES[dt.getMonth()]}</strong>
                  </div>
                  <div class="cal-week-santoral" title="Santoral">${escapeHtml(getSantoralForDate(iso))}</div>
                  <div class="cal-week-events">
                    ${
                      dayEvents.length
                        ? dayEvents.map((ev) => `<div class="cal-ev-chip is-${escapeHtml(ev.type || 'local')}">${escapeHtml(ev.title)}</div>`).join('')
                        : '<span class="cal-week-empty">Sin eventos</span>'
                    }
                  </div>
                </div>`;
              })
              .join('')}
          </div>`;
      } else if (view === 'day') {
        const selIso = state.eventsSelectedDate || cursorIso;
        const dayEvents = eventsByDate.get(selIso) || [];
        calContainer.innerHTML = `
          <div class="cal-nav-bar">
            <div class="cal-nav-controls">
              <button type="button" class="toolbar-subtle-btn" id="cal-prev-btn">‹ Día ant.</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-today-btn">Hoy</button>
              <button type="button" class="toolbar-subtle-btn" id="cal-next-btn">Día sig. ›</button>
            </div>
            <strong class="cal-period-title">${escapeHtml(formatDateEs(selIso))}</strong>
            ${legendHtml}
          </div>
          <div class="cal-day-detail">
            <div class="cal-day-santoral-box">
              <span class="events-santoral-badge">Santoral del día</span>
              <strong>${escapeHtml(getSantoralForDate(selIso))}</strong>
            </div>
            ${
              dayEvents.length
                ? `<div class="cal-day-events-list">${dayEvents
                    .map((ev) => `<div class="cal-day-ev-row is-${escapeHtml(ev.type || 'local')}"><strong>${escapeHtml(ev.title)}</strong><span>${escapeHtml(ev.scope || ev.type)}</span></div>`)
                    .join('')}</div>`
                : '<p class="cal-day-none">No hay festivos ni cumpleaños registrados en esta fecha.</p>'
            }
          </div>`;
      }

      const prevBtn = document.getElementById('cal-prev-btn');
      const nextBtn = document.getElementById('cal-next-btn');
      const todayBtn = document.getElementById('cal-today-btn');
      const shiftCursor = (dir) => {
        const dt = new Date(cursorDate);
        if (view === 'month') dt.setMonth(dt.getMonth() + dir);
        else if (view === 'week') dt.setDate(dt.getDate() + 7 * dir);
        else dt.setDate(dt.getDate() + dir);
        const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        state.eventsCursorDate = iso;
        if (view === 'day') state.eventsSelectedDate = iso;
        renderEvents();
      };
      if (prevBtn) prevBtn.addEventListener('click', () => shiftCursor(-1));
      if (nextBtn) nextBtn.addEventListener('click', () => shiftCursor(1));
      if (todayBtn) {
        todayBtn.addEventListener('click', () => {
          state.eventsCursorDate = todayIso;
          state.eventsSelectedDate = todayIso;
          renderEvents();
        });
      }
      calContainer.querySelectorAll('[data-cal-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const iso = btn.getAttribute('data-cal-day');
          state.eventsSelectedDate = iso;
          state.eventsCursorDate = iso;
          state.eventsView = 'day';
          renderEvents();
        });
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    grid.innerHTML = events
      .map((ev) => {
        const [y, m, d] = ev.date.split('-').map(Number);
        const evDate = new Date(y, m - 1, d);
        const diffDays = Math.round((evDate.getTime() - today.getTime()) / 86400000);
        let countdownText = '';
        let isSoon = false;
        if (diffDays === 0) {
          countdownText = 'Hoy';
          isSoon = true;
        } else if (diffDays === 1) {
          countdownText = 'Mañana';
          isSoon = true;
        } else if (diffDays > 1) {
          countdownText = `En ${diffDays} días`;
          isSoon = diffDays <= 14;
        } else {
          countdownText = `Hace ${Math.abs(diffDays)} días`;
        }
        const meta = EVENT_TYPE_META[ev.type] || EVENT_TYPE_META.local;

        return `
        <article class="event-card is-${escapeHtml(ev.type || 'local')}">
          <div class="event-date-box">
            <span class="event-day">${String(d).padStart(2, '0')}</span>
            <span class="event-month">${MONTHS_ES[m - 1] || ''} ${String(y).slice(-2)}</span>
          </div>
          <div class="event-body">
            <strong class="event-title">${escapeHtml(ev.title)}</strong>
            <div class="event-meta-row">
              <span class="event-countdown ${isSoon ? 'is-soon' : ''}">${countdownText}</span>
              <span class="event-type-pill is-${escapeHtml(ev.type || 'local')}">${escapeHtml(meta.label)}</span>
              ${ev.scope ? `<span class="event-scope-tag">${escapeHtml(ev.scope)}</span>` : ''}
            </div>
          </div>
          <div class="event-card-actions">
            ${
              ev.isPersonal
                ? `<button type="button" class="event-ics-btn" data-del-personal-ev="${escapeHtml(ev.id)}" title="Eliminar evento personal" aria-label="Eliminar ${escapeHtml(ev.title)}">×</button>`
                : ''
            }
            <button
              type="button"
              class="event-ics-btn"
              data-ics-id="${escapeHtml(ev.id)}"
              aria-label="Descargar ${escapeHtml(ev.title)} en formato calendario .ics"
              title="Añadir a calendario (.ics)"
            >${ICONS.download}</button>
          </div>
        </article>`;
      })
      .join('');

    grid.querySelectorAll('[data-ics-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = allEvents.find((e) => e.id === btn.getAttribute('data-ics-id'));
        if (ev) downloadICS(ev);
      });
    });

    grid.querySelectorAll('[data-del-personal-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-personal-ev');
        state.personalEvents = state.personalEvents.filter((e) => e.id !== id);
        saveJSON(STORAGE_KEYS.personalEvents, state.personalEvents);
        renderEvents();
        showToast('Evento personal eliminado');
      });
    });
  }

  /* ------------------------------------------------------------------------
     15. Contactos
     ------------------------------------------------------------------------ */
  function renderContacts() {
    const grid = document.getElementById('contacts-grid');
    const contacts = DATA.contacts || [];
    if (!grid) return;

    grid.innerHTML = contacts
      .map(
        (c) => `
      <article class="contact-card ${c.priority === 'emergency' ? 'is-emergency' : ''}" role="listitem" aria-label="${escapeHtml(c.role)}: ${escapeHtml(c.name)}${c.priority === 'emergency' ? ' (prioridad máxima)' : ''}">
        ${c.priority === 'emergency' ? `<span class="contact-priority" role="note"><i class="contact-live-dot" aria-hidden="true"></i>Prioridad máxima · disponible ahora</span>` : `<span class="contact-priority is-normal" aria-hidden="true">Prioridad normal</span>`}
        <div class="contact-role-row">
          <span class="logo-plate contact-logo" aria-hidden="true"><img class="logo-img ${/adif/i.test(`${c.role} ${c.name}`) ? 'logo-img-adif' : 'logo-img-ineco'}" src="assets/logos/${/adif/i.test(`${c.role} ${c.name}`) ? 'adif' : 'ineco'}.svg" alt="" /></span>
          <span class="contact-role">${escapeHtml(c.role)}</span>
          ${c.schedule ? `<span class="contact-schedule">${escapeHtml(c.schedule)}</span>` : ''}
        </div>
        <h3 class="contact-name">${escapeHtml(c.name)}</h3>
        ${c.notes ? `<p class="contact-notes">${escapeHtml(c.notes)}</p>` : ''}
        <div class="contact-actions">
          ${
            c.url
              ? `<a class="btn-primary-sm" href="${escapeHtml(c.url)}"${c.url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener noreferrer"'}>
                  ${c.url.startsWith('mailto:') ? ICONS.mail : ICONS.externalLink}
                  <span>${escapeHtml(c.urlLabel || 'Abrir')}</span>
                </a>`
              : ''
          }
          ${
            c.email
              ? `<button type="button" class="contact-action-btn" data-copy-val="${escapeHtml(c.email)}">
                  ${ICONS.copy}<span>${escapeHtml(c.email)}</span>
                </button>`
              : ''
          }
          ${
            c.phone
              ? `<a class="btn-primary-sm contact-call-btn" href="tel:${escapeHtml(String(c.phone).replace(/[^+\d]/g, ''))}" aria-label="Llamar a ${escapeHtml(c.name)} al ${escapeHtml(c.phone)}">
                  ${ICONS.phone}<span>Llamar ${escapeHtml(c.phone)}</span>
                </a>
                <button type="button" class="contact-action-btn" data-copy-val="${escapeHtml(c.phone)}" aria-label="Copiar teléfono ${escapeHtml(c.phone)}">${ICONS.copy}<span>Copiar</span></button>`
              : ''
          }
          <button type="button" class="contact-action-btn" data-copy-contact="${escapeHtml(c.id)}" aria-label="Copiar todos los datos de ${escapeHtml(c.name)}">
            ${ICONS.copy}<span>Copiar contacto</span>
          </button>
        </div>
      </article>`
      )
      .join('');

    grid.setAttribute('role', 'list');
    grid.setAttribute('aria-label', 'Contactos de la base; el de emergencia va primero');
    grid.querySelectorAll('[data-copy-contact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = contacts.find((x) => x.id === btn.getAttribute('data-copy-contact'));
        if (!c) return;
        const lines = [`${c.role} — ${c.name}`, c.schedule && `Horario: ${c.schedule}`, c.email && `Correo: ${c.email}`, c.phone && `Teléfono: ${c.phone}`, c.url && !c.url.startsWith('mailto:') && `Enlace: ${c.url}`].filter(Boolean);
        copyText(lines.join('\n'), 'Contacto completo copiado');
      });
    });
    grid.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy-val'), 'Dato de contacto copiado'));
    });
  }

  /* ------------------------------------------------------------------------
     16. Focus Trap + Paleta (Ctrl+K) + Modal de Ayuda/Ajustes/Export-Import
     ------------------------------------------------------------------------ */
  function trapFocusInModal(modalEl, e) {
    if (e.key !== 'Tab') return;
    const focusables = modalEl.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function buildGlobalSearchIndex(query) {
    const q = normalizeText((query || '').trim());
    const results = [];

    // Custom personal links (B15)
    (state.customLinks || []).forEach((c) => {
      const hay = normalizeText(`${c.title} ${c.url} ${c.note || ''}`);
      if (!q || hay.includes(q)) {
        results.push({
          group: 'Mis Enlaces Personales',
          title: c.title,
          sub: c.note || c.url,
          url: c.url,
          icon: 'link',
          external: !String(c.url || '').startsWith('mailto:')
        });
      }
    });

    allResources.forEach((item) => {
      const noteText = state.notes[item.id] || '';
      const hay = normalizeText(
        [item.title, item.description, item.sectionTitle, item.subgroup || '', item.badgeType || '', item.code || '', noteText, ...(item.tags || [])].join(' ')
      );
      if (!q || hay.includes(q)) {
        results.push({
          group: 'Recursos y Herramientas',
          title: item.title,
          sub: `${item.sectionTitle}${item.subgroup ? ` · ${item.subgroup}` : ''} — ${item.description}`,
          url: item.url,
          icon: item.isYoutube ? 'youtube' : (item.icon || item.sectionIcon),
          external: !item.url.startsWith('mailto:') && !item.url.startsWith('#') && item.modalType !== 'mutua',
          modalType: item.modalType,
          resourceId: item.id
        });
      }
    });

    if (DATA.repository && DATA.repository.folders) {
      DATA.repository.folders.forEach((folder) => {
        if (!q || normalizeText(folder).includes(q) || 'sharepoint carpeta documentos'.includes(q)) {
          const meta = getFolderMeta(folder);
          results.push({
            group: 'Carpetas y Documentos MDC',
            title: folder,
            sub: 'Documentos compartidos · Base MDC',
            url: `${DATA.repository.baseFolderUrl}${encodeURIComponent(folder)}`,
            icon: meta.icon,
            external: true
          });
        }
      });
    }

    if (DATA.team && DATA.team.members) {
      DATA.team.members.forEach((m) => {
        const hay = normalizeText(`${m.name} ${m.role} ${m.org || ''} ${m.extension || ''} ${m.mobile || ''} ${m.email || ''} equipo miembro`);
        if (q && hay.includes(q)) {
          const contactSub = [m.org || 'INECO', m.role, m.extension ? `Ext. ${m.extension}` : '', m.email || ''].filter(Boolean).join(' · ');
          results.push({
            group: 'Miembros Base Monforte',
            title: m.name,
            sub: contactSub,
            url: '#equipo',
            icon: 'users',
            external: false
          });
        }
      });
    }

    return q ? results.slice(0, 24) : results.slice(0, 10);
  }

  function openCmdModal() {
    const modal = document.getElementById('cmd-modal');
    const input = document.getElementById('cmd-input');
    if (!modal || !input) return;
    state.lastFocusedEl = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    input.value = state.searchQuery;
    state.cmdSelectedIndex = 0;
    renderCmdResults(input.value);
    setTimeout(() => {
      input.focus();
      input.select();
    }, 20);
  }

  function closeCmdModal() {
    const modal = document.getElementById('cmd-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function recordSearchHistory(term) {
    const clean = String(term || '').trim();
    if (clean.length < 2) return;
    state.searchHistory = [clean, ...state.searchHistory.filter((h) => normalizeText(h) !== normalizeText(clean))].slice(0, 5);
    saveJSON(STORAGE_KEYS.searchHistory, state.searchHistory);
  }

  function renderCmdResults(query) {
    const listEl = document.getElementById('cmd-results');
    const countEl = document.getElementById('cmd-count-info');
    if (!listEl) return;

    const results = buildGlobalSearchIndex(query);
    state.cmdResults = results;
    if (state.cmdSelectedIndex >= results.length) state.cmdSelectedIndex = 0;
    if (countEl) countEl.textContent = `${results.length} resultado${results.length === 1 ? '' : 's'}`;

    const historyHtml =
      !String(query || '').trim() && state.searchHistory.length
        ? `<div class="cmd-history-bar">
            <span class="cmd-history-label">Recientes:</span>
            ${state.searchHistory
              .map((h) => `<button type="button" class="tag-chip" data-cmd-hist="${escapeHtml(h)}">${escapeHtml(h)}</button>`)
              .join('')}
            <button type="button" class="tag-chip" id="cmd-clear-hist-btn" title="Borrar historial">×</button>
          </div>`
        : '';

    if (!results.length) {
      listEl.innerHTML = `${historyHtml}<div style="padding: 24px; text-align:center; color:var(--text-secondary); font-size: var(--text-sm);">Sin coincidencias para "<strong>${escapeHtml(query)}</strong>". Prueba con: PK, SIOS, Malla, Okta, PowerBI.</div>`;
      wireCmdHistoryClicks(listEl);
      return;
    }

    let lastGroup = '';
    listEl.innerHTML =
      historyHtml +
      results
        .map((item, idx) => {
          const groupHeader = item.group !== lastGroup ? `<div class="cmd-group-label">${escapeHtml(item.group)}</div>` : '';
          lastGroup = item.group;
          return `
          ${groupHeader}
          <button type="button" class="cmd-item ${idx === state.cmdSelectedIndex ? 'is-selected' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === state.cmdSelectedIndex}">
            <span class="cmd-item-icon" aria-hidden="true">${getIcon(item.icon)}</span>
            <span class="cmd-item-text">
              <span class="cmd-item-title">${highlightText(item.title, query)}</span>
              <span class="cmd-item-sub">${highlightText(item.sub, query)}</span>
            </span>
          </button>`;
        })
        .join('');

    wireCmdHistoryClicks(listEl);
    listEl.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => executeCmdItem(Number(btn.getAttribute('data-cmd-idx'))));
    });
  }

  function wireCmdHistoryClicks(listEl) {
    const cmdInput = document.getElementById('cmd-input');
    listEl.querySelectorAll('[data-cmd-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-cmd-hist');
        if (cmdInput) {
          cmdInput.value = val;
          state.cmdSelectedIndex = 0;
          renderCmdResults(val);
          cmdInput.focus();
        }
      });
    });
    const clearHist = document.getElementById('cmd-clear-hist-btn');
    if (clearHist) {
      clearHist.addEventListener('click', () => {
        state.searchHistory = [];
        saveJSON(STORAGE_KEYS.searchHistory, []);
        renderCmdResults(cmdInput ? cmdInput.value : '');
      });
    }
  }

  function executeCmdItem(idx) {
    const item = state.cmdResults[idx];
    if (!item) return;
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput && cmdInput.value.trim()) {
      recordSearchHistory(cmdInput.value.trim());
    }
    if (item.resourceId) recordVisit(item.resourceId);
    closeCmdModal();
    if (item.modalType === 'mutua') {
      openMutuaModal();
    } else if (item.external) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (String(item.url || '').startsWith('#')) {
      setActiveView(item.url);
    } else {
      window.location.href = item.url;
    }
  }

  /* ------------------------------------------------------------------------
     16b. Context Menu, Notas Personales, Mis Enlaces, PK Helper y Deep-Linking
     ------------------------------------------------------------------------ */
  function openCardContextMenu(cardId, clientX, clientY) {
    const menu = document.getElementById('card-context-menu');
    const item = resourceMap.get(cardId);
    if (!menu || !item) return;
    state.contextCardId = cardId;
    const isPinned = state.favorites.includes(cardId);
    const hasNote = Boolean((state.notes[cardId] || '').trim());

    menu.innerHTML = `
      <button type="button" class="context-menu-item" role="menuitem" data-ctx-action="open">${ICONS.externalLink}<span>Abrir en nueva pestaña</span></button>
      <button type="button" class="context-menu-item" role="menuitem" data-ctx-action="copy">${ICONS.copy}<span>Copiar enlace</span></button>
      <div class="context-menu-sep" role="separator"></div>
      <button type="button" class="context-menu-item" role="menuitem" data-ctx-action="pin">${isPinned ? ICONS.starFilled : ICONS.star}<span>${isPinned ? 'Quitar de Favoritos' : 'Fijar en Favoritos'}</span></button>
      <button type="button" class="context-menu-item" role="menuitem" data-ctx-action="note">${ICONS.stickyNote}<span>${hasNote ? 'Editar nota personal' : 'Añadir nota personal'}</span></button>
      <div class="context-menu-sep" role="separator"></div>
      <button type="button" class="context-menu-item" role="menuitem" data-ctx-action="url">${ICONS.eye}<span>Ver URL completa</span></button>
    `;

    menu.hidden = false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = menu.getBoundingClientRect();
    const x = Math.min(clientX, vw - rect.width - 10);
    const y = Math.min(clientY, vh - rect.height - 10);
    menu.style.left = `${Math.max(8, x)}px`;
    menu.style.top = `${Math.max(8, y)}px`;

    menu.querySelectorAll('[data-ctx-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-ctx-action');
        closeCardContextMenu();
        if (action === 'open') {
          recordVisit(item.id);
          if (item.modalType === 'mutua') openMutuaModal();
          else if (item.url.startsWith('mailto:')) window.location.href = item.url;
          else window.open(item.url, '_blank', 'noopener,noreferrer');
        } else if (action === 'copy') {
          copyText(item.url, 'Enlace copiado al portapapeles');
        } else if (action === 'pin') {
          toggleFavorite(item.id);
        } else if (action === 'note') {
          openNoteModal(item.id);
        } else if (action === 'url') {
          showToast(item.url);
        }
      });
    });
  }

  function closeCardContextMenu() {
    const menu = document.getElementById('card-context-menu');
    if (menu) menu.hidden = true;
    state.contextCardId = null;
  }

  function openNoteModal(resourceId) {
    const modal = document.getElementById('note-modal');
    const nameEl = document.getElementById('note-resource-name');
    const ta = document.getElementById('note-textarea');
    const delBtn = document.getElementById('note-delete-btn');
    const item = resourceMap.get(resourceId);
    if (!modal || !ta || !item) return;
    state.lastFocusedEl = document.activeElement;
    state.editingNoteId = resourceId;
    if (nameEl) nameEl.textContent = item.title;
    const existing = state.notes[resourceId] || '';
    ta.value = existing;
    if (delBtn) delBtn.hidden = !existing.trim();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => ta.focus(), 20);
  }

  function closeNoteModal() {
    const modal = document.getElementById('note-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    state.editingNoteId = null;
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function openCustomLinkModal(editId) {
    const modal = document.getElementById('custom-link-modal');
    const titleHeader = document.getElementById('custom-link-modal-title');
    const titleInp = document.getElementById('custom-link-title');
    const urlInp = document.getElementById('custom-link-url');
    const noteInp = document.getElementById('custom-link-note');
    const delBtn = document.getElementById('custom-link-delete-btn');
    if (!modal || !titleInp || !urlInp) return;

    state.lastFocusedEl = document.activeElement;
    const existing = editId ? state.customLinks.find((c) => c.id === editId) : null;
    state.editingCustomLinkId = existing ? existing.id : null;
    if (titleHeader) titleHeader.textContent = existing ? 'Editar enlace personal' : 'Añadir enlace personal';
    titleInp.value = existing ? existing.title : '';
    urlInp.value = existing ? existing.url : '';
    if (noteInp) noteInp.value = existing ? existing.note || '' : '';
    if (delBtn) delBtn.hidden = !existing;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => titleInp.focus(), 20);
  }

  function closeCustomLinkModal() {
    const modal = document.getElementById('custom-link-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    state.editingCustomLinkId = null;
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function deleteCustomLink(id) {
    state.customLinks = state.customLinks.filter((c) => c.id !== id);
    saveJSON(STORAGE_KEYS.customLinks, state.customLinks);
    renderPinnedStrip();
    showToast('Enlace personal eliminado');
  }

  /* ------------------------------------------------------------------------
     16c. Pantalla de Intro Animada: PORTAL MDC
     ------------------------------------------------------------------------ */
  let introTimer = null;
  let introFadeTimer = null;

  /* Tres animaciones de entrada que rotan en cada visita:
     1) "tren"   — AVE cruza la pantalla dejando estela de luz y revela el título
     2) "barras" — cortinilla de las 4 barras corporativas Ineco
     3) "red"    — corredor Alicante–Monforte–Villena–Bonete: estaciones que se conectan */
  const INTRO_VARIANTS = ['tren', 'barras', 'red'];
  const INTRO_DURATION = 1550; // + 460 ms de desvanecido ≈ 2 s en total
  const INTRO_VARIANT_KEY = 'mdc_intro_variant';

  function pickIntroVariant() {
    let idx = 0;
    try {
      const last = parseInt(localStorage.getItem(INTRO_VARIANT_KEY), 10);
      idx = Number.isFinite(last) ? (last + 1) % INTRO_VARIANTS.length : 0;
      localStorage.setItem(INTRO_VARIANT_KEY, String(idx));
    } catch {
      idx = Math.floor(Math.random() * INTRO_VARIANTS.length);
    }
    return INTRO_VARIANTS[idx];
  }

  function buildIntroFx(variant) {
    const fx = document.getElementById('portal-intro-fx');
    if (!fx) return;
    if (variant === 'tren') {
      fx.innerHTML = `
        <div class="fx-tren-track"><span></span><span></span></div>
        <div class="fx-tren-streak"></div>
        <svg class="fx-tren-train" viewBox="0 0 320 60" fill="none">
          <path d="M6 44h250c34 0 54-8 58-20-6-8-22-14-46-14H70C40 10 20 20 6 44Z" fill="#FFFFFF"/>
          <path d="M232 14h30c18 0 34 4 46 10-6 6-22 10-40 10h-36V14Z" fill="#1D428A"/>
          <rect x="40" y="20" width="26" height="10" rx="3" fill="#1D428A"/>
          <rect x="76" y="20" width="26" height="10" rx="3" fill="#1D428A"/>
          <rect x="112" y="20" width="26" height="10" rx="3" fill="#1D428A"/>
          <rect x="148" y="20" width="26" height="10" rx="3" fill="#1D428A"/>
          <rect x="184" y="20" width="26" height="10" rx="3" fill="#1D428A"/>
          <path d="M8 40h300" stroke="#D3222A" stroke-width="4"/>
          <circle cx="70" cy="50" r="6" fill="#303555"/><circle cx="220" cy="50" r="6" fill="#303555"/>
        </svg>`;
    } else if (variant === 'barras') {
      fx.innerHTML = '<span class="fx-bar fx-bar-1"></span><span class="fx-bar fx-bar-2"></span><span class="fx-bar fx-bar-3"></span><span class="fx-bar fx-bar-4"></span>';
    } else {
      const st = [
        ['Alicante', 12], ['Monforte del Cid', 38], ['Villena', 66], ['Bonete', 90]
      ];
      fx.innerHTML = `
        <div class="fx-red-line"><span></span></div>
        ${st.map((x, i) => `<div class="fx-red-node" style="left:${x[1]}%;--i:${i}"><i></i><b>${x[0]}</b></div>`).join('')}
        <div class="fx-red-pulse"></div>`;
    }
  }

  function splitIntroTitle() {
    const h = document.querySelector('.portal-intro-title');
    if (!h || h.dataset.split === '1') return;
    h.setAttribute('aria-label', 'PORTAL MDC');
    let n = 0;
    const wrap = (txt) =>
      txt.split('').map((c) => (c === ' ' ? '<i class="ch ch-sp">&nbsp;</i>' : `<i class="ch" style="--n:${n++}">${c}</i>`)).join('');
    h.innerHTML = `<span class="t-word" aria-hidden="true">${wrap('PORTAL')}</span> <span class="t-word t-mdc" aria-hidden="true">${wrap('MDC')}</span>`;
    h.dataset.split = '1';
  }

  function hidePortalIntro() {
    const overlay = document.getElementById('portal-intro');
    if (!overlay || overlay.hidden) return;
    clearTimeout(introTimer);
    clearTimeout(introFadeTimer);
    overlay.classList.add('is-leaving');
    overlay.setAttribute('aria-hidden', 'true');
    introFadeTimer = setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove('is-visible', 'is-leaving');
      const fx = document.getElementById('portal-intro-fx');
      if (fx) fx.innerHTML = '';
    }, 460);
  }

  function playPortalIntro(force, variant) {
    const overlay = document.getElementById('portal-intro');
    if (!overlay) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!force && (prefersReduced || state.reducedMotion)) {
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
      return;
    }

    clearTimeout(introTimer);
    clearTimeout(introFadeTimer);
    splitIntroTitle();
    const v = INTRO_VARIANTS.includes(variant) ? variant : pickIntroVariant();
    overlay.dataset.variant = v;
    buildIntroFx(v);
    overlay.hidden = false;
    overlay.classList.remove('is-leaving', 'is-visible');
    // Reinicia las animaciones CSS de la tarjeta
    const card = overlay.querySelector('.portal-intro-card');
    if (card) { card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    overlay.setAttribute('aria-hidden', 'false');

    introTimer = setTimeout(hidePortalIntro, INTRO_DURATION);
  }

  function initPortalIntro() {
    const skipBtn = document.getElementById('portal-intro-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', hidePortalIntro);
    }
    const overlay = document.getElementById('portal-intro');
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target.classList.contains('portal-intro-bg') || e.target.closest('.portal-intro-fx')) {
          hidePortalIntro();
        }
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay && !overlay.hidden) hidePortalIntro();
    });
    playPortalIntro(false);
  }

  function syncHashFromState() {
    try {
      const params = new URLSearchParams();
      if (state.activeView) params.set('view', state.activeView);
      if (state.searchQuery.trim()) params.set('q', state.searchQuery.trim());
      const str = params.toString();
      const targetHash = str ? `#${str}` : '';
      if (window.location.hash !== targetHash) {
        if (targetHash) history.replaceState(null, '', targetHash);
        else history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      /* ignore */
    }
  }

  function applyHashState() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) return;
    if (raw.includes('=')) {
      const params = new URLSearchParams(raw);
      const view = params.get('view') || params.get('widget') || params.get('cat');
      const q = params.get('q');
      if (view) {
        const resolved = resolveViewId(view);
        state.activeView = resolved;
        if (CATEGORY_VIEW_IDS.includes(resolved)) {
          state.activeCategory = resolved;
        }
      }
      if (q !== null) {
        state.searchQuery = q;
        const inp = document.getElementById('inline-search-input');
        if (inp) inp.value = q;
        updateInlineClearBtn();
      }
    } else {
      const resolved = resolveViewId(raw);
      state.activeView = resolved;
      if (CATEGORY_VIEW_IDS.includes(resolved)) {
        state.activeCategory = resolved;
      }
    }
  }

  function exportPreferencesJSON() {
    const payload = {
      portal: 'MDC',
      version: '4.0',
      exportedAt: new Date().toISOString(),
      theme: state.theme,
      contrast: state.contrast,
      fontScale: state.fontScale,
      density: state.density,
      reducedMotion: state.reducedMotion,
      sidebarWidth: state.lastExpandedWidth,
      sidebarCollapsed: state.sidebarCollapsed,
      favorites: state.favorites,
      customLinks: state.customLinks,
      notes: state.notes,
      viewMode: state.viewMode
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portal-mdc-preferencias.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Preferencias exportadas en formato JSON');
  }

  function importPreferencesJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || '{}'));
        if (data.theme) applyTheme(data.theme, false);
        if (data.contrast) applyContrast(data.contrast, false);
        if (data.fontScale) applyFontScale(data.fontScale, false);
        if (data.density) applyDensity(data.density, false);
        if (typeof data.reducedMotion === 'boolean') applyReducedMotion(data.reducedMotion, false);
        if (Array.isArray(data.favorites)) {
          state.favorites = data.favorites.filter((id) => resourceMap.has(id));
          saveJSON(STORAGE_KEYS.favorites, state.favorites);
        }
        if (Array.isArray(data.customLinks)) {
          state.customLinks = data.customLinks.filter((c) => c && c.id && c.title && c.url);
          saveJSON(STORAGE_KEYS.customLinks, state.customLinks);
        }
        if (data.notes && typeof data.notes === 'object') {
          state.notes = data.notes;
          saveJSON(STORAGE_KEYS.notes, state.notes);
        }
        if (typeof data.sidebarWidth === 'number') {
          applySidebarLayout(data.sidebarWidth, Boolean(data.sidebarCollapsed), true);
        }
        renderPinnedStrip();
        renderSidebar();
        renderSections();
        showToast('Preferencias importadas correctamente');
      } catch {
        showToast('Archivo JSON no válido');
      }
    };
    reader.readAsText(file);
  }

  function getStorageUsageKB() {
    try {
      let bytes = 0;
      Object.values(STORAGE_KEYS).forEach((k) => {
        const v = localStorage.getItem(k);
        if (v) bytes += (k.length + v.length) * 2;
      });
      return (bytes / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }

  function openMutuaModal() {
    const modal = document.getElementById('mutua-modal');
    const body = document.getElementById('mutua-modal-body');
    const titleEl = document.getElementById('mutua-modal-title');
    const callEl = document.getElementById('mutua-emergency-call');
    const emailEl = document.getElementById('mutua-admin-email');
    const refEl = document.getElementById('mutua-ref-link');
    const info = DATA.mutuaInfo || {};
    if (!modal || !body) return;

    state.lastFocusedEl = document.activeElement;
    if (titleEl && info.title) titleEl.textContent = info.title;

    const phone = info.emergencyPhone || '900 300 144';
    const phoneDigits = phone.replace(/\s+/g, '');
    const email = info.adminEmail || 'admonpersonal@ineco.com';
    const refUrl = info.referenceUrl || 'https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/Home/Mutua.png?web=1';
    const steps = Array.isArray(info.steps) ? info.steps : [];

    if (callEl) callEl.setAttribute('href', `tel:${phoneDigits}`);
    if (emailEl) {
      emailEl.setAttribute('href', `mailto:${email}?subject=Comunicaci%C3%B3n%20accidente%20laboral%20-%20Base%20MDC`);
      emailEl.textContent = email;
    }
    if (refEl) refEl.setAttribute('href', refUrl);

    body.innerHTML = `
      <div class="mutua-hero-banner">
        <div class="mutua-hero-left">
          <span class="mutua-entity-badge">${escapeHtml(info.entity || 'MC MUTUAL')}</span>
          <p class="mutua-hero-sub">Protocolo de actuación inmediata en caso de accidente laboral · Base de Mantenimiento Monforte del Cid</p>
        </div>
        <div class="mutua-quick-contacts">
          <div class="mutua-contact-chip">
            <span class="mutua-chip-label">Urgencias 24h</span>
            <strong class="mono">${escapeHtml(phone)}</strong>
            <button type="button" class="member-copy-mini" id="mutua-copy-phone-btn" title="Copiar teléfono ${escapeHtml(phone)}" aria-label="Copiar teléfono de urgencias">${ICONS.copy}</button>
          </div>
          <div class="mutua-contact-chip">
            <span class="mutua-chip-label">Admon. Personal</span>
            <strong class="mono">${escapeHtml(email)}</strong>
            <button type="button" class="member-copy-mini" id="mutua-copy-email-btn" title="Copiar correo ${escapeHtml(email)}" aria-label="Copiar correo de administración">${ICONS.copy}</button>
          </div>
        </div>
      </div>

      <ol class="mutua-steps-list">
        ${steps
          .map(
            (step, idx) => `
          <li class="mutua-step-item">
            <span class="mutua-step-num">${idx + 1}</span>
            <span class="mutua-step-text">${escapeHtml(step)}</span>
          </li>`
          )
          .join('')}
      </ol>`;

    const copyPhoneBtn = document.getElementById('mutua-copy-phone-btn');
    if (copyPhoneBtn) {
      copyPhoneBtn.addEventListener('click', () => copyText(phone, `Teléfono de urgencias copiado: ${phone}`));
    }
    const copyEmailBtn = document.getElementById('mutua-copy-email-btn');
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener('click', () => copyText(email, `Correo copiado: ${email}`));
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const closeBtn = document.getElementById('mutua-close-btn');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 20);
  }

  function closeMutuaModal() {
    const modal = document.getElementById('mutua-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function openHelpModal() {
    const modal = document.getElementById('help-modal');
    const body = document.getElementById('help-modal-body');
    if (!modal || !body) return;
    state.lastFocusedEl = document.activeElement;

    const emergency = (DATA.contacts || []).find((c) => c.priority === 'emergency');
    const notesCount = Object.values(state.notes || {}).filter((n) => String(n || '').trim()).length;
    const totalLinks = allResources.length + (state.customLinks || []).length;
    const storageKB = getStorageUsageKB();

    body.innerHTML = `
      <div class="portal-stats-grid" aria-label="Estadísticas del portal">
        <div class="portal-stat-box">
          <span class="portal-stat-val">${totalLinks}</span>
          <span class="portal-stat-lbl">Enlaces</span>
        </div>
        <div class="portal-stat-box">
          <span class="portal-stat-val">${state.favorites.length}</span>
          <span class="portal-stat-lbl">Fijados</span>
        </div>
        <div class="portal-stat-box">
          <span class="portal-stat-val">${(state.customLinks || []).length}</span>
          <span class="portal-stat-lbl">Mis Enlaces</span>
        </div>
        <div class="portal-stat-box">
          <span class="portal-stat-val">${notesCount}</span>
          <span class="portal-stat-lbl">Notas</span>
        </div>
        <div class="portal-stat-box">
          <span class="portal-stat-val">${storageKB} KB</span>
          <span class="portal-stat-lbl">Memoria local</span>
        </div>
      </div>

      <div class="help-settings-row">
        <div>
          <strong style="font-family:var(--font-display); font-size: var(--text-sm); display:block;">Accesibilidad y Preferencias</strong>
          <span style="font-size: var(--text-xs); color: var(--text-secondary);">Exporta/importa tus favoritos, notas y enlaces personales, vuelve a ver la intro o restablece ajustes.</span>
        </div>
        <div class="help-settings-actions">
          <button type="button" class="contact-action-btn" id="replay-intro-btn">
            ${ICONS.playCircle}<span>Ver intro</span>
          </button>
          <button type="button" class="contact-action-btn" id="modal-motion-toggle" aria-pressed="${state.reducedMotion}">
            <span>${state.reducedMotion ? '✓ Movimiento reducido' : 'Reducir movimiento'}</span>
          </button>
          <button type="button" class="contact-action-btn" id="export-prefs-btn">
            ${ICONS.download}<span>Exportar JSON</span>
          </button>
          <button type="button" class="contact-action-btn" id="import-prefs-btn">
            ${ICONS.upload}<span>Importar JSON</span>
          </button>
          <button type="button" class="contact-action-btn is-danger-text" id="reset-prefs-btn">
            Restablecer
          </button>
        </div>
      </div>

      <h4 style="font-size: var(--text-sm); margin-bottom: var(--space-2);">Atajos de teclado</h4>
      <div class="shortcuts-list">
        <div class="shortcut-row"><span>Búsqueda global (Paleta)</span><kbd class="kbd-badge">Ctrl+K</kbd></div>
        <div class="shortcut-row"><span>Enfocar filtro rápido</span><kbd class="kbd-badge">/</kbd></div>
        <div class="shortcut-row"><span>Alternar Modo Día / Noche</span><kbd class="kbd-badge">D</kbd></div>
        <div class="shortcut-row"><span>Contraer / Expandir barra lateral</span><kbd class="kbd-badge">[</kbd></div>
        <div class="shortcut-row"><span>Fijar / Copiar tarjeta enfocada</span><kbd class="kbd-badge">F / C</kbd></div>
        <div class="shortcut-row"><span>Volver arriba / Categorías 1–7</span><kbd class="kbd-badge">G / 1–7</kbd></div>
      </div>

      <details class="improvements-details">
        <summary>
          <span>Novedades de PORTAL MDC · Edición v5.4</span>
          <span class="card-code-badge">v5.2</span>
        </summary>
        <div class="improvements-cols">
          <div class="improvements-col">
            <h5>Accesos y Seguridad (v5.0)</h5>
            <ol>
              <li>Barra rápida de Base bajo Hero (Impresora, Escáner, Okta, ADIF)</li>
              <li>Modal interactivo MC MUTUAL con pasos y teléfonos en 1 clic</li>
              <li>Logotipo YouTube oficial en las masterclasses de Structuralia</li>
              <li>Navegación depurada sin Guía Rápida</li>
            </ol>
          </div>
          <div class="improvements-col">
            <h5>Centro Meteorológico (v5.0)</h5>
            <ol>
              <li>Índice de operatividad en vía (viento y lluvia) en las 4 estaciones</li>
              <li>Previsión extendida 7 días, presión atmosférica y punto de rocío</li>
              <li>Perfil térmico y lluvia del corredor Alicante → Bonete</li>
              <li>Arco solar en vivo, radar Windy y enlaces directos AEMET</li>
            </ol>
          </div>
          <div class="improvements-col">
            <h5>Equipo, Base y Eventos (v5.0)</h5>
            <ol>
              <li>Tarjetas simétricas con logos INECO / ADIF y vista tabla</li>
              <li>Multi-mapa (OSM, Satélite, OpenRailwayMap), matriz de distancias y galería aérea</li>
              <li>Calendario Mes / Semana / Día / Lista, Santoral del día y cuenta atrás</li>
              <li>Exportación .ics y eventos personales en navegador</li>
            </ol>
          </div>
        </div>
      </details>

      ${
        emergency
          ? `<div class="help-emergency-box" style="margin-top: var(--space-4);">
              <h4>Acceso Prioritario: ${escapeHtml(emergency.role)}</h4>
              <p style="font-size: var(--text-xs); color: var(--text-secondary); margin-bottom: var(--space-3);">${escapeHtml(emergency.name)} — ${escapeHtml(emergency.notes || '')}</p>
              ${
                emergency.url
                  ? `<a class="btn-primary-sm" style="background: var(--ineco-red);" href="${escapeHtml(emergency.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(emergency.urlLabel || 'Abrir')} ↗</a>`
                  : ''
              }
            </div>`
          : ''
      }
    `;

    const replayIntroBtn = document.getElementById('replay-intro-btn');
    if (replayIntroBtn) {
      replayIntroBtn.addEventListener('click', () => {
        closeHelpModal();
        playPortalIntro(true);
      });
    }

    const motionBtn = document.getElementById('modal-motion-toggle');
    if (motionBtn) {
      motionBtn.addEventListener('click', () => {
        applyReducedMotion(!state.reducedMotion, true);
        motionBtn.setAttribute('aria-pressed', String(state.reducedMotion));
        motionBtn.innerHTML = `<span>${state.reducedMotion ? '✓ Movimiento reducido' : 'Reducir movimiento'}</span>`;
      });
    }

    const expBtn = document.getElementById('export-prefs-btn');
    if (expBtn) expBtn.addEventListener('click', exportPreferencesJSON);

    const impBtn = document.getElementById('import-prefs-btn');
    const impInput = document.getElementById('import-prefs-input');
    if (impBtn && impInput) {
      impBtn.addEventListener('click', () => impInput.click());
    }

    const resetBtn = document.getElementById('reset-prefs-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!window.confirm('¿Restablecer todas las preferencias locales (tema, densidad, filtros, sidebar)? Se mantendrán tus enlaces y notas si cancelas.')) {
          return;
        }
        Object.values(STORAGE_KEYS).forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch {
            /* ignore */
          }
        });
        window.location.reload();
      });
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const closeBtn = document.getElementById('help-close-btn');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 20);
  }

  function closeHelpModal() {
    const modal = document.getElementById('help-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  /* ------------------------------------------------------------------------
     17. Eventos Globales y Atajos de Teclado
     ------------------------------------------------------------------------ */
  function updateInlineClearBtn() {
    const clearBtn = document.getElementById('inline-search-clear');
    if (clearBtn) clearBtn.hidden = !state.searchQuery;
  }

  function wireEvents() {
    // Theme toggle
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
      });
    }

    // High Contrast toggle
    const contrastBtn = document.getElementById('contrast-toggle-btn');
    if (contrastBtn) {
      contrastBtn.addEventListener('click', () => {
        applyContrast(state.contrast === 'high' ? 'normal' : 'high', true);
      });
    }

    // Font Scale switcher (A- / A / A+)
    document.querySelectorAll('.font-scale-btn[data-font-scale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFontScale(btn.getAttribute('data-font-scale'), true);
      });
    });

    // Visual Density toggle (Compacta / Cómoda)
    const compBtn = document.getElementById('density-compact-btn');
    const comfBtn = document.getElementById('density-comfortable-btn');
    if (compBtn) compBtn.addEventListener('click', () => applyDensity('compact', true));
    if (comfBtn) comfBtn.addEventListener('click', () => applyDensity('comfortable', true));

    // Sticky Note Modal (B14)
    const noteModal = document.getElementById('note-modal');
    const noteCloseBtn = document.getElementById('note-close-btn');
    const noteCancelBtn = document.getElementById('note-cancel-btn');
    const noteSaveBtn = document.getElementById('note-save-btn');
    const noteDelBtn = document.getElementById('note-delete-btn');
    const noteTa = document.getElementById('note-textarea');
    if (noteCloseBtn) noteCloseBtn.addEventListener('click', closeNoteModal);
    if (noteCancelBtn) noteCancelBtn.addEventListener('click', closeNoteModal);
    if (noteModal) {
      noteModal.addEventListener('click', (e) => {
        if (e.target === noteModal) closeNoteModal();
      });
      noteModal.addEventListener('keydown', (e) => trapFocusInModal(noteModal, e));
    }
    if (noteSaveBtn && noteTa) {
      noteSaveBtn.addEventListener('click', () => {
        if (!state.editingNoteId) return;
        const val = noteTa.value.trim();
        if (val) state.notes[state.editingNoteId] = val;
        else delete state.notes[state.editingNoteId];
        saveJSON(STORAGE_KEYS.notes, state.notes);
        closeNoteModal();
        renderSections();
        showToast(val ? 'Nota personal guardada' : 'Nota eliminada');
      });
    }
    if (noteDelBtn) {
      noteDelBtn.addEventListener('click', () => {
        if (!state.editingNoteId) return;
        delete state.notes[state.editingNoteId];
        saveJSON(STORAGE_KEYS.notes, state.notes);
        closeNoteModal();
        renderSections();
        showToast('Nota personal eliminada');
      });
    }

    // Custom Personal Links Modal (B15)
    const addCustomBtn = document.getElementById('add-custom-link-btn');
    const customModal = document.getElementById('custom-link-modal');
    const customCloseBtn = document.getElementById('custom-link-close-btn');
    const customCancelBtn = document.getElementById('custom-link-cancel-btn');
    const customForm = document.getElementById('custom-link-form');
    const customDelBtn = document.getElementById('custom-link-delete-btn');
    if (addCustomBtn) addCustomBtn.addEventListener('click', () => openCustomLinkModal(null));
    if (customCloseBtn) customCloseBtn.addEventListener('click', closeCustomLinkModal);
    if (customCancelBtn) customCancelBtn.addEventListener('click', closeCustomLinkModal);
    if (customModal) {
      customModal.addEventListener('click', (e) => {
        if (e.target === customModal) closeCustomLinkModal();
      });
      customModal.addEventListener('keydown', (e) => trapFocusInModal(customModal, e));
    }
    if (customForm) {
      customForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('custom-link-title').value || '').trim();
        const url = (document.getElementById('custom-link-url').value || '').trim();
        const note = (document.getElementById('custom-link-note').value || '').trim();
        if (!title || !url) return;
        if (state.editingCustomLinkId) {
          const idx = state.customLinks.findIndex((c) => c.id === state.editingCustomLinkId);
          if (idx >= 0) state.customLinks[idx] = { ...state.customLinks[idx], title, url, note };
          showToast('Enlace personal actualizado');
        } else {
          state.customLinks.unshift({ id: `custom-${Date.now()}`, title, url, note });
          state.stripTab = 'custom';
          showToast('Enlace personal añadido');
        }
        saveJSON(STORAGE_KEYS.customLinks, state.customLinks);
        closeCustomLinkModal();
        renderPinnedStrip();
      });
    }
    if (customDelBtn) {
      customDelBtn.addEventListener('click', () => {
        if (state.editingCustomLinkId) {
          deleteCustomLink(state.editingCustomLinkId);
          closeCustomLinkModal();
        }
      });
    }

    // Weather manual refresh (C28) & Export All Events .ics (C24)
    const weatherRefreshBtn = document.getElementById('weather-refresh-btn');
    if (weatherRefreshBtn) weatherRefreshBtn.addEventListener('click', () => { renderWeather(true); resetWeatherCountdown(); });
    const weatherCopyBtn = document.getElementById('weather-copy-btn');
    if (weatherCopyBtn) weatherCopyBtn.addEventListener('click', copyWeatherSummary);
    startWeatherCountdown();

    const exportAllIcsBtn = document.getElementById('export-all-ics-btn');
    if (exportAllIcsBtn) exportAllIcsBtn.addEventListener('click', downloadAllICS);

    const addEventBtn = document.getElementById('add-event-btn');
    if (addEventBtn) addEventBtn.addEventListener('click', openAddEventModal);

    // Team controls bar (#team-controls-bar)
    document.querySelectorAll('#team-filters [data-team-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.teamRole = btn.getAttribute('data-team-filter');
        renderTeam();
      });
    });
    const teamSortSel = document.getElementById('team-sort-select');
    if (teamSortSel) {
      teamSortSel.addEventListener('change', (e) => {
        state.teamSort = e.target.value;
        renderTeam();
      });
    }
    const teamGridBtn = document.getElementById('team-view-grid-btn');
    const teamListBtn = document.getElementById('team-view-list-btn');
    if (teamGridBtn) {
      teamGridBtn.addEventListener('click', () => {
        state.teamView = 'grid';
        renderTeam();
      });
    }
    if (teamListBtn) {
      teamListBtn.addEventListener('click', () => {
        state.teamView = 'list';
        renderTeam();
      });
    }

    // Events controls (#events-type-filters, #events-sort-select, #events-view-tabs)
    document.querySelectorAll('#events-type-filters [data-event-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.eventsFilter = btn.getAttribute('data-event-type');
        renderEvents();
      });
    });
    const eventsSortSel = document.getElementById('events-sort-select');
    if (eventsSortSel) {
      eventsSortSel.addEventListener('change', (e) => {
        state.eventsSort = e.target.value;
        renderEvents();
      });
    }
    document.querySelectorAll('#events-view-tabs [data-events-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.eventsView = btn.getAttribute('data-events-view');
        renderEvents();
      });
    });

    // Mutua modal (#mutua-modal)
    const mutuaModal = document.getElementById('mutua-modal');
    const mutuaCloseBtn = document.getElementById('mutua-close-btn');
    const mutuaOkBtn = document.getElementById('mutua-modal-ok-btn');
    if (mutuaCloseBtn) mutuaCloseBtn.addEventListener('click', closeMutuaModal);
    if (mutuaOkBtn) mutuaOkBtn.addEventListener('click', closeMutuaModal);
    if (mutuaModal) {
      mutuaModal.addEventListener('click', (e) => {
        if (e.target === mutuaModal) closeMutuaModal();
      });
      mutuaModal.addEventListener('keydown', (e) => trapFocusInModal(mutuaModal, e));
    }

    // Close context menu on click outside / scroll
    document.addEventListener('click', (e) => {
      const menu = document.getElementById('card-context-menu');
      if (menu && !menu.hidden && !menu.contains(e.target)) {
        closeCardContextMenu();
      }
    });
    window.addEventListener('scroll', closeCardContextMenu, { passive: true });

    // Import prefs file input
    const impInput = document.getElementById('import-prefs-input');
    if (impInput) {
      impInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) importPreferencesJSON(file);
        e.target.value = '';
      });
    }

    // Command palette open/close + focus trap
    const openCmdBtn = document.getElementById('open-cmd-btn');
    const closeCmdBtn = document.getElementById('cmd-close-btn');
    const cmdModal = document.getElementById('cmd-modal');
    const cmdInput = document.getElementById('cmd-input');

    if (openCmdBtn) openCmdBtn.addEventListener('click', openCmdModal);
    if (closeCmdBtn) closeCmdBtn.addEventListener('click', closeCmdModal);
    if (cmdModal) {
      cmdModal.addEventListener('click', (e) => {
        if (e.target === cmdModal) closeCmdModal();
      });
      cmdModal.addEventListener('keydown', (e) => trapFocusInModal(cmdModal, e));
    }

    if (cmdInput) {
      cmdInput.addEventListener('input', (e) => {
        state.cmdSelectedIndex = 0;
        renderCmdResults(e.target.value);
      });
      cmdInput.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          state.cmdSelectedIndex = (state.cmdSelectedIndex + 1) % Math.max(1, state.cmdResults.length);
          renderCmdResults(cmdInput.value);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const len = Math.max(1, state.cmdResults.length);
          state.cmdSelectedIndex = (state.cmdSelectedIndex - 1 + len) % len;
          renderCmdResults(cmdInput.value);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          executeCmdItem(state.cmdSelectedIndex);
        } else if (e.key === 'Escape') {
          closeCmdModal();
        }
      });
    }

    // Help modal + focus trap
    const helpOpen = document.getElementById('help-open-btn');
    const helpClose = document.getElementById('help-close-btn');
    const helpModal = document.getElementById('help-modal');
    if (helpOpen) helpOpen.addEventListener('click', openHelpModal);
    if (helpClose) helpClose.addEventListener('click', closeHelpModal);
    if (helpModal) {
      helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) closeHelpModal();
      });
      helpModal.addEventListener('keydown', (e) => trapFocusInModal(helpModal, e));
    }

    // Mobile drawer focus trap
    const sidebar = document.getElementById('portal-sidebar');
    if (sidebar) {
      sidebar.addEventListener('keydown', (e) => {
        if (state.mobileDrawerOpen) trapFocusInModal(sidebar, e);
      });
    }

    // Strip tabs (Favorites / Custom / Most Used / Recent)
    const tabFav = document.getElementById('tab-favorites');
    const tabCustom = document.getElementById('tab-custom');
    const tabFreq = document.getElementById('tab-frequent');
    const tabRec = document.getElementById('tab-recent');
    const clearStrip = document.getElementById('clear-strip-btn');
    if (tabFav) {
      tabFav.addEventListener('click', () => {
        state.stripTab = 'favorites';
        renderPinnedStrip();
      });
    }
    if (tabCustom) {
      tabCustom.addEventListener('click', () => {
        state.stripTab = 'custom';
        renderPinnedStrip();
      });
    }
    if (tabFreq) {
      tabFreq.addEventListener('click', () => {
        state.stripTab = 'frequent';
        renderPinnedStrip();
      });
    }
    if (tabRec) {
      tabRec.addEventListener('click', () => {
        state.stripTab = 'recent';
        renderPinnedStrip();
      });
    }
    if (clearStrip) {
      clearStrip.addEventListener('click', () => {
        if (state.stripTab === 'favorites') {
          state.favorites = [];
          saveJSON(STORAGE_KEYS.favorites, []);
          showToast('Accesos fijados limpiados');
          renderSidebar();
          renderSections();
        } else if (state.stripTab === 'custom') {
          if (!window.confirm('¿Eliminar todos tus enlaces personales?')) return;
          state.customLinks = [];
          saveJSON(STORAGE_KEYS.customLinks, []);
          showToast('Enlaces personales limpiados');
        } else if (state.stripTab === 'frequent') {
          state.usage = {};
          saveJSON(STORAGE_KEYS.usage, {});
          showToast('Contadores de más usados limpiados');
        } else {
          state.recent = [];
          saveJSON(STORAGE_KEYS.recent, []);
          showToast('Historial reciente limpiado');
        }
        renderPinnedStrip();
      });
    }

    // Inline search (cross-portal live search; clearing restores active independent view)
    const inlineInput = document.getElementById('inline-search-input');
    const inlineClear = document.getElementById('inline-search-clear');
    if (inlineInput) {
      inlineInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        updateInlineClearBtn();
        applyActiveViewVisibility(false);
        renderSidebar();
        renderSections();
        renderViewPager();
        syncHashFromState();
      });
    }
    if (inlineClear) {
      inlineClear.addEventListener('click', () => {
        state.searchQuery = '';
        if (inlineInput) inlineInput.value = '';
        updateInlineClearBtn();
        applyActiveViewVisibility(false);
        renderSidebar();
        renderSections();
        renderViewPager();
        syncHashFromState();
      });
    }

    // View mode toggle
    const cardsBtn = document.getElementById('view-cards-btn');
    const compactBtn = document.getElementById('view-compact-btn');
    function updateViewButtons() {
      if (cardsBtn) {
        cardsBtn.classList.toggle('is-active', state.viewMode === 'cards');
        cardsBtn.setAttribute('aria-pressed', String(state.viewMode === 'cards'));
      }
      if (compactBtn) {
        compactBtn.classList.toggle('is-active', state.viewMode === 'compact');
        compactBtn.setAttribute('aria-pressed', String(state.viewMode === 'compact'));
      }
    }
    updateViewButtons();

    if (cardsBtn) {
      cardsBtn.addEventListener('click', () => {
        state.viewMode = 'cards';
        saveJSON(STORAGE_KEYS.view, 'cards');
        updateViewButtons();
        renderSections();
      });
    }
    if (compactBtn) {
      compactBtn.addEventListener('click', () => {
        state.viewMode = 'compact';
        saveJSON(STORAGE_KEYS.view, 'compact');
        updateViewButtons();
        renderSections();
      });
    }

    // URL Hash deep-linking listener (B20)
    window.addEventListener('hashchange', () => {
      applyHashState();
      applyActiveViewVisibility(true);
      renderSidebar();
      renderSections();
      renderViewPager();
    });

    // Global Keyboard Shortcuts & Card Keyboard Navigation (B17)
    document.addEventListener('keydown', (e) => {
      const targetTag = (e.target && e.target.tagName) || '';
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || (e.target && e.target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmdModal();
        return;
      }

      if (e.key === 'Escape') {
        hidePortalIntro();
        closeCmdModal();
        closeHelpModal();
        closeNoteModal();
        closeCustomLinkModal();
        closeMutuaModal();
        closeAerialLightbox();
        closeAddEventModal();
        closeCardContextMenu();
        closeMobileDrawer();
        return;
      }

      if (isTyping) return;

      // Focused card shortcuts: F = pin, C = copy URL (B17)
      const focusedCard = document.activeElement && document.activeElement.closest
        ? document.activeElement.closest('.resource-card[data-card-id]')
        : null;
      if (focusedCard && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const cid = focusedCard.getAttribute('data-card-id');
        const item = resourceMap.get(cid);
        if (item && e.key.toLowerCase() === 'f') {
          e.preventDefault();
          toggleFavorite(cid);
          return;
        }
        if (item && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          copyText(item.url, `URL copiada: ${item.title}`);
          return;
        }
      }

      if (e.key === '/') {
        e.preventDefault();
        const inp = document.getElementById('inline-search-input');
        if (inp) {
          inp.focus();
          inp.select();
        } else {
          openCmdModal();
        }
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (e.key.toLowerCase() === 'd') {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
      } else if (e.key === '?') {
        e.preventDefault();
        openHelpModal();
      } else if (e.key === '[') {
        e.preventDefault();
        toggleSidebarCollapse();
      } else if (!e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const secs = DATA.sections || [];
        if (secs[idx]) {
          setActiveView(secs[idx].id);
          showToast(`Sección: ${secs[idx].title}`);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     18. Inicialización
     ------------------------------------------------------------------------ */
  function init() {
    initPreferences();
    applyHashState();
    renderStaticShell();
    renderSidebar();
    initSidebarInteractions();
    initSidebarReorder();
    renderPinnedStrip();
    applyActiveViewVisibility(false);
    renderSections();
    renderViewPager();
    renderWeather(false);
    renderRepository();
    renderTeam();
    renderLocation();
    renderEvents();
    renderContacts();
    wireEvents();
    initScrollSpyAndBackToTop();
    updateClock();
    setInterval(updateClock, 1000);
    initPortalIntro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
