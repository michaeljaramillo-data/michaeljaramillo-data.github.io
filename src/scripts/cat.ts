import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { pointer } from './motion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Gato negro.
 * Estados del gato de abajo: 'sit' (sentado, parpadea y mueve la cola), 'walk' (camina con el scroll),
 * 'look' (cursor encima: mira y mueve las orejas).
 * - Bajar → camina a la derecha; subir → a la izquierda. ~600 ms sin scroll → se sienta.
 * - Los ojos (también los del logo) siguen el cursor en dispositivos con ratón.
 * - Móvil / táctil: solo reacciona al scroll.
 * - prefers-reduced-motion: sentado y estático.
 */

type CatState = 'sit' | 'walk' | 'look';

const MAX_X = 5; // desplazamiento máximo de la pupila (unidades de la cabeza)
const MAX_Y = 2.6;
const REACH = 320; // px a partir de los cuales la pupila llega al tope
const IDLE_MS = 600;

function origin(el: Element): string {
  return (el as HTMLElement | SVGElement).dataset.origin ?? '0 0';
}

export function initCats(): void {
  const walker = document.querySelector<HTMLElement>('[data-cat-walker]');
  const mm = gsap.matchMedia();

  mm.add(
    {
      reduce: '(prefers-reduced-motion: reduce)',
      motion: '(prefers-reduced-motion: no-preference)',
      fine: '(hover: hover) and (pointer: fine)',
    },
    (context) => {
      const { reduce, fine } = context.conditions as { reduce: boolean; fine: boolean };
      if (reduce) return; // sentado y estático (estado inicial del CSS)

      const cleanups: Array<() => void> = [];
      let facing = 1; // 1 → derecha, -1 → izquierda

      // ---------- Ojos que siguen el cursor ----------
      if (fine) {
        const eyes = Array.from(document.querySelectorAll<SVGGElement>('[data-cat-eye]')).flatMap((eye) => {
          const iris = eye.querySelector<SVGGraphicsElement>('.cat__iris');
          const pupil = eye.querySelector<SVGGraphicsElement>('[data-cat-pupil]');
          if (!iris || !pupil) return [];
          return [
            {
              iris,
              mirrored: Boolean(walker?.contains(eye)),
              setX: gsap.quickTo(pupil, 'x', { duration: 0.45, ease: 'power3.out' }),
              setY: gsap.quickTo(pupil, 'y', { duration: 0.45, ease: 'power3.out' }),
            },
          ];
        });

        let queued = false;
        const track = (): void => {
          queued = false;
          for (const eye of eyes) {
            const r = eye.iris.getBoundingClientRect();
            if (!pointer.active || r.width === 0) {
              eye.setX(0);
              eye.setY(0);
              continue;
            }
            const dx = pointer.x - (r.left + r.width / 2);
            const dy = pointer.y - (r.top + r.height / 2);
            const d = Math.hypot(dx, dy) || 1;
            const k = Math.min(1, d / REACH);
            // Dentro del gato volteado el eje x está invertido.
            eye.setX((dx / d) * MAX_X * k * (eye.mirrored ? facing : 1));
            eye.setY((dy / d) * MAX_Y * k);
          }
        };
        const queue = (): void => {
          if (!queued) {
            queued = true;
            requestAnimationFrame(track);
          }
        };
        window.addEventListener('pointermove', queue, { passive: true });
        window.addEventListener('scroll', queue, { passive: true });
        document.documentElement.addEventListener('pointerleave', queue);
        cleanups.push(() => {
          window.removeEventListener('pointermove', queue);
          window.removeEventListener('scroll', queue);
          document.documentElement.removeEventListener('pointerleave', queue);
        });
      }

      // ---------- Parpadeo (logo + gato sentado) ----------
      const eyeGroups = Array.from(document.querySelectorAll<SVGGElement>('[data-cat-eye]'));
      gsap.set(eyeGroups, { transformOrigin: '50% 50%' });
      let blinkCall: gsap.core.Tween | undefined;
      let state: CatState = 'sit';
      const blink = (): void => {
        if (state !== 'walk') {
          const tl = gsap.timeline();
          tl.to(eyeGroups, { scaleY: 0.08, duration: 0.07, ease: 'power2.in' }).to(eyeGroups, {
            scaleY: 1,
            duration: 0.14,
            ease: 'power2.out',
          });
          if (Math.random() < 0.2) {
            tl.to(eyeGroups, { scaleY: 0.08, duration: 0.07, ease: 'power2.in' }, '+=0.08').to(eyeGroups, {
              scaleY: 1,
              duration: 0.14,
              ease: 'power2.out',
            });
          }
        }
        blinkCall = gsap.delayedCall(2.5 + Math.random() * 4.5, blink);
      };
      blinkCall = gsap.delayedCall(1.8, blink);
      cleanups.push(() => blinkCall?.kill());

      if (!walker) return () => cleanups.forEach((fn) => fn());

      // ---------- Gato de abajo ----------
      const flip = walker.querySelector<HTMLElement>('[data-cat-flip]')!;
      const sitSvg = walker.querySelector<SVGSVGElement>('[data-pose="sit"]')!;
      const walkSvg = walker.querySelector<SVGSVGElement>('[data-pose="walk"]')!;
      const legs = (name: string) => walkSvg.querySelector<SVGLineElement>(`[data-cat-leg="${name}"]`)!;
      const pairA = [legs('near-front'), legs('far-back')];
      const pairB = [legs('near-back'), legs('far-front')];
      const allLegs = [...pairA, ...pairB];
      const bob = walkSvg.querySelector<SVGGElement>('[data-cat-bob]')!;
      const sitTail = sitSvg.querySelector<SVGGElement>('[data-cat-tail]')!;
      const walkTail = walkSvg.querySelector<SVGGElement>('[data-cat-tail]')!;
      const ears = Array.from(walker.querySelectorAll<SVGGElement>('[data-cat-ear]'));
      const pupils = Array.from(walker.querySelectorAll<SVGEllipseElement>('[data-cat-pupil]'));

      allLegs.forEach((leg) => gsap.set(leg, { svgOrigin: origin(leg) }));
      ears.forEach((ear) => gsap.set(ear, { svgOrigin: origin(ear) }));
      gsap.set([sitTail, walkTail], { svgOrigin: (_i: number, el: Element) => origin(el) });
      gsap.set(pupils, { transformOrigin: '50% 50%' });

      // Ciclo de patas (pares diagonales en oposición) + leve rebote.
      const STEP = 0.28;
      const walkTl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: 'sine.inOut', duration: STEP } });
      walkTl
        .fromTo(pairA, { rotation: 22 }, { rotation: -22 }, 0)
        .fromTo(pairB, { rotation: -22 }, { rotation: 22 }, 0)
        .to(pairA, { rotation: 22 }, STEP)
        .to(pairB, { rotation: -22 }, STEP)
        .fromTo(bob, { y: 0 }, { y: -3, duration: STEP / 2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
        .fromTo(walkTail, { rotation: -6 }, { rotation: 6, duration: STEP, yoyo: true, repeat: 1 }, 0);

      // Cola del gato sentado.
      const sitTailTween = gsap.fromTo(
        sitTail,
        { rotation: -4 },
        { rotation: 7, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 },
      );

      const setPoseVisible = (walk: boolean): void => {
        // Cruce corto con un poco de blur para fundir las dos poses (emil-design-eng).
        gsap.to(walk ? walkSvg : sitSvg, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power2.out' });
        gsap.to(walk ? sitSvg : walkSvg, { autoAlpha: 0, filter: 'blur(2px)', duration: 0.16, ease: 'power2.out' });
      };

      const twitchEars = (): void => {
        // Cada cabeza tiene oreja izquierda y derecha, en ese orden.
        const left = ears.filter((_, i) => i % 2 === 0);
        const right = ears.filter((_, i) => i % 2 === 1);
        gsap
          .timeline()
          .to(left, { rotation: -14, duration: 0.09, ease: 'power2.out' })
          .to(left, { rotation: 0, duration: 0.18, ease: 'power2.out' })
          .to(right, { rotation: 14, duration: 0.09, ease: 'power2.out' }, 0.12)
          .to(right, { rotation: 0, duration: 0.18, ease: 'power2.out' }, 0.21);
      };

      const setState = (next: CatState): void => {
        if (next === state) return;
        const prev = state;
        state = next;
        if (next === 'walk') {
          sitTailTween.pause();
          walkTl.play();
          setPoseVisible(true);
          gsap.to(pupils, { scaleX: 1, scaleY: 1, duration: 0.2 });
        } else {
          if (prev === 'walk') {
            walkTl.pause();
            gsap.to(allLegs, { rotation: 0, duration: 0.2, ease: 'power2.out' });
            gsap.to(bob, { y: 0, duration: 0.2 });
            setPoseVisible(false);
            sitTailTween.play();
          }
          if (next === 'look') {
            twitchEars();
            gsap.to(pupils, { scaleX: 1.7, scaleY: 1.08, duration: 0.25, ease: 'power2.out' });
          } else {
            gsap.to(pupils, { scaleX: 1, scaleY: 1, duration: 0.3, ease: 'power2.out' });
          }
        }
      };

      // Posición: el recorrido horizontal sigue el progreso del scroll de la página.
      const xTo = gsap.quickTo(walker, 'x', { duration: 0.7, ease: 'power3.out' });
      const maxX = (): number => Math.max(0, window.innerWidth - walker.offsetWidth - 8);
      let idleTimer = 0;
      let hovering = false;

      const st = ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          xTo(self.progress * maxX());
          const dir = self.direction >= 0 ? 1 : -1;
          if (dir !== facing) {
            facing = dir;
            gsap.set(flip, { scaleX: facing });
          }
          const v = Math.abs(self.getVelocity());
          walkTl.timeScale(gsap.utils.clamp(0.7, 2.2, v / 900));
          setState('walk');
          window.clearTimeout(idleTimer);
          idleTimer = window.setTimeout(() => setState(hovering ? 'look' : 'sit'), IDLE_MS);
        },
        onRefresh: (self) => gsap.set(walker, { x: self.progress * maxX() }),
      });
      gsap.set(walker, { x: st.progress * maxX() });

      // Cursor encima: mira y mueve las orejas.
      const onEnter = (): void => {
        hovering = true;
        if (state === 'walk') twitchEars();
        else setState('look');
      };
      const onLeave = (): void => {
        hovering = false;
        if (state === 'look') setState('sit');
      };
      if (fine) {
        walker.addEventListener('pointerenter', onEnter);
        walker.addEventListener('pointerleave', onLeave);
      }

      cleanups.push(() => {
        window.clearTimeout(idleTimer);
        walker.removeEventListener('pointerenter', onEnter);
        walker.removeEventListener('pointerleave', onLeave);
        st.kill();
        walkTl.kill();
        sitTailTween.kill();
      });

      return () => cleanups.forEach((fn) => fn());
    },
  );
}
