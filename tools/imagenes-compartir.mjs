// Genera las imágenes que no pueden ser SVG: la vista previa al compartir el
// enlace (WhatsApp y Telegram no leen SVG) y el icono de "añadir a inicio" del iPhone.
//
//   node tools/imagenes-compartir.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const icono = readFileSync(new URL('../img/icono.svg', import.meta.url), 'utf8');

const vistaPrevia = `<body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;gap:64px;padding:0 90px;box-sizing:border-box;
  background:linear-gradient(160deg,#5e1420,#7a1f2b);color:#f7efe0;font-family:Georgia,'Times New Roman',serif;border-bottom:14px double #c9a24b">
  <div style="width:300px;height:300px;flex:none">${icono.replace('<svg ', '<svg width="300" height="300" ')}</div>
  <div>
    <div style="font-size:76px;font-weight:bold;line-height:1.05">Pasaporte de bares y restaurantes</div>
    <div style="font-size:36px;font-style:italic;margin-top:24px;opacity:.9">Catarroja · Valencia · Alboraya · Massanassa · La Yesa</div>
    <div style="font-size:32px;margin-top:28px;color:#c9a24b">A sellar, amiguis</div>
  </div>
</body>`;

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage();
  await pagina.setViewportSize({ width: 1200, height: 630 });
  await pagina.setContent(vistaPrevia);
  await pagina.screenshot({ path: fileURLToPath(new URL('../img/compartir.png', import.meta.url)) });

  await pagina.setViewportSize({ width: 180, height: 180 });
  await pagina.setContent(`<body style="margin:0;background:#5e1420">${icono.replace('<svg ', '<svg width="180" height="180" ')}</body>`);
  await pagina.screenshot({ path: fileURLToPath(new URL('../img/icono-180.png', import.meta.url)) });
} finally {
  await navegador.close();
}
