"use client";

import { useEffect, useRef, useState } from "react";
import { Kanban, type KanbanCard, type KanbanColumn } from "@/registry/moonlit/kanban";
import { part } from "@/site/parts/kanban";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";

const blue = "#2f5bff", green = "#14935a", pink = "#d9407c", amber = "#c77d00";
const amira = { name: "Amira Osei", tint: blue }, tom = { name: "Tom Lindqvist", tint: green }, priya = { name: "Priya Nair", tint: pink }, kit = { name: "Kit Marlow", tint: amber };
const search = { label: "Search", color: blue }, billing = { label: "Billing", color: green }, email = { label: "Email", color: pink }, docs = { label: "Docs", color: amber };

const columns: KanbanColumn[] = [
  { id: "next", title: "Next" },
  { id: "doing", title: "Doing", limit: 3 },
  { id: "review", title: "In review" },
  { id: "done", title: "Done" },
];
const cards: KanbanCard[] = [
  { id: "118", column: "next", title: "Let people choose quiet hours", tag: email, due: "9 Jan", who: priya },
  { id: "121", column: "next", title: "Export keeps the last row", tag: billing, who: tom },
  { id: "124", column: "next", title: "Write the 4.2 release notes", tag: docs, due: "12 Jan", who: kit },
  { id: "109", column: "doing", title: "Search as you type", tag: search, due: "5 Jan", who: amira },
  { id: "113", column: "doing", title: "Retry failed payments once", tag: billing, due: "29 Dec", late: true, who: tom },
  { id: "102", column: "review", title: "Welcome email in five languages", tag: email, due: "6 Jan", who: priya },
  { id: "97", column: "done", title: "Faster first load", tag: search, who: amira },
  { id: "95", column: "done", title: "Clearer error when a card is declined", tag: billing, who: tom },
];

const small: KanbanColumn[] = [
  { id: "todo", title: "To do" },
  { id: "today", title: "Today", limit: 2 },
  { id: "done", title: "Done" },
];
const chores: KanbanCard[] = [
  { id: "a", column: "todo", title: "Post the parcels" },
  { id: "b", column: "todo", title: "Ring the framer about the two large prints and ask whether the glass is still on order" },
  { id: "c", column: "today", title: "Order paper" },
  { id: "d", column: "today", title: "Clean the rollers" },
];

function Shell({ title, note, children, className }: { title: string; note: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full rounded-[18px] bg-card p-5 shadow-(--moon-elevation-sheet) max-[420px]:p-3.5", className)}>
      <h2 className="text-sm font-[560]">{title}</h2>
      <p className="mt-0.5 mb-4 text-[13px]/[18px] text-muted-foreground">{note}</p>
      {children}
    </div>
  );
}

const backlog: KanbanCard[] = [
  ...["Remember the last search", "Say why a file was refused", "Bigger targets on phones", "Undo for deleted folders", "Print without the sidebar", "A quieter new message sound", "Dates in the reader’s own order", "Keep drafts for a month", "Let two people share a list", "Faster first photo", "Sort by who replied last", "Show what changed since Monday"].map((title, i) => ({ id: `b${i}`, column: "next", title, tag: [search, billing, email, docs][i % 4] })),
  ...cards.filter((c) => c.column !== "next"),
];

function Proof({ state }: { state: string }) {
  const [list, setList] = useState(chores);
  if (state === "tall")
    return (
      <Shell title="Release 4.3" note="Everything anybody asked for" className="max-w-[960px]">
        <Kanban label="Release 4.3" columns={columns} defaultCards={backlog} maxHeight={420} />
      </Shell>
    );
  if (state === "own")
    return (
      <Shell title="Studio" note="Two things a day is plenty" className="max-w-[720px]">
        <Kanban
          label="Studio jobs"
          columns={small}
          cards={list}
          onCardsChange={setList}
          onAdd={(c) => setList((l) => [...l, { id: `n${l.length}`, column: c.id, title: "Another job" }])}
        >
          {(card) => <span className="moon-kanban-title">{card.title}</span>}
        </Kanban>
      </Shell>
    );
  return (
    <Shell title="Release 4.2" note="Out on 14 January" className="max-w-[960px]">
      <Kanban label="Release 4.2" columns={columns} defaultCards={cards} />
    </Shell>
  );
}

const tileColumns = columns.slice(0, 2).map((c) => ({ ...c, limit: undefined }));
const tileCards: KanbanCard[] = [
  { id: "1", column: "next", title: "Quiet hours", tag: email },
  { id: "2", column: "next", title: "New covers", tag: docs },
  { id: "3", column: "doing", title: "Search", tag: search },
];
/** Tile: a card is thrown across, by the board's own hand, and the board is put back when that has been seen. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run) return;
    const grip = box.current?.querySelector<HTMLElement>("[data-slot=moon-kanban-card] > button");
    if (!grip) return;
    const r = grip.getBoundingClientRect();
    const at = (type: string, x: number, y: number) => (type === "pointerdown" ? grip : window).dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 77, pointerType: "mouse", button: 0, clientX: x, clientY: y }));
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    at("pointerdown", x, y);
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      at("pointermove", x + i * i * 1.9, y - i);
      if (i < 7) return;
      window.clearInterval(id);
      at("pointerup", x + i * i * 1.9, y - i);
    }, 16);
    const back = window.setTimeout(() => setRound((n) => n + 1), 3200);
    return () => (window.clearInterval(id), window.clearTimeout(back));
  }, [run]);
  return (
    <div className="h-[178px] w-[256px]">
      <div ref={box} className="w-[346px] origin-top-left scale-[0.74]">
        <Kanban key={round} label="Board" columns={tileColumns} defaultCards={tileCards} hint={false} className="[&_.moon-kanban-column]:min-w-0! [&_.moon-kanban-list]:min-h-[184px]! [&_.moon-kanban-more]:hidden" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
