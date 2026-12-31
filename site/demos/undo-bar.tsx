"use client";

import { Archive } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Checkbox } from "@/registry/moonlit/checkbox";
import { UndoBar, useUndo } from "@/registry/moonlit/undo-bar";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/undo-bar";

type Letter = { id: string; who: string; tone: string; what: string; when: string };
const letters: Letter[] = [
  { id: "priya", who: "Priya", tone: "#c92c6c", what: "Which blue did we say?", when: "09:31" },
  { id: "shop", who: "Paper shop", tone: "#26407f", what: "Your order is on its way", when: "09:12" },
  { id: "tom", who: "Tom", tone: "#12805a", what: "The proofs, with the moon the right way up", when: "08:40" },
  { id: "ink", who: "Ink and Sons", tone: "#6a4bb0", what: "Ten colours we no longer make", when: "08:02" },
  { id: "kofi", who: "Kofi", tone: "#a35c00", what: "I have found the other key", when: "Tue" },
  { id: "tide", who: "Tide table", tone: "#2d6a83", what: "Low water at four tomorrow", when: "Tue" },
];

function Box({ start, small, box }: { start?: boolean; small?: boolean; box?: React.Ref<HTMLDivElement> }) {
  const mail = useUndo(letters.map((l) => l.id));
  const [picked, setPicked] = useState(["shop", "ink", "tide"]);
  const list = letters.slice(0, small ? 5 : 6);
  const away = () => mail.act(small ? "Three put away" : `${["", "One letter", "Two letters", "Three letters", "Four letters", "Five letters", "Six letters"][picked.length]} put away`, mail.now.filter((id) => !picked.includes(id)));
  // the page opens with it just done
  useEffect(() => {
    if (!start) return;
    const t = window.setTimeout(away, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);
  return (
    <div ref={box} className={cn("relative overflow-clip bg-card text-foreground shadow-(--moon-elevation-float)", small ? "h-[300px] w-[384px] rounded-[20px]" : "h-[480px] rounded-[18px]")}>
      <div className="flex h-[52px] items-center gap-3 border-b px-4">
        <h2 className="text-[15px] font-[570]">Letters</h2>
        {/* not switched off, only said to be: the keyboard stays on it when the last of them has gone */}
        <button type="button" aria-disabled={!picked.some((id) => mail.now.includes(id))} onClick={() => picked.some((id) => mail.now.includes(id)) && away()} data-away className="ms-auto flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13.5px] font-[540] outline-none not-aria-disabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40 pointer-coarse:h-11"><Archive aria-hidden className="size-4" />Put away</button>
      </div>
      <ul>
        {list.map((l) => {
          const here = mail.shown.includes(l.id);
          // held: those that would come back are the ones that stand out
          const back = mail.peeking && !mail.now.includes(l.id);
          return (
            <li key={l.id} inert={!here} className={cn("grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows,opacity] duration-[420ms] ease-(--moon-ease-quiet) motion-reduce:transition-none", here ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
              <label className={cn("flex min-h-0 items-center gap-3 overflow-clip border-b px-4 text-[13.5px]/[18px]", back ? "bg-(--moon-brand)/[0.09]" : mail.peeking ? "opacity-40" : "has-data-checked:bg-foreground/[0.03]")}>
                <Checkbox checked={picked.includes(l.id)} onCheckedChange={(on) => setPicked((p) => (on ? [...p, l.id] : p.filter((x) => x !== l.id)))} aria-label={l.who} />
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: l.tone }}>{l.who[0]}</span>
                <span className="min-w-0 flex-1 py-[9px]"><span className="block truncate font-[550]">{l.who}</span><span className="block truncate text-muted-foreground">{l.what}</span></span>
                <span className="text-[12.5px] text-muted-foreground tabular-nums">{l.when}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="absolute inset-x-3 bottom-3 flex justify-center"><UndoBar {...mail.bar} seconds={small ? 0 : 8} hotkey={!small} /></div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <Box key={state} start={state === "done"} />
      <p className="px-3 pt-3 text-center text-[13px]/[18px] text-muted-foreground"><Tip touch="Put your finger on Before and keep it there.">Hold Before down with the mouse, or with the space bar.</Tip></p>
    </div>
  );
}

/** Tile: three have just been put away and the bar is there. Before is held, and for as long as that they are back. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const find = (sel: string) => box.current?.querySelector<HTMLElement>(sel);
    const send = (type: string, to: EventTarget | null | undefined) => to?.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerType: "mouse" }));
    const t = [
      window.setTimeout(() => send("pointerdown", find(".moon-undo-before")), 350),
      window.setTimeout(() => send("pointerup", window), 2200),
    ];
    return () => (t.forEach(clearTimeout), void send("pointerup", window));
  }, [run]);
  return (
    <div onClick={(e) => e.preventDefault()} className="-mx-[57px] -my-[42px] scale-[0.7]">
      <Box small start box={box} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
