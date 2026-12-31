"use client";

import { useEffect, useRef, useState } from "react";
import { OpeningHours, type Hours } from "@/registry/moonlit/opening-hours";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/opening";

const day = (...t: [string, string][]) => t;
const five = (d: [string, string][]) => Array.from({ length: 5 }, () => d);
const weeks: Record<string, Hours> = {
  week: [...five(day(["09:00", "17:30"])), day(["10:00", "16:00"]), []],
  never: [...five(day(["09:00", "17:30"])), [], []],
  lunch: [[], ...Array.from({ length: 4 }, () => day(["09:30", "12:30"], ["14:00", "18:00"])), day(["09:30", "13:00"]), []],
};

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <OpeningHours key={state} name={state === "lunch" ? "Lambert, bookbinder" : "The Paper Shop"} defaultValue={weeks[state] ?? weeks.week} />
    </div>
  );
}

const late: Hours = weeks.never.map((d, i) => (i === 3 ? day(["09:00", "20:00"]) : d));
/** Tile: one late evening lets somebody in. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(weeks.never);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const a = window.setTimeout(() => setV(late), 350);
    const b = window.setTimeout(() => setV(weeks.never), 2300);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      setV(weeks.never);
    };
  }, [run]);
  return (
    <div className="w-[364px] [&_.moon-opening-foot]:hidden [&_.moon-opening-week]:hidden [&_ul]:self-center" style={{ zoom: 0.72 }}>
      <OpeningHours name="The Paper Shop" value={v} className="[&_.moon-opening-top]:grid-cols-[176px_1fr]! [&_.moon-opening-top_li]:block! [&_.moon-opening-top_li_span]:text-start!" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
