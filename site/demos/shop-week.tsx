"use client";

import { useEffect, useRef, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { ShopWeek } from "@/registry/moonlit/shop-week";
import type { Demo } from "./types";
import { part } from "@/site/parts/shop-week";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "closed") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Close the slow"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <ShopWeek key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const DAYS = [
  [12, 34, 26, 52, 74, 88, 61, 38, 30, 14],
  [10, 22, 40, 66, 92, 80, 58, 34, 18, 9],
];
const COST = 30;
/** Tile: shutters come across the slow hours. */
function Tile({ run }: { run: number }) {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!run) return;
    setShut(true);
    const t = setTimeout(() => setShut(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[2.4em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={shut ? 429 : 358} ms={900} format={(n) => `£${Math.round(n)}`} />
        </span>
        made in two days
      </p>
      {DAYS.map((day, k) => (
        <div key={k} className="moon-shop-day mt-3">
          {day.map((v, i) => (
            <span key={i} className="moon-shop-hour" style={{ "--x": i / 10, "--w": 0.1 } as React.CSSProperties}>
              <i data-kind="cost" style={{ "--a": 0, "--b": Math.min(v, COST) / 100 } as React.CSSProperties} />
              <i data-kind={v < COST ? "short" : "made"} style={{ "--a": Math.min(v, COST) / 100, "--b": Math.max(v, COST) / 100 } as React.CSSProperties} />
            </span>
          ))}
          <span className="moon-shop-shutter" data-side="start" style={{ "--to": shut ? (k ? 0.2 : 0.1) : 0, "--late": `${k * 90}ms`, borderInlineEndWidth: shut ? undefined : 0 } as React.CSSProperties} />
          <span className="moon-shop-shutter" data-side="end" style={{ "--to": shut ? (k ? 0.2 : 0.1) : 0, "--late": `${k * 90}ms`, borderInlineStartWidth: shut ? undefined : 0 } as React.CSSProperties} />
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
