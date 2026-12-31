"use client";

import { useEffect, useState } from "react";
import { Archive, BellOff, Check, Copy } from "lucide-react";
import { KbdShortcut } from "@/registry/moonlit/kbd";
import type { Demo } from "./types";
import { part } from "@/site/parts/kbd";

const actions = [
  { id: "paid", label: "Mark as paid", keys: ["mod", "enter"], icon: Check, done: "Marked INV-2041 as paid" },
  { id: "dup", label: "Duplicate", keys: ["mod", "D"], icon: Copy, done: "Duplicated as INV-2045" },
  { id: "archive", label: "Archive", keys: ["E"], icon: Archive, done: "Archived INV-2041" },
  { id: "snooze", label: "Snooze until Monday", keys: ["H"], icon: BellOff, done: "Snoozed until Monday" },
] as const;

function Actions() {
  const [done, setDone] = useState<string>("");
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between px-5 pt-5">
        <div>
          <p className="text-[24px]/[28px] tracking-[-0.02em] font-medium text-foreground tabular-nums">£4,800.00</p>
          <p className="mt-1 text-[13px]/[18px] text-muted-foreground">Northfield Studio, INV-2041</p>
        </div>
        <span className="text-[13px]/[18px] text-muted-foreground">Due 14 Dec</span>
      </div>
      <ul className="mt-4 border-t p-1.5">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setDone(a.done)}
                className="flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm text-foreground outline-none transition-[background-color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-foreground/[0.04] hover:duration-(--moon-tempo-hover) focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Icon aria-hidden className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="flex-1">{a.label}</span>
                <KbdShortcut keys={[...a.keys]} size="sm" onTrigger={() => setDone(a.done)} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="border-t px-5 py-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px]/[18px] text-muted-foreground">Note to the client</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Typing E or H here writes letters"
            className="h-9 rounded-[8px] bg-foreground/[0.035] px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </label>
        <p aria-live="polite" className="mt-3 min-h-5 text-[13px]/[18px] text-muted-foreground">
          {done || "Try the shortcuts anywhere on the page."}
        </p>
      </div>
    </div>
  );
}

function Labels() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-4">
      <p className="text-sm font-medium text-foreground">Shortcuts</p>
      <p className="mt-2 text-[15px] leading-7 text-foreground text-pretty">
        Press <KbdShortcut keys={["shift", "?"]} size="sm" static /> for every shortcut, and{" "}
        <KbdShortcut keys={["esc"]} size="sm" static /> to close a panel.
      </p>
      <dl className="mt-5 grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-t pt-4 text-sm">
        <dt className="text-muted-foreground">Next proof</dt>
        <dd className="justify-self-end">
          <KbdShortcut keys={["J"]} static />
        </dd>
        <dt className="text-muted-foreground">Previous proof</dt>
        <dd className="justify-self-end">
          <KbdShortcut keys={["K"]} static />
        </dd>
        <dt className="text-muted-foreground">Approve</dt>
        <dd className="justify-self-end">
          <KbdShortcut keys={["shift", "mod", "enter"]} static />
        </dd>
        <dt className="text-muted-foreground">Move between pages</dt>
        <dd className="flex gap-2 justify-self-end">
          <KbdShortcut keys={["alt", "left"]} static />
          <KbdShortcut keys={["alt", "right"]} static />
        </dd>
      </dl>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "labels" ? <Labels /> : <Actions />;
}

const tileKeys = [
  ["Find", ["mod", "K"]],
  ["New invoice", ["N"]],
  ["Send", ["mod", "enter"]],
] as const;
/** Tile: three things and their keys. One after another the keys go down and come up, the last of a pair first. */
function Tile({ run }: { run: number }) {
  const [down, setDown] = useState(-1);
  useEffect(() => {
    if (!run) return;
    const t = tileKeys.flatMap((_, i) => [window.setTimeout(() => setDown(i), 220 + i * 720), window.setTimeout(() => setDown(-1), 220 + i * 720 + 300)]);
    return () => {
      t.forEach(clearTimeout);
      setDown(-1);
    };
  }, [run]);
  return (
    <div className="w-[236px] rounded-[15px] bg-card py-2 pr-3.5 pl-5 text-[14.5px] shadow-(--moon-elevation-sheet) [&_.moon-kbd]:rounded-[8px] [&_.moon-kbd]:text-[14px] [&_.moon-kbd]:[--kbd-depth:2px] [&_.moon-kbd]:[--kbd-h:30px]">
      {tileKeys.map(([label, keys], i) => (
        <div key={label} className="flex h-[52px] items-center justify-between border-b last:border-b-0">
          <span className={down === i ? "font-medium text-foreground" : "font-medium text-foreground/85"}>{label}</span>
          <KbdShortcut keys={[...keys]} static pressed={down === i} />
        </div>
      ))}
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col gap-2 text-sm text-gray-700 dark:text-gray-300">
      {actions.map((a) => (
        <div key={a.id} className="flex items-center justify-between">
          <span>{a.label}</span>
          <kbd className="rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300">
            {a.keys.map((k) => (k === "mod" ? "Ctrl" : k === "enter" ? "Enter" : k)).join("+")}
          </kbd>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
