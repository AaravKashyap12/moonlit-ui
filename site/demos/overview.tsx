"use client";

import { LayoutGrid } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Overview } from "@/registry/moonlit/overview";
import { cn } from "@/lib/utils";
import { BoardPage, GuidePage, KeysPage, NotesPage, PeoplePage, ReadersPage, ReleasesPage, StatusPage } from "./pages";
import type { Demo } from "./types";
import { part } from "@/site/parts/overview";

const all = [
  { id: "notes", label: "Notes", Page: NotesPage },
  { id: "board", label: "Board", Page: BoardPage },
  { id: "releases", label: "Releases", Page: ReleasesPage },
  { id: "readers", label: "Readers", Page: ReadersPage },
  { id: "guide", label: "Guides", Page: GuidePage },
  { id: "keys", label: "Keys", Page: KeysPage },
  { id: "status", label: "Status", Page: StatusPage },
  { id: "people", label: "People", Page: PeoplePage },
];

/** The pages are laid out for a desk. In a narrow frame they are set smaller, not squeezed. */
function useZoom() {
  const [zoom, setZoom] = useState(1);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const o = new ResizeObserver(() => setZoom(el.clientWidth / (el.clientWidth < 520 ? 560 : 860)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, zoom] as const;
}

function Site({ start }: { start: boolean }) {
  const [open, setOpen] = useState(start);
  const [at, setAt] = useState("board");
  const [ref, zoom] = useZoom();
  return (
    <div ref={ref} className="mx-auto w-full max-w-[860px] overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <div className="flex h-[52px] items-center gap-3 border-b ps-5 pe-2.5 text-[14px]">
        <span className="font-[570]">Fieldnotes</span>
        <span className="text-muted-foreground">{open ? "" : all.find((p) => p.id === at)?.label}</span>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("ms-auto flex h-9 items-center gap-2 rounded-[10px] px-3 font-[530] outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-11", open && "bg-muted")}><LayoutGrid aria-hidden className="size-4" />All pages</button>
      </div>
      <Overview className="h-[508px] [--moon-over-paper:var(--card)] max-sm:h-[470px]" open={open} onOpenChange={setOpen} value={at} onValueChange={setAt} pages={all.map(({ id, label, Page }) => ({ id, label, page: <div className="h-full" style={{ zoom }}><Page /></div> }))} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Site key={state} start={state === "open"} />;
}

/** Tile: back from one page, and up to another. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(true);
  const [at, setAt] = useState("notes");
  useEffect(() => {
    if (!run) return;
    setOpen(true);
    setAt("notes");
    const t = [
      window.setTimeout(() => (setAt("readers"), setOpen(false)), 450),
      window.setTimeout(() => setOpen(true), 2100),
    ];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div inert className="h-[204px] w-[272px] overflow-clip rounded-[16px] shadow-(--moon-elevation-float)">
      <Overview className="h-full [--moon-over-paper:var(--card)]" open={open} value={at} columns={3} pages={all.slice(0, 6).map(({ id, label, Page }) => ({ id, label, page: <div style={{ zoom: 272 / 860 }}><Page /></div> }))} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
