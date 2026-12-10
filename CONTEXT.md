# CONTEXT — Portafolio Data Analyst

_Última actualización: 2026-12-10_

## Estado actual
Proyecto preparado (repo, reglas, skills). El sitio aún no se ha empezado a programar.

## Decisiones tomadas
- Stack: Astro + TypeScript, GSAP, canvas 2D/Three.js, GitHub Pages, costo S/0.
- Bilingüe ES/EN con textos en JSON, sin traducción automática.
- Tema oscuro, fondo de nodos, intro → header fijo, bento, gato negro original.
- Seguridad: sin clientes, sin trackers, CSP estricta, prefers-reduced-motion.
- Skills instaladas solo a nivel proyecto (`.claude/skills`).
- impeccable revisada: v4.13.7, commit `06493d7`. Su lanzador descarga un binario (verificado por sha256) → solo con OK expreso cada vez.

## Hecho
- Repo clonado en `E:\proyectos\portafolio` (estaba vacío), rama `main`.
- Carpeta `privada/` creada (ignorada por git).
- `.gitignore`, `CLAUDE.md`, `CONTEXT.md` creados; primer commit `5a4d1b2` en main.
- Skills en `.claude/skills`: emil-design-eng, gsap-* (8), impeccable. Sin commitear (tampoco `skills-lock.json`).
- impeccable: alerta Snyk/Socket "crítica" (probablemente por la descarga del binario); scripts idénticos a los revisados.
- **design-taste-frontend eliminada** (2026-12-10): alerta crítica de skills.sh Agent Trust Hub (auditoría 2 nov 2026: `library/sites.json` marcado FileRepMalware + 2 URLs en lista negra). Versión instalada `952435f` no verificada (no contenía esos archivos). Reinstalarla solo si Michael lo decide.

## Pendiente
- Decidir si versionar `.claude/skills` + `skills-lock.json`.
- Scaffold de Astro + TypeScript.
- Archivos i18n ES/EN.
- Contenido: Michael aporta CV, foto y notas en `privada/`.

## Próximo paso
Definir estructura de secciones y contenido antes de programar.

## Archivos clave
- `CLAUDE.md` — reglas del proyecto.
- `CONTEXT.md` — este archivo.
- `.gitignore` — excluye privada/, .env, node_modules, dist.
- `privada/` — material personal, nunca se sube.
