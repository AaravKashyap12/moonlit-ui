"use client";

import { useCallback, useEffect, useState } from "react";
import { chance, clamp, Engraving, grounds, mix, moonTonight, pale, rule, sky, smooth } from "./engrave";

/*
 * A night, engraved, that can turn into morning: a hare on a hill, and the moon at tonight's real phase.
 * `time` runs from 0, the middle of the night, to 1, the sun up.
 */

export type NightProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** 0 is night, 0.5 is first light, 1 is morning. */
  time?: number;
  /** 0 is new, 0.5 is full, 1 is new again. Defaults to the moon tonight. */
  moon?: number;
  /** The hare lays its ears back when something has gone wrong. */
  sorry?: boolean;
  /** How long it takes to get from one time to another, in ms. */
  duration?: number;
};

/* The hare sits in a box 100 wide with its feet on y = 118. */
const HARE = "M16 118C8 116 6 106 12 102C10 101 9 97 13 95C17 76 28 63 43 57C50 54 54 49 55 43C52 36 55 28 63 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79C71 92 72 102 74 109C80 109 87 112 88 118Z";
const EAR = "M60 29C51 20 45 3 48 -14C57 -9 66 9 66 26C65 29 62 30 60 29Z";
const CUTS = ["M24 109C22 91 35 78 50 83C60 87 61 101 52 109", "M30 109C29 96 38 86 48 89C55 92 55 102 49 109", "M19 91C24 77 33 68 45 63", "M64 53C67 61 67 70 65 79"];

function hill(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, phase: number, ears: number) {
  const [, , far, near, fur] = grounds(t);
  const u = Math.min(w, h * 1.05);
  const wide = w / h > 1.25;
  const gap = clamp(u / 118, 3.4, 5.2);

  /* the lights: the moon goes down on the left as the sun comes up into its place */
  const r = u * (wide ? 0.2 : 0.185);
  const home = { x: w * (wide ? 0.66 : 0.6), y: h * (wide ? 0.42 : 0.32) };
  const down = smooth(0, 0.8, t);
  const up = smooth(0.4, 1, t);
  const moon = { x: mix(home.x, w * 0.2, down), y: home.y + Math.pow(down, 1.5) * h * 0.55, r, on: 1 - smooth(0.5, 0.95, t) };
  const sun = { x: mix(w * (wide ? 0.78 : 0.8), home.x, up), y: mix(h * 0.86, home.y, up), r: r * 0.86, on: smooth(0.4, 0.62, t) };

  const ridgeFar = (x: number) => h * (0.69 + 0.028 * Math.sin((x / w) * 5.2 + 0.6) - 0.05 * Math.exp(-(((x / w - 0.94) / 0.2) ** 2)));
  const ridgeNear = (x: number) => h * (0.835 - 0.085 * Math.exp(-(((x / w - (wide ? 0.6 : 0.48)) / 0.3) ** 2)) + 0.012 * Math.sin((x / w) * 9));

  sky(ctx, w, h, { t, phase, gap, moon, sun, foot: h * 0.8, until: (x) => ridgeFar(x) + 2 });

  /* the hills: their rules lie along the ground, closer together where it falls away */
  const land = (ridge: (x: number) => number, ground: string, lit: number, deep: number, seed: number) => {
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.moveTo(-2, h + 2);
    for (let x = -2; x <= w + 2; x += 3) ctx.lineTo(x, ridge(x));
    ctx.lineTo(w + 2, h + 2);
    ctx.fill();
    ctx.fillStyle = pale(1);
    const from = { x: mix(moon.x, sun.x, sun.on), on: Math.max(sun.on > 0.3 ? sun.on : moon.on, 0.6) };
    for (let k = 0, d = 2; d < deep; k++, d += gap * (0.84 + k * 0.03))
      rule(
        ctx,
        (x) => ridge(x) + d * (1 + 0.16 * Math.sin((x / w) * 4 + seed)),
        (x) => {
          const facing = Math.exp(-(((x - from.x) / (w * 0.34)) ** 2));
          return lit * from.on * Math.exp((-d / deep) * 2.6) * (0.16 + facing) + smooth(0.45, 1, t) * 0.22 * Math.exp((-d / deep) * 1.4);
        },
        k + seed * 7,
        { from: -4, to: w + 4, gap },
      );
  };
  land(ridgeFar, far, 0.6, h * 0.2, 1);

  /* the hare, on the brow of the near hill */
  const size = u * (wide ? 0.0031 : 0.00245);
  const hx = w * (wide ? 0.6 : 0.475);
  ctx.save();
  ctx.translate(hx - 50 * size, ridgeNear(hx) - 116 * size);
  ctx.scale(size, size);
  ctx.fillStyle = fur;
  ctx.strokeStyle = pale(mix(0.55, 0.8, t));
  ctx.lineCap = "round";
  for (const [lean, shift] of [[0.3, 3], [-0.06, 0]]) {
    ctx.save();
    ctx.translate(62 + shift, 30);
    ctx.rotate(lean - ears * (1.05 - lean));
    ctx.translate(-62, -30);
    ctx.fill(new Path2D(EAR));
    ctx.lineWidth = 0.9;
    ctx.stroke(new Path2D("M60 23C55 14 51 3 51 -5"));
    ctx.restore();
  }
  ctx.fill(new Path2D(HARE));
  ctx.lineWidth = 1.05;
  for (const c of CUTS) ctx.stroke(new Path2D(c));
  // the rim of light along the side that faces the moon or the sun
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = pale(0.9);
  ctx.stroke(new Path2D("M64 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79"));
  ctx.fillStyle = pale(0.95);
  ctx.beginPath();
  ctx.arc(72.5, 34.5, 1.5, 0, 7);
  ctx.fill();
  ctx.restore();

  land(ridgeNear, near, 0.74, h * 0.24, 4);
  /* grass, a few blades at a time */
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 46; i++) {
    const x = chance(i + 500) * w;
    const y = ridgeNear(x) + 3 + chance(i + 560) * h * 0.05;
    ctx.strokeStyle = pale(0.22 + 0.4 * Math.exp(-(((x - home.x) / (w * 0.3)) ** 2)));
    ctx.beginPath();
    for (const b of [-1, 0, 1]) {
      ctx.moveTo(x + b, y);
      ctx.quadraticCurveTo(x + b * 1.4, y - u * 0.012, x + b * (3 + chance(i) * 2) + 1.5, y - u * (0.016 + 0.014 * chance(i + b + 620)));
    }
    ctx.stroke();
  }
}

/** The picture. Give it a size; it fills it. */
export function Night({ time = 0, moon, sorry = false, duration = 1500, ...props }: NightProps) {
  const [phase, setPhase] = useState(moon ?? 0.5);
  useEffect(() => setPhase(moon ?? moonTonight()), [moon]);
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, now: { t: number; ears: number }) => hill(ctx, w, h, now.t, phase, now.ears), [phase]);
  return <Engraving data-slot="moon-night" draw={draw} to={{ t: clamp(time), ears: sorry ? 1 : 0 }} duration={duration} quick={{ ears: 420 }} {...props} />;
}
