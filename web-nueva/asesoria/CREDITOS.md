# Película de la Asesoría · créditos y cómo se monta

- Imágenes: generadas con IA (Gemini) por el dueño a partir de su dirección de arte. img/*.webp
- Mapas de profundidad (img/*-prof.jpg): calculados con Depth Anything V2 small (modelo
  onnx-community/depth-anything-v2-small de Hugging Face) con onnxruntime-node. Se recalculan con
  el script de la sesión (entrada 518 px de alto, normalizado, desenfoque 1.2 px).
- Motor: js/pelicula.js, WebGL a mano (sin librerías). Cada foto se dibuja con su profundidad
  (paralaje y zoom por píxel), grano y viñeta; los textos, el ticket, la cuenta y los pósits son HTML/canvas.
- Letras: Schibsted Grotesk e IBM Plex Mono (marca) y Caveat (OFL) para lo manuscrito.
- Cifras del ticket y de la cuenta del mes: ejemplos ilustrativos, no datos de ningún cliente.
- Se publica sola en la vista previa con .github/workflows/web-nueva-vista-previa.yml (carpeta /asesoria/).
