"use client";

import { useEffect, useRef, useState } from "react";
import { Nights } from "@/registry/moonlit/nights";
import { Count } from "@/registry/moonlit/count";
import { NightsView } from "@/registry/moonlit/nights-view";
import type { Demo } from "./types";
import { part } from "@/site/parts/nights";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "eleven") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("eleven"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Nights key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

/** Four weeks of October: when they slept, and when they woke. */
const WEEKS = [
  [23.3, 30.7], [23.9, 30.8], [23.1, 30.6], [24.3, 30.7], [25.1, 32.6], [25.4, 32.4], [23.7, 30.8], [23.2, 30.7], [24.2, 30.8], [23.9, 30.6], [24.5, 30.7], [25.3, 32.7], [25, 32.3],
  [23.5, 30.7], [24, 30.8], [23.2, 30.7], [24.1, 29.2], [24.4, 30.8], [25.2, 32.6], [24.9, 32.4], [23.6, 30.7], [24.2, 29.4], [23.3, 30.8], [24.5, 30.7], [24.1, 30.7], [25.5, 32.7],
].map(([from, to], i) => ({ day: new Date(2026, 9, 5 + i, 12), from, to }));
/** Tile: the bedtime is pulled up, and the lamps go out as it passes them. */
function Tile({ run }: { run: number }) {
  const [bed, setBed] = useState(26.3);
  useEffect(() => {
    if (!run) return;
    setBed(23);
    const t = setTimeout(() => setBed(26.3), 3000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="relative h-[162px] overflow-hidden rounded-[13px]">
        <NightsView className="absolute inset-0" nights={WEEKS} top={21.9} foot={33.1} bed={bed} duration={1700} />
        <p className="absolute start-3 top-[71px] flex items-baseline gap-1.5 text-white">
          <span className="text-[29px]/[34px] font-[540] tracking-[-0.045em] tabular-nums">
            <Count to={WEEKS.filter((n) => n.to - Math.min(n.from, bed) < 7).length} ms={1300} />
          </span>
          <span className="text-[12px] font-[480]">short nights</span>
        </p>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
