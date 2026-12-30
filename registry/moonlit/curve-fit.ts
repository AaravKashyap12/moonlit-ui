/*
 * The arithmetic behind the curve editor: where a CSS curve is at a moment, how to read and write one, and the
 * curve that comes nearest to a movement made by hand.
 */

/** x1, y1, x2, y2, as in cubic-bezier(). */
export type Curve = [number, number, number, number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const along = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u ** 2 * (1 - u) + u ** 3;

/** How far it has got, 0 to 1 or beyond, when `t` of the time has gone. */
export function curveAt([x1, y1, x2, y2]: Curve, t: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let u = t;
  for (let i = 0; i < 24; i++) {
    const x = along(x1, x2, u) - t;
    if (Math.abs(x) < 1e-6) break;
    if (x > 0) hi = u;
    else lo = u;
    const slope = 3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u ** 2 * (1 - x2);
    const next = u - x / slope;
    u = slope > 1e-4 && next > lo && next < hi ? next : (lo + hi) / 2;
  }
  return along(y1, y2, u);
}

const NAMED: Record<string, Curve> = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] };

/** Reads cubic-bezier(…), a CSS name, or four numbers. */
export function parseCurve(text: string): Curve | null {
  const s = text.trim().toLowerCase().replace(/;$/, "");
  const name = NAMED[s.replace(/\s+/g, "-")];
  if (name) return [...name];
  const n = (/^cubic-bezier\(([^)]*)\)?$/.exec(s)?.[1] ?? s).split(/[\s,]+/).filter(Boolean).map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  return [clamp(n[0], 0, 1), n[1], clamp(n[2], 0, 1), n[3]];
}
const short = (v: number) => String(Number(v.toFixed(2)) || 0);
export const curveCss = (c: Curve) => `cubic-bezier(${c.map(short).join(", ")})`;

/** A movement: [milliseconds, how far], in order. */
export type Take = [number, number][];

/** Cuts off the waiting at either end and counts it from 0 to 1 in both directions. */
export function trimTake(take: Take): { points: Take; duration: number } | null {
  if (take.length < 3) return null;
  const end = take[take.length - 1][1];
  if (end < 0.3) return null;
  const all = take.map(([t, p]): [number, number] => [t, p / end]);
  let a = all.findIndex(([, p]) => Math.abs(p) > 0.004);
  let b = all.length - 1;
  while (b > 0 && Math.abs(all[b - 1][1] - 1) < 0.004) b--;
  a = Math.max(0, a - 1);
  const duration = all[b][0] - all[a][0];
  if (duration < 30) return null;
  const points = all.slice(a, b + 1).map(([t, p]): [number, number] => [(t - all[a][0]) / duration, p]);
  points[0][1] = 0;
  points[points.length - 1][1] = 1;
  return { points, duration };
}

/** The CSS curve that comes nearest to a trimmed movement, and how far off it is on average, 0 to 1. */
export function fitCurve(points: Take): { curve: Curve; miss: number } {
  const N = 36;
  const wanted: number[] = [];
  for (let i = 1, j = 0; i < N; i++) {
    const t = i / N;
    while (j < points.length - 2 && points[j + 1][0] < t) j++;
    const [[t0, p0], [t1, p1]] = [points[j], points[j + 1]];
    wanted.push(p0 + (p1 - p0) * clamp((t - t0) / (t1 - t0 || 1), 0, 1));
  }
  const cost = (c: Curve) => {
    let sum = 0;
    for (let i = 1; i < N; i++) sum += (curveAt(c, i / N) - wanted[i - 1]) ** 2;
    // of two that fit as well, the plainer: handles that fly off for nothing are hard to work with
    return sum / (N - 1) + 0.00002 * (Math.abs(c[1] - 0.5) + Math.abs(c[3] - 0.5));
  };
  const lo: Curve = [0, -0.35, 0, -0.35];
  const hi: Curve = [1, 1.5, 1, 1.5];
  let best: Curve = [0.25, 0.1, 0.25, 1];
  let least = Infinity;
  for (const from of [[0.2, 0.6, 0.3, 1], [0.6, 0, 0.4, 1], [0.6, 0.1, 0.9, 0.6], [0.3, 1.3, 0.6, 1]] as Curve[]) {
    let at = from;
    let here = cost(at);
    for (let step = 0.2; step > 0.004; ) {
      let moved = false;
      for (let k = 0; k < 4; k++)
        for (const s of [step, -step]) {
          const next = [...at] as Curve;
          next[k] = clamp(next[k] + s, lo[k], hi[k]);
          const c = cost(next);
          if (c < here) [at, here, moved] = [next, c, true];
        }
      if (!moved) step /= 2;
    }
    if (here < least) [best, least] = [at, here];
  }
  const curve = best.map((v) => Number(v.toFixed(2))) as Curve;
  return { curve, miss: Math.sqrt(least) };
}
