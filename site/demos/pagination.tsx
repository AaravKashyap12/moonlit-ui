"use client";

import { useEffect, useState } from "react";
import { Pagination } from "@/registry/moonlit/pagination";
import type { Demo } from "./types";
import { part } from "@/site/parts/pagination";

const PER = 10;

function Results({ total, count, label }: { total: number; count: number; label: string }) {
  const [page, setPage] = useState(total > 7 ? 5 : 2);
  const from = (page - 1) * PER + 1;
  const to = Math.min(count, page * PER);
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-3">
      <div className="flex items-baseline justify-between gap-4 max-[400px]:px-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          <span className="text-foreground">
            {from}–{to}
          </span>{" "}
          of {count}
        </p>
      </div>
      <Pagination className="mt-5 justify-center" total={total} page={page} onPageChange={setPage} aria-label={`${label} pages`} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "few" ? <Results key="few" total={5} count={46} label="Proofs" /> : <Results key="long" total={19} count={184} label="Invoices" />;
}

/** Tile: the next page; the marker holds still while the numbers roll past it. */
function Tile({ run }: { run: number }) {
  const [page, setPage] = useState(6);
  useEffect(() => {
    if (run) setPage(6 + (run % 4));
  }, [run]);
  return (
    <Pagination
      inert
      total={14}
      page={page}
      siblings={0}
      aria-label="Pages"
      className="gap-1 [--pg-h:32px] [&_.moon-pg-step]:w-8 [&_.moon-pg-step]:justify-center [&_.moon-pg-step]:px-0 [&_.moon-pg-step-label]:hidden"
    />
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
