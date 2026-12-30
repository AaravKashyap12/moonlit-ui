"use client";

import { useEffect, useState } from "react";
import { CalendarApp } from "@/registry/moonlit/calendar-app";
import type { Demo } from "./types";
import { part } from "@/site/parts/calendar-app";

const NONE: [] = [];
function Proof({ state }: { state: string }) {
  return <CalendarApp key={state} events={state === "empty" ? NONE : undefined} weekend={state === "weekend"} defaultDate="2026-12-14" className="mx-auto max-w-[1220px]" />;
}

/** Two days, before and after room is made in them: [day, from, length, fixed]. */
const WAS = [[0, 20, 20, 1], [0, 58, 24, 0], [0, 104, 20, 0], [1, 34, 24, 0], [1, 76, 22, 1], [1, 112, 18, 0]];
const NOW = [0, 0, 0, 0, 0, 0].map((_, i) => [20, 40, 0, 52, 76, 98][i]);
/** Tile: the loose meetings close up, and the clear stretch opens. */
function Tile({ run }: { run: number }) {
  const [made, setMade] = useState(true);
  useEffect(() => {
    if (!run) return;
    setMade(false);
    const t = setTimeout(() => setMade(true), 1000);
    return () => clearTimeout(t);
  }, [run]);
  const clear = made ? [[0, 64, 72, "3 h"], [1, 0, 52, "2 h 30"]] : [[0, 82, 22, "45 min"], [1, 0, 34, "1 h 30"]];
  return (
    <div className="moon-panel w-[252px] p-3">
      <div className="moon-week" style={{ "--hour": "60px", "--hours": 2.27, "--days": 2, backgroundImage: "none", height: 136 } as React.CSSProperties}>
        <span className="moon-week-line" style={{ "--day": 1 } as React.CSSProperties} />
        {clear.map(([d, f, l, t]) => (
          <span key={d} className="moon-week-at moon-week-clear" data-most="" style={{ "--day": d, "--from": f, "--long": l } as React.CSSProperties}>
            <span>{t}</span>
          </span>
        ))}
        {WAS.map(([d, f, l, fixed], i) => (
          <span key={i} className="moon-week-at p-[2px]" style={{ "--day": d, "--from": made ? NOW[i] : f, "--long": l } as React.CSSProperties}>
            <span className={`block h-full rounded-[6px] ${fixed ? "bg-(--moon-well)" : "bg-card shadow-[0_0_0_1px_var(--moon-border-strong)]"}`} />
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
