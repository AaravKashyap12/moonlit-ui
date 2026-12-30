"use client";

import { useEffect, useState } from "react";
import { Reword } from "@/registry/moonlit/reword";
import type { Demo } from "./types";
import { part } from "@/site/parts/reword";

function Headline() {
  return (
    <h3 className="mx-auto w-full max-w-[760px] text-[clamp(34px,7.4vw,68px)] leading-[1.06] font-[620] tracking-[-0.045em]">
      A better place<br />
      for your <Reword words={["letters", "photographs", "recipes", "bad ideas", "plans"]} />
    </h3>
  );
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
function Yours() {
  const [i, setI] = useState(2);
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <p className="text-[30px]/[38px] font-[600] tracking-[-0.032em] max-sm:text-[24px]/[32px]">We meet on <Reword words={days} index={i} />, at ten.</p>
      <div role="group" aria-label="Day" className="mt-6 flex flex-wrap gap-1.5">
        {days.map((d, k) => (
          <button key={d} type="button" aria-pressed={i === k} onClick={() => setI(k)} className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13.5px] font-[520] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] transition-colors duration-(--moon-tempo-leave) hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:h-11">{d}</button>
        ))}
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "yours" ? <Yours /> : <Headline />;
}

const TILE = ["letters", "recipes", "plans"];
/** Tile: the next word. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI(run % TILE.length);
  }, [run]);
  return <p inert className="w-[212px] text-[30px]/[34px] font-[620] tracking-[-0.04em]">A place for<br />your <Reword words={TILE} index={i} /></p>;
}

export const demo: Demo = { part, Proof, Tile };
