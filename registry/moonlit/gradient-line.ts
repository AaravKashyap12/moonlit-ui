import { contrast, parseColor, toHex, type Oklch } from "./color-words";

/* The sums behind the gradient editor: a line drawn on a picture, the CSS for it, and where words can be read on it. */

export type Point = { x: number; y: number };
export type GradientStop = { color: string; /** 0 to 1 along the line. */ at: number };
export type Gradient = {
  shape: "linear" | "radial";
  /** Where the first colour is, as parts of the picture: 0,0 is the top left and 1,1 the bottom right. */
  from: Point;
  /** Where the last colour is. For a round one, any point on its edge. */
  to: Point;
  /** The first is at 0 and the last at 1. */
  stops: GradientStop[];
};

const grey: Oklch = { l: 0.6, c: 0, h: 0, a: 1 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pc = (v: number) => `${Number((v * 100).toFixed(1))}%`;

/** Turns places along the drawn line into places along the line CSS would use. */
function placed(g: Gradient, ratio: number) {
  const [ax, ay, bx, by] = [g.from.x * ratio, g.from.y, g.to.x * ratio, g.to.y];
  const [dx, dy] = [bx - ax, by - ay];
  const long = Math.hypot(dx, dy) || 0.001;
  if (g.shape === "radial") {
    const reach = Math.max(...[0, ratio].flatMap((x) => [0, 1].map((y) => Math.hypot(x - ax, y - ay))));
    return { head: `circle at ${pc(g.from.x)} ${pc(g.from.y)}`, name: "radial-gradient", at: (t: number) => (t * long) / reach };
  }
  const [ux, uy] = [dx / long, dy / long];
  const L = Math.abs(ratio * ux) + Math.abs(uy);
  const start = ((ax - ratio / 2) * ux + (ay - 0.5) * uy) / L + 0.5;
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return { head: `${Number(((angle + 360) % 360).toFixed(1))}deg`, name: "linear-gradient", at: (t: number) => start + (t * long) / L };
}

/** The CSS, for a box of this shape (its width over its height). */
export function gradientCss(g: Gradient, ratio: number) {
  const p = placed(g, ratio);
  const stops = [...g.stops].sort((a, b) => a.at - b.at).map((s) => `${s.color} ${pc(p.at(s.at))}`);
  return `${p.name}(${p.head} in oklab, ${stops.join(", ")})`;
}

/** How far along the line a place in the picture is. */
export function along(g: Gradient, ratio: number, p: Point) {
  const [ax, ay, bx, by] = [g.from.x * ratio, g.from.y, g.to.x * ratio, g.to.y];
  const long = Math.hypot(bx - ax, by - ay) || 0.001;
  const [x, y] = [p.x * ratio - ax, p.y - ay];
  return g.shape === "radial" ? Math.hypot(x, y) / long : (x * (bx - ax) + y * (by - ay)) / long ** 2;
}

/** The colour at a place along the line, mixed as the browser mixes it. */
export function mixer(stops: GradientStop[]) {
  const list = [...stops]
    .sort((a, b) => a.at - b.at)
    .map((s) => {
      const c = parseColor(s.color) ?? grey;
      const h = (c.h * Math.PI) / 180;
      return { at: s.at, l: c.l, a: c.c * Math.cos(h), b: c.c * Math.sin(h) };
    });
  return (t: number): Oklch => {
    const i = list.findIndex((s) => s.at >= t);
    const hi = list[i < 0 ? list.length - 1 : i];
    const lo = list[i <= 0 ? (i < 0 ? list.length - 1 : 0) : i - 1];
    const k = hi.at === lo.at ? 0 : clamp((t - lo.at) / (hi.at - lo.at), 0, 1);
    const [l, a, b] = [lo.l + (hi.l - lo.l) * k, lo.a + (hi.a - lo.a) * k, lo.b + (hi.b - lo.b) * k];
    return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360, a: 1 };
  };
}
export const colourAt = (stops: GradientStop[], t: number) => toHex(mixer(stops)(clamp(t, 0, 1)));

const STEPS = 400;
/** For every place along the line: can words of this colour be read there? */
export function clearAlong(stops: GradientStop[], ink: string, least: number) {
  const mix = mixer(stops);
  const words = parseColor(ink) ?? grey;
  const ok = Array.from({ length: STEPS + 1 }, (_, i) => contrast(mix(i / STEPS), words) >= least);
  return (t: number) => ok[Math.round(clamp(t, 0, 1) * STEPS)];
}

/** The same gradient again, as a mask: solid wherever the words can't be read. */
export function unclearMask(g: Gradient, ratio: number, clear: (t: number) => boolean) {
  const p = placed(g, ratio);
  const parts: string[] = [];
  let was = clear(0);
  parts.push(`${was ? "#0000" : "#000"} 0%`);
  for (let i = 1; i <= STEPS; i++) {
    const is = clear(i / STEPS);
    if (is === was) continue;
    const at = pc(Math.max(0, p.at((i - 0.5) / STEPS)));
    parts.push(`${was ? "#0000" : "#000"} ${at}`, `${is ? "#0000" : "#000"} ${at}`);
    was = is;
  }
  parts.push(`${was ? "#0000" : "#000"} 100%`);
  return `${p.name}(${p.head}, ${parts.join(", ")})`;
}

/** Each letter as a box, measured from the middle of the words, in parts of the picture. */
export type Letter = { l: number; r: number; t: number; b: number };
const inside = (g: Gradient, ratio: number, clear: (t: number) => boolean, at: Point, k: Letter) => {
  const [mx, my] = [(k.l + k.r) / 2, (k.t + k.b) / 2];
  for (const [x, y] of [[mx, my], [k.l, k.t], [k.r, k.t], [k.l, k.b], [k.r, k.b]]) if (!clear(along(g, ratio, { x: at.x + x, y: at.y + y }))) return false;
  return true;
};
export const unclearLetters = (g: Gradient, ratio: number, clear: (t: number) => boolean, at: Point, letters: Letter[]) => letters.map((k) => !inside(g, ratio, clear, at, k));

/** The nearest place where every letter can be read, if there is one. Clear of the knobs too, if it can be. */
export function nearestClear(g: Gradient, ratio: number, clear: (t: number) => boolean, at: Point, letters: Letter[]): Point | null {
  if (!letters.length) return null;
  const pad = 0.05;
  const knobs = g.stops.map((s) => ({ x: g.from.x + (g.to.x - g.from.x) * s.at, y: g.from.y + (g.to.y - g.from.y) * s.at }));
  const box = { l: Math.min(...letters.map((k) => k.l)), r: Math.max(...letters.map((k) => k.r)), t: Math.min(...letters.map((k) => k.t)), b: Math.max(...letters.map((k) => k.b)) };
  let best: Point | null = null;
  let least = Infinity;
  for (let i = 0; i <= 60; i++)
    for (let j = 0; j <= 60; j++) {
      const x = pad / ratio - box.l + (i / 60) * (1 - (2 * pad) / ratio - (box.r - box.l));
      const y = pad - box.t + (j / 60) * (1 - 2 * pad - (box.b - box.t));
      const under = knobs.some((k) => k.x > x + box.l - 0.05 && k.x < x + box.r + 0.05 && k.y > y + box.t - 0.09 && k.y < y + box.b + 0.09);
      const far = Math.hypot((x - at.x) * ratio, y - at.y) + (under ? 1 : 0);
      if (far < least && letters.every((k) => inside(g, ratio, clear, { x, y }, k))) [best, least] = [{ x, y }, far];
    }
  return best;
}
