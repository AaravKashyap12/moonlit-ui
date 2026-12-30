"use client";

import { useEffect, useRef, useState } from "react";
import { CurrencyField, type PayWay } from "@/registry/moonlit/currency-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/currency";

const ways: PayWay[] = [
  { id: "travel", name: "Travel card", margin: 0.004 },
  { id: "bank", name: "Bank card", margin: 0.0275, fee: 0.5 },
  { id: "till", name: "In pounds, at the till", margin: 0.075, note: "If the till asks to charge you in pounds, say no" },
  { id: "airport", name: "Cash from the airport", margin: 0.118 },
];

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <CurrencyField key={state} currency="JPY" rate={0.0052} defaultValue={state === "small" ? 480 : 12400} ways={ways} defaultWay={state === "till" ? "till" : state === "small" ? "bank" : "travel"} when="Rate of 14:20" />
    </div>
  );
}

/** Tile: from the best way to the worst, and back. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(2);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const later = [0, 1, 3, 2].map((n, k) => window.setTimeout(() => setI(n), 100 + k * 620));
    return () => {
      later.forEach(clearTimeout);
      setI(2);
    };
  }, [run]);
  return (
    <div className="h-[348px] w-[390px] overflow-clip" style={{ zoom: 0.57 }}>
      <CurrencyField currency="JPY" rate={0.0052} value={12400} ways={ways} way={ways[i].id} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
