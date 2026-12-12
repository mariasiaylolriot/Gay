# Fotos propias

Para poner una foto vuestra a un sitio:

1. Guárdala aquí con el `catalogKey` del sitio como nombre, por ejemplo
   `img/la-espabila.jpg`. Mejor en horizontal, de unos 640 px de ancho y
   menos de 200 KB (https://squoosh.app la comprime en el navegador).
2. En `catalogo.json`, añade a ese sitio:

   ```json
   "foto": "img/la-espabila.jpg",
   "fotoAutor": "Maria"
   ```

   Si el sitio ya tenía foto de Wikimedia Commons, cambia `foto` y
   `fotoAutor` y borra `fotoLicencia` y `fotoFuente`.

Solo fotos hechas por vosotras, o con permiso de quien las hizo.
Las de Google Maps o Instagram no se pueden subir.

Las fotos de Commons se buscan con `node tools/fotos-commons.mjs buscar`
y se guardan con `node tools/fotos-commons.mjs aplicar tools/fotos-elegidas.json`
(hay que revisar a mano que la foto sea del sitio).
