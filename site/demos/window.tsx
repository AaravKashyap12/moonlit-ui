"use client";

import { FileText, Image as Picture, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Window, WindowRoom } from "@/registry/moonlit/window";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/window";

/** High and low water through a day. */
function Tides() {
  const y = (h: number) => 62 - 34 * Math.cos(((h - 7.2) / 12.42) * 2 * Math.PI);
  const line = Array.from({ length: 73 }, (_, i) => `${i ? "L" : "M"}${(i / 72) * 300} ${y(i / 3).toFixed(1)}`).join("");
  return (
    <div className="p-3.5 pt-0.5">
      <div className="flex gap-6 text-[12.5px]"><span><span className="text-muted-foreground">High</span> <b className="font-[560] tabular-nums">19:40</b></span><span><span className="text-muted-foreground">Low</span> <b className="font-[560] tabular-nums">13:24</b></span></div>
      <svg viewBox="0 0 300 112" aria-hidden className="mt-2 w-full">
        <path d={`${line}V112H0Z`} className="fill-(--moon-brand)" fillOpacity=".13" />
        <path d={line} fill="none" className="stroke-(--moon-brand)" strokeWidth="2.500" />
        <circle cx={(15.3 / 24) * 300} cy={y(15.3)} r="5" className="fill-card stroke-(--moon-brand)" strokeWidth="3" />
      </svg>
      <div className="mt-1 flex justify-between text-[11.5px] text-muted-foreground tabular-nums"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}
const Night = () => (
  <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The moon over dark hills" className="block h-full w-full">
    <rect width="320" height="220" fill="#1c2a55" />
    {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 47 + 13) % 320} cy={(i * 29 + 8) % 110} r="1.200" fill="#fff" opacity=".7" />)}
    <circle cx="214" cy="80" r="37" fill="#f3efe2" />
    <path d="M0 152c48-32 86-34 134-12 38 18 66 16 102 0 32-14 58-12 84-4v84H0Z" fill="#0d1530" />
  </svg>
);

const kinds = {
  letter: { title: "To Priya", icon: <FileText aria-hidden />, body: <div className="px-4 pb-4 pt-0.5 text-[13.5px]/[21px]"><p>The rough paper, please. It drinks more ink, but the moon looks better on it.</p><p className="mt-2.5">If we start on Thursday the tide is out until four, and the light in the back room is good until three.</p><p className="mt-2.5 text-muted-foreground">Ada</p></div> },
  night: { title: "Moonrise", icon: <Picture aria-hidden />, body: <Night /> },
  tides: { title: "Tides today", icon: <Waves aria-hidden />, body: <Tides /> },
};
type Kind = keyof typeof kinds;

function Table({ side }: { side: boolean }) {
  const [open, setOpen] = useState<Kind[]>(["letter", "tides", "night"]);
  return (
    <div className="mx-auto w-full max-w-[860px]">
      <WindowRoom className="h-[480px] rounded-[18px] bg-muted bg-[radial-gradient(circle,var(--moon-border-strong)_1px,transparent_1.2px)] [background-size:22px_22px] text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
        {open.map((k) => (
          <Window
            key={k}
            title={kinds[k].title}
            icon={kinds[k].icon}
            defaultPlace={{ letter: { x: 34, y: 34, width: 330, height: 226 }, night: { x: 470, y: 92, width: 300, height: 236 }, tides: { x: 236, y: 226, width: 296, height: 214 } }[k]}
            defaultZone={side ? ({ letter: "left", night: "top-right", tides: "bottom-right" } as const)[k] : undefined}
            onClose={() => setOpen((o) => o.filter((x) => x !== k))}
          >
            {kinds[k].body}
          </Window>
        ))}
        {!open.length && (
          <div className="grid h-full place-items-center">
            <button type="button" onClick={() => setOpen(["letter", "tides", "night"])} className="h-9 rounded-[10px] bg-foreground px-3.5 text-[13.5px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Open them again</button>
          </div>
        )}
      </WindowRoom>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground"><Tip touch="Drag one by its title, or throw it at an edge.">Drag one by its title, or throw it at an edge, and watch where it is going.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Table key={state} side={state === "side"} />;
}

/** Tile: one is thrown to the side, and the place is drawn before it gets there. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bar = box.current?.querySelector<HTMLElement>(".moon-window:last-of-type .moon-window-bar");
    const room = box.current?.querySelector<HTMLElement>("[data-slot='moon-room']");
    if (!bar || !room) return;
    const b = bar.getBoundingClientRect();
    const r = room.getBoundingClientRect();
    const [x, y] = [b.left + 40, b.top + 12];
    const send = (type: string, px: number, py: number, to: EventTarget = window) => to.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: px, clientY: py, pointerId: 80, button: 0 }));
    send("pointerdown", x, y, bar);
    const t0 = performance.now();
    let frame = 0;
    const t: number[] = [];
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 900);
      const e = 1 - (1 - k) ** 2.6;
      send("pointermove", x + (r.right - 14 - x) * e, y + (r.top + r.height * 0.5 - y) * e);
      if (k < 1) frame = requestAnimationFrame(step);
      else t.push(window.setTimeout(() => send("pointerup", r.right - 14, r.top + r.height * 0.5), 460), window.setTimeout(() => setRound((n) => n + 1), 2700));
    };
    frame = requestAnimationFrame(step);
    return () => (cancelAnimationFrame(frame), t.forEach(clearTimeout), void send("pointercancel", 0, 0));
  }, [run]);
  return (
    <div ref={box} className="h-full w-full overflow-clip rounded-[15px] text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <WindowRoom key={round} className="h-full w-full rounded-[15px] bg-muted">
        <Window title="Tides today" icon={<Waves aria-hidden />} defaultPlace={{ x: 8, y: 60, width: 206, height: 150 }}><Tides /></Window>
        <Window title="Moonrise" icon={<Picture aria-hidden />} defaultPlace={{ x: 62, y: 14, width: 200, height: 138 }}><Night /></Window>
      </WindowRoom>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
