"use client";

import { useEffect, useState } from "react";
import { Waterfall, type WaterfallStep } from "@/registry/moonlit/waterfall";
import { part } from "@/site/parts/waterfall";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const tick = (v: number) => (v === 0 ? "£0" : `£${v / 1000}k`);
const year: WaterfallStep[] = [
  { key: "prints", label: "Prints", value: 21400 },
  { key: "classes", label: "Classes", value: 9600 },
  { key: "wages", label: "Wages", value: -14200 },
  { key: "rent", label: "Rent", value: -7800, most: -7800 },
  { key: "paper", label: "Paper and ink", value: -3900 },
  { key: "post", label: "Postage", value: -1700 },
];
const people: WaterfallStep[] = [
  { key: "joined", label: "Joined", value: 640 },
  { key: "back", label: "Came back", value: 120 },
  { key: "left", label: "Left", value: -410 },
  { key: "lapsed", label: "Cards that ran out and were never replaced", value: -170 },
];

function Proof({ state }: { state: string }) {
  if (state === "members")
    return (
      <Tray title="Members" note="January to December">
        <Waterfall label="Members, January to December" start={{ label: "In January", value: 1840 }} steps={people} endLabel="In December" />
      </Tray>
    );
  return (
    <Tray title="What was left at the end of the year" note="The studio, 2026">
      <Waterfall label="How the studio's year added up" steps={year} endLabel="Left over" format={pounds} formatTick={tick} defaultGoal={state === "goal" ? 6000 : null} />
    </Tray>
  );
}

const few = year.filter((s) => s.key !== "post" && s.key !== "rent");
/** Tile: a goal is set, then met by one step, then let go. */
function Tile({ run }: { run: number }) {
  const [goal, setGoal] = useState<number | null>(null);
  const [tried, setTried] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!run) return;
    setGoal(run % 3 ? 17500 : null);
    setTried(run % 3 === 2 ? { wages: -9600 } : {});
  }, [run]);
  return (
    <div className="w-[300px] scale-[0.8]">
      <Waterfall label="The year" steps={few} endLabel="Left" format={pounds} formatTick={tick} hint={false} goal={goal} tried={tried} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
