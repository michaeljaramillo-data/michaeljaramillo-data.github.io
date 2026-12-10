import { initLangToggle } from './i18n';
import { initBackground } from './background';
import { initSections, backgroundState } from './sections';
import { initCats } from './cat';
import { initHero, refreshHero } from './hero';
import { initIntro, initMagnetic, initCardLight } from './intro';
import { initCursor } from './cursor';

// El idioma se aplica antes de la intro (la intro parte el texto ya traducido).
initLangToggle(() => refreshHero());
initIntro(() => initMagnetic());
initHero();
initSections();
initCats();
initCursor();
initCardLight();

const canvas = document.querySelector<HTMLCanvasElement>('[data-bg]');
if (canvas) initBackground(canvas, backgroundState, document.querySelector<HTMLElement>('[data-labels]'));

// Solo en desarrollo: acceso a GSAP desde la consola para pruebas (no existe en el build).
if (import.meta.env.DEV) {
  import('gsap').then(({ gsap }) => {
    (window as unknown as { __gsap?: typeof gsap }).__gsap = gsap;
  });
}
