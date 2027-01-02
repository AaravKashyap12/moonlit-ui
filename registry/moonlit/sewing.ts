/*
 * An alphabet for one piece of thread.
 *
 * Every letter is the way a thread goes through it, and nothing else: in from the letter before, round, and out to the
 * one after. Small letters stand on 64 and are 32 tall; what rises goes up to 8 and what hangs goes down to 92. Each
 * begins wherever the last one left off, so a word is one line from its first letter to its last. A stroke that
 * crosses, and a dot, are the same thread come up again through the cloth.
 */

type Letter = {
  /** The way through it, without a start. */
  d: string;
  /** How wide it is, and how high the thread is when it leaves. */
  w: number;
  out?: number;
  /** What is put in afterwards: the bar of a t, the dot of an i. */
  then?: string[];
  /** A letter that doesn’t begin from the one before, and where it begins. */
  from?: [x: number, y: number];
  /** The thread goes under the cloth after it, and comes up again for the next. */
  ends?: boolean;
};
/** Written by hand a word is narrower than it is drawn here. */
const NARROW = 0.86;

const SMALL: Record<string, Letter> = {
  a: { d: "C8 46 18 32 29 33C14 30 8 44 9 54C10 67 24 66 30 50C32 44 33 38 33 34C32 46 30 64 41 64C48 64 53 59 57 54", w: 57 },
  b: { d: "C16 48 32 28 31 10C29 0 21 3 19 18C17 40 12 64 24 64C36 64 41 46 33 38C36 46 45 46 53 42", w: 53, out: 42 },
  c: { d: "C8 48 17 32 30 33C34 34 34 40 30 41C27 32 10 34 10 52C10 66 26 67 35 62C41 59 45 56 48 54", w: 48 },
  d: { d: "C8 46 18 32 29 33C14 30 8 44 9 54C10 67 25 66 32 48C37 34 41 20 43 8C40 26 32 64 45 64C52 64 57 59 61 54", w: 61 },
  e: { d: "C10 50 27 46 27 37C27 29 12 30 11 46C10 59 17 65 27 64C35 63 41 58 45 54", w: 45 },
  f: { d: "C16 50 34 26 32 10C30 0 22 4 20 20C17 48 13 74 11 88C11 95 18 94 20 86C22 76 20 68 16 63C27 64 39 60 47 54", w: 47 },
  g: { d: "C8 46 18 32 29 33C14 30 8 44 9 54C10 67 25 66 31 48C33 42 34 38 34 34C32 56 30 92 16 92C4 92 12 76 30 67C40 62 49 58 55 54", w: 55 },
  h: { d: "C16 48 32 28 31 10C29 0 21 3 19 18C17 36 15 54 14 64C17 48 26 33 34 34C43 35 34 54 36 60C38 67 49 61 55 54", w: 55 },
  i: { d: "C6 48 12 40 15 33C13 46 10 64 21 64C28 64 33 59 37 54", w: 37, then: ["M19 20L19.4 20.6"] },
  j: { d: "C6 48 12 40 16 33C14 56 11 92 -2 92C-12 92 -4 76 14 67C24 62 31 58 37 54", w: 37, then: ["M20 20L20.4 20.6"] },
  k: { d: "C16 48 32 28 31 10C29 0 21 3 19 18C17 36 15 54 14 64C16 48 27 32 36 35C43 42 29 50 19 50C31 50 32 67 45 63C51 61 55 57 58 54", w: 58 },
  l: { d: "C18 50 35 28 33 10C31 0 23 3 22 18C21 44 21 64 33 64C41 64 46 59 50 54", w: 50 },
  m: { d: "C6 48 10 36 12 33C13 42 11 56 10 64C13 48 20 32 27 33C35 34 28 54 27 64C30 48 38 32 46 33C54 34 46 54 48 60C50 67 61 61 67 54", w: 67 },
  n: { d: "C6 48 10 36 12 33C13 42 11 56 10 64C13 48 22 32 30 33C39 34 30 54 32 60C34 67 45 61 51 54", w: 51 },
  o: { d: "C6 46 14 33 24 33C10 32 7 44 8 52C9 67 31 67 33 49C34 39 29 33 23 34C26 43 38 46 47 43", w: 47, out: 43 },
  p: { d: "C6 48 11 40 14 32C11 54 7 76 4 92C8 72 15 34 29 33C41 33 38 62 23 63C18 63 15 60 14 57C22 68 41 62 51 54", w: 51 },
  q: { d: "C8 46 18 32 29 33C14 30 8 44 9 54C10 67 25 66 31 48C33 42 34 38 34 34C32 54 29 78 28 90C29 96 38 88 35 76C34 70 36 66 40 63C46 59 51 57 55 54", w: 55 },
  r: { d: "C8 50 13 40 15 33C17 28 23 30 24 35C26 38 33 36 37 37C32 47 28 64 38 64C45 64 50 59 54 54", w: 54 },
  s: { d: "C8 50 18 40 20 31C22 42 33 50 31 58C28 68 11 67 7 60C18 69 37 64 47 54", w: 47 },
  t: { d: "C8 50 16 30 19 14C15 34 11 64 24 64C32 64 38 59 42 54", w: 42, then: ["M5 31C14 29 26 29 35 28"] },
  u: { d: "C6 48 10 40 12 33C10 48 8 64 18 64C29 64 34 48 36 33C34 46 32 64 43 64C50 64 55 59 59 54", w: 59 },
  v: { d: "C6 46 9 34 14 33C20 33 13 62 20 63C31 63 38 46 36 34C38 42 46 44 53 41", w: 53, out: 41 },
  w: { d: "C6 46 9 34 13 33C18 33 10 63 19 63C29 63 32 46 33 34C31 46 28 63 38 63C48 63 55 46 53 34C55 42 62 44 69 41", w: 69, out: 41 },
  x: { d: "C6 48 11 33 18 34C27 35 20 63 33 64C41 64 46 58 49 54", w: 49, then: ["M39 33C28 43 17 54 8 64"] },
  y: { d: "C6 48 10 40 12 33C10 48 8 63 17 63C28 63 33 48 35 33C33 56 30 92 17 92C5 92 12 76 30 67C40 62 49 58 55 54", w: 55 },
  z: { d: "C6 47 8 35 15 33C22 32 27 38 37 33C30 44 17 54 10 64C18 58 25 65 33 65C43 65 48 59 52 54", w: 52 },
  ß: { d: "C12 50 20 40 22 24C24 4 46 4 42 22C40 32 28 32 30 38C32 46 46 48 42 58C39 66 30 66 26 62C38 66 48 60 56 54", w: 56 },
};
/** Capitals, which stand by themselves, and let go of the thread low on the right. */
const LARGE: Record<string, Letter> = {
  A: { from: [4, 62], d: "C16 60 32 26 39 9C39 28 40 64 51 64C56 64 60 59 63 54", w: 63, then: ["M15 44C26 41 36 41 46 42"] },
  B: { from: [18, 12], d: "C16 30 12 52 8 64C12 40 14 12 31 9C49 8 46 32 21 36C52 34 49 66 21 65C14 65 9 62 8 57", w: 51, ends: true },
  C: { from: [47, 20], d: "C46 8 30 6 20 20C8 38 10 66 30 65C42 64 50 58 56 54", w: 56 },
  D: { from: [21, 11], d: "C18 30 14 50 10 63C30 68 56 56 53 32C51 12 30 6 11 15", w: 58, ends: true },
  E: { from: [44, 16], d: "C38 6 20 8 20 20C20 30 28 34 36 33C18 32 8 42 12 54C18 70 42 64 54 54", w: 54 },
  F: { from: [10, 16], d: "C24 20 42 13 56 9C38 10 33 30 29 46C26 60 21 66 12 63", w: 46, ends: true, then: ["M21 38C31 36 38 36 46 35"] },
  G: { from: [48, 20], d: "C46 6 28 6 18 22C8 40 12 62 28 62C40 62 46 50 47 40C46 60 42 88 28 90C16 90 26 74 42 66C50 62 56 58 60 54", w: 60 },
  H: { from: [14, 12], d: "C16 30 12 50 8 64M46 9C42 30 36 64 48 64C55 64 59 59 62 54", w: 62, then: ["M12 38C24 34 34 36 44 36"] },
  I: { from: [12, 15], d: "C20 10 30 11 36 10C26 12 24 30 20 46C18 58 20 65 27 64C33 63 37 59 41 54", w: 41 },
  J: { from: [12, 18], d: "C22 6 34 8 32 22C29 50 26 90 12 90C2 90 12 74 28 66C36 62 42 58 46 54", w: 46 },
  K: { from: [16, 12], d: "C17 30 13 50 9 64M48 10C38 26 26 36 15 40C30 38 34 66 50 64C56 63 60 58 63 54", w: 63 },
  L: { from: [12, 26], d: "C26 24 38 10 32 7C22 4 22 40 16 54C12 64 4 62 8 56C18 54 34 70 54 54", w: 54 },
  M: { from: [4, 62], d: "C14 54 18 24 22 10C26 26 28 46 32 58C38 42 46 22 54 10C52 30 50 64 62 64C68 64 72 59 75 54", w: 75 },
  N: { from: [4, 62], d: "C14 54 16 26 20 10C28 28 36 48 44 62C48 44 52 24 62 8C58 24 58 48 68 54", w: 68 },
  O: { from: [35, 10], d: "C14 8 6 34 10 50C16 70 47 66 51 38C53 16 40 6 27 11", w: 56, ends: true },
  P: { from: [19, 12], d: "C17 30 13 52 9 64C13 40 15 12 33 9C53 8 50 38 20 39", w: 48, ends: true },
  Q: { from: [35, 10], d: "C14 8 6 34 10 50C16 70 47 66 51 38C53 16 40 6 27 11M30 46C38 52 46 66 60 62", w: 62, ends: true },
  R: { from: [18, 12], d: "C16 30 12 52 8 64C12 40 14 12 32 9C50 8 48 36 20 37C34 38 36 66 52 64C58 63 62 58 65 54", w: 65 },
  S: { from: [44, 18], d: "C40 6 22 6 22 20C22 36 44 38 40 54C36 68 14 66 8 56C18 70 42 64 54 54", w: 54 },
  T: { from: [8, 16], d: "C22 20 42 12 54 9C36 10 32 30 29 46C27 60 32 66 40 64C46 62 50 58 53 54", w: 53 },
  U: { from: [10, 12], d: "C14 26 8 64 24 64C40 64 46 32 48 10C44 32 40 64 52 64C59 64 63 59 66 54", w: 66 },
  V: { from: [8, 14], d: "C18 8 16 44 22 64C34 48 42 26 53 9", w: 50, ends: true },
  W: { from: [8, 14], d: "C16 10 14 44 20 64C28 50 34 34 38 20C38 36 40 52 44 64C56 48 62 26 68 9C68 24 70 44 78 54", w: 78 },
  X: { from: [8, 16], d: "C20 6 24 24 30 38C36 54 44 66 54 62C58 60 60 57 62 54", w: 62, then: ["M52 9C38 28 22 48 8 64"] },
  Y: { from: [10, 12], d: "C14 24 12 40 24 40C38 40 44 24 47 10C43 40 38 90 20 90C8 90 18 74 36 66C46 62 52 58 56 54", w: 56 },
  Z: { from: [12, 16], d: "C24 8 36 18 52 10C38 30 22 46 8 62C20 54 32 68 44 64C50 62 54 58 57 54", w: 57 },
  "0": { from: [26, 12], d: "C8 12 6 64 24 64C44 64 44 12 24 12", w: 50, out: 54 }, "1": { from: [10, 24], d: "C16 20 20 14 24 10C22 30 20 50 20 64", w: 36, out: 54 }, "2": { from: [10, 22], d: "C12 6 40 6 36 26C32 42 16 52 8 63C20 58 32 66 44 60", w: 50, out: 54 },
  "3": { from: [10, 16], d: "C22 6 40 12 34 26C30 34 22 35 18 35C36 34 44 46 36 56C28 68 12 64 8 56", w: 48, out: 54 }, "4": { from: [26, 10], d: "C20 26 14 38 8 46C20 48 34 46 44 44M34 30C32 44 30 54 30 64", w: 50, out: 54 }, "5": { from: [40, 11], d: "C32 13 24 13 17 12C16 22 15 28 14 34C28 28 44 38 38 52C32 68 12 66 8 56", w: 48, out: 54 },
  "6": { from: [36, 10], d: "C18 18 8 38 10 52C12 68 38 68 38 50C38 36 18 34 11 48", w: 48, out: 54 }, "7": { from: [8, 13], d: "C20 16 32 14 42 11C32 28 24 46 20 64", w: 46, out: 54 }, "8": { from: [34, 20], d: "C32 8 12 8 14 22C16 34 40 40 38 54C34 68 8 66 10 52C12 40 34 34 34 20", w: 48, out: 54 }, "9": { from: [38, 24], d: "C36 8 12 10 12 24C12 40 34 38 38 22C36 40 32 54 26 64", w: 48, out: 54 },
};
const MARKS: Record<string, Letter> = {
  "-": { from: [6, 44], d: "C12 42 20 42 26 42", w: 34, out: 54 }, "’": { from: [8, 12], d: "C10 16 8 22 4 26", w: 14, out: 54 }, "'": { from: [8, 12], d: "C10 16 8 22 4 26", w: 14, out: 54 }, "&": { from: [48, 40], d: "C40 64 14 70 12 52C12 38 36 32 32 16C28 4 14 10 18 24C24 42 36 60 52 62", w: 58, out: 54 },
  "!": { from: [14, 9], d: "C13 24 12 36 11 46M10 62L10.4 62.6", w: 22, out: 54 }, "?": { from: [8, 18], d: "C14 4 36 8 32 24C30 34 18 36 18 48M17 62L17.4 62.6", w: 40, out: 54 }, ".": { from: [5, 63], d: "L5.4 63.6", w: 14, out: 54 }, ",": { from: [8, 60], d: "C10 66 8 70 4 74", w: 14, out: 54 },
};
/** What sits over a letter in the languages that are written with these. */
const OVER: Record<string, string> = { "\u0301": "M14 24L26 14", "\u0300": "M12 14L24 24", "\u0302": "M10 24L20 13L30 24", "\u0308": "M12 20L12.4 20.6M27 19L27.4 19.6", "\u0303": "M8 21C14 12 22 26 31 16", "\u030a": "M20 24C13 24 13 12 20 12C27 12 27 24 20 24", "\u030c": "M10 13L20 23L30 13" };
const UNDER: Record<string, string> = { "\u0327": "M24 66C30 72 26 80 17 77" };

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Moves a path along, and draws it in to its width. */
const moved = (d: string, by: number) => {
  let at = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => (at++ % 2 ? n : String(r1((Number(n) + by) * NARROW))));
};
const split = (word: string) => [...word.normalize("NFD")].reduce<[string, string[]][]>((list, c) => (/\p{M}/u.test(c) && list.length ? (list[list.length - 1][1].push(c), list) : [...list, [c, []]]), []);

/** Whether there is a way through all of it. */
export const sews = (word: string) => split(word).every(([c, marks]) => (c === " " || SMALL[c] || LARGE[c] || MARKS[c]) && marks.every((m) => OVER[m] || UNDER[m]));

export type Sewn = { /** The pieces of it, in the order they are sewn. */ strokes: string[]; /** How wide it is, where a small letter is 32 tall. */ width: number; /** Where the thread is left at the end. */ end: [x: number, y: number] };
/** The way a thread goes through a word. */
export function sew(word: string): Sewn {
  const strokes: string[] = [];
  let after: string[] = [];
  let now = "";
  let [x, y] = [0, 54];
  const put = () => {
    if (now) strokes.push(...now.split(/(?=M)/));
    strokes.push(...after);
    now = "";
    after = [];
  };
  for (const [c, marks] of split(word)) {
    if (c === " ") {
      put();
      x += 24;
      y = 54;
      continue;
    }
    const joined = !!SMALL[c];
    const l = SMALL[c] ?? LARGE[c] ?? MARKS[c];
    if (!joined) put();
    // a small letter goes on from the one before; the first of a word comes in from a little to the left
    if (!now) now = moved(l.from ? `M${l.from[0]} ${l.from[1]}` : `M-1 ${y + 3}`, x);
    now += moved(l.d, x);
    after.push(...(l.then ?? []).map((d) => moved(d, x)), ...marks.map((m) => moved(OVER[m] ?? UNDER[m], x)));
    x += l.w;
    y = l.out ?? 54;
    if (l.ends || MARKS[c] || /\d/.test(c)) put();
  }
  put();
  return { strokes, width: Math.max(1, r1(x * NARROW)), end: [r1(x * NARROW), y] };
}

/* ------------------------------------------------------------------ what the thread itself looks like */

/** A way as places a little way apart, with how far along each is. Only M, C and L, as everything here is. */
function walk(d: string, every = 0.7) {
  const at: [x: number, y: number, along: number][] = [];
  const go = (x: number, y: number) => {
    const last = at[at.length - 1];
    at.push([x, y, last ? last[2] + Math.hypot(x - last[0], y - last[1]) : 0]);
  };
  for (const [, c, list] of d.matchAll(/([MCL])([^MCL]*)/g)) {
    const n = (list!.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (c !== "C") for (let i = 0; i + 1 < n.length; i += 2) go(n[i]!, n[i + 1]!);
    else
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [x0, y0] = at[at.length - 1]!;
        const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        const steps = Math.max(2, Math.ceil((Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2)) / every));
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          go(u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3);
        }
      }
  }
  return at;
}

/**
 * Two strands twisted together, along a way through a word, as the outlines of its stitches in the order they're sewn.
 * Every turn of the strands is a small slanting piece, with a hair of light between it and the next. At the end of a
 * stitch the thread goes down through the paper, and comes up a little further on; it does the same where it turns back
 * on itself. `wide` is how thick it is, where a small letter is 32 tall.
 */
export function strands(d: string, { wide = 5.6, stitch = 19, twist = 2.9 }: { wide?: number; /** 0 is a length that lies loose. */ stitch?: number; twist?: number } = {}): string[] {
  const at = walk(d);
  const long = at[at.length - 1]?.[2] ?? 0;
  const R = wide / 2;
  // a dot is one stitch, across
  if (long < 2) {
    const [x, y] = at[0] ?? [0, 0];
    return [`M${r1(x - R)} ${r1(y)}a${r1(R)} ${r1(R)} 0 1 0 ${r1(wide)} 0a${r1(R)} ${r1(R)} 0 1 0 ${r1(-wide)} 0Z`];
  }
  let i = 1;
  const place = (k: number) => {
    while (i > 1 && at[i - 1]![2] > k) i--;
    while (i < at.length - 1 && at[i]![2] < k) i++;
    const [a, b] = [at[i - 1]!, at[i]!];
    const t = (k - a[2]) / (b[2] - a[2] || 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;
  };
  // where it turns back on itself
  const ends = [0];
  for (let k = 3; stitch && k < long - 3; k += 0.5) {
    const [p, q, r] = [place(k - 1.4), place(k), place(k + 1.4)];
    const [a, b] = [[q[0] - p[0], q[1] - p[1]] as const, [r[0] - q[0], r[1] - q[1]] as const];
    if (a[0] * b[0] + a[1] * b[1] < 0.3 * Math.hypot(...a) * Math.hypot(...b) && k - ends[ends.length - 1]! > 4) ends.push(k);
  }
  ends.push(long);
  const out: string[] = [];
  for (let e = 1; e < ends.length; e++) {
    const [from, whole] = [ends[e - 1]!, ends[e]! - ends[e - 1]!];
    const many = stitch ? Math.max(1, Math.round(whole / stitch)) : 1;
    for (let q = 0; q < many; q++) {
      const a = from + (whole * q) / many + (q ? 0.7 : 0);
      const b = from + (whole * (q + 1)) / many - (q < many - 1 ? 0.7 : 0);
      const turns = Math.max(1, Math.round((b - a) / twist));
      /** A place on one side of it, thinner towards the ends of the stitch. */
      const side = (k: number, s: number) => {
        const on = Math.min(b, Math.max(a, k));
        const w = s * R * Math.min(1, Math.sqrt(Math.min(on - a, b - on) / (stitch ? 2.6 : 1.4) + 0.14));
        const [x, y] = place(on);
        const [p, n] = [place(Math.max(a, on - 1.5)), place(Math.min(b, on + 1.5))];
        const l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
        return [x - ((n[1] - p[1]) / l) * w, y + ((n[0] - p[0]) / l) * w] as const;
      };
      let one = "";
      for (let j = 0; j < turns; j++) {
        const [u, v] = [a + ((b - a) * j) / turns, a + ((b - a) * (j + 1)) / turns];
        const [l, r] = [j ? 0.36 : -9, j < turns - 1 ? 0.36 : -9];
        // leaning forward: the far side of a turn is a little ahead of the near one
        const [u0, u1, d0, d1] = [u + 1.3 + l, v + 1.3 - r, u - 1.3 + l, v - 1.3 - r];
        one += `M${[side(u0, 1), side((u0 + u1) / 2, 1), side(u1, 1), side(d1, -1), side((d0 + d1) / 2, -1), side(d0, -1)].map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`;
      }
      out.push(one);
    }
  }
  return out;
}
