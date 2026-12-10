// Comprobación automática tras el build: la página debe tener exactamente un gato caminante.
// Uso: npm run check:cat  (lee dist/index.html; no ejecuta nada de terceros).
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const walkers = (html.match(/data-cat-walker/g) ?? []).length;
const poses = ['sit', 'walk', 'sleep'].map((p) => (html.match(new RegExp(`data-pose="${p}"`, 'g')) ?? []).length);

if (walkers !== 1 || poses.some((n) => n !== 1)) {
  console.error(`✗ Gato: ${walkers} caminantes, poses sit/walk/sleep = ${poses.join('/')} (esperado 1 y 1/1/1).`);
  process.exit(1);
}
console.log('✓ Gato único: 1 caminante con una pose de cada tipo.');
