"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { Pricing, type PricingPlan } from "@/registry/moonlit/pricing";
import type { Demo } from "./types";
import { part } from "@/site/parts/pricing";

const USE: PricingPlan[] = [
  { id: "go", name: "As you go", note: "For the odd letter", each: 3, action: "Start now", features: ["£3 for every thousand", "Nothing in a quiet month", "One address to send from"] },
  { id: "post", name: "Post", note: "For a letter every week", base: 30, included: 20, each: 1.5, action: "Try Post", features: ["Twenty thousand included", "Three addresses", "See who opened it"] },
  { id: "depot", name: "Depot", note: "For a letter every day", base: 90, included: 100, each: 1, action: "Try Depot", features: ["A hundred thousand included", "Your own sending address", "Someone to ring"] },
];
function Proof({ state }: { state: string }) {
  return state === "usage" ? (
    <Pricing key={state} plans={USE} ask="We send" unit={["thousand", "thousand"]} max={160} defaultValue={32} title="Pay for the letters you send." sub="Say how many thousand a month, and see what each plan would really come to." className="mx-auto max-w-[1000px]" />
  ) : (
    <Pricing key={state} className="mx-auto max-w-[1000px]" />
  );
}

const x = (n: number) => 4 + ((n - 1) / 59) * 212;
const y = (c: number) => 78 - (c / 490) * 78;
/** Tile: the mark runs along the cheapest line, from one plan on to the next. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(14);
  useEffect(() => {
    if (!run) return;
    const ts = [44, 14].map((v, i) => setTimeout(() => setN(v), 80 + i * 1500));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const cost = Math.min(8 * n, 120 + 4 * n);
  return (
    <div className="moon-panel w-[252px] px-4 pt-3 pb-3.5 text-[12px]/[17px]">
      <p className="flex items-baseline justify-between text-muted-foreground">
        <span>
          <span className="text-[22px]/[28px] font-[580] tracking-[-0.03em] text-foreground tabular-nums">
            <NumberFlow value={cost} format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }} locales="en-GB" />
          </span>{" "}
          a month
        </span>
        <span className="font-[560] text-(--moon-brand-text)">{n < 30 ? "Team" : "House"}</span>
      </p>
      <svg viewBox="0 0 220 82" className="mt-2 w-full overflow-visible" fill="none" aria-hidden>
        <path d={`M${x(1)} ${y(8)}L${x(60)} ${y(480)}M${x(1)} ${y(124)}L${x(60)} ${y(360)}`} stroke="var(--foreground)" strokeOpacity=".2" strokeWidth="1.4" />
        <path d={`M${x(1)} ${y(8)}L${x(30)} ${y(240)}L${x(60)} ${y(360)}`} stroke="var(--moon-brand)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        <circle r="4.4" fill="var(--moon-brand)" stroke="var(--card)" strokeWidth="2" style={{ offsetPath: `path("M${x(1)} ${y(8)}L${x(30)} ${y(240)}L${x(60)} ${y(360)}")`, offsetDistance: n < 30 ? "22.7%" : "74.5%", transition: "offset-distance 1100ms cubic-bezier(.42,0,.1,1)" }} />
      </svg>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
