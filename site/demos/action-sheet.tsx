"use client";

import { BookImage, Copy, Ellipsis, EyeOff, Send, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ActionSheet, type SheetAction } from "@/registry/moonlit/action-sheet";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/action-sheet";

function Moonrise({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 98" aria-hidden className={cn("block", className)}>
      <rect width="132" height="98" fill="#1c2a55" />
      {Array.from({ length: 13 }, (_, i) => <circle key={i} cx={(i * 41 + 9) % 132} cy={(i * 17 + 6) % 48} r=".8" fill="#fff" opacity=".75" />)}
      <circle cx="88" cy="36" r="17" fill="#f3efe2" />
      <path d="M0 68c20-14 36-15 55-5 16 8 27 7 42 0 13-6 24-6 35-2v37H0Z" fill="#0d1530" />
    </svg>
  );
}
const people = [["PN", "#c92c6c"], ["TL", "#12805a"], ["KM", "#a35c00"]] as const;

/** The photograph, and what each action would do to it. */
function Photo({ act, small }: { act: string | null; small?: boolean }) {
  const slow = "transition-[translate,rotate,scale,opacity,filter] duration-[460ms] ease-(--moon-ease-quiet)";
  const frame = "w-[132px] overflow-clip rounded-[9px] shadow-[0_0_0_1px_rgb(12_13_16/0.12),0_1px_3px_rgb(12_13_16/0.16)]";
  return (
    <span className={cn("relative grid place-items-center", small && "scale-[0.62]")}>
      {/* a second one, under the first until it is needed */}
      <span className={cn(slow, frame, "absolute", act === "copy" ? "translate-x-[34px] translate-y-[10px] rotate-[5deg]" : "opacity-0")}><Moonrise /></span>
      <span
        className={cn(slow, frame, "relative", {
          "-translate-x-[52px] scale-[0.82]": act === "send",
          "-translate-x-[30px] -translate-y-[6px] -rotate-[4deg]": act === "copy",
          "scale-[0.86] opacity-20 grayscale": act === "hide",
          "translate-y-[30px] rotate-[7deg] scale-[0.72] opacity-40 grayscale": act === "delete",
        })}
      >
        <Moonrise />
        <span className={cn(slow, "absolute inset-0 grid place-items-center bg-[#0c0d10]/25", act !== "cover" && "opacity-0")}>
          <span className="grid gap-1.5 text-center"><span className="text-[15px] font-semibold tracking-[-0.02em] text-white">Night walks</span><span className="mx-auto h-px w-8 bg-white/70" /></span>
        </span>
      </span>
      <span aria-hidden className={cn(slow, "absolute grid size-9 place-items-center rounded-full bg-foreground text-background", act !== "hide" && "scale-50 opacity-0")}><EyeOff className="size-[18px]" /></span>
      {people.map(([who, c], i) => (
        <span key={who} style={{ background: c, transitionDelay: act === "send" ? `${i * 45}ms` : "0ms", translate: act === "send" ? `74px ${(i - 1) * 40}px` : "10px 0px" }} className={cn(slow, "absolute grid size-8 place-items-center rounded-full text-[11px] font-semibold text-white", act !== "send" && "scale-50 opacity-0")}>{who}</span>
      ))}
      <svg viewBox="0 0 80 100" aria-hidden className={cn(slow, "absolute h-[100px] w-20 translate-x-[36px]", act !== "send" && "opacity-0")}>
        {[10, 50, 90].map((y) => <path key={y} d={`M14 50C34 50 34 ${y} 54 ${y}`} fill="none" stroke="var(--moon-brand)" strokeWidth="1.500" strokeDasharray="2 4" strokeLinecap="round" />)}
      </svg>
      <span className={cn(slow, "absolute top-[60px] h-[84px] w-[190px] border-t-2 border-destructive bg-popover", act !== "delete" && "translate-y-3 opacity-0")} />
    </span>
  );
}

const actions: SheetAction[] = [
  { id: "send", label: "Send to the group", icon: <Send />, says: "Priya, Tom and Kofi will see it", undo: "for a minute" },
  { id: "cover", label: "Use as the cover", icon: <BookImage />, says: "In place of the one with the pier", undo: "at any time" },
  { id: "copy", label: "Make a copy", icon: <Copy />, says: "Another 4.1 MB, beside this one" },
  { id: "hide", label: "Hide from the album", icon: <EyeOff />, says: "Only you will see it", undo: "at any time" },
  { id: "delete", label: "Delete for good", icon: <Trash2 />, says: "Here, and on the phone it came from", undo: false, tone: "danger" },
];
const done: Record<string, string> = { send: "Sent to three people", cover: "It is the cover now", copy: "Copied", hide: "Hidden", delete: "Deleted for good" };

function Album({ start }: { start?: boolean }) {
  const [screen, setScreen] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  // it opens once there is a screen to open in
  useEffect(() => {
    if (screen && start) setOpen(true);
  }, [screen, start]);
  return (
    <div className="mx-auto h-[620px] w-full max-w-[372px] rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] max-sm:h-[590px] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">
      <div ref={setScreen} className="relative flex h-full flex-col overflow-clip rounded-[31px] bg-background text-foreground">
        <div className="flex items-center justify-between px-5 pb-3 pt-6">
          <h2 className="text-[24px]/[30px] font-[580] tracking-[-0.025em]">Night walks</h2>
        </div>
        <div className="px-5">
          <div className="overflow-clip rounded-[18px] bg-card shadow-(--moon-elevation-sheet)">
            <Moonrise className={cn("w-full transition-opacity duration-500", last === "delete" && "opacity-10", last === "hide" && "opacity-35")} />
            <div className="flex items-center gap-2 py-2 pe-2 ps-4">
              <div className="min-w-0 flex-1 text-[13px]/[18px]">
                <p className="font-medium">Moonrise.png</p>
                <p role="status" className="text-muted-foreground">{last ? done[last] : "Tuesday, from the coast road"}</p>
              </div>
              <button type="button" aria-label="More, for Moonrise.png" aria-haspopup="dialog" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-[13px] outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                <Ellipsis aria-hidden className="size-5" />
              </button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">{[0, 1].map((i) => <Moonrise key={i} className={cn("w-full rounded-[14px]", i && "hue-rotate-[40deg]")} />)}</div>
        </div>
        <ActionSheet title="Moonrise.png" about="4.1 MB, taken on Tuesday" subject={(a) => <Photo act={a?.id ?? null} />} actions={actions} open={open} onOpenChange={setOpen} onSelect={setLast} container={screen} />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Album key={state} start={state === "open"} />;
}

/** Tile: down the actions, and the photograph shows what each would do. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!run) return;
    const t = [0, 1, 2, 3, null].map((n, i) => window.setTimeout(() => setAt(n), 150 + i * 750));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const some = [actions[0], actions[2], actions[3], actions[4]];
  return (
    <div className="flex h-[186px] w-[252px] items-center gap-1 rounded-[17px] bg-popover p-1.5 text-foreground shadow-(--moon-elevation-float)">
      <div className="grid h-full min-w-0 flex-1 place-items-center overflow-clip rounded-[12px] bg-muted/60"><Photo small act={at === null ? null : some[at].id} /></div>
      <div className="grid w-[104px] gap-0.5">
        {some.map((a, i) => <span key={a.id} className={cn("flex h-[34px] items-center gap-2 rounded-[9px] px-2 text-[12px] font-medium [&_svg]:size-3.5", a.tone && "text-(--moon-destructive-text)", at === i && (a.tone ? "bg-(--moon-destructive-soft)" : "bg-foreground/[0.06]"))}>{a.icon}{a.label.split(" ")[0]}{a.id === "copy" && " a copy"}</span>)}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
