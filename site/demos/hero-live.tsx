"use client";

import { useEffect, useState } from "react";
import { HeroLive } from "@/registry/moonlit/hero-live";
import { PackingBench } from "@/registry/moonlit/packing";
import type { Demo } from "./types";
import { part } from "@/site/parts/hero-live";

function Proof({ state }: { state: string }) {
  return <HeroLive key={state} play={state !== "still"} heading="h2" className="mx-auto max-w-[1160px]" />;
}

const WORDS = ["Pick.", "Pack.", "Post."];
/** Tile: the headline's words take turns, and the pots go where they say. */
function Tile({ run }: { run: number }) {
  const [step, setStep] = useState(1);
  useEffect(() => {
    if (!run) return;
    const ts = [2, 0, 1].map((s, i) => setTimeout(() => setStep(s), 150 + i * 2000));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[248px]">
      <p className="text-center text-[28px]/[32px] font-[570] tracking-[-0.045em]">
        {WORDS.map((w, i) => (
          <span key={w} className="moon-hero-word mx-[3px]" aria-pressed={i === step}>
            {w}
          </span>
        ))}
      </p>
      <div className="moon-tray mt-3 !rounded-[16px] !p-1">
        <PackingBench picked={["vase", "jug", "waves", "spots"]} step={step} near viewBox="410 183 432 247" className="rounded-[12px]" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
