import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { pointer } from './motion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Gato negro sobre el suelo luminoso.
 *
 * Estados: sit · walk · look (mira al cursor) · alert · jump · sleep.
 * - Con ratón persigue el cursor con retraso suave (velocidad limitada).
 * - El scroll también lo mueve: bajar → derecha, subir → izquierda.
 * - ~8 s sin actividad → se duerme (zzz). Cualquier actividad lo despierta en alerta.
 * - Clic/tap encima → salta y dice "miau" (idioma actual).
 * - Deja huellas que se desvanecen; de vez en cuando cae un nodo de datos y juega con él.
 * - Los gatos de las tarjetas se asoman por el borde al pasar el cursor (o al entrar en pantalla en táctil).
 * - Habilidades: catVisit() lo lleva hasta la tarjeta del grupo; al llegar se pone su disfraz
 *   (data-costume en el caminante; capas SVG dentro de su propia cabeza). Al salir se lo quita.
 * - prefers-reduced-motion: sentado y estático; el clic solo muestra la burbuja; el disfraz aparece fijo, sin caminar.
 */

type CatState = 'sit' | 'walk' | 'look' | 'alert' | 'jump' | 'sleep';
type Pose = 'sit' | 'walk' | 'sleep';

const MAX_X = 5; // desplazamiento máximo de la pupila (unidades de la cabeza)
const MAX_Y = 2.8;
const REACH = 320;
const SLEEP_MS = 8000;
const LOOK_DIST = 300;

const origin = (el: Element): string => (el as SVGElement).dataset.origin ?? '0 0';

/** Ojos que siguen el cursor (todos los gatos de la página). */
function initEyes(walker: HTMLElement | null, getFacing: () => number): () => void {
  const eyes = Array.from(document.querySelectorAll<SVGGElement>('[data-cat-eye]')).flatMap((eye) => {
    const iris = eye.querySelector<SVGGraphicsElement>('.cat__iris');
    const pupil = eye.querySelector<SVGGraphicsElement>('[data-cat-pupil]');
    if (!iris || !pupil) return [];
    return [
      {
        iris,
        mirrored: Boolean(walker?.contains(eye)),
        setX: gsap.quickTo(pupil, 'x', { duration: 0.4, ease: 'power3.out' }),
        setY: gsap.quickTo(pupil, 'y', { duration: 0.4, ease: 'power3.out' }),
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
      eye.setX((dx / d) * MAX_X * k * (eye.mirrored ? getFacing() : 1));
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
  const id = window.setInterval(queue, 250); // el gato se mueve aunque el cursor no
  return () => {
    window.removeEventListener('pointermove', queue);
    window.removeEventListener('scroll', queue);
    window.clearInterval(id);
  };
}

const TEXT_SELECTOR = 'h1, h2, h3, p, .tag, .btn, .site-nav, .step__num';

/** ¿El rectángulo del elemento se solapa con algún texto fuera de `own`? */
function coversText(el: HTMLElement, own: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  const pad = 4;
  const range = document.createRange();
  return Array.from(document.querySelectorAll<HTMLElement>(TEXT_SELECTOR)).some((t) => {
    if (own.contains(t)) return false;
    // Líneas de texto reales (no la caja completa del párrafo).
    range.selectNodeContents(t);
    return Array.from(range.getClientRects()).some(
      (b) => b.width > 0 && r.left < b.right + pad && r.right > b.left - pad && r.top < b.bottom + pad && r.bottom > b.top - pad,
    );
  });
}

/** Gatos que se asoman por el borde de las tarjetas (nunca encima de texto). */
function initPeeks(fine: boolean): () => void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-card]'));
  const cleanups: Array<() => void> = [];
  cards.forEach((card) => {
    const peek = card.querySelector<HTMLElement>('[data-peek]');
    const svg = peek?.querySelector('svg');
    if (!peek || !svg) return;
    const show = (): void => {
      // Busca una posición donde la cabecita no tape texto de otra tarjeta o sección.
      const spots = gsap.utils.shuffle([8, 22, 36, 50, 64, 78]);
      const free = spots.find((right) => {
        gsap.set(peek, { right: `${right}%` });
        return !coversText(peek, card);
      });
      if (free === undefined) return;
      gsap.to(svg, { yPercent: -105, duration: 0.45, ease: 'back.out(1.6)', overwrite: true });
    };
    const hide = (): void => {
      gsap.to(svg, { yPercent: 0, duration: 0.25, ease: 'power2.in', overwrite: true });
    };
    if (fine) {
      card.addEventListener('pointerenter', show);
      card.addEventListener('pointerleave', hide);
      cleanups.push(() => {
        card.removeEventListener('pointerenter', show);
        card.removeEventListener('pointerleave', hide);
      });
    } else {
      const st = ScrollTrigger.create({
        trigger: card,
        start: 'top 70%',
        onEnter: () => {
          show();
          gsap.delayedCall(1.6, hide);
        },
      });
      cleanups.push(() => st.kill());
    }
  });
  return () => cleanups.forEach((fn) => fn());
}

/**
 * Garantiza un único gato caminante: si por cualquier motivo hubiera más de uno en el DOM
 * (HMR, script ejecutado dos veces, etc.), se quedan fuera los sobrantes.
 */
function ensureSingleWalker(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-cat-walker]'));
  all.slice(1).forEach((extra) => extra.remove());
  if (all.length > 1) console.warn(`[gato] ${all.length} gatos encontrados; se deja uno.`);
  return all[0] ?? null;
}

/** Comprobación automática: un solo gato y, como mucho, una pose visible. */
export function checkSingleCat(): { walkers: number; visiblePoses: number; ok: boolean } {
  const walkers = document.querySelectorAll('[data-cat-walker]').length;
  const visiblePoses = Array.from(document.querySelectorAll<SVGElement>('[data-cat-walker] [data-pose]')).filter((p) => {
    const cs = getComputedStyle(p);
    return cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
  }).length;
  return { walkers, visiblePoses, ok: walkers === 1 && visiblePoses <= 1 };
}

let catsStarted = false;

/** Visita a una tarjeta de Habilidades: x (centro, px de viewport) y disfraz. null = sin visita. */
export type CatVisit = { x: number; costume: string } | null;
let visit: CatVisit = null;
let onVisitChange: (() => void) | null = null;
export function catVisit(next: CatVisit): void {
  if (next?.costume === visit?.costume && next?.x === visit?.x) return;
  visit = next;
  onVisitChange?.();
}

export function initCats(): void {
  // Guard: initCats solo corre una vez por página.
  if (catsStarted) return;
  catsStarted = true;
  const walker = ensureSingleWalker();
  const mm = gsap.matchMedia();

  mm.add(
    {
      reduce: '(prefers-reduced-motion: reduce)',
      motion: '(prefers-reduced-motion: no-preference)',
      fine: '(hover: hover) and (pointer: fine)',
    },
    (context) => {
      const { reduce, fine } = context.conditions as { reduce: boolean; fine: boolean };
      const cleanups: Array<() => void> = [];
      const bubble = walker?.querySelector<HTMLElement>('[data-cat-bubble]');

      const say = (): void => {
        if (!bubble) return;
        gsap.killTweensOf(bubble);
        gsap
          .timeline()
          .fromTo(
            bubble,
            { autoAlpha: 0, scale: reduce ? 1 : 0.9, y: reduce ? 0 : 6 },
            { autoAlpha: 1, scale: 1, y: 0, duration: reduce ? 0.2 : 0.25, ease: 'back.out(2)' },
          )
          .to(bubble, { autoAlpha: 0, duration: 0.2, ease: 'power1.out' }, '+=1.1');
      };

      // ---------- Movimiento reducido: estático ----------
      if (reduce) {
        if (walker) {
          gsap.set(walker, { x: Math.max(0, window.innerWidth - walker.offsetWidth - 32) });
          walker.addEventListener('pointerdown', say);
          // Sin caminata: el disfraz aparece y desaparece al instante en su sitio.
          onVisitChange = () => {
            if (visit) walker.dataset.costume = visit.costume;
            else delete walker.dataset.costume;
          };
          onVisitChange();
          cleanups.push(() => {
            walker.removeEventListener('pointerdown', say);
            onVisitChange = null;
          });
        }
        return () => cleanups.forEach((fn) => fn());
      }

      let facing = 1;
      if (fine) cleanups.push(initEyes(walker, () => facing));
      cleanups.push(initPeeks(fine));

      // Parpadeo (logo, tarjetas y gato sentado).
      const eyeGroups = Array.from(document.querySelectorAll<SVGGElement>('[data-cat-eye]'));
      gsap.set(eyeGroups, { transformOrigin: '50% 50%' });
      let blinkCall = gsap.delayedCall(1.8, function blink() {
        if (state !== 'walk' && state !== 'sleep') {
          gsap
            .timeline()
            .to(eyeGroups, { scaleY: 0.08, duration: 0.07, ease: 'power2.in' })
            .to(eyeGroups, { scaleY: 1, duration: 0.14, ease: 'power2.out' });
        }
        blinkCall = gsap.delayedCall(2.5 + Math.random() * 4.5, blink);
      });
      cleanups.push(() => blinkCall.kill());

      let state: CatState = 'sit';
      if (!walker) return () => cleanups.forEach((fn) => fn());

      // ---------- Piezas ----------
      const q = <T extends Element>(sel: string): T => walker.querySelector<T>(sel)!;
      const qa = <T extends Element>(sel: string): T[] => Array.from(walker.querySelectorAll<T>(sel));
      const flip = q<HTMLElement>('[data-cat-flip]');
      const jumper = q<HTMLElement>('[data-cat-jump]');
      const shadow = q<HTMLElement>('[data-cat-shadow]');
      const poses: Record<Pose, SVGSVGElement> = {
        sit: q('[data-pose="sit"]'),
        walk: q('[data-pose="walk"]'),
        sleep: q('[data-pose="sleep"]'),
      };
      const legs = (n: string): SVGRectElement => q(`[data-cat-leg="${n}"]`);
      const pairA = [legs('near-front'), legs('far-back')];
      const pairB = [legs('near-back'), legs('far-front')];
      const allLegs = [...pairA, ...pairB];
      const bob = q<SVGGElement>('[data-cat-bob]');
      const breath = q<SVGGElement>('[data-cat-breath]');
      const sitTail = poses.sit.querySelector<SVGGElement>('[data-cat-tail]')!;
      const walkTail = poses.walk.querySelector<SVGGElement>('[data-cat-tail]')!;
      const sitHead = poses.sit.querySelector<SVGGElement>('[data-cat-head]')!;
      const ears = qa<SVGGElement>('[data-cat-ear]');
      const leftEars = ears.filter((_, i) => i % 2 === 0);
      const rightEars = ears.filter((_, i) => i % 2 === 1);
      const pupils = qa<SVGEllipseElement>('[data-cat-pupil]');
      const zzz = qa<HTMLElement>('[data-cat-zzz] span');

      // Patas: giran desde la cadera (parte alta del rect).
      gsap.set(allLegs, { transformOrigin: '50% 6%' });
      [...ears, sitTail, walkTail, sitHead].forEach((el) => gsap.set(el, { svgOrigin: origin(el) }));
      gsap.set(pupils, { transformOrigin: '50% 50%' });

      // ---------- Animaciones en bucle ----------
      const STEP = 0.26;
      const walkTl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: 'sine.inOut', duration: STEP } });
      walkTl
        .fromTo(pairA, { rotation: 24 }, { rotation: -24 }, 0)
        .fromTo(pairB, { rotation: -24 }, { rotation: 24 }, 0)
        .to(pairA, { rotation: 24 }, STEP)
        .to(pairB, { rotation: -24 }, STEP)
        .fromTo(bob, { y: 0 }, { y: -4, duration: STEP / 2, yoyo: true, repeat: 3 }, 0)
        .fromTo(walkTail, { rotation: -8 }, { rotation: 8, yoyo: true, repeat: 1 }, 0);

      const sitTailTl = gsap.fromTo(
        sitTail,
        { rotation: -5 },
        { rotation: 8, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 },
      );

      const sleepTl = gsap.timeline({ repeat: -1, paused: true });
      gsap.set(breath, { svgOrigin: '130 162' });
      sleepTl.fromTo(breath, { scaleY: 1 }, { scaleY: 1.04, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
      zzz.forEach((z, i) => {
        sleepTl.fromTo(
          z,
          { autoAlpha: 0, x: 0, y: 0, scale: 0.7 },
          { autoAlpha: 1, x: 14 + i * 6, y: -34 - i * 10, scale: 1 + i * 0.15, duration: 1.4, ease: 'sine.out' },
          i * 1.05,
        );
        sleepTl.to(z, { autoAlpha: 0, duration: 0.4 }, i * 1.05 + 1.1);
      });

      // ---------- Poses y estados ----------
      let pose: Pose = 'sit';
      const setPose = (next: Pose): void => {
        if (next === pose) return;
        // Cambio instantáneo: nunca hay dos siluetas visibles a la vez (un fundido cruzado
        // entre poses se leía como "gato duplicado"). Un rebote mínimo disimula el corte.
        (Object.keys(poses) as Pose[]).forEach((p) => {
          gsap.set(poses[p], { autoAlpha: p === next ? 1 : 0, overwrite: true });
        });
        gsap.fromTo(flip, { scaleY: 0.94 }, { scaleY: 1, transformOrigin: '50% 100%', duration: 0.18, ease: 'back.out(3)', overwrite: 'auto' });
        pose = next;
        if (next === 'walk') walkTl.play();
        else {
          walkTl.pause();
          gsap.to(allLegs, { rotation: 0, duration: 0.2 });
          gsap.to(bob, { y: 0, duration: 0.2 });
        }
        if (next === 'sit') sitTailTl.play();
        else sitTailTl.pause();
        if (next === 'sleep') sleepTl.restart();
        else {
          sleepTl.pause();
          gsap.to(zzz, { autoAlpha: 0, duration: 0.15 });
        }
      };

      const pupilScale = (sx: number, sy: number): void => {
        gsap.to(pupils, { scaleX: sx, scaleY: sy, duration: 0.25, ease: 'power2.out' });
      };

      const twitchEars = (): void => {
        gsap
          .timeline()
          .to(leftEars, { rotation: -14, duration: 0.09, ease: 'power2.out' })
          .to(leftEars, { rotation: 0, duration: 0.18, ease: 'power2.out' })
          .to(rightEars, { rotation: 14, duration: 0.09, ease: 'power2.out' }, 0.12)
          .to(rightEars, { rotation: 0, duration: 0.18, ease: 'power2.out' }, 0.21);
      };

      const headTo = gsap.quickTo(sitHead, 'rotation', { duration: 0.5, ease: 'power3.out' });

      const setState = (next: CatState): void => {
        if (next === state) return;
        state = next;
        switch (next) {
          case 'walk':
            setPose('walk');
            pupilScale(1, 1);
            headTo(0);
            break;
          case 'sit':
            setPose('sit');
            pupilScale(1, 1);
            headTo(0);
            break;
          case 'look':
            setPose('sit');
            pupilScale(1.6, 1.06);
            twitchEars();
            break;
          case 'alert':
            setPose('sit');
            pupilScale(0.55, 1.12);
            headTo(0);
            gsap
              .timeline({
                onComplete: () => {
                  if (state === 'alert') setState('sit');
                },
              })
              .to([...leftEars], { rotation: 8, duration: 0.12, ease: 'power2.out' }, 0)
              .to([...rightEars], { rotation: -8, duration: 0.12, ease: 'power2.out' }, 0)
              .to(jumper, { y: -10, duration: 0.14, ease: 'power2.out' }, 0)
              .to(jumper, { y: 0, duration: 0.2, ease: 'power2.in' }, 0.14)
              .to(ears, { rotation: 0, duration: 0.3, ease: 'power2.out' }, 0.7);
            break;
          case 'sleep':
            setPose('sleep');
            headTo(0);
            break;
          case 'jump':
            break;
        }
      };

      // ---------- Movimiento ----------
      const width = (): number => walker.offsetWidth;
      const maxX = (): number => Math.max(0, window.innerWidth - width() - 8);
      let x = fine ? window.innerWidth * 0.08 : 12;
      let targetX = x;
      let lastActivity = performance.now();
      let lastMove = 0;
      let stopTimer = 0;
      let pawDistance = 0;
      let pawSide = 0;

      const activity = (): void => {
        lastActivity = performance.now();
        if (state === 'sleep') setState('alert');
      };

      // Visita a una tarjeta: se quita el disfraz anterior y camina; se lo pone al llegar (tick).
      onVisitChange = () => {
        activity();
        if (walker.dataset.costume && walker.dataset.costume !== visit?.costume) delete walker.dataset.costume;
        if (!visit) targetX = x; // se queda donde está
      };
      onVisitChange();

      // Scroll: empuja el objetivo en la dirección del scroll.
      let lastScroll = window.scrollY;
      const onScroll = (): void => {
        const dy = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        if (!dy) return;
        targetX = gsap.utils.clamp(0, maxX(), targetX + dy * 0.55);
        activity();
      };
      window.addEventListener('scroll', onScroll, { passive: true });

      // Cursor: el gato lo persigue a lo largo del suelo.
      const onPointer = (): void => {
        activity();
        if (fine && !node) targetX = gsap.utils.clamp(0, maxX(), pointer.x - width() / 2);
      };
      window.addEventListener('pointermove', onPointer, { passive: true });

      // Clic → salto + miau.
      const jump = (): void => {
        activity();
        if (state === 'jump') return;
        setState('jump');
        setPose('walk');
        walkTl.pause();
        gsap.set(pairA, { rotation: -30 });
        gsap.set(pairB, { rotation: 30 });
        say();
        gsap
          .timeline({
            onComplete: () => {
              state = 'sit';
              setState('look');
            },
          })
          .to(jumper, { scaleY: 0.88, scaleX: 1.06, transformOrigin: '50% 100%', duration: 0.08, ease: 'power2.out' })
          .to(jumper, { y: -64, scaleY: 1.06, scaleX: 0.96, duration: 0.3, ease: 'power2.out' })
          .to(shadow, { scale: 0.6, opacity: 0.4, duration: 0.3, ease: 'power2.out' }, '<')
          .to(jumper, { y: 0, scaleY: 1, scaleX: 1, duration: 0.26, ease: 'power2.in' })
          .to(shadow, { scale: 1, opacity: 1, duration: 0.26, ease: 'power2.in' }, '<')
          .to(allLegs, { rotation: 0, duration: 0.15 }, '>-0.05')
          .to(jumper, { scaleY: 0.92, scaleX: 1.05, duration: 0.07, ease: 'power2.out' })
          .to(jumper, { scaleY: 1, scaleX: 1, duration: 0.18, ease: 'power2.out' });
      };
      walker.addEventListener('pointerdown', jump);

      // Huellas.
      const pawsLayer = document.querySelector<HTMLElement>('[data-paws]');
      const pawPool: HTMLElement[] = [];
      let pawIndex = 0;
      if (pawsLayer) {
        for (let i = 0; i < 14; i++) {
          const p = document.createElement('span');
          p.className = 'paw';
          pawsLayer.appendChild(p);
          pawPool.push(p);
        }
      }
      const dropPaw = (): void => {
        const p = pawPool[pawIndex];
        if (!p) return;
        pawIndex = (pawIndex + 1) % pawPool.length;
        const w = width();
        const px = x + w * (facing > 0 ? 0.55 : 0.45) + (pawSide ? 5 : -5);
        pawSide ^= 1;
        gsap.killTweensOf(p);
        gsap.fromTo(p, { x: px, opacity: 0.85 }, { opacity: 0, duration: 1.8, ease: 'power1.in' });
      };

      // Nodo de datos que cae.
      let node: { el: HTMLElement; x: number; landed: boolean } | null = null;
      let nodeCall: gsap.core.Tween | undefined;
      const scheduleNode = (): void => {
        nodeCall = gsap.delayedCall(gsap.utils.random(14, 26), dropNode);
      };
      const dropNode = (): void => {
        if (document.hidden || node || state === 'jump') {
          scheduleNode();
          return;
        }
        const el = document.createElement('span');
        el.className = 'data-node';
        el.setAttribute('aria-hidden', 'true');
        document.body.appendChild(el);
        const nx = gsap.utils.clamp(40, window.innerWidth - 60, x + width() / 2 + gsap.utils.random(-260, 260));
        const floorY = walker.getBoundingClientRect().bottom - 14;
        node = { el, x: nx, landed: false };
        gsap.fromTo(
          el,
          { x: nx, y: -30 },
          {
            y: floorY,
            duration: 1.3,
            ease: 'bounce.out',
            onComplete: () => {
              if (node) node.landed = true;
            },
          },
        );
        activity();
      };
      const playWithNode = (): void => {
        if (!node) return;
        const { el } = node;
        node = null;
        jump();
        gsap.to(el, {
          x: `+=${facing * gsap.utils.random(140, 220)}`,
          y: '-=40',
          duration: 0.5,
          ease: 'power2.out',
        });
        gsap.to(el, { y: '+=40', duration: 0.45, ease: 'bounce.out', delay: 0.5 });
        gsap.to(el, { opacity: 0, duration: 0.6, delay: 0.9, onComplete: () => el.remove() });
        scheduleNode();
      };
      scheduleNode();

      // Bucle principal.
      const tick = (_time: number, deltaMs: number): void => {
        const dt = Math.min(0.05, deltaMs / 1000);
        const now = performance.now();
        if (state === 'jump' || state === 'alert') return;

        const w = width();
        const goal = node?.landed
          ? gsap.utils.clamp(0, maxX(), node.x - w / 2)
          : visit
            ? gsap.utils.clamp(0, maxX(), visit.x - w / 2)
            : targetX;
        const dx = goal - x;
        const threshold = node?.landed || visit ? w * 0.12 : w * 0.3;

        if (Math.abs(dx) > threshold || (state === 'walk' && Math.abs(dx) > 4)) {
          if (state === 'sleep') return;
          const speed = Math.min(fine ? 230 : 300, Math.abs(dx) * 2.4 + 40);
          const step = Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
          x += step;
          pawDistance += Math.abs(step);
          if (pawDistance > w * 0.18) {
            pawDistance = 0;
            dropPaw();
          }
          const dir = dx > 0 ? 1 : -1;
          if (dir !== facing) {
            facing = dir;
            gsap.set(flip, { scaleX: facing });
          }
          walkTl.timeScale(gsap.utils.clamp(0.8, 1.8, speed / 160));
          lastMove = now;
          window.clearTimeout(stopTimer);
          setState('walk');
          gsap.set(walker, { x });
          return;
        }

        if (node?.landed) {
          playWithNode();
          return;
        }

        if (state === 'walk' && now - lastMove > 120) setState('sit');

        // Llegó a la tarjeta: se pone el disfraz.
        if (visit && !node && walker.dataset.costume !== visit.costume && state !== 'walk') {
          walker.dataset.costume = visit.costume;
          twitchEars();
        }

        // Mirar al cursor cuando está cerca.
        if ((state === 'sit' || state === 'look') && fine && pointer.active) {
          const r = walker.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height * 0.35;
          const d = Math.hypot(pointer.x - cx, pointer.y - cy);
          if (d < LOOK_DIST) {
            setState('look');
            headTo(gsap.utils.clamp(-14, 14, ((pointer.x - cx) / LOOK_DIST) * 14));
          } else if (state === 'look') {
            setState('sit');
          }
        }

        // Mientras visita una tarjeta no se duerme (el disfraz va en las poses sentado y caminando).
        if (state !== 'sleep' && !visit && now - lastActivity > SLEEP_MS) setState('sleep');
      };
      gsap.ticker.add(tick);
      gsap.set(walker, { x });

      const onResize = (): void => {
        x = Math.min(x, maxX());
        targetX = Math.min(targetX, maxX());
        gsap.set(walker, { x });
      };
      window.addEventListener('resize', onResize);

      cleanups.push(() => {
        gsap.ticker.remove(tick);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('resize', onResize);
        walker.removeEventListener('pointerdown', jump);
        onVisitChange = null;
        window.clearTimeout(stopTimer);
        nodeCall?.kill();
        node?.el.remove();
        pawPool.forEach((p) => p.remove());
        walkTl.kill();
        sitTailTl.kill();
        sleepTl.kill();
      });

      return () => cleanups.forEach((fn) => fn());
    },
  );
}
