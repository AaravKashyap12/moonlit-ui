"use client";

import { lazyDemo, WhenIdle } from "@/site/demos/lazy-demo";
import { Way } from "@/site/home/tracks";

const { Proof: SmallThings } = lazyDemo({ id: "small-things" }, () => import("@/site/home/small-things"));

/** Straight after the pamphlet: the parts most pages are made of, small, plain and working. */
export function EverydayFirst() {
  return (
    <section aria-labelledby="first-title" className="relative mx-auto w-full max-w-[1320px] px-6 sm:px-10">
      {/* she passes beside the heading, then clears the parts in one leap */}
      <Way at={[0.8, 0.02]} phone="leap" />
      <Way at={[0.9, 0.2]} leap phone="out" />
      <h2 id="first-title" className="display text-[clamp(44px,5.2vw,76px)]">
        Start small.
      </h2>
      <p className="lede mt-3 max-w-[34ch] text-muted-foreground">The parts you use every day. They all work, so press a few.</p>
      <div className="mt-14 sm:mt-11">
        <WhenIdle value>
          <SmallThings state="default" />
        </WhenIdle>
      </div>
    </section>
  );
}
