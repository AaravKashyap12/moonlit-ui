"use client";

import { useEffect, useState } from "react";
import { Shortcuts, type Shortcut } from "@/registry/moonlit/shortcuts";
import type { Demo } from "./types";
import { part } from "@/site/parts/shortcuts";

const keys: Shortcut[] = [
  { keys: ["N"], label: "New note" },
  { keys: ["E"], label: "Archive" },
  { keys: ["L"], label: "Put off" },
  { keys: ["R"], label: "Reply" },
  { keys: ["G"], label: "Go to…" },
  { keys: ["J"], label: "Next" },
  { keys: ["K"], label: "One before" },
  { keys: ["X"], label: "Choose" },
  { keys: ["/"], label: "Search" },
  { keys: ["1"], label: "Inbox" },
  { keys: ["2"], label: "Releases" },
  { keys: ["3"], label: "People" },
  { keys: ["Enter"], label: "Open it" },
  { keys: ["mod", "K"], label: "Find" },
  { keys: ["mod", "B"], label: "Sidebar" },
  { keys: ["mod", "Enter"], label: "Send" },
  { keys: ["mod", "S"], label: "Save" },
  { keys: ["mod", "Z"], label: "Undo" },
  { keys: ["mod", "D"], label: "Copy the note" },
  { keys: ["mod", "\\"], label: "Side by side" },
  { keys: ["shift", "J"], label: "And the next" },
  { keys: ["shift", "K"], label: "And before" },
  { keys: ["shift", "E"], label: "Archive all" },
  { keys: ["?"], label: "This board" },
  { keys: ["mod", "shift", "Z"], label: "Redo" },
  { keys: ["mod", "shift", "Enter"], label: "Send later" },
];

function App({ start }: { start: boolean }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (frame && start) setOpen(true);
  }, [frame, start]);
  return (
    <div className="mx-auto w-full max-w-[920px]">
      <div ref={setFrame} className="relative h-[540px] overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-sheet)">
        <div className="flex h-14 items-center justify-between border-b px-6 max-sm:px-4">
          <h2 className="text-[15px] font-[570]">Release 4.2</h2>
          <button type="button" onClick={() => setOpen(true)} className="-me-3 inline-flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13.5px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Keys <kbd className="rounded-[6px] bg-muted px-1.5 font-sans text-[12px]">?</kbd>
          </button>
        </div>
        <ul className="px-6 text-[14px]/[20px] max-sm:px-4">
          {["Faster search", "Quiet hours", "Long exports", "Shared drafts", "Offline notes", "Dark covers", "Mend the bell"].map((n, i) => <li key={n} className="flex justify-between border-b py-3"><span className="font-medium">{n}</span><span className="text-muted-foreground">{i < 2 ? "Ready" : "In review"}</span></li>)}
        </ul>
        <Shortcuts shortcuts={keys} open={open} onOpenChange={setOpen} container={frame} />
      </div>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground">{/* the width at which the part itself turns into a list */}
        <span className="max-[820px]:hidden">Press any key and it tells you what it does, without doing it. Hold ⌘ to see the rest.</span>
        <span className="min-[821px]:hidden">Where there is no room for a keyboard it is a list.</span></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <App key={state} start={state === "open"} />;
}

const small = [["Q", "W", "E", "R", "T"], ["A", "S", "D", "F", "G"], ["⌘", "Z", "X", "C", "V"]];
const faces: Record<string, string>[] = [{ E: "Archive", R: "Reply", G: "Go to…", X: "Choose" }, { S: "Save", Z: "Undo", D: "Copy it", V: "Paste" }];
/** Tile: ⌘ goes down, and the keys change what they say. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(0);
  const [hit, setHit] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setOn(1), 350), window.setTimeout(() => setHit(true), 1250), window.setTimeout(() => setHit(false), 1600), window.setTimeout(() => setOn(0), 2700)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="grid w-[268px] gap-[5px] rounded-[17px] bg-muted p-2.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      {small.map((row, r) => (
        <div key={r} className="moon-keys-row">
          {row.map((k) => {
            const says = faces[on][k];
            const mod = k === "⌘";
            return (
              <span key={k} data-does={says ? "" : undefined} data-mod={mod ? "" : undefined} data-on={mod && on ? "" : undefined} data-hit={k === "Z" && hit ? "" : undefined} className="moon-keys-cap">
                <span className="moon-keys-glyph">{k}</span>
                {says && <span key={says} className="moon-keys-label">{says}</span>}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
