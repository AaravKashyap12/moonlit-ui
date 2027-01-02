"use client";

import { useMemo } from "react";
import { clamp, clear, edge, Engraved, fall, gapOf, level, mix, smooth, type Pen } from "./engraved";

/*
 * A key, lying down, and cut by its own use: a tooth for each week, as tall as it was used that week.
 *
 * So no two are the same, one that was given up in the autumn has nothing but smooth metal since, and a new one is a
 * blank. It is engraved: ink on paper, with its bow in the live colour as long as somebody is using it, and all of it
 * pale when nobody is. What is on the bow is the end of it, as you have it written down. Drawn on a field 420 by 92.
 */

const WEEKS = 13;
const [WIDE, TALL] = [420, 92];
/** The bow, and the hole in it; and the blade: its top, the floor of its teeth, and its foot. */
const BOW = { x: 46, y: 46, r: 43 };
const HOLE = { x: 23, y: 46, r: 8 };
const [NECK, TIP] = [104, 412];
const [HIGH, LOW, FOOT] = [24, 50, 66];
const STEP = (TIP - 22 - NECK) / WEEKS;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** What it did on each day, as thirteen weeks from 0 to 1. The last is the week that has just been. */
export function weeksOf(days: number[]) {
  const weeks: number[] = [];
  for (let end = days.length; weeks.length < WEEKS; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), Math.max(0, end));
    weeks.unshift(week.length ? week.reduce((a, b) => a + b, 0) / week.length : 0);
  }
  const most = Math.max(...weeks, 1e-9);
  return weeks.map((w) => w / most);
}

const used = (week: number | undefined) => (week ?? 0) > 0.02;
/** The outline of the blade. */
function blade(weeks: number[]) {
  const top = (i: number) => r1(used(weeks[i]) ? LOW - 3 - weeks[i]! * (LOW - HIGH - 3) : LOW);
  let d = `M${NECK - 24} ${FOOT}V${HIGH - 5}H${NECK}V${top(0)}`;
  for (let i = 0; i < WEEKS; i++) {
    const [x, y] = [NECK + i * STEP, top(i)];
    d += used(weeks[i]) ? `L${r1(x + STEP * 0.26)} ${y}L${r1(x + STEP * 0.68)} ${y}` : `L${r1(x)} ${y}L${r1(x + STEP)} ${y}`;
    if (i < WEEKS - 1 && (used(weeks[i]) || used(weeks[i + 1]))) d += `L${r1(x + STEP)} ${r1(Math.min(LOW, Math.max(y, top(i + 1)) + 7))}`;
  }
  return `${d}L${TIP - 20} ${LOW}C${TIP - 4} ${LOW} ${TIP} ${LOW + 3} ${TIP} ${LOW + 7}C${TIP} ${LOW + 12} ${TIP - 6} ${FOOT} ${TIP - 20} ${FOOT}Z`;
}
const round = ({ x, y, r }: { x: number; y: number; r: number }) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** How steep a shape is at each place in it, if its edges are rounded off: worked out from how far each place is from the edge. */
function relief(path: Path2D, deep: number) {
  const S = 2;
  const [w, h] = [WIDE * S, TALL * S];
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [w, h];
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.scale(S, S);
  c.fill(path, "evenodd");
  const { data } = c.getImageData(0, 0, w, h);
  const far = Float32Array.from({ length: w * h }, (_, i) => (data[i * 4 + 3]! > 127 ? 1e6 : 0));
  const q = Math.SQRT2;
  // down and across, and then back up
  for (const way of [1, -1]) {
    const [from, to] = way > 0 ? [w + 1, w * h - w - 1] : [w * h - w - 2, w];
    for (let i = from; i !== to; i += way) if (far[i]!) far[i] = Math.min(far[i]!, far[i - way]! + 1, far[i - way * w]! + 1, far[i - way * (w + 1)]! + q, far[i - way * (w - 1)]! + q);
  }
  const high = (i: number) => Math.sin((clamp(far[i]! / S / deep) * Math.PI) / 2) * deep;
  return (x: number, y: number) => {
    const i = Math.round(y * S) * w + Math.round(x * S);
    return i > w && i < w * h - w && far[i] ? ([((high(i + 1) - high(i - 1)) * S) / 2, ((high(i + w) - high(i - w)) * S) / 2] as const) : null;
  };
}

function engrave(c: CanvasRenderingContext2D, pen: Pen, d: string, ends: boolean, live: boolean) {
  const gap = gapOf(pen, 1.6);
  const cut = (path: Path2D, ink: string, from: number, to: number, groove: (x: number, y: number) => readonly [number, number], dark: (x: number, y: number) => number) => {
    clear(c, path);
    const slope = relief(path, 3.6);
    c.fillStyle = ink;
    for (let y = 0; y < TALL; y += gap) {
      const pts: number[] = [];
      for (let x = from; x <= to; x += 0.8) {
        const n = slope(x, y + gap * 0.3);
        if (!n) {
          pts.push(x, y, 0);
          continue;
        }
        const g = groove(x, y);
        pts.push(x, y, fall(pen, dark(x, y) - ((n[0] + g[0]) * 0.62 + (n[1] + g[1]) * 0.72) * 0.6, gap));
      }
      level(c, pts);
    }
  };
  const steel = new Path2D(d);
  // along the blade runs a groove, and the light lies across it in two places
  const mid = mix(LOW, FOOT, 0.34);
  cut(
    steel,
    live ? pen.ink : pen.pale,
    NECK - 26,
    TIP + 1,
    (x, y) => [0, x > NECK - 4 && x < TIP - 16 ? -2.1 * ((y - mid) / 2.4) * Math.exp(-(((y - mid) / 2.4) ** 2)) : 0],
    (x, y) => {
      const u = (x - NECK) / (TIP - NECK);
      return 0.14 + 0.58 * smooth(mid, FOOT, y) + 0.44 * smooth(0.08, 0.34, u) * smooth(0.72, 0.42, u) + 0.26 * smooth(0.8, 1, u) - 0.08 * smooth(LOW, HIGH, y);
    },
  );
  edge(c, steel, live ? pen.ink : pen.pale, 0.85 * pen.unit);
  const bow = new Path2D(round(BOW) + round(HOLE));
  const ink = live ? pen.live : pen.pale;
  clear(c, new Path2D(round(BOW)));
  cut(
    bow,
    ink,
    BOW.x - BOW.r,
    BOW.x + BOW.r,
    (x, y) => {
      const [dx, dy] = [x - BOW.x, y - BOW.y];
      const far = Math.hypot(dx, dy) || 1;
      const k = (1.95 * ((far - BOW.r * 0.8) / 2.3) * Math.exp(-(((far - BOW.r * 0.8) / 2.3) ** 2))) / far;
      return [k * dx, k * dy];
    },
    (x, y) => 0.16 + 0.36 * smooth(-0.3, 0.9, (x - BOW.x + y - BOW.y) / BOW.r),
  );
  edge(c, bow, ink, 0.85 * pen.unit);
  if (!ends) return;
  const plate = new Path2D();
  plate.roundRect(36, 34.5, 46, 23, 3);
  clear(c, plate);
}

export type CutKeyProps = {
  /** What it did on each of the last days, the oldest first. */
  days: number[];
  /** The last few letters of it. */
  ends?: string;
  /** Nobody has used it for so long that it has gone pale. */
  idle?: boolean;
  /** It has been taken out of its place. */
  out?: boolean;
  className?: string;
};
const VIEW = [WIDE, TALL] as const;
export function CutKey({ days, ends, idle, out, className }: CutKeyProps) {
  const d = useMemo(() => blade(weeksOf(days)), [days]);
  const draw = useMemo(() => (c: CanvasRenderingContext2D, pen: Pen) => engrave(c, pen, d, !!ends, !idle), [d, ends, idle]);
  return (
    <span aria-hidden className={className ? `moon-cutkey ${className}` : "moon-cutkey"} data-idle={idle ? "" : undefined} data-out={out ? "" : undefined}>
      <svg focusable="false" viewBox={`0 0 ${WIDE} ${TALL}`} className="moon-cutkey-place">
        <path d={d} />
        <path d={round(BOW)} />
      </svg>
      <span className="moon-cutkey-itself">
        <Engraved view={VIEW} draw={draw} />
        {ends && (
          <svg focusable="false" viewBox={`0 0 ${WIDE} ${TALL}`} className="absolute inset-0">
            <text x={59} y={51.8} className="moon-cutkey-ends">
              {ends}
            </text>
          </svg>
        )}
      </span>
    </span>
  );
}
