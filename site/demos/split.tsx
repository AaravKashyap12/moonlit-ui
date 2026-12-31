"use client";

import { useEffect, useRef, useState } from "react";
import { shareOut, SplitField, type SplitPerson } from "@/registry/moonlit/split-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/split";

const people: SplitPerson[] = [
  { id: "ines", name: "Ines", had: 41.5 },
  { id: "theo", name: "Theo", had: 14 },
  { id: "sara", name: "Sara", had: 27.5 },
  { id: "kofi", name: "Kofi", had: 22 },
];
const total = 118.45;

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[430px]">
      <SplitField key={state} people={state === "two" ? people.slice(0, 2) : people} total={state === "two" ? 62.5 : total} defaultWay={state === "had" ? "had" : "even"} />
    </div>
  );
}

/** Three of them, for the preview. */
const three = people.slice(0, 3);
const theirs = 83;
const by = (w: number[]) => Object.fromEntries(shareOut(theirs * 100, w).shares.map((n, i) => [three[i].id, n / 100]));
const even = by([1, 1, 1]);
const own = by(three.map((p) => p.had));
/** Tile: evenly, then by what they had, and back. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(even);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV(own);
    const t = window.setTimeout(() => setV(even), 1600);
    return () => {
      clearTimeout(t);
      setV(even);
    };
  }, [run]);
  return (
    <div className="w-[340px] [&_.moon-split-foot]:hidden [&_.moon-split-top_[role=radiogroup]]:hidden [&_ul]:hidden" style={{ zoom: 0.77 }}>
      <SplitField people={three} total={theirs} value={v} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
