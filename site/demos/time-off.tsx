"use client";

import { useEffect, useRef, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { TimeOff } from "@/registry/moonlit/time-off";
import type { Demo } from "./types";
import { part } from "@/site/parts/time-off";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state !== "was") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Spread"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <TimeOff key={state} together={state === "one" ? 1 : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const TEAM = [
  { off: [3, 9, 10], left: 10, to: [15, 19] },
  { off: [1, 6, 7, 13], left: 5, to: [17] },
  { off: [5], left: 15, to: [14, 18, 21] },
];
/** Tile: the pile goes to the weeks that are left. */
function Tile({ run }: { run: number }) {
  const [spread, setSpread] = useState(false);
  useEffect(() => {
    if (!run) return;
    setSpread(true);
    const t = setTimeout(() => setSpread(false), 2300);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[250px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[1.3em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={spread ? 0 : 30} ms={1200} />
        </span>
        days will be lost in March
      </p>
      <div className="mt-3 grid gap-3" style={{ "--n": 23 } as React.CSSProperties}>
        {TEAM.map((p, k) => (
          <div key={k} className="moon-off" style={{ "--pile": "48px" } as React.CSSProperties}>
            <div className="moon-off-row">
              {p.off.flatMap((w) => [0, 1, 2, 3, 4].map((d) => <i key={`${w}${d}`} className="moon-off-day" data-past="" style={{ "--x": w / 23, "--y": d } as React.CSSProperties} />))}
              {Array.from({ length: p.left }, (_, i) => (
                <i key={i} className="moon-off-day" data-loose={spread ? undefined : ""} data-idea={spread ? "" : undefined} style={{ "--x": spread ? p.to[Math.floor(i / 5)] / 23 : Math.floor(i / 5), "--y": i % 5, "--late": `${k * 70 + (p.left - i) * 16}ms` } as React.CSSProperties} />
              ))}
              <span className="moon-off-line" style={{ left: "calc((100% - 48px) * .59)" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
