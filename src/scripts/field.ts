import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Fog,
  GridHelper,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { pointer } from './motion';

/**
 * Fondo 3D: campo de puntos que ondula, con brillo lima en las crestas.
 * Tres formas entre las que se transforma según la sección (uState 0→1→2):
 *   0 ondulado (inicio) · 1 columnas tipo gráfico de barras (proyectos) · 2 capas apiladas (cómo trabajo).
 * El puntero lanza ondas sobre el campo.
 */

/** Etiquetas decorativas y ficticias (no son datos reales). */
const LABELS = ['n 1 284', 'Δ +3.2%', 'r 0.87', 'p95 412 ms', 'σ 1.9', 'μ 48.6', 'R² 0.91', 'Q3 +12%', 'k = 5', 'IQR 7.4', '0.034', '#47 ↑'];

export interface FieldOptions {
  /** prefers-reduced-motion: un fotograma estático, sin ondas ni transformación. */
  reduced: boolean;
  /** Devuelve el estado objetivo (0..2) según el scroll. */
  getState: () => number;
  /** Capa donde colocar las etiquetas que revela la luz del cursor (opcional). */
  labels?: HTMLElement | null;
}

export interface FieldHandle {
  setReduced(reduced: boolean): void;
  dispose(): void;
}

const RIPPLES = 6;
const SIZE_X = 44;
const SIZE_Z = 40;

/** Tope de puntos según el dispositivo. */
function gridSize(): [number, number] {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < 720;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (coarse || narrow || memory <= 2) return [70, 44]; // ≈ 3 000
  if (cores <= 4 || memory <= 4) return [100, 60]; // ≈ 6 000
  return [140, 84]; // ≈ 11 800
}

/** Pseudoaleatorio determinista (mismo dibujo en cada visita). */
function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGeometry(cols: number, rows: number): BufferGeometry {
  const count = cols * rows;
  const rand = mulberry32(7);
  const base = new Float32Array(count * 3);
  const bars = new Float32Array(count * 3);
  const layers = new Float32Array(count * 3);
  const extra = new Float32Array(count * 3); // x: aleatorio, y: tope de barra (0..1), z: capa normalizada

  // Rejilla de columnas para el "gráfico de barras": pocas, finas y altas.
  const BAR_COLS = 9;
  const BAR_ROWS = 3;
  const BAR_X = 30; // ancho que ocupa el gráfico
  const BAR_Z = 12;
  const cellW = BAR_X / BAR_COLS;
  const cellD = BAR_Z / BAR_ROWS;
  const half = 0.55; // semiancho de cada columna
  const barHeight = (c: number, r: number): number =>
    2 + 7 * (0.5 + 0.5 * Math.sin(c * 0.8 + r * 1.9)) * (0.6 + 0.4 * Math.cos(c * 0.33 - r * 0.7));

  const LAYERS = 4;

  for (let i = 0; i < count; i++) {
    const cx = i % cols;
    const cz = Math.floor(i / cols);
    const x = (cx / (cols - 1) - 0.5) * SIZE_X;
    const z = (cz / (rows - 1) - 0.62) * SIZE_Z; // más campo detrás que delante
    const r = rand();
    base.set([x, 0, z], i * 3);

    // Columna: cada punto cae en una arista vertical o en la tapa (que brilla).
    const bc = Math.floor(rand() * BAR_COLS);
    const br = Math.floor(rand() * BAR_ROWS);
    const h = barHeight(bc, br);
    const cxBar = (bc + 0.5) * cellW - BAR_X / 2;
    const czBar = (br + 0.5) * cellD - BAR_Z / 2 - 2;
    let bx: number;
    let by: number;
    let bz: number;
    let t: number;
    if (rand() < 0.12) {
      // tapa
      bx = cxBar + (rand() * 2 - 1) * half;
      bz = czBar + (rand() * 2 - 1) * half;
      t = 1;
      by = h;
    } else {
      // arista vertical
      const corner = Math.floor(rand() * 4);
      bx = cxBar + (corner & 1 ? half : -half);
      bz = czBar + (corner & 2 ? half : -half);
      t = rand() * 0.92;
      by = t * h;
    }
    bars.set([bx, by - 2.5, bz], i * 3);

    // Capa apilada.
    const layer = Math.floor(r * LAYERS);
    // Láminas estrechas en profundidad para que cada capa se lea separada.
    layers.set([x * 0.6, -3.6 + layer * 2.6, z * 0.26 - 3], i * 3);

    extra.set([r, t, layer / (LAYERS - 1)], i * 3);
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(base, 3));
  geo.setAttribute('aBar', new BufferAttribute(bars, 3));
  geo.setAttribute('aLayer', new BufferAttribute(layers, 3));
  geo.setAttribute('aExtra', new BufferAttribute(extra, 3));
  return geo;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uState;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform vec3 uPointer;          // xz en el mundo, z = intensidad 0..1
  uniform vec3 uRipples[${RIPPLES}];   // x, z, instante de inicio

  attribute vec3 aBar;
  attribute vec3 aLayer;
  attribute vec3 aExtra;

  varying float vGlow;
  varying float vFade;
  varying float vLight;

  float wave(vec2 p, float t) {
    return sin(p.x * 0.32 + t * 0.55) * 0.55
         + sin(p.y * 0.48 + t * 0.42) * 0.42
         + sin((p.x + p.y) * 0.21 + t * 0.3) * 0.5;
  }

  float ripple(vec2 p) {
    float r = 0.0;
    for (int i = 0; i < ${RIPPLES}; i++) {
      vec3 rp = uRipples[i];
      float age = uTime - rp.z;
      if (age > 0.0 && age < 3.5) {
        float d = distance(p, rp.xy);
        float front = age * 7.0;
        float k = exp(-pow(d - front, 2.0) * 0.35) * (1.0 - age / 3.5);
        r += sin((d - front) * 2.2) * k * 0.55;
      }
    }
    // Bulto suave bajo el puntero.
    float dp = distance(p, uPointer.xy);
    r += exp(-dp * dp * 0.12) * 0.9 * uPointer.z;
    return r;
  }

  void main() {
    float rnd = aExtra.x;

    // 0 · ondulado
    float h = wave(position.xz, uTime) + ripple(position.xz);
    vec3 pW = vec3(position.x, h, position.z);
    float gW = smoothstep(0.45, 1.3, h);

    // 1 · columnas
    vec3 pB = aBar;
    pB.y += ripple(aBar.xz) * 0.35;
    float gB = step(0.99, aExtra.y) * 0.85 + 0.22;

    // 2 · capas
    vec3 pL = aLayer;
    float lw = sin(aLayer.x * 0.28 + uTime * 0.5 + aExtra.z * 2.0) * 0.18 + ripple(aLayer.xz) * 0.4;
    pL.y += lw;
    float gL = 0.15 + aExtra.z * 0.55 + smoothstep(0.12, 0.4, lw) * 0.4;

    // Transformación escalonada por punto (no todos a la vez).
    float s1 = smoothstep(rnd * 0.35, 0.65 + rnd * 0.35, clamp(uState, 0.0, 1.0));
    float s2 = smoothstep(rnd * 0.35, 0.65 + rnd * 0.35, clamp(uState - 1.0, 0.0, 1.0));

    vec3 pos = mix(mix(pW, pB, s1), pL, s2);
    vGlow = clamp(mix(mix(gW, gB, s1), gL, s2), 0.0, 1.0);

    // Luz que sigue al cursor: ilumina y aviva los puntos cercanos.
    float dl = distance(pos.xz, uPointer.xy);
    vLight = exp(-dl * dl * 0.03) * uPointer.z;
    vGlow = clamp(vGlow + vLight * 0.55, 0.0, 1.0);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    // Niebla: lo lejano se apaga para dar profundidad.
    vFade = 0.12 + 0.88 * smoothstep(46.0, 10.0, depth);
    gl_PointSize = uSize * uPixelRatio * (1.0 + vGlow * 0.9 + vLight * 0.6) / depth;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uGlow;
  varying float vGlow;
  varying float vFade;
  varying float vLight;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    vec3 color = mix(uBase, uGlow, vGlow) + vLight * 0.35;
    float alpha = soft * mix(0.42, 1.0, vGlow) * clamp(vFade + vLight * 0.5, 0.0, 1.0);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

export function initField(canvas: HTMLCanvasElement, opts: FieldOptions): FieldHandle | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  const lookAt = new Vector3(0, -1.5, -4);

  const [cols, rows] = gridSize();
  const geometry = buildGeometry(cols, rows);
  const ripples = Array.from({ length: RIPPLES }, () => new Vector3(0, 0, -100));

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uState: { value: 0 },
      uSize: { value: 120 },
      uPixelRatio: { value: 1 },
      uPointer: { value: new Vector3(0, 0, 0) },
      uRipples: { value: ripples },
      uBase: { value: new Color('#8c97ad') },
      uGlow: { value: new Color('#cfe05c') },
    },
  });
  const u = material.uniforms as Record<string, { value: unknown }>;
  // Suelo con cuadrícula lima en perspectiva, apagada por la niebla.
  scene.fog = new Fog(0x0b0e13, 14, 46);
  const grid = new GridHelper(120, 96, 0xcfe05c, 0xcfe05c);
  const gridMat = grid.material as import('three').LineBasicMaterial;
  gridMat.transparent = true;
  gridMat.opacity = 0.09;
  gridMat.depthWrite = false;
  grid.position.set(0, -2.9, -8);
  scene.add(grid);
  scene.add(new Points(geometry, material));

  // Etiquetas ancladas a puntos del campo (solo con ratón y sin movimiento reducido).
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rand = mulberry32(11);
  const labels =
    opts.labels && fine
      ? LABELS.map((text) => {
          const el = document.createElement('span');
          el.className = 'data-label';
          el.textContent = text;
          opts.labels!.appendChild(el);
          return { el, x: (rand() - 0.5) * 42, z: -18 + rand() * 22, opacity: 0 };
        })
      : [];
  const projected = new Vector3();


  // Puntero → coordenadas del plano y = 0.
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const lastRipple = new Vector3(9999, 0, 9999);
  let lastRippleTime = -10;
  let rippleIndex = 0;
  let pointerIntensity = 0;

  let width = 0;
  let height = 0;
  let reduced = opts.reduced;
  let running = false;
  let frame = 0;
  let state = 0;
  let time = 0;
  let last = performance.now();

  function resize(): void {
    width = window.innerWidth;
    height = window.innerHeight;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // En pantallas verticales se aleja la cámara para que el campo llene el ancho.
    const portrait = camera.aspect < 1;
    camera.position.set(0, portrait ? 7 : 5.5, portrait ? 24 : 17);
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
    u.uPixelRatio!.value = dpr;
    u.uSize!.value = portrait ? 150 : 120;
    if (!running) render();
  }

  function updatePointer(): void {
    const target = pointer.active ? 1 : 0;
    pointerIntensity += (target - pointerIntensity) * 0.08;
    if (!pointer.active) {
      (u.uPointer!.value as Vector3).z = pointerIntensity;
      return;
    }
    ndc.set((pointer.x / width) * 2 - 1, -(pointer.y / height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(ground, hit)) return;
    const p = u.uPointer!.value as Vector3;
    p.x += (hit.x - p.x) * 0.15;
    p.y += (hit.z - p.y) * 0.15;
    p.z = pointerIntensity;

    // Nueva onda cuando el puntero se ha movido lo suficiente.
    const moved = Math.hypot(hit.x - lastRipple.x, hit.z - lastRipple.z);
    if (moved > 3 && time - lastRippleTime > 0.22) {
      ripples[rippleIndex]!.set(hit.x, hit.z, time);
      rippleIndex = (rippleIndex + 1) % RIPPLES;
      lastRipple.copy(hit);
      lastRippleTime = time;
    }
  }

  /** Misma ola que el shader (estado 0), para anclar las etiquetas. */
  function waveAt(px: number, pz: number, t: number): number {
    return (
      Math.sin(px * 0.32 + t * 0.55) * 0.55 + Math.sin(pz * 0.48 + t * 0.42) * 0.42 + Math.sin((px + pz) * 0.21 + t * 0.3) * 0.5
    );
  }

  function updateLabels(): void {
    if (!labels.length) return;
    const fade = Math.max(0, 1 - state * 2.5); // solo en el campo ondulado
    for (const l of labels) {
      projected.set(l.x, waveAt(l.x, l.z, time) + 0.5, l.z).project(camera);
      const sx = (projected.x * 0.5 + 0.5) * width;
      const sy = (-projected.y * 0.5 + 0.5) * height;
      let target = 0;
      if (pointer.active && fade > 0) {
        const d = Math.hypot(sx - pointer.x, sy - pointer.y);
        target = Math.max(0, 1 - d / 230) ** 1.5 * fade;
      }
      l.opacity += (target - l.opacity) * 0.12;
      l.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      l.el.style.opacity = l.opacity.toFixed(3);
    }
  }

  function render(): void {
    renderer.render(scene, camera);
  }

  function loop(now: number): void {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    u.uTime!.value = time;
    // Suavizado hacia el estado de la sección visible.
    const target = opts.getState();
    state += (target - state) * (1 - Math.exp(-dt * 3.2));
    u.uState!.value = state;
    const t0 = performance.now();
    updatePointer();
    updateLabels();
    render();
    if (import.meta.env.DEV) {
      // Medidor solo de desarrollo: coste de CPU por fotograma del fondo.
      const w = window as unknown as { __bgCost?: number[] };
      (w.__bgCost ??= []).push(performance.now() - t0);
    }
    frame = requestAnimationFrame(loop);
  }

  function start(): void {
    if (running || reduced || document.hidden) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function stop(): void {
    running = false;
    cancelAnimationFrame(frame);
  }

  function renderStatic(): void {
    u.uTime!.value = 0;
    u.uState!.value = 0;
    (u.uPointer!.value as Vector3).z = 0;
    ripples.forEach((r) => r.set(0, 0, -100));
    labels.forEach((l) => (l.el.style.opacity = '0'));
    render();
  }

  const onResize = (): void => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      if (reduced) renderStatic();
    }, 120);
  };
  let resizeTimer = 0;
  const onVisibility = (): void => (document.hidden ? stop() : start());

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  if (reduced) renderStatic();
  else start();

  return {
    setReduced(next: boolean) {
      reduced = next;
      if (reduced) {
        stop();
        renderStatic();
      } else {
        start();
      }
    },
    dispose() {
      stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      grid.geometry.dispose();
      gridMat.dispose();
      labels.forEach((l) => l.el.remove());
      renderer.dispose();
    },
  };
}
