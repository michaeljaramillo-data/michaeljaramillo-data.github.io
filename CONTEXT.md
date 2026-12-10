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
- `.gitignore`, `CLAUDE.md`, `CONTEXT.md` creados.

- Skills instaladas en `.claude/skills`: emil-design-eng, gsap-* (8), impeccable, design-taste-frontend. Aún sin commitear (también `skills-lock.json`).
- Alertas del instalador: impeccable (Snyk/Socket: crítico); design-taste-frontend (Gen Agent Trust Hub: crítico, "malware"; Snyk: medio). Escaneo local de design-taste-frontend sin hallazgos claros (Chrome headless local, API Overpass), no es auditoría completa.

## Pendiente
- Decidir si conservar design-taste-frontend dadas las alertas, y si versionar `.claude/skills` + `skills-lock.json`.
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
