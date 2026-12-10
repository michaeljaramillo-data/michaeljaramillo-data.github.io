// @ts-check
import { defineConfig } from 'astro/config';

// Sitio estático para GitHub Pages (repo de usuario → se sirve en la raíz).
export default defineConfig({
  site: 'https://michaeljaramillo-data.github.io',
  output: 'static',
  build: {
    // CSS siempre en archivos: menos inline que hashear en la CSP.
    inlineStylesheets: 'never',
  },
  security: {
    // CSP estricta vía <meta>, con hashes para lo inline que Astro emita.
    // GitHub Pages no permite cabeceras propias, por eso va en meta.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ],
    },
  },
});
