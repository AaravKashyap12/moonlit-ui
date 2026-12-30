"use client";

import { useEffect, useState } from "react";
import { Footer } from "@/registry/moonlit/footer";
import { Street } from "@/registry/moonlit/street";
import type { Demo } from "./types";
import { part } from "@/site/parts/footer";

const AT: Record<string, Date | undefined> = { night: new Date("2026-12-22T23:48:00Z"), day: new Date("2026-12-22T14:10:00Z") };

function Proof({ state }: { state: string }) {
  return <Footer key={state} now={AT[state]} className="mx-auto max-w-[1080px]" />;
}

const HOURS: [string, number][] = [["22:10", 22.17], ["07:20", 7.33], ["11:45", 11.75]];
/** Tile: the hour runs on, and the street with it. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const ts = [1, 2, 0].map((h, k) => setTimeout(() => setI(h), k * 1300));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[256px]">
      <p className="text-[17px]/[21px] font-[570] tracking-[-0.03em] tabular-nums">
        It’s {HOURS[i][0]} in Lisbon.
        <br />
        <span className="text-muted-foreground">{["We’ve gone home.", "We’re having breakfast.", "We’re at work."][i]}</span>
      </p>
      <Street hour={HOURS[i][1]} open={i === 2} duration={1250} className="mt-3 h-[122px] rounded-[12px]" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
