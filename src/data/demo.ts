/**
 * Datos de DEMOSTRACIÓN, inventados a propósito (año 2099, tienda imaginaria).
 * No representan a ningún cliente ni proyecto real.
 */

export const DEMO_SERIES = [32, 38, 35, 44, 41, 52, 49, 58, 55, 63, 61, 70];
export const DEMO_KPI = 12480;
export const DEMO_DELTA = 8.4;

export const CHART_W = 280;
export const CHART_H = 110;
const PAD = 10;

export interface ChartPaths {
  line: string;
  area: string;
  last: { x: number; y: number };
}

/** Trazos del mini gráfico. Mismo número de puntos siempre (permite interpolar con GSAP). */
export function chartPaths(values: number[], min = 20, max = 90): ChartPaths {
  const step = (CHART_W - PAD * 2) / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = PAD + i * step;
    const y = CHART_H - PAD - ((v - min) / (max - min)) * (CHART_H - PAD * 2);
    return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const first = pts[0]!;
  const lastPt = pts[pts.length - 1]!;
  const area = `${line} L${lastPt[0]} ${CHART_H} L${first[0]} ${CHART_H} Z`;
  return { line, area, last: { x: lastPt[0], y: lastPt[1] } };
}

export type SqlKind = 'kw' | 'fn' | 'num' | 'com' | 'id' | 'op';
export interface SqlToken {
  text: string;
  kind?: SqlKind;
}

/** Consulta de ejemplo sobre una tabla inventada. */
export function sqlTokens(comment: string): SqlToken[] {
  return [
    { text: comment, kind: 'com' },
    { text: '\n' },
    { text: 'SELECT', kind: 'kw' },
    { text: ' mes, ' },
    { text: 'SUM', kind: 'fn' },
    { text: '(importe) ' },
    { text: 'AS', kind: 'kw' },
    { text: ' ventas\n' },
    { text: 'FROM', kind: 'kw' },
    { text: ' tienda_imaginaria.pedidos_demo\n', kind: 'id' },
    { text: 'WHERE', kind: 'kw' },
    { text: ' anio ' },
    { text: '=', kind: 'op' },
    { text: ' ' },
    { text: '2099', kind: 'num' },
    { text: '\n' },
    { text: 'GROUP BY', kind: 'kw' },
    { text: ' mes\n' },
    { text: 'ORDER BY', kind: 'kw' },
    { text: ' mes;' },
  ];
}
