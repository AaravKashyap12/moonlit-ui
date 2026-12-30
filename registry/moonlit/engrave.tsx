"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * The engraver's hand: what every engraved picture shares.
 *
 * Pale rules on a blue ground. A rule swells where there is light and thins to nothing where there is none, it is
 * never quite straight, and it stops clean at the edge of whatever stands in front of it. There is no grey and no
 * blur anywhere: tone is only ever the width of a line. Everything is computed; there is no picture file.
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

/** The grounds at each stage of the light: top of the sky, foot of the sky, far things, near things, silhouettes. */
const LIGHTS: { at: number; c: RGB[] }[] = [
  { at: 0, c: ["#070d1f", "#16275a", "#0e1a40", "#0a1230", "#060a1a"].map(hex) },
  { at: 0.4, c: ["#0f2050", "#3d62c4", "#1b3480", "#11225a", "#0a1433"].map(hex) },
  { at: 0.72, c: ["#2a55c4", "#8fb2ff", "#345fc8", "#1d3f97", "#0f2257"].map(hex) },
  { at: 1, c: ["#3f78f5", "#a9c5ff", "#5a88ee", "#2d58c9", "#12296b"].map(hex) },
];
/** The one warm colour: the sun, and a lamp that somebody has lit. */
export const WARM = "#ffd75e";

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export function grounds(t: number) {
  const i = Math.max(1, LIGHTS.findIndex((h) => h.at >= t));
  const [a, b] = [LIGHTS[i - 1], LIGHTS[i]];
  const k = clamp((t - a.at) / (b.at - a.at));
  return a.c.map((c, n) => `rgb(${c.map((v, j) => Math.round(mix(v, b.c[n][j], k))).join(" ")})`);
}
export const pale = (a: number) => `rgb(236 241 255 / ${a})`;
/** The same few accidents every time: a hand, not a ruler. */
export const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const waver = (x: number, k: number) => Math.sin(x * 0.011 + k * 1.7) * 0.5 + Math.sin(x * 0.027 + k * 0.9) * 0.3 + Math.sin(x * 0.071 + k * 2.3) * 0.2;

/** Where the moon is in its month, from a new moon on 6 January 2000. Good to a few hours. */
export function moonTonight(date = new Date()) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (((days % 29.530588) + 29.530588) % 29.530588) / 29.530588;
}

type Along = (x: number) => number;
/**
 * Cuts one rule from the left of a picture to the right, as wide as the light along it, and leaves it out where
 * there is none. `gap` is the room between two rules; `until` is how far down things stand in its way.
 */
export function rule(ctx: CanvasRenderingContext2D, y: Along, light: (x: number, y: number) => number, k: number, o: { from: number; to: number; gap: number; until?: Along; full?: number; step?: number }) {
  const { from, to, gap, until, full = 0.47, step = 2.5 } = o;
  const over: number[] = [];
  const flush = () => {
    if (over.length >= 9) {
      ctx.beginPath();
      for (let i = 0; i < over.length; i += 3) ctx[i ? "lineTo" : "moveTo"](over[i], over[i + 1] - over[i + 2]);
      for (let i = over.length - 3; i >= 0; i -= 3) ctx.lineTo(over[i], over[i + 1] + over[i + 2]);
      ctx.fill();
    }
    over.length = 0;
  };
  for (let x = from; x <= to; x += step) {
    const at = y(x) + waver(x, k) * gap * 0.13;
    const l = !until || at < until(x) ? light(x, at) * (0.9 + 0.2 * waver(x * 2.3, k * 3.1)) : 0;
    if (l < 0.045) flush();
    else over.push(x, at, Math.min(full, 0.03 + l * 0.44) * gap);
  }
  flush();
}

export type Light = { x: number; y: number; r: number; /** 0 to 1: how much of it there is. */ on: number };

/** The sky: its ground, the stars, and rules that swell round the moon and the sun and stop at their edges. */
export function sky(ctx: CanvasRenderingContext2D, w: number, h: number, o: { t: number; phase: number; gap: number; moon: Light; sun: Light; until: Along; foot: number; stars?: number }) {
  const { t, phase, gap, moon, sun, until, foot, stars = 64 } = o;
  const [top, low] = grounds(t);
  const air = ctx.createLinearGradient(0, 0, 0, foot);
  air.addColorStop(0, top);
  air.addColorStop(1, low);
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < stars; i++) {
    const [x, y, s] = [chance(i) * w, chance(i + 90) * foot * 0.78, 0.45 + chance(i + 180) * 0.75];
    if (moon.on > 0.05 && Math.hypot(x - moon.x, y - moon.y) < moon.r * 2.2) continue;
    ctx.fillStyle = pale((0.3 + chance(i + 270) * 0.6) * (1 - smooth(0.1, 0.55, t)));
    ctx.beginPath();
    ctx.arc(x, y, s, 0, 7);
    ctx.fill();
  }

  const halo = (l: Light, x: number, y: number, reach: number) => l.on * Math.exp(-Math.max(0, Math.hypot(x - l.x, y - l.y) - l.r) / (l.r * reach));
  const air2 = (x: number, y: number) => 0.86 * halo(moon, x, y, 0.62) + 0.8 * halo(sun, x, y, mix(0.6, 1.02, smooth(0.4, 1, t))) + smooth(0.3, 1, t) * 0.24 * smooth(foot * 0.12, foot * 0.9, y) + 0.02;
  ctx.save();
  for (const d of [moon, sun]) {
    if (d.on < 0.03) continue;
    ctx.beginPath();
    ctx.rect(-9, -9, w + 18, h + 18);
    ctx.arc(d.x, d.y, d.r + 3.4, 0, 7);
    ctx.clip("evenodd");
  }
  ctx.fillStyle = pale(1);
  for (let y = gap, k = 0; y < foot; y += gap, k++) rule(ctx, () => y, air2, k, { from: -4, to: w + 4, gap, until });
  ctx.restore();

  if (moon.on > 0.05) {
    const { r } = moon;
    const turn = Math.cos(phase * Math.PI * 2);
    ctx.save();
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, r, 0, 7);
    ctx.clip();
    ctx.fillStyle = pale(moon.on);
    /*
     * The edge between the lit half and the dark one is made by the rules alone. Each runs full across the light and
     * is drawn out to a point as it crosses into the dark, the odd ones further than the even, like the teeth of two
     * combs. On the dark side only a hair is left.
     */
    for (let y = moon.y - r + gap * 0.9, k = 0; y < moon.y + r - gap * 0.4; y += gap, k++) {
      const py = (y - moon.y) / r;
      const half = Math.sqrt(Math.max(0, 1 - py * py));
      const reach = (k % 2 ? 0.46 : 0.2) * (0.86 + 0.28 * chance(k + 40));
      rule(
        ctx,
        () => y,
        (x) => {
          const px = (x - moon.x) / r;
          if (Math.abs(px) > half + 0.06) return 0;
          // lit on the right as it grows and on the left as it goes
          const side = phase < 0.5 ? px - turn * half : -px - turn * half;
          const seas = 0.42 * Math.exp(-(((px + 0.32) / 0.3) ** 2) - ((py + 0.28) / 0.26) ** 2) + 0.36 * Math.exp(-(((px - 0.22) / 0.24) ** 2) - ((py + 0.05) / 0.34) ** 2) + 0.3 * Math.exp(-(((px + 0.1) / 0.36) ** 2) - ((py - 0.5) / 0.16) ** 2);
          return Math.max(0.07, (0.92 - seas) * clamp((side + reach) / (reach + 0.12)));
        },
        k,
        { from: moon.x - r - 4, to: moon.x + r + 4, gap, full: 0.4, step: 1.5 },
      );
    }
    ctx.restore();
    ctx.strokeStyle = pale(0.5 * moon.on);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, r + 0.4, 0, 7);
    ctx.stroke();
  }
  if (sun.on > 0.02) {
    ctx.save();
    ctx.globalAlpha = sun.on;
    ctx.fillStyle = WARM;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, 7);
    ctx.fill();
    ctx.restore();
  }
}

/** Everything about a picture that can change, as numbers, so that it can be moved from one state to the next. */
type State = Record<string, number>;
export type EngravingProps<S extends State> = Omit<React.ComponentProps<"div">, "children"> & {
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, now: S) => void;
  /** Where it should be. It sets off at once from wherever it is and settles there. */
  to: S;
  /** How long that takes, in ms. */
  duration?: number;
  /** Numbers that take less time than the rest, in ms. */
  quick?: Partial<Record<keyof S, number>>;
  /** Numbers that go round, and how far round: { hour: 24 }. They take the short way. */
  round?: Partial<Record<keyof S, number>>;
};

/** A canvas that is drawn on only while something is changing. At rest it is a still picture. */
export function Engraving<S extends State>({ draw, to, duration = 1500, quick, round, className, ...props }: EngravingProps<S>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<S>(to);
  const paint = useRef<() => void>(() => {});
  const picture = useRef(draw);
  const key = JSON.stringify(to);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    paint.current = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (!w || !h) return;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) [el.width, el.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      picture.current(ctx, w, h, now.current);
    };
    const ro = new ResizeObserver(() => paint.current());
    ro.observe(el);
    return () => {
      ro.disconnect();
      // a canvas keeps its picture in memory until it is told to let go
      el.width = el.height = 0;
    };
  }, []);
  useEffect(() => {
    if (picture.current === draw) return;
    picture.current = draw;
    paint.current();
  }, [draw]);

  useEffect(() => {
    const goal = JSON.parse(key) as S;
    const names = Object.keys(goal) as (keyof S)[];
    const from = { ...now.current };
    for (const n of names) {
      const turn = round?.[n];
      if (turn && Math.abs(from[n] - goal[n]) > turn / 2) from[n] = (from[n] + Math.sign(goal[n] - from[n]) * turn) as S[keyof S];
    }
    if (names.every((n) => from[n] === goal[n])) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      now.current = goal;
      return paint.current();
    }
    let frame = 0;
    const start = performance.now();
    const step = (at: number) => {
      const next = { ...goal };
      for (const n of names) {
        const k = clamp((at - start) / Math.min(duration, quick?.[n] ?? duration));
        if (k < 1) next[n] = mix(from[n], goal[n], 1 - (1 - k) ** 3) as S[keyof S];
      }
      now.current = next;
      paint.current();
      if (at - start < duration) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, duration]);

  return (
    <div aria-hidden data-slot="moon-engraving" className={cn("relative overflow-hidden bg-[linear-gradient(#070d1f,#16275a_78%,#0a1230)]", className)} {...props}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
