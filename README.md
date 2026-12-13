# Pasaporte de bares y restaurantes

Pasaporte visual de la crew: 105 bares, restaurantes y orxateries de
Catarroja, Valencia y Alboraya. Cada amiga entra con su nombre, su color
y el código secreto del grupo (sin cuentas ni contraseñas) y todas ven
y ponen los mismos sellos.

- `index.html` — toda la app, HTML/CSS/JS sin dependencias.
- `catalogo.json` — los sitios (nombre, tipo, pueblo, dirección, nota).
- `config.js` — la configuración de Firestore (proyecto Etome, `etome-3b4b6`),
  sin la apiKey: la pone el workflow al publicar.
- `firestore.rules` — quién puede leer y escribir los sellos.

## Editar entre todas
1. Una de vosotras crea el repo en GitHub y sube esta carpeta.
2. En el repo: Settings → Collaborators → Add people, y añade a las
   demás por su usuario de GitHub. Desde entonces cualquiera puede
   editar el código y subir cambios sin pasar por nadie.
3. Para que la web se actualice sola con cada cambio, la dueña del repo:
   - Settings → Secrets and variables → Actions → New repository secret:
     `FIREBASE_API_KEY` con la apiKey de Firebase (consola de Firebase →
     Configuración del proyecto → Tus apps → Pasaporte).
   - Settings → Pages → Source: **GitHub Actions**.
   Desde entonces `.github/workflows/pages.yml` publica cada push a `main`
   con la clave metida en `config.js`. La clave acaba igualmente en la web
   (el navegador la necesita): está limitada en Google Cloud a
   `mariasiaylolriot.github.io` y `localhost:8000`, y solo a Firestore.
4. Para probar en local: `python3 -m http.server` en esta carpeta y
   abrir http://localhost:8000
   (en modo local salvo que pongas la apiKey en `config.js`; no la subas)

## Tests
Cada push y cada pull request los pasa solos (pestaña Actions de GitHub):
- `npm test` revisa `catalogo.json`: JSON válido, claves únicas y tipo y
  pueblo con su filtro en la página.
- `npm run test:e2e` abre la página con Playwright en modo local (no toca
  los sellos compartidos) y prueba entrar, sellar, quitar el sello y filtrar.

En local, una vez: `npm install` y `npx playwright install chromium`.

## Sellos compartidos (Firestore)
Cada grupo es un documento `grupos/{hash}`, donde el hash sale del código
del grupo. Las reglas dejan leer y escribir un grupo a quien sabe su código,
pero nadie puede listar los grupos, borrarlos ni quitar miembros.
Para cambiar las reglas: edita `firestore.rules` y
`npx firebase-tools deploy --only firestore:rules`.

Ojo: quien tenga el enlace y el código de grupo puede sellar y quitar sellos
de ese grupo. Solo nombres de pila, colores y sellos, nada personal.
