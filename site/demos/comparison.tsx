"use client";

import { useEffect, useState } from "react";
import { Comparison } from "@/registry/moonlit/comparison";
import type { Demo } from "./types";
import { part } from "@/site/parts/comparison";

function Proof({ state }: { state: string }) {
  return <Comparison key={state} defaultMatters={state === "them" ? ["join", "tables", "large", "fast"] : state === "us" ? ["off", "find", "help", "price"] : undefined} className="mx-auto max-w-[900px]" />;
}

const WON = [0, 2, 1, 2, 2];
/** Tile: what matters goes on the piles, and one of them grows. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(5);
  useEffect(() => {
    if (!run) return;
    setN(0);
    const ts = WON.map((_, i) => setTimeout(() => setN(i + 1), 260 + i * 340));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const won = [0, 1, 2].map((c) => WON.slice(0, n).filter((w) => w === c).length);
  return (
    <div className="w-[244px]">
      <p className="text-[21px]/[27px] font-[590] tracking-[-0.034em]">{n < 5 ? "For you, it’s…" : "For you, it’s Barge"}</p>
      <div className="mt-3 grid grid-cols-3">
        {["Us", "Tallywick", "Barge"].map((name, c) => (
          <div key={name}>
            <div className="moon-better-stack" data-ahead={n === 5 && c === 2 ? "" : undefined} style={{ "--of": 6 } as React.CSSProperties}>
              {Array.from({ length: won[c] }, (_, i) => (
                <i key={i} className="!h-[14px] !w-[46px]" />
              ))}
            </div>
            <p className="mt-2 text-[12.5px] font-[560]">{name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
