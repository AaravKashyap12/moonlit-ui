/*
 * A picture cut in level lines, as the text of an SVG: for whatever is made of things in front of other things, such as
 * the harbour in Article.
 *
 * Each thing is an outline, and how dark it is from 0 to 1, or that for each place in it. They are laid down in order,
 * the nearest last. Then every line is followed from the left to the right, and where it crosses into something else it
 * goes on thicker or thinner. So nothing is ever drawn through anything else, and how dark it is is only ever how wide
 * a line is. The inks are handed to it, so that they can be your theme's.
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
/** The same few accidents every time. */
export const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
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

/** From how dark to how wide goes in so many steps. */
const STEPS = 12;
/** How many lines there should be from the top to the foot of something this tall, in pixels, so that a screen can keep them apart. */
export const rowsFor = (tall: number) => {
  const real = typeof window === "undefined" ? 2 : window.devicePixelRatio || 1;
  return Math.max(12, Math.round((tall * real) / (real > 1.5 ? 4 : 3)));
};
export function levels(things: Thing[], w: number, h: number, rows: number, inks: Inks, { line = 0.8, step = 5, over = "", crop }: { line?: number; step?: number; /** What is drawn over it all, as the text of an SVG. */ over?: string; /** In a place of another shape it's cut off at the sides, and not stretched. */ crop?: boolean } = {}) {
  const gap = h / rows;
  const lines: Record<string, string[]> = {};
  const tall = things.map(({ of }) => [Math.min(...of.map((p) => p[1])), Math.max(...of.map((p) => p[1]))] as const);
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) * gap;
    // what can be seen along this line, from one side to the other
    let seen: [from: number, to: number, of: Thing][] = [];
    things.forEach((t, k) => {
      if (y < tall[k]![0] || y > tall[k]![1]) return;
      const at = t.of
        .flatMap((a, i) => {
          const b = t.of[(i + 1) % t.of.length]!;
          return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
        })
        .sort((a, b) => a - b);
      for (let i = 0; i + 1 < at.length; i += 2) {
        const [a, b] = [Math.max(0, at[i]!), Math.min(w, at[i + 1]!)];
        if (b - a < 0.2) continue;
        seen = seen.flatMap(([p, q, was]): typeof seen => (q <= a || p >= b ? [[p, q, was]] : [...(p < a ? [[p, a, was] as [number, number, Thing]] : []), ...(q > b ? [[b, q, was] as [number, number, Thing]] : [])]));
        seen.push([a, b, t]);
      }
    });
    for (const [a, b, t] of seen) {
      const put = (from: number, to: number, n: number) => n > 0 && to - from > 0.3 && (lines[`${t.in ?? "ink"} ${Math.min(STEPS, n)}`] ??= []).push(`M${r1(from)} ${r1(y)}H${r1(to)}`);
      const { dark } = t;
      if (typeof dark === "number") {
        put(a, b, Math.round(dark * STEPS));
        continue;
      }
      let [from, was] = [a, Math.round(dark(a + 0.1, y) * STEPS)];
      for (let x = a + step; x < b; x += step) {
        const n = Math.round(dark(x, y) * STEPS);
        if (n === was) continue;
        put(from, x, was);
        [from, was] = [x, n];
      }
      put(from, b, was);
    }
  }
  // what is nearer hides the edges of what is behind it. The lines were never drawn there
  const shapes = things.map((t) => `<path fill="${inks.paper}"${t.edge ? ` stroke="${inks[t.in ?? "ink"]}" stroke-width="${t.edge === true ? line : t.edge}" stroke-linejoin="round"` : ""} d="M${t.of.map((p) => p.map(r1).join(" ")).join("L")}Z"/>`);
  const drawn = Object.entries(lines).map(([k, d]) => {
    const [ink, n] = k.split(" ") as [keyof Inks, string];
    return `<path stroke="${inks[ink]}" stroke-width="${(gap * (0.15 + 0.69 * (Number(n) / STEPS) ** 1.1)).toFixed(2)}" d="${d.join("")}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${crop ? 'preserveAspectRatio="xMidYMid slice"' : `width="${w}" height="${h}" preserveAspectRatio="none"`}>${shapes.join("")}${drawn.join("")}${over}</svg>`;
}
