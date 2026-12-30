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
  [0, 100],
  [0, 74],
  [18, 58],
  [34, 42],
];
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
    <div className="relative w-[250px]">
      {ROWS.map(([c, d], i) => {
        const [a, b] = ROWS[Math.max(0, i - 1)];
        return (
          <div key={i} className="relative" style={{ "--a": `${a}%`, "--b": `${b}%`, "--c": `${c}%`, "--d": `${d}%`, opacity: i < n ? 1 : 0, transition: "opacity 420ms" } as React.CSSProperties}>
            {i > 0 && <span className="moon-track-wash block h-[18px]" />}
            <span className="relative block h-[22px]">
              <span className="moon-track-bar" data-now={i === 3 ? "" : undefined} data-kept={n > 4 ? "" : undefined} />
            </span>
          </div>
        );
      })}
      <span className="moon-track-line" style={{ "--x": "38%", "--line": "var(--moon-success)", opacity: n > 4 ? 1 : 0, transition: "opacity 300ms" } as React.CSSProperties} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
