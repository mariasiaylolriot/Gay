# Pasaporte de bares y restaurantes

**Web:** https://mariasiaylolriot.github.io/Gay/

Pasaporte visual de la crew: 135 bares, restaurantes y orxateries de
Catarroja, Valencia, Alboraya, Massanassa y La Yesa. Cada amiga entra con su nombre, su color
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
- `img/` — el icono, la imagen al compartir el enlace y las fotos propias
  (cómo añadir una: `img/LEEME.md`).
- `tools/` — scripts para buscar fotos en Wikimedia Commons y rehacer el icono y
  la imagen de compartir. La web no los usa.

## Editar entre todas
1. Para sumar a alguien, quien administra el repo entra en Settings →
   Collaborators → Add people y pone su usuario de GitHub.
2. Haz los cambios en una rama y abre una pull request: las pruebas corren
   solas y avisan si algo se rompe.
3. Al fusionarla en `main`, GitHub Pages publica la web en un minuto o dos.
4. Para probar en local: `python -m http.server 8000` en esta carpeta y
   abrir http://localhost:8000. Ojo: usa los sellos de verdad.

Dependabot abre una pull request a primeros de mes si hay versiones nuevas de las
librerías de pruebas o de las acciones de GitHub. Leaflet se cambia a mano: su versión está en `index.html`
y en `package.json`.

## Tests
Cada push y cada pull request los pasa solos (pestaña Actions de GitHub):
- `pnpm test` revisa `catalogo.json`: JSON válido, claves únicas, tipo y
  pueblo con su filtro en la página y coordenadas dentro de cada pueblo.
- `pnpm run test:reglas` prueba `firestore.rules` en el emulador de Firebase
  (necesita Java 25 o posterior): leer por hash, no listar, no borrar, no quitar miembros…
  Nunca toca la base real.
- `pnpm run test:e2e` abre la página con Playwright en modo local (no toca
  los sellos compartidos) y prueba entrar, sellar, quitar el sello, filtrar y el mapa.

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
