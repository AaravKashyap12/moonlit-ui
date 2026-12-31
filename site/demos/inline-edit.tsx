"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { InlineEdit } from "@/registry/moonlit/inline-edit";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/inline-edit";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Proof({ state }: { state: string }) {
  const fails = state === "failed";
  const save = async () => {
    await wait(900);
    if (fails) throw new Error("offline");
  };
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <InlineEdit
        as="h3"
        label="Project name"
        defaultValue="Spring catalogue"
        confirm={state === "confirm"}
        onSave={save}
        className="mt-1"
        textClassName="text-[24px]/[28px] tracking-[-0.02em] text-foreground"
      />
      <dl className="mt-5 grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
        <dt className="text-muted-foreground">Client</dt>
        <dd>
          <InlineEdit label="Client" defaultValue="Northfield Studio" confirm={state === "confirm"} onSave={save} textClassName="text-sm text-foreground" />
        </dd>
        <dt className="text-muted-foreground">Print run</dt>
        <dd>
          <InlineEdit
            label="Print run"
            defaultValue="2,500 copies"
            onSave={save}
            validate={(v) => (/\d/.test(v) ? null : "Include a number.")}
            textClassName="text-sm text-foreground tabular-nums"
          />
        </dd>
      </dl>
      <p className="mt-5 text-[13px] text-muted-foreground">
        {fails ? "This sheet is offline: saves fail and roll back." : <Tip touch="Tap any value to edit it.">Click any value to edit it. Enter saves, Escape cancels.</Tip>}
      </p>
    </div>
  );
}

const before = "Spring catalogue";
const after = "Spring catalogue, proof 4";

/** Tile: the title takes its writing rule, the words are added, and the save lands with a tick. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "edit" | "saving" | "saved">("rest");
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!run) return;
    setPhase("edit");
    setTyped(0);
    const extra = after.length - before.length;
    const ts: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i <= extra; i++) ts.push(setTimeout(() => setTyped(i), 300 + i * 45));
    const end = 300 + extra * 45;
    ts.push(setTimeout(() => setPhase("saving"), end + 250));
    ts.push(setTimeout(() => setPhase("saved"), end + 850));
    ts.push(setTimeout(() => setPhase("rest"), end + 2600));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const text = run ? after.slice(0, before.length + typed) : before;
  const shownText = phase === "edit" ? text : run ? after : before;
  return (
    <div className="moon-ie-root w-[242px] rounded-[14px] bg-card px-5 pt-4 pb-5 shadow-(--moon-elevation-sheet)" data-phase={phase === "saving" ? "saving" : "idle"}>
      <p className="moon-label mb-1 text-muted-foreground">Project</p>
      <div className="moon-ie-line text-lg font-medium text-foreground">
        <span className="moon-ie-cell" data-on={phase === "edit" ? "" : undefined} style={{ "--rule-origin": "0%" } as React.CSSProperties}>
          <span className="moon-ie-display">
            <span className="moon-ie-text">
              {shownText}
              {phase === "edit" && <span className="ml-px inline-block h-[1lh] w-px translate-y-[3px] bg-foreground align-top" />}
            </span>
          </span>
          {phase === "saving" && <span className="moon-ie-note">Saving…</span>}
          {phase === "saved" && (
            <span className="moon-ie-note">
              <svg viewBox="0 0 16 16" aria-hidden className="moon-ie-tick size-3.5">
                <path d="M3 8.6 6.4 12 13 4.5" pathLength={1} />
              </svg>
              Saved
            </span>
          )}
          {phase === "rest" && <Pencil className="moon-ie-pencil" style={{ opacity: 0.6 }} strokeWidth={1.75} />}
          <span aria-hidden className="moon-ie-rule" />
        </span>
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto flex w-full max-w-[320px] items-center gap-2">
      <input
        readOnly
        value="Spring catalogue"
        className="h-9 flex-1 rounded-md border border-gray-300 bg-white px-3 text-lg font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      />
      <button className="h-9 rounded-md bg-gray-900 px-3 text-sm text-white dark:bg-gray-100 dark:text-gray-900">Save</button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
