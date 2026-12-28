"use client";

import { useEffect, useRef, useState } from "react";
import { Score, ScoreLine } from "@/registry/moonlit/score";
import type { Demo } from "./types";
import { hummedNote, pianoSketch, SKETCH_PASSAGES, SKETCH_PEAKS, SKETCH_SECONDS } from "./score-sound";
import { part } from "@/site/parts/score";

/** The piano sketch for the winter film, paused in its second passage. */
function Sketch() {
  return (
    <article aria-label="Piano sketch 2" className="mx-auto w-full max-w-[704px] rounded-[14px] bg-card px-5 pt-5 pb-5 text-card-foreground shadow-(--moon-elevation-sheet) sm:px-9 sm:pt-7 sm:pb-8">
      <header className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 text-[15px] leading-5 font-medium tracking-[-0.01em]">Winter film, piano sketch 2</p>
        <p className="shrink-0 text-[13px]/[18px] text-muted-foreground">Ferrow</p>
      </header>
      <p className="mt-0.5 text-[13px]/[18px] text-muted-foreground">Ada Okafor, for Northfield Studio</p>
      <Score
        className="mt-4"
        label="Piano sketch 2"
        src={pianoSketch}
        peaks={SKETCH_PEAKS}
        duration={SKETCH_SECONDS}
        passages={SKETCH_PASSAGES}
        defaultTime={10.3}
      />
    </article>
  );
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function Note({ who, when, text, children }: { who: string; when: string; text?: string; children?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-1">
      <p className="flex items-baseline gap-2 text-[13px]/[18px]">
        <span className="font-medium text-foreground">{who}</span>
        <span className="text-muted-foreground tabular-nums">{when}</span>
      </p>
      {text && <p className="text-sm text-pretty text-foreground">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </li>
  );
}

/** A thread with a tune hummed into a phone. No peaks are given: they're worked out here. */
function Thread({ trouble = false }: { trouble?: boolean }) {
  const tried = useRef(false);
  const [slow] = useState(() => () => wait(3200).then(hummedNote));
  const [flaky] = useState(() => async () => {
    await wait(700);
    if (!tried.current) {
      tried.current = true;
      throw new Error("The connection dropped.");
    }
    return hummedNote();
  });
  return (
    <div className="mx-auto w-full max-w-[480px] rounded-[14px] bg-card text-card-foreground shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 pt-4 pb-3">
        <p className="text-sm font-medium">Winter film</p>
        <p className="text-[13px]/[18px] text-muted-foreground">Sound</p>
      </div>
      <ol aria-label="Messages" className="flex flex-col gap-6 px-5 pt-4 pb-6">
        {trouble ? (
          <>
            <Note who="Ines Marlow" when="16:12" text="On its way from a slow train.">
              <Score size="sm" label="Voice note from Ines, 16:12" src={slow} />
            </Note>
            <Note who="Ines Marlow" when="16:20" text="Sent again, from the tunnel.">
              <Score size="sm" label="Voice note from Ines, 16:20" src={flaky} />
            </Note>
          </>
        ) : (
          <>
            <Note who="Ada Okafor" when="16:05" text="Which tune should come back under the last page?" />
            <Note who="Ines Marlow" when="16:12" text="This one. Slower, if there’s room.">
              <Score size="sm" label="Voice note from Ines" src={hummedNote} />
            </Note>
          </>
        )}
      </ol>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "note") return <Thread />;
  if (state === "trouble") return <Thread key="trouble" trouble />;
  return <Sketch />;
}

const BREAKS = SKETCH_PASSAGES.slice(1).map((p) => p.start / SKETCH_SECONDS);
const RESTS_AT = 0.52;

/** Tile: the sketch on a slip, inked part-way. Pressed, the pen starts over and writes back to its place. */
function Tile({ run }: { run: number }) {
  const [progress, setProgress] = useState(RESTS_AT);
  useEffect(() => {
    if (!run) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setProgress(0);
    const t = setTimeout(() => setProgress(RESTS_AT), 420);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="relative flex h-[138px] w-[228px] flex-col rounded-[8px] bg-card px-4 pt-3 pb-3 shadow-[0_0_0_0.5px_var(--moon-border-strong),var(--moon-elevation-control)]">
      <p className="font-(family-name:--moon-font-editorial) text-[19px] leading-6 italic text-foreground">The long table</p>
      <ScoreLine peaks={SKETCH_PEAKS} breaks={BREAKS} progress={progress} pace={progress === 0 ? 380 : 2600} className="mt-2" />
      <p className="mt-auto flex justify-between text-[11px] leading-[14px] text-muted-foreground tabular-nums">
        <span>0:11</span>
        <span>0:21</span>
      </p>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">piano-sketch-2.wav</p>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Play" className="flex size-9 items-center justify-center rounded-full bg-gray-900 text-xs text-white dark:bg-white dark:text-gray-900">
          ▶
        </button>
        <div className="h-1.5 flex-1 rounded-full bg-gray-200 dark:bg-gray-700">
          <div className="h-full w-1/2 rounded-full bg-gray-900 dark:bg-white" />
        </div>
        <span className="text-xs text-gray-500 tabular-nums">0:10 / 0:21</span>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
