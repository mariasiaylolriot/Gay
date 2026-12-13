// Modo online con un Firestore falso (tests/e2e/firestore-falso.js): dos
// pestañas del mismo grupo se ven los sellos en directo, sin tocar la base real.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const SITIO = 'https://pasaporte.test/'; // https: sin él no hay crypto.subtle

test.beforeEach(async ({ context }) => {
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/firebase-app.js'))
      return route.fulfill({ contentType: 'text/javascript', body: 'export const initializeApp = c => c;', headers: { 'access-control-allow-origin': '*' } });
    if (url.pathname.endsWith('/firebase-firestore.js'))
      return route.fulfill({ contentType: 'text/javascript', path: RAIZ + 'tests/e2e/firestore-falso.js', headers: { 'access-control-allow-origin': '*' } });
    if (url.origin + '/' !== SITIO) return route.abort();
    if (url.pathname === '/config.js')
      return route.fulfill({ contentType: 'text/javascript', body: 'window.PASAPORTE_CONFIG={firebase:{apiKey:"falsa",projectId:"demo"}};' });
    return route.fulfill({ path: RAIZ + (url.pathname === '/' ? 'index.html' : url.pathname.slice(1)) });
  });
});

async function entrar(page, nombre) {
  await page.goto(SITIO);
  await page.getByLabel('Tu nombre').fill(nombre);
  await page.getByLabel('Código del grupo').fill('crew-test');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('#dlgYo')).not.toBeVisible();
}

test('dos personas del grupo ven sus sellos en directo', async ({ context }) => {
  const maria = await context.newPage();
  await entrar(maria, 'Maria');
  await expect(maria.locator('#aviso')).toBeHidden();
  await maria.locator('#sitio-la-espabila').getByRole('button', { name: 'Sellar' }).click();

  const lucia = await context.newPage();
  await lucia.goto(SITIO);
  await lucia.getByRole('button', { name: 'Soy…' }).click();
  await lucia.getByLabel('Tu nombre').fill('Lucia');
  await lucia.getByRole('button', { name: 'Guardar' }).click();
  const tarjeta = lucia.locator('#sitio-la-espabila');
  await expect(tarjeta.locator('.sellado-por')).toContainText('Maria');
  await tarjeta.getByRole('button', { name: 'Sellar' }).click();

  // Maria lo ve sin recargar, y su sello sigue (no se pisan).
  await expect(maria.locator('#sitio-la-espabila .sellado-por')).toContainText('Maria, Lucia');
  await expect(maria.locator('#crew')).toContainText('Lucia');

  await maria.locator('#sitio-la-espabila').getByRole('button', { name: 'Quitar mi sello' }).click();
  await expect(tarjeta.locator('.sellado-por')).toHaveText('Sellado por Lucia');
  await expect(lucia.locator('#cuenta')).toHaveText('1/105');
});
