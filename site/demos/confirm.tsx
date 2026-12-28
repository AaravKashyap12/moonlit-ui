"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { animate, useMotionValue } from "motion/react";
import { ConfirmDialog, FillingBin } from "@/registry/moonlit/confirm-dialog";
import type { Demo } from "./types";
import { part } from "@/site/parts/confirm";

const project = "Northfield rebrand";

function Proof({ state }: { state: string }) {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const after = useRef<HTMLButtonElement>(null);
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-xl border bg-card shadow-(--moon-highlight)">
      <div className="border-b px-4 py-3">
        <p className="text-sm font-medium text-foreground">Project settings</p>
      </div>
      <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 py-4">
        {deleted ? (
          <>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{project}</span> was deleted.
            </p>
            <Button key="reset" ref={after} size="sm" variant="ghost" onClick={() => setDeleted(false)}>
              Reset demo
            </Button>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <p className="text-sm font-medium">Delete this project</p>
              <p className="text-[13px]/[18px] text-muted-foreground">48 files, 3 shared links and all comments.</p>
            </div>
            <Button size="sm" variant="destructive" className="shrink-0" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              Delete project
            </Button>
          </>
        )}
      </div>
      {/* Mounted outside the row, so it can finish closing after the row has changed. */}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        mode={state === "click" ? "click" : "hold"}
        finalFocus={after}
        action="Delete project"
        item={project}
        consequence={
          <>
            Everyone on the team loses its 48 files, 3 shared links and every comment. This can’t be undone.
          </>
        }
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 500)).then(() => setDeleted(true))}
      />
      <p role="status" className="sr-only">
        {deleted ? `${project} was deleted.` : ""}
      </p>
    </div>
  );
}

const TILE_LABELS = [
  ["hold", "Hold to delete"],
  ["holding", "Keep holding…"],
  ["done", "Deleted"],
] as const;

/** Tile: the bin fills as if held, the lid shuts on “Deleted”, then the bin empties and the slip is ready again. */
function Tile({ run }: { run: number }) {
  const progress = useMotionValue(0);
  const [phase, setPhase] = useState<"hold" | "holding" | "done">("hold");
  useEffect(() => {
    if (!run) return;
    const timers: number[] = [];
    setPhase("holding");
    progress.set(0);
    const fill = animate(progress, 1, { duration: 0.9, ease: "linear" });
    let drain: ReturnType<typeof animate> | undefined;
    timers.push(window.setTimeout(() => setPhase("done"), 900));
    timers.push(
      window.setTimeout(() => {
        setPhase("hold");
        drain = animate(progress, 0, { type: "spring", visualDuration: 0.42, bounce: 0 });
      }, 2400),
    );
    return () => {
      fill.stop();
      drain?.stop();
      timers.forEach(clearTimeout);
      progress.set(0);
      setPhase("hold");
    };
  }, [run, progress]);
  return (
    <div className="w-[248px] rounded-[12px] border bg-popover shadow-(--moon-elevation-sheet)">
      <div className="px-3.5 pt-3 pb-3">
        <p className="text-[13px]/[18px] text-muted-foreground">Delete project</p>
        <p className="mt-0.5 text-[16px] leading-5 font-semibold tracking-[-0.01em]">{project}</p>
      </div>
      <div className="flex items-center justify-end gap-2 border-t px-3.5 py-2.5">
        <Button size="sm" variant="secondary" tabIndex={-1}>
          Cancel
        </Button>
        <Button
          size="sm"
          variant="destructive"
          tabIndex={-1}
          data-held={phase === "holding" || undefined}
          data-phase={phase === "holding" ? "filling" : "idle"}
          className="moon-hold-button"
        >
          <FillingBin progress={progress} open={phase === "holding"} />
          <span className="grid justify-items-start">
            {TILE_LABELS.map(([key, text]) => (
              <span key={key} data-slot="moon-hold-label" data-on={key === phase || undefined} className="col-start-1 row-start-1 whitespace-nowrap">
                {text}
              </span>
            ))}
          </span>
        </Button>
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="w-[380px] rounded-lg bg-white p-6 shadow-xl dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Are you absolutely sure?</h2>
      <p className="mt-2 text-sm text-gray-500">This action cannot be undone. This will permanently delete your project.</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200">
          Cancel
        </button>
        <button className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white">Continue</button>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
