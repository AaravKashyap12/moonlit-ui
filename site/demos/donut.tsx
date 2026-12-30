"use client";

import { useEffect, useState } from "react";
import { Donut, type DonutDatum } from "@/registry/moonlit/donut";
import { part } from "@/site/parts/donut";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const spend: DonutDatum[] = [
  { key: "rent", label: "Studio rent", value: 1450 },
  { key: "paper", label: "Paper and ink", value: 1180 },
  { key: "post", label: "Postage", value: 1090 },
  { key: "help", label: "Freelance help", value: 640 },
  { key: "tools", label: "Tools and repairs", value: 310 },
  { key: "rest", label: "Everything else", value: 180 },
];
const seconds: DonutDatum[] = [
  { key: "pictures", label: "Pictures", value: 1.24 },
  { key: "scripts", label: "Scripts, ours and other people's", value: 1.18 },
  { key: "fonts", label: "Fonts", value: 0.31 },
];

function Proof({ state }: { state: string }) {
  if (state === "few")
    return (
      <Tray title="What a first visit downloads" note="Median, last 28 days">
        <Donut label="Page weight by kind" data={seconds} totalLabel="first visit" format={{ style: "unit", unit: "megabyte", maximumFractionDigits: 2 }} />
      </Tray>
    );
  return (
    <Tray title="Where November went" note="Studio spending">
      <Donut label="Studio spending in November" data={spend} totalLabel="in November" format={pounds} defaultFlat={state === "rows"} />
    </Tray>
  );
}

/** Tile: the ring unrolls into rows, and on the next press rolls back up. */
function Tile({ run }: { run: number }) {
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    if (run) setFlat((f) => !f);
  }, [run]);
  return (
    <div className="w-[250px] [&_.moon-donut-body]:grid-cols-[84px_1fr]! [&_.moon-donut-share]:hidden!">
      <Donut label="Spending" data={spend.slice(0, 4).map((d) => ({ ...d, label: d.label.split(" ")[0]! }))} totalLabel="spent" format={pounds} flat={flat} hideButton thickness={22} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
