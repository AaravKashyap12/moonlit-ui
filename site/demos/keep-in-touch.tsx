"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { KeepInTouch, SAMPLE_FRIENDS } from "@/registry/moonlit/keep-in-touch";
import type { Demo } from "./types";
import { part } from "@/site/parts/keep-in-touch";

const WELL = SAMPLE_FRIENDS.slice(3);
function Proof({ state }: { state: string }) {
  return <KeepInTouch key={state} people={state === "well" ? WELL : undefined} className="mx-auto max-w-[760px]" />;
}

const KNOTS = [2, 12, 19, 31, 40, 48, 60];
/** Tile: the loose end is picked up and tied. */
function Tile({ run }: { run: number }) {
  const line = useRef<SVGPathElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const draw = (v: number) => {
      const drop = 34 * (1 - v);
      line.current?.setAttribute("d", `M60 9C72 ${28 - 4 * v} 86 ${9 + drop + 14 - 2 * v} 100 ${9 + drop}`);
      if (end.current) end.current.style.top = `${9 + drop}px`;
    };
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(0);
    draw(0);
    let back: ReturnType<typeof animate> | undefined;
    const go = animate(0, 1, { type: "spring", stiffness: 170, damping: 9.5, mass: 0.9, delay: 0.35, onUpdate: draw });
    const t = setTimeout(() => (back = animate(1, 0, { type: "spring", stiffness: 120, damping: 14, onUpdate: draw })), 2600);
    return () => (go.stop(), back?.stop(), clearTimeout(t));
  }, [run]);
  return (
    <div className="w-[240px]">
      <p className="flex items-baseline justify-between text-[13px] font-[560]">
        Marek <span className="text-[12px] font-[450] text-muted-foreground">usually 16 days</span>
      </p>
      <div className="moon-kept-line mt-5">
        <svg viewBox="0 0 100 50" preserveAspectRatio="none">
          {KNOTS.slice(1).map((k, i) => (
            <path key={k} d={`M${KNOTS[i]} 9Q${(KNOTS[i] + k) / 2} ${9 + (k - KNOTS[i]) * 1.5} ${k} 9`} />
          ))}
          <path ref={line} data-quiet="" />
        </svg>
        {KNOTS.map((k) => (
          <i key={k} className="moon-kept-line-knot" style={{ "--x": k / 100 } as React.CSSProperties} />
        ))}
        <span ref={end} className="moon-kept-line-end" data-quiet="" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
