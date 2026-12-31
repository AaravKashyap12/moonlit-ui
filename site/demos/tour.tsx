"use client";

import { GripVertical, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Tour } from "@/registry/moonlit/tour";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/tour";

type Where = "write" | "ready";
type Note = { id: number; name: string; where: Where; mine?: boolean };
const start: Note[] = [
  { id: 1, name: "Quiet hours", where: "write" },
  { id: 2, name: "Shared drafts", where: "write" },
  { id: 3, name: "Faster search", where: "ready" },
];
const columns: { id: Where; name: string; tone: string }[] = [
  { id: "write", name: "To write", tone: "#d98200" },
  { id: "ready", name: "Ready", tone: "#12935c" },
];

/** A small board that works: add, name, and move with a pointer or the arrow keys. */
function Card({ note, onName, onMove }: { note: Note; onName: (name: string) => void; onMove: (to: Where) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [by, setBy] = useState<{ x: number; y: number } | null>(null);
  const field = note.mine && note.where === "write";
  return (
    <div
      ref={box}
      data-tour={note.mine ? "card" : undefined}
      style={by ? { translate: `${by.x}px ${by.y}px`, rotate: "1.5deg", zIndex: 5 } : undefined}
      className={cn("relative flex h-11 items-center rounded-[11px] bg-card pe-3 text-[13.5px] font-medium shadow-(--moon-elevation-sheet)", !by && "transition-[translate,rotate] duration-300")}
    >
      <button
        type="button"
        aria-label={`Move ${note.name || "the new note"}. Arrow keys work too.`}
        className="grid h-full w-8 shrink-0 cursor-grab touch-none place-items-center rounded-[11px] text-muted-foreground/70 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        onKeyDown={(e) => {
          const to = { ArrowRight: "ready", ArrowDown: "ready", ArrowLeft: "write", ArrowUp: "write" }[e.key] as Where | undefined;
          if (!to) return;
          e.preventDefault();
          onMove(to);
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          const [x, y] = [e.clientX, e.clientY];
          const el = e.currentTarget;
          const drag = (m: PointerEvent) => setBy({ x: m.clientX - x, y: m.clientY - y });
          const drop = (m: PointerEvent) => {
            el.removeEventListener("pointermove", drag);
            el.removeEventListener("pointerup", drop);
            el.removeEventListener("pointercancel", drop);
            setBy(null);
            const under = document.elementsFromPoint(m.clientX, m.clientY).find((n) => n instanceof HTMLElement && n.dataset.column) as HTMLElement | undefined;
            if (under) onMove(under.dataset.column as Where);
          };
          el.addEventListener("pointermove", drag);
          el.addEventListener("pointerup", drop);
          el.addEventListener("pointercancel", drop);
        }}
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      {field ? (
        <input data-tour="name" aria-label="Name of the note" value={note.name} onChange={(e) => onName(e.target.value)} placeholder="Name it" className="h-8 min-w-0 flex-1 rounded-[7px] bg-transparent px-1.5 font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground" />
      ) : (
        <span className="truncate px-1.5">{note.name}</span>
      )}
    </div>
  );
}

function Board({ go }: { go: boolean }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [notes, setNotes] = useState(start);
  const [open, setOpen] = useState(go);
  const mine = notes.find((n) => n.mine);
  const begin = useCallback(() => {
    setNotes(start);
    setOpen(true);
  }, []);
  const change = (id: number, by: Partial<Note>) => setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...by } : n)));
  return (
    <div ref={setFrame} className="relative mx-auto w-full max-w-[700px] rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="flex h-[448px] flex-col rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex h-[52px] shrink-0 items-center gap-2 border-b px-4">
          <h2 className="flex-1 truncate text-[14px] font-[560]">Release 4.2</h2>
          <button type="button" onClick={begin} className="h-8 rounded-[9px] px-2.5 whitespace-nowrap text-[13px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Show me <span className="max-sm:hidden">round</span>
          </button>
          <button
            type="button"
            data-tour="new"
            onClick={() => setNotes((all) => (all.some((n) => n.mine) ? all : [{ id: 9, name: "", where: "write", mine: true }, ...all]))}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[9px] bg-foreground pe-3 ps-2 text-[13px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus aria-hidden className="size-4" /> <span>New<span className="max-sm:sr-only"> note</span></span>
          </button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 p-2.5 max-sm:grid-cols-1 max-sm:grid-rows-2">
          {columns.map((c) => (
            <section key={c.id} data-column={c.id} data-tour={c.id} aria-label={c.name} className="rounded-[12px] bg-muted/70 p-2">
              <h3 className="flex h-7 items-center gap-2 px-1.5 text-[12.5px] font-medium text-muted-foreground">
                <span className="size-2 rounded-full" style={{ background: c.tone }} /> {c.name}
                <span className="ms-auto tabular-nums">{notes.filter((n) => n.where === c.id).length}</span>
              </h3>
              <div className="mt-1 grid gap-1.5">
                {notes.filter((n) => n.where === c.id).map((n) => (
                  <Card key={n.id} note={n} onName={(name) => change(n.id, { name })} onMove={(where) => change(n.id, { where, name: n.name || "New note" })} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <Tour
        container={frame}
        open={open}
        onOpenChange={setOpen}
        steps={[
          { target: "[data-tour=new]", title: "Start a note", text: "Everything in a release begins as a note. Press this to make one." },
          { target: "[data-tour=name]", title: "Give it a name", text: "A few words will do. You can change them later.", show: { type: "Dark covers" } },
          { target: "[data-tour=card]", title: "Move it along", text: "Take it by the dots and drop it in Ready. The arrow keys do it too.", show: { dragTo: "[data-tour=ready]" }, when: mine?.where === "ready" },
        ]}
        end={{ title: "That’s all there is to it", text: "You made a note, named it and moved it. It goes out with the release on Friday." }}
      />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Board key={state} go={state !== "page"} />;
}

/** Tile: a small app in its window. The blue pointer comes out, shows the press, and steps back. */
function Tile({ run }: { run: number }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = window.setTimeout(() => setOn(true), 40);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-full w-full rounded-[15px] shadow-(--moon-elevation-sheet)">
      <div ref={setFrame} className="relative h-full w-full overflow-clip rounded-[15px] bg-card">
        <div className="flex h-12 items-center justify-between border-b ps-4 pe-2.5 text-[13.5px] font-medium">
          Release 4.2
          <span data-tile-tour className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-foreground pe-3 ps-2 text-background">
            <Plus aria-hidden className="size-4" /> New note
          </span>
        </div>
        <Tour container={frame} open={on || run === 0} steps={[{ target: "[data-tile-tour]", title: "Start a note", text: "Press this to make one.", show: run ? "press" : false, when: false }]} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
