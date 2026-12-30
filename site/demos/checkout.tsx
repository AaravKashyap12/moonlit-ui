"use client";

import { useEffect, useState } from "react";
import { Checkout } from "@/registry/moonlit/checkout";
import type { Demo } from "./types";
import { part } from "@/site/parts/checkout";

const FILLED = { email: "name@example.com", name: "Sample Person", address: "1 Sample Street", town: "Bristol", postcode: "BS1 0AA", number: "4242 4242 4242 4242", expiry: "04/29", cvc: "123" };
const no = async () => {
  await new Promise((r) => setTimeout(r, 500));
  throw new Error("");
};
function Proof({ state }: { state: string }) {
  return <Checkout key={state} defaultDetails={state === "empty" ? undefined : FILLED} onPay={state === "refused" ? no : undefined} className="mx-auto max-w-[1040px]" />;
}

const MARKS = [
  { at: 0, mark: "var(--foreground)", to: 0 },
  { at: 3, mark: "var(--moon-brand)", to: 1 },
  { at: 13, mark: "var(--moon-amber)", to: 11 },
];
/** Tile: another way of sending it, and the days move. */
function Tile({ run }: { run: number }) {
  const [quick, setQuick] = useState(false);
  useEffect(() => {
    if (!run) return;
    setQuick(true);
    const t = setTimeout(() => setQuick(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  const [door, back] = quick ? [1, 11] : [3, 13];
  return (
    <div className="moon-tray w-[262px]">
      <div className="moon-panel p-3">
        <div className="moon-checkout-days" style={{ "--days": 14 } as React.CSSProperties}>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="moon-checkout-day" data-rest={i % 7 > 3 && i % 7 < 6 ? "" : undefined} />
          ))}
          <span className="moon-checkout-mind" style={{ "--from": door, "--to": back + 1 } as React.CSSProperties} />
          {MARKS.map((m) => (
            <span key={m.mark} className="moon-checkout-mark" style={{ "--at": quick ? m.to : m.at, "--mark": m.mark } as React.CSSProperties} />
          ))}
        </div>
        <p className="mt-2.5 text-[12.5px]/[17px] text-muted-foreground">
          At your door <span className="font-[560] text-foreground">{quick ? "tomorrow" : "on Friday"}</span>
        </p>
        <span className="mt-2.5 grid h-9 place-items-center rounded-[9px] bg-foreground text-[13px] font-[560] text-background tabular-nums">Pay {quick ? "£28.95" : "£23.00"}</span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
