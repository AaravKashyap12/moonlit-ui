"use client";

import { useEffect, useState } from "react";
import { Availability, SAMPLE_PEOPLE } from "@/registry/moonlit/availability";
import type { Demo } from "./types";
import { part } from "@/site/parts/availability";

const NEAR = [SAMPLE_PEOPLE[0], SAMPLE_PEOPLE[1], SAMPLE_PEOPLE[4]];
function Proof({ state }: { state: string }) {
  return <Availability key={state} people={state === "near" ? NEAR : undefined} className="mx-auto max-w-[860px]" />;
}

const DAYS = [
  [0, 9, 18],
  [-5, 9, 17.5],
  [8, 9, 18],
] as const;
/** Tile: it is somebody else's turn. */
function Tile({ run }: { run: number }) {
  const [turn, setTurn] = useState(false);
  useEffect(() => {
    if (!run) return;
    setTurn(true);
    const t = setTimeout(() => setTurn(false), 1800);
    return () => clearTimeout(t);
  }, [run]);
  const at = turn ? 12 : 14;
  return (
    <div className="w-[250px]">
      <p className="text-[13.5px]/[19px]">
        <span className="font-[570]">{turn ? "Pia gets up, and Noor stays" : "Noor, at ten at night, again"}</span>
      </p>
      <div className="relative mt-4 grid gap-3 pb-1">
        {DAYS.map(([shift, a, b]) => {
          const [s, e] = [a - shift, b - shift];
          return (
            <span key={shift} className="relative block h-5 overflow-hidden rounded-[4px] bg-[color-mix(in_oklab,var(--foreground)_11%,var(--card))]">
              <span className="moon-noon-part" style={{ "--a": (6.5 - shift) / 24, "--b": (22.5 - shift) / 24 } as React.CSSProperties} />
              <span className="moon-noon-part" data-is="work" style={{ "--a": s / 24, "--b": e / 24 } as React.CSSProperties} />
            </span>
          );
        })}
        <span className="absolute -top-1.5 -bottom-0.5 rounded-[5px] bg-foreground/10 shadow-[inset_0_0_0_1.75px_var(--foreground)]" style={{ left: `${(at / 24) * 100}%`, width: `${100 / 24}%`, transition: "left 800ms cubic-bezier(.2,.8,.12,1)" }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
