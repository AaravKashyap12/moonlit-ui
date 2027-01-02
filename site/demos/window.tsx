"use client";

import { FileText, Image as Picture, Waves } from "lucide-react";
import { useState } from "react";
import { sew } from "@/registry/moonlit/sewing";
import { tableTop } from "@/registry/moonlit/table-top";
import { Window, WindowRoom } from "@/registry/moonlit/window";
import { hare } from "./hare-field";
import { usePressed } from "./tile";
import type { Demo } from "./types";
import { Tip } from "./tip";

const printed = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const HARE = printed(hare());

/** High and low water through a day. */
const water = (() => {
  const y = (h: number) => 62 - 30 * Math.cos(((h - 7.2) / 12.42) * 2 * Math.PI);
  return { y, line: Array.from({ length: 73 }, (_, i) => `${i ? "L" : "M"}${(i / 72) * 300} ${y(i / 3).toFixed(1)}`).join("") };
})();
function Tides() {
  return (
    <div className="flex h-full min-h-[104px] flex-col px-3.5 pb-3">
      <div className="flex gap-6 text-[12.5px]"><span><span className="text-muted-foreground">High</span> <b className="font-[580] tabular-nums">19:40</b></span><span><span className="text-muted-foreground">Low</span> <b className="font-[580] tabular-nums">13:24</b></span></div>
      <svg viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden className="mt-1.5 min-h-0 w-full flex-1 rounded-[2px]">
        <path d="M0 0H300V112H0Z" fill="#e3f2ea" />
        <path d={`${water.line}V112H0Z`} fill="#4aa79f" />
        <path d={`M0 96H300V112H0Z`} fill="#2f8580" />
        <path d={water.line} fill="none" stroke="#17777a" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        <path d="M191 0V112" stroke="#e2503d" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between text-[11.5px]/[15px] text-muted-foreground tabular-nums"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}
const ADA = sew("Ada");
function Letter() {
  return (
    <div className="px-4 pt-0.5 pb-3.5 text-[14px]/[21px]">
      <p>The rough paper, please. It drinks more ink, but the hare looks better on it.</p>
      <p className="mt-2.5">If we start on Thursday the tide is out until four, and the light in the back room is good until three.</p>
      <svg viewBox={`0 0 ${ADA.width + 6} 76`} role="img" aria-label="Ada" className="mt-1.5 h-[38px] fill-none stroke-[#2b5d8c] [stroke-linecap:round] [stroke-linejoin:round] dark:stroke-[#8fbde4]" strokeWidth="3.4">
        {ADA.strokes.map((d) => <path key={d} d={d} />)}
      </svg>
    </div>
  );
}
const Hare = () => (
  <div className="h-full px-2.5 pb-2.5">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={HARE} alt="A hare in a field of wheat, early in the morning" draggable={false} className="block h-full min-h-[86px] w-full rounded-[2px] object-cover" />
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
      <WindowRoom table className="h-[480px] rounded-[18px]">
        {open.map((k) => (
          <Window key={k} title={kinds[k].title} icon={kinds[k].icon} defaultPlace={{ ...kinds[k].place }} defaultZone={side ? kinds[k].side : undefined} onClose={() => setOpen((o) => o.filter((x) => x !== k))}>
            {kinds[k].body}
          </Window>
        ))}
        {!open.length && (
          <div className="grid h-full place-items-center">
            <button type="button" onClick={() => setOpen(ALL)} className="h-9 rounded-[10px] bg-[#33261a] px-3.5 text-[13.5px] font-medium text-[#fff8e0] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#33261a]">Put them back</button>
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

const WOOD = `url("${printed(tableTop())}") 46% 30% / 620px`;
/** Tile: the photograph is put down where the letter is, and the letter makes room for it. */
function Tile({ run }: { run: number }) {
  const over = usePressed(run, 1900);
  const sheet = "absolute rounded-[3px] bg-[#fffdf6] shadow-[0_0_0_0.5px_rgb(60_34_8/0.24),0_1px_2px_rgb(60_34_8/0.36),0_8px_16px_-8px_rgb(60_34_8/0.66)] transition-[translate,scale] ease-[cubic-bezier(.2,.8,.12,1)] dark:brightness-90";
  return (
    <div className="relative h-full w-full overflow-clip rounded-[15px] dark:brightness-[.82]" style={{ background: WOOD }}>
      <div className={`${sheet} top-[18px] left-[14px] h-[88px] w-[104px] p-2.5 duration-700`} style={{ translate: over ? "126px 0" : undefined, transitionDelay: over ? "60ms" : "120ms" }}>
        {[84, 76, 80, 62, 0, 70, 38].map((w, i) => w > 0 && <span key={i} className="absolute h-[3px] rounded-full bg-[#5b4a38]/75" style={{ width: w, top: 12 + i * 9.4 }} />)}
      </div>
      <div className={`${sheet} bottom-[13px] left-[66px] h-[62px] w-[128px] overflow-hidden p-1.5 duration-700`}>
        <svg viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden className="h-full w-full rounded-[1px]">
          <path d="M0 0H300V112H0Z" fill="#e3f2ea" />
          <path d={`${water.line}V112H0Z`} fill="#4aa79f" />
          <path d="M0 96H300V112H0Z" fill="#2f8580" />
        </svg>
      </div>
      <div className={`${sheet} top-[14px] right-[14px] z-10 h-[96px] w-[112px] p-1.5 duration-[820ms]`} style={{ translate: over ? "-122px 4px" : undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HARE} alt="" className="block h-full w-full rounded-[1px] object-cover" />
      </div>
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
