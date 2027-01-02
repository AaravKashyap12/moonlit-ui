"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * The engraver's hand, for whatever is drawn here in ink on paper: the lamps in Search results, the sand timers in the
 * model picker, the things in Questions, the keys in API keys.
 *
 * There is no grey in it. How dark something is, is how wide a line is there, and the lines go round the form. In the
 * dark it's the light that is drawn. Every ink in it comes from your theme: the foreground, the live colour for what is
 * in use, and the card for the paper. Only the light of a lamp, or of the sun, is its own, --moon-engraved-warm.
 *
 * Two things keep it clean on every screen. Lines are a whole number of real pixels apart, and never so near that the
 * screen can't keep them from each other. And where a line covers half a pixel, that pixel is made to give off half as
 * much light. A browser mixes the two colours instead, which comes out far too dark, and fine lines drawn that way go
 * blotchy.
 */

/** What a drawing is made with. */
export type Pen = {
  /** A real pixel of the screen, and a pixel of the page, in the measurements of the drawing. */
  px: number;
  unit: number;
  /** Light ink on a dark ground. */
  dark: boolean;
  ink: string;
  pale: string;
  /** The live colour: for what is in use. */
  live: string;
  warm: string;
  /** What it's drawn on. */
  paper: string;
};
type Ink = CanvasRenderingContext2D;
export type Draw = (c: Ink, pen: Pen) => void;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** The same few accidents every time. */
export const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/* ------------------------------------------------------------------ the paper */

const toLight = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toScreen = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** For how much of a pixel is covered, from 0 to 1, how strong the ink has to be there for that share of the light. Both are as light as they are, from 0 to 1. */
export const evenly = (part: number, ink: number, paper: number) => (toScreen(mix(toLight(paper), toLight(ink), part)) - paper) / (ink - paper || 1);
const SHADES = 16;
/** The same for every ink there is, from black to white, on one paper. Black is taken as a little less than that, or a line would jump as it gains a whole pixel. */
const tablesFor = (paper: number) => Array.from({ length: SHADES }, (_, n) => Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * evenly(i / 255, Math.max(0.1, (n + 0.5) / SHADES), paper)));
const tables = new Map<number, Uint8ClampedArray[]>();

let probe: Ink | null = null;
/** How light a colour is, from 0 to 1, however it's written. */
export function lightOf(colour: string) {
  probe ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  if (!probe) return 0;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = colour;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data;
  return (0.21 * r + 0.72 * g + 0.07 * b) / 255;
}

/** Put on an element, these are the inks of your theme, and can be read off it as colours, whatever they are mixed from. */
export const INKS: React.CSSProperties = {
  caretColor: "var(--moon-live, var(--moon-brand))",
  columnRuleColor: "var(--card)",
  outlineColor: "var(--moon-engraved-warm, #ffd257)",
  textDecorationColor: "color-mix(in oklab, var(--muted-foreground) 62%, var(--card))",
};
export const inksOf = (el: Element) => {
  const css = getComputedStyle(el);
  return { ink: css.color, live: css.caretColor, warm: css.outlineColor, pale: css.textDecorationColor, paper: css.columnRuleColor };
};

/** Everything that is drawn, told at once when the theme or the screen changes, and as it comes near. */
const all = new Map<Element, (near?: boolean) => void>();
let eye: IntersectionObserver | null = null;
let size: ResizeObserver | null = null;
export function watch(el: Element, tell: (near?: boolean) => void) {
  if (!eye) {
    eye = new IntersectionObserver((list) => list.forEach((e) => e.isIntersecting && all.get(e.target)?.(true)), { rootMargin: "400px" });
    size = new ResizeObserver((list) => list.forEach((e) => all.get(e.target)?.()));
    const again = () => all.forEach((f) => f());
    new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    window.addEventListener("resize", again);
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", again);
  }
  all.set(el, tell);
  eye.observe(el);
  size!.observe(el);
  return () => {
    all.delete(el);
    eye!.unobserve(el);
    size!.unobserve(el);
  };
}

/** A page with forty of these isn't held up by them: some are made in each frame, and last of all those that can't be seen yet. */
const waiting: { now: (() => void)[]; later: (() => void)[] } = { now: [], later: [] };
let busy = false;
function work() {
  const until = performance.now() + 9;
  let job = waiting.now.shift() ?? waiting.later.shift();
  while (job) {
    job();
    if (performance.now() > until) break;
    job = waiting.now.shift() ?? waiting.later.shift();
  }
  busy = waiting.now.length + waiting.later.length > 0;
  if (busy) requestAnimationFrame(work);
}
function soon(job: () => void, seen: boolean) {
  waiting[seen ? "now" : "later"].push(job);
  if (busy) return;
  busy = true;
  queueMicrotask(work);
}

/**
 * A drawing, as wide as there is room for, on a field that `view` gives the measurements of. It's made again when its
 * size, the theme or the screen changes, so hand it the same `draw` until something in it is different.
 */
export function Engraved({ view: [w, h], draw, className, style, ...props }: Omit<React.ComponentProps<"span">, "children"> & { view: readonly [width: number, height: number]; draw: Draw }) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const [el, paper] = [box.current!, canvas.current!];
    let made = "";
    let near = false;
    let gone = false;
    const look = (isNear?: boolean) => {
      if (isNear) near = true;
      const wide = el.offsetWidth;
      if (!near || !wide) return;
      // a page may show a part smaller than it is: then there are fewer real pixels to draw with
      const shown = el.getBoundingClientRect().width / wide || 1;
      const real = Math.min((window.devicePixelRatio || 1) * shown, 2400 / wide);
      const inks = inksOf(paper);
      const key = [wide, real.toFixed(4), ...Object.values(inks)].join();
      if (key === made) return;
      made = key;
      soon(() => !gone && key === made && make(wide, real, inks), getComputedStyle(el).opacity !== "0");
    };
    const make = (wide: number, real: number, inks: Omit<Pen, "px" | "unit" | "dark">) => {
      const k = wide / w;
      paper.width = Math.round(wide * real);
      paper.height = Math.round(h * k * real);
      paper.style.width = `${paper.width / real}px`;
      paper.style.height = `${paper.height / real}px`;
      const c = paper.getContext("2d", { willReadFrequently: true });
      if (!c || !paper.width || !paper.height) return;
      const dark = lightOf(inks.ink) > 0.5;
      c.setTransform(k * real, 0, 0, k * real, 0, 0);
      c.lineJoin = "round";
      draw(c, { px: 1 / (k * real), unit: 1 / k, dark, ...inks });
      const image = c.getImageData(0, 0, paper.width, paper.height);
      const { data } = image;
      const ground = Math.round(lightOf(inks.paper) * 255) / 255;
      const even = tables.get(ground) ?? tablesFor(ground);
      tables.set(ground, even);
      for (let i = 3; i < data.length; i += 4) {
        const a = data[i]!;
        if (a && a < 255) data[i] = even[(54 * data[i - 3]! + 184 * data[i - 2]! + 18 * data[i - 1]!) >> 12]![a]!;
      }
      c.putImageData(image, 0, 0);
    };
    const stop = watch(el, look);
    const at = el.getBoundingClientRect();
    if (at.top < window.innerHeight + 400 && at.bottom > -400) look(true);
    // whatever it opens in may still be growing
    const grown = setTimeout(look, 700);
    return () => {
      gone = true;
      stop();
      clearTimeout(grown);
    };
  }, [draw, w, h]);
  return (
    <span ref={box} aria-hidden className={cn("relative block w-full", className)} style={{ aspectRatio: `${w} / ${h}`, ...style }} {...props}>
      {/* it has no size until it is drawn: left alone a canvas is 300 px wide, and one further down the page would stick out of a phone */}
      <canvas ref={canvas} width={0} height={0} className="absolute top-0 left-0 block max-w-none" style={INKS} />
    </span>
  );
}

/** A picture that is made for the place it's in, such as levels() makes: the text of an SVG, in these inks, for so tall and so wide in pixels. */
export type Picture = (inks: ReturnType<typeof inksOf>, tall: number, wide: number) => string;
/** Makes one for `place`, and again whenever its size, the screen or the theme changes. `inks` is an element that has INKS on it. Gives back how to stop. */
export function printFor(place: HTMLElement, inks: Element, picture: Picture, put: (address: string) => void) {
  let made = "";
  const print = () => {
    const of = inksOf(inks);
    const [tall, wide] = [place.offsetHeight, place.offsetWidth];
    const key = [tall, wide, window.devicePixelRatio, ...Object.values(of)].join();
    if (key === made || !tall) return;
    made = key;
    put(`url("data:image/svg+xml,${encodeURIComponent(picture(of, tall, wide))}")`);
  };
  print();
  return watch(place, print);
}
/** One of them, as large as it's made by its class or its style. */
export function Print({ picture, label, className, style }: { picture: Picture; /** What is on it, for somebody who can't see it. */ label?: string; className?: string; style?: React.CSSProperties }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current!;
    // as large as it was made, and not as large as the place, which may have half a pixel more
    return printFor(el, el, picture, (address) => Object.assign(el.style, { backgroundImage: address, backgroundSize: `${el.offsetWidth}px ${el.offsetHeight}px` }));
  }, [picture]);
  return <span ref={box} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("block bg-[size:100%_100%] bg-no-repeat", className)} style={{ ...INKS, ...style }} />;
}

/* ------------------------------------------------------------------ lines */

/** The room from one line to the next: about as much as you want, in pixels of the page. */
export const gapOf = (pen: Pen, want: number, least = 3) => Math.max(least, Math.round((want * pen.unit) / pen.px)) * pen.px;
/** How wide a line is for how dark it should be. Into the light it runs out to a point. */
const width = (pen: Pen, dark: number, gap: number) => (pen.dark ? gap * (0.16 + 0.72 * clamp(1 - dark)) : gap * (0.14 + 0.76 * clamp(dark)) * smooth(0.01, 0.17, dark));
/** The same for a level line, which never closes up with the next. */
export const fall = (pen: Pen, dark: number, gap: number) => {
  const v = clamp(pen.dark ? 1 - dark : dark);
  return mix(pen.px * 0.55, gap - pen.px * 0.8, v ** 1.15) * (pen.dark ? 1 : smooth(0, 0.12, v));
};

/** A line that swells: x, y and how wide it is there, one place after another. It stops where that is nothing. */
export function swell(c: Ink, pts: number[], none = 0.02) {
  let run: number[] = [];
  const flush = () => {
    const n = run.length / 3;
    if (n > 1) {
      const side = (q: number) =>
        Array.from({ length: n }, (_, i) => {
          const [a, b] = [Math.max(0, i - 1) * 3, Math.min(n - 1, i + 1) * 3];
          const [dx, dy] = [run[b]! - run[a]!, run[b + 1]! - run[a + 1]!];
          const k = (q * run[i * 3 + 2]!) / 2 / (Math.hypot(dx, dy) || 1);
          return [run[i * 3]! - dy * k, run[i * 3 + 1]! + dx * k] as const;
        });
      c.beginPath();
      for (const [x, y] of [...side(1), ...side(-1).reverse()]) c.lineTo(x, y);
      c.fill();
    }
    run = [];
  };
  for (let i = 0; i < pts.length; i += 3) {
    if (pts[i + 2]! > none) run.push(pts[i]!, pts[i + 1]!, pts[i + 2]!);
    else flush();
  }
  flush();
}
/** What fine lines are worked out on, before they are printed. */
let plate: Ink | null = null;
/**
 * Many fine ones, as they lie next to each other on something round. How much of every pixel they cover is worked out
 * here: for a long shape a browser has only a few degrees of that, and then a fine line goes up in steps.
 */
export function swells(c: Ink, all: number[][], none = 0.02) {
  const m = c.getTransform();
  const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  // in real pixels from here on
  let [left, top, right, foot] = [Infinity, Infinity, -Infinity, -Infinity];
  const lines = all.map((pts) => {
    const real = new Float32Array(pts.length);
    for (let i = 0; i < pts.length; i += 3) {
      const [px, py] = [pts[i]!, pts[i + 1]!];
      const wide = pts[i + 2]! > none ? pts[i + 2]! * scale : 0;
      const [x, y] = [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f];
      [real[i], real[i + 1], real[i + 2]] = [x, y, wide];
      if (!wide) continue;
      [left, top] = [Math.min(left, x - wide), Math.min(top, y - wide)];
      [right, foot] = [Math.max(right, x + wide), Math.max(foot, y + wide)];
    }
    return real;
  });
  [left, top] = [Math.max(0, Math.floor(left)), Math.max(0, Math.floor(top))];
  const [w, h] = [Math.min(c.canvas.width, Math.ceil(right) + 1) - left, Math.min(c.canvas.height, Math.ceil(foot) + 1) - top];
  if (!(w > 0 && h > 0)) return;
  const covered = new Float32Array(w * h);
  for (const pts of lines)
    for (let i = 0; i + 5 < pts.length; i += 3) {
      let [x0, y0, w0, x1, y1, w1] = [pts[i]! - left, pts[i + 1]! - top, pts[i + 2]!, pts[i + 3]! - left, pts[i + 4]! - top, pts[i + 5]!];
      if (!w0 || !w1) continue;
      // a level piece column by column, and one that goes down row by row
      const level = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
      if (!level) [x0, y0, x1, y1] = [y0, x0, y1, x1];
      if (x1 < x0) [x0, y0, w0, x1, y1, w1] = [x1, y1, w1, x0, y0, w0];
      const long = x1 - x0;
      if (long < 1e-6) continue;
      const half = Math.hypot(long, y1 - y0) / long / 2;
      for (let u = Math.max(0, Math.floor(x0)), last = Math.min(level ? w : h, Math.ceil(x1)); u < last; u++) {
        const [from, to] = [Math.max(u, x0), Math.min(u + 1, x1)];
        const k = ((from + to) / 2 - x0) / long;
        const [mid, off] = [mix(y0, y1, k), mix(w0, w1, k) * half];
        for (let v = Math.max(0, Math.floor(mid - off)), end = Math.min(level ? h : w, Math.ceil(mid + off)); v < end; v++) {
          const at = level ? v * w + u : u * w + v;
          covered[at] = covered[at]! + (to - from) * (Math.min(v + 1, mid + off) - Math.max(v, mid - off));
        }
      }
    }
  plate ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!plate) return;
  const board = plate.canvas;
  if (board.width < w || board.height < h) [board.width, board.height] = [Math.max(board.width, w), Math.max(board.height, h)];
  const image = plate.createImageData(w, h);
  for (let i = 0; i < covered.length; i++) image.data[i * 4 + 3] = 255 * Math.min(1, covered[i]!);
  plate.globalCompositeOperation = "source-over";
  plate.putImageData(image, 0, 0);
  plate.globalCompositeOperation = "source-in";
  plate.fillStyle = c.fillStyle;
  plate.fillRect(0, 0, w, h);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(board, 0, 0, w, h, left, top, w, h);
  c.restore();
}
/** A part of a pixel, as finely as anybody can see. */
const PARTS = 32;
/**
 * A level one. It hangs from y, which is the edge of a real pixel, so its upper side is as sharp as the screen. It's laid
 * down in pieces, each as strong as it covers its pixels: for a long shape a browser has only a few degrees of that, and a
 * line that swells would go up in steps.
 */
export function level(c: Ink, pts: number[], none = 0.02) {
  const { a: k, d, e, f } = c.getTransform();
  const n = pts.length / 3;
  const row = Math.round(pts[1]! * d + f);
  const x = (i: number) => pts[i * 3]! * k + e;
  const strong = c.globalAlpha;
  const lay = (from: number, to: number, parts: number) => {
    const [whole, rest] = [Math.floor(parts / PARTS), parts % PARTS];
    if (whole) c.fillRect(from, row, to - from, whole);
    if (!rest) return;
    c.globalAlpha = (strong * rest) / PARTS;
    c.fillRect(from, row + whole, to - from, 1);
    c.globalAlpha = strong;
  };
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    if (!(pts[i * 3 + 2]! > none)) continue;
    let at = i;
    while (i + 1 < n && pts[i * 3 + 5]! > none) i++;
    if (i === at) continue;
    const [from, to] = [x(at), x(i)];
    // one column of pixels after another, and those that are as strong as each other together
    let [start, was] = [from, -1];
    for (let col = Math.floor(from); col < to; col++) {
      const mid = clamp(col + 0.5, from, to);
      while (at < i - 1 && x(at + 1) < mid) at++;
      const [a, b] = [x(at), x(at + 1)];
      const now = Math.round(mix(pts[at * 3 + 2]!, pts[at * 3 + 5]!, clamp((mid - a) / (b - a || 1))) * d * PARTS);
      if (was >= 0 && now !== was) {
        lay(start, col, was);
        start = col;
      }
      was = now;
    }
    if (was >= 0) lay(start, to, was);
  }
  c.restore();
}
/** Takes away whatever is behind a shape. */
export function clear(c: Ink, path: Path2D) {
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.fill(path);
  c.restore();
}
/** Hides what is behind a shape, even when that is a drawing of its own: with paper. */
export function cover(c: Ink, pen: Pen, path: Path2D) {
  c.fillStyle = pen.paper;
  c.fill(path);
}
/** A hair along an edge. */
export function edge(c: Ink, path: Path2D, ink: string, wide: number) {
  c.save();
  c.strokeStyle = ink;
  c.lineWidth = wide;
  c.stroke(path);
  c.restore();
}
/** Something with the one warm light in it. */
export function glow(c: Ink, pen: Pen, path: Path2D) {
  clear(c, path);
  c.fillStyle = pen.warm;
  c.fill(path);
}
/** Draws something at a place, and turned. */
export function put(c: Ink, x: number, y: number, turn: number, f: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  f();
  c.restore();
}
export const shape = (d: string) => new Path2D(d);
export const oval = (x: number, y: number, a: number, b = a) => {
  const p = new Path2D();
  p.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  return p;
};
export const corners = (pts: (readonly [number, number])[]) => {
  const p = new Path2D();
  for (const [x, y] of pts) p.lineTo(x, y);
  p.closePath();
  return p;
};
/** Places along a path, the same way apart. */
export function along(d: string, n = 40) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  const long = p.getTotalLength();
  return Array.from({ length: n + 1 }, (_, i) => {
    const q = p.getPointAtLength((long * i) / n);
    return [q.x, q.y] as const;
  });
}

/* ------------------------------------------------------------------ things that are round */

type Stops = (readonly [at: number, dark: number])[];
const across = (stops: Stops) => (v: number) => {
  for (let i = 1; i < stops.length; i++) if (v <= stops[i]![0]) return mix(stops[i - 1]![1], stops[i]![1], smooth(stops[i - 1]![0], stops[i]![0], v));
  return stops.at(-1)![1];
};
/** What something is made of: how dark it is from its left edge, -1, across to its right, 1, with a window to the left of it. */
const MADE = {
  metal: across([[-1, 0.62], [-0.9, 0.42], [-0.72, 0.1], [-0.55, 0], [-0.38, 0.04], [-0.12, 0.28], [0.14, 0.5], [0.36, 0.78], [0.6, 0.95], [0.78, 0.84], [0.9, 0.42], [0.97, 0.36], [1, 0.6]]),
  black: across([[-1, 0.86], [-0.8, 0.78], [-0.66, 0.3], [-0.58, 0.02], [-0.48, 0.1], [-0.36, 0.74], [0, 0.9], [0.6, 1], [0.84, 0.94], [0.93, 0.6], [1, 0.8]]),
  enamel: across([[-1, 0.5], [-0.8, 0.26], [-0.62, 0.02], [-0.5, 0], [-0.34, 0.2], [0, 0.42], [0.5, 0.74], [0.84, 0.82], [0.95, 0.56], [1, 0.66]]),
  white: across([[-1, 0.2], [-0.8, 0], [0, 0], [0.3, 0.1], [0.66, 0.34], [0.9, 0.56], [1, 0.36]]),
  wood: across([[-1, 0.5], [-0.7, 0.2], [-0.4, 0.12], [0, 0.36], [0.5, 0.66], [0.9, 0.8], [1, 0.66]]),
};
export type Made = keyof typeof MADE;

/** A smooth way between [how far along, how far out]. The same place twice is a corner. */
export const profile = (pts: (readonly [number, number])[]) => (u: number) => {
  let i = 1;
  while (i < pts.length - 1 && u > pts[i]![0]) i++;
  const [a, b] = [pts[i - 1]!, pts[i]!];
  const h = b[0] - a[0];
  if (h < 1e-6) return b[1];
  const lean = (p: readonly [number, number] | undefined, q: readonly [number, number], r: readonly [number, number] | undefined) => {
    if (!p || !r || q[0] - p[0] < 1e-6 || r[0] - q[0] < 1e-6) return null;
    const [s, t] = [(q[1] - p[1]) / (q[0] - p[0]), (r[1] - q[1]) / (r[0] - q[0])];
    return s * t <= 0 ? 0 : (2 * s * t) / (s + t);
  };
  const straight = (b[1] - a[1]) / h;
  const [m, n] = [(lean(pts[i - 2], a, b) ?? straight) * h, (lean(a, b, pts[i + 1]) ?? straight) * h];
  const k = clamp((u - a[0]) / h);
  const [k2, k3] = [k * k, k * k * k];
  return Math.max(0, (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * b[1] + (k3 - k2) * n);
};

export type Cut = {
  /** How far apart the lines are, in pixels of the page. */
  gap?: number;
  /** How wide its edge is, in the same. */
  outline?: number;
  ink?: string;
  /** Fainter, below 1. */
  strong?: number;
};
/**
 * Something turned on a lathe. Its axis goes down from 0, 0 for `long`, and `reach` says how far out it is at each part
 * of that, from 0 to 1. `tip` is how much of its roundness is seen: above 0 from over it, below 0 from under it.
 */
export function turned(
  c: Ink,
  pen: Pen,
  long: number,
  reach: (u: number) => number,
  { made = "metal", tip = 0.12, gap: want = 1.6, ink = pen.ink, strong = 1, outline = 0.75, mouth, rings = [], more = 0 }: Cut & { made?: Made; tip?: number; /** It is open at the foot, and this dark inside. */ mouth?: number; /** Where there is an edge all round it. */ rings?: number[]; more?: number } = {},
) {
  const gap = gapOf(pen, want);
  const hair = outline * pen.unit;
  const at = (u: number, a: number) => [reach(u) * Math.cos(a), u * long + tip * reach(u) * Math.sin(a)] as const;
  const front = (u: number, n = 24) => Array.from({ length: n + 1 }, (_, i) => at(u, Math.PI * (1 - i / n)));
  const side = (q: number) => Array.from({ length: 61 }, (_, i) => [q * reach(i / 60), (i / 60) * long] as const);
  const end = (u: number) => oval(0, u * long, reach(u), Math.abs(tip) * reach(u));
  const body = corners([...side(-1), ...front(1), ...side(1).reverse()]);
  c.save();
  c.fillStyle = ink;
  clear(c, body);
  if (tip > 0) clear(c, end(0));
  if (mouth !== undefined && tip < 0) {
    const [r, e] = [reach(1), -tip * reach(1)];
    clear(c, end(1));
    c.save();
    c.clip(end(1));
    for (let y = -e; y < e; y += gap * 0.85) swell(c, Array.from({ length: 31 }, (_, i) => [mix(-r, r, i / 30), long + y, width(pen, mouth * mix(1, 0.6, smooth(-0.4, 1, i / 15 - 1)) * strong, gap * 0.85)]).flat());
    c.restore();
    edge(c, end(1), ink, hair);
  }
  c.save();
  c.clip(body);
  const n = Math.max(2, Math.round(long / gap));
  const lines: number[][] = [];
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    if (reach(u) < 0.3) continue;
    const lean = (reach(Math.min(1, u + 0.01)) - reach(Math.max(0, u - 0.01))) / (0.02 * long);
    const flat = 1 / Math.hypot(1, lean);
    // no two end at the same place
    const hand = (chance(k * 5 + 1) - 0.5) * 0.07;
    const pts: number[] = [];
    for (let i = 0; i <= 44; i++) {
      const a = Math.PI * (1 - i / 44);
      const x = Math.cos(a);
      pts.push(...at(u, a), width(pen, (MADE[made](x * mix(1, flat, 0.5)) + more + hand - lean * flat * 0.16 * (1 - x * x * 0.4)) * strong, gap));
    }
    lines.push(pts);
  }
  swells(c, lines);
  c.restore();
  const edges = new Path2D();
  for (const pts of [side(-1), side(1), front(1), ...rings.map((u) => front(u))]) pts.forEach(([x, y], i) => (i ? edges.lineTo(x, y) : edges.moveTo(x, y)));
  edge(c, edges, ink, hair);
  if (tip > 0) edge(c, end(0), ink, hair);
  c.restore();
}

/** A rod, or a pipe, from place to place: two edges, and the dark along the side that is away from the light. */
export function rod(c: Ink, pen: Pen, pts: (readonly [number, number])[], wide: number, { ink = pen.ink, outline = 0.75, strong = 1, dark = 0.5 }: Cut & { dark?: number } = {}) {
  const off = (k: number) =>
    pts.map(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dy) || 1;
      return [x - (dy / l) * k, y + (dx / l) * k, dx / l, dy / l] as const;
    });
  const body = corners([...off(wide / 2), ...off(-wide / 2).reverse()].map(([x, y]) => [x, y] as const));
  clear(c, body);
  c.save();
  c.clip(body);
  c.fillStyle = ink;
  for (const q of [1, -1])
    swell(
      c,
      off(wide * 0.26 * q).flatMap(([x, y, dx, dy]) => {
        const shade = clamp((-dy * q * 0.6 + dx * q * 0.8) * 1.2);
        return [x, y, pen.dark ? wide * 0.34 * (1 - shade) : wide * 1.04 * shade * dark * strong];
      }),
    );
  c.restore();
  edge(c, body, ink, outline * pen.unit);
}
