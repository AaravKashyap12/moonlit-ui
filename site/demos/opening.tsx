"use client";

import { OpeningHours, type Hours, type Visitor } from "@/registry/moonlit/opening-hours";
import { usePressed } from "./tile";
import type { Demo } from "./types";

const day = (...t: [string, string][]) => t;
const five = (d: [string, string][]) => Array.from({ length: 5 }, () => d);
const weeks: Record<string, Hours> = {
  week: [...five(day(["09:00", "17:30"])), day(["10:00", "16:00"]), []],
  never: [...five(day(["09:00", "17:30"])), [], []],
  lunch: [[], ...Array.from({ length: 4 }, () => day(["09:30", "12:30"], ["14:00", "18:00"])), day(["09:30", "13:00"]), []],
};

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <OpeningHours key={state} name={state === "lunch" ? "Lambert, bookbinder" : "The Paper Shop"} defaultValue={weeks[state] ?? weeks.week} />
    </div>
  );
}

const late: Hours = weeks.never.map((d, i) => (i === 3 ? day(["09:00", "20:00"]) : d));
/** Tile: one late evening lets somebody in. */
function Tile({ run }: { run: number }) {
  const open = !usePressed(run, 1900);
  return (
    <div className="w-[222px]">
      <p className="flex items-baseline gap-2 text-[12.5px]/[17px] text-muted-foreground">
        <span className="text-[28px]/[34px] font-[580] tracking-[-0.045em] text-foreground">9 to 5.30</span>
        {open && "Thursday to 8"}
      </p>
      <OpeningHours
        value={open ? late : weeks.never}
        visitors={NOBODY}
        className={`${open ? "[&_.moon-opening-days_button:nth-child(4)]:!text-(--moon-live,var(--moon-brand)) [&_.moon-opening-lane:nth-child(4)_i[data-end='1']]:!border-(--moon-live,var(--moon-brand))" : ""} mt-1 !max-w-none !rounded-none !bg-transparent !p-0 !shadow-none [--slat:3px] [&_.moon-opening-days]:!py-0 [&_.moon-opening-days_button]:!h-5 [&_.moon-opening-days_button]:!text-[10.5px] [&_.moon-opening-foot]:hidden [&_.moon-opening-hours]:!text-[10px] [&_.moon-opening-lane]:!mx-[2.5px] [&_.moon-opening-sign]:hidden [&_.moon-opening-street]:!overflow-visible [&_.moon-opening-street]:!rounded-none [&_.moon-opening-street]:!p-0 [&_.moon-opening-street]:!shadow-none [&_em]:hidden [&_ul]:hidden`}
      />
    </div>
  );
}
const NOBODY: Visitor[] = [];

export const demo: Demo = { Proof, Tile };
