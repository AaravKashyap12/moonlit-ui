import { useMemo } from "react";

/*
 * A bell made of everything it rang for: a dot for each time it called you, hung from a line.
 *
 * So it's as big as it was loud, and nobody has to be told. What would still come is in colour, and the rest of it has
 * gone grey where it was. While all of it still comes, the dots that are strong are the ones you opened.
 */

/** Half as wide as it is at each part of its height, from its crown to its lip, where it's one across at the mouth. */
const SHAPE = [[0, 0.1], [0.05, 0.2], [0.13, 0.258], [0.26, 0.28], [0.44, 0.298], [0.58, 0.33], [0.7, 0.385], [0.82, 0.455], [0.92, 0.5], [1, 0.5]] as const;
const TALL = 0.9;
const half = (v: number) => {
  const i = Math.max(1, SHAPE.findIndex(([at]) => at >= v));
  const [[a, p], [b, q]] = [SHAPE[i - 1]!, SHAPE[i]!];
  return p + (q - p) * Math.min(1, (v - a) / (b - a));
};
const sum = (rows: number[]) => rows.reduce((a, b) => a + b, 0);

/** How many dots there are in each row of the smallest bell with room for n. */
function rowsFor(n: number) {
  let rows: number[] = [];
  for (let wide = 3; sum(rows) < n && wide < 200; wide += 0.05) rows = Array.from({ length: Math.floor(wide * TALL) + 1 }, (_, y) => Math.max(1, Math.round(half(y / (wide * TALL)) * 2 * wide)));
  return rows;
}
/** Exactly n of them, two at a time so that every row stays in the middle. Inside another, each row falls in with that one's. */
function even(rows: number[], n: number, inside?: number[]) {
  let was = 0;
  const out = rows.map((k, i) => {
    if (inside && (inside[i]! - k) % 2) k += k > was && i % 2 ? -1 : 1;
    while (k < was) k += 2;
    return (was = k);
  });
  let over = sum(out) - n;
  for (let turn = 0; Math.abs(over) > 1 && turn < 500; turn++) {
    const i = out.length - 2 - (turn % Math.max(1, out.length - 3));
    if (over > 1 && out[i]! > 2) (out[i]! -= 2), (over -= 2);
    else if (over < -1) (out[i]! += 2), (over += 2);
  }
  return { rows: out, over };
}
/** With so few of them it's drawn by hand, row by row, and then its tongue. */
const FEW = [[], [], [1], [2], [1, 2], [1, 3], [2, 3], [1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4], [1, 2, 3, 4], [2, 4, 5], [3, 4, 5], [1, 3, 4, 5], [2, 3, 4, 5], [1, 2, 3, 4, 5]];

type Dot = { x: number; y: number; row: number };
/** Where the dots of a bell go, a dot being one across. The last of them is its tongue. */
export function bellOf(n: number) {
  const dots: Dot[] = [];
  if (n < 1) return { dots, rows: [] as number[], wide: 0, tall: 0 };
  let rows = FEW[n]!;
  if (n >= FEW.length) {
    const made = even(rowsFor(n - 1), n - 1);
    rows = made.rows;
    if (made.over) rows[Math.max(0, rows.findIndex((k) => k > 2))]! -= made.over;
  }
  rows.forEach((k, row) => {
    for (let i = 0; i < k; i++) dots.push({ x: i - (k - 1) / 2, y: row, row });
  });
  dots.push({ x: 0, y: rows.length ? rows.length + 0.16 : 0, row: rows.length });
  return { dots, rows, wide: Math.max(1, ...rows), tall: rows.length ? rows.length + 1.16 : 1 };
}
/** Which of them make a smaller bell, in the mouth of it. */
export function bellIn({ dots, rows }: ReturnType<typeof bellOf>, n: number): Set<Dot> {
  if (n >= dots.length) return new Set(dots);
  const on = new Set<Dot>();
  if (n < 1) return on;
  const foot = rows.length;
  on.add(dots[dots.length - 1]!);
  if (n > dots.length * 0.6) {
    // most of it: it fills from the mouth up, as far as it goes
    for (let row = foot - 1; row >= 0 && on.size < n; row--) for (const d of dots.filter((d) => d.row === row).sort((a, b) => Math.abs(a.x) - Math.abs(b.x) || a.x - b.x).slice(0, n - on.size)) on.add(d);
  } else if (n > 1) {
    const small = (FEW[n] ?? rowsFor(n - 1)).slice(-rows.length);
    const from = foot - small.length;
    even(small, n - 1, rows.slice(from)).rows.forEach((k, i) => {
      for (const d of dots.filter((d) => d.row === from + i).sort((a, b) => Math.abs(a.x) - Math.abs(b.x) || a.x - b.x).slice(0, k)) on.add(d);
    });
  }
  // and then exactly so many: from the top of it, or on to the top of it
  while (on.size > n) on.delete([...on].sort((a, b) => a.row - b.row || Math.abs(b.x) - Math.abs(a.x))[0]!);
  while (on.size < n) {
    const top = Math.min(foot, ...[...on].filter((d) => d.row < foot).map((d) => d.row));
    const near = (d: Dot) => Math.abs(d.row - Math.min(top, foot - 1)) * 0.8 + Math.abs(d.x);
    on.add(dots.filter((d) => !on.has(d)).sort((a, b) => near(a) - near(b))[0]!);
  }
  return on;
}

export type BellProps = {
  /** How many times it rang. */
  all: number;
  /** How many of those would still come. */
  left?: number;
  /** How many were opened. */
  opened?: number;
  /** It rings, once. */
  ring?: boolean;
  className?: string;
};
/** One of them. It is measured in dots, and --moon-bell-dot is how far it is from one to the next. */
export function Bell({ all, left = all, opened = all, ring, className }: BellProps) {
  const { wide, tall, was, strong } = useMemo(() => {
    const bell = bellOf(all);
    const draw = (dots: Iterable<Dot>) => [...dots].map((d) => `M${d.x + bell.wide / 2} ${d.y + 0.5}h.01`).join("");
    return { ...bell, was: draw(bell.dots), strong: [draw(bellIn(bell, opened)), left < all ? draw(bellIn(bell, left)) : ""] };
  }, [all, left, opened]);
  if (!all) return <span aria-hidden className={className ? `moon-bell ${className}` : "moon-bell"} />;
  return (
    <span aria-hidden className={className ? `moon-bell ${className}` : "moon-bell"} data-all={all} data-left={left} data-ring={ring && left ? "" : undefined}>
      <svg focusable="false" viewBox={`0 0 ${wide} ${tall}`} style={{ width: `calc(var(--moon-bell-dot) * ${wide})` }}>
        <path className="moon-bell-was" d={was} />
        <path className="moon-bell-all" data-on={left === all ? "" : undefined} d={was} />
        <path className="moon-bell-now" data-on={left === all ? "" : undefined} d={strong[0]} />
        <path className="moon-bell-now" data-on={left < all ? "" : undefined} d={strong[1]} />
      </svg>
    </span>
  );
}
