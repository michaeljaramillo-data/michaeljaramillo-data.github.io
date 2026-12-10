import { initNodes } from './nodes';
import { prefersReducedMotion, reducedMotionQuery } from './motion';

/**
 * Elige el fondo:
 * - Por defecto, campo de puntos 3D (Three.js, cargado bajo demanda).
 * - `?bg=nodes`, sin WebGL, o si se pierde el contexto: red de nodos en canvas 2D.
 */

function webglAvailable(): boolean {
  try {
    const test = document.createElement('canvas');
    return Boolean(test.getContext('webgl2') || test.getContext('webgl'));
  } catch {
    return false;
  }
}

export function initBackground(canvas: HTMLCanvasElement, getState: () => number, labels?: HTMLElement | null): void {
  const wantNodes = new URLSearchParams(window.location.search).get('bg') === 'nodes';

  // Un canvas que ya tuvo contexto WebGL no admite 2D: se sustituye por uno nuevo.
  const fallback = (): void => {
    const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
    canvas.replaceWith(fresh);
    initNodes(fresh);
  };

  if (wantNodes || !webglAvailable()) {
    initNodes(canvas);
    return;
  }

  import('./field')
    .then(({ initField }) => {
      const field = initField(canvas, { reduced: prefersReducedMotion(), getState, labels });
      if (!field) {
        fallback();
        return;
      }
      reducedMotionQuery.addEventListener('change', () => field.setReduced(prefersReducedMotion()));
      canvas.addEventListener(
        'webglcontextlost',
        (e) => {
          e.preventDefault();
          field.dispose();
          fallback();
        },
        { once: true },
      );
    })
    .catch(fallback);
}
