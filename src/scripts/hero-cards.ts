import { gsap } from 'gsap';
import { pointer } from './motion';
import { currentLang, type Lang } from './i18n';
import { DEMO_SERIES, DEMO_KPI, DEMO_DELTA, chartPaths } from '../data/demo';

/**
 * Tarjetas flotantes del hero (datos FICTICIOS):
 * - gráfico que se dibuja y luego cambia suavemente cada pocos segundos,
 * - KPI que cuenta hacia arriba,
 * - consulta SQL con efecto de escritura,
 * - parallax con el cursor (solo ratón) y entrada escalonada.
 * El HTML trae el estado final: sin JS o con movimiento reducido se ve completo y quieto.
 */

let kpiValue = DEMO_KPI;
const fmtInt = (lang: Lang, n: number): string => new Intl.NumberFormat(lang).format(Math.round(n));
const fmtDelta = (lang: Lang): string =>
  `+${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(DEMO_DELTA)} %`;

function renderKpi(): void {
  const lang = currentLang();
  const kpi = document.querySelector<HTMLElement>('[data-kpi]');
  const delta = document.querySelector<HTMLElement>('[data-kpi-delta]');
  if (kpi) kpi.textContent = fmtInt(lang, kpiValue);
  if (delta) delta.textContent = fmtDelta(lang);
}

/** Llamar tras cambiar de idioma: formatea los números con el separador correcto. */
export function refreshHeroCards(): void {
  renderKpi();
}

/** Recoge los nodos de texto del SQL y los vacía; devuelve una función que escribe n caracteres. */
function prepareTyping(code: HTMLElement): { total: number; write: (n: number) => void } {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const texts = nodes.map((n) => n.data);
  const total = texts.reduce((a, t) => a + t.length, 0);
  const write = (n: number): void => {
    let left = Math.round(n);
    nodes.forEach((node, i) => {
      const full = texts[i] ?? '';
      const take = Math.max(0, Math.min(full.length, left));
      node.data = full.slice(0, take);
      left -= full.length;
    });
  };
  return { total, write };
}

export function initHeroCards(): void {
  const visual = document.querySelector<HTMLElement>('[data-hero-visual]');
  if (!visual) return;
  renderKpi();

  const mm = gsap.matchMedia();
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      fine: '(hover: hover) and (pointer: fine)',
      wide: '(min-width: 961px)',
    },
    (context) => {
      const { motion, fine, wide } = context.conditions as { motion: boolean; fine: boolean; wide: boolean };
      if (!motion) {
        kpiValue = DEMO_KPI;
        renderKpi();
        return;
      }
      const cleanups: Array<() => void> = [];
      const cards = Array.from(visual.querySelectorAll<HTMLElement>('[data-hcard]'));
      const line = visual.querySelector<SVGPathElement>('[data-chart-line]');
      const area = visual.querySelector<SVGPathElement>('[data-chart-area]');
      const dot = visual.querySelector<SVGCircleElement>('[data-chart-dot]');
      const code = visual.querySelector<HTMLElement>('[data-sql]');
      const atTop = window.scrollY < 40;

      // ---------- Entrada escalonada ----------
      const tl = gsap.timeline({ delay: atTop ? 0.55 : 0 });
      tl.from(cards, {
        autoAlpha: 0,
        y: 28,
        scale: 0.96,
        filter: 'blur(6px)',
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.12,
        clearProps: 'filter',
      });

      // Gráfico: la línea se dibuja, el área aparece y el punto final salta.
      if (line && area && dot) {
        const len = line.getTotalLength();
        tl.fromTo(
          line,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' },
          0.25,
        )
          .from(area, { opacity: 0, duration: 0.6, ease: 'power1.out' }, 0.75)
          .from(dot, { scale: 0, transformOrigin: '50% 50%', duration: 0.35, ease: 'back.out(3)' }, 1.25);

        // Después, cada pocos segundos la serie (inventada) se mueve un poco.
        let series = [...DEMO_SERIES];
        const step = (): void => {
          series = series.map((v, i) => gsap.utils.clamp(24, 86, v + gsap.utils.random(-5, 5) + (i > 8 ? 1 : 0)));
          const p = chartPaths(series);
          gsap.to(line, { attr: { d: p.line }, duration: 1.2, ease: 'power2.inOut' });
          gsap.to(area, { attr: { d: p.area }, duration: 1.2, ease: 'power2.inOut' });
          gsap.to(dot, { attr: { cx: p.last.x, cy: p.last.y }, duration: 1.2, ease: 'power2.inOut' });
          morph = gsap.delayedCall(gsap.utils.random(3.2, 4.6), step);
        };
        let morph = gsap.delayedCall(4, step);
        cleanups.push(() => morph.kill());
      }

      // KPI: cuenta de 0 al valor.
      const counter = { v: 0 };
      tl.to(
        counter,
        {
          v: DEMO_KPI,
          duration: 1.6,
          ease: 'power3.out',
          onUpdate: () => {
            kpiValue = counter.v;
            renderKpi();
          },
        },
        0.35,
      );

      // SQL: escritura carácter a carácter.
      if (code) {
        const typing = prepareTyping(code);
        typing.write(0);
        const t = { n: 0 };
        tl.to(t, { n: typing.total, duration: typing.total * 0.022, ease: 'none', onUpdate: () => typing.write(t.n) }, 0.6);
        cleanups.push(() => typing.write(typing.total));
      }
      cleanups.push(() => {
        tl.kill();
        kpiValue = DEMO_KPI;
        renderKpi();
      });

      // ---------- Parallax con el cursor (solo ratón y escritorio ancho) ----------
      if (fine && wide) {
        const floats = Array.from(visual.querySelectorAll<HTMLElement>('[data-depth]')).map((el) => ({
          depth: Number(el.dataset.depth ?? 1),
          x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }),
          y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }),
        }));
        const onMove = (): void => {
          if (!pointer.active) return;
          const nx = pointer.x / window.innerWidth - 0.5;
          const ny = pointer.y / window.innerHeight - 0.5;
          floats.forEach((f) => {
            f.x(nx * -16 * f.depth);
            f.y(ny * -12 * f.depth);
          });
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        cleanups.push(() => {
          window.removeEventListener('pointermove', onMove);
          gsap.set(visual.querySelectorAll('[data-depth]'), { x: 0, y: 0 });
        });
      }

      return () => cleanups.forEach((fn) => fn());
    },
  );
}
