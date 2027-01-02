"use client";

import { useState } from "react";
import { Reword } from "@/registry/moonlit/reword";
import { useNext } from "./tile";
import type { Demo } from "./types";

function Headline() {
  return (
    <div className="@container mx-auto w-full max-w-[860px]">
      <h3 className="px-[clamp(4px,3cqw,26px)] py-[clamp(20px,5cqw,44px)] text-[clamp(36px,8.6cqw,74px)] leading-[1.18] font-[620] tracking-[-0.045em]">
        A better place<br />
        for your <br className="@xl:hidden" />
        <Reword words={["letters", "photographs", "recipes", "bad ideas", "plans"]} />
      </h3>
    </div>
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

/** Writing the thread has no letters for: woven on a label, in the page’s own typeface. */
function Other() {
  return (
    <h3 className="mx-auto w-full max-w-[640px] text-[clamp(28px,5.6vw,48px)] leading-[1.34] font-[620] tracking-[-0.04em]">
      We answer letters in <Reword words={["Ελληνικά", "日本語", "हिन्दी", "العربية"]} />
    </h3>
  );
}

function Plain() {
  return (
    <h3 className="mx-auto w-full max-w-[640px] text-[clamp(30px,6.4vw,56px)] leading-[1.12] font-[620] tracking-[-0.045em]">
      Everything you need to run a <Reword look="plain" words={["bakery", "bookshop", "garage", "choir"]} />
    </h3>
  );
}

function Proof({ state }: { state: string }) {
  return state === "yours" ? <Yours /> : state === "other" ? <Other /> : state === "plain" ? <Plain /> : <Headline />;
}

const TILE = ["letters", "recipes", "plans"];
/** Tile: the next word. */
function Tile({ run }: { run: number }) {
  const i = useNext(run, TILE.length);
  return (
    <p inert className="w-[222px] text-[25px]/[30px] font-[600] tracking-[-0.042em]">
      A place for your
      <span className="mt-3 block text-[51px]/[84px]"><Reword words={TILE} index={i} /></span>
    </p>
  );
}

export const demo: Demo = { Proof, Tile };
