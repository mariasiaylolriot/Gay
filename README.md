# Pasaporte de bares y restaurantes

Pasaporte visual de la crew: 105 bares, restaurantes y orxateries de
Catarroja, Valencia y Alboraya. Cada amiga entra con su nombre, su color
y el código secreto del grupo (sin cuentas ni contraseñas) y todas ven
y ponen los mismos sellos.

- `index.html` — toda la app, HTML/CSS/JS sin dependencias.
- `catalogo.json` — los sitios (nombre, tipo, pueblo, dirección, nota).
- `config.js` — el almacén compartido de sellos.

## Editar entre todas
1. Una de vosotras crea el repo en GitHub y sube esta carpeta.
2. En el repo: Settings → Collaborators → Add people, y añade a las
   demás por su usuario de GitHub. Desde entonces cualquiera puede
   editar el código y subir cambios sin pasar por nadie.
3. Para que la web se actualice sola con cada cambio: Settings →
   Pages → Deploy from a branch → `main` / `(root)`. GitHub Pages
   publica el enlace y cada push lo actualiza en un minuto.
   (Alternativas igual de automáticas: Netlify o Cloudflare Pages
   conectados al repo.)
4. Para probar en local: `python3 -m http.server` en esta carpeta y
   abrir http://localhost:8000

## Tests
Cada push y cada pull request los pasa solos (pestaña Actions de GitHub):
- `npm test` revisa `catalogo.json`: JSON válido, claves únicas y tipo y
  pueblo con su filtro en la página.
- `npm run test:e2e` abre la página con Playwright en modo local (no toca
  los sellos compartidos) y prueba entrar, sellar, quitar el sello y filtrar.

En local, una vez: `npm install` y `npx playwright install chromium`.

Ojo: quien tenga el enlace y el código de grupo puede sellar, y quien
lea `config.js` puede borrar los sellos de todos los grupos (no hay copia
de seguridad). Solo nombres de pila, colores y sellos, nada personal.
