"use client";

import { useEffect, useState } from "react";
import { Scatter, type ScatterAxis, type ScatterPoint } from "@/registry/moonlit/scatter";
import { part } from "@/site/parts/scatter";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const make = (...all: [string, number, number][]): ScatterPoint[] => all.map(([label, x, y]) => ({ id: label, label, x, y }));
const lamps = make(["Wren", 38, 11], ["Finch", 54, 19], ["Heron", 72, 27], ["Swift", 96, 33], ["Kestrel", 128, 41], ["Osprey", 176, 46], ["Dunlin", 62, 14], ["Plover", 84, 18], ["Knot", 91, 25], ["Teal", 108, 22], ["Rook", 119, 31], ["Lark", 141, 28], ["Snipe", 152, 37], ["Avocet", 168, 34], ["Curlew", 187, 42], ["Redwing", 70, 21], ["Siskin", 112, 35.5]);
const price: ScatterAxis = { label: "Price", better: "less", format: { style: "currency", currency: "GBP", maximumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" } as ScatterAxis["format"], formatTick: (v) => `£${v}` };
const hours: ScatterAxis = { label: "Battery", better: "more", format: { style: "unit", unit: "hour", maximumFractionDigits: 1 }, one: "one more hour", formatTick: (v) => (v === 50 ? "50 h" : `${v}`) };

const flats = make(["Mill Lane", 890, 38], ["Quay Street", 1240, 14], ["Orchard Rise", 980, 27], ["Station Road", 1090, 19], ["Castle View", 1420, 9], ["Fern Close", 940, 41], ["The Maltings", 1310, 22], ["Park Row", 1180, 25], ["Hill Top", 1060, 34], ["Bridge End", 1150, 18], ["Long Acre", 1370, 17]);
const rent: ScatterAxis = { label: "Rent", better: "less", format: { style: "currency", currency: "GBP", maximumFractionDigits: 0 }, formatTick: (v) => `£${v.toLocaleString("en-GB")}` };
const walk: ScatterAxis = { label: "Walk to work", better: "less", format: { style: "unit", unit: "minute", maximumFractionDigits: 0 }, one: "a minute less each way", formatTick: (v) => (v === 50 ? "50 min" : `${v}`) };

function Proof({ state }: { state: string }) {
  if (state === "flats")
    return (
      <Tray title="Flats to let" note="Rent a month, and the walk to work">
        <Scatter label="Flats by rent and walk to work" points={flats} x={rent} y={walk} defaultWeight={0.45} />
      </Tray>
    );
  return (
    <Tray title="Reading lamps" note="What they cost, and how long they last on a charge">
      <Scatter label="Reading lamps by price and battery" points={lamps} x={price} y={hours} defaultWeight={state === "battery" ? 0.8 : 0.5} />
    </Tray>
  );
}

const tilts = [0.5, 0.78, 0.25];
/** Tile: the ruler tilts, and rolls round to another. */
function Tile({ run }: { run: number }) {
  const [weight, setWeight] = useState(0.5);
  useEffect(() => {
    if (run) setWeight(tilts[run % tilts.length]!);
  }, [run]);
  return (
    <div className="w-[252px] [&_.moon-scatter-bar]:hidden! [&_.moon-scatter-sides]:hidden! [&_.moon-scatter-words]:hidden!">
      <Scatter label="Reading lamps" points={lamps} x={price} y={hours} height={134} weight={weight} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
