// Revisa catalogo.json: lo que más se rompe al editarlo entre varias.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const catalogo = JSON.parse(leer('catalogo.json'));
const html = leer('index.html');

// Valores de los chips de filtro de index.html, para que todo sitio sea filtrable.
function chips(grupo) {
  const bloque = html.match(new RegExp(`data-f="${grupo}">([\\s\\S]*?)</div>`))[1];
  return [...bloque.matchAll(/data-v="([^"]+)"/g)].map(m => m[1]);
}

test('es una lista no vacía', () => {
  assert.ok(Array.isArray(catalogo) && catalogo.length > 0);
});

test('cada sitio tiene los campos obligatorios', () => {
  for (const p of catalogo) {
    for (const campo of ['catalogKey', 'name', 'kind', 'locality']) {
      assert.ok(typeof p[campo] === 'string' && p[campo].trim(), `${p.catalogKey || p.name}: falta "${campo}"`);
    }
    // La dirección puede ir vacía (la página la omite), pero debe ser texto.
    for (const campo of ['zone', 'address', 'notes']) {
      assert.ok(p[campo] === undefined || typeof p[campo] === 'string', `${p.catalogKey}: "${campo}" no es texto`);
    }
  }
});

test('catalogKey es único y en formato slug', () => {
  const vistos = new Set();
  for (const { catalogKey } of catalogo) {
    assert.match(catalogKey, /^[a-z0-9]+(-[a-z0-9]+)*$/, `clave no válida: ${catalogKey}`);
    assert.ok(!vistos.has(catalogKey), `clave repetida: ${catalogKey}`);
    vistos.add(catalogKey);
  }
});

test('tipo y pueblo existen en los filtros de la página', () => {
  const tipos = chips('kind'), pueblos = chips('locality');
  for (const p of catalogo) {
    assert.ok(tipos.includes(p.kind), `${p.catalogKey}: tipo "${p.kind}" sin chip en index.html`);
    assert.ok(pueblos.includes(p.locality), `${p.catalogKey}: pueblo "${p.locality}" sin chip en index.html`);
  }
});

test('priceLevel es 1, 2, 3 o null', () => {
  for (const p of catalogo) {
    assert.ok([1, 2, 3, null, undefined].includes(p.priceLevel), `${p.catalogKey}: priceLevel ${p.priceLevel}`);
  }
});

// Evita enlaces javascript: u otros esquemas en "Fuente" y en el crédito de la foto.
test('sourceUrl y fotoFuente, si están, son http(s)', () => {
  for (const p of catalogo) for (const campo of ['sourceUrl', 'fotoFuente']) {
    if (p[campo]) assert.match(p[campo], /^https?:\/\/[^\s]+$/, `${p.catalogKey}: ${p[campo]}`);
  }
});

// Fotos: o propias en img/ (que existan) o de Wikimedia Commons con su crédito.
test('cada foto existe o es de Commons con autor y licencia', () => {
  for (const p of catalogo.filter(p => p.foto)) {
    if (p.foto.startsWith('img/')) {
      assert.ok(existsSync(new URL('../' + p.foto, import.meta.url)), `${p.catalogKey}: no existe ${p.foto}`);
      assert.ok(p.fotoAutor, `${p.catalogKey}: falta fotoAutor`);
      continue;
    }
    assert.match(p.foto, /^https:\/\/(upload|thumb)\.wikimedia\.org\//, `${p.catalogKey}: foto de origen no permitido`);
    for (const campo of ['fotoAutor', 'fotoLicencia', 'fotoFuente']) {
      assert.ok(p[campo], `${p.catalogKey}: falta ${campo}`);
    }
  }
});
