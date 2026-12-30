"use client";

import { useState } from "react";
import { Woodblock } from "@/registry/moonlit/woodblock";
import type { Demo } from "./types";
import { part } from "@/site/parts/woodblock";

/* Made for these examples, in code. */
const lemons = { src: new URL("../art/lemons.avif", import.meta.url).href, alt: "Four lemons in a blue and white bowl, another beside it and half of one, on a striped cloth", width: 1800, height: 1200 };

const SETS = {
  "Its own": undefined,
  Lime: ["#f1f6ea", "#a9d943", "#7ccfc0", "#5aa02c", "#17806d", "#0c3f45"],
  Rose: ["#fdf0f0", "#ffc64a", "#f39ab0", "#e0762f", "#c22e5b", "#4a1238"],
} as const;

function Recoloured() {
  const [set, setSet] = useState<keyof typeof SETS>("Rose");
  return (
    <div className="mx-auto w-full max-w-[620px]">
      <div role="group" aria-label="Sets of inks" className="mb-3 flex justify-center gap-1.5">
        {(Object.keys(SETS) as (keyof typeof SETS)[]).map((k) => (
          <button key={k} type="button" aria-pressed={set === k} onClick={() => setSet(k)} className="h-8 cursor-pointer rounded-[9px] px-3 text-[13px] font-[520] text-muted-foreground transition-colors duration-(--moon-tempo-leave) aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-[0_0_0_1px_var(--border),0_1px_1px_rgb(12_13_16/0.05)] pointer-coarse:h-11">{k}</button>
        ))}
      </div>
      <Woodblock {...lemons} inks={SETS[set]} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "inks") return <Recoloured />;
  if (state === "bare") return <Woodblock key="bare" {...lemons} count={4} controls={false} className="max-w-[520px]" />;
  return <Woodblock key="lemons" {...lemons} className="max-w-[620px]" />;
}

/** Tile: it is printed again, ink by ink. */
function Tile({ run }: { run: number }) {
  return (
    <div inert className="w-[232px]">
      <Woodblock key={run} {...lemons} controls={false} reveal={run > 0} className="[&_.moon-woodblock-view]:rounded-[12px]" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
