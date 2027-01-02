"use client";

import { useEffect, useState } from "react";
import { Reword } from "@/registry/moonlit/reword";
import type { Demo } from "./types";
import { part } from "@/site/parts/reword";

/** The threads of a cloth, going one way: a noise drawn out long. */
const threads = (x: number, y: number, seed: number) =>
  `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${x} ${y}' numOctaves='2' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.06  1.5 0 0 0 -0.6'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
const WEAVE = `${threads(0.012, 0.62, 4)}, ${threads(0.62, 0.012, 9)}`;

/** A linen tea towel, to have something to sew on. */
function Linen({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`relative isolate overflow-hidden rounded-[5px] bg-[#f1e9d8] text-[#26221b] shadow-[0_1px_2px_rgb(60_40_10/0.22),0_10px_24px_-14px_rgb(60_40_10/0.5)] dark:bg-[#2c2b29] dark:text-[#f2ecdf] dark:shadow-[0_1px_2px_rgb(0_0_0/0.5)] ${className}`}>
      {/* three stripes woven into it, then the threads, then the hem */}
      <span aria-hidden className="absolute inset-x-0 bottom-[9%] -z-10 h-[clamp(20px,11%,40px)] bg-[linear-gradient(#5f8f95_0_12%,transparent_12%_26%,#5f8f95_26%_74%,transparent_74%_88%,#5f8f95_88%)] opacity-85 dark:opacity-65" />
      <span aria-hidden className="absolute inset-0 -z-10 opacity-30 dark:opacity-14 dark:invert" style={{ backgroundImage: WEAVE, backgroundSize: "260px 260px" }} />
      <span aria-hidden className="absolute inset-[7px] -z-10 rounded-[2px] border border-dashed border-[#26221b]/25 dark:border-[#f2ecdf]/25" />
      {children}
    </div>
  );
}

/** In the corner, where a tea towel has its maker’s mark. */
function Hare() {
  const d = "M14 88C6 86 6 76 15 77C14 58 30 45 50 47C62 48 69 42 70 34C64 20 62 5 69 4C76 4 78 20 77 31C80 16 88 5 93 8C97 12 90 26 84 33C94 34 101 41 102 47C102 53 94 55 87 54C85 62 82 70 83 78C84 85 89 88 94 90L77 90C74 84 73 79 68 76C64 84 58 87 62 90L28 90C42 84 46 68 34 62";
  return (
    <svg aria-hidden viewBox="0 0 110 98" className="absolute end-[6%] bottom-[24%] hidden w-[10.5%] fill-none [stroke-linecap:round] [stroke-linejoin:round] @3xl:block">
      <path d={d} className="stroke-black/20" strokeWidth="3.2" transform="translate(0 1)" />
      <path d={d} className="stroke-[#4f8289] dark:stroke-[#7fadb2]" strokeWidth="3" />
      <path d={d} className="stroke-white/45" strokeWidth="0.8" strokeDasharray="1 2.4" />
    </svg>
  );
}

function Headline() {
  return (
    <div className="@container mx-auto w-full max-w-[860px]">
      <Linen className="px-[clamp(20px,7cqw,62px)] pt-[clamp(24px,6cqw,52px)] pb-[clamp(66px,13cqw,112px)]">
        <h3 className="text-[clamp(32px,7cqw,60px)] leading-[1.2] font-[620] tracking-[-0.045em]">
          A better place<br />
          for your <br className="@xl:hidden" />
          <Reword words={["letters", "photographs", "recipes", "bad ideas", "plans"]} />
        </h3>
        <Hare />
      </Linen>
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
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI(run % TILE.length);
  }, [run]);
  return (
    <Linen className="h-[170px] w-[240px]">
      <p inert className="px-4 pt-4 text-[23px]/[26px] font-[620] tracking-[-0.04em]">
        A place for your
        <span className="mt-1.5 block text-[47px]/[62px]"><Reword words={TILE} index={i} /></span>
      </p>
    </Linen>
  );
}

export const demo: Demo = { part, Proof, Tile };
