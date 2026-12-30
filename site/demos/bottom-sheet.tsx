"use client";

import { ArrowLeft, ArrowUp, CornerUpLeft, CornerUpRight, Flag, Footprints, Navigation, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BottomSheet, SheetRoom, SheetStage } from "@/registry/moonlit/bottom-sheet";
import { cn } from "@/lib/utils";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { Town, around, keep, spot, way } from "./town";
import { part } from "@/site/parts/bottom-sheet";

/** The walk, corner by corner, on the town's own grid. */
const corners: [number, number][] = [[4, 11], [4, 8], [7, 8], [7, 10], [10, 10], [10, 6], [12, 6]];
const steps = [
  { icon: ArrowUp, say: "Up Net Lane, away from the harbour", far: "150 m", part: [0, 1] },
  { icon: CornerUpRight, say: "Right along Chandler Street", far: "190 m", part: [1, 2] },
  { icon: CornerUpRight, say: "Right, down one side of Fish Square", far: "100 m", part: [2, 3] },
  { icon: CornerUpLeft, say: "Left on Copper Street, to the park", far: "190 m", part: [3, 4] },
  { icon: CornerUpLeft, say: "Left up Fair Hill. It is steep", far: "200 m", part: [4, 5] },
  { icon: CornerUpRight, say: "Right, and it is the green door", far: "130 m", part: [5, 6] },
];
const whole = around(corners, 14);
// the pin stands above its point
whole.y -= 60;
whole.height += 60;
const from = spot(...corners[0]);
const to = spot(...corners[corners.length - 1]);

function Walk({ start = 0, small }: { start?: number; small?: boolean }) {
  const [stop, setStop] = useState(start);
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => setStop(start), [start]);
  const at = step === null ? null : steps[step].part.map((i) => corners[i]);
  const mid = at ? around(at as [number, number][], 64) : whole;
  return (
    <SheetStage className="h-full w-full bg-[#e4e8ee] text-foreground dark:bg-[#20242c]">
      <SheetRoom focus={mid} top={small ? 6 : 70} pad={small ? 18 : 30} scale={[0.19, 1.35]}>
        <Town route={way(...corners)} done={at ? way(...(at as [number, number][])) : undefined}>
          <g transform={`translate(${from.x} ${from.y})`}>
            <circle r="8.500" style={{ scale: keep }} className="fill-white stroke-[#2f5bff] dark:stroke-[#7f9bff]" strokeWidth="5" />
          </g>
          <g transform={`translate(${to.x} ${to.y})`}>
            <g style={{ scale: keep }}>
            <path d="M0 2C-9-9-15-15.500-15-24a15 15 0 0 1 30 0C15-15.500 9-9 0 2Z" className="fill-[#0c0d10] stroke-white dark:fill-white dark:stroke-[#0d0f13]" strokeWidth="2.500" />
            <circle cy="-24" r="5" className="fill-white dark:fill-[#0c0d10]" />
            </g>
          </g>
        </Town>
      </SheetRoom>
      {!small && (
        <div className="absolute inset-x-3 top-3 z-[1] flex h-11 items-center gap-2.5 rounded-[13px] bg-card px-3.5 text-[14px] shadow-(--moon-elevation-float)">
          <Search aria-hidden className="size-4 text-muted-foreground" />
          <span className="flex-1 truncate font-medium">The Old Printworks</span>
          <X aria-hidden className="size-4 text-muted-foreground" />
        </div>
      )}
      <BottomSheet
        label="Walk to The Old Printworks"
        stop={stop}
        onStopChange={setStop}
        stops={[
          { at: small ? 78 : 104, label: "Time" },
          { at: 0.52, label: "Steps" },
          { at: small ? 0.8 : 0.73, label: "Everything" },
        ]}
        heading={
          <div className="flex items-center gap-3 px-5 pb-4">
            <div className="min-w-0 flex-1">
              <p className="text-[24px]/[28px] font-[580] tracking-[-0.025em] tabular-nums">14 min</p>
              <p className="mt-0.5 text-[13px]/[18px] text-muted-foreground tabular-nums">960 m, there by 18:42</p>
            </div>
            <button type="button" className="inline-flex h-11 items-center gap-2 rounded-[13px] bg-(--moon-brand) pe-4.5 ps-3.5 text-[14px] font-[560] text-(--moon-brand-foreground) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Navigation aria-hidden className="size-4 fill-current" /> Start
            </button>
          </div>
        }
      >
        <ol className="p-2">
          {steps.map((s, i) => (
            <li key={s.say}>
              <button
                type="button"
                aria-pressed={step === i}
                onClick={() => setStep(step === i ? null : i)}
                className={cn("flex min-h-[46px] w-full items-center gap-3 rounded-[11px] px-3 py-2 text-start text-[14px]/[19px] outline-none focus-visible:outline-2 focus-visible:outline-ring", step === i ? "bg-muted" : "hover:bg-muted/60")}
              >
                <s.icon aria-hidden className={cn("size-[18px] shrink-0", step === i ? "text-foreground" : "text-muted-foreground")} />
                <span className="flex-1 text-pretty">{s.say}</span>
                <span className="text-[13px] text-muted-foreground tabular-nums">{s.far}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="border-t px-5 py-4 text-[14px]/[20px]">
          <p className="font-[560]">The Old Printworks</p>
          <p className="mt-1 text-muted-foreground text-pretty">Two floors of presses, most of them running. On Wednesdays you can print a page and take it home.</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[13px]/[18px]">
            <dt className="text-muted-foreground">Open</dt><dd>Until 21:00 tonight</dd>
            <dt className="text-muted-foreground">Way in</dt><dd>Green door on Fair Hill, no steps</dd>
            <dt className="text-muted-foreground">Tickets</dt><dd>Free, no need to book</dd>
          </dl>
        </div>
        <div className="flex items-center gap-3 border-t px-5 pb-7 pt-4 text-[13px]/[18px] text-muted-foreground">
          <Footprints aria-hidden className="size-4 shrink-0" /> <span>A steady walk. The hill is the last five minutes.</span>
        </div>
      </BottomSheet>
    </SheetStage>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[720px] items-center justify-center gap-12">
      <div className="h-[620px] w-full max-w-[372px] rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] max-sm:h-[560px] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">
        <div className="h-full overflow-clip rounded-[31px]">
          <Walk start={{ low: 0, half: 1, full: 2 }[state] ?? 0} />
        </div>
      </div>
      <div className="max-w-[210px] text-[13px]/[20px] text-muted-foreground max-md:hidden">
        <p className="flex items-center gap-2 font-medium text-foreground"><Flag aria-hidden className="size-4" /> Pull the sheet up</p>
        <p className="mt-1.5 text-pretty"><Tip touch="The walk moves into the room that is left. Tap a step to see that part of it.">The walk moves into the room that is left. Press a step to see that part of it.</Tip></p>
        <p className="mt-4 flex items-center gap-2 font-medium text-foreground"><ArrowLeft aria-hidden className="size-4 rotate-90" /> Or use the arrows</p>
        <p className="mt-1.5 text-pretty">Tab to the grip, then up and down.</p>
      </div>
    </div>
  );
}

/** Tile: up a stop, and the walk moves into the room left; then down again. */
function Tile({ run }: { run: number }) {
  const [stop, setStop] = useState(0);
  useEffect(() => {
    if (!run) return;
    setStop(1);
    const t = window.setTimeout(() => setStop(0), 1700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-[218px] w-[250px] overflow-clip">
      <div className="mt-3 h-[330px] w-[310px] origin-top-left scale-[0.806] overflow-clip rounded-[22px] shadow-(--moon-elevation-sheet)">
        <div className="h-[258px]"><Walk small start={stop} /></div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
