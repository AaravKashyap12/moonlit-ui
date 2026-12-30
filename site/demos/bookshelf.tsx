"use client";

import { useEffect, useRef, useState } from "react";
import { Bookshelf, SAMPLE_BOOKS } from "@/registry/moonlit/bookshelf";
import { Count } from "@/registry/moonlit/count";
import type { Demo } from "./types";
import { part } from "@/site/parts/bookshelf";

const FEW = SAMPLE_BOOKS.slice(0, 6);
function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "given") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.startsWith("Give away"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Bookshelf key={state} books={state === "few" ? FEW : undefined} buys={state === "few" ? 1 : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const SPINES = [[17, 104, "#2f4a6d"], [13, 92, "#c9973f"], [22, 112, "#26282e"], [15, 98, "#a23b2d"], [11, 88, "#ddd2b8"], [25, 116, "#3f6b57"], [14, 100, "#4a6985"], [19, 108, "#7a4a63"], [12, 90, "#a5502f"], [16, 103, "#26282e"], [21, 110, "#c9973f"], [13, 96, "#2f4a6d"]] as const;
/** Tile: a little more each night, and the years move along. */
function Tile({ run }: { run: number }) {
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!run) return;
    setMore(true);
    const t = setTimeout(() => setMore(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  const month = (n: number) => new Date(2027, Math.round(n), 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  return (
    <div className="w-[236px]">
      <p className="text-[21px]/[27px] font-[580] tracking-[-0.032em] tabular-nums">
        <Count to={more ? 17 : 31} ms={900} format={month} />
      </p>
      <div className="relative mt-4 flex h-[116px] items-end border-b-[5px] border-[color-mix(in_oklab,var(--foreground)_16%,var(--card))]">
        {SPINES.map(([w, h, c], i) => (
          <span key={i} className="moon-shelf-spine shrink-0" style={{ "--h": `${h}px`, "--cloth": c, "--ink": c === "#ddd2b8" ? "#2c2a25" : "#f1ead8", width: w } as React.CSSProperties} />
        ))}
        {["2028", "2029"].map((y, i) => (
          <span key={y} className="moon-shelf-year" style={{ bottom: -24, transform: `translateX(${[more ? 118 : 67, more ? 214 : 155][i]}px)`, transition: "transform 700ms cubic-bezier(.2,.8,.12,1)" }}>
            {i && more ? "" : y}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
