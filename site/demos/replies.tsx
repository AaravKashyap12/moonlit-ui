"use client";

import { useEffect, useRef, useState } from "react";
import { Count, useGlide } from "@/registry/moonlit/count";
import { Replies, SAMPLE_REPLIES } from "@/registry/moonlit/replies";
import type { Demo } from "./types";
import { part } from "@/site/parts/replies";

const NONE = SAMPLE_REPLIES.filter((r) => r.answered);
function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "three") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("three"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Replies key={state} replies={state === "none" ? NONE : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const CAME = [4, 9, 13, 18, 22, 27, 31, 36, 40, 45, 52, 58, 63, 67, 74, 80, 86, 93];
const WENT = [5, 11, 30, 19, 24, 60, 32, 38, 78, 46, 53, 90, 64, 69, 75, 98, 87, 95];
const LOOKS = [16, 50, 84];
/** Tile: the lines gather. */
function Tile({ run }: { run: number }) {
  const [three, setThree] = useState(true);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  useEffect(() => {
    if (!run) return;
    setThree(false);
    const t = setTimeout(() => setThree(true), 1100);
    return () => clearTimeout(t);
  }, [run]);
  useGlide(
    three ? CAME.map((c) => LOOKS.find((l) => l >= c) ?? 100) : WENT,
    (v) => v.forEach((b, i) => lines.current[i]?.setAttribute("d", `M${CAME[i]} 2C${CAME[i]} 46 ${b.toFixed(1)} 52 ${b.toFixed(1)} 98`)),
    800,
    300,
  );
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[1.3em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={three ? 15 : 51} ms={1000} />
        </span>
        times you stopped to answer
      </p>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-2 h-[104px] w-full overflow-visible">
        {CAME.map((c, i) => (
          <path key={c} ref={(el) => void (lines.current[i] = el)} className="moon-replies-line" data-soon={i % 3 ? "" : undefined} />
        ))}
      </svg>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
