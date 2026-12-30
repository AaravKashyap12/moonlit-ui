"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/registry/moonlit/scroll-area";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/scroll-area";

type Order = { id: number; who: string; what: string; when: string; state?: "late" | "asks" };
const names = ["Priya Nair", "Tom Lowe", "Kofi Mensah", "Ada Lindqvist", "Ines Moreau", "Ravi Shah", "Mei Tan", "Sara Holm", "Jonas Berg", "Leila Aziz"];
const goods = ["Two pears", "Swifts, in May", "Fern", "Low water, two copies", "Night walks", "A calendar", "Fern, large", "Six cards"];
const orders: Order[] = Array.from({ length: 34 }, (_, i) => ({ id: 1204 - i, who: names[(i * 7) % 10], what: goods[(i * 5) % 8], when: i < 6 ? "Today" : i < 13 ? "Yesterday" : i < 24 ? "Monday" : "Last week", state: [11, 19, 30].includes(i) ? "late" : [8, 26].includes(i) ? "asks" : undefined }));

const Row = ({ of, done, onDone }: { of: Order; done?: boolean; onDone?: () => void }) => {
  const wants = done ? undefined : of.state;
  return (
    <li data-wants={wants === "asks" ? "asking" : wants} className="flex h-[54px] items-center gap-3 border-b px-4 text-[13.5px]/[18px]">
      <span className="w-10 shrink-0 text-[12.5px] text-muted-foreground tabular-nums">{of.id}</span>
      <span className="min-w-0 flex-1"><span className="block truncate font-[540]">{of.who}</span><span className="block truncate text-[12.5px] text-muted-foreground">{of.what}</span></span>
      {of.state && onDone ? (
        <button type="button" onClick={onDone} aria-pressed={!!done} className={cn("h-8 rounded-[9px] px-2.5 text-[12.5px] font-[540] outline-none focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-11", done ? "text-(--moon-success)" : of.state === "late" ? "bg-(--moon-destructive-soft) text-(--moon-destructive-text)" : "bg-(--moon-brand)/[0.09] text-(--moon-brand-text)")}>{done ? "Done" : of.state === "late" ? "Late, send it" : "Asks, answer"}</button>
      ) : (
        <span className="text-[12.5px] text-muted-foreground">{of.when}</span>
      )}
    </li>
  );
};

function Orders({ list }: { list: Order[] }) {
  const [done, setDone] = useState<number[]>([]);
  return (
    <div className="mx-auto w-full max-w-[420px] overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <h2 className="border-b px-4 py-3 text-[15px]/[22px] font-[570]">Orders</h2>
      <ScrollArea label="Orders" tone={{ asking: "brand" }} className="h-[420px] max-sm:h-[380px]">
        <ul>{list.map((o) => <Row key={o.id} of={o} done={done.includes(o.id)} onDone={() => setDone((d) => (d.includes(o.id) ? d.filter((x) => x !== o.id) : [...d, o.id]))} />)}</ul>
      </ScrollArea>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Orders key={state} list={state === "short" ? orders.slice(6, 12) : orders} />;
}

/** Tile: the edge is pressed twice, and goes to what is late. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const view = box.current?.querySelector<HTMLElement>("[role=region]");
    view?.scrollTo({ top: 0 });
    const press = () => box.current?.querySelector<HTMLElement>('[data-side="down"]')?.click();
    const t = [500, 1700].map((ms) => window.setTimeout(press, ms));
    t.push(window.setTimeout(() => view?.scrollTo({ top: 0, behavior: "smooth" }), 3400));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div ref={box} onClick={(e) => e.preventDefault()} className="-mx-6 w-[310px] scale-[0.84] overflow-clip rounded-[17px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <ScrollArea label="Orders" className="h-[238px]">
        <ul>{orders.slice(5, 28).map((o) => <Row key={o.id} of={o.state === "asks" ? { ...o, state: undefined } : o} onDone={() => {}} />)}</ul>
      </ScrollArea>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
