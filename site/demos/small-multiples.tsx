"use client";

import { useEffect, useState } from "react";
import { SmallMultiples, type SmallMultiple } from "@/registry/moonlit/small-multiples";
import { part } from "@/site/parts/small-multiples";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const DAYS = 60;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dates = Array.from({ length: DAYS }, (_, i) => day.format(new Date(Date.UTC(2026, 9, 28 + i))));
/** The same every time: one trouble in the packing room, and what came of it; and things that had nothing to do with it. */
const noise = (seed: number) => (i: number) => ((((i * 73 + seed * 131) % 41) - 20) / 20) * 0.5 + ((((i * 29 + seed * 57) % 23) - 11) / 11) * 0.5;
const trouble = (i: number) => Math.exp(-(((i - 17) / 3.2) ** 2)) + 1.25 * Math.exp(-(((i - 38) / 4) ** 2)) + 0.35 * Math.exp(-(((i - 51) / 2) ** 2));
const make = (f: (i: number) => number, places = 0) => Array.from({ length: DAYS }, (_, i) => Number(f(i).toFixed(places)));
const n = [1, 2, 3, 4, 5, 6, 7, 8].map(noise);
const shop: SmallMultiple[] = [
  { id: "orders", label: "Orders", values: make((i) => 142 + 0.9 * i + 26 * Math.sin((i / 7) * Math.PI * 2) + 7 * n[0]!(i)) },
  { id: "late", label: "Late parcels", values: make((i) => 6 + 44 * trouble(i) + 2 * n[1]!(i)) },
  { id: "refunds", label: "Refunds", values: make((i) => 210 + 640 * trouble(i - 5) + 42 * n[2]!(i)), format: { style: "currency", currency: "GBP", maximumFractionDigits: 0 } },
  { id: "visits", label: "Visits", values: make((i) => 3100 + 420 * Math.sin(i / 9.5 + 1) + 160 * n[3]!(i)) },
  { id: "ill", label: "Packers off ill", values: make((i) => Math.max(0, 0.3 + 4.6 * trouble(i + 3) + 0.4 * n[4]!(i))) },
  { id: "calls", label: "Calls", values: make((i) => 31 + 58 * trouble(i - 1) + 5 * n[5]!(i)) },
  { id: "score", label: "Score out of 5", values: make((i) => 4.7 - 0.9 * trouble(i - 7) + 0.05 * n[6]!(i), 2), format: { minimumFractionDigits: 1, maximumFractionDigits: 1 } },
  { id: "warm", label: "Outside, °C", values: make((i) => 14 - 0.16 * i + 2.6 * Math.sin(i / 3.1) + 0.9 * n[7]!(i), 1) },
];
shop[3]!.values[24] = null;
shop[3]!.values[25] = null;

function Proof({ state }: { state: string }) {
  if (state === "empty")
    return (
      <Tray title="The shop, day by day" note="Starts tomorrow">
        <SmallMultiples label="The shop, day by day" series={[]} dates={[]} />
      </Tray>
    );
  return (
    <Tray title="The shop, day by day" note="The last sixty days">
      <SmallMultiples label="The shop, day by day" series={shop} dates={dates} defaultAgainst={state === "late" ? "late" : state === "orders" ? "orders" : null} />
    </Tray>
  );
}

const four = ["late", "refunds", "warm", "ill"].map((id) => shop.find((s) => s.id === id)!);
/** Tile: one is held against the others, and put back. */
function Tile({ run }: { run: number }) {
  const [against, setAgainst] = useState<string | null>(null);
  useEffect(() => {
    if (run) setAgainst(run % 2 ? "late" : null);
  }, [run]);
  return (
    <div className="w-[270px] scale-[0.88]">
      <SmallMultiples label="The shop, day by day" series={four} dates={dates} against={against} hideWords />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
