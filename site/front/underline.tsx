"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** A pen's line from left to right: points along a shallow curve, each nudged a little, joined smoothly. Seeded, so it is the same on every visit. */
const LINE = (() => {
  const STEPS = 16;
  let a = 7;
  const nudge = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5) * 0.8;
  };
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS, held = i === 0 || i === STEPS ? 0.35 : 1;
    return [3 + t * 194 + nudge() * held, 9 + Math.sin(t * Math.PI) * 2.2 - t * 4.2 + nudge() * held];
  });
  const at = ([x, y]: number[]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const curves = points.slice(1, -1).map((p, i) => ` Q${at(p)} ${at([(p[0] + points[i + 2][0]) / 2, (p[1] + points[i + 2][1]) / 2])}`);
  return `M${at(points[0])}${curves.join("")} L${at(points[STEPS])}`;
})();

/** A line drawn by hand under a word, once, a moment after it has come into view. With reduced motion it is simply there. */
export function Underline({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setDrawn(true);
    let later = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        later = window.setTimeout(() => setDrawn(true), 300);
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(ref.current!);
    return () => {
      io.disconnect();
      clearTimeout(later);
    };
  }, []);
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 200 16" preserveAspectRatio="none" className={cn("pointer-events-none overflow-visible", className)}>
      <path
        d={LINE}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        style={{ strokeDasharray: 1, strokeDashoffset: drawn ? 0 : 1, transition: "stroke-dashoffset 960ms cubic-bezier(0.45, 0, 0.15, 1)" }}
      />
    </svg>
  );
}
