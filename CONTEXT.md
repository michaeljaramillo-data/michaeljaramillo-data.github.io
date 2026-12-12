# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-11_

## Estado actual
Maqueta en `main` (último push `cd23074`), sin despliegue. Todas las secciones tienen estructura: «Cómo trabajo» (maestro-detalle), Habilidades, Sobre mí y Contacto (SIN COMMIT: Michael revisa capturas). Textos ES/EN de esas secciones en BORRADOR (etiqueta «Borrador · por revisar» visible). Proyectos sigue con relleno ficticio. Nada publicado en Pages.

**Orden de trabajo acordado:** primero estructura y diseño de todas las secciones; el contenido real de Proyectos, al final.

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
- «Cómo trabajo» (`ProcessFlow.astro` + `process.ts`), maestro-detalle: izquierda 3 patrones (botones `aria-expanded`, etiqueta «Aplicado en trabajo», ↑/↓/Inicio/Fin); derecha el panel activo, a la altura de su contenido; en escritorio la altura se anima al cambiar (0,32 s; instantáneo con movimiento reducido) y la lista queda sticky bajo el header (filas fijas + margen inferior decreciente para que no se solapen al final). ≤960 px: acordeón bajo cada botón, con compensación de scroll. Ancho completo del contenedor y velo 0,95 solo en esta sección.
  - Textos genéricos (sin nombres de herramienta ni del sistema de origen): Origen → Carga (almacén en la nube) → Preparación (une las tablas de las empresas) → Bronce → Plata (limpieza cuando hace falta) → Oro («tablas finales listas para el dashboard») → Visualización. Herramientas solo como etiquetas de «Cómo lo apliqué»: «ERP / sistema interno», BigQuery, Tableau Prep, Tableau. Sin «cuadre de totales» ni «capa semántica». Bronce/Plata/Oro con icono y color propios (≥6:1). Scroll: solo icono, anillo y línea marcan el avance.
  - ETL/ELT: flujos de preparación (etiqueta Tableau Prep) e ingesta → aterrizaje → modelo de datos → relaciones → consumo (etiquetas Data Cloud, Tableau Next). Modelado semántico: objetos, relaciones y consumo (mismas etiquetas).
  - Cifras solo ficticias con etiqueta «Ficticio». Sin esquema estrella ni Data Vault en la web.
- Habilidades (`Skills.astro` + `skills.ts`): bento de 4 grupos. Sin porcentajes ni barras. Nivel con 3 puntos (1 básico, 2 intermedio) solo en SQL, Google Cloud, Salesforce/Data Cloud, Python y Excel, con el nivel en palabras para lectores de pantalla; Power BI «en aprendizaje» como texto.
- «Dónde lo usé»: una línea por habilidad, solo con hechos del CV (Tableau, ETL, BigQuery, SQL, SAP, Python, Tableau Knowledge, MCP/Claude, Slack, Excel). Sin dato → no es botón. Una abierta por tarjeta.
- Disfraces: 4 capas SVG dentro de la cabeza del MISMO gato caminante (`CatHead costumes`): visor (BI), casco con BD, auriculares + laptop, antenas con chispa (IA). `catVisit()` en `cat.ts`: hover/foco/tap en tarjeta → camina hasta ella y se disfraza; salir (o tarjeta fuera de pantalla) → se lo quita. No duerme durante la visita. Reduced-motion: sin caminata ni transición.
- Sobre mí (`About.astro`): 3-4 líneas en primera persona a partir del CV; datos clave: disponibilidad inmediata, remoto (LatAm) o Lima. Sin foto: hueco con el gato (cabeza que sigue el cursor).
- Contacto (`Contact.astro` + `contact.ts`): LinkedIn, GitHub y correo (en el HTML solo invertido + base64 en `data-mail`; JS arma el mailto). Sin teléfono, formularios ni servicios externos. «Descargar CV» cambia de PDF según idioma (`contact.cvHref`).
- CV público: solo `public/cv/CV Michael Jaramillo ES.pdf` y `EN.pdf` (copiados de la carpeta de descargas de Michael; `privada/` está vacía). Excepción en `.gitignore` solo para esos dos; el resto de `*.pdf` sigue ignorado. Contienen correo, LinkedIn, GitHub, «Lima, Perú» y empleadores; sin teléfono ni distrito.
- prefers-reduced-motion: sin intro, fondo estático, gato sentado y quieto (clic solo muestra la burbuja), sin cursor ni imán.
- Rendimiento: puntos según dispositivo, DPR ≤1.5 (≤1.25 táctil), pausa con pestaña oculta, etiquetas/cursor/imán solo con ratón.
- CSP nativa de Astro con hashes, sin `unsafe-inline`. impeccable: no se ejecuta su binario. design-taste-frontend eliminada (solo reinstalar si Michael decide).

## Hecho
- Deps: astro, gsap, three, @fontsource-variable/bricolage-grotesque; dev: typescript, @types/three (`--ignore-scripts`). `npm audit`: 4 moderadas `css-what`←`svgo`←astro (solo build), aceptadas.
- Commits: `3a83e63` hero inicial · `2a13ea8` Three.js + transiciones · `b799885` rediseño visual · `7c1e297` tarjetas del hero y gato único · `2b82ddd` «Cómo trabajo».
- Verificado (navegador integrado, 1280, 706 y 375 px): tarjetas del hero y parallax; persigue el cursor, ojos siguen el cursor, clic real → salto + "¡Miau!", duerme tras 8 s, huellas; 1 gato y máx. 1 pose visible por fotograma tras recarga, idioma ES↔EN, scroll rápido y pestaña oculta simulada (0 fallos); sin scroll horizontal en móvil; build de producción con CSP sin errores.
- «Cómo trabajo» maestro-detalle verificado (2026-12-11): typecheck, build y check:cat OK; capturas a 1920, 1280 y 375 px; cambio de patrón sin mover el layout; acordeón móvil con el botón fijo; ES↔EN completo; sin scroll horizontal; 0 errores de consola; 0 fallos del gato.
- Coste CPU del fondo medido (medidor solo-dev): mediana 0,10 ms, p95 0,30 ms por fotograma (presupuesto 60 fps = 16,7 ms).
- Herramientas solo de desarrollo (no van al build): `window.__gsap` y `window.__bgCost`.

## Pendiente
- No verificado: fps reales (el panel integrado limita a ~1–2 fps), coste GPU, modo "reducir movimiento" real (no se puede emular aquí), pestaña oculta real (se simuló el evento).
- BORRADOR por revisar: textos ES/EN de «Cómo trabajo» (`process.*` en `src/i18n/*.json`: intro, 3 patrones, etapas y casos). Tras el OK de Michael, quitar la etiqueta `process.draft`.
- Por construir (aún sin proyecto, NO mostrar en la web): esquema estrella y Data Vault, con un dataset público en BigQuery sandbox + repo propio (medallón con esquema estrella en Oro). Al terminar, añadirlos como patrones.
- BORRADOR por revisar: textos ES/EN de Habilidades, Sobre mí y Contacto (`skills.*`, `about.*`, `contact.*`; etiqueta `draft`).
- Decidir foto para Sobre mí (hoy, hueco con el gato).
- CLAUDE.md dice «nunca subir CV en PDF»: Michael pidió publicar los dos CV; conviene actualizar esa regla si lo confirma.
- Validar titular/subtítulo; sustituir relleno ficticio de Proyectos por casos anonimizados (al final).
- Decidir despliegue: workflow de GitHub Pages no creado (no publicar sin OK).

## Próximo paso
Michael revisa capturas de Habilidades/Sobre mí/Contacto y da OK al commit; luego revisión de textos en borrador, foto y despliegue. Proyectos al final.

## Archivos clave
- `src/pages/index.astro`; `src/components/Cat.astro` (head/peek/walker), `CatHead.astro`, `CatDefs.astro`, `HeroCards.astro`, `ProcessFlow.astro`, `Skills.astro`, `About.astro`, `Contact.astro`, `LangToggle.astro`; `src/data/demo.ts` (datos ficticios); `tools/check-single-cat.mjs`.
- `src/scripts/`: `main.ts`, `intro.ts` (intro/imán/foco), `hero-cards.ts`, `process.ts`, `contact.ts`, `cursor.ts`, `cat.ts`, `field.ts`, `nodes.ts`, `background.ts`, `sections.ts`, `hero.ts`, `i18n.ts`, `motion.ts`.
- `src/styles/global.css`, `src/i18n/*.json`, `astro.config.mjs` (CSP), `public/cv/` (2 CV públicos). `privada/`: nunca se sube.
