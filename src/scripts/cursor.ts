import { gsap } from 'gsap';

/**
 * Cursor personalizado sutil: anillo lima que sigue al puntero y crece sobre
 * elementos interactivos. Complementa al cursor del sistema (no lo oculta).
 * Solo con ratón y sin prefers-reduced-motion.
 */
export function initCursor(): void {
  const ring = document.querySelector<HTMLElement>('[data-cursor-ring]');
  if (!ring) return;
  const mm = gsap.matchMedia();
  mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const xTo = gsap.quickTo(ring, 'x', { duration: 0.18, ease: 'power3.out' });
    const yTo = gsap.quickTo(ring, 'y', { duration: 0.18, ease: 'power3.out' });
    let visible = false;
    let hot = false;

    const move = (e: PointerEvent): void => {
      if (e.pointerType !== 'mouse') return;
      if (!visible) {
        visible = true;
        gsap.set(ring, { x: e.clientX, y: e.clientY });
        gsap.to(ring, { opacity: 1, duration: 0.2 });
      }
      xTo(e.clientX);
      yTo(e.clientY);
      const interactive = (e.target as Element | null)?.closest?.('a, button, [data-cat-walker], [data-cursor]');
      if (Boolean(interactive) !== hot) {
        hot = Boolean(interactive);
        gsap.to(ring, {
          scale: hot ? 1.75 : 1,
          borderColor: hot ? 'rgba(207, 224, 92, 1)' : 'rgba(207, 224, 92, 0.75)',
          duration: 0.2,
          ease: 'power2.out',
        });
      }
    };
    const leave = (): void => {
      visible = false;
      gsap.to(ring, { opacity: 0, duration: 0.2 });
    };
    const down = (): void => {
      gsap.to(ring, { scale: hot ? 1.5 : 0.85, duration: 0.1 });
    };
    const up = (): void => {
      gsap.to(ring, { scale: hot ? 1.75 : 1, duration: 0.18, ease: 'power2.out' });
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      gsap.set(ring, { opacity: 0 });
    };
  });
}
