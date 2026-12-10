# Portafolio Data Analyst — Reglas del proyecto

## Inicio de cada chat
1. Lee primero `CONTEXT.md` y resume en 3 líneas dónde quedamos.
2. Sé conciso. Pide confirmación antes de instalar o ejecutar cualquier cosa de terceros.

## Producto
- Sitio bilingüe ES/EN con botón de idioma. Textos en archivos JSON (`src/i18n/es.json`, `en.json`); sin traducción automática.
- Casos de trabajo siempre anonimizados.
- **No publicar nada en el sitio sin aprobación explícita de Michael.**

## Stack (costo S/0)
- Astro + TypeScript, GSAP para animación.
- Fondo: canvas 2D o Three.js.
- Publicación en GitHub Pages (repo `michaeljaramillo-data.github.io`, rama `main`).

## Diseño
- Tema oscuro.
- Fondo de nodos interactivo.
- Intro a pantalla completa que se convierte en header fijo al hacer scroll.
- Tarjetas bento para proyectos/habilidades.
- Gato negro ORIGINAL animado: ojos que siguen el cursor, parpadeo, cola. No reproducir personajes de terceros.
- Skill `design-taste-frontend`: eliminada por alerta de seguridad; no reinstalar salvo decisión de Michael.

## Skills
- No ejecutar `scripts/impeccable*` ni su comando `context` sin confirmación expresa de Michael **cada vez** (descarga un binario nativo).
- No actualizar ni añadir skills (`npx skills update/add`) sin mostrar el comando y esperar OK.

## Seguridad
- Sin datos, nombres ni código de clientes.
- Sin trackers ni analytics de terceros.
- CSP estricta (sin `unsafe-inline` salvo justificación documentada).
- Respetar `prefers-reduced-motion` en toda animación (GSAP, canvas, gato).
- Auditar dependencias (`npm audit`) antes de añadir o actualizar paquetes; mínimas dependencias.

## Contexto (CONTEXT.md)
- Secciones: Estado actual, Decisiones tomadas, Hecho, Pendiente, Próximo paso, Archivos clave.
- Actualizar al terminar cada tarea, antes de `/compact`, antes de cambiar de chat y antes de cada commit.
- Avisar cuando el contexto pase de ~70% (`/context`) para cerrar con una actualización.
- Máximo ~80 líneas: condensar lo antiguo, no acumular.

## Control de versiones
- Al terminar cada tarea o avance significativo: `git add` de archivos concretos, commit con prefijo (`feat:`, `fix:`, `docs:`, `chore:`) y `git push` a `main`.
- Antes de cada commit: mostrar `git status` y resumen del cambio. Nunca `git add .` a ciegas.
- Nunca subir: `.env`, claves, datos de clientes, CV en PDF, teléfono, nada de `privada/`.
- Si el push falla: no usar `--force`; informar.
