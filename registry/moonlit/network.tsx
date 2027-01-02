"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./network.css";

/*
 * Network that hangs.
 *
 * A drawing of what is joined to what doesn't say what matters. So this one is hung up, by the
 * thing that everything depends on, and each part hangs from the ones it is joined to. Take one
 * away and look: whatever had another thread stays where it is, and whatever hung by that one
 * alone falls to the floor. Point first, and it shows what would fall.
 *
 * At rest it already says which one matters most. The places are worked out in rows, by how far
 * each is from what holds it, so the picture is the same every time. The physics is only for what
 * has moved: it runs until everything lies still, and then stops.
 */

export type NetworkNode = {
  id: string;
  label: string;
  /** It holds itself up, and everything else hangs from it. The first one does, if none is marked. */
  anchor?: boolean;
};
export type NetworkLink = { from: string; to: string };

export type NetworkProps = Omit<React.ComponentProps<"figure">, "children"> & {
  nodes: NetworkNode[];
  /** What is joined to what. Which end is which makes no difference. */
  links: NetworkLink[];
  /** Names the chart for assistive technology. */
  label: string;
  /** The ids of what has been taken away. Controlled. */
  taken?: string[];
  defaultTaken?: string[];
  onTakenChange?: (taken: string[]) => void;
  /** Hide the line of words under it. */
  hideWords?: boolean;
};

const CHIP = 28;
const LINE = 58;
/** Room under the lowest row for two to lie on top of each other. It is only made when something falls. */
const FLOOR = 76;
const FOOT = 10;
const GAP = 12;
/** Half a chip, in lines. */
const HALF = CHIP / 2 / LINE;
/** How long the search for a clear way to hang them goes on: a few milliseconds. */
const ROUNDS = 4000;
/** A thread with a little give: it sways once and is still. */
const HOLD = { pull: 92, drag: 13.5 };
const WEIGHT = 1900;

type Body = { x: number; y: number; vx: number; vy: number; turn: number; spin: number };
type Home = { x: number; y: number };

/** Everything that can still be reached from what holds it all up, going round whatever has been taken, and round one thread. */
function heldBy(anchors: number[], next: number[][], gone: Set<number>, cut?: readonly [number, number]) {
  const held = new Set(anchors.filter((a) => !gone.has(a)));
  const queue = [...held];
  for (let i = queue.shift(); i !== undefined; i = queue.shift())
    for (const j of next[i]!) if (!gone.has(j) && !held.has(j) && !(cut?.includes(i) && cut.includes(j))) {
      held.add(j);
      queue.push(j);
    }
  return held;
}
const list = (names: string[]) => {
  const few = names.length > 5 ? [...names.slice(0, 4), `${names.length - 4} more`] : names;
  return few.length < 2 ? (few[0] ?? "") : `${few.slice(0, -1).join(", ")} and ${few[few.length - 1]}`;
};

/**
 * In a narrow box one row hangs in two or three lines, and a thread can then run behind somebody it has nothing to do
 * with, which reads as being joined to them. So they are moved about until none does: at random, but always the same
 * random, so the same data still gives the same picture. The first line stays where it is. Infinity if it can't be done.
 */
function untangle(lines: number[][], row: number[], at: number[], widths: number[], threads: (readonly [number, number])[], width: number) {
  const line: number[] = [];
  const mark = (m: number) => lines[m]!.forEach((i) => (line[i] = m));
  lines.forEach((_, m) => mark(m));
  /** Side by side in the order they stand, none over the next and none outside. */
  const fit = (m: number) => {
    const list = lines[m]!.sort((a, b) => at[a]! - at[b]!);
    let edge = width - 2;
    for (let k = list.length - 1; k >= 0; k--) {
      const i = list[k]!;
      at[i] = Math.min(at[i]!, edge - widths[i]! / 2);
      edge = at[i]! - widths[i]! / 2 - GAP;
    }
    edge = 2;
    for (const i of list) {
      at[i] = Math.max(at[i]!, edge + widths[i]! / 2);
      edge = at[i]! + widths[i]! / 2 + GAP;
    }
  };
  const holds = (m: number) => lines[m]!.reduce((s, i) => s + widths[i]! + GAP, -GAP) <= width - 4;
  const top: number[] = [];
  const low: number[] = [];
  const from: number[] = [];
  const lean: number[] = [];
  let behind = 0;
  const cost = () => {
    behind = 0;
    let sum = 0;
    for (let k = 0; k < threads.length; k++) {
      const [p, q] = threads[k]!;
      const [a, b] = line[p]! > line[q]! ? [q, p] : [p, q];
      const t = (top[k] = line[a]!);
      const l = (low[k] = line[b]!);
      const over = at[b]! - at[a]!;
      from[k] = at[a]!;
      const by = (lean[k] = l > t ? over / (l - t) : 0);
      sum += (Math.abs(over) / width) * 0.3 + (l - t) * 0.05;
      if (l === t) {
        for (const c of lines[t]!) if ((at[c]! - at[a]!) * (at[c]! - at[b]!) < 0) behind++;
      } else
        // over the whole height of a chip, not only at its middle: a slanted thread can still clip a corner
        for (let m = t; m <= l; m++) {
          const [y0, y1] = [m === t ? 0 : m - t - HALF, m === l ? l - t : m - t + HALF];
          const mid = at[a]! + (by * (y0 + y1)) / 2;
          const reach = (Math.abs(by) * (y1 - y0)) / 2 + 4;
          for (const c of lines[m]!) {
            if (c === a || c === b) continue;
            const under = widths[c]! / 2 + reach - Math.abs(mid - at[c]!);
            if (under > 0) behind += 0.5 + under / 60;
          }
        }
      for (let o = 0; o < k; o++) {
        const high = Math.max(t, top[o]!);
        const deep = Math.min(l, low[o]!);
        if (high >= deep) continue;
        const apart = (m: number) => at[a]! + by * (m - t) - from[o]! - lean[o]! * (m - top[o]!);
        if (apart(high) * apart(deep) < -1) sum += 0.4;
      }
    }
    return sum + behind * 3;
  };
  const start = cost();
  if (!behind || lines.length < 3) return start;
  const [lines0, at0] = [lines.map((l) => [...l]), [...at]];
  let best = { cost: start, lines: lines0, at: at0, clear: false };
  for (const seed of [7, 21]) {
    lines0.forEach((l, m) => ((lines[m] = [...l]), mark(m)));
    at0.forEach((x, i) => (at[i] = x));
    let dice = seed;
    const luck = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
    const pick = (list: number[]) => Math.floor(luck() * list.length);
    let now = start;
    let still = 0;
    for (let n = 0; n < ROUNDS && !(best.clear && still > 800); n++) {
      const warm = (1 - n / ROUNDS) ** 2;
      const m = 1 + Math.floor(luck() * (lines.length - 1));
      const list = lines[m]!;
      const kin = lines.flatMap((l, o) => (o && o !== m && row[l[0]!] === row[list[0]!] ? [o] : []));
      const kind = luck();
      const o = kind > 0.7 && kin.length ? kin[pick(kin)]! : m;
      const was = [m, o].map((k) => ({ k, list: [...lines[k]!], at: lines[k]!.map((i) => at[i]!) }));
      if (o !== m) {
        // to the other line of the same row, or in exchange for one there
        const i = pick(list);
        const other = lines[o]!;
        if (luck() < 0.6) {
          const j = pick(other);
          [list[i], other[j]] = [other[j]!, list[i]!];
        } else if (list.length > 1) other.push(...list.splice(i, 1));
      } else if (kind > 0.5 && list.length > 1) {
        const [i, j] = [list[pick(list)]!, list[pick(list)]!];
        [at[i], at[j]] = [at[j]!, at[i]!];
      } else {
        const i = list[pick(list)]!;
        at[i] = at[i]! + (luck() - 0.5) * width * (0.12 + 0.7 * warm);
      }
      let next = Infinity;
      if (o === m || (holds(m) && holds(o))) {
        for (const k of new Set([m, o])) {
          fit(k);
          mark(k);
        }
        next = cost();
      }
      still++;
      if (next < now || luck() < Math.exp((now - next) / (0.7 * warm + 1e-4))) {
        now = next;
        if (now < best.cost - 1e-6) {
          best = { cost: now, lines: lines.map((l) => [...l]), at: [...at], clear: !behind };
          still = 0;
        }
      } else
        for (const w of was) {
          lines[w.k] = w.list;
          w.list.forEach((i, k) => (at[i] = w.at[k]!));
          mark(w.k);
        }
    }
    if (best.clear) break;
  }
  best.lines.forEach((l, m) => (lines[m] = l));
  best.at.forEach((x, i) => (at[i] = x));
  return best.clear ? best.cost : Infinity;
}

/** Rows by distance from the anchors, in an order that crosses few threads, each near what it hangs from. */
function hang(count: number, anchors: number[], next: number[][], widths: number[], width: number) {
  const far = Array.from({ length: count }, () => -1);
  let row = [...anchors];
  row.forEach((i) => (far[i] = 0));
  const rows: number[][] = [];
  while (row.length) {
    rows.push(row);
    const below: number[] = [];
    for (const i of row) for (const j of next[i]!) if (far[j] === -1) {
      far[j] = rows.length;
      below.push(j);
    }
    row = below;
  }
  const loose = far.flatMap((f, i) => (f === -1 ? [i] : []));
  if (loose.length) rows.push(loose);
  const at = Array.from({ length: count }, () => width / 2);
  /** Side by side over most of the width, or closer if there are many. */
  const spread = (list: number[]) => {
    const own = list.reduce((s, i) => s + widths[i]!, 0);
    const gap = clamp((width * 0.92 - own) / list.length, GAP, 86);
    let x = (width - own - gap * (list.length - 1)) / 2;
    for (const i of list) {
      at[i] = x + widths[i]! / 2;
      x += widths[i]! + gap;
    }
  };
  rows.forEach(spread);
  const middle = (i: number) => (next[i]!.length ? next[i]!.reduce((s, j) => s + at[j]!, 0) / next[i]!.length : at[i]!);
  for (let sweep = 0; sweep < 6; sweep++)
    for (const list of sweep % 2 ? [...rows].reverse() : rows) {
      const want = new Map(list.map((i) => [i, middle(i)]));
      list.sort((a, b) => want.get(a)! - want.get(b)!);
      spread(list);
    }
  // then two at a time change places, for as long as that leaves fewer threads crossed, or shorter ones
  const threads = next.flatMap((all, a) => all.filter((b) => b > a).map((b) => [a, b] as const));
  const cost = () => {
    let sum = 0;
    threads.forEach(([a, b], k) => {
      sum += Math.abs(at[a]! - at[b]!) / width;
      // a thread along a row runs behind whatever hangs between its ends
      if (far[a] === far[b]) sum += 1.5 * Math.max(0, Math.abs(rows[far[a]!]!.indexOf(a) - rows[far[b]!]!.indexOf(b)) - 1);
      for (let m = k + 1; m < threads.length; m++) {
        const [c, d] = threads[m]!;
        const [p, q] = far[a]! <= far[b]! ? [a, b] : [b, a];
        const [r, s] = far[c]! <= far[d]! ? [c, d] : [d, c];
        if (far[p] === far[r] && far[q] === far[s] && (at[p]! - at[r]!) * (at[q]! - at[s]!) < 0) sum += 1;
      }
    });
    return sum;
  };
  if (count <= 40) {
    let best = cost();
    for (let round = 0, better = true; better && round < 6; round++) {
      better = false;
      for (const list of rows)
        for (let i = 0; i < list.length; i++)
          for (let j = i + 1; j < list.length; j++) {
            [list[i], list[j]] = [list[j]!, list[i]!];
            spread(list);
            const now = cost();
            if (now < best - 1e-6) [best, better] = [now, true];
            else {
              [list[i], list[j]] = [list[j]!, list[i]!];
              spread(list);
            }
          }
    }
  }
  // a row too wide for the box is hung in two or three lines, every other one lower
  const wide = (list: number[]) => list.reduce((s, i) => s + widths[i]! + GAP, -GAP);
  const cutUp = (list: number[], parts: number) => {
    const cut = Array.from({ length: Math.min(parts, list.length) }, () => [] as number[]);
    list.forEach((i, k) => cut[k % cut.length]!.push(i));
    return cut;
  };
  const parts = rows.map((list) => {
    let k = Math.max(1, Math.ceil(wide(list) / Math.max(1, width - 8)));
    // one line can be full; two that are would leave the threads no way through
    while (k > 1 && k < list.length && (wide(list) / k > (width - 4) * 0.8 || cutUp(list, k).some((l) => wide(l) > width - 4))) k++;
    return k;
  });
  const settle = (list: number[]) => {
    // each as near to what it is joined to as its neighbours allow
    for (let pass = 0; pass < 6; pass++) {
      for (const i of list) at[i] = at[i]! + (middle(i) - at[i]!) * 0.5;
      for (let k = 1; k < list.length; k++) {
        const [a, b] = [list[k - 1]!, list[k]!];
        const need = (widths[a]! + widths[b]!) / 2 + GAP;
        const over = need - (at[b]! - at[a]!);
        if (over > 0) {
          at[a] = at[a]! - over / 2;
          at[b] = at[b]! + over / 2;
        }
      }
    }
    // then kept inside, from the right and then from the left
    let edge = width - 2;
    for (const i of [...list].reverse()) {
      at[i] = Math.min(at[i]!, edge - widths[i]! / 2);
      edge = at[i]! - widths[i]! / 2 - GAP;
    }
    edge = 2;
    for (const i of list) {
      at[i] = Math.max(at[i]!, edge + widths[i]! / 2);
      edge = at[i]! + widths[i]! / 2 + GAP;
    }
  };
  const start = [...at];
  let lines: number[][] = [];
  for (let more = 0; ; more++) {
    start.forEach((x, i) => (at[i] = x));
    lines = rows.flatMap((list, r) => cutUp(list, parts[r]!));
    lines.forEach(settle);
    if (lines.length === rows.length || count > 40 || untangle(lines, far, at, widths, threads, width) < Infinity || more > 1) break;
    // no way to hang them clear of one another: the fullest row gets a line more
    const fullest = rows.reduce((f, list, r) => (parts[r]! < list.length && (f < 0 || wide(list) / parts[r]! > wide(rows[f]!) / parts[f]!) ? r : f), -1);
    if (fullest < 0) break;
    parts[fullest]!++;
  }
  const homes: Home[] = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
  lines.forEach((list, l) => list.forEach((i) => (homes[i] = { x: at[i]!, y: 18 + l * LINE })));
  return { homes, height: 18 + (lines.length - 1) * LINE + CHIP / 2 + FLOOR };
}

/**
 * What is joined to what, hung from what holds it up. Press one to take it away and see what falls.
 */
export function Network({ nodes, links, label, taken: takenProp, defaultTaken, onTakenChange, hideWords, className, ...props }: NetworkProps) {
  const keep = useKeepFocus<HTMLElement>();
  const still = useStill();
  const [stage, w] = useWidth<HTMLDivElement>();
  const n = nodes.length;
  const { anchors, next, joined } = useMemo(() => {
    const ids = new Map(nodes.map((d, i) => [d.id, i]));
    const joined = links.flatMap((l) => {
      const a = ids.get(l.from);
      const b = ids.get(l.to);
      return a === undefined || b === undefined || a === b ? [] : [[a, b] as const];
    });
    const next: number[][] = nodes.map(() => []);
    for (const [a, b] of joined) {
      next[a]!.push(b);
      next[b]!.push(a);
    }
    const marked = nodes.flatMap((d, i) => (d.anchor ? [i] : []));
    return { anchors: marked.length ? marked : nodes.length ? [0] : [], next, joined };
  }, [nodes, links]);

  /* ---- what has gone, and what that cuts off ---- */
  const [own, setOwn] = useState<string[]>(defaultTaken ?? []);
  const taken = takenProp ?? own;
  const takenKey = taken.join("|");
  const gone = useMemo(() => new Set(nodes.flatMap((d, i) => (taken.includes(d.id) ? [i] : []))), [nodes, takenKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useMemo(() => heldBy(anchors, next, gone), [anchors, next, gone]);
  const alone = useMemo(() => heldBy(anchors, next, new Set()), [anchors, next]);
  /** For each one: what would fall if it went as well. */
  const falls = useMemo(
    () =>
      nodes.map((_, i) => {
        if (gone.has(i)) return [];
        const left = heldBy(anchors, next, new Set([...gone, i]));
        return [...held].filter((j) => j !== i && !left.has(j));
      }),
    [nodes, anchors, next, gone, held],
  );
  /** For each thread: how many it holds up all by itself. Where there is another way round, none. */
  const load = useMemo(() => joined.map((pair) => held.size - heldBy(anchors, next, gone, pair).size), [joined, anchors, next, gone, held]);
  const change = (list: string[]) => {
    if (takenProp === undefined) setOwn(list);
    onTakenChange?.(list);
  };
  const press = (i: number) => {
    const id = nodes[i]!.id;
    if (gone.has(i)) change(taken.filter((t) => t !== id));
    else if (held.has(i)) change([...taken, id]);
  };

  /* ---- where everything hangs ---- */
  const chips = useRef(new Map<number, HTMLButtonElement>());
  const [widths, setWidths] = useState<number[]>(() => nodes.map((d) => d.label.length * 7 + 24));
  const names = nodes.map((d) => d.label).join("|");
  useEffect(() => {
    const measure = () => setWidths((was) => {
      const now = nodes.map((d, i) => chips.current.get(i)?.offsetWidth || d.label.length * 7 + 24);
      return was.length === now.length && was.every((v, i) => Math.abs(v - now[i]!) < 1) ? was : now;
    });
    measure();
    void document.fonts?.ready.then(measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names, w]);
  const plan = useMemo(() => (w && widths.length === n ? hang(n, anchors, next, widths, w) : null), [n, anchors, next, widths, w]);
  const height = plan?.height ?? 240;

  /* ---- the physics, for as long as anything moves ---- */
  const bodies = useRef<Body[]>([]);
  const [, draw] = useState(0);
  const pull = useRef<{ i: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null);
  const now = useRef({ plan, held, gone, widths, height, w, next, joined });
  now.current = { plan, held, gone, widths, height, w, next, joined };
  const step = (dt: number) => {
    const { plan, held, gone, widths, height, w, next, joined } = now.current;
    const all = bodies.current;
    if (!plan) return 0;
    const ground = height - 9;
    const hand = pull.current;
    let speed = 0;
    // what is in the hand draws its neighbours after it, and theirs a little
    const lean = new Map<number, number>();
    if (hand?.moved) {
      for (const j of next[hand.i]!) lean.set(j, 0.34);
      for (const j of next[hand.i]!) for (const k of next[j]!) if (!lean.has(k)) lean.set(k, 0.12);
    }
    all.forEach((b, i) => {
      const home = plan.homes[i]!;
      if (hand?.moved && hand.i === i) {
        b.vx = (hand.x - b.x) * 18;
        b.vy = (hand.y - b.y) * 18;
      } else if (held.has(i) || gone.has(i)) {
        const share = lean.get(i) ?? 0;
        const tx = home.x + (share ? (hand!.x - plan.homes[hand!.i]!.x) * share : 0);
        const ty = home.y + (share ? (hand!.y - plan.homes[hand!.i]!.y) * share : 0);
        b.vx += ((tx - b.x) * HOLD.pull - b.vx * HOLD.drag) * dt;
        b.vy += ((ty - b.y) * HOLD.pull - b.vy * HOLD.drag) * dt;
        b.spin += (-b.turn * 120 - b.spin * 16) * dt;
      } else {
        b.vy += WEIGHT * dt;
        b.vx *= 1 - 0.6 * dt;
        b.spin += ((((i * 37) % 13) - 6 - b.turn) * 60 - b.spin * 9) * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
    });
    const down = all.map((_, i) => i).filter((i) => !held.has(i) && !gone.has(i));
    // threads between things that fell together still join them
    for (const [i, j] of joined) {
      if (held.has(i) || held.has(j) || gone.has(i) || gone.has(j)) continue;
      const a = all[i]!;
      const b = all[j]!;
      const long = Math.hypot(plan.homes[i]!.x - plan.homes[j]!.x, plan.homes[i]!.y - plan.homes[j]!.y) + 14;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > long) {
        const k = ((d - long) / d) * 0.4;
        a.x += dx * k;
        a.y += dy * k;
        b.x -= dx * k;
        b.y -= dy * k;
      }
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let p = 0; p < down.length; p++)
        for (let q = p + 1; q < down.length; q++) {
          const a = all[down[p]!]!;
          const b = all[down[q]!]!;
          const ox = (widths[down[p]!]! + widths[down[q]!]!) / 2 + 3 - Math.abs(a.x - b.x);
          const oy = CHIP + 1 - Math.abs(a.y - b.y);
          if (ox <= 0 || oy <= 0) continue;
          if (ox < oy * 2.4) {
            const way = a.x < b.x ? -1 : 1;
            a.x += (way * ox) / 2;
            b.x -= (way * ox) / 2;
          } else {
            const [high, low] = a.y < b.y ? [a, b] : [b, a];
            high.y -= oy;
            if (high.vy > low.vy) high.vy = low.vy * 0.3;
            high.vx *= 0.9;
          }
        }
      for (const i of down) {
        const b = all[i]!;
        const half = widths[i]! / 2;
        if (b.y > ground - CHIP / 2) {
          b.y = ground - CHIP / 2;
          b.vy = b.vy > 90 ? -b.vy * 0.26 : 0;
          b.vx *= 0.82;
        }
        if (b.x < half + 1 || b.x > w - half - 1) {
          b.x = clamp(b.x, half + 1, Math.max(half + 1, w - half - 1));
          b.vx *= -0.3;
        }
      }
    }
    all.forEach((b) => (speed = Math.max(speed, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.spin))));
    return speed;
  };
  const stepRef = useRef(step);
  stepRef.current = step;
  const loop = useRef(0);
  const wake = useRef(() => {});
  wake.current = () => {
    if (loop.current) return;
    let quiet = 0;
    let last = performance.now();
    const frame = (t: number) => {
      // as many as the time that has passed, or on a slow machine it would all fall in slow motion
      const steps = clamp(Math.round((t - last) / 8.33), 1, 30);
      last = t;
      let speed = 0;
      for (let k = 0; k < steps; k++) speed = stepRef.current(1 / 120);
      quiet = speed < 9 && !pull.current ? quiet + steps : 0;
      if (quiet > 28) {
        loop.current = 0;
        draw((d) => d + 1);
        return;
      }
      draw((d) => d + 1);
      loop.current = requestAnimationFrame(frame);
    };
    loop.current = requestAnimationFrame(frame);
  };
  const [seen, setSeen] = useState(false);
  const wasHeld = useRef(held);
  useEffect(() => {
    if (!plan) return;
    // let go: what falls turns a little as it goes, and what is left springs up, relieved of the weight
    if (wasHeld.current !== held && !still)
      bodies.current.forEach((b, i) => {
        if (wasHeld.current.has(i) && !held.has(i) && !gone.has(i)) {
          b.vx += (((i * 53) % 9) - 4) * 34;
          b.spin += (((i * 29) % 7) - 3) * 26;
        } else if (held.has(i) && next[i]!.some((j) => wasHeld.current.has(j) && !held.has(j))) b.vy -= 120;
      });
    wasHeld.current = held;
    const fresh = bodies.current.length !== n;
    if (fresh) {
      const top = plan.homes[anchors[0] ?? 0] ?? { x: w / 2, y: 18 };
      bodies.current = plan.homes.map((h) => ({ x: still || gone.size ? h.x : top.x, y: still || gone.size ? h.y : top.y, vx: 0, vy: 0, turn: 0, spin: 0 }));
    }
    if (still) {
      // straight to where it would all have come to rest
      for (const [i, b] of bodies.current.entries()) if (held.has(i) || gone.has(i)) Object.assign(b, plan.homes[i], { vx: 0, vy: 0, turn: 0, spin: 0 });
      for (let k = 0; k < 480; k++) step(1 / 120);
      draw((d) => d + 1);
      return;
    }
    if (seen) wake.current();
    return () => {
      cancelAnimationFrame(loop.current);
      loop.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, held, gone, still, seen, n]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { threshold: 0.2 });
    watch.observe(el);
    return () => watch.disconnect();
  }, [stage]);

  /* ---- looking before taking ---- */
  const [over, setOver] = useState<number | null>(null);
  const look = over !== null && held.has(over) ? over : null;
  const would = new Set(look === null ? [] : falls[look]);
  const cut = nodes.flatMap((d, i) => (!held.has(i) && !gone.has(i) && alone.has(i) ? [d.label] : []));
  const most = falls.reduce((best, f, i) => (anchors.includes(i) ? best : f.length > (falls[best]?.length ?? 0) ? i : best), anchors.length < n ? nodes.findIndex((_, i) => !anchors.includes(i)) : 0);
  const away = nodes.flatMap((d, i) => (gone.has(i) ? [d.label] : []));
  const words =
    look !== null
      ? falls[look]!.length
        ? `Without ${nodes[look]!.label}, ${list(falls[look]!.map((i) => nodes[i]!.label))} would fall.`
        : `Nothing hangs on ${nodes[look]!.label} alone.`
      : away.length
        ? cut.length
          ? `Without ${list(away)}, ${cut.length} ${cut.length === 1 ? "is" : "are"} cut off: ${list(cut)}.`
          : `${list(away)} can go. Nothing else falls.`
        : falls[most]?.length
          ? `Most hangs on ${nodes[most]!.label}: without it, ${falls[most]!.length} would fall. Press one to take it away.`
          : "Nothing here hangs on one thing alone.";

  const at = (i: number): Body => bodies.current[i] ?? { x: plan?.homes[i]?.x ?? 0, y: plan?.homes[i]?.y ?? 0, vx: 0, vy: 0, turn: 0, spin: 0 };
  return (
    <figure ref={keep} data-slot="moon-network" className={cn("moon-plot moon-network m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-network-stage" style={{ height: cut.length ? height : height - FLOOR + FOOT }} onPointerLeave={() => setOver(null)}>
        {!n && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing is joined up yet</p>}
        {plan && (
          <svg className="absolute inset-0 block" width={w} height={height} aria-hidden focusable="false">
            <line className="moon-network-floor" x1={0} x2={w} y1={height - 8.5} y2={height - 8.5} data-shown={cut.length > 0 || undefined} />
            {joined.map(([a, b], k) => {
              if (gone.has(a) || gone.has(b)) return null;
              const p = at(a);
              const q = at(b);
              const slack = !held.has(a) || !held.has(b);
              const loose = slack ? 16 : 0;
              const lit = look !== null && (a === look || b === look || would.has(a) || would.has(b)) && (a === look || would.has(a)) && (b === look || would.has(b));
              return <path key={k} className="moon-network-thread" data-slack={slack || undefined} data-lit={lit || undefined} style={{ strokeWidth: slack || !load[k] ? undefined : 1.5 + 0.5 * Math.min(load[k]!, 4) }} d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2 + loose).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`} />;
            })}
          </svg>
        )}
        {nodes.map((d, i) => {
          const b = at(i);
          const fell = !held.has(i) && !gone.has(i);
          return (
            <button
              key={d.id}
              ref={(el) => {
                if (el) chips.current.set(i, el);
                else chips.current.delete(i);
              }}
              type="button"
              className="moon-network-chip moon-target"
              aria-pressed={gone.has(i)}
              aria-disabled={fell || undefined}
              data-anchor={anchors.includes(i) || undefined}
              data-gone={gone.has(i) || undefined}
              data-fell={fell || undefined}
              data-look={look === i || undefined}
              data-would={would.has(i) || undefined}
              style={{ transform: `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) translate(-50%, -50%) rotate(${b.turn.toFixed(2)}deg)`, visibility: plan ? undefined : "hidden" }}
              onPointerEnter={(e) => e.pointerType === "mouse" && !pull.current && setOver(i)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOver(i)}
              onBlur={() => setOver(null)}
              onPointerDown={(e) => {
                if (e.button !== 0 || !held.has(i)) return;
                const box = stage.current!.getBoundingClientRect();
                pull.current = { i, x: b.x, y: b.y, dx: e.clientX - box.left - b.x, dy: e.clientY - box.top - b.y, moved: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const p = pull.current;
                if (!p || p.i !== i) return;
                const box = stage.current!.getBoundingClientRect();
                const x = e.clientX - box.left - p.dx;
                const y = e.clientY - box.top - p.dy;
                if (!p.moved && Math.hypot(x - b.x, y - b.y) < 5) return;
                p.moved = true;
                p.x = clamp(x, 0, w);
                p.y = clamp(y, 0, height);
                if (!still) wake.current();
              }}
              onPointerUp={() => {
                const p = pull.current;
                // a drag is for the pleasure of it, and lets go; only a press takes it away
                if (p?.moved) window.setTimeout(() => pull.current === p && (pull.current = null), 0); // its own and no other: the next press can come first
                else pull.current = null;
              }}
              onPointerCancel={() => (pull.current = null)}
              onClick={(e) => {
                if (pull.current?.moved) return;
                if (e.detail) setOver(null);
                press(i);
              }}
            >
              {d.label}
              <span className="sr-only">{gone.has(i) ? ", taken away" : fell ? ", cut off" : falls[i]!.length ? `, holds up ${falls[i]!.length}` : ""}</span>
            </button>
          );
        })}
      </div>
      {!hideWords && n > 0 && (
        <div className="moon-network-foot">
          <p aria-live={look === null ? "polite" : "off"}>{words}</p>
          <button type="button" className="moon-network-back moon-target" data-shown={away.length > 0 || undefined} tabIndex={away.length ? 0 : -1} onClick={() => change([])}>
            Hang it all up again
          </button>
        </div>
      )}
    </figure>
  );
}
