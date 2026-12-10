# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-10_

## Estado actual
Maqueta del hero funcionando en local (Astro 7 + TS + GSAP). Sin proyectos reales; las secciones están vacías ("Sección en preparación"). Nada publicado.

## Decisiones tomadas
- Stack: Astro 7 + TypeScript, GSAP 3.15 (ScrollTrigger), canvas 2D, GitHub Pages, costo S/0.
- Bilingüe ES/EN: textos en `src/i18n/*.json`, botón de idioma en cliente (guarda en localStorage; por defecto, idioma del navegador). Sin rutas /en/ por ahora.
- Dirección visual: tinta oscura `#0b0e13`, acento lima `#cfe05c` compartido por los ojos del gato y los nodos que reaccionan al cursor. Fuente única autoalojada: Bricolage Grotesque Variable (@fontsource, OFL).
- Hero → header: el nombre viaja al header con FLIP + scrub (lineal para compensar el scroll), el resto del hero se desvanece con blur y aparece el header con navegación y gato-logo.
- Movimiento reducido: canvas estático, sin parpadeo ni cola, pupilas sin interpolar, header con fundido corto (sin desplazamientos).
- CSP: la nativa de Astro (`security.csp`) en `<meta>`, con hashes; sin `unsafe-inline`. Solo se aplica en build.
- Skills solo a nivel proyecto; `.claude/skills/` ignorado. impeccable: no se ejecuta su binario (se usan sus guías leyendo `reference/`).
- design-taste-frontend eliminada por alerta de seguridad (2026-12-10); reinstalar solo si Michael lo decide.

## Hecho
- Repo en `E:\proyectos\portafolio`, rama `main`. Reglas, `.gitignore`, skills (emil-design-eng, gsap-* (8), impeccable).
- Scaffold manual de Astro + TS (`npm install --ignore-scripts`). Dependencias: astro, gsap, @fontsource-variable/bricolage-grotesque; dev: typescript.
- `npm audit`: 4 moderadas en `css-what` ← `svgo` ← astro (solo en build, procesa SVG propios). El único arreglo es bajar a Astro 5 → aceptado y documentado.
- Hero: nombre, rol + titular ES/EN, CTAs, fondo de nodos interactivo, gato negro original (SVG propio) con ojos que siguen el cursor, parpadeo y cola.
- Header fijo con nombre, gato-logo, navegación (sección activa marcada) y botón de idioma; versión móvil en dos filas.
- Verificado en navegador: escritorio y móvil, cambio de idioma, transición con scroll y build con CSP sin errores en consola. `tsc --noEmit` limpio.

## Pendiente
- Validar con Michael el titular y el subtítulo (son provisionales, redactados por Claude).
- Probar a mano con "reducir movimiento" activado en el sistema (no se pudo emular en el navegador integrado).
- Contenido real: proyectos anonimizados (bento), habilidades, sobre mí, contacto. Michael aporta CV, foto y notas en `privada/`.
- Workflow de despliegue a GitHub Pages: no creado (no publicar sin OK).

## Próximo paso
Revisar la maqueta del hero con Michael; después, definir el contenido de las secciones.

## Archivos clave
- `src/pages/index.astro`: hero, header y secciones.
- `src/components/Cat.astro`: gato SVG (variantes `full` y `head`).
- `src/scripts/`: `hero.ts` (hero→header), `nodes.ts` (canvas), `cat.ts` (ojos/parpadeo/cola), `i18n.ts`, `motion.ts`, `main.ts`.
- `src/styles/global.css`: tokens y estilos. `src/i18n/es.json`, `en.json`: textos.
- `astro.config.mjs`: CSP y build estático.
- `privada/`: material personal, nunca se sube.
