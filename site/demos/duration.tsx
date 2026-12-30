"use client";

import { useEffect, useRef, useState } from "react";
import { DurationField } from "@/registry/moonlit/duration-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/duration";

const past = [40, 55, 70, 65, 90, 45, 75, 60, 110];

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <DurationField key={state} label="Proofreading" past={state === "new" ? [] : past} defaultValue={state === "wise" ? 75 : state === "new" ? 90 : 45} startAt="09:30" />
    </div>
  );
}

/** Tile: from what was hoped to what is likely. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(45);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV(75);
    const t = window.setTimeout(() => setV(45), 1700);
    return () => {
      clearTimeout(t);
      setV(45);
    };
  }, [run]);
  return (
    <div className="w-[390px]" style={{ zoom: 0.7 }}>
      <DurationField label="Proofreading" past={past} value={v} startAt="09:30" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
