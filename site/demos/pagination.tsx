"use client";

import { useState } from "react";
import { Pagination } from "@/registry/moonlit/pagination";
import type { Demo } from "./types";
import { part } from "@/site/parts/pagination";

const NAMES = ["Atlas Survey", "Bell & Rowe", "Cinder Lane Bakery", "Dovetail Joinery", "Ferrow & Co.", "Garrick Lighting", "Halden Press", "Harbour & Lane", "Juniper Health", "Kiln Studio", "Lowtide Books", "Marlow Type Foundry", "Northfield Studio", "Okafor Studio", "Orrery Press", "Pell Instruments", "Quay Architects", "Rosen Ceramics", "Sable Print Works", "Tarn Outdoor", "Vellum Studio", "Wren Books", "Yarrow Farm"];
/** 184 invoices, filed by client. */
const FILED = NAMES.flatMap((client, i) => Array.from({ length: 6 + ((i * 7) % 5) }, (_, k) => ({ client, no: `INV-${1860 + ((i * 37 + k * 11) % 184)}`, amount: 420 + ((i * 7919 + k * 613) % 97) * 85 }))).slice(0, 184);
const PER = 5;
const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** A long list in order: the edge says who is on each page, so a client is found in one move. */
function Results() {
  const [page, setPage] = useState(4);
  const total = Math.ceil(FILED.length / PER);
  const on = (p: number) => FILED.slice((p - 1) * PER, p * PER);
  const describe = (p: number) => {
    const first = on(p)[0].client;
    const last = on(p).at(-1)!.client;
    return first === last ? first : `${first} to ${last}`;
  };
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-[14px] bg-card px-6 pt-5 pb-5 shadow-(--moon-elevation-sheet) max-sm:px-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[19px]/[24px] font-medium tracking-[-0.01em]">Invoices</p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          <span className="text-foreground">
            {(page - 1) * PER + 1}–{Math.min(FILED.length, page * PER)}
          </span>{" "}
          of {FILED.length}
        </p>
      </div>
      <ul className="mt-3 h-[201px] text-sm">
        {on(page).map((r, i) => (
          <li key={i} className="flex h-10 items-center gap-4 border-t">
            <span className="min-w-0 flex-1 truncate font-medium">{r.client}</span>
            <span className="text-muted-foreground tabular-nums max-sm:hidden">{r.no}</span>
            <span className="w-24 text-right tabular-nums">{pounds.format(r.amount)}</span>
          </li>
        ))}
      </ul>
      <Pagination className="border-t pt-4" total={total} page={page} onPageChange={setPage} describe={describe} aria-label="Invoices, pages" />
    </div>
  );
}

function Few() {
  const [page, setPage] = useState(2);
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-3">
      <div className="flex items-baseline justify-between gap-4 max-[400px]:px-1">
        <p className="text-sm font-medium text-foreground">Proofs</p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          <span className="text-foreground">
            {(page - 1) * 10 + 1}–{Math.min(46, page * 10)}
          </span>{" "}
          of 46
        </p>
      </div>
      <Pagination className="mt-5 justify-center" total={5} page={page} onPageChange={setPage} aria-label="Proofs, pages" />
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "few" ? <Few /> : <Results />);

const LETTERS = ["Atlas to Bell", "Cinder to Dovetail", "Ferrow to Garrick", "Halden to Harbour", "Juniper to Kiln", "Lowtide to Marlow", "Northfield to Orrery", "Pell to Quay", "Rosen to Sable", "Tarn to Wren"];

/** Tile: the book is turned to another page, and a ribbon stays in the one before. */
function Tile({ run }: { run: number }) {
  return (
    <div className="w-[224px] [&_[data-slot=moon-pagination]]:hidden">
      <Pagination inert total={30} page={[7, 21, 12, 27][run % 4]} describe={(p) => LETTERS[Math.floor((p - 1) / 3)]} aria-label="Pages" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const total = state === "few" ? 5 : 19;
  const [page, setPage] = useState(5);
  const shown = total <= 7 ? Array.from({ length: total }, (_, i) => i + 1) : [1, "…", page - 1, page, page + 1, "…", total];
  return (
    <nav aria-label="Pagination" className="mx-auto flex w-full max-w-[420px] items-center justify-center gap-1 text-sm">
      <button onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-md px-3 py-1.5 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
        Previous
      </button>
      {shown.map((p, i) =>
        typeof p === "number" ? (
          <button
            key={i}
            onClick={() => setPage(p)}
            className={
              p === page
                ? "rounded-md bg-gray-900 px-3 py-1.5 text-white dark:bg-gray-100 dark:text-gray-900"
                : "rounded-md px-3 py-1.5 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            }
          >
            {p}
          </button>
        ) : (
          <span key={i} className="px-2 text-gray-400">
            {p}
          </span>
        ),
      )}
      <button onClick={() => setPage((p) => Math.min(total, p + 1))} className="rounded-md px-3 py-1.5 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
        Next
      </button>
    </nav>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
