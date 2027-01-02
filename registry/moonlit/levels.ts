import { chance, evenly, lightOf } from "./engraved";

/*
 * A picture cut in level lines, as the text of an SVG: for whatever is made of things in front of other things, such as
 * the harbour in Article.
 *
 * Each thing is an outline, and how dark it is from 0 to 1, or that for each place in it. They are laid down in order,
 * the nearest last. Then every line is followed from the left to the right, and where it crosses into something else it
 * goes on thicker or thinner. So nothing is ever drawn through anything else, and how dark it is is only ever how wide
 * a line is. The inks are handed to it, so that they can be your theme's.
 *
 * It's made for the size it will be seen at, and for that screen: every line starts on a real pixel, and where it covers
 * only a part of one, that one is as strong as that part. So it's as clean on an ordinary screen as on a fine one.
 */

export type Inks = { ink: string; pale: string; live: string; paper: string };
type Pts = (readonly [number, number])[];
export type Thing = {
  of: Pts;
  dark: number | ((x: number, y: number) => number);
  /** Which ink it's in. Black, if left out. */
  in?: "pale" | "live";
  /** A line along its edge: as wide as the rest, or this wide. */
  edge?: boolean | number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
export { chance };
export const box = (x: number, y: number, w: number, h: number): Pts => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const disc = (x: number, y: number, r: number): Pts => Array.from({ length: 28 }, (_, i) => [x + r * Math.cos((i / 28) * Math.PI * 2), y + r * Math.sin((i / 28) * Math.PI * 2)] as const);
/** The outline a path makes, if it's only M, C, L and Z. */
export const outline = (d: string): Pts => {
  const at: [number, number][] = [];
  for (const [, c, list] of d.matchAll(/([MCL])([^MCLZ]*)/g)) {
    const n = (list!.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (c !== "C") for (let i = 0; i + 1 < n.length; i += 2) at.push([n[i]!, n[i + 1]!]);
    else
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [a, b] = at[at.length - 1]!;
        const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (let k = 1; k <= 12; k++) {
          const [t, u] = [k / 12, 1 - k / 12];
          at.push([u ** 3 * a + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * b + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]);
        }
      }
  }
  return at;
};
/** Everything between a line across and its foot. */
export const under = (f: (x: number) => number, from: number, to: number, foot: number, step = 8): Pts => {
  const top: [number, number][] = [];
  for (let x = from; x < to; x += step) top.push([x, f(x)]);
  return [...top, [to, f(to)], [to, foot], [from, foot]];
};
/** One where something is, and nothing far from it. */
export const soft = (x: number, y: number, cx: number, cy: number, a: number, b: number) => Math.exp(-(((x - cx) / a) ** 2) - ((y - cy) / b) ** 2);

/** A part of a pixel, as finely as is worth it here. */
const PARTS = 16;
/**
 * The things, on a field `w` by `h`, as a picture that is `wide` by `tall` pixels of the page. It fills that, or with
 * `crop` it keeps its shape and what doesn't fit is cut off: at both sides the same, and `crop` of it from the top.
 */
export function levels(things: Thing[], [w, h]: readonly [w: number, h: number], [wide, tall]: readonly [wide: number, tall: number], inks: Inks, { line = 0.8, over = "", crop }: { /** How wide an edge is. */ line?: number; /** What is drawn over it all, as the text of an SVG. */ over?: string; /** From 0, and all of it goes from the foot, to 1. */ crop?: number } = {}) {
  const real = typeof window === "undefined" ? 2 : window.devicePixelRatio || 1;
  const [W, H] = [Math.round(wide * real), Math.round(tall * real)];
  const [sx, sy] = crop !== undefined ? [Math.max(W / w, H / h), Math.max(W / w, H / h)] : [W / w, H / h];
  const [ox, oy] = [(W - w * sx) / 2, (H - h * sy) * (crop ?? 0)];
  // lines are so many real pixels apart that the screen can keep them from each other
  const gap = real > 1.5 ? 4 : 3;
  const every = 3 / sx;
  const light = { ink: lightOf(inks.ink), pale: lightOf(inks.pale), live: lightOf(inks.live), paper: lightOf(inks.paper) };
  const lines: Record<string, string[]> = {};
  const reach = things.map(({ of }) => [Math.min(...of.map((p) => p[1])), Math.max(...of.map((p) => p[1]))] as const);
  for (let row = 0; row < H; row += gap) {
    const y = (row + gap / 2 - oy) / sy;
    // what can be seen along this line, from one side to the other
    let seen: [from: number, to: number, of: Thing][] = [];
    things.forEach((t, k) => {
      if (y < reach[k]![0] || y > reach[k]![1]) return;
      const at = t.of
        .flatMap((a, i) => {
          const b = t.of[(i + 1) % t.of.length]!;
          return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
        })
        .sort((a, b) => a - b);
      for (let i = 0; i + 1 < at.length; i += 2) {
        const [a, b] = [Math.max(-ox / sx, at[i]!), Math.min((W - ox) / sx, at[i + 1]!)];
        if (b - a < 0.2) continue;
        seen = seen.flatMap(([p, q, was]): typeof seen => (q <= a || p >= b ? [[p, q, was]] : [...(p < a ? [[p, a, was] as [number, number, Thing]] : []), ...(q > b ? [[b, q, was] as [number, number, Thing]] : [])]));
        seen.push([a, b, t]);
      }
    });
    for (const [a, b, t] of seen) {
      const { dark } = t;
      const ink = t.in ?? "ink";
      /** From here to there it covers so many parts of a pixel: all of some of them, and of the next one a part. */
      const put = (from: number, to: number, parts: number) => {
        if (to - from < 0.3 || !parts) return;
        const [whole, rest] = [Math.floor(parts / PARTS), parts % PARTS];
        const way = `${r1(from)} `;
        if (whole) (lines[`${ink} ${whole} ${PARTS}`] ??= []).push(`M${way}${row + whole / 2}H${r1(to)}`);
        if (rest) (lines[`${ink} 1 ${rest}`] ??= []).push(`M${way}${row + whole + 0.5}H${r1(to)}`);
      };
      const partsOf = (v: number) => (v < 0.042 ? 0 : Math.round(gap * (0.15 + 0.69 * Math.min(1, v) ** 1.1) * PARTS));
      if (typeof dark === "number") {
        put(a * sx + ox, b * sx + ox, partsOf(dark));
        continue;
      }
      let [from, was] = [a * sx + ox, partsOf(dark(a + 0.1, y))];
      for (let x = a + every; x < b; x += every) {
        const now = partsOf(dark(x, y));
        if (now === was) continue;
        // on the edge of a pixel, so that one piece goes on exactly where the last one stops
        const at = Math.round(x * sx + ox);
        put(from, at, was);
        [from, was] = [at, now];
      }
      put(from, b * sx + ox, was);
    }
  }
  // what is nearer hides the edges of what is behind it. The lines were never drawn there
  const shapes = things.map((t) => `<path fill="${inks.paper}"${t.edge ? ` stroke="${inks[t.in ?? "ink"]}" stroke-width="${t.edge === true ? line : t.edge}" stroke-linejoin="round"` : ""} d="M${t.of.map((p) => p.map(r1).join(" ")).join("L")}Z"/>`);
  const drawn = Object.entries(lines).map(([k, d]) => {
    const [ink, thick, part] = k.split(" ") as [keyof Inks, string, string];
    return `<path stroke="${inks[ink]}" stroke-width="${thick}"${Number(part) < PARTS ? ` stroke-opacity="${evenly(Number(part) / PARTS, Math.max(0.1, light[ink]), light.paper).toFixed(3)}"` : ""} d="${d.join("")}"/>`;
  });
  const field = (what: string) => `<g transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${sx.toFixed(5)} ${sy.toFixed(5)})">${what}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${wide}" height="${tall}" preserveAspectRatio="none">${field(shapes.join(""))}${drawn.join("")}${over && field(over)}</svg>`;
}
