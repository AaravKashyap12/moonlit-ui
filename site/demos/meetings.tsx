"use client";

import { useEffect, useRef, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { Meetings } from "@/registry/moonlit/meetings";
import type { Demo } from "./types";
import { part } from "@/site/parts/meetings";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "half") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Halve"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Meetings key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const CAME = [14, 13, 14, 12, 13, 12, 11, 12, 10, 11, 9, 10, 8, 9, 7, 8, 6, 7, 6, 5, 6, 5, 4, 5];
/** Tile: a room that has emptied is held half as often. */
function Tile({ run }: { run: number }) {
  const [half, setHalf] = useState(false);
  useEffect(() => {
    if (!run) return;
    setHalf(true);
    const t = setTimeout(() => setHalf(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[1.9em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={half ? 114 : 227} ms={900} />
        </span>
        hours, for five people
      </p>
      <div className="moon-rooms mt-3 !h-[74px]" style={{ gridTemplateColumns: `repeat(${CAME.length}, 1fr)` }}>
        {CAME.map((n, i) => (
          <span key={i} className="moon-rooms-week" data-out={half && i % 2 ? "" : undefined} style={{ "--v": n / 14, "--late": `${i * 18}ms` } as React.CSSProperties}>
            <span className="moon-rooms-came" />
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
