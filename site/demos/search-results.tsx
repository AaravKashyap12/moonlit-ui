"use client";

import { useEffect, useState } from "react";
import { SearchResults } from "@/registry/moonlit/search-results";
import type { Demo } from "./types";
import { part } from "@/site/parts/search-results";

const ASKED: Record<string, string> = { few: "brass reading lamp under £60", none: "red brass lamp for the garden", many: "lamp" };
function Proof({ state }: { state: string }) {
  return <SearchResults key={state} defaultQuery={ASKED[state]} className="mx-auto max-w-[1040px]" />;
}

/** Tile: one word is lifted out, and the rest comes back. */
function Tile({ run }: { run: number }) {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOff(true);
    const t = setTimeout(() => setOff(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[258px]">
      <div className="flex gap-1.5">
        <span className="moon-search-word" data-off={off ? "" : undefined} data-blame={off ? undefined : ""}>
          <span className="text-[13.5px]/[19px] font-[560]">brass</span>
          <span className="text-[11.5px]/[15px] text-(--moon-brand-text)">{off ? "Put it back" : "7 without it"}</span>
        </span>
        <span className="moon-search-word">
          <span className="text-[13.5px]/[19px] font-[560]">reading lamp</span>
          <span className="text-[11.5px]/[15px] text-muted-foreground">4 without it</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {["Quay", "Harbour", "Night shift", "Schoolroom"].map((t, i) => (
          <span key={t} className="moon-search-item moon-panel px-2.5 py-2 text-[12.5px]/[17px] font-[540]" data-ghost={i && !off ? "" : undefined} style={{ opacity: i && !off ? 0.45 : 1, transition: "opacity 460ms" }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
