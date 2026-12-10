import { initLangToggle } from './i18n';
import { initBackground } from './background';
import { initSections, backgroundState } from './sections';
import { initCats } from './cat';
import { initHero, refreshHero } from './hero';

// El cambio de idioma altera el largo de los textos → recalcular ScrollTrigger.
initLangToggle(() => refreshHero());
initHero();
initSections();
initCats();

const canvas = document.querySelector<HTMLCanvasElement>('[data-bg]');
if (canvas) initBackground(canvas, backgroundState);
