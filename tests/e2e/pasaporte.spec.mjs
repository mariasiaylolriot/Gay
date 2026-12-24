// Prueba de humo en modo local: sirve los archivos del repo desde disco y
// cambia config.js por uno vacío, así nunca escribe en el almacén compartido.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const CATALOGO = JSON.parse(readFileSync(new URL('../../catalogo.json', import.meta.url), 'utf8'));
const TOTAL = CATALOGO.length;
const SITIO = 'http://pasaporte.test/';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin + '/' !== SITIO) return route.abort(); // nada de red real (Telegraph incluido)
    if (url.pathname === '/config.js') return route.fulfill({ contentType: 'text/javascript', body: 'window.PASAPORTE_CONFIG={};' });
    const archivo = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    return route.fulfill({ path: RAIZ + archivo });
  });
  await page.goto(SITIO);
});

async function entrar(page, nombre = 'Maria') {
  await page.getByLabel('Tu nombre').fill(nombre);
  await page.getByLabel('Código del grupo').fill('crew-test');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('#dlgYo')).not.toBeVisible();
}

test('carga el catálogo en modo local', async ({ page }) => {
  await expect(page.locator('#cuenta')).toHaveText(`0/${TOTAL}`);
  await expect(page.locator('.card')).toHaveCount(TOTAL);
  await expect(page.locator('#aviso')).toContainText('Modo local');
});

test('el aviso de modo local sigue tras entrar', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('#aviso')).toContainText('Modo local');
});

test('no deja guardar sin nombre ni código', async ({ page }) => {
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('#dlgYo')).toBeVisible();
});

test('sellar y quitar el sello', async ({ page }) => {
  await entrar(page);
  const tarjeta = page.locator('#sitio-la-espabila');
  await tarjeta.getByRole('button', { name: 'Sellar' }).click();
  await expect(page.locator('#cuenta')).toHaveText(`1/${TOTAL}`);
  await expect(tarjeta.locator('.sello')).toContainText('Maria');

  await tarjeta.getByRole('button', { name: 'Quitar mi sello' }).click();
  await expect(page.locator('#cuenta')).toHaveText(`0/${TOTAL}`);
});

test('el sello sigue siendo tuyo aunque cambies las mayúsculas del nombre', async ({ page }) => {
  await entrar(page, 'Maria');
  await page.locator('#sitio-la-espabila').getByRole('button', { name: 'Sellar' }).click();
  await page.getByRole('button', { name: 'Soy…' }).click();
  await entrar(page, 'maria');
  await expect(page.locator('#sitio-la-espabila').getByRole('button', { name: 'Quitar mi sello' })).toBeVisible();
});

test('filtros y buscador', async ({ page }) => {
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: /Filtros/ }).click();
  await page.locator('[data-f="locality"] .chip[data-v="Alboraya"]').click();
  await expect(page.locator('.card')).toHaveCount(CATALOGO.filter(p => p.locality === 'Alboraya').length);
  await page.locator('#busca').fill('zzz-no-existe');
  await expect(page.getByText('Ningún sitio con esos filtros.')).toBeVisible();
});

test('un color malicioso del almacén no llega al CSS', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('pasaporte-sellos-local', JSON.stringify([
    { group_code: 'crew-test', place_key: 'casa-baina', member_name: 'X', member_color: 'red;background:url(//evil)' },
  ])));
  await entrar(page);
  await expect(page.locator('#sitio-casa-baina .sello')).toHaveAttribute('style', 'color:#7a1f2b');
});

const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('muestra la foto de Commons con su crédito', async ({ page }) => {
  await page.route(/wikimedia\.org/, route => route.fulfill({ contentType: 'image/png', body: PNG_1PX }));
  await page.reload();
  const foto = page.locator('#sitio-casa-baina .foto');
  await expect(foto.locator('img')).toHaveAttribute('alt', 'Foto de Casa Baina');
  await expect(foto.locator('.credito')).toContainText('CC BY-SA');
});

test('si la foto no carga, quedan las iniciales sin crédito', async ({ page }) => {
  // En beforeEach toda petición fuera del sitio se aborta, así que la foto falla.
  const foto = page.locator('#sitio-casa-baina .foto');
  await expect(foto.locator('img')).toHaveCount(0);
  await expect(foto.locator('.credito')).toHaveCount(0);
  await expect(foto).toHaveText('CB');
});

test('el buscador sigue a mano al bajar por la lista', async ({ page }) => {
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.locator('.card').nth(40).scrollIntoViewIfNeeded();
  await expect(page.locator('#busca')).toBeInViewport();
});

test('el icono y la imagen al compartir existen', async ({ page }) => {
  for (const sel of ['link[rel=icon]', 'link[rel=apple-touch-icon]', 'meta[property="og:image"]']) {
    const url = await page.locator(sel).getAttribute(sel.startsWith('meta') ? 'content' : 'href');
    const ruta = new URL(url, SITIO).pathname.replace(/^\/(Gay\/)?/, ''); // og:image es absoluta, apunta a GitHub Pages
    expect(existsSync(RAIZ + ruta), sel + ' -> ' + ruta).toBe(true);
  }
});

test('los filtros se usan con el teclado', async ({ page }) => {
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: /Filtros/ }).click();
  const alboraya = page.locator('[data-f="locality"]').getByRole('button', { name: 'Alboraya' });
  await alboraya.focus();
  await page.keyboard.press('Enter');
  await expect(alboraya).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-f="locality"]').getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.card')).toHaveCount(CATALOGO.filter(p => p.locality === 'Alboraya').length);
});

test('el crédito de la foto se puede pulsar con el dedo', async ({ page }) => {
  await page.route(/wikimedia\.org/, route => route.fulfill({ contentType: 'image/png', body: PNG_1PX }));
  await page.reload();
  const caja = await page.locator('#sitio-casa-baina .credito').boundingBox();
  expect(caja.height).toBeGreaterThanOrEqual(30);
});

// Leaflet sale de node_modules, así también se comprueba su integrity.
async function servirLeaflet(page) {
  await page.route('https://unpkg.com/leaflet@1.9.4/**', route => route.fulfill({
    path: RAIZ + 'node_modules/leaflet/' + new URL(route.request().url()).pathname.split('/').slice(2).join('/'),
    headers: { 'access-control-allow-origin': '*' },
  }));
}

test('el mapa enseña los sitios filtrados y lleva a la tarjeta', async ({ page }) => {
  await servirLeaflet(page);
  await entrar(page);
  await page.locator('#sitio-la-espabila').getByRole('button', { name: 'Sellar' }).click();
  await page.getByRole('button', { name: 'Mapa' }).click();
  const pines = page.locator('#mapa .leaflet-marker-icon');
  await expect(pines).toHaveCount(CATALOGO.filter(p => p.lat).length);
  await expect(page.locator('#mapa .leaflet-marker-icon.sellado')).toHaveCount(1);
  const punto = await pines.first().locator('i').boundingBox();
  expect(Math.round(punto.width)).toBe(Math.round(punto.height)); // redondo, no aplastado
  await expect(page.locator('#grid')).not.toBeVisible();
  await expect(page.locator('#aviso')).toContainText('Modo local');

  await page.getByRole('button', { name: /Filtros/ }).click();
  await page.locator('[data-f="locality"] [data-v="Alboraya"]').click();
  await expect(pines).toHaveCount(CATALOGO.filter(p => p.lat && p.locality === 'Alboraya').length);
  await page.getByRole('button', { name: /Filtros/ }).click();

  await page.getByLabel('Buscar sitio').fill('Panach');
  await expect(pines).toHaveCount(1);
  await pines.click();
  await page.getByRole('button', { name: 'Ver tarjeta' }).click();
  await expect(page.locator('#sitio-panach')).toBeInViewport();
  await expect(page.locator('#mapa')).not.toBeVisible();
});

test('si el mapa no carga avisa, y se puede reintentar', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Mapa' }).click(); // la red está cortada en beforeEach
  await expect(page.locator('#aviso')).toContainText('No se pudo cargar el mapa');
  await expect(page.locator('#grid')).toBeVisible();
  await servirLeaflet(page);
  await page.getByRole('button', { name: 'Mapa' }).click();
  await expect(page.locator('#mapa .leaflet-marker-icon').first()).toBeVisible();
  await expect(page.locator('#aviso')).not.toBeVisible();
});

test('los botones de la tarjeta no se parten en dos líneas', async ({ page }) => {
  await entrar(page);
  await page.locator('#sitio-la-espabila').getByRole('button', { name: 'Sellar' }).click(); // "Quitar mi sello", el texto más largo
  await expect(page.locator('#sitio-la-espabila').getByRole('button', { name: 'Quitar mi sello' })).toBeVisible();
  for (const width of [1280, 1000, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    const mal = await page.locator('.acciones').evaluateAll(filas => filas.filter(f =>
      f.scrollWidth > f.clientWidth || [...f.children].some(b => b.getBoundingClientRect().height > 50)).length);
    expect(mal, `a ${width}px`).toBe(0);
  }
});

test('«Ver tarjeta» funciona aunque un filtro oculte ese sitio', async ({ page }) => {
  await entrar(page);
  const enlace = page.locator('.reco-item a').first();
  const clave = await enlace.getAttribute('data-ver');
  const { locality } = CATALOGO.find(p => p.catalogKey === clave);
  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.locator(`[data-f="locality"] [data-v="${locality === 'Alboraya' ? 'Valencia' : 'Alboraya'}"]`).click();
  await expect(page.locator('#btnFiltros')).toHaveText('Filtros (1)');
  await expect(page.locator('#sitio-' + clave)).toHaveCount(0);
  await enlace.click();
  await expect(page.locator('#sitio-' + clave)).toBeInViewport();
  await expect(page.locator('#btnFiltros')).toHaveText('Filtros');
});

test('sin resultados se pueden quitar los filtros', async ({ page }) => {
  await entrar(page);
  await page.locator('#busca').fill('zzz-no-existe');
  await page.getByRole('button', { name: 'Quitar filtros' }).click();
  await expect(page.locator('.card')).toHaveCount(TOTAL);
  await expect(page.locator('#busca')).toBeFocused();
});

test('al sellar, el foco sigue en el botón', async ({ page }) => {
  await entrar(page);
  const boton = page.locator('#sitio-la-espabila [data-sellar]');
  await boton.press('Enter');
  await expect(boton).toHaveText('Quitar mi sello');
  await expect(boton).toBeFocused();
});

// Con lector de pantalla se oyen sueltos: 135 "Sellar" iguales no dirían de qué sitio son.
test('cada botón y enlace de tarjeta dice de qué sitio es', async ({ page }) => {
  await entrar(page);
  const nombres = await page.locator('.acciones > *, .reco-item a').evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
  expect(nombres).toContain('Sellar La Espabilà');
  expect(nombres).toContain('Ficha Google de La Espabilà');
  expect(new Set(nombres).size).toBe(nombres.length);
});
