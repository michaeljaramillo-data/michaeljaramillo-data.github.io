import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * El hero se recoge en el header al hacer scroll.
 * El nombre del hero "vuela" (FLIP con scrub) hasta la posición del nombre del header
 * y allí se intercambian; el resto del hero se desvanece y el header aparece.
 * Con prefers-reduced-motion: sin desplazamientos; el header aparece con un fundido corto.
 */

/** Posición del elemento en el documento, ignorando transforms (offsetTop/Left). */
function docOffset(el: HTMLElement): { top: number; left: number } {
  let top = 0;
  let left = 0;
  let node: HTMLElement | null = el;
  while (node) {
    top += node.offsetTop;
    left += node.offsetLeft;
    node = node.offsetParent as HTMLElement | null;
  }
  return { top, left };
}

export function initHero(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const header = document.querySelector<HTMLElement>('[data-header]');
  const heroName = document.querySelector<HTMLElement>('[data-hero-name]');
  const headerName = document.querySelector<HTMLElement>('[data-header-name]');
  const heroCat = document.querySelector<HTMLElement>('[data-hero-cat]');
  if (!hero || !header || !heroName || !headerName) return;

  const fades = hero.querySelectorAll<HTMLElement>('[data-hero-fade]');
  const headerItems = header.querySelectorAll<HTMLElement>('.brand__cat, .site-nav li, .site-header__lang');

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Distancia de scroll en la que ocurre toda la transición.
    const distance = (): number => Math.round(window.innerHeight * 0.7);

    gsap.set(headerName, { autoAlpha: 0 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: () => `+=${distance()}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    // 1) El nombre viaja al header. Lineal a propósito: compensa el scroll de forma exacta.
    tl.to(
      heroName,
      {
        x: () => headerName.getBoundingClientRect().left - docOffset(heroName).left,
        y: () => headerName.getBoundingClientRect().top - docOffset(heroName).top + distance(),
        scale: () =>
          parseFloat(getComputedStyle(headerName).fontSize) / parseFloat(getComputedStyle(heroName).fontSize),
        duration: 1,
      },
      0,
    );

    // 2) El resto del hero se va (con un poco de blur para suavizar el cruce).
    tl.to(fades, { y: -32, autoAlpha: 0, filter: 'blur(6px)', duration: 0.4, stagger: 0.04, ease: 'power1.in' }, 0);
    if (heroCat) tl.to(heroCat, { y: 24, autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, 0.05);

    // 3) Aparece el header y, al final, se intercambian los nombres.
    tl.fromTo(header, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.6);
    tl.fromTo(
      headerItems,
      { autoAlpha: 0, y: -6 },
      { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.03, ease: 'power2.out' },
      0.72,
    );
    tl.to(heroName, { autoAlpha: 0, duration: 0.02 }, 0.98);
    tl.to(headerName, { autoAlpha: 1, duration: 0.02 }, 0.98);

    return () => {
      gsap.set([heroName, headerName, header, ...fades, ...headerItems], { clearProps: 'all' });
      if (heroCat) gsap.set(heroCat, { clearProps: 'all' });
    };
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    const show = gsap.to(header, { autoAlpha: 1, duration: 0.2, ease: 'none', paused: true });
    ScrollTrigger.create({
      trigger: hero,
      start: 'bottom 40%',
      onEnter: () => show.play(),
      onLeaveBack: () => show.reverse(),
    });
  });

  // Enlace activo de la navegación según la sección visible.
  const links = new Map<string, HTMLAnchorElement>();
  header.querySelectorAll<HTMLAnchorElement>('.site-nav a').forEach((a) => {
    links.set(a.hash.slice(1), a);
  });
  links.forEach((link, id) => {
    const section = document.getElementById(id);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (self.isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      },
    });
  });

  // Las fuentes cambian métricas → recalcular posiciones del FLIP.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

export function refreshHero(): void {
  ScrollTrigger.refresh();
}
