import { pointer, prefersReducedMotion, reducedMotionQuery } from './motion';

/**
 * Fondo de nodos en canvas 2D.
 * - Los nodos derivan despacio y se unen con líneas según la distancia.
 * - Cerca del cursor se iluminan en el color de acento y se enlazan con él.
 * - Con prefers-reduced-motion se pinta un único fotograma estático.
 * - Se pausa con la pestaña oculta.
 * - Es el fondo alternativo (?bg=nodes) y el de respaldo si no hay WebGL.
 */

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const LINK_DIST = 150;
const POINTER_DIST = 190;
const BASE = '154, 164, 180'; // --text-muted en RGB
const ACCENT = '207, 224, 92'; // --accent en RGB

export function initNodes(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let nodes: Node[] = [];
  let frame = 0;
  let running = false;

  function seed(): void {
    const area = width * height;
    const count = Math.max(28, Math.min(120, Math.round(area / 15000)));
    nodes = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.06 + Math.random() * 0.12;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.4 + Math.random() * 1.6,
      };
    });
  }

  function resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevW = width;
    const prevH = height;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!nodes.length) {
      seed();
    } else if (prevW && prevH) {
      // Reescala posiciones para no "teletransportar" la red al cambiar el tamaño.
      for (const n of nodes) {
        n.x = (n.x / prevW) * width;
        n.y = (n.y / prevH) * height;
      }
    }
  }

  function draw(interactive: boolean): void {
    ctx!.clearRect(0, 0, width, height);
    const px = pointer.x;
    const py = pointer.y;
    const usePointer = interactive && pointer.active;

    // Líneas entre nodos.
    ctx!.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]!;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]!;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > LINK_DIST * LINK_DIST) continue;
        const t = 1 - Math.sqrt(d2) / LINK_DIST;
        ctx!.strokeStyle = `rgba(${BASE}, ${(t * 0.42).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.moveTo(a.x, a.y);
        ctx!.lineTo(b.x, b.y);
        ctx!.stroke();
      }
    }

    // Nodos (y enlaces con el puntero).
    for (const n of nodes) {
      let glow = 0;
      if (usePointer) {
        const dx = n.x - px;
        const dy = n.y - py;
        const d = Math.hypot(dx, dy);
        if (d < POINTER_DIST) {
          glow = 1 - d / POINTER_DIST;
          ctx!.strokeStyle = `rgba(${ACCENT}, ${(glow * 0.6).toFixed(3)})`;
          ctx!.beginPath();
          ctx!.moveTo(n.x, n.y);
          ctx!.lineTo(px, py);
          ctx!.stroke();
        }
      }
      ctx!.fillStyle = glow > 0 ? `rgba(${ACCENT}, ${(0.35 + glow * 0.65).toFixed(3)})` : `rgba(${BASE}, 0.8)`;
      ctx!.beginPath();
      ctx!.arc(n.x, n.y, n.r + glow * 1.2, 0, Math.PI * 2);
      ctx!.fill();
    }
  }

  function step(): void {
    for (const n of nodes) {
      // Atracción muy suave hacia el puntero: la red "nota" el cursor sin perseguirlo.
      if (pointer.active) {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < POINTER_DIST && d > 1) {
          n.x += (dx / d) * 0.12;
          n.y += (dy / d) * 0.12;
        }
      }
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < -20) n.x = width + 20;
      else if (n.x > width + 20) n.x = -20;
      if (n.y < -20) n.y = height + 20;
      else if (n.y > height + 20) n.y = -20;
    }
  }

  function loop(): void {
    step();
    draw(true);
    frame = requestAnimationFrame(loop);
  }

  function start(): void {
    if (running || prefersReducedMotion() || document.hidden) return;
    running = true;
    frame = requestAnimationFrame(loop);
  }

  function stop(): void {
    running = false;
    cancelAnimationFrame(frame);
  }

  function renderStatic(): void {
    draw(false);
  }

  resize();
  if (prefersReducedMotion()) renderStatic();
  else start();

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      if (!running) renderStatic();
    }, 120);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  reducedMotionQuery.addEventListener('change', () => {
    if (prefersReducedMotion()) {
      stop();
      renderStatic();
    } else {
      start();
    }
  });
}
