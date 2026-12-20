import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { crearZip, aBytes } from './zip.js';

/*
 * Incidencias: se pulsa un punto de la escena, se escribe qué pasa y queda guardada EN ESTE NAVEGADOR (localStorage), con su PK,
 * el elemento señalado (y de qué fuente sale), la vista de la cámara y una foto. No se envía nada a ningún servidor.
 * Se exportan en BCF 2.1 (.bcfzip, lo abren BIMcollab, Solibri, Navisworks, usBIM…) o en JSON.
 *
 * BCF no lleva sistema de coordenadas: los puntos y la cámara van en UTM 30N ETRS89 (E, N, cota) y así se indica en cada tema.
 */
const CLAVE = 'visor3d.incidencias';
const PRIORIDADES = ['Baja', 'Normal', 'Alta', 'Crítica'];
const ESTADOS = ['Abierta', 'En curso', 'Cerrada'];
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

const esDataImg = (u) => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
const vec3Valido = (v, alt) => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v.slice() : alt);
function normalizarItem(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  if (!Number.isFinite(x.E) || !Number.isFinite(x.N) || !Number.isFinite(x.Z)) return null;
  const el = x.elemento && typeof x.elemento === 'object' ? x.elemento : {};
  const cam = x.cam && typeof x.cam === 'object' ? x.cam : {};
  const def = [x.E, x.N, x.Z];
  return {
    id: typeof x.id === 'string' && x.id.trim() ? x.id.trim() : uuid(),
    vpId: typeof x.vpId === 'string' && x.vpId.trim() ? x.vpId.trim() : undefined,
    fecha: typeof x.fecha === 'string' && !Number.isNaN(Date.parse(x.fecha)) ? x.fecha : new Date().toISOString(),
    pk: Number.isFinite(x.pk) ? x.pk : 0,
    E: x.E, N: x.N, Z: x.Z,
    titulo: typeof x.titulo === 'string' ? x.titulo : '',
    descripcion: typeof x.descripcion === 'string' ? x.descripcion : '',
    prioridad: PRIORIDADES.includes(x.prioridad) ? x.prioridad : 'Normal',
    estado: ESTADOS.includes(x.estado) ? x.estado : 'Abierta',
    elemento: {
      nombre: typeof el.nombre === 'string' && el.nombre ? el.nombre : 'Punto del terreno',
      capa: typeof el.capa === 'string' ? el.capa : '',
      origen: typeof el.origen === 'string' && el.origen ? el.origen : 'sin declarar',
    },
    cam: {
      pos: vec3Valido(cam.pos, def),
      obj: vec3Valido(cam.obj, def),
      fov: Number.isFinite(cam.fov) && cam.fov > 0 ? cam.fov : 50,
    },
    enlace: typeof x.enlace === 'string' ? x.enlace : '',
    foto: esDataImg(x.foto) ? x.foto : '',
  };
}

export function crearIncidencias({ camara, controles, render, escena, W, UTMdeMundo, Eje3D, fmtPk, panelAnuncios, enlaceActual, irAVista, alCambiar = null }) {
  let lista = [];
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    if (Array.isArray(raw)) lista = raw.map(normalizarItem).filter(Boolean);
  } catch { lista = []; }
  let activa = false, borrador = null;
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(lista)); return true; } catch { return false; } };
  const anunciar = (t) => { if (panelAnuncios) panelAnuncios.textContent = t; };

  // Marcas en la escena (pines), recolocadas cada fotograma por el recentrado del origen
  const grupo = new THREE.Group();
  escena.add(grupo);
  const geoPin = new THREE.SphereGeometry(0.35, 14, 10);
  const matPin = new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false, transparent: true });
  const pines = new Map();   // id → { malla, etq, el }
  function pin(it) {
    if (pines.has(it.id)) return;
    const malla = new THREE.Mesh(geoPin, matPin);
    malla.renderOrder = 997; malla.frustumCulled = false; malla.raycast = () => {};
    const el = document.createElement('div'); el.className = 'etq-incidencia';
    const etq = new CSS2DObject(el);
    malla.add(etq); etq.position.set(0, 1.2, 0);
    grupo.add(malla);
    pines.set(it.id, { malla, etq, el });
  }

  const tarjeta = document.createElement('aside');
  tarjeta.id = 'incidencias';
  tarjeta.hidden = true;
  tarjeta.setAttribute('aria-label', 'Incidencias');
  document.body.appendChild(tarjeta);

  function pintar() {
    const cab = `<div class="f-cab"><strong>Incidencias <span class="i-n">${lista.length}</span></strong><button type="button" class="f-btn" data-i="cerrar" aria-label="Cerrar (Esc)" title="Cerrar (Esc)"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>`;
    if (borrador) {
      const imgHtml = esDataImg(borrador.foto) ? `<img class="i-foto" alt="Vista de la incidencia" src="${esc(borrador.foto)}">` : '';
      tarjeta.innerHTML = `${cab}
        <p class="i-pk">PK ${esc(fmtPk(borrador.pk))} · ${esc(borrador.elemento.nombre)} <small>(${esc(borrador.elemento.origen)})</small></p>
        ${imgHtml}
        <label>Título<input type="text" data-i="titulo" maxlength="120" placeholder="Qué ocurre" autocomplete="off"></label>
        <label>Descripción<textarea data-i="desc" rows="3" maxlength="1000" placeholder="Detalles, qué hay que hacer…"></textarea></label>
        <label>Prioridad<select data-i="prio">${PRIORIDADES.map((p) => `<option ${p === 'Normal' ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
        <p class="i-nota" data-i="error" hidden role="alert"></p>
        <div class="acciones"><button type="button" data-i="guardar">Guardar</button><button type="button" data-i="cancelar">Cancelar</button></div>`;
      tarjeta.querySelector('[data-i=titulo]').focus({ preventScroll: true });
      return;
    }
    tarjeta.innerHTML = `${cab}
      <p class="i-guia">${activa ? 'Pulsa un punto de la escena para anotar una incidencia.' : ''}</p>
      <ul class="i-lista">${lista.length ? lista.map((it) => {
        const d = new Date(it.fecha);
        const fTxt = Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-ES');
        return `<li data-id="${esc(it.id)}">
        <div><b>${esc(it.titulo || 'Sin título')}</b><small>PK ${esc(fmtPk(it.pk))} · ${esc(it.prioridad)}${fTxt ? ` · ${esc(fTxt)}` : ''}</small></div>
        <select data-i="estado" aria-label="Estado">${ESTADOS.map((e) => `<option ${e === it.estado ? 'selected' : ''}>${e}</option>`).join('')}</select>
        <button type="button" data-i="ir" aria-label="Ir a la incidencia">Ir</button><button type="button" data-i="borrar" aria-label="Borrar la incidencia">Borrar</button></li>`;
      }).join('') : '<li class="i-vacia">Aún no hay incidencias.</li>'}</ul>
      <div class="acciones"><button type="button" data-i="bcf" ${lista.length ? '' : 'disabled'}>Exportar BCF</button><button type="button" data-i="json" ${lista.length ? '' : 'disabled'}>Exportar JSON</button></div>
      <p class="i-nota">Se guardan solo en este navegador. BCF lleva las coordenadas en UTM 30N ETRS89.</p>`;
  }

  function foto() {
    // Miniatura JPEG de la vista actual (pequeña, para no llenar el almacenamiento del navegador)
    const w = render.domElement?.width || 0, h = render.domElement?.height || 0;
    if (w <= 0 || h <= 0) return '';
    try {
      render.render(escena, camara);
      const c = document.createElement('canvas');
      const k = 560 / w;
      c.width = 560; c.height = Math.max(1, Math.round(h * k));
      const ctx2d = c.getContext('2d');
      if (!ctx2d) return '';
      ctx2d.drawImage(render.domElement, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    } catch { return ''; }
  }

  function nuevaEn(hit) {
    if (!hit) return;
    const u = UTMdeMundo(hit.point), e = Eje3D.proyUTM(u.E, u.N);
    const ud = hit.object?.userData || {};
    const c = UTMdeMundo(camara.position), t = UTMdeMundo(controles.target);
    borrador = {
      id: uuid(), fecha: new Date().toISOString(), pk: e.pk, E: u.E, N: u.N, Z: u.Z, titulo: '', descripcion: '', prioridad: 'Normal', estado: 'Abierta',
      elemento: { nombre: ud.nombre || 'Punto del terreno', capa: ud.capa || '', origen: ud.origen?.clase || '' },
      cam: { pos: [c.E, c.N, c.Z], obj: [t.E, t.N, t.Z], fov: camara.fov },
      enlace: enlaceActual(), foto: foto(),
    };
    if (!borrador.elemento.origen) borrador.elemento.origen = 'sin declarar';
    pintar();
  }

  function colocar() {
    for (const it of lista) {
      pin(it);
      const p = pines.get(it.id);
      p.malla.visible = activa;
      p.malla.position.copy(W(it.E, it.N, it.Z));
      p.malla.scale.setScalar(THREE.MathUtils.clamp(p.malla.position.distanceTo(camara.position) * 0.012, 0.35, 8));
      p.el.textContent = it.titulo || 'Incidencia';
      p.el.style.display = activa ? '' : 'none';
    }
  }

  // ---- BCF 2.1 ----
  const xml = (t) => `<?xml version="1.0" encoding="UTF-8"?>\n${t}`;
  function bytesDeDataUrl(url) {
    if (!esDataImg(url)) return null;
    const coma = url.indexOf(',');
    if (coma < 0) return null;
    try {
      const bin = atob(url.slice(coma + 1));
      const b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      return b;
    } catch { return null; }
  }
  function viewpoint(it) {
    const [pe, pn, pz] = it.cam.pos, [oe, on, oz] = it.cam.obj;
    const d = [oe - pe, on - pn, oz - pz], l = Math.hypot(...d) || 1;
    return xml(`<VisualizationInfo Guid="${esc(it.vpId)}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <PerspectiveCamera>
    <CameraViewPoint><X>${pe.toFixed(3)}</X><Y>${pn.toFixed(3)}</Y><Z>${pz.toFixed(3)}</Z></CameraViewPoint>
    <CameraDirection><X>${(d[0] / l).toFixed(6)}</X><Y>${(d[1] / l).toFixed(6)}</Y><Z>${(d[2] / l).toFixed(6)}</Z></CameraDirection>
    <CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector>
    <FieldOfView>${(it.cam.fov || 50).toFixed(1)}</FieldOfView>
  </PerspectiveCamera>
</VisualizationInfo>`);
  }
  function markup(it, conFoto) {
    const desc = `${it.descripcion || ''}\n\nPK ${fmtPk(it.pk)} · elemento: ${it.elemento.nombre} (${it.elemento.capa || 'sin capa'}; origen del dato: ${it.elemento.origen}).\n`
      + `Punto: UTM 30N ETRS89 E ${it.E.toFixed(2)} N ${it.N.toFixed(2)} cota ${it.Z.toFixed(2)} m.\nEnlace: ${it.enlace}`;
    const estado = { Abierta: 'Open', 'En curso': 'InProgress', Cerrada: 'Closed' }[it.estado] || 'Open';
    const snap = conFoto ? '<Snapshot>snapshot.jpg</Snapshot>' : '';
    return xml(`<Markup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <Header/>
  <Topic Guid="${esc(it.id)}" TopicType="Issue" TopicStatus="${esc(estado)}">
    <Title>${esc(it.titulo || 'Incidencia')}</Title>
    <Priority>${esc(it.prioridad)}</Priority>
    <CreationDate>${esc(it.fecha)}</CreationDate>
    <CreationAuthor>VISOR3D</CreationAuthor>
    <Description>${esc(desc)}</Description>
  </Topic>
  <Viewpoints Guid="${esc(it.vpId)}"><Viewpoint>viewpoint.bcfv</Viewpoint>${snap}</Viewpoints>
</Markup>`);
  }
  function descargar(bytesOTexto, nombre, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytesOTexto], { type: tipo }));
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function exportarBcf() {
    const ficheros = [{ nombre: 'bcf.version', datos: aBytes(xml('<Version VersionId="2.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><DetailedVersion>2.1</DetailedVersion></Version>')) }];
    for (const it of lista) {
      it.vpId = it.vpId || uuid();
      const fotoBytes = bytesDeDataUrl(it.foto);
      ficheros.push({ nombre: `${it.id}/markup.bcf`, datos: aBytes(markup(it, Boolean(fotoBytes))) }, { nombre: `${it.id}/viewpoint.bcfv`, datos: aBytes(viewpoint(it)) });
      if (fotoBytes) ficheros.push({ nombre: `${it.id}/snapshot.jpg`, datos: fotoBytes });
    }
    guardar();
    descargar(crearZip(ficheros), `visor3d-incidencias-${new Date().toISOString().slice(0, 10)}.bcfzip`, 'application/octet-stream');
  }

  tarjeta.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const id = b.closest('li')?.dataset.id, it = lista.find((x) => x.id === id);
    switch (b.dataset.i) {
      case 'cerrar': activar(false); break;
      case 'cancelar': borrador = null; pintar(); break;
      case 'guardar': {
        if (!borrador) break;
        const nuevo = {
          ...borrador,
          titulo: tarjeta.querySelector('[data-i=titulo]').value.trim() || 'Incidencia',
          descripcion: tarjeta.querySelector('[data-i=desc]').value.trim(),
          prioridad: PRIORIDADES.includes(tarjeta.querySelector('[data-i=prio]').value) ? tarjeta.querySelector('[data-i=prio]').value : 'Normal',
        };
        lista.push(nuevo);
        let ok = guardar(), sinFoto = false;
        if (!ok && nuevo.foto) {
          nuevo.foto = '';
          ok = guardar();
          sinFoto = ok;
        }
        if (!ok) {
          lista.pop();
          const msg = 'No se pudo guardar en el navegador (almacenamiento lleno o bloqueado): exporta y borra incidencias antiguas.';
          const elErr = tarjeta.querySelector('[data-i=error]');
          if (elErr) { elErr.textContent = msg; elErr.hidden = false; }
          anunciar(msg);
          break;
        }
        borrador = null;
        anunciar(sinFoto ? 'Incidencia guardada sin miniatura por límite de almacenamiento.' : 'Incidencia guardada.');
        pintar(); colocar(); break;
      }
      case 'ir': if (it) irAVista(it); break;
      case 'borrar': if (it) {
        lista = lista.filter((x) => x !== it);
        const p = pines.get(it.id);
        if (p) { p.malla.remove(p.etq); p.el.remove(); grupo.remove(p.malla); pines.delete(it.id); }
        guardar(); pintar();
      } break;
      case 'bcf': exportarBcf(); break;
      case 'json': descargar(JSON.stringify(lista.map(({ foto: _f, ...r }) => r), null, 2), `visor3d-incidencias-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); break;
      default:
    }
  });
  tarjeta.addEventListener('change', (e) => {
    if (e.target.dataset.i !== 'estado') return;
    const it = lista.find((x) => x.id === e.target.closest('li')?.dataset.id);
    if (it) { it.estado = e.target.value; guardar(); }
  });
  tarjeta.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (borrador) { borrador = null; pintar(); } else activar(false); } });

  function activar(on) {
    activa = typeof on === 'boolean' ? on : !activa;
    tarjeta.hidden = !activa;
    document.body.classList.toggle('anotando', activa);
    borrador = null;
    if (activa) { pintar(); anunciar('Incidencias: pulsa un punto de la escena.'); }
    colocar();
    if (alCambiar) alCambiar(activa);
    return activa;
  }
  return {
    get activa() { return activa; },
    get anotando() { return activa && !borrador; },
    activar, nuevaEn,
    actualizar() { if (activa && lista.length) colocar(); },
    get total() { return lista.length; },
  };
}
