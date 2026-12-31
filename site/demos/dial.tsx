"use client";

import { useEffect, useRef, useState } from "react";
import { Dial } from "@/registry/moonlit/dial";
import type { Demo } from "./types";
import { part } from "@/site/parts/dial";

const db = (v: number) => (v === 0 ? "0 dB" : `${v > 0 ? "+" : "−"}${Math.abs(v)} dB`);

function Desk() {
  const [low, setLow] = useState(3);
  const [mid, setMid] = useState(-2);
  const [high, setHigh] = useState(5);
  // the curve the three of them make
  const y = (v: number) => 30 - v * 2;
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="flex items-baseline justify-between text-sm font-medium text-foreground">Tone<button type="button" className="moon-target text-[13px] font-normal text-muted-foreground hover:text-foreground" onClick={() => (setLow(0), setMid(0), setHigh(0))}>Flatten</button></p>
      <svg aria-hidden viewBox="0 0 372 60" className="mt-4 w-full overflow-visible" fill="none">
        <path d="M0 30H372" stroke="var(--border)" />
        <path d={`M0 ${y(low)}C70 ${y(low)} 90 ${y(mid)} 186 ${y(mid)}S300 ${y(high)} 372 ${y(high)}`} stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <div className="mt-6 flex justify-between max-[370px]:[&_.moon-dial]:[--moon-dial-size:72px]!">
        <Dial label="Low" min={-12} max={12} value={low} onValueChange={setLow} format={db} />
        <Dial label="Middle" min={-12} max={12} value={mid} onValueChange={setMid} format={db} />
        <Dial label="High" min={-12} max={12} value={high} onValueChange={setHigh} format={db} />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "desk") return <Desk />;
  return (
    <div className="grid place-items-center">
      <Dial key={state} size={148} label="Volume" defaultValue={40} format={(v) => `${v}%`} disabled={state === "disabled"} />
    </div>
  );
}

/** Tile: turned up, then down again. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(40);
  const up = useRef(false);
  useEffect(() => {
    if (!run) return;
    up.current = !up.current;
    setV(up.current ? 82 : 40);
  }, [run]);
  return <Dial aria-label="Volume" size={104} value={v} format={(n) => `${n}%`} />;
}

export const demo: Demo = { part, Proof, Tile };
