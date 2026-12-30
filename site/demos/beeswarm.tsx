"use client";

import { useEffect, useState } from "react";
import { Beeswarm, type BeeswarmPoint } from "@/registry/moonlit/beeswarm";
import { part } from "@/site/parts/beeswarm";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

/** The same crowd every time. Bakers in a big city and those who have been at it longest are paid more. */
function bakers(count: number): BeeswarmPoint[] {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = () => (next() + next() + next() + next() - 2) * 1.7;
  return Array.from({ length: count }, (_, i) => {
    const [north, long, own] = [next() < 0.3, next() < 0.36, next() < 0.24];
    const value = 25200 + (north ? -2600 : 500) + (long ? 4900 : -1200) + (own ? -900 : 0) + bell() * 2300;
    return { id: `b${i}`, value: Math.round(value / 50) * 50, in: [...(north ? ["north"] : []), ...(long ? ["long"] : []), ...(own ? ["own"] : [])] };
  });
}
const crowd = bakers(230);
const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const tick = (v: number) => `£${v / 1000}k`;
const groups = [
  { key: "north", label: "In the north", phrase: "in the north" },
  { key: "long", label: "Ten years or more", phrase: "with ten years or more behind them" },
  { key: "own", label: "In their own shop", phrase: "in their own shop" },
];

function Proof({ state }: { state: string }) {
  if (state === "runs")
    return (
      <Tray title="Round the park" note="Everybody who ran on Saturday">
        <Beeswarm label="Minutes round the park" noun="runners" verb="were slower than" points={crowd.slice(0, 74).map((p) => ({ id: p.id, value: Math.round((p.value / 830 - 3) * 10) / 10 }))} defaultYou={26.5} format={{ style: "unit", unit: "minute", maximumFractionDigits: 1 }} height={130} />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="What bakers are paid" note="Be the first to say">
        <Beeswarm label="What bakers are paid in a year" points={[]} />
      </Tray>
    );
  return (
    <Tray title="What bakers are paid" note="In a year, before tax">
      <Beeswarm label="What bakers are paid in a year" noun="bakers" verb="are paid more than" points={crowd} groups={groups} defaultYou={24200} defaultAmong={state === "north" ? ["north"] : undefined} format={pounds} formatTick={tick} />
    </Tray>
  );
}

const few = crowd.slice(0, 120);
/** Tile: one moves through the crowd, and then is held against fewer. */
function Tile({ run }: { run: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (run) setStep(run % 3);
  }, [run]);
  return (
    <div className="w-[284px] [&_.moon-swarm-who]:hidden! [&_.moon-swarm-words]:hidden!">
      <Beeswarm label="What bakers are paid" points={few} groups={groups} you={step === 1 ? 28400 : 23600} among={step === 2 ? ["north"] : []} format={pounds} formatTick={tick} height={132} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
