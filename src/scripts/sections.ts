import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Transiciones por scroll entre secciones, sin pin ni bloqueo del scroll:
 * - Entrada: los elementos [data-reveal] aparecen escalonados (opacity + y).
 * - Salida: el contenido de la sección se desvanece, sube y se desenfoca levemente (scrub).
 * Se anima `opacity` (no `autoAlpha`) para que nada deje de ser enfocable con teclado.
 * Con prefers-reduced-motion: solo fundidos simples de entrada.
 *
 * También expone el estado del fondo (0 inicio · 1 proyectos · 2 cómo trabajo).
 */

const stateTriggers: ScrollTrigger[] = [];

export function backgroundState(): number {
  let s = 0;
  for (const st of stateTriggers) s += st.progress;
  return s;
}

export function initSections(): void {
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));

  // Estado del fondo: cada sección marcada suma 0→1 mientras entra en pantalla.
  sections
    .filter((s) => s.dataset.bgState)
    .forEach((section) => {
      stateTriggers.push(
        ScrollTrigger.create({
          trigger: section,
          start: 'top 85%',
          end: 'top 25%',
        }),
      );
    });

  const mm = gsap.matchMedia();

  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' },
    (context) => {
      const reduce = Boolean(context.conditions?.reduce);

      sections.forEach((section) => {
        const items = section.querySelectorAll<HTMLElement>('[data-reveal]');
        const inner = section.querySelector<HTMLElement>('[data-section-inner]');

        // Entrada escalonada.
        const enter = gsap.fromTo(
          items,
          reduce ? { opacity: 0 } : { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: reduce ? 0.3 : 0.6,
            ease: reduce ? 'none' : 'power3.out',
            stagger: reduce ? 0 : { each: 0.06, ease: 'power1.in' },
            paused: true,
          },
        );
        ScrollTrigger.create({
          trigger: section,
          start: 'top 78%',
          onEnter: () => enter.play(),
          onLeaveBack: () => enter.reverse(),
        });

        // Si llega el foco de teclado antes que el scroll, mostrar sin esperar.
        section.addEventListener('focusin', () => enter.progress(1));

        // Salida (solo con movimiento permitido).
        if (!reduce && inner) {
          gsap.to(inner, {
            opacity: 0.08,
            y: -48,
            filter: 'blur(4px)',
            ease: 'power1.in',
            scrollTrigger: {
              trigger: section,
              start: 'bottom 55%',
              end: 'bottom 5%',
              scrub: true,
            },
          });
        }
      });
    },
  );
}
