"use client";

import { useEffect, useRef, useState } from "react";
import { Count, useGlide } from "@/registry/moonlit/count";
import { Spending } from "@/registry/moonlit/spending";
import type { Demo } from "./types";
import { part } from "@/site/parts/spending";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "small") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Leave out"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Spending key={state} start={state === "over" ? 2380 : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const RUNS = [[3, 0], [96, 1], [5, 0], [14, 1], [24, 0], [4, 0], [3, 0], [19, 0], [5, 0], [8, 1], [3, 0], [27, 0], [4, 0], [16, 0], [3, 0], [5, 0], [21, 0], [4, 0]] as const;
const COLS = 24;
/** Tile: the small things go, the rest close up, and more is left. */
function Tile({ run }: { run: number }) {
  const [out, setOut] = useState(true);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  useEffect(() => {
    if (!run) return;
    setOut(false);
    const t = setTimeout(() => setOut(true), 1000);
    return () => clearTimeout(t);
  }, [run]);
  useGlide(
    RUNS.map(([n]) => (out && n < 6 ? 0 : 1)),
    (w) => {
      const d = ["", "", "", ""];
      const put = (k: number, a: number, b: number) => {
        for (let r = Math.floor(a / COLS); r * COLS < b - 1e-6; r++) d[k] += `M${Math.max(0, a - r * COLS).toFixed(2)} ${r}H${Math.min(COLS, b - r * COLS).toFixed(2)}V${r + 1}H${Math.max(0, a - r * COLS).toFixed(2)}Z`;
      };
      let at = 0;
      RUNS.forEach(([n, fixed], i) => {
        const to = at + n * w[i];
        if (to - at > 0.05) put(fixed, at, to), put(2, at, at + Math.min(1, (to - at) / 2));
        at = to;
      });
      put(3, at, COLS * 12);
      d.forEach((v, k) => paths.current[k]?.setAttribute("d", v));
    },
    850,
    160,
  );
  return (
    <div className="w-[240px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[2.4em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={out ? 279 : 118} ms={1000} format={(n) => `£${Math.round(n)}`} />
        </span>
        left, of £2,640
      </p>
      <div className="moon-pounds mt-3 !cursor-default" style={{ aspectRatio: `${COLS} / 12`, "--cell": `calc(100% / ${COLS})`, "--line": "calc(100% / 12)" } as React.CSSProperties}>
        <svg viewBox={`0 0 ${COLS} 12`} preserveAspectRatio="none" shapeRendering="crispEdges">
          {["moon-pounds-chosen", "moon-pounds-fixed", "moon-pounds-first", "moon-pounds-left"].map((c, k) => (
            <path key={c} ref={(el) => void (paths.current[k] = el)} className={c} />
          ))}
        </svg>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
