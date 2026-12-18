// Titulares ferroviarios de la zona para la portada del Portal. Lee Google Noticias y guarda un JSON pequeno:
//
//   node scripts/noticias.mjs <salida.json>
//
// Lo lanza `npm run build:publico` (deja `dist/datos/noticias.json`) y, cada manana, una tarea de GitHub del repositorio del
// laboratorio, que lleva una copia de este fichero sin cambios. Por eso no importa nada del proyecto. Solo guarda titular, medio,
// fecha y enlace. Si no consigue ningun titular no escribe nada: se queda el fichero anterior y la portada dice de cuando es.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Ferrocarril en la zona de la base y del corredor, de la ultima semana; y lo ultimo de Adif y de Ineco. */
const BUSQUEDAS = [
  '(Adif OR Renfe OR "alta velocidad" OR ferroviario OR AVE OR Avlo OR Iryo OR Ouigo) (Alicante OR Elche OR Villena OR Monforte OR Albacete OR Murcia OR "Comunitat Valenciana") when:7d',
  '("corredor mediterráneo" OR "LAV Madrid-Levante" OR "línea de alta velocidad" Levante) when:7d',
  'Adif when:3d',
  'Ineco when:30d',
];
const MAXIMO = 15;
/** Cuantos titulares, como mucho, de cada tema: asi ninguno se come la lista. */
const CUPO = { ineco: 5, adif: 6, zona: 6 };

/** El tema de un titular: Ineco y Adif si los nombra; si no, ferrocarril de la zona. */
export const temaDe = (titulo) => (/\bineco\b/i.test(titulo) ? 'ineco' : /\badif\b/i.test(titulo) ? 'adif' : 'zona');
const PLAZO_MS = 20_000;
/** Lo que la guardia de publicacion no deja pasar: por si un titular trae una direccion o un correo. */
const NO_PUBLICABLE = /https?:|@|intra[n]et|share[p]oint/i;

/** Que el titular hable de ferrocarril: la busqueda de Google tambien trae noticias que solo nombran la ciudad. */
const FERROVIARIO = /\b(tren(es)?|ferrov\w*|ferrocarril\w*|adif|renfe|ave|avlo|alvia|iryo|ouigo|euromed|cercan[ií]as|rodalies|alta velocidad|estaci[oó]n(es)?|v[ií]as?|corredor mediterr[aá]neo|ertms|tranv[ií]a|metro|soterramiento|paso(s)? a nivel|maquinistas?|catenaria|mercanc[ií]as|apeadero|and[eé]n|viajeros)\b/i;

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const texto = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTIDADES[e] ?? m)))
    .replace(/\s+/g, ' ')
    .trim();
const campo = (item, nombre) => texto(item.match(new RegExp(`<${nombre}[^>]*>([\\s\\S]*?)</${nombre}>`))?.[1]);

/** Titulares de un RSS de Google Noticias, sin el « - Medio» del final. */
export function leerRss(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const medio = campo(item, 'source');
    let titulo = campo(item, 'title');
    if (medio && titulo.endsWith(` - ${medio}`)) titulo = titulo.slice(0, -(medio.length + 3)).trim();
    const enlace = campo(item, 'link');
    const fecha = Date.parse(campo(item, 'pubDate'));
    if (!titulo || !/^https:\/\//.test(enlace) || !Number.isFinite(fecha)) return [];
    return [{ titulo, medio: medio || 'Google Noticias', enlace, fecha: new Date(fecha).toISOString() }];
  });
}

const clave = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 60);

/** Las mas recientes primero, con su tema, sin repetidas, con un cupo por tema y sin nada que la guardia no deje publicar. */
export function seleccionar(listas, maximo = MAXIMO) {
  const vistas = new Set();
  const cuenta = { ineco: 0, adif: 0, zona: 0 };
  return listas
    .flat()
    .map((n) => ({ ...n, tema: temaDe(n.titulo) }))
    .filter((n) => (n.tema !== 'zona' || FERROVIARIO.test(n.titulo)) && !NO_PUBLICABLE.test(`${n.titulo} ${n.medio}`))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .filter((n) => {
      const k = clave(n.titulo);
      if (vistas.has(k) || cuenta[n.tema] >= CUPO[n.tema]) return false;
      vistas.add(k);
      cuenta[n.tema] += 1;
      return true;
    })
    .slice(0, maximo);
}

async function pedir(busqueda) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(busqueda)}&hl=es&gl=ES&ceid=ES:es`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(PLAZO_MS), headers: { 'User-Agent': 'Mozilla/5.0 (portada del visor)' } });
    return r.ok ? leerRss(await r.text()) : [];
  } catch {
    return [];
  }
}

export async function noticias() {
  return seleccionar(await Promise.all(BUSQUEDAS.map(pedir)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const salida = process.argv[2];
  if (!salida) {
    console.error('Uso: node scripts/noticias.mjs <salida.json>');
    process.exit(1);
  }
  const lista = await noticias();
  if (lista.length === 0) console.warn('AVISO: Google Noticias no ha devuelto titulares; se conserva lo anterior.');
  else {
    writeFileSync(salida, `${JSON.stringify({ actualizado: new Date().toISOString(), noticias: lista }, null, 2)}\n`);
    console.log(`Noticias: ${lista.length} titulares en ${salida}.`);
  }
}
