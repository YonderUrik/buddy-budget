/** Pure geometry of the hand-drawn line charts: smooth paths, round axis steps and end-of-line labels that never overlap. */

export type ChartPoint = readonly [x: number, y: number];

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * SVG path through the points as a monotone cubic curve: rounded, but it never goes above or below the real values
 * between two points (no invented highs or lows).
 */
export function monotonePath(points: readonly ChartPoint[]): string {
  const n = points.length;
  if (n === 0) return "";
  const start = `M${round(points[0][0])} ${round(points[0][1])}`;
  if (n === 1) return start;
  const slopes = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === n - 1) return slopes[n - 2];
    const [a, b] = [slopes[i - 1], slopes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points.slice(1).reduce((path, [x, y], i) => {
    const [x0, y0] = points[i];
    const h = (x - x0) / 3;
    return `${path}C${round(x0 + h)} ${round(y0 + tangents[i] * h)} ${round(x - h)} ${round(y - tangents[i + 1] * h)} ${round(x)} ${round(y)}`;
  }, start);
}

/** Round values (1, 2, 2.5 or 5 times a power of ten) inside `[min, max]`, at most `count` of them. */
export function niceTicks(min: number, max: number, count: number): number[] {
  const range = max - min;
  if (!(range > 0) || count < 1) return [];
  const power = 10 ** Math.floor(Math.log10(range / count));
  for (const factor of [1, 2, 2.5, 5, 10, 20, 25, 50]) {
    const step = factor * power;
    const first = Math.ceil(min / step);
    const last = Math.floor(max / step);
    if (last - first + 1 <= count) return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => (first + i) * step + 0);
  }
  return [];
}

/**
 * Moves labels apart so that two of them are never closer than `gap`, as near as possible to where they belong and
 * inside `[min, max]`. Same order as the input.
 */
export function spreadLabels(positions: readonly number[], gap: number, min: number, max: number): number[] {
  const order = positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b]);
  const out = positions.map((y) => Math.max(y, min));
  order.forEach((index, i) => {
    if (i > 0) out[index] = Math.max(out[index], out[order[i - 1]] + gap);
  });
  let limit = max;
  for (const index of [...order].reverse()) {
    out[index] = Math.min(out[index], limit);
    limit = out[index] - gap;
  }
  return out;
}
