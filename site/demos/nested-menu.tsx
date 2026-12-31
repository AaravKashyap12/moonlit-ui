"use client";

import { BookOpen, Check, ChevronDown, ChevronRight, Droplet, FileText, Printer, Scissors, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { NestedMenu, type NestedItem } from "@/registry/moonlit/nested-menu";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/nested-menu";

type Book = { size: "A5" | "A6" | "Square"; paper: "White" | "Cream" | "Grey"; ink: "Black" | "Blue" | "Green"; bind: "Thread" | "Staples" | "Glue"; thread: "Red" | "Blue" | "White"; trim: boolean };
const first: Book = { size: "A5", paper: "Cream", ink: "Blue", bind: "Thread", thread: "Red", trim: false };
const paper = { White: "#fdfdfc", Cream: "#f7efdc", Grey: "#dfe2e6" };
const ink = { Black: "#17191e", Blue: "#23408e", Green: "#1c5c43" };
const thread = { Red: "#c8372d", Blue: "#2f5bff", White: "#ffffff" };

/** The book as it would be, open in the middle. It follows every choice. */
function Open({ of, className }: { of: Book; className?: string }) {
  const [w, h] = of.size === "A5" ? [150, 212] : of.size === "A6" ? [112, 158] : [158, 158];
  const line = (i: number) => <span key={i} className="block h-[3px] rounded-full opacity-45" style={{ background: ink[of.ink], width: `${[100, 94, 98, 88, 100, 92, 60][i % 7]}%` }} />;
  const page = "relative flex flex-col overflow-clip transition-[width,height,background-color] duration-500 ease-(--moon-ease-quiet) motion-reduce:transition-none";
  /** Untrimmed, the leaves underneath look out a little, no two by the same. */
  const rough = (side: 1 | -1) => (of.trim ? undefined : { filter: `drop-shadow(${side * 2}px 1px 0 ${paper[of.paper]}) drop-shadow(${side}px 1px 0 rgb(12 13 16 / 0.2))` });
  return (
    <div className={cn("flex", className)}>
      <div className={cn(page, "rounded-s-[4px] p-[9%] shadow-[0_0_0_1px_rgb(12_13_16/0.1),0_2px_3px_rgb(12_13_16/0.12)]")} style={{ width: w, height: h, background: paper[of.paper], ...rough(-1) }}>
        <span className="mb-3 block shrink-0 text-[13px]/[16px] font-[600] tracking-[-0.02em]" style={{ color: ink[of.ink] }}>Low water</span>
        <span className="grid gap-[7px] overflow-clip">{Array.from({ length: 14 }, (_, i) => line(i))}</span>
      </div>
      <div className={cn(page, "rounded-e-[4px] p-[9%] shadow-[0_0_0_1px_rgb(12_13_16/0.1),0_2px_3px_rgb(12_13_16/0.12)]")} style={{ width: w, height: h, background: paper[of.paper], ...rough(1) }}>
        <svg viewBox="0 0 60 44" aria-hidden className="mb-3 w-full shrink-0"><g fill="none" stroke={ink[of.ink]} strokeWidth="1.600" strokeLinecap="round"><path d="M8 27h40l-6 9H15zM28 27V8M28 9l13 14H28M28 12 17 23h11" strokeLinejoin="round" /><path d="M3 41c4-2 6-2 9 0s6 2 9 0 6-2 9 0 6 2 9 0 6-2 9 0 6 2 9 0" /></g></svg>
        <span className="grid gap-[7px] overflow-clip">{Array.from({ length: 9 }, (_, i) => line(i + 3))}</span>
        {/* what holds it, down the fold */}
        <span aria-hidden className="absolute inset-y-0 start-0 w-[2px]">
          {of.bind === "Glue" ? <span className="absolute inset-y-0 start-0 w-[5px] bg-black/[0.09]" /> : (of.bind === "Staples" ? [24, 68] : [10, 26, 42, 58, 74]).map((y) => <span key={y} className="absolute w-[2px] rounded-full" style={{ top: `${y}%`, height: of.bind === "Staples" ? "8%" : "10%", background: of.bind === "Staples" ? "#8d95a1" : thread[of.thread], boxShadow: "0 0 0 .5px rgb(0 0 0/.18)" }} />)}
        </span>
      </div>
    </div>
  );
}

const rows = (b: Book, set: (part: Partial<Book>) => void): NestedItem[] => {
  const one = <K extends keyof Book>(key: K, list: Book[K][]): NestedItem[] => list.map((v) => ({ id: String(v).toLowerCase(), label: String(v), checked: b[key] === v, onSelect: () => set({ [key]: v } as Partial<Book>) }));
  return [
    { id: "paper", label: "Paper", icon: <FileText aria-hidden />, aside: `${b.size}, ${b.paper.toLowerCase()}`, items: [{ id: "size", label: "Size", items: one("size", ["A5", "A6", "Square"]) }, { id: "colour", label: "Colour", items: one("paper", ["White", "Cream", "Grey"]) }] },
    { id: "ink", label: "Ink", icon: <Droplet aria-hidden />, items: one("ink", ["Black", "Blue", "Green"]) },
    { id: "binding", label: "Binding", icon: <BookOpen aria-hidden />, items: [{ id: "how", label: "Held with", items: one("bind", ["Thread", "Staples", "Glue"]) }, { id: "thread", label: "Thread", disabled: b.bind !== "Thread", items: one("thread", ["Red", "Blue", "White"]) }] },
    { id: "trim", label: b.trim ? "Leave the edges rough" : "Trim the edges", icon: <Scissors aria-hidden />, onSelect: () => set({ trim: !b.trim }) },
    { id: "again", label: "Start again", icon: <Undo2 aria-hidden />, onSelect: () => set(first) },
  ];
};

function Bench({ start, path }: { start?: boolean; path?: string[] }) {
  const [book, setBook] = useState(first);
  const [open, setOpen] = useState(false);
  // it opens once its button has a place on the page
  useEffect(() => {
    if (start) setOpen(true);
  }, [start]);
  return (
    <div className="mx-auto flex h-[430px] w-full max-w-[720px] flex-col overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <div className="flex h-[54px] items-center gap-3 border-b px-3">
        <NestedMenu
          label="Make-up"
          open={open}
          onOpenChange={setOpen}
          defaultPath={path}
          items={rows(book, (p) => setBook((b) => ({ ...b, ...p })))}
          trigger={<button type="button" className="flex h-9 items-center gap-2 rounded-[11px] px-3 text-[14px] font-[540] outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring data-popup-open:bg-muted pointer-coarse:h-11"><Printer aria-hidden className="size-4" />Make-up<ChevronDown aria-hidden className="size-3.5 text-muted-foreground" /></button>}
        />
        <span className="ms-auto pe-2 text-[13px] text-muted-foreground max-sm:hidden">Low water, 32 pages</span>
      </div>
      <div className="grid flex-1 place-items-center bg-muted/60 sm:ps-[250px]"><Open of={book} className="max-sm:mt-24 max-sm:scale-[0.8]" /></div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Bench key={state} start={state !== "page"} path={state === "deep" ? ["paper", "size"] : undefined} />;
}

/** Tile: inside Paper, with the way back standing on its edge. In once more, then back to where it was. */
function Tile({ run }: { run: number }) {
  const [deep, setDeep] = useState(1);
  useEffect(() => {
    if (!run) return;
    const t = [0, 1, 2, 1].map((d, i) => window.setTimeout(() => setDeep(d), [200, 1200, 2200, 3700][i]));
    return () => (t.forEach(clearTimeout), setDeep(1));
  }, [run]);
  const levels = [["Make-up", ["Paper", "Ink", "Binding", "Trim"]], ["Paper", ["Size", "Colour", "Weight"]], ["Size", ["A5", "A6", "Square"]]] as const;
  const aside = [["A5", "Blue", "Thread", ""], ["A5", "Cream", "120 g"], []];
  const SPINE = 36, W = 236;
  return (
    <div className="flex h-[168px] overflow-clip rounded-[16px] bg-popover text-[14px] text-foreground shadow-(--moon-elevation-float)" style={{ width: W }}>
      {levels.map(([name, list], n) => (
        <div key={name} className="relative h-full shrink-0 overflow-clip transition-[width] duration-[460ms] ease-(--moon-ease-quiet) motion-reduce:transition-none" style={{ width: n < deep ? SPINE : n === deep ? W - deep * SPINE : 0 }}>
          <div className={cn("absolute inset-y-0 start-0 grid content-start p-1.5 transition-opacity duration-300", n !== deep && "opacity-0")} style={{ width: W - n * SPINE }}>
            {list.map((r, i) => (
              <span key={r} className={cn("flex h-[39px] items-center gap-1.5 rounded-[10px] px-2.5 font-medium", i === 0 && "bg-foreground/[0.06]")}>
                <span className="flex-1">{r}</span>
                {n < 2 && <span className="text-[13px] font-normal text-muted-foreground">{aside[n][i]}</span>}
                {n < 2 ? (n || i < 3) && <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" /> : i === 0 && <Check aria-hidden className="size-4 text-(--moon-brand)" strokeWidth={2.4} />}
              </span>
            ))}
          </div>
          <span className={cn("absolute inset-y-0 start-0 grid w-9 content-start justify-items-center gap-1.5 border-e bg-muted pt-3 text-[12.5px] font-[560] text-muted-foreground transition-opacity duration-300", n >= deep && "opacity-0")}>
            <ChevronRight aria-hidden className="size-3.5 rotate-180" />
            <span className="rotate-180 [writing-mode:vertical-rl]">{name}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
