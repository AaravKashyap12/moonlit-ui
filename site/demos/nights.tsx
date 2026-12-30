"use client";

import { useEffect, useRef, useState } from "react";
import { Nights } from "@/registry/moonlit/nights";
import { Count } from "@/registry/moonlit/count";
import type { Demo } from "./types";
import { part } from "@/site/parts/nights";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "eleven") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("eleven"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Nights key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const ROWS = [
  [0.3, 0.86], [0.42, 0.88], [0.24, 0.84], [0.5, 0.86], [0.62, 1], [0.58, 0.97], [0.34, 0.85], [0.28, 0.86], [0.46, 0.88], [0.4, 0.84], [0.55, 0.88], [0.66, 1], [0.52, 0.96], [0.36, 0.86], [0.44, 0.87], [0.3, 0.85], [0.5, 0.86], [0.48, 0.88],
];
/** Tile: the bedtime is pulled up, and the nights get their beginning back. */
function Tile({ run }: { run: number }) {
  const [bed, setBed] = useState(0.27);
  useEffect(() => {
    if (!run) return;
    setBed(0.7);
    const t = setTimeout(() => setBed(0.27), 700);
    return () => clearTimeout(t);
  }, [run]);
  const short = ROWS.filter(([a, b]) => b - Math.min(a, bed) < 0.55).length;
  return (
    <div className="w-[240px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={short} ms={900} />
        </span>
        short nights
      </p>
      <div className="moon-nights mt-2 !h-[112px] !cursor-default" style={{ "--n": ROWS.length } as React.CSSProperties}>
        {ROWS.map(([a, b], i) => {
          const style = { "--x": (i + 0.5) / ROWS.length, "--a": a, "--b": b, "--c": Math.min(a, bed), "--late": `${i * 22}ms` } as React.CSSProperties;
          return (
            <span key={i} className="contents">
              <i className="moon-nights-more" data-none={a <= bed ? "" : undefined} style={style} />
              <i className="moon-nights-night" data-enough={b - Math.min(a, bed) >= 0.55 ? "" : undefined} style={style} />
            </span>
          );
        })}
        <span className="moon-nights-bed !cursor-default" style={{ top: `calc(${bed * 100}% - 11px)`, transition: "top 700ms cubic-bezier(.2,.8,.12,1)" }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
