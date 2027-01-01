"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * People, standing in a row, one for each that is counted.
 *
 * The ones who are here are themselves: no two are dressed alike, and the same one always stands in the same place, so
 * the fourteenth is somebody. The ones there is room for are only where they would stand. They are drawn by sums, in
 * one canvas, and it draws only while somebody is arriving or going.
 */

export type CrowdProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How many are here. */
  here: number;
  /** How many there is room for. */
  room: number;
  /** How many marks there are to be at most. With more people than this each stands for several. */
  most?: number;
  /** People, or for anything else that is counted, letters, in piles of ten. */
  kind?: "people" | "letters";
  /** How tall somebody is, in px. Left out, it goes by how close they stand. */
  tall?: number;
  /** Room at either end, in px. */
  margin?: number;
};

type Ctx = CanvasRenderingContext2D;
const TURN = Math.PI * 2;
const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** How somebody looks, and the hair that goes with it. */
const FACES: [skin: string, hair: string[]][] = [
  ["#f4d0ae", ["#3b2a22", "#6d4427", "#a9713a", "#d9b36c", "#9a3f22", "#8f9098", "#1d1a1f"]],
  ["#e5b088", ["#1d1a1f", "#3b2a22", "#6d4427", "#8f9098", "#2a2422"]],
  ["#c68d60", ["#1d1a1f", "#2a2422", "#3b2a22", "#77787f"]],
  ["#96623f", ["#1d1a1f", "#2a2422", "#232026"]],
  ["#68442d", ["#17151a", "#232026", "#55565e"]],
];
/** What they have on, by day and in a dark theme, where the darkest would be lost. */
const TOPS = [["#2f5bff", "#4f74ff"], ["#1b2a4c", "#3c5288"], ["#b04a30", "#c4583c"], ["#2f6b4f", "#3b8362"], ["#efb93c", "#efb93c"], ["#a9c5ff", "#a9c5ff"], ["#ece4d6", "#ece4d6"], ["#7a8699", "#8f9bb0"], ["#16181d", "#4a5060"], ["#d98f7e", "#d98f7e"], ["#5b7ea8", "#6d93c0"], ["#f4f4f2", "#f4f4f2"]];
const LEGS = [["#1b2a4c", "#33477a"], ["#2b2e38", "#4a4f5e"], ["#4a6290", "#5d79ad"], ["#8c8474", "#9d9585"], ["#cdc2ad", "#cdc2ad"], ["#15171c", "#3a3f4c"], ["#5d4939", "#7a6250"]];

const HAIR = [
  // cropped, short, a bob, a bun, long, round, a cap, a scarf
  "M-5.5 -93C-5.8 -99 -3 -100.4 0 -100.4C3 -100.4 5.8 -99 5.5 -93C4.6 -96.4 2.6 -97.2 0 -97.2C-2.6 -97.2 -4.6 -96.4 -5.5 -93Z",
  "M-5.9 -91.6C-7 -99 -3.6 -101.4 0.4 -101.2C5 -101 6.8 -97.4 5.9 -91.6C5.4 -95 3.8 -96.6 1 -96.4C-2 -96.2 -4.8 -95.6 -5.9 -91.6Z",
  "M-6.4 -87C-8.6 -96 -5 -101.6 0 -101.6C5 -101.6 8.6 -96 6.4 -87L4.6 -87C5.4 -92 4.4 -95.8 1.6 -96.6C-1 -95.6 -4.6 -95 -4.7 -87Z",
  "M-5.7 -92C-6.4 -98.6 -3.4 -100.9 0 -100.9C3.4 -100.9 6.4 -98.6 5.7 -92C4.8 -95.6 3 -97 0 -97C-3 -97 -4.8 -95.6 -5.7 -92ZM-3.3 -103.2A3.3 3.3 0 1 0 3.3 -103.2A3.3 3.3 0 1 0 -3.3 -103.2Z",
  "M-6.4 -84C-8.2 -96 -5 -101.6 0 -101.6C5 -101.6 8.2 -96 6.4 -84L4.9 -84C5.6 -91 4.4 -95.6 0.6 -96.8C-3.4 -95.6 -5 -91 -4.9 -84Z",
  "M-8 -92.6C-9.2 -101 -5 -105.4 0 -105.4C5 -105.4 9.2 -101 8 -92.6C7.4 -89.4 6 -89.6 5.4 -92C4.8 -95.8 3 -96.9 0 -96.9C-3 -96.9 -4.8 -95.8 -5.4 -92C-6 -89.6 -7.4 -89.4 -8 -92.6Z",
  "M-5.8 -94.2C-6 -99.6 -3.4 -101.4 0 -101.4C3.4 -101.4 6 -99.6 5.8 -94.2L8.6 -93.6Q9 -94.9 6 -95.4L-5.8 -95.2Z",
  "M-6.4 -84.6C-8.4 -95 -5.6 -101.4 0 -101.4C5.6 -101.4 8.4 -95 6.4 -84.6C4 -82.6 -4 -82.6 -6.4 -84.6ZM0 -97.2C-3.6 -97.2 -4.5 -94 -4.5 -91.6C-4.5 -88 -2.4 -85.9 0 -85.9C2.4 -85.9 4.5 -88 4.5 -91.6C4.5 -94 3.6 -97.2 0 -97.2Z",
];
const BODY = [
  // a shirt, a jumper, a coat, a dress, a blouse over a skirt, a jacket
  "M-5 -84Q-11.6 -83 -12 -77L-9 -62L-8.4 -46L8.4 -46L9 -62L12 -77Q11.6 -83 5 -84Z",
  "M-5 -84Q-12 -83 -12.3 -77L-10 -62L-9.8 -47Q0 -44.5 9.8 -47L10 -62L12.3 -77Q12 -83 5 -84Z",
  "M-5 -84Q-12 -83 -12.3 -77L-9.8 -60L-11.4 -27L11.4 -27L9.8 -60L12.3 -77Q12 -83 5 -84Z",
  "M-4.6 -84Q-10.6 -82.6 -10.8 -77L-7.2 -62L-12.4 -31Q0 -28 12.4 -31L7.2 -62L10.8 -77Q10.6 -82.6 4.6 -84Z",
  "M-4.6 -84Q-11 -83 -11.2 -77L-8 -62L-8.2 -56L8.2 -56L8 -62L11.2 -77Q11 -83 4.6 -84Z",
  "M-5 -84Q-12 -83 -12.3 -77L-10 -62L-10.4 -42L10.4 -42L10 -62L12.3 -77Q12 -83 5 -84Z",
];
const shapes = new Map<string, Path2D>();
const shape = (d: string) => shapes.get(d) ?? shapes.set(d, new Path2D(d)).get(d)!;

/** One person, standing on y. Always the same one for the same number. With `only`, just the shape of them, in that colour. */
function figure(c: Ctx, x: number, y: number, h: number, i: number, night: number, only?: string) {
  const r = (n: number) => chance(i * 13.7 + n * 3.1 + 1);
  const pick = <T,>(list: T[], n: number) => list[Math.floor(r(n) * list.length)];
  const k = (h * (0.9 + 0.13 * r(1))) / 100;
  const [face, hairs] = pick(FACES, 3);
  const skin = only ?? face;
  const hair = only ?? pick(hairs, 4);
  const top = only ?? pick(TOPS, 5)[night];
  let legs = only ?? pick(LEGS, 6)[night];
  if (!only && legs === top) legs = LEGS[2][night];
  const kind = Math.floor(r(7) * 6);
  const style = Math.floor(r(10) * 8);
  const holds = r(13);
  const fill = (colour: string, d: string) => {
    c.fillStyle = colour;
    c.fill(shape(d), "evenodd");
  };
  const disc = (colour: string, px: number, py: number, rx: number, ry = rx) => {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(px, py, rx, ry, 0, 0, TURN);
    c.fill();
  };
  c.save();
  c.translate(x, y);
  c.scale(k * (0.94 + 0.2 * r(2)) * (r(9) > 0.5 ? 1 : -1), k);
  c.lineCap = c.lineJoin = "round";

  // legs, with the weight on one of them
  const bare = kind === 3 || kind === 4;
  for (const [hip, knee, foot] of [[-3.9, -4.3, -4.6], [3.9, 4.9, 5.6]]) {
    c.strokeStyle = bare ? skin : legs;
    c.lineWidth = bare ? 5 : 7.2;
    c.beginPath();
    c.moveTo(hip, -46);
    c.quadraticCurveTo(knee, -24, foot, -4);
    c.stroke();
    disc(only ?? (r(8) > 0.6 ? "#f4f4f2" : night ? "#565c6b" : "#15161b"), foot + (foot > 0 ? 1.1 : -0.4), -1.7, 4.3, 2.3);
  }
  if (style === 4) fill(hair, "M-6.6 -93C-8 -84 -7.6 -76 -6 -70L6 -70C7.6 -76 8 -84 6.6 -93Z");
  if (r(11) > 0.82) fill(only ?? LEGS[1][night], "M-9.6 -79Q-12.5 -79 -12.5 -75L-12 -58Q-11.6 -55.5 -9 -55.5L9 -55.5Q11.6 -55.5 12 -58L12.5 -75Q12.5 -79 9.6 -79Z");
  for (const s of [-1, 1]) {
    const up = holds > 0.74 && s > 0;
    c.strokeStyle = kind === 2 || kind === 5 || r(12) > 0.45 ? top : skin;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(s * 9.4, -77.5);
    if (up) c.bezierCurveTo(14, -66, 13, -61, 5.5, -63);
    else c.bezierCurveTo(s * 12.4, -68, s * 12.8, -60, s * 11.8, -50);
    c.stroke();
    disc(skin, up ? 4.6 : s * 11.7, up ? -63.2 : -47.6, 2.45);
  }
  if (kind === 4) fill(legs, "M-8 -57L-12 -32Q0 -29 12 -32L8 -57Z");
  fill(top, BODY[kind]);
  if (!only) {
    c.save();
    c.clip(shape(BODY[kind]));
    c.fillStyle = "rgb(12 13 30 / 0.13)";
    c.fillRect(2.6, -90, 20, 70);
    if (kind === 2 || kind === 5) {
      fill("rgb(255 255 255 / 0.9)", "M-3.6 -85L0 -72L3.6 -85Z");
      c.fillStyle = "rgb(12 13 30 / 0.34)";
      c.fillRect(-0.45, -73, 0.9, 60);
    } else if (kind === 1 && r(14) > 0.5) {
      c.fillStyle = "rgb(255 255 255 / 0.5)";
      for (let yy = -78; yy < -46; yy += 6.4) c.fillRect(-14, yy, 28, 2.2);
    } else if (kind === 3 && r(14) > 0.4) {
      c.fillStyle = "rgb(255 255 255 / 0.55)";
      for (let yy = -79, q = 0; yy < -30; yy += 5.6, q++) for (let xx = -12 + (q % 2) * 2.8; xx < 13; xx += 5.6) c.fillRect(xx, yy, 1.5, 1.5);
    }
    c.restore();
  }
  c.fillStyle = skin;
  c.fillRect(-2.5, -87.4, 5, 5.4);
  if (!only) {
    c.fillStyle = "rgb(12 13 30 / 0.15)";
    c.fillRect(-2.5, -85.6, 5, 2.2);
  }
  disc(skin, 0, -92.2, 5.3, 6.5);
  disc(skin, -5.3, -91.8, 1.1);
  disc(skin, 5.3, -91.8, 1.1);
  fill(style > 5 ? (only ?? pick(TOPS, 15)[night]) : hair, HAIR[style]);
  if (!only) {
    // what they have with them: a cup, a book, a bag, or a pair of glasses
    if (holds > 0.9) fill("#f7f7f5", "M1.8 -68.4L7 -68.4L6.3 -61.4L2.5 -61.4Z");
    else if (holds > 0.74) fill("#2f5bff", "M-2.4 -69.6L8.6 -69.6Q9.4 -69.6 9.4 -68.8L9.4 -61.4L-3 -61.4L-3 -68.8Q-3 -69.6 -2.4 -69.6Z");
    else if (holds < 0.14) {
      c.strokeStyle = "#8a6a45";
      c.lineWidth = 1;
      c.stroke(shape("M10.2 -48L10.6 -41M13.6 -48L15.4 -41"));
      fill("#e9dcc3", "M7.6 -41.4L18 -41.4L17.2 -28.4L8.4 -28.4Z");
    }
    if (r(16) > 0.78 && style !== 6) {
      c.strokeStyle = "rgb(20 20 26 / 0.8)";
      c.lineWidth = 0.7;
      c.stroke(shape("M-4.3 -92.6A1.9 1.7 0 1 0 -0.5 -92.6A1.9 1.7 0 1 0 -4.3 -92.6ZM0.5 -92.6A1.9 1.7 0 1 0 4.3 -92.6A1.9 1.7 0 1 0 0.5 -92.6Z"));
    }
  }
  c.restore();
}

/** Somebody has brought their dog, who is small and sits. */
function dog(c: Ctx, x: number, y: number, h: number, colour: string) {
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  c.fillStyle = colour;
  c.fill(shape("M-9 0C-12 -1 -12 -6 -10.6 -10C-9 -15 -5 -18 -2.6 -21C-1.4 -23 -1.6 -25 -1 -27C-3.2 -26.4 -4.6 -23 -4.4 -20.4C-7 -22 -7 -27.6 -4 -30C-1.6 -32 2 -32 4.4 -30.4C6 -29.4 7.4 -28 9.6 -27.4C10.6 -27 10.4 -25.2 9 -24.6C7.6 -24 6 -24 5 -23.4C5.4 -19 6.4 -15 6.4 -10L6.8 0L2.8 0L2.4 -7C1.4 -4.6 0.4 -2 0.4 0ZM-9.6 -2.4C-13 -1.4 -16.4 -3.4 -17 -7.4C-15 -5.6 -12.4 -5 -10.4 -6Z"));
  c.restore();
}

/** How many piles letters are put in, and how many are in each. */
const PILES = 16;
const DEEP = 10;
/** One letter in a pile of them, tied round with string. `i` counts along the piles, and up each. */
function letter(c: Ctx, x: number, y: number, wide: number, i: number, night: number, only?: string) {
  const thick = 4.4;
  const left = x - wide / 2 + (chance(i * 3.7) - 0.5) * 2.4;
  const top = y - (i % DEEP) * (thick + 0.7) - thick;
  c.beginPath();
  c.roundRect(left, top, wide, thick, 1.1);
  c.fillStyle = only ?? (night ? "#dfe5f3" : "#fff");
  c.fill();
  if (only) return;
  c.strokeStyle = night ? "rgb(10 14 30 / 0.5)" : "rgb(20 30 70 / 0.5)";
  c.lineWidth = 0.9;
  c.stroke();
  c.fillStyle = "#2f5bff";
  c.fillRect(x - 1.5, top - 0.7, 3, thick + 1.4);
}

/** A row of them. Give it a size; it fills it. */
export function Crowd({ here, room, most = 72, kind = "people", margin = 20, tall, className, ...props }: CrowdProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const want = useRef({ here, room, most, kind, margin, tall });
  const wake = useRef<(jump?: boolean) => void>(() => {});
  want.current = { here, room, most, kind, margin, tall };

  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    /** How much of each of them is here, 0 to 1. */
    let present: number[] = [];
    let frame = 0;
    let last = 0;
    const count = () => (want.current.kind === "letters" ? PILES * DEEP : Math.min(want.current.most, want.current.room));
    const target = () => Math.round((want.current.here / want.current.room) * count() + 1e-6);
    const paint = () => {
      const { kind, margin } = want.current;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (!w || !h) return;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) [el.width, el.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const look = getComputedStyle(el);
      const faint = look.color;
      const night = Number(look.getPropertyValue("--moon-crowd-night")) ? 1 : 0;
      const n = count();
      if (kind === "letters") {
        const step = (w - margin * 2) / PILES;
        const wide = Math.min(step * 0.78, 46);
        for (let i = 0; i < n; i++) {
          const p = present[i] ?? 0;
          const x = margin + step * (Math.floor(i / DEEP) + 0.5);
          c.globalAlpha = 1 - p;
          if (p < 1) letter(c, x, h - 2, wide, i, night, faint);
          c.globalAlpha = p;
          // each comes down on to the one under it
          if (p > 0) letter(c, x, h - 2 - (1 - p) * 9, wide, i, night);
        }
        c.globalAlpha = 1;
        return;
      }
      const step = (w - margin * 2) / n;
      const tall = Math.min(h - 12, want.current.tall ?? Math.max(56, Math.min(92, step * 5.8)));
      const deep = step < 24;
      for (const back of deep ? [1, 0] : [0])
        for (let i = 0; i < n; i++) {
          if (deep && i % 2 !== back) continue;
          const p = present[i] ?? 0;
          const x = margin + step * (i + 0.5);
          const y = h - 1 - (back ? 6 : 0);
          const size = tall * (back ? 0.96 : 1);
          if (p < 1) {
            c.globalAlpha = (1 - p) * (back ? 0.72 : 1);
            figure(c, x, y, size, i + 3, night, faint);
          }
          if (p > 0) {
            c.globalAlpha = Math.min(1, p * 1.6);
            // they come in with a step, and stand
            figure(c, x, y - Math.sin(Math.PI * p) * 5, size, i + 3, night);
          }
          c.globalAlpha = 1;
        }
      if (n > 9 && step < 60) {
        const p = present[8] ?? 0;
        const x = margin + step * 9.2;
        if (p < 1) dog(c, x, h, tall, faint);
        c.globalAlpha = p;
        if (p > 0) dog(c, x, h, tall, night ? "#e6dccb" : "#3a3230");
        c.globalAlpha = 1;
      }
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const move = (at: number) => {
      const dt = Math.min(40, at - last);
      last = at;
      const to = target();
      const behind = present.reduce((n, p, i) => n + Math.abs((i < to ? 1 : 0) - p), 0);
      // one after another; and when there are many of them to come, closer together
      const pace = dt / (behind > 8 ? 130 : 300);
      const gate = behind > 8 ? 0.04 : 0.16;
      let moving = false;
      present = present.map((p, i) => {
        const goal = i < to ? 1 : 0;
        if (p === goal) return p;
        moving = true;
        const before = goal ? (present[i - 1] ?? 1) : (present[i + 1] ?? 0);
        if (goal ? before < gate : before > 1 - gate) return p;
        return goal ? Math.min(1, p + pace) : Math.max(0, p - pace);
      });
      paint();
      frame = moving ? requestAnimationFrame(move) : 0;
    };
    wake.current = (jump) => {
      if (jump || still.matches || present.length !== count()) {
        cancelAnimationFrame(frame);
        frame = 0;
        present = Array.from({ length: count() }, (_, i) => (i < target() ? 1 : 0));
        return paint();
      }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(move);
    };
    const size = new ResizeObserver(() => (frame ? paint() : wake.current(true)));
    size.observe(el);
    const theme = new MutationObserver(paint);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      theme.disconnect();
      el.width = el.height = 0;
    };
  }, []);
  useEffect(() => wake.current(), [here, room, most, kind, margin, tall]);

  return (
    <div aria-hidden data-slot="moon-crowd" className={cn("moon-crowd relative", className)} {...props}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
