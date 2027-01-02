"use client";

import { useEffect, useMemo, useRef } from "react";
import { clear, corners, edge, Engraved, mix, profile, put, rod, swell, turned, watch, type Pen } from "./engraved";
import { cn } from "@/lib/utils";

/*
 * A sand timer in which every grain is counted, and a stack of coins: how long something takes and what it costs, as
 * things you can see the size of.
 *
 * A grain is a fixed share of a second, and as big in one timer as in the next. So a timer that runs six times as long
 * has six times the grains in it, and six times the glass round them. The glass is turned round its neck, half and
 * half, so it can be stood on either end.
 */

/** From the neck to a cap, and how wide the glass is at its widest and at its neck, in a timer about a hundred tall. */
const [HALF, WIDE, NECK] = [42, 23, 1.5];
const CAP = 6.4;
/** How far it is from one grain to the next, in pixels: a whole number of real ones, so they're all drawn alike. */
const STEP = 3;
const wide = (u: number) => NECK + (WIDE - NECK) * (u < 0.34 ? 0.82 + 0.18 * Math.sin((Math.PI / 2) * (u / 0.34)) : (0.5 + 0.5 * Math.cos(Math.PI * ((u - 0.34) / 0.66))) ** 0.86);

/** How many seconds a grain stands for, when the longest wait is this long. */
export const grainFor = (longest: number) => [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((s) => longest / s <= 260) ?? longest / 260;
/** How big a timer for so many grains is. */
const scaleFor = (grains: number) => 1.34 * Math.sqrt(Math.max(11, grains) / 235);

/** Every place for a grain in one half of a glass: lowest first, and then as they lie in a heap, or over the neck with a dip where they run out. */
function places(k: number, up: boolean) {
  const all: { x: number; y: number; at: number }[] = [];
  const foot = HALF * k;
  for (let y = foot - STEP * 0.62, row = 0; y > 2.2; y -= STEP * 0.866, row++) {
    const r = wide(1 - y / foot) * k - STEP * 0.66;
    const off = row % 2 ? STEP / 2 : 0;
    for (let x = -Math.ceil(r / STEP) * STEP + off; x <= r; x += STEP) if (x >= -r) all.push({ x, y: up ? -y : y, at: up ? y - Math.abs(x) * 0.34 : -y + Math.abs(x) * 0.42 });
  }
  return all.sort((a, b) => a.at - b.at || a.x - b.x);
}
/** What it can't hold, in a heap beside it: how many lie along the foot of it, and where they all are. */
const along = (n: number) => ((Math.sqrt(1 + (8 * n) / 1.9) - 1) / 2) * 1.9;
function heap(n: number) {
  const all: { x: number; y: number }[] = [];
  let base = along(n);
  for (let row = 0; all.length < n; row++, base -= 1.9) {
    const many = Math.min(n - all.length, Math.max(1, Math.round(base)));
    for (let i = 0; i < many; i++) all.push({ x: (i - (many - 1) / 2) * STEP, y: -(row * STEP * 0.866 + STEP / 2) });
  }
  return all;
}

const COINS = { 1: [19, 1.5], 10: [17, 1.5], 100: [14, 2.5] } as const;
export type Coin = keyof typeof COINS;
/** The smallest coin that doesn’t make too tall a stack of any of these, in hundredths. */
export const coinFor = (most: number): Coin => (most <= 26 ? 1 : most <= 260 ? 10 : 100);

/** A stack of them, a line for each, and for what's left over as much of a line. */
function Coins({ count, coin }: { count: number; coin: Coin }) {
  const [across, thick] = COINS[coin];
  const whole = Math.min(26, Math.floor(count + 1e-6));
  const part = whole < 26 ? count - Math.floor(count + 1e-6) : 0;
  const pitch = thick + 1.5;
  const tall = Math.ceil((whole + 1) * pitch + 5);
  const nudge = (i: number) => Math.round(Math.sin(i * 7.3 + count) * 2) / 2 + 1.5;
  const y = (i: number) => tall - thick / 2 - i * pitch;
  const top = y(whole - 1) - thick / 2 - 2;
  return (
    <svg aria-hidden focusable="false" width={across + 3} height={tall} viewBox={`0 0 ${across + 3} ${tall}`} className="moon-sand-coins" data-coins={whole}>
      <path strokeWidth={thick} d={Array.from({ length: whole }, (_, i) => `M${nudge(i)} ${y(i)}h${across}`).join("") + (part > 0.0001 ? `M${nudge(whole)} ${y(whole)}h${(across * Math.max(0.12, part)).toFixed(1)}` : "")} />
      {/* the face of the one on top, when there is nothing on it */}
      {whole > 0 && part < 0.0001 && <ellipse cx={nudge(whole - 1) + across / 2} cy={top + 1.5} rx={across / 2} ry={2} strokeWidth={1} />}
    </svg>
  );
}

export type SandTimerProps = {
  /** How many grains there are in it. */
  grains: number;
  /** How much of the sand runs before the first word. */
  first?: number;
  /** How much of it has run. */
  gone?: number;
  /** Coins beside it. */
  coins?: number;
  coin?: Coin;
  /** It can only hold this much of what's asked: full to the top, and the rest lies beside it. */
  over?: number;
  className?: string;
  ref?: React.Ref<HTMLSpanElement>;
};
/** How many grains fill a glass that can't hold what is asked, and how many lie beside it. */
const FULL = 130;
const spilt = (over: number) => Math.min(420, Math.round((FULL * (1 - over)) / Math.max(0.05, over)));
const heapWide = (n: number) => Math.ceil(along(n) * STEP) + 4;
/** How wide and how tall one of them is, with what stands beside it. */
export function sizeOf({ grains, coins = 0, over }: Pick<SandTimerProps, "grains" | "coins" | "over">) {
  const k = scaleFor(over === undefined ? grains : 90);
  const glass = Math.ceil(2 * 26 * k ** 0.9) + 2;
  return { k, glass, wide: glass + (over !== undefined ? heapWide(spilt(over)) : coins > 0 ? 26 : 0), tall: Math.ceil(2 * (HALF * k + CAP)) + 4 };
}

const painters = new WeakMap<Element, (gone: number, turned: number) => void>();
/** Moves the sand in a timer that’s on the page, and turns the timer, in degrees. Nothing else has to know. */
export const pour = (timer: Element, gone: number, turned = 0) => painters.get(timer.querySelector(".moon-sand-timer") ?? timer)?.(gone, turned);

/** A timer, with what it costs beside it. It stands on the foot of its picture. */
export function SandTimer({ grains, first = 0, gone = 1, coins = 0, coin = 1, over, className, ref }: SandTimerProps) {
  const { k, glass, wide: w, tall: h } = sizeOf({ grains, over });
  const box = useRef<HTMLSpanElement>(null);
  const sand = useRef<HTMLCanvasElement>(null);
  const now = useRef(gone);
  const view = useMemo(() => [glass, h] as const, [glass, h]);
  const draw = useMemo(
    () => (c: CanvasRenderingContext2D, pen: Pen) => {
      const H = HALF * k;
      const R = 26 * k ** 0.9;
      const cut = { gap: 1.6, outline: 0.75 };
      c.translate(glass / 2, h - H - CAP - 1);
      const lid = (y: number) => put(c, 0, y, 0, () => turned(c, pen, CAP, profile([[0, R - 1], [0.14, R], [0.5, R], [0.5, R - 1.6], [0.72, R - 1.6], [0.72, R], [0.9, R], [1, R - 0.8]]), { tip: 0.075, ...cut }));
      lid(H);
      for (const q of [-1, 1]) rod(c, pen, [[q * (R - 3.4), -H], [q * (R - 3.4), H + 1]], 1.9, cut);
      const side = (q: number) => Array.from({ length: 81 }, (_, i) => [q * wide(1 - Math.abs(i - 40) / 40) * k, ((i - 40) / 40) * H] as const);
      const body = corners([...side(1), ...side(-1).reverse()]);
      clear(c, body);
      // the glass is only its edges, and what shines in it
      edge(c, body, pen.ink, 0.85);
      c.fillStyle = pen.ink;
      for (const [q, a, b, thick, half] of [[0.84, 0.1, 0.62, 0.7, 1], [0.7, 0.14, 0.44, 0.45, 1], [-0.84, 0.12, 0.5, 0.45, 1], [0.84, 0.08, 0.5, 0.6, -1], [-0.82, 0.1, 0.34, 0.4, -1]] as const)
        swell(c, Array.from({ length: 21 }, (_, i) => [q * wide(mix(a, b, i / 20)) * k, -half * H * (1 - mix(a, b, i / 20)), thick * Math.sin((Math.PI * i) / 20) ** 0.5]).flat(), 0.05);
      lid(-H - CAP);
    },
    [k, glass, h],
  );
  // the grains, which are all that moves
  useEffect(() => {
    const [el, paper] = [box.current!, sand.current!];
    const [up, down] = [places(k, true), places(k, false)];
    const beside = over === undefined ? [] : heap(spilt(over)).map(({ x, y }) => ({ x: (glass + heapWide(spilt(over))) / 2 + x, y: HALF * k + CAP + y }));
    const before = Math.round(grains * first);
    const wait = Math.max(1, grains);
    const paint = (part: number, turned: number) => {
      now.current = part;
      const c = paper.getContext("2d");
      if (!c || !el.offsetWidth) return;
      const real = ((window.devicePixelRatio || 1) * el.getBoundingClientRect().width) / el.offsetWidth || 1;
      const [W, T] = [Math.round(w * real), Math.round(h * real)];
      if (paper.width !== W || paper.height !== T) [paper.width, paper.height] = [W, T];
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, T);
      const css = getComputedStyle(paper);
      const [full, pale] = [css.color, css.textDecorationColor];
      const px = 1 / real;
      const snap = (v: number) => Math.round(v / px) * px;
      c.setTransform(real, 0, 0, real, snap(glass / 2) * real, snap(h - HALF * k - CAP - 1) * real);
      const r = STEP * 0.37;
      const dot = (x: number, y: number, early: boolean) => {
        c.fillStyle = early ? pale : full;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      };
      if (over !== undefined) return [...up, ...down, ...beside].forEach((p) => dot(p.x, p.y, true));
      const run = part * grains;
      const landed = part >= 1 ? grains : Math.floor(run);
      el.dataset.up = String(grains - landed);
      for (let i = 0; i < landed && i < down.length; i++) dot(down[i]!.x, down[i]!.y, i < before);
      for (let i = landed; i < grains && i - landed < up.length; i++) dot(up[i - landed]!.x, up[i - landed]!.y, i < before);
      if (part <= 0 || part >= 1 || turned) return;
      // and those on their way down
      const floor = (down[Math.min(landed, down.length - 1)]?.y ?? 0) - STEP;
      const many = Math.max(1, Math.round(floor / (STEP * 1.6)));
      for (let i = 0; i < many; i++) {
        const t = (i + ((run * Math.min(1, 60 / wait)) % 1)) / many;
        dot(0, t * floor, landed < before);
      }
    };
    painters.set(el, (part, turned) => {
      // picked up, turned, and put down again
      el.style.setProperty("--moon-sand-turn", `${turned.toFixed(1)}deg`);
      el.style.setProperty("--moon-sand-lift", `${(-20 * Math.sin((turned / 180) * Math.PI)).toFixed(1)}px`);
      paint(part, turned);
    });
    paint(now.current, 0);
    const stop = watch(el, () => paint(now.current, 0));
    const grown = setTimeout(() => paint(now.current, 0), 700);
    return () => {
      stop();
      clearTimeout(grown);
      painters.delete(el);
    };
  });
  return (
    <span ref={ref} className={cn("moon-sand", className)}>
      <span ref={box} data-grains={over === undefined ? grains : undefined} data-over={over === undefined ? undefined : ""} className="moon-sand-timer" style={{ width: w, height: h, transformOrigin: `${glass / 2}px ${h - HALF * k - CAP - 1}px` }}>
        <Engraved view={view} draw={draw} style={{ width: glass }} />
        <canvas ref={sand} aria-hidden className="moon-sand-grains" />
      </span>
      {coins > 0 && <Coins count={coins} coin={coin} />}
    </span>
  );
}
