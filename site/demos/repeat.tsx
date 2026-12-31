"use client";

import { useEffect, useRef, useState } from "react";
import { RepeatField } from "@/registry/moonlit/repeat-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/repeat";

export const holidays = [
  { date: "2027-01-01", name: "New Year’s Day" },
  { date: "2027-03-26", name: "Good Friday" },
  { date: "2027-03-29", name: "Easter Monday" },
  { date: "2027-05-03", name: "the May holiday" },
  { date: "2027-05-31", name: "the spring holiday" },
];
const said: Record<string, [string, string]> = { second: ["every second Thursday", "2027-01-14"], lost: ["on the 31st of every month", "2027-01-14"], holiday: ["the last Friday of the month at 9.30", "2027-02-08"] };

function Proof({ state }: { state: string }) {
  const [text, start] = said[state] ?? said.second;
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <RepeatField key={state} defaultText={text} start={start} holidays={holidays} />
    </div>
  );
}

const ways = ["every other Friday", "every Tuesday and Friday", "weekdays", "every other Friday"];
/** Tile: three rules, one after another. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const later = [1, 2, 3].map((n) => window.setTimeout(() => setI(n), 200 + (n - 1) * 1300));
    return () => {
      later.forEach(clearTimeout);
      setI(0);
    };
  }, [run]);
  return (
    <div className="w-[366px] [&_.moon-repeat-foot]:hidden" style={{ zoom: 0.71 }}>
      <RepeatField key={i} defaultText={ways[i]} start="2027-01-14" weeks={4} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
