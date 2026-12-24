# Pasaporte de bares y restaurantes

**Web:** https://mariasiaylolriot.github.io/Gay/

Pasaporte visual de la crew: 135 bares, restaurantes y orxateries de
Catarroja, Valencia, Alboraya y Massanassa. Cada amiga entra con su nombre, su color
y el código secreto del grupo (sin cuentas ni contraseñas) y todas ven
y ponen los mismos sellos.

- `index.html` — toda la app, HTML/CSS/JS sin dependencias, salvo Leaflet, que
  se descarga de unpkg solo al abrir el mapa (fondo de OpenStreetMap).
- `catalogo.json` — los sitios (nombre, tipo, pueblo, dirección, nota, precio, vegano asegurado o sin confirmar y enlace a la ficha de Google).
  `lat` y `lng` ponen el sitio en el mapa; sin ellos sale nombrado debajo, y
  `ubicacionAprox: true` avisa de que el punto no es exacto. Las coordenadas
  salen de CartoCiudad (© Instituto Geográfico Nacional) y OpenStreetMap.
- `config.js` — la configuración de Firestore (proyecto Etome, `etome-3b4b6`).
  La apiKey es pública a propósito y está limitada en Google Cloud a
  Firestore y a `mariasiaylolriot.github.io`/`localhost:8000`.
- `fonts/` — Young Serif, la letra de los títulos (licencia libre OFL, incluida).
- `img/roseta.svg` — el dibujo de fondo de la cabecera y las tarjetas. El color de
  cada tarjeta depende del tipo de cocina (`TONOS` en `index.html`).
- `firestore.rules` — quién puede leer y escribir los sellos.

## Editar entre todas
1. Una de vosotras crea el repo en GitHub y sube esta carpeta.
2. En el repo: Settings → Collaborators → Add people, y añade a las
   demás por su usuario de GitHub. Desde entonces cualquiera puede
   editar el código y subir cambios sin pasar por nadie.
3. Para que la web se actualice sola con cada cambio: Settings →
   Pages → Deploy from a branch → `main` / `(root)`. GitHub Pages
   publica el enlace y cada push lo actualiza en un minuto.
4. Para probar en local: `python3 -m http.server` en esta carpeta y
   abrir http://localhost:8000

## Tests
Cada push y cada pull request los pasa solos (pestaña Actions de GitHub):
- `pnpm test` revisa `catalogo.json`: JSON válido, claves únicas y tipo y
  pueblo con su filtro en la página.
- `pnpm run test:reglas` prueba `firestore.rules` en el emulador de Firebase
  (necesita Java 25 o posterior): leer por hash, no listar, no borrar, no quitar miembros…
  Nunca toca la base real.
- `pnpm run test:e2e` abre la página con Playwright en modo local (no toca
  los sellos compartidos) y prueba entrar, sellar, quitar el sello y filtrar.

En local, una vez: instalar pnpm (`npm install -g pnpm`), luego `pnpm install`
y `pnpm exec playwright install chromium`. pnpm no ejecuta scripts de
instalación de las dependencias salvo los permitidos en `pnpm-workspace.yaml`
(ahora ninguno).

## Sellos compartidos (Firestore)
Cada grupo es un documento `grupos/{hash}`, donde el hash sale del código
del grupo. Las reglas dejan leer y escribir un grupo a quien sabe su código,
pero nadie puede listar los grupos, borrarlos ni quitar miembros.
Para cambiar las reglas: edita `firestore.rules` y
`pnpm exec firebase deploy --only firestore:rules`.

Ojo: quien tenga el enlace y el código de grupo puede sellar y quitar sellos
de ese grupo. Solo nombres de pila, colores y sellos, nada personal.
