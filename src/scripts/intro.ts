import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(SplitText, ScrollTrigger);

/**
 * Entrada orquestada del hero: nombre y titular por palabras con máscara,
 * luego subtítulo, botones e idioma. Al terminar se revierte el split
 * (el texto vuelve a ser un nodo normal para i18n y para el FLIP del header)
 * y se activan los botones magnéticos.
 * Con prefers-reduced-motion no hay entrada (contenido visible desde el inicio).
 */
const clearPending = (): void => document.documentElement.classList.remove('intro-pending');

export function initIntro(onDone: () => void): void {
  const name = document.querySelector<HTMLElement>('[data-hero-name]');
  const lede = document.querySelector<HTMLElement>('.hero__lede');
  const sub = document.querySelector<HTMLElement>('.hero__sub');
  const buttons = document.querySelectorAll<HTMLElement>('.hero__actions [data-magnetic]');
  const lang = document.querySelector<HTMLElement>('.hero__bar .lang-toggle');
  if (!name || !lede || !sub) {
    clearPending();
    return onDone();
  }

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Solo al cargar arriba del todo: si se recarga a mitad de página, no hay intro.
    if (window.scrollY > 40) {
      clearPending();
      onDone();
      return;
    }
    const nameSplit = SplitText.create(name, { type: 'words', mask: 'words' });
    const ledeSplit = SplitText.create(lede, { type: 'words', mask: 'words' });
    const subSplit = SplitText.create(sub, { type: 'words', mask: 'words' });

    gsap
      .timeline({
        delay: 0.15,
        onComplete: () => {
          nameSplit.revert();
          ledeSplit.revert();
          subSplit.revert();
          ScrollTrigger.refresh();
          onDone();
        },
      })
      .from(nameSplit.words, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.09 })
      .from(ledeSplit.words, { yPercent: 105, duration: 0.7, ease: 'power3.out', stagger: 0.022 }, 0.3)
      .from(subSplit.words, { yPercent: 105, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.012 }, 0.55)
      .from(buttons, { y: 14, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.07 }, 0.75)
      .from(lang, { opacity: 0, duration: 0.4, ease: 'power1.out' }, 0.85);
    // Los .from() ya dejaron todo en su estado inicial: se puede mostrar el hero.
    clearPending();
  });
  mm.add('(prefers-reduced-motion: reduce)', () => {
    clearPending();
    onDone();
  });
}

/** Botones magnéticos: se acercan un poco al cursor (solo ratón y con movimiento). */
export function initMagnetic(): void {
  const mm = gsap.matchMedia();
  mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-magnetic]'));
    const handlers = items.map((item) => {
      const xTo = gsap.quickTo(item, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(item, 'y', { duration: 0.35, ease: 'power3.out' });
      const move = (e: PointerEvent): void => {
        const r = item.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
      };
      const leave = (): void => {
        xTo(0);
        yTo(0);
      };
      item.addEventListener('pointermove', move);
      item.addEventListener('pointerleave', leave);
      return () => {
        item.removeEventListener('pointermove', move);
        item.removeEventListener('pointerleave', leave);
      };
    });
    return () => handlers.forEach((fn) => fn());
  });
}

/** Foco de luz que sigue al cursor dentro de las tarjetas (CSS --mx/--my). */
export function initCardLight(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}
