import { initLangToggle } from './i18n';
import { initBackground } from './background';
import { initSections, backgroundState } from './sections';
import { initProcess } from './process';
import { initContact } from './contact';
import { initSkills } from './skills';
import { initCats, checkSingleCat } from './cat';
import { initHero, refreshHero } from './hero';
import { initIntro, initMagnetic, initCardLight } from './intro';
import { initCursor } from './cursor';
import { initHeroCards, refreshHeroCards } from './hero-cards';

// El idioma se aplica antes de la intro (la intro parte el texto ya traducido).
initLangToggle(() => {
  refreshHero();
  refreshHeroCards();
});
initIntro(() => initMagnetic());
initHeroCards();
initHero();
initSections();
initProcess();
initContact();
initSkills();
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
  // Comprobación automática del gato único: recarga, idioma, scroll y vuelta de pestaña oculta.
  const w = window as unknown as { __catCheck?: typeof checkSingleCat; __catFails?: number };
  w.__catCheck = checkSingleCat;
  w.__catFails = 0;
  const verify = (why: string): void => {
    window.setTimeout(() => {
      const r = checkSingleCat();
      if (!r.ok) {
        w.__catFails = (w.__catFails ?? 0) + 1;
        console.error(`[gato] comprobación fallida tras ${why}`, r);
      }
    }, 450);
  };
  verify('carga');
  document.addEventListener('visibilitychange', () => !document.hidden && verify('volver a la pestaña'));
  document.querySelectorAll('[data-lang-toggle]').forEach((b) => b.addEventListener('click', () => verify('cambio de idioma')));
  window.addEventListener('scrollend', () => verify('scroll'));
}
