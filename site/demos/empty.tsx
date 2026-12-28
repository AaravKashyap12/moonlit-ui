"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { EmptyState, type EmptyReason } from "@/registry/moonlit/empty-state";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import type { Demo } from "./types";
import { part } from "@/site/parts/empty";

function FirstUse() {
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-xl bg-card shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-medium text-foreground">Spring catalogue</span>
        <span className="text-[13px]/[18px] text-(--moon-subtle-foreground) tabular-nums">0 files</span>
      </div>
      <EmptyState
        reason="empty"
        title="No proofs yet"
        description="Upload a PDF or an image and it is set here for review, page by page."
        action={<Button>Upload a proof</Button>}
        secondary={
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            What files work?
          </Button>
        }
      />
    </div>
  );
}

const COPY: Record<EmptyReason, { tab: string; title: string; description: string; action: string; next: EmptyReason }> = {
  empty: {
    tab: "Empty",
    title: "No proofs yet",
    description: "Upload a PDF or an image and it is set here for review, page by page.",
    action: "Upload a proof",
    next: "error",
  },
  "no-results": {
    tab: "No results",
    title: "Nothing matches “Vermeer”",
    description: "No proof in Spring catalogue has that name or tag. Check the spelling, or clear the search.",
    action: "Clear search",
    next: "empty",
  },
  error: {
    tab: "Error",
    title: "The upload stopped",
    description: "cover-final.tif is 240 MB; the limit is 200 MB. Export it smaller and try again.",
    action: "Choose another file",
    next: "no-results",
  },
};

function Reasons() {
  const [reason, setReason] = useState<EmptyReason>("no-results");
  const [busy, setBusy] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const act = () => {
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setReason(COPY[reason].next);
    }, 650);
  };
  const c = COPY[reason];
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-4">
      <Tabs value={reason} onValueChange={(v) => setReason(v as EmptyReason)}>
        <TabsList aria-label="Reason">
          {(Object.keys(COPY) as EmptyReason[]).map((r) => (
            <TabsTab key={r} value={r}>
              {COPY[r].tab}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
      <div className="w-full rounded-xl bg-card shadow-[inset_0_0_0_1px_var(--border)]">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <span className="text-sm font-medium text-foreground">Spring catalogue</span>
          <span className="text-[13px]/[18px] text-muted-foreground">{reason === "no-results" ? "Search: Vermeer" : reason === "error" ? "Upload" : "0 files"}</span>
        </div>
        <EmptyState
          reason={reason}
          title={c.title}
          description={c.description}
          action={
            <Button variant={reason === "empty" ? "primary" : "secondary"} loading={busy} onClick={act}>
              {c.action}
            </Button>
          }
        />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "reasons" ? <Reasons /> : <FirstUse />;
}

const ORDER: EmptyReason[] = ["empty", "no-results", "error"];

/** Tile: the next reason; the drawing's shapes travel into the new scene. */
function Tile({ run }: { run: number }) {
  const reason = ORDER[run % ORDER.length]!;
  const c = COPY[reason];
  return (
    <div className="w-[240px]">
      <EmptyState size="sm" draw={false} reason={reason} title={c.title} className="py-0" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col items-center gap-3 rounded-lg border border-gray-200 bg-white px-6 py-10 text-center dark:border-gray-800 dark:bg-gray-900">
      <div className="flex size-12 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400 dark:bg-gray-800">?</div>
      <p className="font-semibold text-gray-900 dark:text-gray-100">{state === "reasons" ? "No results found" : "No items"}</p>
      <p className="text-sm text-gray-500">Get started by creating a new item.</p>
      <button className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white">Create item</button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
