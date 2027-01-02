"use client";

import { FileText, Image as Picture, Waves } from "lucide-react";
import { useState } from "react";
import { Print } from "@/registry/moonlit/engraved";
import { sew } from "@/registry/moonlit/sewing";
import { Window, WindowRoom } from "@/registry/moonlit/window";
import { hare, tide } from "./hare-field";
import { usePressed } from "./tile";
import type { Demo } from "./types";
import { Tip } from "./tip";

/** High and low water through a day. */
function Tides() {
  return (
    <div className="flex h-full min-h-[104px] flex-col px-3.5 pt-2.5 pb-3">
      <div className="flex gap-6 text-[12.5px]"><span><span className="text-muted-foreground">High</span> <b className="font-[560] tabular-nums">19:40</b></span><span><span className="text-muted-foreground">Low</span> <b className="font-[560] tabular-nums">13:24</b></span></div>
      <Print picture={tide} className="mt-1 min-h-0 w-full flex-1" />
      <div className="mt-1 flex justify-between text-[11.5px]/[15px] text-muted-foreground tabular-nums"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}
const ADA = sew("Ada");
function Letter() {
  return (
    <div className="px-4 pt-3 pb-3.5 text-[14px]/[21px]">
      <p>The rough paper, please. It drinks more ink, but the hare looks better on it.</p>
      <p className="mt-2.5">If we start on Thursday the tide is out until four, and the light in the back room is good until three.</p>
      <svg viewBox={`0 0 ${ADA.width + 6} 76`} role="img" aria-label="Ada" className="mt-1.5 h-[38px] fill-none stroke-(--moon-live,var(--moon-brand)) [stroke-linecap:round] [stroke-linejoin:round]" strokeWidth="2.8">
        {ADA.strokes.map((d) => <path key={d} d={d} />)}
      </svg>
    </div>
  );
}
const Hare = () => (
  <div className="h-full p-2.5">
    <Print picture={hare} label="A hare in a field of wheat, with the moon coming up" className="h-full min-h-[86px] w-full" />
  </div>
);

const kinds = {
  letter: { title: "To Priya", icon: <FileText aria-hidden />, body: <Letter />, place: { x: 28, y: 30, width: 330, height: 230 }, side: "left" },
  tides: { title: "Tides today", icon: <Waves aria-hidden />, body: <Tides />, place: { x: 214, y: 292, width: 300, height: 164 }, side: "bottom-right" },
  hare: { title: "The hare", icon: <Picture aria-hidden />, body: <Hare />, place: { x: 486, y: 40, width: 330, height: 236 }, side: "top-right" },
} as const;
type Kind = keyof typeof kinds;
const ALL: Kind[] = ["letter", "tides", "hare"];

function Table({ side }: { side: boolean }) {
  const [open, setOpen] = useState(ALL);
  return (
    <div className="mx-auto w-full max-w-[860px]">
      <WindowRoom className="h-[480px] rounded-[14px] bg-card shadow-[inset_0_0_0_1px_var(--border)]">
        {open.map((k) => (
          <Window key={k} title={kinds[k].title} icon={kinds[k].icon} defaultPlace={{ ...kinds[k].place }} defaultZone={side ? kinds[k].side : undefined} onClose={() => setOpen((o) => o.filter((x) => x !== k))}>
            {kinds[k].body}
          </Window>
        ))}
        {!open.length && (
          <div className="grid h-full place-items-center">
            <button type="button" onClick={() => setOpen(ALL)} className="h-9 rounded-[10px] bg-primary px-3.5 text-[13.5px] font-medium text-primary-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Put them back</button>
          </div>
        )}
      </WindowRoom>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground"><Tip touch="Drag one by its title over another, or throw it at an edge.">Drag one by its title over another, or throw it at an edge, and watch the rest make room.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Table key={state} side={state === "side"} />;
}

/** A small one: its title, what closes it, and whatever is in it. */
function Small({ held, className, style, children }: { held?: boolean; className: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <div className={`moon-window transition-[translate] ease-[cubic-bezier(.2,.8,.12,1)] ${held ? "!z-10 text-(--moon-live,var(--moon-brand))" : ""} ${className}`} data-front="" data-held={held ? "" : undefined} style={style}>
      <div className="flex h-[17px] flex-none items-center justify-between border-b border-current px-[7px]">
        <span className="h-[2px] w-8 bg-current" />
        <svg viewBox="0 0 8 8" aria-hidden className="size-[7px] fill-none stroke-current" strokeWidth="1.2"><path d="M1 1L7 7M7 1L1 7" /></svg>
      </div>
      <div className="min-h-0 flex-1 p-[5px]">{children}</div>
    </div>
  );
}
/** Tile: the picture is put down where the letter is, and the letter makes room for it. */
function Tile({ run }: { run: number }) {
  const over = usePressed(run, 1900);
  return (
    <div className="relative isolate h-[166px] w-[226px]">
      <Small className="h-[94px] w-[102px] duration-700" style={{ translate: over ? "118px 0" : undefined, transitionDelay: over ? "60ms" : "120ms" }}>
        <span className="grid gap-[6.5px] px-1 pt-1.5">
          {[100, 78, 88, 58, 0, 80, 36].map((w, i) => <span key={i} className="h-px bg-current" style={{ width: `${w}%` }} />)}
        </span>
      </Small>
      <Small className="!top-[112px] !left-[44px] h-[50px] w-[132px]">
        <Print picture={tide} className="h-full w-full" />
      </Small>
      <Small held className="!left-[116px] h-[94px] w-[106px] duration-[820ms]" style={{ translate: over ? "-116px 0" : undefined }}>
        <Print picture={hare} className="h-full w-full text-foreground" />
      </Small>
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
