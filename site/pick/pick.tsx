"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Mark } from "@/site/logo";
import { AppWindow, useBeat } from "./app";
import { Controls } from "./controls";
import s from "./pick.module.css";

const Bar = ({ className }: { className?: string }) => (
  <header className={cn("relative z-10 flex h-16 items-center text-[13.5px] font-[520]", className)}>
    <span className="flex items-center gap-2 text-[15px] font-[620] tracking-[-0.03em]"><Mark small className="size-5" />Moonlit UI</span>
    <span className="ml-8 flex gap-6 text-(--soft)"><span>Components</span><span>Blocks</span><span>For agents</span></span>
    <span className="ml-auto flex items-center gap-5"><Search className="size-4 text-(--soft)" /><span className={cn("grid h-9 place-items-center rounded-[11px] px-3.5", s.key)}>Browse</span></span>
  </header>
);
const Buttons = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center gap-2.5 text-[14.5px] font-[560]", className)}>
    <span className={cn("flex h-11 items-center gap-2 rounded-[13px] px-5", s.key)}>Browse components<ArrowRight className="size-4" /></span>
    <span className="flex h-11 items-center rounded-[13px] px-4 text-(--soft) shadow-[0_0_0_1px_var(--line)]">Free, all of it</span>
  </div>
);

function Apart() {
  const beats = useMemo(() => [1700, 1600, 2600, 2600], []);
  const beat = useBeat(beats);
  const [apart, setApart] = useState(false);
  useEffect(() => { const t = setInterval(() => setApart((a) => !a), 6000); const f = setTimeout(() => setApart(new URLSearchParams(location.search).has("apart")), 60); return () => (clearInterval(t), clearTimeout(f)); }, []);
  return (
    <div className={cn(s.root, "h-screen overflow-clip")}>
      <div className="mx-auto max-w-[1240px] px-8">
        <Bar />
        <div className="relative z-10 pt-9">
          <h2 className={s.head}>Real interfaces.<br />Take any piece.</h2>
          <p className={cn("mt-4 max-w-[400px] text-[16px]/[24px] text-(--soft) transition-opacity duration-700")}>Free React components, already put together. Pull a screen apart and keep the parts you need.</p>
          <Buttons className="mt-5" />
        </div>
        <div className={cn(s.world, "mt-9")}><AppWindow beat={beat} apart={apart} /></div>
      </div>
    </div>
  );
}
function Used() {
  return (
    <div className={cn(s.root, "min-h-screen")}>
      <Controls><div className="relative z-10"><p className="flex items-center justify-center gap-2 text-[15px] font-[620] tracking-[-0.03em]"><Mark small className="size-5" />Moonlit UI</p><h2 className={cn(s.head, "mt-4")}>Everything on this page works.</h2><p className="mt-3 text-[16px]/[24px] text-(--soft)">Free React components. Use one, then copy it.</p><Buttons className="mt-6 justify-center" /></div></Controls>
    </div>
  );
}
function Night() {
  const beats = useMemo(() => [1700, 1600, 2600, 2600], []);
  const beat = useBeat(beats);
  return (
    <div className={cn(s.root, s.night, "relative min-h-screen overflow-clip [--sill:384px]")}>
      <div className={s.scene}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/night.avif" alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/night.avif" alt="" className={s.stars} />
      </div>
      <div className="relative mx-auto max-w-[1240px] px-8">
        <Bar />
        <div className="absolute top-[104px] left-8 max-w-[620px]">
          <h2 className={s.head}>Interfaces that work<br />at any hour.</h2>
          <p className="mt-4 text-[16px]/[24px] text-(--soft)">Free React components, and whole screens made from them.</p>
          <Buttons className="mt-6" />
        </div>
        <div className="absolute inset-x-8 top-(--sill)"><div className="shadow-[0_40px_120px_-20px_rgb(0_4_20/0.9)]"><AppWindow beat={beat} /></div></div>
      </div>
    </div>
  );
}

export function Pick() {
  const [v, setV] = useState("");
  useEffect(() => setV(new URLSearchParams(location.search).get("v") ?? "1"), []);
  return v === "2" ? <Used /> : v === "3" ? <Night /> : v ? <Apart /> : null;
}
