"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { Crowd } from "@/registry/moonlit/crowd";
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

/** Tile: more people come, and at fifteen another plan is the better one. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(9);
  useEffect(() => {
    if (!run) return;
    const ts = [19, 9].map((v, i) => setTimeout(() => setN(v), 120 + i * 2600));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const house = n > 14;
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="moon-panel overflow-hidden pt-3 pb-1.5 text-[12.5px]/[17px]">
        <p className="flex items-baseline gap-1.5 px-3.5 text-muted-foreground">
          <span className="text-[27px]/[30px] font-[580] tracking-[-0.04em] text-foreground tabular-nums">
            <NumberFlow value={house ? 60 + 4 * n : 8 * n} format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }} locales="en-GB" />
          </span>
          a month for {n}
        </p>
        <Crowd className="mt-2.5 h-[86px]" here={n} room={24} margin={14} tall={72} />
        <div className="moon-pricing-ground" style={{ "--edge": "14px", "--cells": 24 } as React.CSSProperties}>
          {[["Team", 0, 14], ["House", 14, 24]].map(([name, a, b]) => (
            <span key={name} className="moon-pricing-stretch" data-on={(name === "House") === house ? "" : undefined} style={{ "--a": a, "--b": b, "--name": "40px" } as React.CSSProperties}>
              <span>
                <b>{name}</b>
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
