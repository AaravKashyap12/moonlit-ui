"use client";

import { useCallback, useEffect, useState } from "react";
import { chance, clamp, Engraving, grounds, mix, moonTonight, pale, rule, sky, smooth, WARM } from "./engrave";

/*
 * A pier, engraved, that stops short. It has a lamp for every stage of the way: the ones that can be reached are
 * lit, one after another from the shore, and the ones that can’t stand dark in the water past the end of the boards.
 */

export type PierProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How many lamps there are in all. */
  lamps?: number;
  /** How many of them can be reached. */
  lit?: number;
  /** Where the boat is, from 0, at the shore, to 1. */
  boat?: number;
  /** 0 is new, 0.5 is full, 1 is new again. Defaults to the moon tonight. */
  moon?: number;
  duration?: number;
};

/** Where each lamp stands, as a share of the width, so that words can be set over them. */
export function lampAt(i: number, lamps: number) {
  return lamps < 2 ? 0.34 : 0.14 + i * Math.min(0.24, 0.6 / (lamps - 1));
}

function pier(ctx: CanvasRenderingContext2D, w: number, h: number, lamps: number, reach: number, lit: number, boat: number, phase: number) {
  const [, , far, near, dark] = grounds(0);
  const u = h / 360;
  const gap = clamp(3.8 * u, 3.1, 4.4);
  const horizon = h * 0.64;
  const deck = h * 0.57;
  const at = (i: number) => lampAt(i, lamps) * w;
  const step = lamps < 2 ? w * 0.24 : at(1) - at(0);
  const end = reach > 0 ? (reach < lamps ? at(reach - 1) + step * 0.44 : w + 20) : at(0) - step * 0.3;
  const moon = { x: w * 0.86, y: h * 0.24, r: 32 * u, on: 1 };
  const glow = (i: number) => (i < reach ? clamp(lit - i) : 0);
  const box = (x: number, y: number, bw: number, bh: number) => ctx.fillRect(x, y, bw, bh);

  sky(ctx, w, h, { t: 0, phase, gap, moon, sun: { x: 0, y: 0, r: 1, on: 0 }, foot: horizon, until: () => horizon, stars: 80 });

  /* the sea: its rules are close together far off and open out as they come nearer */
  ctx.fillStyle = far;
  box(0, horizon, w, h - horizon);
  const water = ctx.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, "rgb(6 10 26 / 0)");
  water.addColorStop(1, "rgb(6 10 26 / 0.75)");
  ctx.fillStyle = water;
  box(0, horizon, w, h - horizon);
  ctx.fillStyle = pale(1);
  for (let k = 0, y = horizon + 1; y < h + 2; k++, y += gap * (0.5 + k * 0.045)) {
    const depth = (y - horizon) / (h - horizon);
    rule(
      ctx,
      (x) => y + Math.sin(x * 0.045 + k * 2.1) * depth * 1.6 * u,
      (x) => {
        // the moon’s road over the water, broken up by the waves, and each lamp’s own small one
        const chop = 0.55 + 0.45 * Math.sin(x * (0.16 - depth * 0.07) + k * 4.7 + Math.sin(x * 0.031 + k) * 2.2);
        const road = Math.exp(-(((x - moon.x) / ((16 + depth * 74) * u)) ** 2)) * (0.35 + 0.75 * chop);
        let lampsOn = 0;
        for (let i = 0; i < reach; i++) lampsOn += glow(i) * Math.exp(-(((x - at(i)) / ((9 + depth * 20) * u)) ** 2)) * (0.25 + 0.7 * chop) * Math.exp(-depth * 1.1);
        const sail = Math.exp(-(((x - boat * w - 20 * u) / (13 * u)) ** 2)) * (y > h * 0.845 ? 0.8 * chop : 0);
        return 0.06 + 0.06 * chop + road + lampsOn * 0.9 + sail;
      },
      k + 300,
      { from: -4, to: w + 4, gap: gap * (0.62 + depth * 0.62) },
    );
  }
  // a far shore, with a light on it
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(w * 0.52, horizon + 1);
  for (let x = w * 0.52; x <= w * 0.74; x += 4) ctx.lineTo(x, horizon - Math.sin(((x - w * 0.52) / (w * 0.22)) * Math.PI) * (6 + 2 * chance(Math.round(x))) * u);
  ctx.lineTo(w * 0.74, horizon + 1);
  ctx.fill();
  ctx.fillStyle = WARM;
  box(w * 0.63, horizon - 5 * u, 1.8 * u, 1.8 * u);

  /** One pile, dark, with the moon down its far side, and a ring where the water meets it. */
  const pile = (x: number, foot: number, wide: number, top = deck + 6 * u) => {
    ctx.fillStyle = dark;
    box(x - wide / 2, top, wide, foot - top);
    ctx.fillStyle = pale(0.8);
    box(x + wide / 2 - 1.1 * u, top, 0.9 * u, foot - top - 2 * u);
    for (const [dy, r] of [[0, 1.5], [2.6, 2.3], [5.4, 1.5]]) box(x - wide * r, foot + dy * u, wide * 2 * r, 0.9 * u);
  };
  const piles: number[] = [];
  for (let x = -8 * u; x < Math.min(end - 8 * u, w + 30); x += 44 * u) piles.push(x);
  for (const x of piles) pile(x + 15 * u, h * 0.735, 3.6 * u);
  ctx.strokeStyle = pale(0.4);
  ctx.lineWidth = 1 * u;
  ctx.beginPath();
  for (let i = 0; i < piles.length - 1; i++) {
    ctx.moveTo(piles[i], deck + 12 * u);
    ctx.lineTo(piles[i + 1], h * 0.76);
    ctx.moveTo(piles[i + 1], deck + 12 * u);
    ctx.lineTo(piles[i], h * 0.76);
  }
  ctx.stroke();
  for (const x of piles) pile(x, h * 0.8, 6.4 * u);

  /* the boards */
  if (end > 0) {
    ctx.fillStyle = dark;
    box(-4, deck, end + 4, 9 * u);
    ctx.fillStyle = pale(0.95);
    box(-4, deck - 0.8 * u, end + 4, 2 * u);
    box(-4, deck + 8.4 * u, end + 4, 0.9 * u);
    for (let x = 4 * u, i = 0; x < end; x += 9 * u, i++) box(x + chance(i + 40) * 1.4 * u, deck + 2 * u, 0.9 * u, 6 * u);
    // the rail, with a post to every third board
    ctx.fillStyle = pale(0.75);
    box(-4, deck - 17 * u, end - 12 * u, 1.2 * u);
    box(-4, deck - 9.5 * u, end - 12 * u, 0.8 * u);
    for (let x = 6 * u; x < end - 12 * u; x += 27 * u) box(x, deck - 18.5 * u, 1.5 * u, 18 * u);
    if (reach < lamps) {
      // where it stops: the last boards hang, and one has gone
      ctx.strokeStyle = dark;
      ctx.lineCap = "butt";
      for (const [dx, dy, a, long] of [[-2, 3, 0.34, 15], [4, 7, 0.95, 13], [21, 62, 0.12, 17]] as const) {
        ctx.save();
        ctx.translate(end + dx * u, deck + dy * u);
        ctx.rotate(a);
        ctx.fillStyle = dark;
        box(0, -2.6 * u, long * u, 5.2 * u);
        ctx.fillStyle = pale(0.9);
        box(0, -2.6 * u, long * u, 1 * u);
        ctx.restore();
      }
      ctx.fillStyle = pale(0.75);
      ctx.save();
      ctx.translate(end - 12 * u, deck - 17 * u);
      ctx.rotate(0.5);
      box(0, 0, 13 * u, 1.2 * u);
      ctx.restore();
    }
  }

  /* the lamps */
  const lantern = (x: number, foot: number, on: number, lean: number) => {
    const tall = 70 * u;
    ctx.save();
    ctx.translate(x, foot);
    ctx.rotate(lean);
    ctx.fillStyle = dark;
    box(-1.9 * u, -tall, 3.8 * u, tall);
    ctx.fillStyle = pale(0.85);
    box(0.7 * u, -tall, 1 * u, tall);
    ctx.translate(0, -tall - 4 * u);
    if (on > 0.02) {
      ctx.strokeStyle = pale(0.62 * on);
      ctx.lineWidth = 0.95 * u;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + 0.15;
        const [r0, r1] = [12 * u, (18 + 7 * (i % 2)) * u * mix(0.7, 1, on)];
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
    }
    ctx.fillStyle = dark;
    ctx.strokeStyle = pale(0.85);
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    ctx.moveTo(-7.4 * u, -7.4 * u);
    ctx.lineTo(7.4 * u, -7.4 * u);
    ctx.lineTo(4.6 * u, 7 * u);
    ctx.lineTo(-4.6 * u, 7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9 * u, -7.4 * u);
    ctx.lineTo(0, -14.5 * u);
    ctx.lineTo(9 * u, -7.4 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (on > 0.01) {
      ctx.globalAlpha = on;
      ctx.fillStyle = WARM;
      ctx.beginPath();
      ctx.moveTo(-5.7 * u, -5.8 * u);
      ctx.lineTo(5.7 * u, -5.8 * u);
      ctx.lineTo(3.4 * u, 5.4 * u);
      ctx.lineTo(-3.4 * u, 5.4 * u);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = dark;
      box(-0.5 * u, -5.8 * u, 1 * u, 11.2 * u);
    }
    ctx.restore();
  };
  for (let i = 0; i < lamps; i++) {
    if (i < reach) lantern(at(i), deck, glow(i), 0);
    else {
      const lean = i % 2 ? -0.05 : 0.075;
      pile(at(i), h * (0.79 + 0.015 * (i - reach)), 6.4 * u, deck + 10 * u);
      lantern(at(i), deck + 14 * u, 0, lean);
    }
  }

  /* a boat, with somebody in it who doesn’t mind */
  ctx.save();
  ctx.translate(boat * w, h * 0.865);
  ctx.scale(u, u);
  ctx.fillStyle = dark;
  ctx.strokeStyle = pale(0.9);
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  const cat = new Path2D("M-5 -9C-7 -14 -5 -19 -1 -22C-2 -24 -2 -27 -1.6 -29L0.8 -27C2 -27.5 3.6 -27.5 4.8 -27L7.2 -29C7.7 -26 7.6 -24 6 -22.4C7.6 -18 7 -13 6.6 -9Z");
  ctx.stroke(cat);
  ctx.fill(cat);
  const hull = new Path2D("M-34 -11C-26 -8 26 -8 36 -13C33 -3 26 2 17 3H-19C-27 2 -32 -4 -34 -11Z");
  ctx.fill(hull);
  ctx.stroke(hull);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = pale(0.55);
  ctx.stroke(new Path2D("M-30 -6C-20 -3 22 -3 32 -7M-26 -1C-16 1 18 1 26 -2"));
  // its lantern, on a hook
  ctx.strokeStyle = pale(0.9);
  ctx.lineWidth = 1.2;
  ctx.stroke(new Path2D("M20 -10V-31C20 -35 26 -35 26 -31"));
  ctx.fillStyle = WARM;
  ctx.beginPath();
  ctx.roundRect(23.2, -30, 5.6, 7, 1.6);
  ctx.fill();
  ctx.fillStyle = pale(0.7);
  for (const [x, y, l] of [[-46, 4, 20], [16, 6.4, 34], [-22, 8.6, 30]]) ctx.fillRect(x, y, l, 1.1);
  ctx.restore();

  /* the shore it starts from */
  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(-2, deck - 2 * u);
  const land = (x: number) => deck - 2 * u + smooth(0, w * 0.13, x) * (h * 0.47);
  for (let x = -2; x < w * 0.12; x += 3) ctx.lineTo(x, land(x));
  ctx.lineTo(w * 0.12, h + 2);
  ctx.lineTo(-2, h + 2);
  ctx.fill();
  ctx.fillStyle = pale(1);
  for (let k = 0; k < 22; k++) rule(ctx, (x) => land(x) + 3 * u + k * gap * 1.05, (x) => 0.5 * Math.exp(-k / 9) + 0.16 - (x / (w * 0.12)) * 0.12, k + 80, { from: -4, to: w * 0.115, gap });
}

/** The picture. Give it a size; it fills it. */
export function Pier({ lamps = 3, lit = 2, boat = 0.7, moon, duration = 1600, ...props }: PierProps) {
  const [phase, setPhase] = useState(moon ?? 0.5);
  // they are lit from the shore outwards, once it is in front of somebody
  const [on, setOn] = useState(0);
  useEffect(() => setPhase(moon ?? moonTonight()), [moon]);
  useEffect(() => setOn(lit), [lit]);
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, now: { lit: number; boat: number }) => pier(ctx, w, h, lamps, lit, now.lit, now.boat, phase), [lamps, lit, phase]);
  return <Engraving data-slot="moon-pier" draw={draw} to={{ lit: on, boat }} duration={duration} {...props} />;
}
