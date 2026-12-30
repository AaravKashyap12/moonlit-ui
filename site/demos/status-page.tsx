"use client";

import { useEffect, useState } from "react";
import { SAMPLE_FAULTS, StatusPage, type StatusFault } from "@/registry/moonlit/status-page";
import type { Demo } from "./types";
import { part } from "@/site/parts/status-page";

const at = (h: number, m: number) => new Date(2026, 11, 31, h, m);
const NOW: StatusFault = { id: "0", what: "Letters are slow", from: at(9, 54), everybody: 12600, why: "We’ve found it, and it’s being mended.", yours: [{ at: at(9, 31), what: "a note" }, { at: at(9, 47), what: "an answer to Pia" }, { at: at(9, 58), what: "a letter to Ines" }, { at: at(10, 9), what: "the December bill" }] };
const PARTS = [{ name: "Sending", ok: false }, { name: "Reading", ok: true }, { name: "Signing in", ok: true }, { name: "Files", ok: true }];
const FAR = SAMPLE_FAULTS.map((f) => ({ ...f, yours: f.yours.map(({ went: _, ...m }) => m) }));
function Proof({ state }: { state: string }) {
  const its = { now: { faults: [NOW, ...SAMPLE_FAULTS], parts: PARTS }, untouched: { faults: FAR }, never: { faults: [] } }[state];
  return <StatusPage key={state} {...its} className="mx-auto max-w-[860px]" />;
}

const MARKS = [[0.06, 0], [0.13, 0], [0.38, 0.2], [0.47, 0.13], [0.6, 0.05], [0.8, 0], [0.9, 0]] as const;
/** Tile: yours, and then everybody's. */
function Tile({ run }: { run: number }) {
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (!run) return;
    setAll(true);
    const t = setTimeout(() => setAll(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[248px]">
      <p className="text-[13px]/[18px]">
        <span className="font-[570]">{all ? "41,200 people." : "Three of yours were held up."}</span> <span className="text-muted-foreground">{all ? "You were one of them." : ""}</span>
      </p>
      <div className="moon-fault mt-4 !h-[72px]" data-all={all ? "" : undefined}>
        <span className="moon-fault-band" style={{ "--a": 0.3, "--b": 0.68 } as React.CSSProperties} />
        <svg className="moon-fault-crowd" viewBox="0 0 40 44" preserveAspectRatio="none">
          {Array.from({ length: 40 }, (_, i) => {
            const h = 24 + 7 * Math.sin(i / 5) + 5 * Math.sin(i * 1.9);
            const bad = i > 11 && i < 27;
            return (
              <g key={i}>
                <rect x={i + 0.14} y={44 - h} width=".72" height={h} fill="color-mix(in oklab, var(--muted-foreground) 26%, var(--card))" />
                {bad && <rect x={i + 0.14} y={44 - h} width=".72" height={h * 0.36} fill="var(--moon-amber)" />}
              </g>
            );
          })}
        </svg>
        {MARKS.map(([x, w]) => (
          <span key={x} className="contents">
            <span className="moon-fault-mark" data-hit={w ? "" : undefined} style={{ "--x": x, "--k": w > 0.15 ? 2 : w > 0.1 ? 1 : 0 } as React.CSSProperties} />
            {w > 0 && <span className="moon-fault-wait" style={{ "--x": x, "--w": w, "--k": w > 0.15 ? 2 : w > 0.1 ? 1 : 0 } as React.CSSProperties} />}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
