# Web nueva de GastroGoan · escena 3D (prueba, NO publicada en gastrogoan.com)

Se ve en https://gastrogoan-nueva.pages.dev (proyecto aparte de Cloudflare Pages, con `noindex`).

- `src/modelos.js`: cada objeto modelado con geometría real de three.js (cuchillo, tablet con la pantalla real de la app, bandeja con canapés, marco con foto y cristal, pasaporte, libro de tapa dura, bombilla-cohete de cristal, maletín, «i» de cerámica y el logo sobre un plato).
- `src/texturas.js`: maderas, cuero, portadas con dorado, papel… dibujadas con código.
- `src/main.js`: escena, luces, sombras, órbitas, postproducción (grano, viñeta, aberración y desenfoque al seleccionar), interacción y panel.
- `src/data.js`: textos de cada apartado (los de Mi trayectoria, Viajes, Emprender y Negocio están pendientes del dueño).

Construir: `npm i` (three 0.170, gsap, esbuild) y `node build.cjs` → `index.html` (todo dentro de un solo fichero).
`build.cjs` espera las fuentes en `/home/user/gastrogoan/fonts/` y Gambarino en la carpeta de fuentes de la sesión: ajustar la ruta si se mueve.
