"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { GripVertical } from "lucide-react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/moonlit/resizable";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/resizable";

const NARROW = "(max-width: 639px)";
function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(NARROW);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

function PaneLabel({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b px-4">
      <span className="truncate text-[13px] font-medium text-foreground">{children}</span>
      {aside && <span className="shrink-0 text-xs text-(--moon-subtle-foreground) tabular-nums">{aside}</span>}
    </div>
  );
}

const pages = [
  ["1", "Cover"],
  ["2–3", "Contents"],
  ["4–5", "Spring list"],
  ["6–7", "Halden Press"],
  ["8–9", "Orrery Press"],
  ["10–11", "Backlist"],
  ["12", "Colophon"],
] as const;

function Pages() {
  return (
    <div className="flex h-full flex-col">
      <PaneLabel aside="12 pp">Pages</PaneLabel>
      <ul className="min-h-0 flex-1 overflow-auto py-1.5 text-[13px]/[18px]">
        {pages.map(([no, name]) => (
          <li key={no} className={cn("flex items-baseline gap-3 px-4 py-1.5", no === "4–5" ? "text-foreground" : "text-muted-foreground")}>
            <span className="w-11 shrink-0 text-xs whitespace-nowrap text-(--moon-subtle-foreground) tabular-nums">{no}</span>
            <span className={cn("truncate", no === "4–5" && "font-medium")}>{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The spread: real type, so resizing the pane reflows it. */
function Spread() {
  return (
    <div className="flex h-full flex-col">
      <PaneLabel aside="pp 4–5">Spread</PaneLabel>
      <div className="min-h-0 flex-1 overflow-auto bg-background/60 p-5">
        <article className="mx-auto max-w-[460px] rounded-[3px] bg-card px-6 py-5 shadow-[0_0_0_1px_var(--border),0_8px_20px_-12px_rgb(0_0_0/0.18)]">
          <h3 className="text-lg font-medium tracking-[-0.01em] text-foreground">Small books, printed slowly</h3>
          <p className="mt-2 text-[13px]/[18px] text-muted-foreground">
            Six new titles this spring, each set by hand in the studio and printed on the Heidelberg in runs of three hundred. Two are poetry, one is a
            field guide to the river birds of the lower Thames, and three are reissues we have wanted back in print for years.
          </p>
          <p className="mt-2 text-[13px]/[18px] text-muted-foreground">
            Every copy is sewn, not glued, and wrapped in a jacket printed from the original plates.
          </p>
        </article>
      </div>
    </div>
  );
}

const notes = [
  ["MO", "Widow at the foot of p. 5. Pull back a line?", "p. 5"],
  ["JH", "Running head should read Spring list, not Spring List.", "p. 4"],
  ["MO", "Plate 3 approved by the printer.", "p. 4"],
] as const;

function Notes() {
  return (
    <div className="flex h-full flex-col">
      <PaneLabel aside="3 open">Notes</PaneLabel>
      <ul className="min-h-0 flex-1 overflow-auto">
        {notes.map(([who, text, where], i) => (
          <li key={i} className="flex gap-3 border-b px-4 py-3 last:border-0">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground">{who}</span>
            <div className="min-w-0">
              <p className="text-[13px]/[18px] text-foreground">{text}</p>
              <p className="mt-0.5 text-xs text-(--moon-subtle-foreground)">{where}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const preflight = [
  ["ok", "Fonts embedded", "Inter, 4 styles"],
  ["ok", "Bleed", "3 mm on all edges"],
  ["warn", "Image resolution", "Plate 3 at 220 ppi"],
  ["ok", "Colour", "1 spot ink, no RGB"],
] as const;

function Preflight() {
  return (
    <div className="flex h-full flex-col">
      <PaneLabel aside="1 warning">Preflight</PaneLabel>
      <ul className="min-h-0 flex-1 overflow-auto py-1 text-[13px]/[18px]">
        {preflight.map(([state, what, detail]) => (
          <li key={what} className="flex items-baseline gap-3 px-4 py-1.5">
            <span className={cn("w-10 shrink-0 text-[13px]", state === "warn" ? "text-(--moon-warning)" : "text-(--moon-subtle-foreground)")}>{state === "warn" ? "Check" : "Pass"}</span>
            <span className="shrink-0 text-foreground">{what}</span>
            <span className="truncate text-muted-foreground">{detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  const narrow = useNarrow();
  if (state === "stacked")
    return (
      <div className="mx-auto h-[440px] w-full max-w-[640px] overflow-hidden rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
        <ResizablePanelGroup direction="vertical" className="h-full">
          <ResizablePanel defaultSize={64} minSize={30} id="stack-spread">
            <Spread />
          </ResizablePanel>
          <ResizableHandle aria-label="Resize spread" />
          <ResizablePanel defaultSize={36} minSize={20} id="stack-preflight">
            <Preflight />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    );
  return (
    <div className={cn("mx-auto w-full max-w-[920px] overflow-hidden rounded-[16px] bg-card shadow-(--moon-elevation-sheet)", narrow ? "h-[640px]" : "h-[400px]")}>
      <ResizablePanelGroup key={narrow ? "v" : "h"} direction={narrow ? "vertical" : "horizontal"} className="h-full">
        <ResizablePanel defaultSize={narrow ? 26 : 22} minSize={14} maxSize={40} id="ed-pages">
          <Pages />
        </ResizablePanel>
        <ResizableHandle aria-label="Resize pages" />
        <ResizablePanel defaultSize={narrow ? 46 : 52} minSize={30} id="ed-spread">
          <Spread />
        </ResizablePanel>
        <ResizableHandle aria-label="Resize spread" />
        <ResizablePanel defaultSize={narrow ? 28 : 26} minSize={16} maxSize={45} id="ed-notes">
          <Notes />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

/** Tile: the seam is taken and moved across, thickening while it is held. */
function Tile({ run }: { run: number }) {
  const [held, setHeld] = useState(false);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!run) return;
    setHeld(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = window.setTimeout(() => setWide((w) => !w), reduce ? 0 : 140);
    const b = window.setTimeout(() => setHeld(false), reduce ? 200 : 900); // let go as the seam comes to rest
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [run]);
  const line = (w: string) => <span className="block h-[3px] rounded-full bg-foreground/10" style={{ width: w }} />;
  return (
    <div className="flex h-[96px] w-[212px] overflow-hidden rounded-[8px] bg-card shadow-[0_0_0_1px_var(--border)]">
      <div className="min-w-0 space-y-1.5 overflow-hidden p-3 transition-[flex-grow] duration-(--moon-tempo-turn) ease-(--moon-ease-turn) motion-reduce:transition-none" style={{ flexGrow: wide ? 62 : 38, flexBasis: 0 }}>
        <span className="block truncate text-[11px] leading-4 text-muted-foreground">Pages</span>
        {line("80%")}
        {line("60%")}
        {line("70%")}
      </div>
      <div data-dragging={held ? "" : undefined} data-direction="horizontal" className="moon-resizable-handle" style={{ cursor: "default" }}>
        <span className="moon-resizable-rule" />
      </div>
      <div className="min-w-0 space-y-1.5 overflow-hidden p-3 transition-[flex-grow] duration-(--moon-tempo-turn) ease-(--moon-ease-turn) motion-reduce:transition-none" style={{ flexGrow: wide ? 38 : 62, flexBasis: 0 }}>
        <span className="block truncate text-[11px] leading-4 text-muted-foreground">Spread</span>
        {line("90%")}
        {line("75%")}
        {line("85%")}
        {line("50%")}
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto flex h-[240px] w-full max-w-[560px] overflow-hidden rounded-lg border border-gray-200 bg-white text-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="w-1/3 p-4 text-gray-600 dark:text-gray-300">Sidebar</div>
      <div className="flex w-3 items-center justify-center border-x border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800">
        <GripVertical className="size-3 text-gray-400" />
      </div>
      <div className="flex-1 p-4 text-gray-600 dark:text-gray-300">Content</div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
