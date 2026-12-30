"use client";

import { useEffect, useState } from "react";
import { Consent, type ConsentChoice, type ConsentKind } from "@/registry/moonlit/consent";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/consent";

/** Invented, every one of them. */
const kinds: ConsentKind[] = [
  { id: "count", label: "Counting visits", why: "So we know which walks people read", hears: ["Tallyfield"] },
  { id: "adverts", label: "Adverts", why: "They follow you to other sites, for up to a year", hears: ["Shoutabout", "Pennywhistle Ads", "Bigger Billboards", "Followabout"] },
];

function Paper({ start, before }: { start: boolean; before?: ConsentChoice }) {
  const [open, setOpen] = useState(start);
  const [choice, setChoice] = useState<ConsentChoice | undefined>(before);
  const told = kinds.filter((k) => choice?.[k.id]).flatMap((k) => k.hears).length;
  return (
    <div className="relative mx-auto h-[560px] w-full max-w-[820px] overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-sheet) max-sm:h-[690px]">
      <div className="flex h-14 items-center justify-between border-b px-6 max-sm:px-4">
        <span className="text-[17px] font-[620] tracking-[-0.03em]">Night walks</span>
        <button type="button" onClick={() => setOpen(true)} className="-me-2 h-9 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          {choice ? (told ? `${told} told about this visit` : "Nobody was told") : "Your visit"}
        </button>
      </div>
      <div className="grid grid-cols-[1.25fr_1fr] gap-7 p-6 max-sm:grid-cols-1 max-sm:p-4">
        <div>
          <h2 className="text-[34px]/[37px] font-[580] tracking-[-0.035em] max-sm:text-[28px]/[31px]">The coast road, after the last bus</h2>
          <p className="mt-4 text-[15px]/[24px] text-muted-foreground">Four miles, one lamp, and the sea on your left all the way. Take the lower path if the tide is out. If it isn’t, don’t.</p>
        </div>
        <svg viewBox="0 0 300 210" aria-hidden className="w-full rounded-[13px]">
          <rect width="300" height="210" fill="#16203f" />
          {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${20 + ((i * 61) % 90)} ${14 + i * 8}h${120 + ((i * 47) % 90)}`} stroke="#2a3a6c" strokeWidth="1.500" />)}
          <circle cx="202" cy="74" r="38" fill="#f1ecdd" />
          <path d="M0 146c46-26 84-26 130-8 40 16 70 12 104-2 26-10 46-9 66-3v77H0Z" fill="#0a1024" />
          <path d="M150 210c-8-26 24-34 10-58" stroke="#3a4a7e" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      <div inert={!open} className={cn("absolute inset-x-3 bottom-3 transition-[translate,opacity] duration-500 ease-(--moon-ease-drawer) motion-reduce:transition-none", !open && "translate-y-[108%] opacity-0")}>
        <Consent
          key={`${open}`}
          kinds={kinds}
          defaultChoice={choice}
          onSave={(c) => {
            setChoice(c);
            setOpen(false);
          }}
        />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Paper key={state} start before={state === "again" ? { count: true, adverts: false } : undefined} />;
}

/** Tile: every string is cut, and falls; then they are dotted again. */
function Tile({ run }: { run: number }) {
  const [round, setRound] = useState(0);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!run || !frame) return;
    const t = [window.setTimeout(() => frame.querySelector<HTMLElement>(".moon-consent-answers button")?.click(), 350), window.setTimeout(() => setRound((r) => r + 1), 2600)];
    return () => t.forEach(clearTimeout);
  }, [run, frame]);
  return (
    <div ref={setFrame} onClick={(e) => e.preventDefault()} className="w-[262px] [&_.moon-consent-words]:hidden [&_.moon-consent]:block [&_.moon-consent]:px-2 [&_.moon-consent]:py-3">
      <Consent key={round} kinds={kinds} onSave={() => {}} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
