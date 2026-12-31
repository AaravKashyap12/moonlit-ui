"use client";

import { useEffect, useId, useState } from "react";
import { Explain } from "@/registry/moonlit/explain";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/explain";

type Row = { id: string; when: string; what: string; sum: number; state: "due" | "paid" | "late" };
const rows: Row[] = [
  { id: "paper", when: "3 Jun", what: "Rough paper, 40 sheets", sum: 96, state: "paid" },
  { id: "ink", when: "9 Jun", what: "Dark blue ink", sum: 31.4, state: "due" },
  { id: "thread", when: "11 Jun", what: "Thread and needles", sum: 12.6, state: "paid" },
  { id: "press", when: "18 Jun", what: "Two days on the press", sum: 180, state: "late" },
  { id: "plates", when: "24 Jun", what: "Plates, sent back", sum: -45.5, state: "due" },
  { id: "post", when: "30 Jun", what: "Post", sum: 8.25, state: "due" },
];
const f = (n: number) => `${n < 0 ? "\u2212" : ""}£${Math.abs(n).toFixed(2)}`;

function Account({ start, off }: { start?: boolean; off?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  // it opens once there is a page to take the numbers from
  useEffect(() => {
    if (start) setOpen(true);
  }, [start]);
  const owed = rows.filter((r) => r.state !== "paid");
  const sum = owed.reduce((n, r) => n + r.sum, 0);
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="rounded-[18px] bg-card p-7 text-foreground shadow-(--moon-elevation-float) max-sm:p-5">
        <p className="text-[14px]/[20px] text-muted-foreground">You owe the print shop</p>
        <p className="mt-1 text-[44px]/[52px] font-[570] tracking-[-0.035em]">
          <Explain label="Not paid yet, in June" format={f} value={off ? 174.2 : sum} rest="A line that is not in this list" open={open} onOpenChange={setOpen} parts={owed.map((r) => ({ label: r.what.replace(/, 40 sheets/, ""), value: r.sum, from: `${id}${r.id}` }))} />
        </p>
        <table className="mt-5 w-full text-[14px]/[20px]">
          <thead className="sr-only"><tr><th>Date</th><th>What</th><th>State</th><th>Amount</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="w-[62px] py-3 text-[13px] text-muted-foreground tabular-nums max-sm:hidden">{r.when}</td>
                <td className="py-3 pe-3 font-[500] [overflow-wrap:anywhere]">{r.what}</td>
                <td className={cn("whitespace-nowrap py-3 pe-3 text-[13px]", r.state === "late" ? "text-(--moon-destructive-text)" : r.state === "paid" ? "text-(--moon-success)" : "text-muted-foreground")}>{{ due: "Due", paid: "Paid", late: "Late" }[r.state]}</td>
                <td className="whitespace-nowrap py-3 text-end tabular-nums"><span id={`${id}${r.id}`}>{f(r.sum)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground"><Tip touch="Tap the figure to see which rows it is made of.">Press the figure to see which rows it is made of, then point at a line.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Account key={state} start={state !== "page"} off={state === "rest"} />;
}

/** Tile: what a figure is made of. The numbers leave their rows and stand in a sum; then they go home, and come again. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(1);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setAt(0), 150), window.setTimeout(() => setAt(1), 1500)];
    return () => (t.forEach(clearTimeout), setAt(1));
  }, [run]);
  const list = rows.slice(0, 4);
  const owed = list.filter((r) => r.state !== "paid");
  const move = "transition-[translate,opacity] duration-[720ms] ease-[cubic-bezier(.45,0,.12,1)] motion-reduce:transition-none";
  return (
    <div className="flex h-[176px] w-[258px] overflow-clip rounded-[15px] bg-card text-[13.5px] text-foreground tabular-nums shadow-(--moon-elevation-sheet)">
      <div className="relative w-[146px]">
        {list.map((r, i) => (
          <span key={r.id} className={cn("absolute inset-x-0 flex h-11 items-center justify-between ps-4 pe-3 transition-opacity duration-500", i && "border-t", at && r.state === "paid" && "opacity-40")} style={{ top: i * 44 }}>
            <span className="font-medium">{["Paper", "Ink", "Thread", "Press"][i]}</span>
            <span className={cn("rounded-[5px] px-1 py-px text-[13px] transition-colors duration-500", at && r.state !== "paid" && "bg-(--moon-brand)/[0.13] text-(--moon-brand-text)")}>{f(r.sum).replace(".00", "")}</span>
          </span>
        ))}
      </div>
      <div className="relative flex-1 bg-muted/70 shadow-[inset_1px_0_0_var(--border)]">
        {owed.map((r, i) => (
          <span key={r.id} className={cn("absolute right-4 flex h-6 items-center font-medium", move)} style={{ top: 52 + i * 25, transitionDelay: at ? `${i * 90}ms` : "0ms", translate: at ? "0 0" : `-104px ${list.indexOf(r) * 44 + 10 - 52 - i * 25}px`, opacity: at ? 1 : 0 }}>{f(r.sum)}</span>
        ))}
        <span className="absolute inset-x-4 top-[105px] h-[1.500px] origin-right bg-foreground transition-[scale] delay-300 duration-500 motion-reduce:transition-none" style={{ scale: at ? "1 1" : "0 1" }} />
        <span className="absolute top-4 left-4 text-[12px]/[16px] text-muted-foreground">Owed</span>
        <span className="absolute right-4 top-[112px] text-[18px]/[26px] font-[580] tracking-[-0.02em]">{f(owed.reduce((n, r) => n + r.sum, 0))}</span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
