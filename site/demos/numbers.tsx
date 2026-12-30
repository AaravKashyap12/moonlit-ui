"use client";

import { useEffect, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { Numbers, SAMPLE_FIGURES } from "@/registry/moonlit/numbers";
import type { Demo } from "./types";
import { part } from "@/site/parts/numbers";

function Proof({ state }: { state: string }) {
  return <Numbers key={state} figures={state === "two" ? [SAMPLE_FIGURES[0], SAMPLE_FIGURES[3]] : undefined} title={state === "two" ? "Two numbers, and one is a bad one" : undefined} className="mx-auto max-w-[1000px]" />;
}

const LINES = [
  "M0 99L13 98L34 85L36 86L50 76L71 46L92 13L100 0",
  "M0 98L13 88L34 0L40 50L50 63L71 90L100 94",
  "M0 100L13 78L34 60L34.5 28L50 14L71 4L100 0",
];
/** Tile: one hand goes back through all of them. */
function Tile({ run }: { run: number }) {
  const [then, setThen] = useState(false);
  useEffect(() => {
    if (!run) return;
    setThen(true);
    const t = setTimeout(() => setThen(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  const at = then ? 34 : 100;
  const go = "1200ms cubic-bezier(.3,0,.1,1)";
  return (
    <div className="grid w-[250px] grid-cols-[78px_1fr] gap-x-3">
      <div>
        {[[4128, 612], [11, 190], [28, 11]].map(([now, was], i) => (
          <p key={i} className="flex h-[44px] items-end text-[24px]/[26px] font-[590] tracking-[-0.045em] tabular-nums">
            <Count to={then ? was : now} ms={1200} format={(n) => Math.round(n).toLocaleString("en-GB")} />
          </p>
        ))}
      </div>
      <div className="relative">
        {LINES.map((d, i) => (
          <div key={d} className="moon-years-plot !relative !left-0 mt-3 !h-8" style={{ "--ink": i === 2 ? "var(--moon-amber)" : "var(--moon-brand)" } as React.CSSProperties}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={d} className="moon-years-later" />
              <g style={{ clipPath: `inset(-8px ${100 - at}% -8px -8px)`, transition: `clip-path ${go}` }}>
                <path d={`${d}V100H0Z`} className="moon-years-under" />
                <path d={d} className="moon-years-then" />
              </g>
            </svg>
          </div>
        ))}
        <span className="absolute top-2 bottom-0 w-[1.5px] bg-foreground" style={{ left: `${at}%`, transition: `left ${go}` }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
