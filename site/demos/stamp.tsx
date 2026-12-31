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

/** An invoice slip. Marking it paid stamps PAID onto the sheet. */
function Invoice() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col items-center gap-5">
      <article
        aria-label="Invoice INV-2041"
        className="relative w-full overflow-hidden rounded-[10px] bg-card px-6 pt-5 pb-6 text-card-foreground shadow-(--moon-elevation-sheet)"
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

        {/* the terms on the left, blank paper kept on the right for the stamp, so it never lands on a word */}
        <div className="mt-5 grid min-h-[136px] grid-cols-[minmax(0,1fr)_216px] gap-4 max-[380px]:min-h-[176px] max-[380px]:grid-cols-1 max-[380px]:content-between">
          <p className="text-xs leading-4 text-pretty text-(--moon-subtle-foreground)">
            {paid ? "Paid in full, with thanks." : "Payable within 14 days to Northfield Studio Ltd. Thank you."}
          </p>
          {paid && (
            <Stamp date="14 Dec 2026" around={["Northfield Studio", "INV-2041"]} waves className="pointer-events-none self-center justify-self-start">
              Paid
            </Stamp>
          )}
        </div>
      </article>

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

/** Six days in one month, so the moon goes from new to full and back. */
const INKS: { word: string; ink: StampInk; date: string; rotate: number }[] = [
  { word: "Received", ink: "blue", date: "10 Dec 2026", rotate: -8 },
  { word: "Approved", ink: "green", date: "14 Dec 2026", rotate: 5 },
  { word: "Draft", ink: "graphite", date: "17 Dec 2026", rotate: -4 },
  { word: "Paid", ink: "oxblood", date: "24 Dec 2026", rotate: -11 },
  { word: "Overdue", ink: "oxblood", date: "30 Dec 2026", rotate: 7 },
  { word: "Void", ink: "graphite", date: "4 Jan 2027", rotate: -6 },
];

/** Every ink on one sheet. "Stamp again" lands them in turn. */
function Inks() {
  const [run, setRun] = useState(0);
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-5">
      <div className="grid w-full grid-cols-2 place-items-center gap-x-4 gap-y-8 rounded-[10px] bg-card px-6 py-9 shadow-(--moon-elevation-sheet) max-[380px]:px-3 max-[380px]:[&>*]:[zoom:0.84] sm:grid-cols-3">
        {INKS.map((s, i) => (
          <Stamp key={`${s.word}-${run}`} ink={s.ink} date={s.date} around="Ferrow and Company" rotate={s.rotate} appear={run > 0} delay={i * 130}>
            {s.word}
          </Stamp>
        ))}
      </div>
      <Button variant="secondary" onClick={() => setRun((r) => r + 1)}>
        Stamp again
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

/** Three landing sizes, and the static badge in a ledger. */
function Sizes() {
  const [run, setRun] = useState(0);
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-8">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-6">
        <Stamp key={`lg-${run}`} size="lg" date="24 Dec 2026" around={["Ferrow and Company", "Mill Lane"]} appear={run > 0}>
          Paid
        </Stamp>
        <Stamp key={`md-${run}`} date="24 Dec 2026" around={["Ferrow and Company", "Mill Lane"]} appear={run > 0} delay={140}>
          Paid
        </Stamp>
        <Stamp key={`sm-${run}`} size="sm" date="24 Dec 2026" appear={run > 0} delay={280}>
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
        Stamp again
      </Button>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "inks") return <Inks />;
  if (state === "sizes") return <Sizes />;
  return <Invoice />;
}

/** Tile: a corner of an invoice; PAID lands on it. */
function Tile({ run }: { run: number }) {
  return (
    <div className="relative h-[155px] w-[220px] overflow-hidden rounded-[8px] bg-card px-4 pt-3 shadow-[0_0_0_0.5px_var(--moon-border-strong),var(--moon-elevation-control)]">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium tracking-[-0.01em]">Northfield Studio</span>
        <span className="text-[10px] text-(--moon-subtle-foreground) tabular-nums">INV-2041</span>
      </div>
      <dl className="mt-2.5 grid grid-cols-[1fr_auto] gap-y-1 text-[9.5px] leading-[13px]">
        {LINES.map(([item, amount]) => (
          <div key={item} className="contents">
            <dt className="truncate text-muted-foreground">{item}</dt>
            <dd className="text-right tabular-nums">{amount}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-baseline justify-between border-t-[0.5px] border-(--moon-border-strong) pt-1.5">
        <span className="text-[9.5px] text-muted-foreground">Total</span>
        <span className="text-[11px] font-medium tabular-nums">£4,800.00</span>
      </div>
      {/* struck across the foot of the sheet, and half off it */}
      <Stamp key={run} size="sm" date="24 Dec 2026" appear={run > 0} className="absolute right-[-14px] bottom-[-30px]">
        Paid
      </Stamp>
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
