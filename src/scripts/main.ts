import { initLangToggle } from './i18n';
import { initNodes } from './nodes';
import { initCats } from './cat';
import { initHero, refreshHero } from './hero';

const canvas = document.querySelector<HTMLCanvasElement>('[data-nodes]');
if (canvas) initNodes(canvas);

// El cambio de idioma altera el largo de los textos → recalcular ScrollTrigger.
initLangToggle(() => refreshHero());
initHero();
initCats();
