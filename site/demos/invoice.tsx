"use client";

import { useEffect, useState } from "react";
import { Invoice, type InvoiceLine } from "@/registry/moonlit/invoice";
import type { Demo } from "./types";
import { part } from "@/site/parts/invoice";

const SAME: InvoiceLine[] = [
  { id: "people", name: "People", detail: "15 at £12", now: 180, was: 180 },
  { id: "storage", name: "Storage", detail: "460 GB at 10p", now: 46, was: 46 },
  { id: "help", name: "Help within the hour", now: 40, was: 40 },
];
function Proof({ state }: { state: string }) {
  const its = {
    same: { lines: SAME },
    first: { lines: SAME.map(({ was: _, ...l }) => l) },
    late: { now: new Date(2027, 0, 23) },
    paid: { paid: new Date(2027, 0, 4) },
  }[state];
  return <Invoice key={state} {...its} className="mx-auto max-w-[1040px]" />;
}

const STEPS = [
  ["People", 6, 34, "+£36"],
  ["Storage", 34, 54, "+£25"],
  ["Guest links", 54, 40, "−£18"],
] as const;
/** Tile: from the last bill to this one. */
function Tile({ run }: { run: number }) {
  const [gone, setGone] = useState(0);
  useEffect(() => {
    if (run) setGone(run);
  }, [run]);
  return (
    <div key={gone} className="w-[246px]">
      <p className="text-[21px]/[27px] font-[580] tracking-[-0.032em]">£43.00 more, because</p>
      <div className="mt-3">
        {STEPS.map(([name, a, b, much], i) => (
          <div key={name} className="grid h-[34px] grid-cols-[82px_1fr] items-center text-[12.5px] font-[540]">
            {name}
            <span className="moon-invoice-step block" data-first={i ? undefined : ""} data-last={i === 2 ? "" : undefined} style={{ "--from": `${a}%`, "--to": `${b}%`, "--low": `${Math.min(a, b)}%`, "--high": `${Math.max(a, b)}%`, "--i": i * 2.4 } as React.CSSProperties}>
              <span className="moon-invoice-bar" data-less={b < a ? "" : undefined} style={gone ? undefined : { animation: "none" }} />
              <span className={`absolute top-1/2 -translate-y-1/2 ps-1.5 tabular-nums ${b < a ? "text-(--moon-success)" : "text-(--moon-warning)"}`} style={{ insetInlineStart: `${Math.max(a, b)}%` }}>
                {much}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
