"use client";

import { useEffect, useState } from "react";
import { HeroLive } from "@/registry/moonlit/hero-live";
import type { Demo } from "./types";
import { part } from "@/site/parts/hero-live";

function Proof({ state }: { state: string }) {
  return <HeroLive key={state} play={state !== "still"} heading="h2" className="mx-auto max-w-[1160px]" />;
}

const WORDS = ["Write.", "Check.", "Send."];
/** Tile: the headline's words take turns, and the page under them follows. */
function Tile({ run }: { run: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!run) return;
    setStep(0);
    const ts = [1, 2, 0].map((s, i) => setTimeout(() => setStep(s), 750 + i * 950));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[252px] text-center">
      <p className="text-[27px]/[32px] font-[570] tracking-[-0.045em]">
        {WORDS.map((w, i) => (
          <span key={w} className="moon-hero-word mx-[3px]" aria-pressed={i === step}>
            {w}
          </span>
        ))}
      </p>
      <div className="moon-panel mt-4 px-3.5 py-3 text-start text-[12.5px]/[18px]">
        <p className="font-[560]">What’s new in 4.2</p>
        <p className="mt-1 text-muted-foreground">
          Results{" "}
          {step < 2 && (
            <span className="moon-hero-was" data-out={step === 1 ? "" : undefined}>
              surface instantly
            </span>
          )}{" "}
          {step > 0 && <span className={step === 1 ? "moon-arrive rounded-[4px] bg-(--moon-success-soft) px-1 text-(--moon-success)" : ""}>come as you type</span>}
        </p>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
