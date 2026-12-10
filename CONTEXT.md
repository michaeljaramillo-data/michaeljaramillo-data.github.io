# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-10_

## Estado actual
Maqueta del hero ampliada (Astro 7 + TS + GSAP + Three.js): fondo 3D que se transforma por sección, transiciones por scroll, gato que camina con el scroll y secciones de RELLENO FICTICIO (Proyectos, Cómo trabajo). Nada publicado.

## Decisiones tomadas
- Stack: Astro 7 + TypeScript, GSAP 3.15 (ScrollTrigger), Three.js 0.187 (carga diferida, chunk propio ~534 KB / ~130 KB gzip), GitHub Pages, costo S/0.
- Bilingüe ES/EN: textos en `src/i18n/*.json`, botón en cliente (localStorage; por defecto idioma del navegador).
- Visual: tinta `#0b0e13`, acento lima `#cfe05c` (ojos del gato, crestas del fondo). Fuente Bricolage Grotesque Variable autoalojada.
- Fondo por defecto: campo de puntos 3D (shader propio) que ondula, con crestas lima y ondas desde el puntero. Estados por scroll: 0 ondulado (inicio) → 1 columnas (Proyectos) → 2 capas (Cómo trabajo); transformación escalonada por punto.
- Fondo alternativo `?bg=nodes` (canvas 2D, más visible); también es el respaldo sin WebGL o si se pierde el contexto.
- Rendimiento: puntos según dispositivo (~3k móvil, ~6k equipos modestos, ~12k escritorio), pixel ratio ≤1.5 (≤1.25 táctil), pausa con pestaña oculta.
- Hero → header: FLIP del nombre con scrub; resto del hero se desvanece con blur.
- Secciones: entrada escalonada (opacity+y) y salida con scrub (fundido + subida + blur 4px). Sin pin. Se anima `opacity` (no autoAlpha) para no romper el foco; con foco de teclado la sección se muestra al instante.
- Gato (SVG propio, cabeza compartida en `CatHead.astro`): fijo abajo; su x sigue el progreso del scroll (bajar → derecha, subir → izquierda), ciclo de patas con velocidad según el scroll, se sienta a los 600 ms; sentado parpadea y mueve la cola; cursor encima → pupilas dilatadas y orejas. Ojos siguen el cursor solo con ratón; en táctil solo reacciona al scroll.
- prefers-reduced-motion: fondo estático (estado 0), solo fundidos en secciones, gato sentado y estático, header con fundido corto.
- CSP nativa de Astro (`security.csp`) con hashes; sin `unsafe-inline`. Solo en build.
- impeccable: no se ejecuta su binario; se usan sus guías leyendo `reference/`. design-taste-frontend eliminada por alerta (reinstalar solo si Michael lo decide).

## Hecho
- Repo `E:\proyectos\portafolio`, rama `main`. Reglas, `.gitignore`, skills (emil-design-eng, gsap-* (8), impeccable).
- Dependencias: astro, gsap, three, @fontsource-variable/bricolage-grotesque; dev: typescript, @types/three. Instaladas con `--ignore-scripts`.
- `npm audit`: 4 moderadas en `css-what` ← `svgo` ← astro (solo build). Arreglo = bajar a Astro 5 → aceptado. Three no añade avisos.
- 2026-12-10 (1): maqueta inicial del hero (commit `3a83e63`).
- 2026-12-10 (2): fondo Three.js con 3 estados, transiciones por sección, gato caminante, secciones de relleno ficticio.
- Verificado en navegador: estados del fondo, `?bg=nodes`, gato (caminar/sentarse/mirar), salida/entrada de secciones, foco de teclado, móvil (706 px) y escritorio (1280×800), build con CSP sin errores en consola. `tsc --noEmit` limpio.

## Pendiente
- Probar con "reducir movimiento" activado en Windows (no se puede emular en el navegador integrado).
- Validar con Michael titular y subtítulo del hero (provisionales).
- Sustituir el relleno ficticio por casos reales anonimizados; Habilidades, Sobre mí y Contacto siguen vacías.
- El gato fijo tapa a ratos texto en la franja inferior: decidir si se reserva un margen.
- Workflow de despliegue a GitHub Pages: no creado (no publicar sin OK).

## Próximo paso
Revisar la maqueta con Michael (fondo, gato, transiciones) y después definir el contenido real.

## Archivos clave
- `src/pages/index.astro`: hero, header, secciones (relleno marcado como PROVISIONAL).
- `src/components/Cat.astro` (variantes `head` y `walker`) y `CatHead.astro`.
- `src/scripts/`: `background.ts` (elige fondo), `field.ts` (Three.js), `nodes.ts` (2D), `sections.ts` (transiciones + estado del fondo), `cat.ts`, `hero.ts`, `i18n.ts`, `motion.ts`, `main.ts`.
- `src/styles/global.css`, `src/i18n/es.json` y `en.json`, `astro.config.mjs` (CSP).
- `privada/`: material personal, nunca se sube.
