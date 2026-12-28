"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { GripVertical } from "lucide-react";
import { SortableList } from "@/registry/moonlit/sortable-list";
import { cn } from "@/lib/utils";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/sortable";

type Job = { id: string; title: string; client: string; detail: string };

const jobs: Job[] = [
  { id: "covers", title: "Cover proofs", client: "Orrery Press", detail: "4 plates" },
  { id: "signatures", title: "Catalogue signatures", client: "Atlas Bindery", detail: "12 sheets" },
  { id: "letterhead", title: "Letterhead reprint", client: "Halden Press", detail: "2,000 sheets" },
  { id: "posters", title: "Exhibition posters", client: "Kiln Studio", detail: "60 sheets" },
  { id: "specimen", title: "Specimen booklet", client: "Marlow Type Foundry", detail: "32 pages" },
  { id: "boards", title: "Site boards", client: "Quay Architects", detail: "6 boards" },
];

function Proof() {
  const [order, setOrder] = useState(jobs);
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="text-[24px]/[28px] tracking-[-0.02em] text-foreground">Run order</h3>
        <p className="text-[13px]/[18px] text-muted-foreground">Thursday 17 Dec</p>
      </div>
      <SortableList aria-label="Run order" items={order} onReorder={setOrder} getLabel={(j) => j.title}>
        {(job) => (
          <div className="flex min-w-0 flex-1 items-baseline gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{job.title}</p>
              <p className="truncate text-[13px]/[18px] text-muted-foreground">{job.client}</p>
            </div>
            <span className="hidden text-[13px]/[18px] whitespace-nowrap text-muted-foreground tabular-nums min-[400px]:inline">{job.detail}</span>
          </div>
        )}
      </SortableList>
      <p className="mt-4 text-[13px]/[18px] text-muted-foreground"><Tip touch="Drag a handle, or use the menu on each slip.">Drag a handle, or focus it and press Space.</Tip></p>
    </div>
  );
}

const SPRING: Transition = { type: "spring", visualDuration: 0.44, bounce: 0.1 };
const tileJobs = jobs.slice(0, 3);

/** Tile: the third slip lifts, travels to the top under a fine rule, drops, and the others glide down. */
function Tile({ run }: { run: number }) {
  const reduce = useReducedMotion();
  const [order, setOrder] = useState(tileJobs);
  const [phase, setPhase] = useState<"rest" | "lift" | "carry">("rest");
  useEffect(() => {
    if (!run) return;
    setOrder(tileJobs);
    setPhase("lift");
    const a = setTimeout(() => setPhase("carry"), 260);
    const b = setTimeout(() => {
      setPhase("rest");
      setOrder([tileJobs[2]!, tileJobs[0]!, tileJobs[1]!]);
    }, 1080);
    const c = setTimeout(() => setOrder(tileJobs), 2500);
    return () => [a, b, c].forEach(clearTimeout);
  }, [run]);
  const moving = tileJobs[2]!.id;
  return (
    <div aria-hidden className="relative w-[228px]">
      <span
        className="moon-sortable-rule"
        style={{ opacity: phase === "carry" ? 1 : 0, translate: "0 -4px", transition: "opacity var(--moon-tempo-hover) var(--moon-ease-quiet)" }}
      />
      <ul className="flex flex-col gap-2">
        {order.map((job, i) => {
          const lifted = job.id === moving && phase !== "rest";
          return (
            <motion.li
              key={job.id}
              layout={reduce ? false : "position"}
              transition={{ layout: SPRING, y: SPRING, scale: { type: "spring", visualDuration: 0.26, bounce: 0 } }}
              animate={{ y: lifted && phase === "carry" && !reduce ? -80 : 0, scale: lifted && !reduce ? 1.01 : 1 }}
              data-lifted={lifted ? "" : undefined}
              className={cn("moon-sortable-slip relative flex h-8 items-center rounded-[8px] bg-card", lifted && "z-10")}
            >
              <span className="moon-sortable-shadow" />
              <GripVertical className={cn("mx-1.5 size-3.5", lifted ? "text-foreground" : "text-(--moon-subtle-foreground)")} strokeWidth={1.75} />
              <span className="w-6 text-[13px] text-muted-foreground tabular-nums">
                {phase === "carry" ? (lifted ? 1 : i + 2) : i + 1}
              </span>
              <span className="flex h-full min-w-0 items-center truncate border-l border-dashed border-(--moon-border-strong) pl-2.5 text-[13px] text-foreground">
                {job.title}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

function Default() {
  const [order, setOrder] = useState(jobs);
  const swap = (i: number, j: number) => {
    const next = order.slice();
    [next[i], next[j]] = [next[j]!, next[i]!];
    setOrder(next);
  };
  return (
    <ul className="mx-auto w-full max-w-[420px] divide-y divide-gray-200 rounded-md border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
      {order.map((j, i) => (
        <li key={j.id} className="flex items-center justify-between px-4 py-2 text-sm text-gray-800 dark:text-gray-200">
          {j.title}
          <span className="flex gap-1">
            <button className="rounded px-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" disabled={i === 0} onClick={() => swap(i, i - 1)}>
              ↑
            </button>
            <button className="rounded px-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" disabled={i === order.length - 1} onClick={() => swap(i, i + 1)}>
              ↓
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
