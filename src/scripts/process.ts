import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «Cómo trabajo» (maestro-detalle):
 * - Selección de patrón: un botón abierto a la vez (aria-expanded). En escritorio el panel cambia en su
 *   celda sin mover nada; en ≤960 px se despliega bajo el botón y se compensa el scroll para que el
 *   botón pulsado no salte. Flechas ↑/↓, Inicio y Fin mueven el foco entre patrones.
 * - Pipeline medallón: con el scroll se encienden icono, anillo y línea de cada etapa (el texto
 *   nunca se atenúa). Al completarse, unos datos circulan por las líneas, solo si el panel está
 *   abierto y en pantalla (rAF se detiene además con la pestaña oculta).
 * - Con prefers-reduced-motion: sin animación de scroll ni datos circulando; todo en su estado final.
 */
export function initProcess(): void {
  const root = document.querySelector<HTMLElement>('[data-patterns]');
  if (!root) return;

  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pattern-btn]'));
  const panelOf = (btn: HTMLButtonElement): HTMLElement | null =>
    document.getElementById(btn.getAttribute('aria-controls') ?? '');
  const flow = root.querySelector<HTMLElement>('[data-flow]');
  const flowPanel = flow?.closest<HTMLElement>('[data-pattern-panel]') ?? null;

  let pulses: gsap.core.Timeline | null = null;
  let flowOnScreen = false;
  const syncPulses = (): void => {
    if (!pulses) return;
    if (flowOnScreen && flowPanel?.classList.contains('is-active')) pulses.play();
    else pulses.pause();
  };

  // ---------- Selección ----------
  const desktop = window.matchMedia('(min-width: 961px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const panels = buttons.map(panelOf).filter((el): el is HTMLElement => Boolean(el));

  const select = (btn: HTMLButtonElement): void => {
    if (btn.getAttribute('aria-expanded') === 'true') return;
    const before = btn.getBoundingClientRect().top;
    const prev = panels.find((el) => el.classList.contains('is-active'));
    const prevHeight = prev?.getBoundingClientRect().height ?? 0;
    gsap.killTweensOf(panels);
    gsap.set(panels, { clearProps: 'height,overflow' });

    buttons.forEach((b) => {
      const open = b === btn;
      b.setAttribute('aria-expanded', String(open));
      panelOf(b)?.classList.toggle('is-active', open);
    });
    const next = panelOf(btn);

    // Escritorio: el panel pasa de la altura anterior a la suya con una transición corta.
    // Con movimiento reducido el cambio es instantáneo.
    if (desktop.matches && !reduced.matches && next && prevHeight) {
      const nextHeight = next.getBoundingClientRect().height;
      gsap.fromTo(
        next,
        { height: prevHeight, overflow: 'hidden' },
        {
          height: nextHeight,
          duration: 0.32,
          ease: 'power2.out',
          clearProps: 'height,overflow',
          onComplete: () => ScrollTrigger.refresh(),
        },
      );
      gsap.fromTo(next.querySelector('.pattern__inner'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', clearProps: 'opacity,transform' });
    }

    // Acordeón (móvil): al cerrarse el panel de arriba, mantener el botón pulsado donde estaba.
    if (!desktop.matches) {
      const shift = btn.getBoundingClientRect().top - before;
      if (Math.abs(shift) > 1) window.scrollTo({ top: window.scrollY + shift, behavior: 'instant' });
    }
    ScrollTrigger.refresh();
    syncPulses();
  };

  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => select(btn));
    btn.addEventListener('keydown', (e) => {
      const last = buttons.length - 1;
      const to =
        e.key === 'ArrowDown' ? (i === last ? 0 : i + 1)
        : e.key === 'ArrowUp' ? (i === 0 ? last : i - 1)
        : e.key === 'Home' ? 0
        : e.key === 'End' ? last
        : -1;
      if (to < 0) return;
      e.preventDefault();
      buttons[to]?.focus();
    });
  });

  if (!flow) return;

  // ---------- Pipeline medallón ----------
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const stages = Array.from(flow.querySelectorAll<HTMLElement>('[data-flow-stage]'));
    const tracks = flow.querySelectorAll<HTMLElement>('[data-flow-track]');

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: flow, start: 'top 75%', end: 'bottom 60%', scrub: 0.6 },
    });
    stages.forEach((stage, i) => {
      tl.fromTo(stage.querySelector('[data-flow-node]'), { scale: 0.84 }, { scale: 1, duration: 0.35, ease: 'back.out(2.5)' }, i)
        .fromTo(stage.querySelector('[data-flow-glow]'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, i)
        .fromTo(stage.querySelector('[data-flow-icon]'), { opacity: 0.4 }, { opacity: 1, duration: 0.3 }, i);
      const fill = stage.querySelector('[data-flow-fill]');
      if (fill) tl.fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: 0.65, ease: 'power1.inOut' }, i + 0.35);
    });
    tl.fromTo(tracks, { opacity: 0 }, { opacity: 1, duration: 0.3 });

    pulses = gsap.timeline({ paused: true });
    tracks.forEach((track, i) => {
      pulses?.fromTo(track, { yPercent: -100 }, { yPercent: 100, duration: 2.4, ease: 'none', repeat: -1 }, i * 0.37);
    });
    ScrollTrigger.create({
      trigger: flow,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        flowOnScreen = self.isActive;
        syncPulses();
      },
    });

    return () => {
      pulses?.kill();
      pulses = null;
    };
  });
}
