"use client";

import { Eraser, Highlighter, Moon, PenLine, Redo2, Trash2, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RadialMenu, type RadialItem } from "@/registry/moonlit/radial-menu";
import { cn } from "@/lib/utils";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/radial-menu";

type Tool = "pen" | "marker" | "rubber";
type Ink = "black" | "blue";
type Stroke = { d: string; tool: "pen" | "marker"; ink: Ink };

/** A hare on a hill, looking up. Each line is a stroke that can be undone. */
const pen = (d: string): Stroke => ({ d, tool: "pen", ink: "black" });
const shade = (d: string): Stroke => ({ d, tool: "marker", ink: "blue" });
const drawing: Stroke[] = [
  pen("M424 66C360 60 312 104 312 162c0 60 48 104 106 104 60 0 108-46 108-106S482 68 420 67"),
  shade("M350 112h140"), shade("M328 140h176"), shade("M322 168h150"), shade("M330 196h170"), shade("M352 224h128"),
  pen("M70 330c96-34 190-40 286-24s180 14 268-18"),
  pen("M371 219c30 5 50 27 52 55 1 18-6 29-19 32"),
  pen("M371 219c-7-20-23-28-38-22-13 5-24 15-25 23 0 8 9 13 27 14"),
  pen("M335 234c-8 20-7 46-1 70M334 304c-9-1-16 0-19 5"),
  pen("M331 211v.5"),
  pen("M371 306c-5-24 6-44 28-47"),
  pen("M421 284c10-5 18 3 13 12-4 6-12 6-17 3"),
  pen("M345 196c-6-24-4-52 8-68 10 14 11 44 5 68"),
  pen("M358 196c5-20 16-37 30-45 3 18-4 41-20 60"),
];
const inks: Record<Ink, string> = { black: "stroke-foreground", blue: "stroke-(--moon-brand)" };

function Line({ s }: { s: Stroke }) {
  return <path d={s.d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={s.tool === "marker" ? 15 : 3.2} className={cn(inks[s.ink], s.tool === "marker" && "opacity-20")} />;
}
/** Through the middle of each pair of points, so a quick hand still draws a smooth line. */
const smooth = (p: number[][]) => (p.length < 2 ? `M${p[0]?.join(" ")}h.1` : `M${p[0].join(" ")}${p.slice(1).map((q, i) => `Q${p[i].join(" ")} ${((p[i][0] + q[0]) / 2).toFixed(1)} ${((p[i][1] + q[1]) / 2).toFixed(1)}`).join("")}`);

function Board({ open: first = false }: { open?: boolean }) {
  const [lines, setLines] = useState(drawing);
  const [undone, setUndone] = useState<Stroke[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [ink, setInk] = useState<Ink>("black");
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState<string | null>(null);
  const paper = useRef<SVGSVGElement>(null);
  useEffect(() => setOpen(first), [first]);
  const change = (next: Stroke[]) => {
    setLines(next);
    setUndone([]);
  };
  const items: RadialItem[] = [
    { id: "pen", label: "Pen", icon: <PenLine />, active: tool === "pen", onSelect: () => setTool("pen") },
    { id: "marker", label: "Marker", icon: <Highlighter />, active: tool === "marker", onSelect: () => setTool("marker") },
    { id: "redo", label: "Redo", icon: <Redo2 />, disabled: !undone.length, onSelect: () => (setLines([...lines, undone[0]]), setUndone(undone.slice(1))) },
    { id: "blue", label: "Blue ink", icon: <span className="size-[17px] rounded-full bg-(--moon-brand) shadow-[0_0_0_2px_var(--popover)]" />, active: ink === "blue", onSelect: () => setInk("blue") },
    { id: "rubber", label: "Rubber", icon: <Eraser />, active: tool === "rubber", onSelect: () => setTool("rubber") },
    { id: "black", label: "Plain ink", icon: <span className="size-[17px] rounded-full bg-foreground shadow-[0_0_0_2px_var(--popover)]" />, active: ink === "black", onSelect: () => setInk("black") },
    { id: "undo", label: "Undo", icon: <Undo2 />, disabled: !lines.length, onSelect: () => (setUndone([lines[lines.length - 1], ...undone]), setLines(lines.slice(0, -1))) },
    { id: "clear", label: "Clear", icon: <Trash2 />, disabled: !lines.length, onSelect: () => change([]) },
  ];
  const Now = { pen: PenLine, marker: Highlighter, rubber: Eraser }[tool];
  return (
    <div className="mx-auto w-full max-w-[720px] rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="overflow-clip rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex h-[46px] items-center gap-3 border-b px-4 text-[13px]/[18px]">
          <Moon aria-hidden className="size-4 text-muted-foreground" />
          <span className="font-[560]">Hare, looking up</span>
          <span className="ms-auto inline-flex items-center gap-2 text-muted-foreground">
            <Now aria-hidden className="size-4" />
            <span className="max-sm:hidden">{{ pen: "Pen", marker: "Marker", rubber: "Rubber" }[tool]}</span>
            <span className={cn("size-2.5 rounded-full", ink === "blue" ? "bg-(--moon-brand)" : "bg-foreground", tool === "rubber" && "opacity-0")} />
          </span>
          <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className="-me-1.5 h-8 rounded-[9px] px-2.5 font-medium outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
            Tools
          </button>
        </div>
        <RadialMenu label="Drawing tools" items={items} open={open} onOpenChange={setOpen} className="h-[380px] bg-[radial-gradient(circle,var(--border)_1px,transparent_1.2px)] [background-size:20px_20px]">
          <svg
            ref={paper}
            viewBox="62 0 700 380"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="A drawing of a hare on a hill in front of the moon"
            className="block h-full w-full touch-none cursor-crosshair"
            onPointerDown={(e) => {
              if (e.button !== 0 || e.ctrlKey) return;
              const el = e.currentTarget;
              const at = (p: { clientX: number; clientY: number }) => {
                const q = new DOMPoint(p.clientX, p.clientY).matrixTransform(el.getScreenCTM()!.inverse());
                return [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10];
              };
              let points = [at(e)];
              let gone: Element[] = [];
              const rub = (m: PointerEvent) => {
                for (const hit of document.elementsFromPoint(m.clientX, m.clientY)) if (hit instanceof SVGPathElement && el.contains(hit) && !gone.includes(hit)) (gone = [...gone, hit]), ((hit as SVGPathElement).style.opacity = "0.15");
              };
              const move = (m: PointerEvent) => {
                if (tool === "rubber") return rub(m);
                points = [...points, at(m)];
                setLive(smooth(points));
              };
              const end = (m: PointerEvent) => {
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerup", end);
                el.removeEventListener("pointercancel", end);
                setLive(null);
                const all = [...el.querySelectorAll("path")];
                gone.forEach((g) => ((g as SVGPathElement).style.opacity = ""));
                if (m.type === "pointercancel") return;
                if (tool === "rubber") return gone.length ? change(lines.filter((_, i) => !gone.includes(all[i]))) : undefined;
                if (points.length > 1) change([...lines, { d: smooth(points), tool, ink }]);
              };
              el.addEventListener("pointermove", move);
              el.addEventListener("pointerup", end);
              el.addEventListener("pointercancel", end);
            }}
          >
            {lines.map((s, i) => <Line key={i} s={s} />)}
            {live && tool !== "rubber" && <Line s={{ d: live, tool, ink }} />}
          </svg>
        </RadialMenu>
      </div>
      <p className="px-3 pb-1.5 pt-3 text-[13px]/[18px] text-muted-foreground">
        <Tip touch="Hold a finger still, then slide. Undo is to the left.">Hold the right button and look, or press and flick: undo is to the left. Draw with the left.</Tip>
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Board key={state} open={state === "open"} />;
}

/** Tile: the ring opens, turns to one side, and leaves its stroke. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const items: RadialItem[] = [
    { id: "pen", label: "Pen", icon: <PenLine />, active: true },
    { id: "marker", label: "Marker", icon: <Highlighter /> },
    { id: "redo", label: "Redo", icon: <Redo2 /> },
    { id: "blue", label: "Blue", icon: <Moon /> },
    { id: "rubber", label: "Rubber", icon: <Eraser /> },
    { id: "clear", label: "Clear", icon: <Trash2 /> },
    { id: "undo", label: "Undo", icon: <Undo2 /> },
    { id: "ink", label: "Ink", icon: <span className="size-4 rounded-full bg-foreground" /> },
  ];
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOpen(false);
    const el = box.current?.querySelector<HTMLElement>("[data-slot='moon-radial']");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const send = (type: string, by: number, to: EventTarget = window) => to.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: r.left + r.width * 0.5 - by, clientY: r.top + r.height / 2, pointerId: 78, button: 2 }));
    const t = [
      window.setTimeout(() => send("pointerdown", 0, el), 60),
      ...Array.from({ length: 12 }, (_, i) => window.setTimeout(() => send("pointermove", i * 6), 760 + i * 26)),
      window.setTimeout(() => send("pointerup", 66), 1500),
      window.setTimeout(() => setOpen(true), 3200),
    ];
    return () => (t.forEach(clearTimeout), void send("pointerup", 0));
  }, [run]);
  return (
    <div ref={box} className="-mx-[30px] -my-[28px] h-[272px] w-[330px] scale-[0.8]">
      <RadialMenu label="Tools" items={items} open={open} onOpenChange={() => {}} className="h-full w-full" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
