"use client";

import { useEffect, useState } from "react";
import { Cohort, type CohortAlign, type CohortRow } from "@/registry/moonlit/cohort";
import { part } from "@/site/parts/cohort";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const months = "January February March April May June July August September October November December".split(" ");
/** People fade by age; then something happens to everybody in one month, and one group is of a different kind. */
function make(n: number, happened: Record<number, number>, kind: Record<number, number>, sizes: number[]): CohortRow[] {
  const wobble = (i: number, a: number) => ((((i * 37 + a * 61) % 17) - 8) / 8) * 0.012;
  return Array.from({ length: n }, (_, i) => ({
    id: months[i]!,
    label: months[i]!.slice(0, 3),
    size: sizes[i % sizes.length]!,
    values: Array.from({ length: n - i }, (_, a) => (a === 0 ? 1 : Math.round((0.34 + 0.46 * Math.exp(-a / 2.7) + (happened[i + a] ?? 0) + (kind[i] ?? 0) + wobble(i, a)) * 1000) / 1000)),
  }));
}
const sizes = [212, 187, 240, 164, 198, 221, 305, 176, 260, 231, 204, 158];
const studio = make(12, { 7: -0.12, 8: -0.04 }, { 4: 0.09 }, sizes);
const plain = make(8, {}, {}, sizes);

function Proof({ state }: { state: string }) {
  if (state === "plain")
    return (
      <Tray title="Who comes back" note="Nothing much has happened">
        <Cohort label="Members still coming, by the month they joined" rows={plain} periods={months.slice(0, 8)} dateLabel="Month" />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="Who comes back" note="Open since this morning">
        <Cohort label="Members still coming, by the month they joined" rows={[]} periods={months.slice(0, 1)} dateLabel="Month" />
      </Tray>
    );
  return (
    <Tray title="Who comes back" note="Members of the studio, out of every hundred">
      <Cohort label="Members still coming, by the month they joined" rows={studio} periods={months} dateLabel="Month" defaultAlign={state === "date" ? "date" : "age"} />
    </Tray>
  );
}

const few = make(6, { 4: -0.14 }, {}, sizes);
/** Tile: the slant stands up, and lies down again. */
function Tile({ run }: { run: number }) {
  const [align, setAlign] = useState<CohortAlign>("age");
  useEffect(() => {
    if (run) setAlign(run % 2 ? "date" : "age");
  }, [run]);
  return (
    <div className="w-[300px] scale-[0.76] [&_.moon-cohort-ways]:hidden! [&_.moon-cohort-words]:hidden!">
      <Cohort label="Who comes back" rows={few} periods={months.slice(0, 6)} align={align} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
