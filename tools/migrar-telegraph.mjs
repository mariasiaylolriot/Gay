// Uso único: copia los grupos de la página de Telegraph a Firestore.
//   node tools/migrar-telegraph.mjs <projectId> <apiKey> <telegraphPath>
// Telegraph: {grupos:{hash:{m:[[nombre,color]], s:{sitio:[índice]}}}}
// Firestore: grupos/{hash} = {m:{nombre en minúsculas:{n,c}}, s:{sitio:[nombre en minúsculas]}}
const [projectId, apiKey, path] = process.argv.slice(2);
if (!projectId || !apiKey || !path) throw new Error('Uso: node tools/migrar-telegraph.mjs <projectId> <apiKey> <telegraphPath>');

const j = await (await fetch(`https://api.telegra.ph/getPage/${path}?return_content=true`)).json();
if (!j.ok) throw new Error('Telegraph: ' + j.error);
const { grupos } = JSON.parse(j.result.content[0].children[0]);

function convertir(g) {
  const clave = n => n.trim().toLowerCase();
  const m = Object.fromEntries(g.m.map(([n, c]) => [clave(n), { n, c }]));
  const s = Object.fromEntries(Object.entries(g.s)
    .map(([sitio, idxs]) => [sitio, [...new Set(idxs.filter(i => g.m[i]).map(i => clave(g.m[i][0])))]])
    .filter(([, l]) => l.length));
  return { m, s };
}

// Valores con tipo de la API REST de Firestore.
const valor = v => Array.isArray(v) ? { arrayValue: { values: v.map(valor) } }
  : typeof v === 'object' ? { mapValue: { fields: campos(v) } }
  : { stringValue: String(v) };
const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)]));

for (const [hash, g] of Object.entries(grupos)) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/grupos/${hash}?key=${apiKey}`; // las reglas no dejan quitar miembros que ya estén
  const r = await fetch(url, { method: 'PATCH', body: JSON.stringify({ fields: campos(convertir(g)) }) });
  console.log(hash.slice(0, 6), r.ok ? 'migrado' : `falló (${r.status}) ${await r.text()}`);
}
