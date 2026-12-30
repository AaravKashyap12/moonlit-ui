"use client";

import { useEffect, useState } from "react";
import { Treemap, type TreemapItem } from "@/registry/moonlit/treemap";
import { part } from "@/site/parts/treemap";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const make = (...all: [string, number, boolean?][]): TreemapItem[] => all.map(([label, value, keep]) => ({ id: label, label, value, keep }));
const phone = make(["Photos", 41.2, true], ["Videos from the coast", 22.6], ["Maps for walking", 9.4], ["Podcasts", 7.8], ["Messages", 13.1, true], ["Music", 11.5], ["Old backup", 16.3], ["Recipes", 2.1], ["Games", 6.2], ["Books", 3.4], ["Voice notes", 1.6], ["Downloads", 4.7]);
const page = make(["Pictures", 412], ["Charts", 168], ["Fonts", 96, true], ["Editor", 214], ["Dates", 71], ["Icons", 38], ["Our own", 143, true], ["Maps", 187], ["Emoji", 54], ["Tracking", 88]);
const gigabytes = { style: "unit", unit: "gigabyte", maximumFractionDigits: 1 } as const;
const kilobytes = { style: "unit", unit: "kilobyte", maximumFractionDigits: 0 } as const;

function Proof({ state }: { state: string }) {
  if (state === "page")
    return (
      <Tray title="What the page loads" note="It has to come under a megabyte">
        <Treemap label="What the page loads, by size" items={page} defaultLimit={1000} format={kilobytes} />
      </Tray>
    );
  return (
    <Tray title="Storage" note="The new phone has 100 GB free">
      <Treemap label="What takes up the storage" items={phone} defaultLimit={100} defaultOut={state === "fits" ? ["Old backup", "Videos from the coast", "Recipes"] : undefined} format={gigabytes} />
    </Tray>
  );
}

const few = phone.filter((i) => i.value > 6);
const turns = [[], ["Old backup"], ["Old backup", "Videos from the coast"]];
/** Tile: one thing goes below the line, then another, and it fits. */
function Tile({ run }: { run: number }) {
  const [out, setOut] = useState<string[]>([]);
  useEffect(() => {
    if (run) setOut(turns[run % turns.length]!);
  }, [run]);
  return (
    <div className="w-[252px] [&_.moon-treemap-foot]:hidden!">
      <Treemap label="Storage" items={few} limit={88} out={out} format={gigabytes} height={168} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
