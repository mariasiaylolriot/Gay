// Fotos con licencia libre de Wikimedia Commons para el catálogo.
//
//   node tools/fotos-commons.mjs buscar > candidatas.json
//     Busca en Commons fotos para los sitios que aún no tienen. Revísalas a mano:
//     la búsqueda devuelve cosas que no son del sitio.
//   node tools/fotos-commons.mjs aplicar tools/fotos-elegidas.json
//     Guarda en catalogo.json la foto, el autor y la licencia de cada archivo
//     elegido ({"catalogKey": "File:Nombre.jpg"}).
import { readFileSync, writeFileSync } from 'node:fs';

const API = 'https://commons.wikimedia.org/w/api.php';
const CABECERAS = { 'User-Agent': 'pasaporte-fotos/1.0 (script de un solo uso)' };
const RUTA_CATALOGO = new URL('../catalogo.json', import.meta.url);
// Solo licencias que permiten publicar citando al autor.
const LICENCIA_LIBRE = /^(cc0|cc[- ]by(-sa)?[- ]\d|public domain|pd)/i;
const ANCHO = 500; // Commons redondea a tamaños fijos; 500 basta para una tarjeta

const esperar = ms => new Promise(r => setTimeout(r, ms));
const PAUSA_MS = 1500; // Commons limita a los clientes sin cuenta: una consulta cada poco
const REINTENTOS = 4;

async function commons(params) {
  const url = API + '?' + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });
  for (let intento = 0; intento <= REINTENTOS; intento++) {
    await esperar(PAUSA_MS);
    const r = await fetch(url, { headers: CABECERAS });
    if (r.ok) return r.json();
    if (r.status !== 429 || intento === REINTENTOS) throw new Error(`Commons respondió ${r.status} para ${url}`);
    await esperar((Number(r.headers.get('retry-after')) || 10 * (intento + 1)) * 1000);
  }
}

const sinHtml = t => String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// Las fotos de Flickr traen como autor la URL del perfil: nos quedamos con el usuario.
const autor = t => sinHtml(t).replace(/^https?:\/\/(www\.)?flickr\.com\/photos\/([^/]+)\/?$/, '$2 (Flickr)');

function datosFoto(pagina) {
  const info = pagina.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  const licencia = meta.LicenseShortName?.value || '';
  if (!info || !LICENCIA_LIBRE.test(licencia)) return null;
  return {
    archivo: pagina.title,
    foto: info.thumburl || info.url,
    fotoAutor: autor(meta.Artist?.value) || 'Autor desconocido',
    fotoLicencia: licencia,
    fotoFuente: info.descriptionurl,
  };
}

const PROPS = { prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: String(ANCHO) };

async function buscar() {
  const catalogo = JSON.parse(readFileSync(RUTA_CATALOGO, 'utf8'));
  const salida = {};
  for (const p of catalogo.filter(p => !p.foto)) {
    const j = await commons({
      action: 'query', generator: 'search', gsrnamespace: '6', gsrlimit: '6',
      gsrsearch: `"${p.name}" ${p.locality}`, ...PROPS,
    });
    const fotos = (j.query?.pages || []).map(datosFoto).filter(Boolean);
    if (fotos.length) salida[p.catalogKey] = { sitio: `${p.name} (${p.locality})`, fotos };
  }
  console.log(JSON.stringify(salida, null, 1));
}

async function aplicar(rutaElegidas) {
  const elegidas = JSON.parse(readFileSync(rutaElegidas, 'utf8'));
  const catalogo = JSON.parse(readFileSync(RUTA_CATALOGO, 'utf8'));
  const j = await commons({ action: 'query', titles: Object.values(elegidas).join('|'), ...PROPS });
  const porTitulo = new Map((j.query?.pages || []).map(pg => [pg.title, datosFoto(pg)]));
  const nuevo = catalogo.map(p => {
    const titulo = elegidas[p.catalogKey];
    if (!titulo) return p;
    const d = porTitulo.get(titulo);
    if (!d) throw new Error(`${p.catalogKey}: "${titulo}" no existe en Commons o su licencia no es libre`);
    const { archivo, ...campos } = d;
    return { ...p, ...campos };
  });
  writeFileSync(RUTA_CATALOGO, JSON.stringify(nuevo, null, 1) + '\n');
  console.error(`Fotos guardadas: ${Object.keys(elegidas).length}`);
}

const [modo, arg] = process.argv.slice(2);
if (modo === 'buscar') await buscar();
else if (modo === 'aplicar' && arg) await aplicar(arg);
else { console.error('Uso: node tools/fotos-commons.mjs buscar | aplicar <elegidas.json>'); process.exit(1); }
