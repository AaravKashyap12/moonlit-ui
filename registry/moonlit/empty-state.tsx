"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./empty-state.css";

/*
 * Empty state, drawn in one ink.
 *
 * Adapted from Arc UI empty-state and empty-states (MIT, uiarc.dev; licence at the foot of this file): one
 * drawing made of the same few primitives in every scene, each an
 * equal-count point list, so any outline can become any other; one frame
 * loop integrates their springs and sleeps when everything settles; the copy
 * crossfades in place. Restyled for Proof as abstract hairline line art: a
 * blank sheet for "empty", an empty ruled panel under a lens for "no
 * results", a torn sheet for "error".
 *
 * On first appearance the drawing draws itself, line by line, above one
 * clear next step. When the reason changes, every shape travels to its new
 * form on a spring that keeps its velocity, so a quick change of mind
 * redirects mid-flight instead of restarting.
 */

export type EmptyReason = "empty" | "no-results" | "error";

/* ---------- geometry ---------- */

type Pt = readonly [number, number];
/** `bend` marks a curve: it always gets enough points to read as one, however short it is. */
type Seg = { len: number; at: (t: number) => Pt; bend?: boolean };
type Tone = "ink" | "muted" | "faint";
type Kind = "shape" | "line" | "mark";
/** geo springs as one vector; o is opacity, d how much of the outline is drawn, dash a dashed hairline. */
type Prim = { kind: Kind; geo: number[]; o: number; d: number; tone: Tone; dash?: boolean; redraw?: boolean };

const N = 64; // points per closed shape
const K = 16; // points per line
const M = 8; // points per stroke of a two-stroke mark
const RAD = Math.PI / 180;
export const VIEW = { w: 240, h: 150 };

const seg = (a: Pt, b: Pt): Seg => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return { len: Math.hypot(dx, dy), at: (t) => [a[0] + dx * t, a[1] + dy * t] };
};
/** Clockwise arc in degrees. */
const arc = (c: Pt, r: number, from: number, to: number): Seg => {
  let end = to;
  while (end < from - 1e-9) end += 360;
  const span = (end - from) * RAD;
  return { len: span * r, bend: true, at: (t) => [c[0] + r * Math.cos(from * RAD + span * t), c[1] + r * Math.sin(from * RAD + span * t)] };
};
const chain = (pts: Pt[], closed = false) => {
  const out: Seg[] = [];
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++) out.push(seg(pts[i]!, pts[(i + 1) % pts.length]!));
  return out;
};

/** Shares n points between segments by length; every segment starts on a point, so corners survive. */
function allot(segs: Seg[], n: number) {
  const lens = segs.map((s) => s.len);
  const least = (i: number) => (segs[i]!.bend ? 6 : 1);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  const exact = lens.map((l) => (l / total) * n);
  const counts = exact.map((v, i) => (lens[i]! > 1e-6 ? Math.max(least(i), Math.floor(v)) : 0));
  let sum = counts.reduce((a, b) => a + b, 0);
  while (sum < n) {
    let best = 0;
    for (let i = 1; i < counts.length; i++) if (exact[i]! - counts[i]! > exact[best]! - counts[best]!) best = i;
    counts[best]!++;
    sum++;
  }
  while (sum > n) {
    let best = -1;
    for (let i = 0; i < counts.length; i++) if (counts[i]! > least(i) && (best < 0 || counts[i]! - exact[i]! > counts[best]! - exact[best]!)) best = i;
    counts[best]!--;
    sum--;
  }
  return counts;
}
function sample(segs: Seg[], n: number, open: boolean) {
  const counts = allot(segs, open ? n - 1 : n);
  const out: number[] = [];
  segs.forEach((s, i) => {
    for (let j = 0; j < counts[i]!; j++) out.push(...s.at(j / counts[i]!));
  });
  if (open) out.push(...segs[segs.length - 1]!.at(1));
  return out;
}
/** Rounded rectangle by centre, clockwise from the top-left, optionally turned. */
function rect(cx: number, cy: number, w: number, h: number, r: number, rot = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  const segs = [
    seg([x + r, y], [x + w - r, y]), arc([x + w - r, y + r], r, -90, 0),
    seg([x + w, y + r], [x + w, y + h - r]), arc([x + w - r, y + h - r], r, 0, 90),
    seg([x + w - r, y + h], [x + r, y + h]), arc([x + r, y + h - r], r, 90, 180),
    seg([x, y + h - r], [x, y + r]), arc([x + r, y + r], r, 180, 270),
  ];
  return turn(sample(segs, N, false), [cx, cy], rot);
}
/** Circle, clockwise from the upper left, so it lines up with a rectangle's points. */
const circle = (c: Pt, r: number) => sample([arc(c, r, -135, 225)], N, false);
function turn(geo: number[], [cx, cy]: Pt, deg: number, dx = 0, dy = 0) {
  if (!deg && !dx && !dy) return geo;
  const cos = Math.cos(deg * RAD), sin = Math.sin(deg * RAD);
  const out = geo.slice();
  for (let i = 0; i < out.length; i += 2) {
    const x = geo[i]! - cx, y = geo[i + 1]! - cy;
    out[i] = cx + x * cos - y * sin + dx;
    out[i + 1] = cy + x * sin + y * cos + dy;
  }
  return out;
}

const shape = (geo: number[], tone: Tone, o = 1): Prim => ({ kind: "shape", geo, o, d: o ? 1 : 0, tone });
/** A shape this scene does not need shrinks to a point inside something that stays, and fades. */
const park = (c: Pt): Prim => ({ ...shape(circle(c, 0.6), "faint", 0), d: 0 });
const line = (pts: Pt[], tone: Tone, opts: { dash?: boolean; redraw?: boolean } = {}): Prim => ({ kind: "line", geo: sample(chain(pts), K, true), o: 1, d: 1, tone, ...opts });
const rest = (p: Pt): Prim => ({ kind: "line", geo: sample([seg(p, p)], K, true), o: 0, d: 0, tone: "faint" });
const mark = (a: Pt[], b: Pt[], tone: Tone, on = true): Prim => ({ kind: "mark", geo: [...sample(chain(a), M, true), ...sample(chain(b), M, true)], o: on ? 1 : 0, d: on ? 1 : 0, tone, redraw: true });

/** The sheet the scenes share: 60 × 78, centred at (126, 74). */
const SHEET = { cx: 126, cy: 74, w: 60, h: 78 };
const L = SHEET.cx - SHEET.w / 2, R = SHEET.cx + SHEET.w / 2, T = SHEET.cy - SHEET.h / 2, B = SHEET.cy + SHEET.h / 2;
const TEAR: Pt[] = [[R, 82], [148, 87], [140, 80.5], [131, 88], [121, 81], [111, 87.5], [102, 82], [L, 85.5]];

/** Every scene paints the same seven primitives in the same order: back, body, three lines, ring, mark. */
const SCENES: Record<EmptyReason, Prim[]> = {
  // a blank sheet on a second, a quiet baseline, and the place to add something
  empty: [
    shape(rect(SHEET.cx - 12, SHEET.cy - 2, SHEET.w, SHEET.h, 3, -6), "faint"),
    shape(rect(SHEET.cx, SHEET.cy, SHEET.w, SHEET.h, 3), "ink"),
    line([[66, 124], [186, 124]], "faint"),
    rest([SHEET.cx, SHEET.cy]),
    rest([SHEET.cx, SHEET.cy]),
    shape(circle([SHEET.cx, SHEET.cy], 11), "muted"),
    mark([[SHEET.cx - 4.5, SHEET.cy], [SHEET.cx + 4.5, SHEET.cy]], [[SHEET.cx, SHEET.cy - 4.5], [SHEET.cx, SHEET.cy + 4.5]], "ink"),
  ],
  // the query field above an empty ruled panel; a lens rests on it with a minus: nothing matched
  "no-results": [
    shape(rect(120, 24, 136, 18, 9), "faint"),
    shape(rect(120, 84, 136, 78, 4), "ink"),
    line([[66, 66], [150, 66]], "faint", { dash: true, redraw: true }),
    line([[66, 84], [136, 84]], "faint", { dash: true, redraw: true }),
    line([[66, 102], [118, 102]], "faint", { dash: true, redraw: true }),
    shape(circle([160, 98], 15), "ink"),
    mark([[170.6, 108.6], [182, 120]], [[154, 98], [166, 98]], "ink"),
  ],
  // the sheet torn across: the lower piece slips away, two short fractures where it gave
  error: [
    park([SHEET.cx, SHEET.cy]),
    shape(sample([...chain([[L, T], [R, T]]), ...chain(TEAR), seg([L, 85.5], [L, T])], N, false), "ink"),
    // the lower piece slips: drops 9 px and turns 4°
    { kind: "line", o: 1, d: 1, tone: "ink", redraw: true, geo: turn(sample(chain([...TEAR.slice().reverse().map(([x, y]) => [x, y + 1.5] as Pt), [R, B], [L, B], [L, 87]]), K, true), [SHEET.cx, 100], 4, 3, 9) },
    line([[R + 5, 78], [R + 12, 74]], "muted", { redraw: true }),
    line([[R + 6, 86], [R + 13, 87.5]], "muted", { redraw: true }),
    park([SHEET.cx, 60]),
    mark([[SHEET.cx, 60], [SHEET.cx, 60]], [[SHEET.cx, 60], [SHEET.cx, 60]], "ink", false),
  ],
};

const SCENE_LABEL: Record<EmptyReason, string> = {
  empty: "A blank sheet with a place to add something",
  "no-results": "An empty ruled panel under a lens",
  error: "A sheet torn across",
};

/* ---------- the engine: springs for shape, tweens for ink ---------- */

/** Geometry spring: ~750 ms, ζ≈0.94, keeps velocity when retargeted. */
const MORPH = { k: 140, c: 22.2 };
/** Shapes lead, details trail: at most six staggered, 35 ms apart. */
const STAGGER = [0.035, 0, 0.07, 0.105, 0.14, 0.07, 0.175];
/** Self-draw: each line takes 860 ms, starting 90 ms after the one before. */
const DRAW = { dur: 0.86, gap: 0.09 };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

type Tween = { from: number; to: number; t0: number; dur: number; ease: (t: number) => number; value: number };
const tween = (v: number): Tween => ({ from: v, to: v, t0: 0, dur: 0, ease: easeOut, value: v });
function retween(tw: Tween, to: number, now: number, dur: number, ease = easeOut, delay = 0) {
  tw.from = tw.value;
  tw.to = to;
  tw.t0 = now + delay;
  tw.dur = dur;
  tw.ease = ease;
}
function stepTween(tw: Tween, now: number) {
  if (tw.value === tw.to) return false;
  if (now < tw.t0) return true;
  const t = tw.dur ? Math.min(1, (now - tw.t0) / tw.dur) : 1;
  tw.value = tw.from + (tw.to - tw.from) * tw.ease(t);
  if (t >= 1) tw.value = tw.to;
  return tw.value !== tw.to;
}

type Channel = { pos: Float64Array; vel: Float64Array; target: Float64Array; at: number; still: boolean };
const channel = (v: number[]): Channel => ({ pos: Float64Array.from(v), vel: new Float64Array(v.length), target: Float64Array.from(v), at: 0, still: true });
/** Integrates one spring vector at 240 Hz. A new target keeps the current velocity. */
function advance(ch: Channel, now: number, dt: number) {
  if (ch.still) return false;
  if (now < ch.at) return true;
  const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps, { pos, vel, target } = ch;
  for (let s = 0; s < steps; s++)
    for (let i = 0; i < pos.length; i++) {
      vel[i]! += (-MORPH.k * (pos[i]! - target[i]!) - MORPH.c * vel[i]!) * h;
      pos[i]! += vel[i]! * h;
    }
  for (let i = 0; i < pos.length; i++) if (Math.abs(pos[i]! - target[i]!) > 0.01 || Math.abs(vel[i]!) > 0.05) return true;
  pos.set(target);
  vel.fill(0);
  ch.still = true;
  return false;
}

const fmt = (v: number) => String(Math.round(v * 100) / 100);
function polylineLength(g: ArrayLike<number>, from: number, count: number, closed: boolean) {
  let len = 0;
  for (let i = from + 1; i < from + count; i++) len += Math.hypot(g[2 * i]! - g[2 * i - 2]!, g[2 * i + 1]! - g[2 * i - 1]!);
  if (closed) len += Math.hypot(g[2 * from]! - g[2 * (from + count - 1)]!, g[2 * from + 1]! - g[2 * (from + count - 1) + 1]!);
  return len;
}
/** The first `budget` units of a polyline, as path data. */
function trace(g: ArrayLike<number>, from: number, count: number, budget: number, closed: boolean) {
  if (budget <= 0.05) return "";
  let px = g[2 * from]!, py = g[2 * from + 1]!, left = budget, d = `M${fmt(px)} ${fmt(py)}`;
  const n = closed ? count + 1 : count;
  for (let i = 1; i < n; i++) {
    const k = from + (i % count), x = g[2 * k]!, y = g[2 * k + 1]!, len = Math.hypot(x - px, y - py);
    if (len >= left) {
      const u = len ? left / len : 0;
      return `${d}L${fmt(px + (x - px) * u)} ${fmt(py + (y - py) * u)}`;
    }
    left -= len;
    d += `L${fmt(x)} ${fmt(y)}`;
    px = x;
    py = y;
  }
  return closed ? `${d}Z` : d;
}
function pathOf(kind: Kind, g: ArrayLike<number>, drawn: number) {
  const dr = Math.min(1, Math.max(0, drawn));
  if (kind === "shape") return trace(g, 0, N, dr * polylineLength(g, 0, N, true) + (dr >= 1 ? 1 : 0), true);
  if (kind === "line") return trace(g, 0, K, dr * polylineLength(g, 0, K, false), false);
  const a = polylineLength(g, 0, M, false), budget = dr * (a + polylineLength(g, M, M, false));
  return trace(g, 0, M, Math.min(budget, a), false) + trace(g, M, M, budget - a, false);
}

type Nodes = { paths: SVGPathElement[]; ghosts: SVGPathElement[]; ghost: SVGGElement; main: SVGGElement };

function createEngine(nodes: Nodes, start: Prim[], drawIn: boolean) {
  const geo = start.map((p) => channel(p.geo));
  const op = start.map((p) => tween(p.o));
  const dr = start.map((p) => tween(drawIn ? 0 : p.d));
  let raf = 0, last = 0, timer = 0;
  /** Redraws that start once a move has arrived. */
  const queue: { at: number; run: (now: number) => void }[] = [];

  const paint = () => {
    nodes.paths.forEach((node, i) => {
      const kind = start[i]!.kind, d = dr[i]!.value;
      node.setAttribute("d", pathOf(kind, geo[i]!.pos, d));
      node.setAttribute("opacity", fmt(op[i]!.value));
      // the paper fill (which hides what is behind) arrives over the last 30% of the pen's travel
      if (kind === "shape") node.setAttribute("fill-opacity", fmt(Math.min(1, Math.max(0, (d - 0.7) / 0.3))));
    });
  };
  const tick = (time: number) => {
    raf = 0;
    const now = time / 1000, dt = last ? Math.min(0.034, Math.max(0, now - last)) : 1 / 60;
    last = now;
    let busy = false;
    for (let i = 0; i < geo.length; i++) {
      busy = advance(geo[i]!, now, dt) || busy;
      busy = stepTween(op[i]!, now) || busy;
      busy = stepTween(dr[i]!, now) || busy;
    }
    paint();
    if (busy) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  paint();
  if (drawIn) {
    const now = performance.now() / 1000;
    start.forEach((p, i) => retween(dr[i]!, p.d, now, DRAW.dur, easeInOut, 0.06 + i * DRAW.gap));
    kick();
  }

  return {
    go(next: Prim[], reduced: boolean) {
      // a new scene replaces any re-ink still waiting from the last one, so a stale redraw
      // can't ink a detail back in after it has been told to leave
      queue.length = 0;
      if (timer) window.clearTimeout(timer);
      timer = 0;
      if (reduced) {
        // no travel: freeze the old drawing in a ghost layer and crossfade to the new one (120 ms, opacity only)
        nodes.paths.forEach((node, i) => {
          const ghost = nodes.ghosts[i]!;
          for (const a of ["d", "opacity", "fill-opacity", "data-tone", "stroke-dasharray"]) {
            const v = node.getAttribute(a);
            if (v == null) ghost.removeAttribute(a);
            else ghost.setAttribute(a, v);
          }
        });
        next.forEach((p, i) => {
          const ch = geo[i]!;
          ch.target.set(p.geo);
          ch.pos.set(p.geo);
          ch.vel.fill(0);
          ch.still = true;
          op[i] = tween(p.o);
          dr[i] = tween(p.d);
        });
        paint();
        nodes.ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-out", fill: "forwards" });
        nodes.main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
        return;
      }
      const now = performance.now() / 1000;
      next.forEach((p, i) => {
        const delay = STAGGER[i] ?? 0;
        const ch = geo[i]!;
        ch.target.set(p.geo);
        ch.at = now + delay;
        ch.still = false;
        const leaving = p.o < op[i]!.value;
        // ink lets go sooner than it arrives
        retween(op[i]!, p.o, now, leaving ? 0.26 : 0.42, easeOut, leaving ? 0 : delay);
        if (p.redraw && p.d > 0) {
          // details re-ink once they have arrived: wipe now, draw again after the move
          const d = dr[i]!;
          retween(d, 0, now, 0.2, easeOut);
          queue.push({ at: now + delay + 0.2, run: (t) => retween(d, p.d, t, 0.52, easeOut) });
        } else retween(dr[i]!, p.d, now, p.d < dr[i]!.value ? 0.26 : 0.5, easeOut, p.d < dr[i]!.value ? 0 : delay);
      });
      kick();
      pump();
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      queue.length = 0;
      if (timer) window.clearTimeout(timer);
    },
  };

  function pump() {
    if (timer) window.clearTimeout(timer);
    if (!queue.length) return;
    queue.sort((a, b) => a.at - b.at);
    const wait = Math.max(0, queue[0]!.at * 1000 - performance.now());
    timer = window.setTimeout(() => {
      const now = performance.now() / 1000;
      while (queue.length && queue[0]!.at <= now + 0.004) queue.shift()!.run(now);
      kick();
      pump();
    }, wait);
  }
}

/* ---------- the component ---------- */

export type EmptyStateProps = {
  /** Why it is empty. Each reason has its own drawing, and changing it morphs one into the next. */
  reason: EmptyReason;
  /** One plain line: what is (not) here. */
  title: ReactNode;
  /** One or two sentences: why, and what the action will do. */
  description?: ReactNode;
  /** The one clear next step, usually a Button. Pass a different one per reason. */
  action?: ReactNode;
  /** A quieter second option, such as a link. */
  secondary?: ReactNode;
  /** Draw the line art in on first appearance. Default true. */
  draw?: boolean;
  /** Heading level for the title. Default 3. */
  level?: 2 | 3 | 4;
  /** `sm` for a table body or a side panel: a smaller drawing, tighter spacing. */
  size?: "md" | "sm";
  className?: string;
};

const SWAP = {
  initial: { opacity: 0, y: 6, scale: 0.985, filter: "blur(2px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { type: "spring" as const, visualDuration: 0.42, bounce: 0 } },
  exit: { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] as const } },
};
/** Same resting values as SWAP, so server and client render alike; only opacity moves. */
const SWAP_REDUCED = {
  initial: { opacity: 0, y: 0, scale: 1, filter: "blur(0px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { duration: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.08 } },
};

/**
 * An empty state with a reason and a recovery action. The hairline drawing
 * draws itself in on first appearance; when `reason` changes, its shapes
 * morph into the new scene and the copy crossfades in place.
 */
export function EmptyState({ reason, title, description, action, secondary, draw = true, level = 3, size = "md", className }: EmptyStateProps) {
  const sm = size === "sm";
  const reduce = useReducedMotion() ?? false;
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const ghosts = useRef<(SVGPathElement | null)[]>([]);
  const mainLayer = useRef<SVGGElement>(null);
  const ghostLayer = useRef<SVGGElement>(null);
  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  const shown = useRef(reason);
  const actionsRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const [announce, setAnnounce] = useState("");
  const [entered, setEntered] = useState(!draw);
  const Heading = `h${level}` as "h3";
  const scene = SCENES[reason];

  // build the engine once; the first scene draws itself in unless reduced motion or draw={false}
  useEffect(() => {
    const main = mainLayer.current, ghost = ghostLayer.current;
    const nodes = paths.current.filter(Boolean) as SVGPathElement[];
    const ghostNodes = ghosts.current.filter(Boolean) as SVGPathElement[];
    if (!main || !ghost || nodes.length !== scene.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const instance = createEngine({ paths: nodes, ghosts: ghostNodes, main, ghost }, SCENES[shown.current], draw && !reduced);
    engine.current = instance;
    const t = window.setTimeout(() => setEntered(true), draw && !reduced ? 240 : 0);
    return () => {
      instance.destroy();
      engine.current = null;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (shown.current === reason) return;
    shown.current = reason;
    engine.current?.go(SCENES[reason], reduce);
  }, [reason, reduce]);

  // a changed reason is announced; focus that was on the old action moves to the new one
  const prev = useRef(reason);
  useLayoutEffect(() => {
    if (prev.current === reason) return;
    prev.current = reason;
    refocus.current = !!actionsRef.current?.contains(document.activeElement);
    const text = [title, description].filter((x) => typeof x === "string").join(". ");
    setAnnounce(text);
  }, [reason, title, description]);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const next = actionsRef.current?.querySelector<HTMLElement>(`:scope > [data-reason="${reason}"] :is(button, a[href])`);
    next?.focus({ preventScroll: true });
  });

  const swap = reduce ? SWAP_REDUCED : SWAP;
  return (
    <section data-slot="moon-empty-state" data-reason={reason} data-size={size}
      className={cn("flex w-full flex-col items-center text-center", sm ? "px-3 py-4" : "px-5 py-10", className)}>
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        aria-hidden
        data-slot="moon-empty-state-art"
        className={cn("moon-empty-art h-auto max-w-full overflow-visible", sm ? "w-[132px]" : "w-[240px]")}
      >
        <g ref={ghostLayer} opacity={0}>
          {scene.map((p, i) => (
            <path key={i} ref={(n) => void (ghosts.current[i] = n)} className="moon-empty-shape" data-kind={p.kind} />
          ))}
        </g>
        <g ref={mainLayer}>
          {scene.map((p, i) => (
            <path
              key={i}
              ref={(n) => void (paths.current[i] = n)}
              className="moon-empty-shape"
              data-kind={p.kind}
              data-tone={p.tone}
              strokeDasharray={p.dash ? "2 3" : undefined}
            />
          ))}
        </g>
      </svg>
      <span className="sr-only">{SCENE_LABEL[reason]}</span>

      {/* copy: rises in after the drawing starts, then crossfades in place when the reason changes */}
      <div className={cn("moon-empty-enter grid w-full max-w-[22rem] justify-items-center", sm ? "mt-3" : "mt-6", entered && "moon-empty-entered")}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={reason} className="col-start-1 row-start-1 flex flex-col items-center gap-1.5" {...swap}>
            <Heading className={cn("font-medium tracking-[-0.01em] text-balance text-foreground", sm ? "text-sm" : "text-base")}>{title}</Heading>
            {description && <p className="text-sm text-pretty text-muted-foreground">{description}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
      {(action || secondary) && (
        <div
          ref={actionsRef}
          className={cn("moon-empty-enter moon-empty-enter-late grid justify-items-center", sm ? "mt-3" : "mt-5", entered && "moon-empty-entered")}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={reason} data-reason={reason} className="col-start-1 row-start-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-2" {...swap}>
              {action}
              {secondary}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
