"use client";

import { useEffect, useState } from "react";
import { SwipeCards } from "@/registry/moonlit/swipe-cards";
import type { Demo } from "./types";
import { Snap, snaps } from "./snaps";
import { Tip } from "./tip";
import { part } from "@/site/parts/swipe-cards";

function Print({ of }: { of: (typeof snaps)[number] }) {
  return (
    <div className="flex h-full flex-col bg-white p-[7%] text-[#0c0d10]">
      <Snap of={of.id} className="min-h-0 w-full flex-1 rounded-[6px]" />
      <p className="pt-[6%] text-[15px]/[20px] font-[560] tracking-[-0.01em]">{of.label}</p>
    </div>
  );
}

function Table() {
  const [kept, setKept] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="rounded-[20px] bg-muted p-4 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
          <h2 className="text-[16px] font-[570] tracking-[-0.012em]">Photographs for the book</h2>
          <span className="text-[13px] text-muted-foreground tabular-nums">{kept > 4 ? `${kept - 4} more than 4 pages hold` : `${kept} of 4 pages`}</span>
        </div>
        <SwipeCards label="Photographs for the book" cards={[...snaps]} left="Leave out" right="Keep" onChange={(d) => setKept(d.right.length)} end={<span>That was the last one.<br />Press any of them to look again.</span>} className="h-[470px]">
          {(w) => <Print of={w} />}
        </SwipeCards>
      </div>
      <p className="px-3 pt-3 text-center text-[13px]/[18px] text-muted-foreground"><Tip touch="Send the top one either way. Tap any in a pile to take it back.">Send the top one either way, or use the arrow keys. Press any in a pile to take it back.</Tip></p>
    </div>
  );
}

function Proof() {
  return <Table />;
}

/** Tile: three are decided, and one is taken back. */
function Tile({ run }: { run: number }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run || !frame) return;
    const press = (sel: string) => () => frame.querySelector<HTMLElement>(sel)?.click();
    const t = [
      window.setTimeout(press("button[data-side='right']"), 250),
      window.setTimeout(press("button[data-side='left']"), 800),
      window.setTimeout(press("button[data-side='right']"), 1350),
      window.setTimeout(press("[data-pile='right']"), 2250),
      window.setTimeout(() => setRound((r) => r + 1), 3900),
    ];
    return () => t.forEach(clearTimeout);
  }, [run, frame]);
  return (
    <div ref={setFrame} onClick={(e) => e.preventDefault()} className="-mx-[42px] -my-14 w-[338px] scale-[0.75] [&_.moon-cards-foot]:hidden">
      <SwipeCards key={round} label="Photographs" cards={[...snaps]} left="Leave out" right="Keep" className="h-[262px]">
        {(w) => <Print of={w} />}
      </SwipeCards>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
