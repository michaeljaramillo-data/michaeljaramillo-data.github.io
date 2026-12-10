# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-10_

## Estado actual
Maqueta del hero "espectacular" en local: gato con contorno de luz lima sobre suelo luminoso, fondo 3D con luz de cursor y etiquetas, entrada orquestada, cursor propio. Secciones con RELLENO FICTICIO. Nada publicado.

## Decisiones tomadas
- Stack: Astro 7 + TS, GSAP 3.15 (ScrollTrigger, SplitText), Three.js 0.187 (carga diferida, ~540 KB / ~130 KB gzip), GitHub Pages, costo S/0.
- Bilingüe ES/EN en `src/i18n/*.json` (incluye la burbuja "miau"). Visual: tinta `#0b0e13`, acento lima `#cfe05c`, Bricolage Grotesque autoalojada.
- Fondo 3D: puntos que ondulan + crestas lima + ondas desde el puntero; luz que sigue al cursor y revela 12 etiquetas de datos FICTICIAS (solo ratón); niebla; cuadrícula lima en perspectiva. Estados por scroll: ondulado → columnas (Proyectos) → capas (Cómo trabajo). `?bg=nodes` = alternativa 2D y respaldo sin WebGL.
- Gato (SVG propio, `CatHead.astro` + filtros en `CatDefs.astro`): silueta negra con filtro `#cat-rim` (contorno lima + halo), ojos con resplandor. Poses: sentado, caminando, dormido. Estados: sit, walk, look, alert, jump, sleep.
  - Ratón: persigue el cursor por el suelo (velocidad limitada = retraso suave); cerca, gira la cabeza y dilata pupilas. Scroll también lo mueve (bajar → derecha).
  - Clic/tap: salto con estiramiento + burbuja "¡Miau!/Meow!". 8 s sin actividad → duerme (zzz); al volver, alerta.
  - Huellas que se desvanecen; cada 14–26 s cae un nodo de datos y juega con él. Gatos que se asoman por el borde de las tarjetas (hover; en táctil al entrar en pantalla).
- Hero: nombre, titular y subtítulo por palabras con máscara (SplitText, se revierte al terminar); botones magnéticos con destello; foco de luz en tarjetas; anillo de cursor lima (solo ratón, no oculta el cursor del sistema).
- Secciones: entrada escalonada y salida con fundido + subida + blur (scrub, sin pin, foco de teclado respetado).
- prefers-reduced-motion: sin intro, fondo estático, gato sentado y quieto (clic solo muestra la burbuja), sin cursor ni imán.
- Rendimiento: puntos según dispositivo, DPR ≤1.5 (≤1.25 táctil), pausa con pestaña oculta, etiquetas/cursor/imán solo con ratón.
- CSP nativa de Astro con hashes, sin `unsafe-inline`. impeccable: no se ejecuta su binario. design-taste-frontend eliminada (solo reinstalar si Michael decide).

## Hecho
- Deps: astro, gsap, three, @fontsource-variable/bricolage-grotesque; dev: typescript, @types/three (`--ignore-scripts`). `npm audit`: 4 moderadas `css-what`←`svgo`←astro (solo build), aceptadas.
- Commits: `3a83e63` hero inicial · `2a13ea8` Three.js + transiciones + gato caminante · (este) rediseño visual.
- Verificado con capturas del navegador integrado: gato visible en escritorio (706 px) y móvil (375 px), caminar, huellas, burbuja, asomarse en tarjetas (móvil), luz y etiquetas del fondo, intro completa, build con CSP sin errores.
- Coste CPU del fondo medido (medidor solo-dev): mediana 0,10 ms, p95 0,30 ms por fotograma (presupuesto 60 fps = 16,7 ms).
- Herramientas solo de desarrollo (no van al build): `window.__gsap` y `window.__bgCost`.

## Pendiente
- No verificado: fps reales (el panel integrado limita a ~1–2 fps), coste GPU, nodo de datos cayendo, estado dormido visual, modo "reducir movimiento" real.
- Validar titular/subtítulo; sustituir relleno ficticio por casos anonimizados; Habilidades, Sobre mí y Contacto vacías.
- El gato y los gatos de tarjetas pueden tapar texto un momento.
- Workflow de despliegue a GitHub Pages: no creado (no publicar sin OK).

## Próximo paso
Michael prueba la maqueta (idealmente en Chrome normal y con "reducir movimiento") y decide ajustes; luego contenido real.

## Archivos clave
- `src/pages/index.astro`; `src/components/Cat.astro` (head/peek/walker), `CatHead.astro`, `CatDefs.astro`, `LangToggle.astro`.
- `src/scripts/`: `main.ts`, `intro.ts` (intro/imán/foco), `cursor.ts`, `cat.ts`, `field.ts`, `nodes.ts`, `background.ts`, `sections.ts`, `hero.ts`, `i18n.ts`, `motion.ts`.
- `src/styles/global.css`, `src/i18n/*.json`, `astro.config.mjs` (CSP). `privada/`: nunca se sube.
