# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-11_

## Estado actual
Maqueta en `main` (push `2b82ddd`), sin despliegue: hero con 3 tarjetas ficticias, gato, fondo 3D. «Cómo trabajo» ya es un pipeline animado; sus textos ES/EN son BORRADOR pendientes de revisión de Michael (etiqueta «Borrador · por revisar» visible). Proyectos sigue con relleno ficticio. Nada publicado en Pages.

## Decisiones tomadas
- Stack: Astro 7 + TS, GSAP 3.15 (ScrollTrigger, SplitText), Three.js 0.187 (carga diferida, ~540 KB / ~130 KB gzip), GitHub Pages, costo S/0.
- Bilingüe ES/EN en `src/i18n/*.json` (incluye la burbuja "miau"). Visual: tinta `#0b0e13`, acento lima `#cfe05c`, Bricolage Grotesque autoalojada.
- Fondo 3D: puntos que ondulan + crestas lima + ondas desde el puntero; luz que sigue al cursor y revela 12 etiquetas de datos FICTICIAS (solo ratón); niebla; cuadrícula lima en perspectiva. Estados por scroll: ondulado → columnas (Proyectos) → capas (Cómo trabajo). `?bg=nodes` = alternativa 2D y respaldo sin WebGL.
- Gato (SVG propio, `CatHead.astro` + filtros en `CatDefs.astro`): silueta negra con filtro `#cat-rim` (contorno lima + halo), ojos con resplandor. Poses: sentado, caminando, dormido. Estados: sit, walk, look, alert, jump, sleep.
  - Ratón: persigue el cursor por el suelo (velocidad limitada = retraso suave); cerca, gira la cabeza y dilata pupilas. Scroll también lo mueve (bajar → derecha).
  - Clic/tap: salto con estiramiento + burbuja "¡Miau!/Meow!". 8 s sin actividad → duerme (zzz); al volver, alerta.
  - Huellas que se desvanecen; cada 14–26 s cae un nodo de datos y juega con él. Gatos que se asoman por el borde de las tarjetas (hover; en táctil al entrar en pantalla).
- Hero a dos columnas: tarjetas flotantes (`HeroCards.astro`, datos en `src/data/demo.ts`, año 2099, tienda imaginaria): gráfico que se dibuja y cambia, KPI que cuenta, SQL que se escribe. Parallax con cursor (ratón, ≥961 px), entrada escalonada; en ≤960 px apiladas bajo el texto.
- Legibilidad: velo oscuro (`::before` + sombra) detrás del texto del hero (0,84) y de cada sección (0,86). Contraste calculado en el peor caso (punto blanco detrás): texto atenuado 4,9:1, AA.
- Gato: camina en una franja inferior reservada (`--strip`, `.cat-strip` opaca; `body` con padding inferior). Solo la silueta recibe el puntero. Cambio de pose instantáneo (el fundido cruzado parecía un gato duplicado). Salto con `pointerdown`. Cabecitas de tarjetas solo donde no tapan líneas de texto.
- Gato único: guard en `initCats` (una sola ejecución, elimina walkers sobrantes); `checkSingleCat()`; en dev se verifica al cargar, cambiar idioma, tras scroll y al volver a la pestaña; `npm run build` ejecuta `tools/check-single-cat.mjs`.
- Hero: nombre, titular y subtítulo por palabras con máscara (SplitText, se revierte al terminar); botones magnéticos con destello; foco de luz en tarjetas; anillo de cursor lima (solo ratón, no oculta el cursor del sistema).
- Secciones: entrada escalonada y salida con fundido + subida + blur (scrub, sin pin, foco de teclado respetado).
- «Cómo trabajo» (`ProcessFlow.astro` + `process.ts`): Extracción (SAP) → Prep (Tableau Prep) → Bronce/Plata/Oro (BigQuery; capa semántica en Oro) → Dashboard (Tableau). Herramientas reales, sin clientes. Scrub sin pin: cada etapa se enciende y su conexión se rellena; al final circulan datos lima (solo con la sección visible). ≥1101 px horizontal; por debajo, vertical. Tonos bronce/plata/oro apagados (≥5,7:1); lima solo en la etapa activa. Detalle con cifras FICTICIAS (etiqueta «Ficticio»): con ratón al pasar/enfocar; en táctil siempre visible. Textos en `process.*` de los JSON, marcados «Borrador · por revisar».
- prefers-reduced-motion: sin intro, fondo estático, gato sentado y quieto (clic solo muestra la burbuja), sin cursor ni imán.
- Rendimiento: puntos según dispositivo, DPR ≤1.5 (≤1.25 táctil), pausa con pestaña oculta, etiquetas/cursor/imán solo con ratón.
- CSP nativa de Astro con hashes, sin `unsafe-inline`. impeccable: no se ejecuta su binario. design-taste-frontend eliminada (solo reinstalar si Michael decide).

## Hecho
- Deps: astro, gsap, three, @fontsource-variable/bricolage-grotesque; dev: typescript, @types/three (`--ignore-scripts`). `npm audit`: 4 moderadas `css-what`←`svgo`←astro (solo build), aceptadas.
- Commits: `3a83e63` hero inicial · `2a13ea8` Three.js + transiciones · `b799885` rediseño visual · `7c1e297` tarjetas del hero y gato único · `2b82ddd` «Cómo trabajo».
- Verificado (navegador integrado, 1280, 706 y 375 px): tarjetas del hero y parallax; persigue el cursor, ojos siguen el cursor, clic real → salto + "¡Miau!", duerme tras 8 s, huellas; 1 gato y máx. 1 pose visible por fotograma tras recarga, idioma ES↔EN, scroll rápido y pestaña oculta simulada (0 fallos); sin scroll horizontal en móvil; build de producción con CSP sin errores.
- «Cómo trabajo» verificado (2026-12-11): typecheck, build con CSP y check:cat OK; capturas a 1280, 706 y 375 px, encendido por scroll, hover con detalle, ES↔EN, sin scroll horizontal, 0 errores de consola, 0 fallos del gato.
- Coste CPU del fondo medido (medidor solo-dev): mediana 0,10 ms, p95 0,30 ms por fotograma (presupuesto 60 fps = 16,7 ms).
- Herramientas solo de desarrollo (no van al build): `window.__gsap` y `window.__bgCost`.

## Pendiente
- No verificado: fps reales (el panel integrado limita a ~1–2 fps), coste GPU, modo "reducir movimiento" real (no se puede emular aquí), pestaña oculta real (se simuló el evento).
- BORRADOR por revisar: textos ES/EN de «Cómo trabajo» (`process.intro`, `process.hint` y las 6 `process.stages`, en `src/i18n/*.json`), redactados por Claude a partir del resumen del CV. Tras el OK de Michael, quitar la etiqueta `process.draft`.
- Validar titular/subtítulo; sustituir relleno ficticio por casos anonimizados; Habilidades, Sobre mí y Contacto vacías.
- Workflow de despliegue a GitHub Pages: no creado (no publicar sin OK).

## Próximo paso
Michael revisa textos y animación de «Cómo trabajo» (en Chrome normal y con "reducir movimiento"); luego Habilidades o contenido real de Proyectos.

## Archivos clave
- `src/pages/index.astro`; `src/components/Cat.astro` (head/peek/walker), `CatHead.astro`, `CatDefs.astro`, `HeroCards.astro`, `ProcessFlow.astro`, `LangToggle.astro`; `src/data/demo.ts` (datos ficticios); `tools/check-single-cat.mjs`.
- `src/scripts/`: `main.ts`, `intro.ts` (intro/imán/foco), `hero-cards.ts`, `process.ts`, `cursor.ts`, `cat.ts`, `field.ts`, `nodes.ts`, `background.ts`, `sections.ts`, `hero.ts`, `i18n.ts`, `motion.ts`.
- `src/styles/global.css`, `src/i18n/*.json`, `astro.config.mjs` (CSP). `privada/`: nunca se sube.
