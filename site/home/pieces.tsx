"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { Score } from "@/registry/moonlit/score";
import { NightAtFerrow } from "@/site/demos/prints";
import { pianoSketch, SKETCH_PASSAGES, SKETCH_PEAKS, SKETCH_SECONDS } from "@/site/demos/score-sound";
import { demos } from "@/site/demos";
import { WhenIdle } from "@/site/demos/lazy-demo";
import { Way } from "@/site/home/tracks";

/*
 * Three of the best, laid on the page at the size they deserve: no frame, no
 * plate, nothing between them but snow. The recording runs the width of the
 * page, the pictures lie across it, and the sealed letter waits at the side.
 */

function Name({ id, children, line, className }: { id: string; children: string; line: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start", className)}>
      <h3 className="display text-[clamp(44px,5.2vw,76px)]">{children}</h3>
      <p className="lede mt-3 max-w-[27ch] text-muted-foreground">{line}</p>
      <a href={`/components/${id}`} className="group/get mt-4 inline-flex h-10 items-center gap-1.5 rounded-sm font-editorial text-[17px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring">
        <span className="link-ink">Get the component</span>
        <ArrowRight aria-hidden className="size-3.5 drift group-hover/get:translate-x-0.5" />
      </a>
    </div>
  );
}

const USE = `<Score
  label="Piano sketch 2"
  src="/piano-sketch-2.mp3"
  passages={passages}
/>`;

/** What it takes to use one, as you would write it. The names are in full ink and the punctuation in grey, so it reads at a glance. */
function Use() {
  return (
    <div className="relative w-full max-w-[380px] pb-1 max-sm:hidden">
      <pre className="font-mono text-[14px] leading-[25px] text-muted-foreground">
        <code>
          {USE.split(/(\bScore\b|"[^"]*"|\{passages\})/).map((t, i) => (
            <span key={i} className={i % 2 ? "text-foreground" : undefined}>
              {t}
            </span>
          ))}
        </code>
      </pre>
      <CopyButton value={USE} label="Copy how to use Score" className="absolute -top-1.5 right-0" />
    </div>
  );
}

export function Pieces() {
  const Peel = demos.peel.Proof;
  return (
    <section id="pieces" aria-label="Three more to try" className="relative">
      {/* a recording, the width of the page */}
      <div className="relative mx-auto w-full max-w-[1320px] px-6 sm:px-10">
        {/* she jumps the recording */}
        <Way at={[0.52, -0.04]} phone="out" />
        <Way at={[0.44, 0.16]} leap phone="out" />
        <Way at={[0.42, 0.99]} />
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <Name id="score" line="A recording you can read. Press play, then take hold of the line.">
            Score
          </Name>
          <Use />
        </div>
        <Score className="mt-8 sm:mt-10" label="Piano sketch 2" src={pianoSketch} peaks={SKETCH_PEAKS} duration={SKETCH_SECONDS} passages={SKETCH_PASSAGES} defaultTime={10.3} />
      </div>

      {/* the pictures, laid across the page */}
      <div className="relative mt-28 sm:mt-44">
        <Way at={[0.58, 0.02]} leap />
        <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-6">
          <NightAtFerrow width={300} />
        </div>
        <div className="mx-auto w-full max-w-[1320px] px-6 sm:px-10">
          <Name id="prints" className="mt-6 lg:-mt-5" line="Photographs on a table. Drag them about, lay them out, turn one over.">
            Prints
          </Name>
        </div>
        <Way at={[0.58, 0.88]} phone="out" />
        <Way at={[0.64, 1.02]} phone="in" />
      </div>

      {/* and one sealed letter */}
      <div className="relative mx-auto mt-28 grid w-full max-w-[1320px] items-center gap-x-10 gap-y-10 px-6 sm:mt-44 sm:px-10 lg:grid-cols-2 lg:pl-[clamp(40px,23.6vw,340px)]">
        <Way at={[0.55, -0.02]} phone="out" />
        <Way at={[0.4, -0.05]} phone="in" leap />
        <Name id="peel" line="A paper seal over something private. Take the loose corner and pull.">
          Peel
        </Name>
        {/* a little askew, so on a phone its corners are kept from widening the page */}
        <div className="max-sm:-mx-6 max-sm:overflow-x-clip max-sm:px-6 max-sm:py-4">
          <div className="rotate-[1.6deg]">
            <WhenIdle value>
              <Peel state="gift" />
            </WhenIdle>
          </div>
        </div>
        <Way at={[0.555, 0.92]} phone="out" />
        <Way at={[0.4, 1.02]} phone="in" />
        <Way at={[0.54, 1.3]} />
      </div>
    </section>
  );
}
