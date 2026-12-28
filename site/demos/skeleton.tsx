"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Skeleton, SkeletonSwap, SkeletonText } from "@/registry/moonlit/skeleton";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/skeleton";

/** Loads on mount and again on `reload()`, taking a realistic, slightly uneven time. */
function useLoad(ms: number) {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(0);
  const timer = useRef(0);
  useEffect(() => {
    setLoading(true);
    timer.current = window.setTimeout(() => setLoading(false), ms + (token % 2) * 400);
    return () => window.clearTimeout(timer.current);
  }, [token, ms]);
  return { loading, reload: () => setToken((t) => t + 1) };
}

function Monogram({ children, className }: { children: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-muted text-[13px]/[18px] font-medium text-muted-foreground", className)}>
      {children}
    </span>
  );
}

function ClientPlaceholder() {
  return (
    <div className="p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <SkeletonText className="text-sm" widths={["38%"]} />
          <SkeletonText className="text-[13px]/[18px]" widths={["62%"]} />
        </div>
      </div>
      <SkeletonText className="mt-4 text-sm" lines={2} widths={[1, 0.56]} />
      <div className="mt-4 flex items-center justify-between border-t pt-3">
        <SkeletonText className="w-28 text-[13px]/[18px]" />
        <SkeletonText className="w-16 text-sm" />
      </div>
    </div>
  );
}

function ClientCard({ loading }: { loading: boolean }) {
  return (
    <SkeletonSwap loading={loading} label="client" placeholder={<ClientPlaceholder />}>
      <div className="p-5">
        <div className="flex items-center gap-3">
          <Monogram>ID</Monogram>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">Inès Duarte</p>
            <p className="truncate text-[13px]/[18px] text-muted-foreground">Art director, Atelier Nord</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-foreground text-pretty">
          Prefers uncoated stock and proofs on the press. Spring run each March.
        </p>
        <div className="mt-4 flex items-center justify-between border-t pt-3">
          <span className="text-[13px]/[18px] text-muted-foreground">Last order 12 Nov</span>
          <span className="text-sm font-medium text-foreground tabular-nums">£2,480</span>
        </div>
      </div>
    </SkeletonSwap>
  );
}

const orders = [
  ["AN", "Spring catalogue, 48 pp", "Atelier Nord, 4,000 copies", "£6,120"],
  ["HP", "Letterpress invitations", "Hollis & Park, 240 copies", "£860"],
  ["MW", "Annual report, 32 pp", "Marlowe Works, 1,200 copies", "£3,415"],
  ["OB", "Menu cards, duplex", "Old Bakery, 600 copies", "£392"],
] as const;

function Orders({ loading }: { loading: boolean }) {
  return (
    <ul className="divide-y">
      {orders.map(([mono, title, meta, total], i) => (
        <li key={mono} className="px-5 py-3">
          <SkeletonSwap
            loading={loading}
            label={i === 0 ? "orders" : undefined}
            placeholder={
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <SkeletonText className="text-sm" widths={[["52%", "44%", "48%", "36%"][i]!]} />
                  <SkeletonText className="text-[13px]/[18px]" widths={[["66%", "58%", "62%", "50%"][i]!]} />
                </div>
                <SkeletonText className="w-12 text-sm" />
              </div>
            }
          >
            <div className="flex items-center gap-3">
              <Monogram>{mono}</Monogram>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{title}</p>
                <p className="truncate text-[13px]/[18px] text-muted-foreground">{meta}</p>
              </div>
              <span className="w-12 text-right text-sm text-foreground tabular-nums">{total}</span>
            </div>
          </SkeletonSwap>
        </li>
      ))}
    </ul>
  );
}

function Proof({ state }: { state: string }) {
  const { loading, reload } = useLoad(state === "list" ? 2000 : 1800);
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-4">
      <div className="rounded-[14px] bg-card shadow-(--moon-elevation-sheet)">
        {state === "list" ? (
          <>
            <p className="px-5 pt-4 pb-1 text-sm font-medium text-foreground">Recent orders</p>
            <Orders loading={loading} />
          </>
        ) : (
          <ClientCard loading={loading} />
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px]/[18px] text-muted-foreground" aria-hidden>
          {loading ? "Fetching…" : "Up to date"}
        </span>
        <Button variant="secondary" size="sm" onClick={reload}>
          Reload
        </Button>
      </div>
    </div>
  );
}

/** Tile: the placeholder develops from blank paper, then the row arrives in its place. */
function Tile({ run }: { run: number }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!run) return;
    setLoading(true);
    const t = window.setTimeout(() => setLoading(false), 1900);
    return () => window.clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[240px] rounded-[12px] bg-card p-4 shadow-[inset_0_0_0_0.5px_var(--moon-border-strong)]">
      <SkeletonSwap
        loading={loading}
        placeholder={
          // At rest the placeholder is already developed; each run develops it from blank.
          <div key={run} className={run ? undefined : "[&_.moon-skeleton-bone]:animate-none"}>
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonText className="text-sm" widths={["46%"]} />
                <SkeletonText className="text-[13px]/[18px]" widths={["70%"]} />
              </div>
            </div>
            <SkeletonText className="mt-3 text-[13px]/[18px]" lines={2} widths={[1, 0.6]} />
          </div>
        }
      >
        <div className="flex items-center gap-3">
          <Monogram className="size-9">ID</Monogram>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">Inès Duarte</p>
            <p className="truncate text-[13px]/[18px] text-muted-foreground">Atelier Nord</p>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-[13px]/[18px] text-muted-foreground">Prefers uncoated stock and proofs on the press.</p>
      </SkeletonSwap>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const rows = state === "list" ? 4 : 1;
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3">
          <div className="size-10 rounded-full bg-gray-200 dark:bg-gray-800" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };
