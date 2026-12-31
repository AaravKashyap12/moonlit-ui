"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, CanvasItem } from "@/registry/moonlit/canvas";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/canvas";

const Note = ({ tone, children }: { tone: string; children: React.ReactNode }) => <div className="w-[176px] rounded-[4px] p-4 text-[15px]/[21px] font-medium text-[#22201a] shadow-[0_1px_3px_rgb(12_13_16/0.16)]" style={{ background: tone }}>{children}</div>;
const Paper = ({ children, className = "w-[270px]" }: { children: React.ReactNode; className?: string }) => <div className={`rounded-[14px] bg-card p-4 shadow-(--moon-elevation-sheet) ${className}`}>{children}</div>;
const Night = ({ w = 280, hue = "#16203f", x = 190 }: { w?: number; hue?: string; x?: number }) => (
  <svg viewBox="0 0 280 200" width={w} aria-hidden className="block rounded-[10px] shadow-[0_1px_3px_rgb(12_13_16/0.2)]">
    <rect width="280" height="200" fill={hue} />
    {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={(i * 47 + 13) % 280} cy={(i * 29 + 8) % 100} r="1.200" fill="#fff" opacity=".7" />)}
    <circle cx={x} cy="72" r="33" fill="#f3efe2" />
    <path d="M0 140c42-28 76-30 118-10 34 16 58 14 90 0 28-12 50-10 72-4v74H0Z" fill="#0a1024" />
  </svg>
);

function Wall({ far }: { far?: boolean }) {
  return (
    <Canvas label="Plan for the book" defaultView={far ? { x: 720, y: 640, zoom: 1 } : { x: 190, y: 150, zoom: 1 }} className="h-[500px] rounded-[18px] shadow-[inset_0_0_0_1px_var(--border)]">
      <CanvasItem id="cover" label="Cover" x={40} y={30}><Night /><p className="mt-2.5 text-[14px] font-medium">Cover, third try</p></CanvasItem>
      <CanvasItem id="ask" label="Ask Priya" x={360} y={60}><Note tone="#ffe07d">Ask Priya: rough paper, or smooth?</Note></CanvasItem>
      <CanvasItem id="pages" label="Pages" x={-420} y={-40}>
        <Paper>
          <p className="text-[15px] font-[570]">Pages</p>
          <ol className="mt-2 text-[14px]/[29px]">{["Four nights in June", "The pier", "One lamp", "Fog", "Thanks"].map((t, i) => <li key={t} className="flex justify-between border-t"><span>{t}</span><span className="text-muted-foreground tabular-nums">{[2, 14, 26, 38, 60][i]}</span></li>)}</ol>
        </Paper>
      </CanvasItem>
      <CanvasItem id="money" label="What it costs" x={900} y={-220}>
        <Paper className="w-[250px]">
          <p className="text-[15px] font-[570]">What it costs</p>
          <div className="mt-3 flex h-[92px] items-end gap-3">{[62, 40, 26, 14].map((h, i) => <span key={i} className="flex-1 rounded-t-[5px] bg-(--moon-brand)" style={{ height: `${h}%`, opacity: 1 - i * 0.2 }} />)}</div>
          <div className="mt-1.5 flex gap-3 text-center text-[12px] text-muted-foreground">{["Paper", "Ink", "Thread", "Post"].map((t) => <span key={t} className="flex-1">{t}</span>)}</div>
        </Paper>
      </CanvasItem>
      <CanvasItem id="thread" label="Blue thread" x={1010} y={150}><Note tone="#bcd9f7">Blue thread for the spine. Kofi has some.</Note></CanvasItem>
      <CanvasItem id="back" label="Back cover" x={250} y={980}><Night hue="#2b2440" x={90} w={240} /><p className="mt-2.5 text-[14px] font-medium">Back cover</p></CanvasItem>
      <CanvasItem id="dates" label="Dates" x={-1500} y={420}>
        <Paper className="w-[230px]"><p className="text-[15px] font-[570]">Dates</p><p className="mt-2 text-[14px]/[22px] text-muted-foreground">Print on 14 January. Fold on the 20th. Out by the first of the month.</p></Paper>
      </CanvasItem>
    </Canvas>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[860px]">
      <Wall key={state} far={state === "lost"} />
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground"><Tip touch="Drag the sheet, or pinch. Tap a name at the edge to go to it.">Drag the sheet, or turn the wheel. Press a name at the edge to go to it.</Tip></p>
    </div>
  );
}

/** Tile: the sheet slides, and names come to the edge and go. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run) return;
    const el = box.current?.querySelector<HTMLElement>("[data-slot='moon-canvas']");
    if (!el) return;
    let frame = 0;
    const t0 = performance.now();
    let last = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 1700);
      const at = 470 * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      el.dispatchEvent(new WheelEvent("wheel", { deltaX: at - last, deltaY: (at - last) * 0.25, bubbles: false, cancelable: true }));
      last = at;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const t = window.setTimeout(() => setRound((r) => r + 1), 3400);
    return () => (cancelAnimationFrame(frame), clearTimeout(t));
  }, [run]);
  return (
    <div ref={box} className="-mx-14 -my-10 h-[266px] w-[349px] scale-[0.75] overflow-clip rounded-[20px] shadow-[0_0_0_1.3px_var(--border)]">
      <Canvas key={round} label="Plan" controls={false} defaultView={{ x: 170, y: 110, zoom: 1 }} className="h-full">
        <CanvasItem id="cover" label="Cover" x={50} y={20}><Night w={230} /></CanvasItem>
        <CanvasItem id="pages" label="Pages" x={-420} y={60}><Note tone="#ffe07d">Pages</Note></CanvasItem>
        <CanvasItem id="money" label="What it costs" x={650} y={170}><Note tone="#bcd9f7">Paper, ink, thread, post</Note></CanvasItem>
        <CanvasItem id="dates" label="Dates" x={120} y={760}><Note tone="#ffe07d">Dates</Note></CanvasItem>
      </Canvas>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
