import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «Cómo trabajo»: el pipeline se enciende etapa a etapa con el scroll (scrub, sin pin)
 * y, al completarse, unos datos circulan por las conexiones en bucle.
 * - El HTML/CSS ya trae el estado final: sin JS o con movimiento reducido se ve completo y quieto.
 * - Los datos que circulan solo se animan con la sección en pantalla (y rAF se detiene con la pestaña oculta).
 * - ≥1101 px: horizontal (scaleX / xPercent); por debajo: vertical (scaleY / yPercent).
 */
export function initProcess(): void {
  const flow = document.querySelector<HTMLElement>('[data-flow]');
  if (!flow) return;
  const stages = Array.from(flow.querySelectorAll<HTMLElement>('[data-flow-stage]'));
  if (!stages.length) return;

  const mm = gsap.matchMedia();
  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1101px)' },
    (context) => {
      const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;

      const tracks = flow.querySelectorAll<HTMLElement>('[data-flow-track]');

      // ---------- Encendido por etapas, ligado al scroll ----------
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: flow,
          start: wide ? 'top 78%' : 'top 72%',
          end: wide ? 'bottom 58%' : 'bottom 62%',
          scrub: 0.6,
        },
      });

      stages.forEach((stage, i) => {
        const node = stage.querySelector('[data-flow-node]');
        const glow = stage.querySelector('[data-flow-glow]');
        const body = stage.querySelector('[data-flow-body]');
        const fill = stage.querySelector('[data-flow-fill]');

        tl.fromTo(node, { scale: 0.82 }, { scale: 1, duration: 0.35, ease: 'back.out(2.5)' }, i)
          .fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.3 }, i)
          .fromTo(body, { opacity: 0.3 }, { opacity: 1, duration: 0.4 }, i);
        if (fill) {
          tl.fromTo(
            fill,
            wide ? { scaleX: 0 } : { scaleY: 0 },
            { ...(wide ? { scaleX: 1 } : { scaleY: 1 }), duration: 0.65, ease: 'power1.inOut' },
            i + 0.35,
          );
        }
      });
      tl.fromTo(tracks, { opacity: 0 }, { opacity: 1, duration: 0.3 });

      // ---------- Datos circulando (solo con la sección visible) ----------
      const pulses = gsap.timeline({ paused: true });
      tracks.forEach((track, i) => {
        pulses.fromTo(
          track,
          wide ? { xPercent: -100 } : { yPercent: -100 },
          { ...(wide ? { xPercent: 100 } : { yPercent: 100 }), duration: 2.4, ease: 'none', repeat: -1 },
          i * 0.37,
        );
      });
      ScrollTrigger.create({
        trigger: flow,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? pulses.play() : pulses.pause()),
      });

      return () => pulses.kill();
    },
  );
}
