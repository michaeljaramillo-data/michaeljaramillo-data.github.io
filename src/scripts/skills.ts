import { gsap } from 'gsap';
import { catVisit } from './cat';

/**
 * Habilidades interactivas.
 * - Botón de habilidad → despliega su «Dónde lo usé» dentro de la tarjeta (una abierta por tarjeta).
 *   La altura de la zona se anima; con prefers-reduced-motion el cambio es instantáneo.
 * - Hover / foco / tap en una tarjeta → el gato caminante va hasta ella y se pone el disfraz del grupo.
 *   Al salir (cursor fuera, foco fuera, tap fuera o la tarjeta sale de pantalla) se lo quita.
 */

const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initSkills(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-skill-card]'));
  if (!cards.length) return;

  cards.forEach((card) => initWhere(card));

  // ---------- Visita del gato ----------
  let active: HTMLElement | null = null;
  let hovered: HTMLElement | null = null;

  const go = (card: HTMLElement | null): void => {
    active = card;
    if (!card) {
      catVisit(null);
      return;
    }
    const r = card.getBoundingClientRect();
    catVisit({ x: r.left + r.width / 2, costume: card.dataset.costume ?? '' });
  };

  const leave = (card: HTMLElement): void => {
    if (active !== card) return;
    if (hovered === card || card.contains(document.activeElement)) return;
    go(null);
  };

  cards.forEach((card) => {
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hovered = card;
      go(card);
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (hovered === card) hovered = null;
      leave(card);
    });
    card.addEventListener('focusin', () => go(card));
    card.addEventListener('focusout', (e) => {
      if (card.contains(e.relatedTarget as Node | null)) return;
      // El foco aún no se ha movido del todo: comprobar en el siguiente frame.
      requestAnimationFrame(() => leave(card));
    });
    // Táctil: un tap en la tarjeta la visita.
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') go(card);
    });
  });

  // Tap fuera de cualquier tarjeta → se quita el disfraz.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !active) return;
    if (!(e.target as Element | null)?.closest('[data-skill-card]')) go(null);
  });

  // La tarjeta visitada sale de pantalla → se quita el disfraz.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting && en.target === active) {
        hovered = null;
        go(null);
      }
    });
  });
  cards.forEach((c) => io.observe(c));

  // Al redimensionar, la tarjeta visitada cambia de sitio.
  window.addEventListener('resize', () => {
    if (active) go(active);
  });
}

/** «Dónde lo usé»: una línea por tarjeta, la del botón pulsado. */
function initWhere(card: HTMLElement): void {
  const area = card.querySelector<HTMLElement>('[data-where-area]');
  const hint = card.querySelector<HTMLElement>('[data-where-hint]');
  const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-skill-btn]'));
  if (!area || !buttons.length) return;

  const panels = new Map<HTMLButtonElement, HTMLElement>();
  buttons.forEach((b) => {
    const p = document.getElementById(b.getAttribute('aria-controls') ?? '');
    if (p) {
      p.hidden = true;
      panels.set(b, p);
    }
  });

  const open = (btn: HTMLButtonElement | null): void => {
    const from = area.offsetHeight;
    buttons.forEach((b) => {
      const on = b === btn;
      b.setAttribute('aria-expanded', String(on));
      const p = panels.get(b);
      if (p) p.hidden = !on;
    });
    if (hint) hint.hidden = Boolean(btn);

    if (reduced()) return;
    const to = area.offsetHeight;
    gsap.killTweensOf(area);
    gsap.fromTo(
      area,
      { height: from },
      { height: to, duration: 0.28, ease: 'power2.out', clearProps: 'height', overwrite: true },
    );
    const shown = btn ? panels.get(btn) : hint;
    if (shown) gsap.fromTo(shown, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' });
  };

  buttons.forEach((b) => {
    b.addEventListener('click', () => open(b.getAttribute('aria-expanded') === 'true' ? null : b));
  });
}
