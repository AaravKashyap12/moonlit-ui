"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { CallToAction } from "@/registry/moonlit/call-to-action";
import type { Demo } from "./types";
import { part } from "@/site/parts/call-to-action";

const TWENTY_PAST_TWO = new Date(2026, 11, 17, 14, 20);
function Proof({ state }: { state: string }) {
  return <CallToAction key={state} now={state === "now" ? TWENTY_PAST_TWO : undefined} className="mx-auto max-w-[1080px]" />;
}

/** Tile: the time turns over, and the line runs on to it. */
function Tile({ run }: { run: number }) {
  const [later, setLater] = useState(false);
  useEffect(() => {
    if (!run) return;
    setLater(true);
    const t = setTimeout(() => setLater(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-panel w-[256px] px-4 pt-4 pb-5">
      <p className="text-[23px]/[27px] font-[580] tracking-[-0.042em]">
        {later ? "Start tomorrow" : "Start now"},<br />
        and it’s sent by{" "}
        <span className="inline-flex tabular-nums">
          <NumberFlow value={later ? 9 : 14} format={{ minimumIntegerDigits: 2 }} />
          <NumberFlow value={later ? 11 : 31} prefix=":" format={{ minimumIntegerDigits: 2 }} />
        </span>
      </p>
      <div className="relative mt-6 h-3">
        <span className="moon-cta-ticks" style={{ "--minutes": 11 } as React.CSSProperties} />
        <span key={run} className="moon-cta-way" style={run ? undefined : { animation: "none" }} />
        {[0, 18, 55, 100].map((x) => (
          <span key={x} className="moon-cta-dot absolute -top-[5px] !size-[9px]" style={{ left: `calc(${x}% - ${x * 0.09}px)` }} />
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
