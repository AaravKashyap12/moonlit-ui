"use client";

import { useEffect, useRef, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { Owed, SAMPLE_BILLS } from "@/registry/moonlit/owed";
import type { Demo } from "./types";
import { part } from "@/site/parts/owed";

const PAID = SAMPLE_BILLS.filter((b) => b.paid);
function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "sooner") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Ask for it"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Owed key={state} bills={state === "paid" ? PAID : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const SLABS = [[0, 6, 0], [6, 9, 22], [15, 5, 4], [22, 14, 0], [31, 8, 30], [40, 6, 6], [48, 12, 0], [57, 7, 24], [66, 15, 3], [76, 8, 0], [84, 10, 6]] as const;
const ALL = SLABS.reduce((n, [, h]) => n + h, 0);
/** Tile: the pile draws in. */
function Tile({ run }: { run: number }) {
  const [soon, setSoon] = useState(false);
  useEffect(() => {
    if (!run) return;
    setSoon(true);
    const t = setTimeout(() => setSoon(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  const give = soon ? 6 : 15;
  let y = 0;
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[2.9em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={soon ? 3010 : 7330} ms={1000} format={(n) => `£${Math.round(n).toLocaleString("en-GB")}`} />
        </span>
        is out today
      </p>
      <div className="moon-owed mt-3 h-[112px] !cursor-default">
        {SLABS.map(([a, h, late], i) => {
          const top = y;
          y += h;
          const due = Math.min(100, a + give);
          return (
            <span key={a} className="moon-owed-slab" data-out={a + give + late >= 100 ? "" : undefined} style={{ "--y": top / ALL, "--h": h / ALL, "--late": `${i * 26}ms` } as React.CSSProperties}>
              <i data-kind="late" style={{ "--a": due / 100, "--b": Math.min(100, due + late) / 100 } as React.CSSProperties} />
              <i data-kind="agreed" style={{ "--a": a / 100, "--b": due / 100 } as React.CSSProperties} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
