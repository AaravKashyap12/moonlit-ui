"use client";

import { useEffect, useState } from "react";
import { ApiKeys, SAMPLE_KEYS } from "@/registry/moonlit/api-keys";
import type { Demo } from "./types";
import { part } from "@/site/parts/api-keys";

const BUSY = SAMPLE_KEYS.filter((k) => k.calls.at(-1) || k.calls.at(-2));
const NONE: typeof SAMPLE_KEYS = [];
function Proof({ state }: { state: string }) {
  return <ApiKeys key={state} keys={state === "tidy" ? BUSY : state === "none" ? NONE : undefined} className="mx-auto max-w-[900px]" />;
}

/** Tile: the ones nobody uses are switched off. */
function Tile({ run }: { run: number }) {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOff(true);
    const t = setTimeout(() => setOff(false), 1800);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="grid w-[248px] gap-3">
      {[SAMPLE_KEYS[0], SAMPLE_KEYS[4], SAMPLE_KEYS[3], SAMPLE_KEYS[2]].map((k, i) => {
        const idle = i % 2 === 1;
        const few = k.calls.filter((_, d) => d % 2 === 0);
        const most = Math.max(...few);
        const from = few.findLastIndex((c) => c > 0) + 1;
        return (
          <div key={k.id}>
            <p className="flex justify-between text-[12.5px]/[17px] font-[550]">
              <span className="transition-colors duration-300" style={{ color: off && idle ? "var(--muted-foreground)" : undefined }}>
                {k.name}
              </span>
              {idle && <span className="font-[450] text-muted-foreground">{off ? "Off" : "Not used"}</span>}
            </p>
            <span className="moon-api-strip !h-[19px]" data-off={off && idle ? "" : undefined}>
              <svg viewBox={`0 0 ${few.length} 34`} preserveAspectRatio="none">
                {few.map((c, d) => c > 0 && <rect key={d} x={d + 0.12} width=".76" y={34 - (c / most) * 32} height={(c / most) * 32} />)}
              </svg>
              {idle && <span className="moon-api-quiet" style={{ "--from": from / few.length } as React.CSSProperties} />}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
