"use client";

import { useMemo, useRef } from "react";
import { chance, clamp, Engraving, grounds, mix, moonTonight, pale, rule, smooth, waver, WARM } from "./engrave";
import { sunOn } from "./sun";

/*
 * A season of nights, engraved as one.
 *
 * It is all the one sky, from the evening at the top to the morning at the foot, and a night is a thin slice of it.
 * The lamp hangs down into each until somebody slept: bright if it cost them the night, and low if it didn’t. The day
 * comes up from below, later and later as the autumn goes on, to meet the hour they woke. What is left dark between
 * the two is the sleep. There is no mark for it, because there is nothing there.
 */

export type NightSlice = {
  /** The evening it began. */
  day: Date;
  /** Hours that run on past midnight, so that 25 is one in the morning. */
  from: number;
  to: number;
};
export type NightsViewProps = Omit<React.ComponentProps<"div">, "children"> & {
  nights: NightSlice[];
  /** The hours at the top of it and at the foot. */
  top: number;
  foot: number;
  /** Nobody is up later than this. */
  bed: number;
  /** How many hours are enough. */
  need?: number;
  /** Room at the left for the hours, in px. */
  margin?: number;
  /** The hour the moons are hung at, one for each week, each as it was. Left out, there are none. */
  moons?: number;
  hours?: { at: number; text: string }[];
  months?: { at: number; text: string }[];
  duration?: number;
};

type Ctx = CanvasRenderingContext2D;
type Still = Omit<NightsViewProps, keyof React.ComponentProps<"div"> | "nights" | "bed" | "duration"> & { nights: { from: number; to: number; sun: number; moon: number }[] };
type Kept = { key: string; ground: HTMLCanvasElement };
const TURN = Math.PI * 2;
const INK = "#0a1438";

function moon(c: Ctx, x: number, y: number, r: number, phase: number) {
  const gap = Math.max(1.5, r * 0.22);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TURN);
  c.clip();
  c.fillStyle = pale(1);
  const turn = Math.cos(phase * TURN);
  for (let yy = y - r + gap * 0.5, k = 0; yy < y + r; yy += gap, k++) {
    const half = Math.sqrt(Math.max(0, 1 - ((yy - y) / r) ** 2));
    // lit on the right as it grows and on the left as it goes
    rule(c, () => yy, (px) => Math.max(0.1, clamp((((px - x) / r) * (phase < 0.5 ? 1 : -1) - turn * half + 0.16) / 0.22)), k, { from: x - r - 2, to: x + r + 2, gap, full: 0.52, step: 0.8 });
  }
  c.restore();
  c.strokeStyle = pale(0.55);
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(x, y, r, 0, TURN);
  c.stroke();
}

function season(c: Ctx, w: number, h: number, now: { bed: number }, o: Still, key: string, keep: React.RefObject<Kept | null>) {
  const { nights, top, foot, need = 7, margin = 0 } = o;
  const n = nights.length;
  const each = (w - margin) / n;
  const Y = (v: number) => ((v - top) / (foot - top)) * h;
  const V = (y: number) => top + (y / h) * (foot - top);
  const night = (x: number) => nights[Math.round(clamp(Math.floor((x - margin) / each), 0, n - 1))];
  const dpr = c.getTransform().a;

  /* the sky by itself, which is the same whatever anybody does */
  const id = `${w}|${h}|${dpr}|${key}`;
  if (keep.current?.key !== id) {
    const ground = keep.current?.ground ?? document.createElement("canvas");
    [ground.width, ground.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    const g = ground.getContext("2d")!;
    g.scale(dpr, dpr);
    for (let x = 0; x < w; x += 3) {
      const a = clamp((x - margin) / (w - margin)) * (n - 1);
      const up = mix(nights[Math.floor(a)].sun, nights[Math.ceil(a)].sun, a % 1);
      const air = g.createLinearGradient(0, 0, 0, h);
      for (let k = 0; k <= 30; k++) {
        const v = V((h * k) / 30);
        const [high, low] = grounds(0.84 * smooth(up - 1.6, up + 2.2, v)).map((s) => (s.match(/\d+/g) ?? []).map(Number));
        air.addColorStop(k / 30, `rgb(${high.map((q, i) => Math.round(mix(q, low[i], smooth(0.1, 0.95, k / 30))))})`);
      }
      g.fillStyle = air;
      g.fillRect(x, 0, 3.6, h);
    }
    keep.current = { key: id, ground };
  }
  c.drawImage(keep.current.ground, 0, 0, w, h);

  /* words, and the quiet they are set in */
  const family = getComputedStyle(c.canvas).fontFamily;
  c.textBaseline = "middle";
  c.textAlign = "start";
  const months: { x: number; text: string; half: number }[] = [];
  c.font = `580 12px ${family}`;
  for (const m of o.months ?? []) {
    const x = margin + m.at * each + 7;
    const wide = c.measureText(m.text).width;
    if (x + wide < w - 8 && (!months.length || x > months[months.length - 1].x + months[months.length - 1].half + 10)) months.push({ x, text: m.text, half: wide });
  }
  const line = h - 15;
  const quiet = (x: number, y: number) => Math.abs(y - line) < 10 && months.some((m) => x + each > m.x - 7 && x < m.x + m.half + 6);

  for (let i = 0; i < Math.min(300, w / 2.4); i++) {
    const [x, y] = [chance(i) * w, chance(i + 90) * h * 0.86];
    const m = night(x);
    const v = V(y);
    if ((x > margin && v < Math.min(m.from, now.bed) + 0.2) || v > Math.min(m.to - 0.1, m.sun - 0.5)) continue;
    c.fillStyle = pale(0.25 + chance(i + 270) * 0.6);
    c.beginPath();
    c.arc(x, y, 0.4 + chance(i + 180) * 0.6, 0, TURN);
    c.fill();
  }

  const gap = clamp(h / 86, 3, 3.9);
  const inset = each > 5 ? 0.4 : each > 3 ? 0.25 : 0;
  const cut = (colour: string, lit: (m: Still["nights"][number], v: number) => number) => {
    c.fillStyle = colour;
    for (let y = gap * 0.6, k = 0; y < h + 1; y += gap, k++)
      for (let i = 0; i < n; i++) {
        const x = margin + i * each;
        const l = lit(nights[i], V(y));
        if (l < 0.04 || quiet(x, y)) continue;
        const t = Math.min(0.95, l * (0.93 + 0.14 * waver(i * 31, k))) * gap;
        c.fillRect(x + inset, y - t / 2 + waver(x, k) * 0.35, each - inset * 2, t);
      }
  };
  const enough = (m: { from: number; to: number }) => m.to - Math.min(m.from, now.bed) >= need - 1 / 120;
  // the lamp; and where it would have been put out sooner, a hair of what it was
  cut(WARM, (m, v) => (v < Math.min(m.from, now.bed) ? (enough(m) ? 0.28 : 0.9) : v < m.from ? 0.085 : 0));
  // the day, from when they were up to see it
  cut(pale(1), (m, v) => (v > m.to ? 0.3 + 0.52 * smooth(m.sun - 1, m.sun + 1.6, v) : v > m.sun ? 0.07 : 0));

  if (o.moons !== undefined) for (let i = 3; i < n; i += 7) moon(c, margin + (i + 0.5) * each, Y(o.moons), clamp(each * 1.35, 4.5, 10.5), nights[i].moon);

  c.font = `520 11.5px ${family}`;
  for (const t of o.hours ?? []) {
    const y = Y(t.at);
    if (y < 9 || y > h - 9) continue;
    c.fillStyle = t.at > nights[0].sun + 1.4 ? INK : pale(0.9);
    c.fillText(t.text, 11, y);
  }
  c.font = `580 12px ${family}`;
  c.fillStyle = INK;
  for (const m of months) c.fillText(m.text, m.x, line);
}

/** The picture. Give it a size; it fills it. */
export function NightsView({ nights, top, foot, bed, need, margin, moons, hours, months, duration = 1400, ...props }: NightsViewProps) {
  const keep = useRef<Kept | null>(null);
  const key = JSON.stringify({ nights: nights.map((n) => [n.day.getTime(), n.from, n.to]), top, foot, need, margin, moons, hours, months });
  const draw = useMemo(() => {
    const said = JSON.parse(key) as Omit<Still, "nights"> & { nights: [day: number, from: number, to: number][] };
    const o: Still = { ...said, nights: said.nights.map(([at, from, to]) => ({ from, to, sun: 24 + sunOn(new Date(at + 864e5)).rises, moon: moonTonight(new Date(at + 432e5)) })) };
    return (c: Ctx, w: number, h: number, now: { bed: number }) => season(c, w, h, now, o, key, keep);
  }, [key]);
  return <Engraving data-slot="moon-nights-view" draw={draw} to={{ bed }} duration={duration} {...props} />;
}
