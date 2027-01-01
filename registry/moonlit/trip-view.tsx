"use client";

import { useMemo, useRef } from "react";
import { chance, clamp, Engraving, grounds, mix, pale, rule, smooth, waver, WARM } from "./engrave";

/*
 * A journey, engraved.
 *
 * The day goes from left to right, and so do you. The sky over each part of the way is the sky there will be at that
 * hour: the sun where it is highest, the last of the light on the edge of the land, and then the stars. Everything
 * stands where it gets in, with its nose on the minute, and what it ran on lies behind it back to where it left. A
 * platform is exactly as long as the wait on it.
 */

export type TripMode = "train" | "boat" | "bus" | "plane" | "car" | "walk";
export type TripRide = {
  by: TripMode;
  /** In hours from the midnight before, so that 25 is one in the morning after. */
  leaves: number;
  arrives: number;
  /** When it was meant to go and to get in, which is another one if this was missed. */
  plan: [leaves: number, arrives: number];
  missed?: boolean;
  /** How much of it is lateness, in hours. */
  late?: number;
  /** There is hardly time to change on to it. */
  tight?: boolean;
  /** What to call the wait for it, when that isn’t a number of minutes. */
  wait?: string;
  from: string;
  to: string;
};
export type TripViewProps = Omit<React.ComponentProps<"div">, "children"> & {
  rides: TripRide[];
  /** The hours at the two ends of the picture. */
  from: number;
  to: number;
  sun: { rises: number; sets: number };
  /** 0 is new, 0.5 is full, 1 is new again. */
  moon?: number;
  /** The hours that are written along the foot of it. */
  hours?: { at: number; text: string }[];
  /** Writes how long there is to change in. */
  lasting?: (minutes: number) => string;
  /** How much of the top left corner to keep quiet, because there are words on it. */
  words?: [width: number, height: number];
  /** Draws everything larger or smaller than it would be in a picture this size. */
  scale?: number;
  duration?: number;
};

type Ctx = CanvasRenderingContext2D;
type Now = Record<string, number>;
const TURN = Math.PI * 2;
const BLUE = "#2f5bff";
const HARE = "M16 118C8 116 6 106 12 102C10 101 9 97 13 95C17 76 28 63 43 57C50 54 54 49 55 43C52 36 55 28 63 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79C71 92 72 102 74 109C80 109 87 112 88 118ZM60 29C51 20 45 3 48 -14C57 -9 66 9 66 26C65 29 62 30 60 29Z";
/** How long each is when it is drawn at its own size, and how much of that it can lose. */
const LONG: Record<TripMode, number> = { train: 96, boat: 132, bus: 30, plane: 78, car: 26, walk: 9 };

const box = (c: Ctx, x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h);
const dot = (c: Ctx, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, TURN);
  c.fill();
};

/* ------------------------------------------------------------------ the light */

/** How light it is, 0 to 1. */
function light(hour: number, { rises, sets }: { rises: number; sets: number }) {
  const h = ((hour % 24) + 24) % 24;
  return smooth(rises - 1.1, rises + 1.9, h) * (1 - smooth(sets - 2.9, sets + 1.9, h));
}
/** What the last of the sun does to the top of the sky, the foot of it, far things, near things and silhouettes. */
const DUSK = [[38, 66, 158], [250, 168, 162], [78, 98, 186], [44, 66, 152], [17, 28, 76]];
function shades(hour: number, sun: { rises: number; sets: number }) {
  const h = ((hour % 24) + 24) % 24;
  const t = light(h, sun);
  const low = 0.92 * Math.exp(-(((h - sun.sets - 0.1) / 1.15) ** 2)) + 0.5 * Math.exp(-(((h - sun.rises) / 0.8) ** 2));
  return grounds(t).map((g, i) => (g.match(/\d+/g) ?? []).map((v, j) => Math.round(mix(Number(v) * (i ? 1 : 0.88), DUSK[i][j], low * (i ? 1 : 0.5)))));
}

/** Rules inside a shape: how an engraver makes a wall pale in the light, and dark without it. */
function tone(c: Ctx, x: number, y: number, w: number, h: number, lit: number, k: number, gap: number) {
  c.fillStyle = pale(1);
  for (let yy = y + gap * 0.5, i = 0; yy < y + h; yy += gap, i++) {
    const t = clamp(lit * (0.94 + 0.12 * chance(k + i))) * gap * 1.03;
    if (t > 0.18) box(c, x, yy - t / 2, w, t);
  }
}

/* ------------------------------------------------------------------ what you go by. Each has its nose at x */

function train(c: Ctx, x: number, y: number, L: number, u: number, t: number, dark: string) {
  const H = 19 * u;
  const n = Math.max(1, Math.round(L / (36 * u)));
  const car = L / n;
  const top = y - 4.6 * u - H;
  const left = x - L;
  const nose = Math.min(15 * u, L * 0.4);
  const line = (p: Path2D) => {
    p.moveTo(left + 3 * u, top);
    p.lineTo(x - nose, top);
    p.bezierCurveTo(x - nose * 0.46, top, x - u, top + H * 0.5, x, top + H * 0.82);
  };
  const body = new Path2D();
  line(body);
  body.quadraticCurveTo(x + 0.4 * u, top + H, x - 3 * u, top + H);
  body.lineTo(left + 1.5 * u, top + H);
  body.quadraticCurveTo(left, top + H, left, top + H - 2 * u);
  body.lineTo(left, top + 3 * u);
  body.quadraticCurveTo(left, top, left + 3 * u, top);
  c.fillStyle = dark;
  for (let i = 0; i < n; i++) for (const p of [0.17, 0.3, 0.7, 0.83]) dot(c, left + car * (i + p), y - 2.6 * u, 2.5 * u);
  box(c, left + 4 * u, y - 5.6 * u, Math.max(1, L - 12 * u), 2.4 * u);
  c.fill(body);
  c.save();
  c.clip(body);
  tone(c, left, top, L + 2, H, mix(0.1, 0.97, t), 3, 1.9 * u);
  // the glass, and who is behind it
  const gy = top + 4.4 * u;
  const gh = 6.6 * u;
  c.fillStyle = dark;
  box(c, left, gy - 0.9 * u, L - 3 * u, gh + 1.8 * u);
  for (let i = 0; i < n; i++) {
    const a = left + car * i;
    const k = Math.max(1, Math.floor((car - (i === n - 1 ? 20 : 11) * u) / (6.2 * u)));
    for (let j = 0; j < k; j++) {
      const wx = a + 6.4 * u + j * 6.2 * u;
      c.globalAlpha = t > 0.5 || chance(i * 9 + j + 4) > 0.2 ? 1 : 0.5;
      c.fillStyle = t > 0.5 ? pale(0.3 + 0.35 * chance(i * 7 + j)) : WARM;
      box(c, wx, gy, 4.7 * u, gh);
      c.globalAlpha = 1;
      if (chance(i * 11 + j * 3 + 2) > 0.52) {
        c.fillStyle = dark;
        dot(c, wx + 2.3 * u, gy + 3.5 * u, 1.05 * u);
        c.beginPath();
        c.ellipse(wx + 2.3 * u, gy + gh, 1.9 * u, 2.3 * u, 0, Math.PI, 0);
        c.fill();
      }
    }
    c.fillStyle = dark;
    box(c, a + 2.2 * u, top + 3.2 * u, 0.8 * u, H - 3.8 * u);
    box(c, a + 4.9 * u, top + 3.2 * u, 0.5 * u, H - 3.8 * u);
    if (i) box(c, a - 0.9 * u, top - 1, 1.5 * u, H + 2);
  }
  // where the driver sits
  c.beginPath();
  c.moveTo(x - nose + 1.5 * u, gy - 0.9 * u);
  c.lineTo(x - nose + 5.4 * u, gy - 0.9 * u);
  c.quadraticCurveTo(x - 5 * u, gy + 2 * u, x - 3.6 * u, gy + gh - 0.5 * u);
  c.lineTo(x - nose + 1.5 * u, gy + gh + 0.6 * u);
  c.fill();
  c.fillStyle = BLUE;
  box(c, left, top + H - 4.9 * u, L, 1.7 * u);
  c.restore();
  // the light along its roof, and the arm that reaches for the wire
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, 1.05 * u);
  const roof = new Path2D();
  line(roof);
  c.stroke(roof);
  c.lineWidth = Math.max(0.7, 0.8 * u);
  c.beginPath();
  const px = left + L * 0.34;
  c.moveTo(px, top);
  c.lineTo(px + 5 * u, top - 3.6 * u);
  c.lineTo(px + 0.6 * u, top - 7 * u);
  c.moveTo(px - 2 * u, top - 7.2 * u);
  c.lineTo(px + 3.4 * u, top - 7.2 * u);
  c.stroke();
  c.fillStyle = t < 0.55 ? WARM : pale(1);
  dot(c, x - 2.4 * u, top + H - 3.1 * u, 1.05 * u);
}

function boat(c: Ctx, x: number, y: number, L: number, u: number, t: number, dark: string) {
  const left = x - L;
  const deck = y - 10 * u;
  const s = (v: number) => left + L * v;
  const bow = (p: Path2D) => {
    p.moveTo(left + u, deck);
    p.lineTo(x - 2 * u, deck - 2.4 * u);
    p.quadraticCurveTo(x - 6 * u, y - 3 * u, x - 12 * u, y + 3.2 * u);
  };
  const decks = [[0.06, 0.88, 7.4], [0.11, 0.8, 6.4], [0.5, 0.74, 5.8]];
  const roof = deck - 13.8 * u;
  // the funnel and the mast stand behind
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(s(0.24), roof + 1);
  c.lineTo(s(0.265), roof - 11 * u);
  c.lineTo(s(0.265) + 10 * u, roof - 11 * u);
  c.lineTo(s(0.24) + 13 * u, roof + 1);
  c.fill();
  c.fillStyle = pale(0.95);
  box(c, s(0.265) - 0.8 * u, roof - 8.2 * u, 11.2 * u, 3.6 * u);
  c.fillStyle = BLUE;
  box(c, s(0.265) - 0.5 * u, roof - 7.4 * u, 10.6 * u, 2 * u);
  c.strokeStyle = pale(0.72);
  c.lineWidth = Math.max(0.7, 0.9 * u);
  c.beginPath();
  c.moveTo(s(0.62), roof - 5 * u);
  c.lineTo(s(0.62), roof - 17 * u);
  c.moveTo(s(0.62) - 3.4 * u, roof - 12.6 * u);
  c.lineTo(s(0.62) + 3.4 * u, roof - 12.6 * u);
  c.moveTo(s(0.3), roof - 11 * u);
  c.lineTo(s(0.62), roof - 16 * u);
  c.lineTo(x - 8 * u, deck - 2 * u);
  c.stroke();
  let yy = deck;
  decks.forEach(([from, to, h], i) => {
    const [a, b] = [s(from), s(to)];
    yy -= h * u;
    c.fillStyle = dark;
    box(c, a, yy, b - a, h * u);
    c.save();
    c.beginPath();
    c.rect(a, yy, b - a, h * u);
    c.clip();
    tone(c, a, yy, b - a, h * u, mix(0.12, 0.97, t), 20 + i * 5, 1.9 * u);
    const ww = (i === 2 ? 3.8 : 3.1) * u;
    for (let wx = a + 2.6 * u, j = 0; wx < b - ww - 1.6 * u; wx += (i === 2 ? 4.8 : 5) * u, j++) {
      c.fillStyle = dark;
      box(c, wx - 0.5 * u, yy + 1.7 * u, ww + u, 3.6 * u);
      if (t > 0.5) c.fillStyle = pale(0.28);
      else if (chance(i * 31 + j) > 0.22) c.fillStyle = WARM;
      box(c, wx, yy + 2.1 * u, ww, 2.8 * u);
    }
    c.restore();
    c.fillStyle = pale(0.95);
    box(c, a - u, yy - 0.7 * u, b - a + 2 * u, 1.1 * u);
  });
  // the small boats it hopes not to need
  for (const v of [0.17, 0.33, 0.44]) {
    c.beginPath();
    c.ellipse(s(v), deck - 8.2 * u, 4.4 * u, 1.7 * u, 0, 0, Math.PI);
    c.fill();
  }
  const hull = new Path2D();
  bow(hull);
  hull.lineTo(left + 5 * u, y + 3.2 * u);
  hull.quadraticCurveTo(left + 1.5 * u, y - 2 * u, left + u, deck);
  c.fillStyle = dark;
  c.fill(hull);
  c.save();
  c.clip(hull);
  tone(c, left, deck - 3 * u, L, 4.6 * u, mix(0.3, 0.95, t), 41, 1.9 * u);
  c.fillStyle = BLUE;
  box(c, left, deck + 2.5 * u, L, 1.6 * u);
  c.fillStyle = t > 0.5 ? pale(0.5) : WARM;
  for (let wx = left + 12 * u; wx < x - 22 * u; wx += 7 * u) dot(c, wx, deck + 7 * u, 0.95 * u);
  c.restore();
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, 1.1 * u);
  const edge = new Path2D();
  bow(edge);
  c.stroke(edge);
  c.lineWidth = Math.max(0.6, 0.6 * u);
  c.beginPath();
  for (let wx = s(0.88) + 2 * u; wx < x - 3 * u; wx += 3.2 * u) {
    c.moveTo(wx, deck - 1.6 * u);
    c.lineTo(wx, deck - 5 * u);
  }
  c.moveTo(s(0.88), deck - 5 * u);
  c.lineTo(x - 2.4 * u, deck - 5.8 * u);
  c.stroke();
}

function wheels(c: Ctx, at: number[], y: number, r: number, dark: string) {
  for (const x of at) {
    c.fillStyle = dark;
    dot(c, x, y - r, r);
    c.fillStyle = pale(0.8);
    dot(c, x, y - r, r * 0.36);
  }
}

function bus(c: Ctx, x: number, y: number, L: number, u: number, t: number, dark: string) {
  const H = 15 * u;
  const top = y - 2.6 * u - H;
  const left = x - L;
  const body = new Path2D();
  body.roundRect(left, top, L, H, [2.4 * u, 3.4 * u, 1.4 * u, 1.6 * u]);
  c.fillStyle = dark;
  c.fill(body);
  c.save();
  c.clip(body);
  tone(c, left, top, L, H, mix(0.12, 0.97, t), 61, 1.9 * u);
  c.fillStyle = dark;
  box(c, left + 1.6 * u, top + 2.6 * u, L - 2.4 * u, 6.2 * u);
  c.fillStyle = t > 0.5 ? pale(0.34) : WARM;
  const k = Math.max(2, Math.floor((L - 3 * u) / (5.6 * u)));
  for (let j = 0; j < k; j++) box(c, left + 2.4 * u + j * ((L - 3.6 * u) / k), top + 3.4 * u, (L - 3.6 * u) / k - 0.9 * u, 4.8 * u);
  c.fillStyle = BLUE;
  box(c, left, top + H - 4.4 * u, L, 1.5 * u);
  c.restore();
  wheels(c, [left + L * 0.22, left + L * 0.78], y, 2.9 * u, dark);
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, u);
  c.beginPath();
  c.moveTo(left + 2.4 * u, top);
  c.lineTo(x - 3.4 * u, top);
  c.quadraticCurveTo(x, top, x, top + 3.4 * u);
  c.lineTo(x, top + H - 3 * u);
  c.stroke();
  c.fillStyle = t < 0.55 ? WARM : pale(1);
  box(c, x - 1.5 * u, top + H - 4 * u, 1.6 * u, 2 * u);
}

function car(c: Ctx, x: number, y: number, L: number, u: number, t: number, dark: string) {
  const k = L / 26;
  const [X, Y] = [(v: number) => x - L + v * k, (v: number) => y - v * u];
  const body = new Path2D();
  body.moveTo(X(1), Y(3));
  body.lineTo(X(0.8), Y(7));
  body.quadraticCurveTo(X(2.6), Y(8.6), X(6.6), Y(8.9));
  body.lineTo(X(10), Y(13.2));
  body.quadraticCurveTo(X(11), Y(14.2), X(12.8), Y(14.2));
  body.lineTo(X(17), Y(14.2));
  body.quadraticCurveTo(X(19), Y(14.2), X(20), Y(12.6));
  body.lineTo(X(22), Y(8.9));
  body.quadraticCurveTo(X(26), Y(8.4), X(26), Y(6));
  body.lineTo(X(25.6), Y(3));
  body.closePath();
  c.fillStyle = dark;
  c.fill(body);
  c.save();
  c.clip(body);
  tone(c, x - L, Y(15), L, 13 * u, mix(0.12, 0.97, t), 71, 1.9 * u);
  c.restore();
  c.fillStyle = dark;
  for (const g of [[8.6, 10.9, 14.2], [15.1, 19.4, 20.8]]) {
    c.beginPath();
    c.moveTo(X(g[0]), Y(9.2));
    c.lineTo(X(g[0] === 8.6 ? 11.2 : 15.1), Y(12.9));
    c.lineTo(X(g[1] === 19.4 ? 18.2 : 14.2), Y(12.9));
    c.lineTo(X(g[2]), Y(9.2));
    c.fill();
  }
  wheels(c, [X(6.4), X(20)], y, 2.7 * u, dark);
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, u);
  c.stroke(body);
  c.fillStyle = t < 0.55 ? WARM : pale(1);
  dot(c, X(25), Y(6.4), 1.1 * u);
}

function plane(c: Ctx, x: number, y: number, L: number, u: number, t: number, dark: string) {
  const k = L / 78;
  const p = (a: number, b: number): [number, number] => [x - a * k, y + b * u];
  const body = new Path2D();
  body.moveTo(...p(0, 0));
  body.bezierCurveTo(...p(3, -5), ...p(12, -6.4), ...p(22, -6.4));
  body.lineTo(...p(64, -6.4));
  body.lineTo(...p(72, -19));
  body.lineTo(...p(79, -19));
  body.lineTo(...p(75, -3.4));
  body.bezierCurveTo(...p(62, 2.6), ...p(48, 4.4), ...p(36, 4.4));
  body.lineTo(...p(13, 4.4));
  body.bezierCurveTo(...p(5, 4.4), ...p(0.6, 2.6), ...p(0, 0));
  c.fillStyle = dark;
  c.fill(body);
  c.save();
  c.clip(body);
  tone(c, x - L - 2, y - 20 * u, L + 4, 26 * u, mix(0.12, 0.97, t), 81, 1.9 * u);
  c.fillStyle = BLUE;
  box(c, x - 80 * k, y - 20 * u, 17 * k, 10 * u);
  c.restore();
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, u);
  c.stroke(body);
  for (let i = 0; i < 11; i++) {
    c.fillStyle = t > 0.5 ? dark : WARM;
    dot(c, x - (16 + i * 4.4) * k, y - 2.6 * u, 0.95 * u);
  }
  c.fillStyle = dark;
  c.strokeStyle = pale(0.9);
  c.beginPath();
  c.moveTo(...p(30, 1.6));
  c.lineTo(...p(52, 13));
  c.lineTo(...p(59, 13));
  c.lineTo(...p(47, 1.6));
  c.closePath();
  c.fill();
  c.stroke();
}

/** You, with a bag: waiting, or on your way. */
function you(c: Ctx, x: number, y: number, u: number, dark: string, walking = false) {
  c.fillStyle = dark;
  c.strokeStyle = pale(0.9);
  c.lineWidth = Math.max(0.7, 0.8 * u);
  dot(c, x, y - 12.4 * u, 1.95 * u);
  const s = walking ? 2.6 : 0.5;
  c.beginPath();
  c.moveTo(x - 2.1 * u, y - 9.8 * u);
  c.quadraticCurveTo(x, y - 10.9 * u, x + 2.1 * u, y - 9.8 * u);
  c.lineTo(x + 2.3 * u, y - 4.7 * u);
  c.lineTo(x + (1 + s) * u, y);
  c.lineTo(x + (s - 0.2) * u, y);
  c.lineTo(x, y - 4 * u);
  c.lineTo(x - s * u, y);
  c.lineTo(x - (1.2 + s) * u, y);
  c.lineTo(x - 2.3 * u, y - 4.7 * u);
  c.fill();
  c.beginPath();
  c.roundRect(x - 4.7 * u, y - 9.5 * u, 2.9 * u, 4.5 * u, u);
  c.fill();
  c.beginPath();
  c.moveTo(x + 2.1 * u, y - 9.5 * u);
  c.lineTo(x + 2.4 * u, y - 4.7 * u);
  c.moveTo(x + 1.5 * u, y - 13.6 * u);
  c.arc(x, y - 12.4 * u, 2.1 * u, -0.9, 0.9);
  c.stroke();
}

function house(c: Ctx, x: number, y: number, u: number, t: number, dark: string, lamp: number, gap = 2) {
  const W = 13 * u;
  const top = y - 15 * u;
  c.fillStyle = dark;
  box(c, x - W, top - u, W * 2, 16.4 * u);
  const roof = new Path2D();
  roof.moveTo(x - W - 3 * u, top);
  roof.lineTo(x - W * 0.2, top - 11 * u);
  roof.lineTo(x + W + 3 * u, top);
  c.fill(roof);
  box(c, x + 4 * u, top - 12 * u, 3.4 * u, 9 * u);
  tone(c, x - W, top, W * 2, 14.6 * u, mix(0.16, 0.9, t), 90, gap * u);
  c.strokeStyle = pale(0.95);
  c.lineWidth = Math.max(0.9, 1.1 * u);
  c.stroke(roof);
  for (const wx of [-9, 0.8]) {
    c.fillStyle = dark;
    box(c, x + (wx - 0.7) * u, top + 3.3 * u, 7.4 * u, 7.6 * u);
    c.fillStyle = lamp > 0.3 ? WARM : pale(0.5);
    box(c, x + wx * u, top + 4 * u, 6 * u, 6.2 * u);
    c.fillStyle = dark;
    box(c, x + (wx + 2.6) * u, top + 4 * u, 0.8 * u, 6.2 * u);
  }
  // and smoke, which goes the way the day does
  c.fillStyle = pale(0.9);
  for (let i = 0; i < 3; i++) for (let q = 0; q < 1; q += 0.08) box(c, x + 5.6 * u + Math.sin(q * 5 + i) * (1 + q * 4) * u + q * 9 * u + i * 1.4 * u, top - 13 * u - q * 19 * u, 0.8 * u * (1 - q) + 0.3, 1.6 * u);
}

const DRAW: Record<Exclude<TripMode, "walk">, typeof train> = { train, boat, bus, car, plane };

/* ------------------------------------------------------------------ all of it */

type Still = Pick<TripViewProps, "from" | "to" | "sun" | "moon" | "hours" | "lasting" | "words" | "scale"> & { rides: Pick<TripRide, "by" | "from" | "to" | "wait">[] };
type Kept = { key: string; sky: HTMLCanvasElement; /** The same with no lines on it, for words to stand on. */ bare: HTMLCanvasElement; cols: number[][][] };

/** The sky doesn't change when a train is late, so it is drawn once for a size and kept. */
function skyOf(w: number, h: number, dpr: number, y0: number, u: number, o: Still, was: Kept | null): Kept {
  const key = [w, h, dpr, o.from, o.to, o.sun.rises, o.sun.sets, o.moon, o.words, u].join();
  if (was?.key === key) return was;
  const sky = was?.sky ?? document.createElement("canvas");
  [sky.width, sky.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  const c = sky.getContext("2d")!;
  c.scale(dpr, dpr);
  const span = o.to - o.from;
  const at = (x: number) => o.from + (x / w) * span;
  const X = (v: number) => ((v - o.from) / span) * w;
  const gap = clamp(3.9 * u, 3, 4.7);
  const cols = Array.from({ length: 97 }, (_, i) => shades(o.from + (span * i) / 96, o.sun));
  for (let x = 0; x < w; x += 2) {
    const [top, low] = shades(at(x + 1), o.sun);
    const g = c.createLinearGradient(0, 0, 0, y0);
    g.addColorStop(0, `rgb(${top})`);
    g.addColorStop(0.5, `rgb(${top.map((v, i) => Math.round(mix(v, low[i], 0.3)))})`);
    g.addColorStop(1, `rgb(${low})`);
    c.fillStyle = g;
    c.fillRect(x, 0, 2.6, h);
  }
  const bare = was?.bare ?? document.createElement("canvas");
  [bare.width, bare.height] = [sky.width, sky.height];
  bare.getContext("2d")!.drawImage(sky, 0, 0);
  const T = (x: number) => light(at(x), o.sun);
  for (let i = 0; i < Math.min(190, w / 5); i++) {
    const [x, y] = [chance(i) * w, chance(i + 90) * y0 * 0.82];
    const a = (0.35 + chance(i + 270) * 0.6) * (1 - smooth(0.02, 0.34, T(x)));
    if (a < 0.05) continue;
    c.fillStyle = pale(a);
    dot(c, x, y, (0.45 + chance(i + 180) * 0.7) * Math.max(0.8, u));
  }
  // a sun for every day there is in it, where it stands highest if that is in the picture, and a moon for every night
  const lights: { x: number; y: number; r: number; moon?: boolean }[] = [];
  for (let d = Math.floor(o.from / 24) * 24; d < o.to; d += 24) {
    const long = o.sun.sets - o.sun.rises;
    const at = clamp(d + o.sun.rises + long / 2, Math.min(o.from + span * 0.16, d + o.sun.sets - 1.2), o.to - span * 0.12);
    const high = Math.sin(((at - d - o.sun.rises) / long) * Math.PI);
    if (high > 0.2) {
      const r = 18.5 * u;
      const y = mix(y0 - 8 * u, h * 0.25, high);
      lights.push({ x: X(at), y: o.words && X(at) < o.words[0] + r ? Math.max(y, o.words[1] - 8 + r) : y, r });
    }
    const [a, b] = [Math.max(o.from, d + o.sun.sets + 1.3), Math.min(o.to, d + 24 + o.sun.rises - 1)];
    if (X(b) - X(a) > 62 * u) lights.push({ x: (X(a) + X(b)) / 2, y: h * 0.24, r: 16.5 * u, moon: true });
  }
  const clouds = [[0.345, 0.43, 40], [0.455, 0.2, 62], [0.49, 0.5, 32]].map(([x, y, r]) => ({ x: x * w, y: y * h, r: r * u }));
  c.save();
  for (const d of lights) {
    c.beginPath();
    c.rect(-9, -9, w + 18, h + 18);
    c.arc(d.x, d.y, d.r + 3.2, 0, TURN);
    c.clip("evenodd");
  }
  c.fillStyle = pale(1);
  for (let y = gap, k = 0; y < y0 + 2; y += gap, k++)
    rule(
      c,
      () => y,
      (x, yy) => {
        const t = T(x);
        let l = t * 0.27 * smooth(y0 * 0.14, y0 * 0.95, yy) + 0.02;
        for (const d of lights) l += Math.exp(-Math.max(0, Math.hypot(x - d.x, yy - d.y) - d.r) / (d.r * (d.moon ? 0.62 : 1.2))) * (d.moon ? 0.74 : 0.82 * t);
        for (const p of clouds) l += 0.86 * t * smooth(0.52, 0.78, Math.exp(-(((x - p.x) / p.r) ** 2) - ((yy - p.y + Math.cos((x - p.x) / (p.r * 0.34)) * p.r * 0.045) / (p.r * 0.17)) ** 2));
        // behind the words the lines thin out
        if (o.words) l *= mix(0.04, 1, smooth(0.86, 1.2, ((x / o.words[0]) ** 4 + (yy / o.words[1]) ** 4) ** 0.25));
        return l;
      },
      k,
      { from: -4, to: w + 4, gap },
    );
  c.restore();
  const phase = o.moon ?? 0.5;
  const turn = Math.cos(phase * TURN);
  for (const d of lights) {
    if (!d.moon) {
      c.fillStyle = WARM;
      dot(c, d.x, d.y, d.r);
      continue;
    }
    c.save();
    c.beginPath();
    c.arc(d.x, d.y, d.r, 0, TURN);
    c.clip();
    c.fillStyle = pale(1);
    for (let y = d.y - d.r + gap * 0.5, k = 0; y < d.y + d.r; y += gap * 0.76, k++) {
      const half = Math.sqrt(Math.max(0, 1 - ((y - d.y) / d.r) ** 2));
      rule(c, () => y, (x) => { const px = (x - d.x) / d.r; return Math.max(0.07, clamp(((phase < 0.5 ? px - turn * half : -px - turn * half) + 0.18) / 0.26)); }, k, { from: d.x - d.r - 3, to: d.x + d.r + 3, gap: gap * 0.76, full: 0.5, step: 1.4 });
    }
    c.restore();
    c.strokeStyle = pale(0.5);
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(d.x, d.y, d.r + 0.4, 0, TURN);
    c.stroke();
  }
  return { key, sky, bare, cols };
}

function journey(c: Ctx, w: number, h: number, now: Now, o: Still, keep: React.RefObject<Kept | null>) {
  const u = clamp(Math.min(w / 740, h / 232), 0.5, 1.7) * (o.scale ?? 1);
  const span = o.to - o.from;
  const X = (v: number) => ((v - o.from) / span) * w;
  const T = (x: number) => light(o.from + (x / w) * span, o.sun);
  const gap = clamp(3.9 * u, 3, 4.7);
  const y0 = Math.round(h * 0.76);
  const kept = (keep.current = skyOf(w, h, c.getTransform().a, y0, u, o, keep.current));
  const hue = (x: number, i: number) => `rgb(${kept.cols[Math.round(clamp(x / w) * 96)][i]})`;
  const across = (i: number) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    for (let k = 0; k <= 96; k += 4) g.addColorStop(k / 96, `rgb(${kept.cols[k][i]})`);
    return g;
  };
  const legs = o.rides.map((r, i) => ({ ...r, a: now[`a${i}`], b: now[`b${i}`], p: now[`p${i}`], q: now[`q${i}`], gone: now[`g${i}`], late: now[`l${i}`] }));

  /* the words are worked out first, so that the lines can stop on either side of them */
  const family = getComputedStyle(c.canvas).fontFamily;
  const size = clamp(11.4 * u, 11, 13);
  const first = X(legs[0].a) - 24 * u;
  const end = X(legs[legs.length - 1].b) + 27 * u;
  const top = y0 - 3.4 * u;
  c.textAlign = "center";
  const set = (list: { x: number; text: string; warm?: boolean }[], y: number, weight: number, px: number, space: number) => {
    c.font = `${weight} ${px}px ${family}`;
    const all = list.filter((n) => n.x > -4 && n.x < w + 4).map((n) => {
      const half = c.measureText(n.text).width / 2;
      return { ...n, y, half, font: c.font, x: clamp(n.x, half + 10, w - half - 10) };
    });
    // one that would touch the last is left out, and so is one that would touch where you are going
    let edge = -99;
    return all.filter((n, i) => {
      const next = all[i + 1];
      if (n.x - n.half < edge + space || (i === all.length - 2 && n.x + n.half > next.x - next.half - space)) return false;
      edge = n.x + n.half;
      return true;
    });
  };
  const gaps = legs.slice(1).map((l, i) => ({ a: X(legs[i].b), b: X(l.a), minutes: Math.round((l.a - legs[i].b) * 60), warm: now[`t${i + 1}`] > 0.5, wait: l.wait }));
  const waits = set(gaps.filter((g) => g.b - g.a > 1.5 && (g.wait || (g.b < w + 2 && o.lasting))).map((g) => ({ x: (g.a + Math.min(g.b, w)) / 2, text: g.wait ?? o.lasting!(g.minutes), warm: g.warm })), top - 36 * u, 580, size, 5);
  const names = set([{ x: first, text: legs[0].from }, ...gaps.map((g, i) => ({ x: (Math.max(g.a, 0) + Math.min(g.b, w)) / 2, text: legs[i + 1].from })), { x: end, text: legs[legs.length - 1].to }], Math.min(h - 24, y0 + 25 * u), 560, size, 9);
  const hours = set((o.hours ?? []).map((n) => ({ x: X(n.at), text: n.text })), h - 9, 480, Math.max(10.5, size - 1), 14);
  const quiet = [...names, ...hours];
  const under = (x: number, y: number) => quiet.some((n) => Math.abs(x - n.x) < n.half + 6 && y > n.y - size && y < n.y + 4.5);

  c.drawImage(kept.sky, 0, 0, w, h);
  const dpr = c.getTransform().a;
  for (const n of waits) {
    const [x, y, ww, hh] = [n.x - n.half - 5, n.y - size - 1, n.half * 2 + 10, size + 7];
    c.drawImage(kept.bare, x * dpr, y * dpr, ww * dpr, hh * dpr, x, y, ww, hh);
  }

  /* the lie of the land: water for as long as there is a boat to cross it, and hills where there isn't */
  const seas = legs.filter((l) => l.by === "boat").map((l) => [X(Math.min(l.p, l.a)), X(l.b)]);
  const wet = (x: number) => seas.reduce((m, [a, b]) => Math.max(m, smooth(a - 3 * u, a + 9 * u, x) * (1 - smooth(b - 12 * u, b + 6 * u, x))), 0);
  const went = legs.filter((l) => l.gone > 0.02 && l.by !== "boat" && l.by !== "plane" && l.by !== "walk").map((l) => ({ a: X(l.p), b: X(l.q), up: 32 * u * l.gone }));
  const bank = (x: number) => went.reduce((m, g) => Math.max(m, g.up * smooth(g.a - 34 * u, g.a + 10 * u, x) * (1 - smooth(g.b + 6 * u, g.b + 44 * u, x))), 0) * (1 - wet(x));
  const hills = (x: number) => y0 - (10 + 24 * (0.5 + 0.36 * Math.sin((x / w) * 11 + 0.8) + 0.22 * Math.sin((x / w) * 27 + 2))) * u * (1 - wet(x) * 0.88) - 3 * u;
  const far = (x: number) => Math.min(hills(x), y0 - bank(x));
  c.fillStyle = across(2);
  c.beginPath();
  c.moveTo(-2, y0 + 2);
  for (let x = -2; x <= w + 4; x += 3) c.lineTo(x, far(x));
  c.lineTo(w + 4, y0 + 2);
  c.fill();
  c.fillStyle = pale(1);
  for (let k = 0; k < 11; k++)
    rule(c, (x) => far(x) + 3 * u + k * gap * 0.84, (x, y) => (y > far(x) + 2 && y < y0 - 1 ? 0.1 + 0.26 * T(x) : 0), k + 50, { from: 0, to: w, gap });
  for (let i = 0; i < 64; i++) {
    const x = chance(i + 700) * w;
    if (wet(x) > 0.06) continue;
    const s = (4 + 5 * chance(i + 760)) * u;
    const y = far(x) + 3 * u + chance(i + 820) * 9 * u;
    if (waits.some((n) => Math.abs(x - n.x) < n.half + 5 && y - s * 1.7 < n.y + 3)) continue;
    c.fillStyle = hue(x, 4);
    c.beginPath();
    c.moveTo(x, y - s * 1.7);
    c.lineTo(x + s * 0.42, y);
    c.lineTo(x - s * 0.42, y);
    c.fill();
  }

  /* the ground, and the sea let into it */
  const ground = (path: Path2D | null, i: number) => {
    c.save();
    if (path) c.clip(path);
    c.fillStyle = across(i);
    c.fillRect(0, y0, w, h - y0);
    c.restore();
  };
  ground(null, 3);
  const lean = (y: number) => (y - y0) * 0.34;
  const shores = new Path2D();
  for (const [a, b] of seas) {
    shores.moveTo(a, y0);
    shores.lineTo(a - lean(h) * 0.5, h);
    shores.lineTo(b + lean(h), h);
    shores.lineTo(b, y0);
    shores.closePath();
  }
  if (seas.length) ground(shores, 2);
  const deep = c.createLinearGradient(0, y0, 0, h);
  deep.addColorStop(0, "rgb(6 10 26 / 0)");
  deep.addColorStop(1, "rgb(6 10 26 / 0.66)");
  c.fillStyle = deep;
  c.fillRect(0, y0, w, h - y0);
  const inSea = (x: number, y: number) => seas.some(([a, b]) => x > a - lean(y) * 0.5 && x < b + lean(y));
  const foot = h - 27;
  c.fillStyle = pale(1);
  for (let y = y0 + gap * 0.9, k = 0; y < h + 2; y += gap * (0.92 + k * 0.05), k++) {
    const d = (y - y0) / (h - y0);
    const clear = 1 - 0.72 * smooth(foot - 14, foot, y);
    rule(
      c,
      (x) => y + (inSea(x, y) ? Math.sin(x * 0.07 + k * 2.1) * (0.5 + d) * u : 0),
      (x, yy) => (under(x, yy) ? 0 : clear) * (inSea(x, yy) ? 0.1 + 0.34 * T(x) * (0.5 + 0.5 * Math.sin(x * 0.19 + k * 4.7 + Math.sin(x * 0.05 + k) * 2.4)) : 0.06 + 0.3 * T(x) * Math.exp(-d * 1.1)),
      k + 300,
      { from: -4, to: w + 4, gap },
    );
  }

  /* the ones that went without you are a long way off by now */
  legs.forEach((l) => {
    if (l.gone < 0.03 || l.by === "walk") return;
    c.save();
    c.globalAlpha = l.gone * 0.95;
    const s = u * 0.52;
    const L = Math.min(LONG[l.by] * s, X(l.q) - X(l.p));
    const x = X(l.q);
    const mid = clamp(x - L / 2, 0, w);
    // a bus from the other side of the water was never seen to go
    if (l.by !== "boat" && l.by !== "plane" && wet(mid) > 0.1) return c.restore();
    const y = l.by === "plane" ? y0 - 62 * u : l.by === "boat" ? y0 - 0.6 * u : y0 - 32 * u;
    if (y < y0 - 20 * u && l.by !== "plane") {
      c.fillStyle = pale(0.85);
      box(c, X(l.p), y - 0.4 * u, x - X(l.p) + 20 * u, 0.9 * u);
    }
    DRAW[l.by](c, x, y, L, s, T(mid), hue(mid, 4));
    c.restore();
  });

  /* what each of them runs on */
  legs.forEach((l) => {
    const [a, b] = [X(l.a), X(l.b)];
    c.fillStyle = pale(0.95);
    if (l.by === "train" || l.by === "bus" || l.by === "car") box(c, a - 2 * u, y0 - 0.7 * u, b - a + 4 * u, 1.3 * u);
    c.fillStyle = pale(0.72);
    if (l.by === "train") for (let x = a; x < b; x += 4.4 * u) box(c, x, y0 + 1.2 * u, 2.2 * u, 1.3 * u);
    if (l.by === "bus" || l.by === "car") for (let x = a; x < b - 2 * u; x += 8 * u) box(c, x, y0 + 3 * u, 4 * u, u);
    if (l.by === "walk") for (let x = a, k = 0; x < b - 8 * u; x += 4.6 * u, k++) box(c, x, y0 + (k % 2 ? 1.6 : -0.4) * u, 2.2 * u, u);
  });

  /* where you leave from, and where you are going */
  if (first > -30 * u) house(c, first, y0 + 0.4 * u, u * 0.8, T(first), hue(first, 4), 1 - T(first));
  if (end < w + 40 * u) {
    const dark = hue(end, 4);
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(end - 30 * u, y0 + 2);
    c.quadraticCurveTo(end - 15 * u, y0 - 3.4 * u, end, y0 - 3.4 * u);
    c.quadraticCurveTo(end + 26 * u, y0 - 3.4 * u, end + 54 * u, y0 + 2);
    c.fill();
    house(c, end, y0 - 3 * u, u, T(end), dark, 1 - T(end) * 1.3);
    c.save();
    c.translate(end + 21 * u, y0 - 15 * u);
    c.scale(u * 0.108, u * 0.108);
    c.strokeStyle = pale(0.85);
    c.lineWidth = 7;
    c.fillStyle = dark;
    const hare = new Path2D(HARE);
    c.stroke(hare);
    c.fill(hare);
    c.restore();
  }

  /* where you change */
  legs.forEach((l, i) => {
    if (!i) return;
    const [a, b] = [X(legs[i - 1].b), Math.min(X(l.a), w + 6)];
    if (b - a < 1.5) return;
    const dark = hue((a + b) / 2, 4);
    c.fillStyle = dark;
    if (l.by === "boat") for (let x = a + 4 * u; x < b - 1; x += 8 * u) box(c, x, y0, 2 * u, 10 * u);
    box(c, a, top, b - a, 7 * u);
    c.fillStyle = pale(0.98);
    box(c, a, top - 0.6 * u, b - a, 1.5 * u);
    // a roof, if the wait is long enough to want one
    if (b - a > 22 * u) {
      const r = Math.min(13 * u, (b - a) * 0.34);
      const m = Math.min(a + (b - a) * 0.42, b - r - 9 * u);
      c.fillStyle = dark;
      box(c, m - r * 0.7, top - 19 * u, 1.5 * u, 19 * u);
      box(c, m + r * 0.7 - 1.5 * u, top - 19 * u, 1.5 * u, 19 * u);
      const roof = new Path2D();
      roof.moveTo(m - r - 2 * u, top - 18.4 * u);
      roof.lineTo(m, top - 23.5 * u);
      roof.lineTo(m + r + 2 * u, top - 18.4 * u);
      c.fill(roof);
      c.strokeStyle = pale(0.95);
      c.lineWidth = Math.max(0.9, 1.1 * u);
      c.stroke(roof);
      c.fillStyle = T(m) > 0.5 ? pale(0.95) : WARM;
      dot(c, m, top - 14.6 * u, 2.2 * u);
      c.strokeStyle = dark;
      c.lineWidth = 0.7 * u;
      c.beginPath();
      c.moveTo(m, top - 15.9 * u);
      c.lineTo(m, top - 14.6 * u);
      c.lineTo(m + u, top - 14.2 * u);
      c.stroke();
    }
    if (b - a > 7 * u) you(c, b - Math.min(7 * u, (b - a) * 0.4), top, u, dark);
    // and a measure over it, for how long it is
    if (!o.lasting) return;
    c.fillStyle = pale(0.9);
    const y = top - 30 * u;
    box(c, a, y, b - a, 1);
    box(c, a, y - 2, 1, 5);
    if (X(l.a) < w) box(c, b - 1, y - 2, 1, 5);
  });

  /* and what you go by */
  legs.forEach((l) => {
    const [a, b] = [X(l.a), X(l.b)];
    if (a > w + 150 * u || b - a < 2) return;
    if (l.by === "walk") return you(c, b - 4 * u, y0, u * 1.05, hue(b, 4), true);
    const L = Math.min(LONG[l.by] * u, b - a);
    // where there isn’t room for it at its own size it is drawn smaller, all but a train, which loses a carriage
    const s = l.by === "train" ? u * Math.min(1, Math.max(0.6, L / (34 * u))) : Math.max(u * 0.5, Math.min(u, L / LONG[l.by]));
    const mid = clamp(b - L / 2, 0, w);
    const dark = hue(mid, 4);
    const t = T(mid);
    if (l.by === "plane") {
      const up = y0 - 74 * u;
      c.strokeStyle = pale(0.8);
      c.lineWidth = Math.max(0.8, u);
      c.setLineDash([1, 5 * u]);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(a, y0);
      c.bezierCurveTo(a + (b - a) * 0.22, up, b - (b - a) * 0.22, up, b, y0);
      c.stroke();
      c.setLineDash([]);
      const P = Math.min(L, (b - a) * 0.6);
      return plane(c, (a + b) / 2 + P / 2, mix(y0, up, 0.75), P, s, t, dark);
    }
    if (l.by === "boat") {
      // its wake, and the lights of it on the water
      c.fillStyle = pale(0.9);
      const stern = b - L + 6 * s;
      for (let k = 0; k < 4; k++)
        for (let x = stern; x > a + 4 * u; x -= 7 * u) {
          const f = (stern - x) / (stern - a + 1);
          const ww = (5 * (1 - f) + 1) * u;
          box(c, x - ww, y0 + (1.6 + k * 1.9) * u * (0.5 + f * 1.2) + waver(x * 6, k), ww, Math.max(0.5, 1.1 * (1 - f)) * u);
        }
    }
    DRAW[l.by](c, b, y0, L, s, t, dark);
    const lamps = 1 - smooth(0.25, 0.6, t);
    if (l.by === "boat" && lamps > 0.05) {
      c.fillStyle = WARM;
      for (let k = 0; k < 7; k++)
        for (let j = 0; j < 9; j++) {
          const len = (2 + 6 * chance(k * 9 + j)) * s * lamps;
          if (chance(k * 17 + j * 5) > 0.24 + k * 0.08) box(c, b - L + L * (0.1 + 0.082 * j) + waver(j * 90 + k * 40, k) * 3 * s, y0 + (5.6 + k * 2.9) * s, len, Math.max(0.6, 0.95 * s * (1 - k * 0.09)));
        }
    }
    if ((l.by === "bus" || l.by === "car") && lamps > 0.05) {
      // what its lamps fall on
      c.fillStyle = WARM;
      c.globalAlpha = 0.85 * lamps;
      for (let k = 0; k < 4; k++) box(c, b + 1.5 * u, y0 - (4.6 - k * 1.3) * s + k * 0.6 * s, (5 + k * 4.4) * s, 0.7 * s);
      c.globalAlpha = 1;
    }
  });

  /* how late, under the one that is */
  legs.forEach((l) => {
    if (l.late < 0.01) return;
    const [a, b] = [X(l.b - l.late), X(l.b)];
    c.fillStyle = WARM;
    box(c, a, y0 + 6.6 * u, b - a, Math.max(1.6, 1.9 * u));
    box(c, a, y0 + 4.4 * u, 1, 6 * u);
  });

  for (const [list, colour] of [[waits, "#fff"], [names, "#fff"], [hours, "rgb(226 234 255 / 0.76)"]] as const)
    for (const n of list) {
      c.font = n.font;
      c.fillStyle = n.warm ? WARM : colour;
      c.fillText(n.text, n.x, n.y);
    }
}

/** The picture. Give it a size; it fills it. */
export function TripView({ rides, from, to, sun, moon = 0.5, hours, lasting, words, scale, duration = 1100, ...props }: TripViewProps) {
  const keep = useRef<Kept | null>(null);
  const still: Still = { rides: rides.map(({ by, from, to, wait }) => ({ by, from, to, wait })), from, to, sun, moon, hours, words, scale };
  const say = useRef(lasting);
  say.current = lasting;
  const key = JSON.stringify(still);
  const draw = useMemo(() => {
    const o = JSON.parse(key) as Still;
    return (c: Ctx, w: number, h: number, now: Now) => journey(c, w, h, now, { ...o, lasting: say.current }, keep);
  }, [key]);
  const state: Now = {};
  rides.forEach((r, i) => {
    // one that only comes tomorrow waits just outside the picture
    const [a, b] = [Math.min(r.leaves, to + 1), Math.min(r.arrives, to + 1 + (r.arrives - r.leaves))];
    Object.assign(state, { [`a${i}`]: a, [`b${i}`]: b, [`p${i}`]: r.plan[0], [`q${i}`]: r.plan[1], [`g${i}`]: r.missed ? 1 : 0, [`l${i}`]: r.late ?? 0, [`t${i}`]: r.tight ? 1 : 0 });
  });
  return <Engraving data-slot="moon-trip-view" draw={draw} to={state} duration={duration} {...props} />;
}
