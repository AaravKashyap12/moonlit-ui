"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./fitted.css";

/*
 * Fitted: a headline that fills its width, set the way a printer would set a poster.
 *
 * Stretching every line to the measure is the easy half, and a browser can do it. It leaves the big lines
 * looking bold and the small ones thin, because the strokes grow with the letters. Here the thickness of
 * a stroke is measured, at every weight the typeface has, and each line gets the weight that makes its
 * strokes match its neighbours': the larger the line, the lighter it is set.
 *
 * Lines are lined up by their ink, not by the boxes round the letters, and packed until the ink of one is
 * a stroke or so from the ink of the next, so a tail can hang into a gap below it. Where the lines break
 * is chosen for the width there is. When the width changes enough to break them elsewhere, the words
 * travel to their new lines.
 *
 * It needs a variable typeface to match the strokes exactly. With a few fixed weights it takes the nearest.
 */

export type FittedProps = Omit<React.ComponentProps<"h2">, "children"> & {
  /** The words. Put a line break in ("\n") where there must be one. */
  children: string;
  as?: "h1" | "h2" | "h3" | "p" | "div";
  /** Weight of the smallest line; the others are set lighter to match it. */
  weight?: number;
  /** Larger letters and more lines, or smaller and fewer. 1 is a page's headline. */
  scale?: number;
  /** Letter spacing, in ems. */
  tracking?: number;
  /** Space between lines, in strokes. */
  gap?: number;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];

let desk: CanvasRenderingContext2D | null = null;
function pad() {
  desk ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  return desk!;
}

/** How thick an upright stroke is at each weight, as a share of the letter size. */
const stems = new Map<string, number[]>();
function stemsOf(family: string) {
  let list = stems.get(family);
  if (list) return list;
  const g = pad();
  g.canvas.width = 160;
  g.canvas.height = 40;
  list = WEIGHTS.map((w) => {
    g.clearRect(0, 0, 160, 40);
    g.font = `${w} 200px ${family}`;
    g.textBaseline = "alphabetic";
    // a slice through the middle of a capital I; a slab or a serif is above and below it
    g.fillText("I", 30, 92);
    const row = g.getImageData(0, 20, 160, 1).data;
    let ink = 0;
    for (let i = 3; i < row.length; i += 4) ink += row[i] / 255;
    return ink / 200;
  });
  for (let i = 1; i < list.length; i++) list[i] = Math.max(list[i], list[i - 1]);
  stems.set(family, list);
  return list;
}
const stemAt = (list: number[], w: number) => {
  const i = Math.min(7, Math.max(0, Math.floor(w / 100) - 1));
  return list[i] + (list[i + 1] - list[i]) * ((w - WEIGHTS[i]) / 100);
};
function weightFor(list: number[], stem: number) {
  if (stem <= list[0]) return 100;
  for (let i = 0; i < 8; i++) if (stem <= list[i + 1]) return list[i + 1] === list[i] ? WEIGHTS[i] : Math.round(WEIGHTS[i] + ((stem - list[i]) / (list[i + 1] - list[i])) * 100);
  return 900;
}

type Row = { words: [number, number]; size: number; weight: number; left: number; top: number };
type Setting = { rows: Row[]; height: number; width: number };

/** Lengths of lines already measured, in ems. They don't change with the width. */
const lengths = new Map<string, number>();
/** How long a line is on the page itself: a canvas doesn't use a typeface's display cut, and the page does. */
type Probe = (text: string, weight: number) => number;
function probeIn(el: HTMLElement, family: string, tracking: number): Probe {
  let span: HTMLElement | undefined;
  return (text, weight) => {
    const key = `${family} ${tracking} ${weight} ${text}`;
    let w = lengths.get(key);
    if (w === undefined) {
      if (!span) {
        span = document.createElement("span");
        span.className = "moon-fitted-probe";
        span.setAttribute("aria-hidden", "true");
        el.append(span);
      }
      span.style.fontWeight = String(weight);
      span.textContent = text;
      // measured in the page's own pixels, whatever it has been scaled to
      w = parseFloat(getComputedStyle(span).width) / 100;
      if (lengths.size > 600) lengths.clear();
      lengths.set(key, w);
    }
    return w;
  };
}

/** Ink bounds of a line, in ems from where it starts. */
function ink(text: string, weight: number, family: string, tracking: number, probe?: Probe) {
  const g = pad();
  g.font = `${weight} 100px ${family}`;
  g.textBaseline = "alphabetic";
  const m = g.measureText(text);
  const after = (m.width - m.actualBoundingBoxRight) / 100;
  const long = probe ? probe(text, weight) - tracking : m.width / 100 + tracking * ([...text].length - 1);
  return { left: m.actualBoundingBoxLeft / 100, right: long - after, up: m.fontBoundingBoxAscent / 100, down: m.fontBoundingBoxDescent / 100 };
}

/** For every step across the measure, how far the ink reaches above or below the baseline. */
const STEPS = 220;
function skyline(text: string, row: Row, width: number, family: string, tracking: number) {
  const g = pad();
  const k = STEPS / width;
  const size = row.size * k;
  const up = Math.ceil(size * 1.1);
  const down = Math.ceil(size * 0.45);
  g.canvas.width = STEPS;
  g.canvas.height = up + down;
  g.font = `${row.weight} ${size}px ${family}`;
  g.textBaseline = "alphabetic";
  let x = row.left * k;
  for (const c of text) {
    g.fillText(c, x, up);
    x += g.measureText(c).width + tracking * size;
  }
  const d = g.getImageData(0, 0, STEPS, up + down).data;
  const above = new Float32Array(STEPS).fill(-Infinity);
  const below = new Float32Array(STEPS).fill(-Infinity);
  for (let i = 0; i < STEPS; i++) {
    for (let y = 0; y < up + down; y++) if (d[(y * STEPS + i) * 4 + 3] > 90) { above[i] = (up - y) / k; break; }
    for (let y = up + down - 1; y >= 0; y--) if (d[(y * STEPS + i) * 4 + 3] > 90) { below[i] = (y + 1 - up) / k; break; }
  }
  return { above, below };
}

function set(words: string[], forced: Set<number>, width: number, family: string, o: { weight: number; scale: number; tracking: number; gap: number }, was: number[] | null, probe: Probe): (Setting & { breaks: number[] }) | null {
  const n = words.length;
  if (!n || width < 20) return null;
  const list = stemsOf(family);
  const line = (a: number, b: number) => words.slice(a, b).join(" ");
  // the size letters would like to be: whatever makes a block about two thirds as tall as it is wide, taller where there is little room
  const all = ink(line(0, n), o.weight, family, o.tracking);
  const like = width * Math.sqrt((0.64 * (700 / width) ** 0.4) / Math.max(4, all.left + all.right)) * o.scale;
  const widths = new Map<string, number>();
  const cost = (a: number, b: number) => {
    const key = `${a} ${b}`;
    let w = widths.get(key);
    if (w === undefined) {
      const i = ink(line(a, b), o.weight - 150, family, o.tracking);
      widths.set(key, (w = i.left + i.right));
    }
    const off = Math.log(width / w / like);
    // a line much smaller than it would like is worse than one much larger
    return off * off * (off < 0 ? 1.5 : 1) + 0.02;
  };
  const total = (breaks: number[]) => breaks.slice(1).reduce((s, b, i) => s + cost(breaks[i], b), 0);
  const best: { c: number; from: number }[] = [{ c: 0, from: 0 }];
  for (let b = 1; b <= n; b++) {
    best[b] = { c: Infinity, from: 0 };
    for (let a = b - 1; a >= 0; a--) {
      const c = best[a].c + cost(a, b);
      if (c < best[b].c) best[b] = { c, from: a };
      if (forced.has(a)) break;
    }
  }
  let breaks = [n];
  while (breaks[0] > 0) breaks = [best[breaks[0]].from, ...breaks];
  // near a tie it stays as it is, so it does not flicker while a window is being dragged
  if (was && was[was.length - 1] === n && total(was) < total(breaks) * 1.16 + 0.02) breaks = was;

  const rows: Row[] = breaks.slice(1).map((b, i) => ({ words: [breaks[i], b], size: 0, weight: o.weight, left: 0, top: 0 }));
  let stroke = 0;
  for (let pass = 0; pass < 6; pass++) {
    for (const r of rows) {
      const i = ink(line(...r.words), r.weight, family, o.tracking, probe);
      r.size = width / (i.left + i.right);
      r.left = i.left * r.size;
    }
    const least = Math.min(...rows.map((r) => r.size));
    stroke = stemAt(list, o.weight) * least;
    if (pass < 5) for (const r of rows) r.weight = Math.min(o.weight, weightFor(list, stroke / r.size));
  }
  // pack: slide each line up until some of its ink is a gap away from the ink above
  let base = 0;
  let last: Float32Array | null = null;
  let height = 0;
  rows.forEach((r, i) => {
    const text = line(...r.words);
    const s = skyline(text, r, width, family, o.tracking);
    const m = ink(text, r.weight, family, o.tracking);
    const reach = Math.max(...s.above);
    if (!last) base = reach;
    else {
      const space = stroke * o.gap;
      let need = -Infinity;
      for (let x = 0; x < STEPS; x++)
        for (let q = Math.max(0, x - 2); q <= Math.min(STEPS - 1, x + 2); q++) if (last[q] > -Infinity && s.above[x] > -Infinity) need = Math.max(need, last[q] + s.above[x] + space);
      // however well the tails fit, the lines stay lines
      base += Math.max(need, reach + space * 0.55);
    }
    last = s.below;
    r.top = base - r.size * (0.5 + (m.up - m.down) / 2);
    if (i === rows.length - 1) height = base + Math.max(0, ...s.below);
  });
  return { rows, height, width, breaks };
}

export function Fitted({ children, as: Tag = "h2", weight = 720, scale = 1, tracking = -0.035, gap = 1.5, className, style, ref, ...props }: FittedProps) {
  const own = useRef<HTMLHeadingElement>(null);
  const [made, setMade] = useState<Setting | null>(null);
  const breaks = useRef<number[] | null>(null);
  const from = useRef<Map<string, DOMRect> | null>(null);
  const text = typeof children === "string" ? children : String(children ?? "");

  const words: string[] = [];
  const forced = new Set<number>();
  for (const part of text.split("\n")) {
    const w = part.trim().split(/\s+/).filter(Boolean);
    if (w.length && words.length) forced.add(words.length);
    words.push(...w);
  }
  const now = useRef({ words, forced, weight, scale, tracking, gap });
  now.current = { words, forced, weight, scale, tracking, gap };

  const lay = useCallback((fresh: boolean) => {
    const el = own.current;
    if (!el) return;
    const o = now.current;
    const family = getComputedStyle(el).fontFamily;
    const next = set(o.words, o.forced, el.clientWidth, family, o, fresh ? null : breaks.current, probeIn(el, family, o.tracking));
    el.querySelector(".moon-fitted-probe")?.remove();
    const moved = breaks.current && next && String(breaks.current) !== String(next.breaks);
    if (moved && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      from.current = new Map([...el.querySelectorAll<HTMLElement>("[data-word]")].map((w) => [w.dataset.word!, w.getBoundingClientRect()]));
    breaks.current = next?.breaks ?? null;
    setMade(next);
  }, []);

  useIsoLayout(() => {
    lay(true);
  }, [text, weight, scale, tracking, gap, lay]);
  useIsoLayout(() => {
    const el = own.current!;
    let w = el.clientWidth;
    const size = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - w) < 0.5) return;
      w = el.clientWidth;
      lay(false);
    });
    size.observe(el);
    let live = true;
    // once the real typeface is in, its strokes are measured again
    const again = () => {
      if (!live) return;
      stems.clear();
      lengths.clear();
      lay(true);
    };
    if (document.fonts && document.fonts.status !== "loaded") void document.fonts.ready.then(again);
    document.fonts?.addEventListener?.("loadingdone", again);
    return () => {
      live = false;
      size.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", again);
    };
  }, [lay]);

  /* words that have changed lines go to their new places from wherever they were */
  useIsoLayout(() => {
    const was = from.current;
    from.current = null;
    if (!was || !own.current) return;
    for (const w of own.current.querySelectorAll<HTMLElement>("[data-word]")) {
      const a = was.get(w.dataset.word!);
      for (const k of w.getAnimations()) k.cancel();
      const b = w.getBoundingClientRect();
      if (!a || !b.height) continue;
      const k = a.height / b.height;
      w.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${k})` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
    }
  }, [made]);

  return (
    <Tag
      ref={(el: HTMLHeadingElement | null) => {
        own.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-slot="moon-fitted"
      dir="auto" // the way its own words read, whatever the page round it does
      data-set={made ? "" : undefined}
      className={cn("moon-fitted", className)}
      style={{ ...style, "--moon-fitted-tracking": `${tracking}em`, fontWeight: weight, height: made?.height } as React.CSSProperties}
      {...props}
    >
      {made
        ? made.rows.map((r, i) => (
            <Fragment key={i}>
              <span className="moon-fitted-line" style={{ fontSize: r.size, fontWeight: r.weight, left: r.left, top: r.top }}>
                {words.slice(...r.words).map((w, j) => (
                  <Fragment key={j}>
                    {j > 0 && " "}
                    <span data-word={r.words[0] + j} className="moon-fitted-word">{w}</span>
                  </Fragment>
                ))}
              </span>{" "}
            </Fragment>
          ))
        : text}
    </Tag>
  );
}
