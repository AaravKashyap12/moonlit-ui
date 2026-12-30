"use client";

import { useEffect, useRef, useState } from "react";
import { LeaveRange, type DateRange } from "@/registry/moonlit/leave-range";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/dates";

const holidays = [
  { date: "2027-03-26", name: "Good Friday" },
  { date: "2027-03-29", name: "Easter Monday" },
  { date: "2027-05-03", name: "the May holiday" },
];
const start = "2027-03-08";
const easter = { from: "2027-03-30", to: "2027-04-02" };

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <LeaveRange key={state} start={start} holidays={holidays} leave={state === "over" ? 6 : 12} defaultValue={state === "easter" ? easter : state === "over" ? { from: "2027-03-15", to: "2027-03-28" } : null} />
    </div>
  );
}

const whole = { from: "2027-03-26", to: "2027-04-04" };
/** Tile: four days of leave become ten away. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState<DateRange>(whole);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV(easter);
    const t = window.setTimeout(() => setV(whole), 1500);
    return () => {
      clearTimeout(t);
      setV(whole);
    };
  }, [run]);
  return (
    <div className="w-[390px]" style={{ zoom: 0.62 }}>
      <LeaveRange start="2027-03-15" weeks={5} holidays={holidays} leave={12} value={v} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
