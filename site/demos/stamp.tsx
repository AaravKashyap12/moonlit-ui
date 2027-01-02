"use client";

import { useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Stamp, type StampInk } from "@/registry/moonlit/stamp";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/stamp";

const LINES = [
  ["Litho print, 400 copies", "3,200.00"],
  ["Plate 14, retouch and colour", "640.00"],
  ["Press proofs, run 12", "960.00"],
] as const;

/** The blue copy that lies under an invoice, and shows a little at its edge. It is what there is to see through the holes. */
const UNDER = "pointer-events-none absolute inset-0 -z-10 translate-x-[2px] translate-y-[2px] rotate-[1.7deg] rounded-[inherit] bg-[oklch(from_var(--moon-ink-blue)_0.54_calc(c*2.1)_h)] dark:bg-[oklch(from_var(--moon-ink-blue)_0.72_calc(c*1.5)_h)]";

/** An invoice. Marking it paid goes right through it. */
function Invoice() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col items-center gap-5">
      <div className="relative isolate w-full rounded-[10px]">
        <span aria-hidden className={UNDER} />
        <article
          aria-label="Invoice INV-2041"
          className="relative w-full rounded-[10px] bg-card px-6 pt-5 pb-6 text-card-foreground shadow-(--moon-elevation-sheet)"
        >
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[15px] font-medium tracking-[-0.01em]">Northfield Studio</p>
              <p className="mt-0.5 text-[13px]/[18px] text-muted-foreground">Billed to Ferrow Ltd.</p>
            </div>
            <div className="text-right">
              <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">INV-2041</p>
            </div>
          </header>

          <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-2 border-t pt-4 text-[13px]/[18px]">
            {LINES.map(([item, amount]) => (
              <div key={item} className="contents">
                <dt className="text-muted-foreground">{item}</dt>
                <dd className="text-right text-sm tabular-nums">{amount}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 flex items-baseline justify-between border-t pt-3">
            <span className="text-[13px]/[18px] text-muted-foreground">{paid ? "Paid 14 Dec 2026" : "Due 14 Dec 2026"}</span>
            <span className="text-base font-medium tabular-nums">£4,800.00</span>
          </div>

          {/* blank paper is kept for it, so it never goes through a word */}
          <div className="mt-5 min-h-[132px]">
            {paid ? (
              <Stamp size="lg" date="14 Dec 2026" around={["Northfield Studio", "INV-2041"]} waves className="pointer-events-none">
                Paid
              </Stamp>
            ) : (
              <p className="max-w-[22ch] text-xs leading-4 text-pretty text-(--moon-subtle-foreground)">Payable within 14 days to Northfield Studio Ltd. Thank you.</p>
            )}
          </div>
        </article>
      </div>

      {/* one button whose label changes, so keyboard focus stays put */}
      <Button variant={paid ? "secondary" : "primary"} onClick={() => setPaid((p) => !p)}>
        {paid ? "Reopen invoice" : "Mark as paid"}
      </Button>
      <p aria-live="polite" className="sr-only">
        {paid ? "INV-2041 marked as paid." : ""}
      </p>
    </div>
  );
}

const INKS: { word: string; ink: StampInk; date: string }[] = [
  { word: "Paid", ink: "blue", date: "24 Dec 2026" },
  { word: "Approved", ink: "green", date: "14 Dec 2026" },
  { word: "Void", ink: "oxblood", date: "4 Jan 2027" },
  { word: "Received", ink: "blue", date: "10 Dec 2026" },
  { word: "Overdue", ink: "oxblood", date: "30 Dec 2026" },
  { word: "Draft", ink: "graphite", date: "17 Dec 2026" },
];

/** What can lie under a sheet. "Punch again" goes through them in turn. */
function Inks() {
  const [run, setRun] = useState(0);
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-5">
      <div className="grid w-full grid-cols-1 items-end justify-items-start gap-x-7 gap-y-9 rounded-[10px] bg-card px-7 py-8 shadow-(--moon-elevation-sheet) sm:grid-cols-3">
        {INKS.map((s, i) => (
          <Stamp key={`${s.word}-${run}`} ink={s.ink} date={s.date} appear={run > 0} delay={i * 180}>
            {s.word}
          </Stamp>
        ))}
      </div>
      <Button variant="secondary" onClick={() => setRun((r) => r + 1)}>
        Punch again
      </Button>
    </div>
  );
}

const LEDGER = [
  ["INV-2038", "Marlow Type Foundry", "£860.00", "Paid"],
  ["INV-2043", "Northfield Studio", "£1,260.00", "Approved"],
  ["INV-2037", "Okra Kitchen", "£7,425.00", "Received"],
  ["INV-2044", "Juniper Health", "£5,300.00", "Draft"],
] as const;

/** Three sizes, and the still one in a ledger. */
function Sizes() {
  const [run, setRun] = useState(0);
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-8">
      <div className="flex w-full flex-wrap items-end justify-between gap-x-6 gap-y-7 rounded-[10px] bg-card px-7 py-7 shadow-(--moon-elevation-sheet)">
        <Stamp key={`lg-${run}`} size="lg" date="24 Dec 2026" appear={run > 0}>
          Paid
        </Stamp>
        <Stamp key={`md-${run}`} date="24 Dec 2026" appear={run > 0} delay={200}>
          Paid
        </Stamp>
        <Stamp key={`sm-${run}`} size="sm" date="24 Dec 2026" appear={run > 0} delay={400}>
          Paid
        </Stamp>
      </div>
      <table className="w-full text-[13px]/[18px]">
        <caption className="sr-only">Invoices</caption>
        <thead>
          <tr className="text-left text-(--moon-subtle-foreground)">
            <th scope="col" className="moon-label pb-2 font-normal">No.</th>
            <th scope="col" className="moon-label hidden pb-2 font-normal sm:table-cell">Client</th>
            <th scope="col" className="moon-label pb-2 text-right font-normal">Amount</th>
            <th scope="col" className="moon-label pb-2 pl-4 text-right font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {LEDGER.map(([no, client, amount, status]) => (
            <tr key={no} className="border-t-[0.5px] border-(--moon-border-strong)">
              <td className="py-2.5 text-[13px] whitespace-nowrap tabular-nums">{no}</td>
              <td className="hidden py-2.5 text-muted-foreground sm:table-cell">{client}</td>
              <td className="py-2.5 text-right text-[13px] whitespace-nowrap tabular-nums">{amount}</td>
              <td className="py-2.5 pl-4 text-right">
                <Stamp size="badge">{status}</Stamp>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
        Punch again
      </Button>
    </div>
  );
}

const WORDS: { word: string; lang: string; ink: StampInk }[] = [
  { word: "Payé", lang: "fr", ink: "blue" },
  { word: "Bezahlt", lang: "de", ink: "blue" },
  { word: "Оплачено", lang: "ru", ink: "blue" },
  { word: "已付款", lang: "zh", ink: "blue" },
  { word: "領収済", lang: "ja", ink: "blue" },
  { word: "مدفوع", lang: "ar", ink: "blue" },
];
/** Paid, in six languages. Two of them are in the face; the others are read off the browser’s own letters. */
function Words() {
  return (
    <div className="mx-auto grid w-full max-w-[640px] grid-cols-2 items-end justify-items-start gap-x-7 gap-y-9 rounded-[10px] bg-card px-7 py-8 shadow-(--moon-elevation-sheet) sm:grid-cols-3">
      {WORDS.map((s) => (
        <Stamp key={s.word} lang={s.lang} ink={s.ink} appear={false}>
          {s.word}
        </Stamp>
      ))}
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "words") return <Words />;
  if (state === "inks") return <Inks />;
  if (state === "sizes") return <Sizes />;
  return <Invoice />;
}

/** Tile: a small invoice, with the foot of the sheet left bare for PAID to go through. */
function Tile({ run }: { run: number }) {
  return (
    <div className="relative isolate w-[236px] rounded-[11px]">
      <span aria-hidden className={UNDER} />
      <div className="relative h-[182px] rounded-[11px] bg-card px-[18px] pt-3.5 shadow-[0_0_0_0.5px_var(--moon-border-strong),var(--moon-elevation-control)]">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px]/[18px] font-medium tracking-[-0.01em]">Northfield Studio</span>
          <span className="text-[13px]/[18px] font-medium tabular-nums">£4,800.00</span>
        </div>
        <p className="mt-0.5 border-b-[0.5px] border-(--moon-border-strong) pb-2.5 text-[11.5px]/[16px] text-muted-foreground">Invoice 2041</p>
        <Stamp key={run} size="lg" date="24 Dec 2026" appear={run > 0} className="!absolute bottom-[16px] left-[18px]">
          Paid
        </Stamp>
      </div>
    </div>
  );
}

function Default() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4">
      <div className="w-full rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Invoice #2041</p>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium",
              paid ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800",
            )}
          >
            {paid ? "Paid" : "Pending"}
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold">£4,800.00</p>
        <p className="text-sm text-gray-500">Due Dec 14, 2026</p>
      </div>
      <button
        className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
        onClick={() => setPaid(!paid)}
      >
        {paid ? "Mark as unpaid" : "Mark as paid"}
      </button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
