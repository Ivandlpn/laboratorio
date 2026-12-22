/* Etiquetas de los visores 3D sin amontonarse: vistas de lejos (o a ras de vía) las de PK caen unas encima de otras y no se
   lee ninguna. Tras pintar cada fotograma se recorren de la más cercana a la más lejana y se esconden las que pisarían a otra
   ya colocada. Se usa `visibility` porque CSS2DRenderer escribe `display` en cada fotograma.
   Uso: Etiquetas3D.despejar(renderEtq.domElement), después de renderEtq.render(). */
(function () {
  const AIRE = 4;
  let ultima = 0, pendiente = 0;
  /** De una lista de cajas {x, y, w, h} ordenada por prioridad, cuáles se quedan (true) y cuáles se esconden. */
  function elegir(cajas) {
    const puestas = [];
    return cajas.map((c) => {
      const libre = !puestas.some((p) => c.x < p.x + p.w + AIRE && p.x < c.x + c.w + AIRE && c.y < p.y + p.h + AIRE && p.y < c.y + c.h + AIRE);
      if (libre) puestas.push(c);
      return libre;
    });
  }
  window.Etiquetas3D = {
    elegir,
    despejar(raiz) {
      const ahora = performance.now();
      // Como mucho unas once veces por segundo; la última siempre se hace, que con la escena quieta no hay más fotogramas.
      if (ahora - ultima < 90) {
        if (!pendiente) pendiente = setTimeout(() => { pendiente = 0; ultima = 0; this.despejar(raiz); }, 100);
        return;
      }
      ultima = ahora;
      // CSS2DRenderer da más z-index a la más cercana.
      const vistas = [...raiz.querySelectorAll('.etq')].filter((e) => e.offsetWidth).sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex));
      const quedan = elegir(vistas.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }));
      vistas.forEach((e, i) => { e.style.visibility = quedan[i] ? '' : 'hidden'; });
    },
  };
})();
