"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * A few hand-drawn marks, drawn once like the last stroke on a proof.
 * Paths are made here: a straight or curved guide is sampled every few units,
 * each point is nudged by a seeded random amount (so a mark is the same on
 * every visit and never "boils"), and the points are joined with smooth curves.
 * Every mark is decorative: aria-hidden, no pointer events, and under reduced
 * motion it simply appears finished.
 */

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];

/** Sample a guide curve and give it a steady, human wobble. */
function wobble(guide: (t: number) => Pt, { seed = 1, steps = 18, jitter = 0.9 } = {}): string {
  const rand = seeded(seed);
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const [x, y] = guide(i / steps);
    const edge = i === 0 || i === steps ? 0.35 : 1;
    pts.push([x + (rand() - 0.5) * jitter * edge, y + (rand() - 0.5) * jitter * edge]);
  }
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
}

/** Starts the draw once: after `delay` ms, or when scrolled into view if `inView`. */
function useDraw(delay: number, inView: boolean) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDrawn(true);
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    if (!inView) {
      t = setTimeout(() => setDrawn(true), delay);
      return () => clearTimeout(t);
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          t = setTimeout(() => setDrawn(true), delay);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
  }, [delay, inView]);
  return { ref, drawn };
}

function stroke(drawn: boolean, ms: number, delay = 0): React.CSSProperties {
  return {
    strokeDasharray: 1,
    strokeDashoffset: drawn ? 0 : 1,
    transition: `stroke-dashoffset ${ms}ms cubic-bezier(0.45, 0, 0.15, 1) ${delay}ms`,
  };
}

/**
 * A pencil rule under "beautifully", pressed and let go: it swells from a fine
 * start and thins again, and lifts over the tail of the f and before the y,
 * where a careful hand would. It is a shape, not a stroke, and is drawn on by
 * the CSS around it, so it never waits for JavaScript.
 */
const RULE = (() => {
  // slow unevenness, the way a hand leans and eases, with no corners in it
  const lean = (t: number, a: number) => Math.sin(t * 23 + a) * 0.6 + Math.sin(t * 51 + a * 2.3) * 0.4;
  // where the pencil is down, along the word, and how hard
  return [[0.004, 0.562, 3.1], [0.646, 0.886, 2]]
    .map(([from, to, press]) => {
      const top: string[] = [];
      const foot: string[] = [];
      const n = Math.round((to - from) * 130);
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const t = from + (to - from) * k;
        const y = 9 + Math.sin(t * Math.PI) * 2.2 - t * 4.2 + lean(t, 1) * 0.16;
        const w = (0.45 + press * Math.sin(Math.PI * k ** 0.8) ** 0.85 * (1 + lean(t, 4) * 0.07)) / 2;
        const x = (t * 200).toFixed(1);
        top.push(`${x} ${(y - w).toFixed(2)}`);
        foot.unshift(`${x} ${(y + w).toFixed(2)}`);
      }
      return `M${top.join("L")}L${foot.join("L")}Z`;
    })
    .join("");
})();
export function PencilRule({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 16" preserveAspectRatio="none" className={cn("pointer-events-none overflow-visible", className)}>
      <path d={RULE} fill="currentColor" />
    </svg>
  );
}

/** A pen underline, a touch heavier at the start and lifting at the end. */
export function HandUnderline({
  delay = 1000,
  inView = false,
  className,
  seed = 7,
}: {
  delay?: number;
  inView?: boolean;
  className?: string;
  seed?: number;
}) {
  const { ref, drawn } = useDraw(delay, inView);
  const d = useMemo(() => wobble((t) => [3 + t * 194, 9 + Math.sin(t * Math.PI) * 2.2 - t * 4.2], { seed, steps: 16, jitter: 0.8 }), [seed]);
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 200 16" preserveAspectRatio="none" className={cn("pointer-events-none overflow-visible", className)}>
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        style={stroke(drawn, 960)}
      />
    </svg>
  );
}

/**
 * A loose pencil ring around something worth looking at: it starts at the
 * upper left, runs round once and overshoots its own start, the way a hand
 * circles a fault on a proof. Its box is 5:3; place it over the thing it marks.
 */
export function HandRing({ delay = 160, inView = true, className, seed = 5 }: { delay?: number; inView?: boolean; className?: string; seed?: number }) {
  const { ref, drawn } = useDraw(delay, inView);
  const d = useMemo(
    () =>
      wobble(
        (t) => {
          const a = Math.PI * (1.15 + t * 2.18);
          const r = 1 - 0.06 * t;
          return [50 + 46 * r * Math.cos(a), 30 + 26 * r * Math.sin(a)];
        },
        { seed, steps: 22, jitter: 1.1 },
      ),
    [seed],
  );
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 100 60" className={cn("pointer-events-none overflow-visible", className)}>
      <path d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" style={stroke(drawn, 1100)} />
    </svg>
  );
}

/** A curved pencil arrow; the shaft draws, then the head. */
export function HandArrow({
  delay = 200,
  inView = true,
  className,
  flip = false,
  seed = 3,
}: {
  delay?: number;
  inView?: boolean;
  className?: string;
  flip?: boolean;
  seed?: number;
}) {
  const { ref, drawn } = useDraw(delay, inView);
  const shaft = useMemo(() => wobble((t) => [4 + t * 50, 6 + t * 26 - Math.sin(t * Math.PI) * 14], { seed, steps: 14, jitter: 0.7 }), [seed]);
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 64 40" className={cn("pointer-events-none overflow-visible", flip && "-scale-x-100", className)}>
      <path d={shaft} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" style={stroke(drawn, 760)} />
      <path d="M44 31 L58 32 L56 19" pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" style={stroke(drawn, 300, 660)} />
    </svg>
  );
}
