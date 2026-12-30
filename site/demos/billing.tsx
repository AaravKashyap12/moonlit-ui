"use client";

import { useEffect, useState } from "react";
import { Billing } from "@/registry/moonlit/billing";
import type { Demo } from "./types";
import { part } from "@/site/parts/billing";

const TWO = [
  { month: "2026-11", used: { people: 6, storage: 80 } },
  { month: "2026-12", used: { people: 7, storage: 110 } },
];
function Proof({ state }: { state: string }) {
  return <Billing key={state} plan={state === "right" ? "team" : "studio"} months={state === "new" ? TWO : undefined} defaultCap={state === "capped" ? 230 : null} className="mx-auto max-w-[1040px]" />;
}

const WOULD = [0.42, 0.42, 0.42, 0.42, 0.62, 0.92, 0.78, 0.74];
/** Tile: the same months on another plan. */
function Tile({ run }: { run: number }) {
  const [other, setOther] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOther(false);
    const t = setTimeout(() => setOther(true), 900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[250px]">
      <p className="text-[21px]/[27px] font-[580] tracking-[-0.032em]">
        Team would have cost <span className="text-(--moon-success)">£1,058 less</span>
      </p>
      <div className="moon-bill-chart mt-4 !h-[92px]" style={{ "--n": WOULD.length } as React.CSSProperties}>
        {WOULD.map((v, i) => (
          <span key={i} className="relative">
            <span className="moon-bill-bar" data-kind={other ? "would" : "paid"} style={{ "--v": other ? v : 0.86, "--i": i } as React.CSSProperties} />
            {v < 0.86 && <span className="moon-bill-bar" data-kind="gap" style={{ "--from": other ? v : 0.86, "--v": other ? 0.86 - v : 0, "--i": i } as React.CSSProperties} />}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
