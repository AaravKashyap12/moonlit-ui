"use client";

import { useEffect, useState } from "react";
import { SAMPLE_LEGS, Trip } from "@/registry/moonlit/trip";
import type { Demo } from "./types";
import { part } from "@/site/parts/trip";

const LAST = SAMPLE_LEGS.map((l) => (l.by === "boat" ? { ...l, later: [] } : l));
function Proof({ state }: { state: string }) {
  return <Trip key={state} legs={state === "lost" ? LAST : undefined} defaultLate={state === "plan" ? undefined : 40} className="mx-auto max-w-[860px]" />;
}

const PLAN = [[0, 0.2], [0.25, 0.44], [0.5, 0.72], [0.75, 0.82]] as const;
const LATE = [[0, 0.2], [0.36, 0.55], [0.68, 0.9], [0.92, 0.99]] as const;
/** Tile: the first is late, and all of it goes. */
function Tile({ run }: { run: number }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!run) return;
    setLate(true);
    const t = setTimeout(() => setLate(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  const now = late ? LATE : PLAN;
  return (
    <div className="w-[250px]">
      <p className="text-[21px]/[27px] font-[590] tracking-[-0.034em] tabular-nums">{late ? "22:40" : "18:40"}</p>
      <p className="text-[12.5px] text-muted-foreground">{late ? "27 minutes late, and the boat had gone" : "The first train can be 26 min late"}</p>
      <div className="mt-3 grid gap-[9px]">
        {now.map(([a, b], i) => (
          <span key={i} className="moon-trip-line !relative !bottom-0 !left-0 block !h-[17px]" style={{ "--late": `${i * 70}ms` } as React.CSSProperties}>
            <span className="moon-trip-gone" style={{ "--a": PLAN[i][0], "--b": PLAN[i][1], opacity: late && i ? 1 : 0 } as React.CSSProperties} />
            <span className="moon-trip-ride" data-is={late && i ? "later" : undefined} style={{ "--a": a, "--b": b } as React.CSSProperties} />
            {i === 0 && <span className="moon-trip-over" style={{ "--a": 0.2, "--b": late ? 0.27 : 0.2 } as React.CSSProperties} />}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
