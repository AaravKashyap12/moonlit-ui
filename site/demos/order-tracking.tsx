"use client";

import { useEffect, useState } from "react";
import { OrderTracking, SAMPLE_PROMISES, type OrderPromise } from "@/registry/moonlit/order-tracking";
import type { Demo } from "./types";
import { part } from "@/site/parts/order-tracking";

const at = (h: number, m = 0) => new Date(2027, 0, 15, h, m);
const NEW: OrderPromise = { said: at(12, 34), from: at(14), to: at(16), when: "When the van broke down", why: "The van stopped at Keynsham, and another has gone to meet it." };
function Proof({ state }: { state: string }) {
  if (state === "late") return <OrderTracking key={state} promises={[...SAMPLE_PROMISES, NEW]} now={at(12, 41)} className="mx-auto max-w-[1000px]" />;
  if (state === "overdue") return <OrderTracking key={state} now={at(12, 25)} className="mx-auto max-w-[1000px]" />;
  if (state === "arrived") return <OrderTracking key={state} arrived={at(11, 46)} now={at(12)} className="mx-auto max-w-[1000px]" />;
  return <OrderTracking key={state} className="mx-auto max-w-[1000px]" />;
}

const ROWS = [
  [0, 100, "Thursday to Monday"],
  [0, 76, "Thursday to Saturday"],
  [20, 58, "Friday"],
  [34, 42, "11:10 to 12:10"],
] as const;
/** Tile: it narrows, and then it is here. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(4);
  useEffect(() => {
    if (!run) return;
    setN(1);
    const ts = [2, 3, 4, 5].map((k, i) => setTimeout(() => setN(k), 500 + i * 620));
    const back = setTimeout(() => setN(4), 4600);
    return () => [...ts, back].forEach(clearTimeout);
  }, [run]);
  return (
    <div className="relative w-[256px] text-[12px]/[24px] font-[540] whitespace-nowrap">
      {ROWS.map(([c, d, said], i) => {
        const [a, b] = ROWS[Math.max(0, i - 1)];
        const last = i === 3;
        return (
          <div key={i} className="relative" style={{ "--a": `${a}%`, "--b": `${b}%`, "--c": `${c}%`, "--d": `${d}%`, opacity: i < n ? 1 : 0, transition: "opacity 420ms" } as React.CSSProperties}>
            {i > 0 && <span className="moon-track-wash block h-[16px]" />}
            <span className="relative block h-[24px]">
              <span className="moon-track-bar" data-now={last ? "" : undefined} data-kept={n > 4 ? "" : undefined} />
              {/* what they were told each time: in its bar while there is room, and beside it once it is nearly here */}
              <span className={last ? "absolute text-[13px] font-[580]" : "absolute text-center text-[color-mix(in_oklab,var(--moon-brand-text)_86%,var(--foreground))]"} style={last ? { insetInlineStart: `calc(${d}% + 10px)` } : { insetInlineStart: `${c}%`, width: `${d - c}%` }}>
                {last && n > 4 ? "Here, at 11:46" : said}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
