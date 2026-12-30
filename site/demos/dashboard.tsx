"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { Dashboard } from "@/registry/moonlit/dashboard";
import type { Demo } from "./types";
import { part } from "@/site/parts/dashboard";

function Proof({ state }: { state: string }) {
  return <Dashboard days={state === "empty" ? [] : undefined} className="mx-auto max-w-[1160px]" />;
}

const LINE = [22, 26, 24, 31, 28, 46, 38, 33, 14, 30, 36, 42];
const NOTE: Record<number, string> = { 5: "Newsletter sent", 8: "Shop was down", 11: "Today" };

/** Tile: the cursor runs back along the line and the figure goes with it. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(11);
  useEffect(() => {
    if (!run) return;
    const stops = [8, 5, 11];
    const ts = stops.map((s, i) => setTimeout(() => setAt(s), i * 850));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const x = (i: number) => 4 + (i / 11) * 212;
  const y = (v: number) => 62 - v * 1.1;
  return (
    <div className="moon-panel w-[252px] px-4 pt-3 pb-3 text-[12px]/[17px]">
      <p className="flex justify-between text-muted-foreground">
        Takings <span>{NOTE[at]}</span>
      </p>
      <p className="text-[22px]/[28px] font-[560] tracking-[-0.025em] tabular-nums">
        <NumberFlow value={LINE[at] * 61} format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }} locales="en-GB" />
      </p>
      <svg viewBox="0 0 220 66" className="mt-2 w-full overflow-visible" fill="none" aria-hidden>
        <path d={LINE.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("")} stroke="var(--moon-brand)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        <g style={{ transform: `translateX(${x(at)}px)`, transition: "transform 620ms var(--moon-ease-quiet)" }}>
          <path d="M0 0V66" stroke="var(--foreground)" strokeOpacity=".25" />
        </g>
        <circle r="3.6" fill="var(--moon-brand)" stroke="var(--card)" strokeWidth="2" style={{ transform: `translate(${x(at)}px, ${y(LINE[at])}px)`, transition: "transform 620ms var(--moon-ease-quiet)" }} />
      </svg>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
