"use client";

import { useEffect, useState } from "react";
import { Booking } from "@/registry/moonlit/booking";
import type { Demo } from "./types";
import { part } from "@/site/parts/booking";

const gone = async () => {
  await new Promise((r) => setTimeout(r, 400));
  throw new Error("");
};
function Proof({ state }: { state: string }) {
  return <Booking key={state} defaultTime={state === "tight" ? "10:00" : "11:30"} defaultFree={state === "tight" ? ["09:00", "14:00"] : undefined} defaultTravel={state === "tight" ? 60 : undefined} onBook={state === "taken" ? gone : undefined} className="mx-auto max-w-[1040px]" />;
}

const ROWS = [
  ["09:00", 0.16, 0],
  ["11:00", 0.42, 0.09],
  ["14:00", 0.6, 0.015],
] as const;
/** Tile: further away, and each of them grows at both ends. */
function Tile({ run }: { run: number }) {
  const [far, setFar] = useState(false);
  useEffect(() => {
    if (!run) return;
    setFar(true);
    const t = setTimeout(() => setFar(false), 1500);
    return () => clearTimeout(t);
  }, [run]);
  const w = far ? 0.15 : 0.08;
  return (
    <div className="w-[256px]">
      {ROWS.map(([t, a, late], i) => (
        <div key={t} className="moon-booking-row h-10 cursor-default grid-cols-[40px_1fr] gap-x-2 px-2" data-checked={i === 2 ? "" : undefined}>
          <span className="text-[13px] font-[570] tabular-nums">{t}</span>
          <span className="relative h-[22px]">
            <span className="moon-booking-way" style={{ "--a": a - w, "--b": a } as React.CSSProperties} />
            <span className="moon-booking-way" data-home="" style={{ "--a": a + late + 0.15, "--b": a + late + 0.15 + w } as React.CSSProperties} />
            <span className="moon-booking-late" style={{ "--a": a, "--b": a + late } as React.CSSProperties} />
            <span className="moon-booking-there" style={{ "--a": a + late, "--b": a + late + 0.15 } as React.CSSProperties} />
          </span>
        </div>
      ))}
      <p className="mt-2 px-2 text-[13px]/[18px] text-muted-foreground tabular-nums">
        Leave at <span className="font-[560] text-foreground">{far ? "13:00" : "13:35"}</span>, home by <span className="font-[560] text-foreground">{far ? "15:32" : "14:57"}</span>
      </p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
