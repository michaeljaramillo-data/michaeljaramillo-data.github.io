/** Preferencia de movimiento reducido, compartida por todos los módulos. */
export const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion(): boolean {
  return reducedMotionQuery.matches;
}

/** Última posición conocida del puntero (ratón o dedo), en coordenadas de viewport. */
export const pointer = { x: -9999, y: -9999, active: false };

window.addEventListener(
  'pointermove',
  (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  },
  { passive: true },
);

document.documentElement.addEventListener('pointerleave', () => {
  pointer.active = false;
});
