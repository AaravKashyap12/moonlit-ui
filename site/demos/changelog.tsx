"use client";

import { useEffect, useState } from "react";
import { Changelog } from "@/registry/moonlit/changelog";
import type { Demo } from "./types";
import { part } from "@/site/parts/changelog";

function Proof({ state }: { state: string }) {
  return <Changelog key={state} defaultHave={state === "since" ? "3.9.1" : null} className="mx-auto max-w-[860px]" />;
}

const ROWS = [["4.2", "Faster search"], ["4.1", "Quiet hours"], ["4.0", "One package"], ["3.9", "Repairs"]];
/** Tile: the line moves down as the version you have gets older. */
function Tile({ run }: { run: number }) {
  const [have, setHave] = useState(2);
  useEffect(() => {
    if (!run) return;
    const ts = [1, 3, 2].map((h, i) => setTimeout(() => setHave(h), 100 + i * 900));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="relative w-[244px] text-[13px]/[18px]">
      {ROWS.map(([v, t], i) => (
        <div key={v} className={`flex h-9 items-center gap-3 border-s ps-4 transition-colors duration-500 ${i < have ? "" : "text-(--moon-subtle-foreground)"}`}>
          <span className="relative -ms-4">
            <span className="moon-changelog-dot" style={{ top: -4 }} data-missed={i < have ? "" : undefined} />
          </span>
          <span className="w-8 ps-1 font-[580] tabular-nums">{v}</span>
          {t}
        </div>
      ))}
      <p className="absolute inset-x-0 top-0 flex h-0 items-center gap-2 text-[11.5px] font-[560] whitespace-nowrap text-(--moon-brand-text) before:h-px before:flex-1 before:bg-(--moon-brand) before:opacity-50" style={{ transform: `translateY(${have * 36}px)`, transition: "transform 620ms var(--moon-ease-quiet)" }}>
        You are here
      </p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
