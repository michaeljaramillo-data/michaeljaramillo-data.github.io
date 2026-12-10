import { gsap } from 'gsap';
import { pointer } from './motion';

/**
 * Gato negro: ojos que siguen el puntero, parpadeo y cola.
 * Con prefers-reduced-motion: las pupilas se colocan sin interpolar,
 * sin parpadeo ni balanceo de cola.
 */

const MAX_X = 5; // desplazamiento máximo de la pupila, en unidades del SVG
const MAX_Y = 2.6;
const REACH = 320; // px de pantalla a partir de los cuales la pupila llega al tope

interface Eye {
  iris: SVGGraphicsElement;
  setX: (v: number) => void;
  setY: (v: number) => void;
}

export function initCats(): void {
  const cats = Array.from(document.querySelectorAll<SVGSVGElement>('[data-cat]'));
  if (!cats.length) return;

  const mm = gsap.matchMedia();

  mm.add(
    { reduce: '(prefers-reduced-motion: reduce)', motion: '(prefers-reduced-motion: no-preference)' },
    (context) => {
      const reduce = Boolean(context.conditions?.reduce);
      const eyes: Eye[] = [];

      cats.forEach((cat) => {
        cat.querySelectorAll<SVGGElement>('[data-cat-eye]').forEach((eye) => {
          const iris = eye.querySelector<SVGGraphicsElement>('.cat__iris');
          const pupil = eye.querySelector<SVGGraphicsElement>('[data-cat-pupil]');
          if (!iris || !pupil) return;
          if (reduce) {
            eyes.push({
              iris,
              setX: (v) => gsap.set(pupil, { x: v }),
              setY: (v) => gsap.set(pupil, { y: v }),
            });
          } else {
            eyes.push({
              iris,
              setX: gsap.quickTo(pupil, 'x', { duration: 0.45, ease: 'power3.out' }),
              setY: gsap.quickTo(pupil, 'y', { duration: 0.45, ease: 'power3.out' }),
            });
          }
        });
      });

      let queued = false;
      function track(): void {
        queued = false;
        for (const eye of eyes) {
          if (!pointer.active) {
            eye.setX(0);
            eye.setY(0);
            continue;
          }
          const r = eye.iris.getBoundingClientRect();
          if (r.width === 0) continue; // gato oculto
          const dx = pointer.x - (r.left + r.width / 2);
          const dy = pointer.y - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy) || 1;
          const k = Math.min(1, d / REACH);
          eye.setX((dx / d) * MAX_X * k);
          eye.setY((dy / d) * MAX_Y * k);
        }
      }
      const queue = (): void => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(track);
        }
      };

      window.addEventListener('pointermove', queue, { passive: true });
      window.addEventListener('scroll', queue, { passive: true });
      document.documentElement.addEventListener('pointerleave', queue);

      // Parpadeo y cola solo con movimiento permitido.
      let blinkCall: gsap.core.Tween | undefined;
      if (!reduce) {
        const eyeGroups = cats.flatMap((c) => Array.from(c.querySelectorAll('[data-cat-eye]')));
        gsap.set(eyeGroups, { transformOrigin: '50% 50%' });

        const blink = (): void => {
          const double = Math.random() < 0.2;
          const tl = gsap.timeline();
          tl.to(eyeGroups, { scaleY: 0.08, duration: 0.07, ease: 'power2.in' }).to(eyeGroups, {
            scaleY: 1,
            duration: 0.14,
            ease: 'power2.out',
          });
          if (double) {
            tl.to(eyeGroups, { scaleY: 0.08, duration: 0.07, ease: 'power2.in' }, '+=0.08').to(eyeGroups, {
              scaleY: 1,
              duration: 0.14,
              ease: 'power2.out',
            });
          }
          blinkCall = gsap.delayedCall(2.5 + Math.random() * 4.5, blink);
        };
        blinkCall = gsap.delayedCall(1.8, blink);

        document.querySelectorAll<SVGGElement>('[data-cat-tail]').forEach((tail) => {
          gsap.set(tail, { svgOrigin: '138 224', rotation: -4 });
          gsap.to(tail, { rotation: 7, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        });
      }

      return () => {
        window.removeEventListener('pointermove', queue);
        window.removeEventListener('scroll', queue);
        document.documentElement.removeEventListener('pointerleave', queue);
        blinkCall?.kill();
      };
    },
  );
}
