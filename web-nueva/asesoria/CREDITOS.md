# Película de la Asesoría · créditos y cómo se monta

- Modelos 3D: Poly Haven (https://polyhaven.com), licencia CC0. Comprimidos con gltf-transform
  (texturas 512 px en WebP + meshopt). Originales: api.polyhaven.com/files/<nombre>, versión 1k.
- three.js r170 (MIT) en lib/: three.module.min.js y los addons GLTFLoader, BufferGeometryUtils,
  meshopt_decoder, RoomEnvironment y RoundedBoxGeometry.
- Letras: Schibsted Grotesk e IBM Plex Mono (las de la marca) y Caveat (OFL) para lo manuscrito.
- Todo lo demás (restaurante, cocina, ticket, pósits, cuenta del mes) se dibuja con código en js/pelicula.js.
- Se publica sola en la vista previa con .github/workflows/web-nueva-vista-previa.yml (carpeta /asesoria/).
- Cifras de la cuenta del mes y del ticket: ejemplos ilustrativos, no datos de ningún cliente.
