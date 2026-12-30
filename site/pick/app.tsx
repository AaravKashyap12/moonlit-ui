"use client";

import { useEffect, useState } from "react";
import { ArrowUp, AtSign, Bell, Check, ChevronDown, CircleDashed, FileText, GitPullRequest, Inbox, LayoutGrid, Loader2, Mail, MoreHorizontal, Paperclip, Plus, Search, Settings2, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import s from "./pick.module.css";

/* One app, put together from parts: a team's release, written up by an assistant that asks before it sends anything. */

const STEPS = ["Read 14 merged pull requests", "Sorted them by who it matters to", "Checked the wording against the docs", "Wrote the notes and the email"];
const NOTES: [string, string, string][] = [
  ["Faster search", "Results now arrive as you type, in every workspace.", "412"],
  ["Quiet hours", "Nothing is sent between the times you choose.", "418"],
  ["Fixed", "Exports no longer lose the last row of long tables.", "421"],
];
export type Part = { name: string; x?: string; y?: string; z?: string };

export function useBeat(order: number[]) {
  const [b, setB] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setB(order.length - 1);
    const t = setTimeout(() => setB((b + 1) % order.length), order[b]);
    return () => clearTimeout(t);
  }, [b, order]);
  return b;
}

function Layer({ name, x, y, z, className, children }: Part & { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(s.layer, className)} style={{ "--px": x, "--py": y, "--pz": z } as React.CSSProperties}>
      <span aria-hidden className={s.tag}><i className="size-1.5 rounded-full bg-(--hot)" />{name}</span>
      {children}
    </div>
  );
}
const Dot = ({ c }: { c: string }) => <i className="size-[7px] shrink-0 rounded-full" style={{ background: c }} />;
const Face = ({ who, tint, className }: { who: string; tint: string; className?: string }) => (
  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white shadow-[0_0_0_2px_var(--panel)]", className)} style={{ background: tint }}>{who}</span>
);

export function Sidebar() {
  return (
    <Layer name="Sidebar" x="-90px" y="30px" z="30px" className="w-[214px] shrink-0">
      <div className={cn("flex h-full flex-col rounded-[14px] p-2 text-[12.5px]/[18px] font-[480]", s.cast)}>
        <div className="flex items-center gap-2 px-2 py-1.5 font-semibold"><span className="grid size-5 place-items-center rounded-[6px] bg-(--ink) text-(--panel)"><Sparkles className="size-3" /></span>Fieldnotes<ChevronDown className="ml-auto size-3.5 text-(--faint)" /></div>
        <div className={cn("mt-2 flex h-8 items-center gap-2 rounded-[9px] px-2 text-(--faint)", s.panel)}><Search className="size-3.5" />Search<kbd className="ml-auto rounded-[5px] bg-(--tray) px-1.5 font-sans text-[10.5px]/[17px]">⌘K</kbd></div>
        <div className="mt-3 space-y-0.5">
          {([[Inbox, "Inbox", "3"], [LayoutGrid, "Releases", ""], [GitPullRequest, "Changes", "14"], [Bell, "Updates", ""]] as const).map(([I, t, n], i) => (
            <div key={t} className={cn("flex h-[30px] items-center gap-2 rounded-[8px] px-2", i === 1 ? "bg-(--well) font-[560]" : "text-(--soft)")}><I className="size-3.5" />{t}<span className="ml-auto text-[11px] tabular-nums text-(--faint)">{n}</span></div>
          ))}
        </div>
        <p className="mt-4 px-2 text-[11px] text-(--faint)">Recent</p>
        <div className="mt-1 space-y-0.5 text-(--soft)">
          {([["#2f5bff", "Release 4.2"], ["#12925a", "Search, second pass"], ["#e0407b", "Welcome email"], ["#d98200", "Status page"]] as const).map(([c, t], i) => (
            <div key={t} className={cn("flex h-[28px] items-center gap-2.5 rounded-[8px] px-2", !i && "text-(--ink)")}><Dot c={c} />{t}</div>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-2 rounded-[10px] px-2 py-1.5"><Face who="AO" tint="linear-gradient(#5b8cff,#2f5bff)" /><span className="font-[560]">Ada</span><Settings2 className="ml-auto size-3.5 text-(--faint)" /></div>
      </div>
    </Layer>
  );
}

export function Notes({ beat }: { beat: number }) {
  return (
    <Layer name="Answer" x="0px" y="0px" z="110px" className="min-h-0 flex-1">
      <div className={cn("flex h-full flex-col px-7 pt-5", s.panel, s.cast)}>
        <div className="flex items-center gap-2 text-[12.5px]/[18px]"><span className="font-[560]">Release 4.2</span><span className="rounded-full bg-(--ok-soft) px-2 text-[11px]/[18px] font-[560] text-(--ok)">Ready</span><span className="ml-auto flex -space-x-1.5"><Face who="AO" tint="#2f5bff" /><Face who="TL" tint="#12925a" /><Face who="PN" tint="#e0407b" /></span><MoreHorizontal className="ml-1 size-4 text-(--faint)" /></div>
        <p className="mt-5 ml-auto w-fit rounded-[14px] rounded-br-[4px] bg-(--well) px-3.5 py-2 text-[13.5px]/[20px]">Write the notes for 4.2, and an email people will read.</p>
        <p className="mt-4 flex items-center gap-1.5 text-[12px]/[18px] text-(--soft)">{beat < 1 ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5 text-(--ok)" />}{beat < 1 ? "Reading 14 changes" : "Four steps, 11 seconds"}</p>
        <div className="mt-3 space-y-3.5">
          {beat >= 1 && NOTES.map(([h, t, n], i) => (
            <div key={h} className={cn(s.in, "flex gap-4 text-[14px]/[21px]")} style={{ animationDelay: `${i * 260}ms` }}>
              <p className="w-[104px] shrink-0 font-[570]">{h}</p>
              <p className="flex-1 text-(--soft)">{t}<span className="ml-1.5 inline-flex h-[18px] items-center gap-1 rounded-[6px] bg-(--hot-soft) px-1.5 align-[1px] text-[11px] font-[560] text-(--hot)"><GitPullRequest className="size-2.5" />{n}</span></p>
            </div>
          ))}
        </div>
        {beat >= 2 && (
          <div className={cn(s.in, s.tray, "mt-6 !rounded-[14px] !p-1")}>
            <div className={cn("!rounded-[10px] px-4 py-3 text-[13px]/[20px]", s.panel)}>
              <p className="flex items-center gap-2 text-[12px]/[18px] text-(--faint)"><Mail className="size-3.5" />Email<span className="ml-auto flex items-center gap-1 text-(--soft)"><FileText className="size-3" />94 words</span></p>
              <p className="mt-1.5 font-[570]">Search got a lot quicker</p>
              <p className="text-(--soft)">Start typing and the answer is already there. It works in every workspace, from today.</p>
            </div>
          </div>
        )}
      </div>
    </Layer>
  );
}

export function Prompt() {
  return (
    <Layer name="Composer" x="10px" y="70px" z="170px">
      <div className={cn(s.tray, s.cast)}>
        <div className={cn("px-3.5 pt-3 pb-2.5", s.panel)}>
          <p className="text-[13.5px]/[20px] text-(--faint)">Ask for a change, or type / for commands</p>
          <div className="mt-3 flex items-center gap-1 text-(--soft)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="mr-1 flex h-7 items-center gap-1.5 rounded-[8px] px-2 text-[12px] font-[540] text-(--ink) shadow-[0_0_0_1px_var(--line)]"><Sparkles className="size-3 text-(--hot)" />Careful<ChevronDown className="size-3 text-(--faint)" /></span>
            {[Paperclip, AtSign, Plus].map((I, i) => <span key={i} className="grid size-7 place-items-center rounded-[8px]"><I className="size-3.5" /></span>)}
            <span className={cn("ml-auto grid size-[30px] place-items-center rounded-[10px]", s.key)}><ArrowUp className="size-4" /></span>
          </div>
        </div>
      </div>
    </Layer>
  );
}

export function Steps({ beat }: { beat: number }) {
  return (
    <Layer name="Run" x="70px" y="-60px" z="90px">
      <div className={cn("p-3.5", s.panel, s.cast)}>
        <p className="flex items-center text-[12.5px]/[18px] font-[560]">What it did<span className="ml-auto text-[11.5px] font-[460] text-(--faint) tabular-nums">11 s</span></p>
        <ol className="mt-2.5 space-y-2">
          {STEPS.map((t, i) => {
            const done = beat >= 1 || i < 2;
            return <li key={t} className="flex gap-2.5 text-[12.5px]/[18px]">{done ? <span className="mt-px grid size-4 shrink-0 place-items-center rounded-full bg-(--ok-soft) text-(--ok)"><Check className="size-2.5" strokeWidth={3} /></span> : <CircleDashed className="mt-px size-4 shrink-0 text-(--faint)" />}<span className={done ? "text-(--ink)" : "text-(--faint)"}>{t}</span></li>;
          })}
        </ol>
      </div>
    </Layer>
  );
}

export function Ask({ beat }: { beat: number }) {
  const sent = beat >= 3;
  return (
    <Layer name="Approval" x="120px" y="20px" z="190px">
      <div className={cn(s.tray, s.cast)}>
        <div className={cn("p-3.5", s.panel)}>
          <p className="flex items-center gap-2 text-[12.5px]/[18px] font-[560]"><span className={cn("grid size-5 place-items-center rounded-[6px]", sent ? "bg-(--ok-soft) text-(--ok)" : "bg-(--wait-soft) text-(--wait)")}>{sent ? <Check className="size-3" strokeWidth={2.6} /> : <ShieldCheck className="size-3" />}</span>{sent ? "Sent" : "Needs your say"}</p>
          <p className="mt-2 text-[13.5px]/[19px]">Email the notes to <b className="font-[580]">2,310 people</b></p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px]/[18px] text-(--soft)"><Mail className="size-3.5" />From updates@fieldnotes.example</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px]/[18px] text-(--soft)"><FileText className="size-3.5" />Can be undone for 30 seconds</p>
        </div>
        <div className="flex gap-1.5 px-1 pt-1.5 pb-0.5 text-[12.5px] font-[560]">
          <span className="grid h-8 flex-1 place-items-center rounded-[10px] text-(--soft)">{sent ? "View" : "Not yet"}</span>
          <span className={cn("grid h-8 flex-1 place-items-center rounded-[10px]", s.key)}>{sent ? "Undo, 24 s" : "Send it"}</span>
        </div>
      </div>
    </Layer>
  );
}

export function Opened() {
  const pts = [8, 13, 11, 19, 17, 26, 24, 33, 38, 36, 47, 52];
  const d = pts.map((v, i) => `${i ? "L" : "M"}${(i / 11) * 236} ${58 - v}`).join("");
  return (
    <Layer name="Stat" x="100px" y="90px" z="60px" className="min-h-0 flex-1">
      <div className={cn("flex h-full flex-col p-3.5", s.panel, s.cast)}>
        <p className="text-[12.5px]/[18px] text-(--soft)">Opened within a day</p>
        <p className="mt-0.5 flex items-baseline gap-2 text-[24px]/[30px] font-[580] tracking-[-0.03em] tabular-nums">61.4%<span className="flex items-center gap-0.5 text-[12px] font-[560] tracking-normal text-(--ok)"><TrendingUp className="size-3" />8.2</span></p>
        <svg viewBox="0 0 236 62" className="mt-auto w-full overflow-visible" fill="none"><path d={`${d}L236 62L0 62Z`} fill="var(--hot)" opacity=".09" /><path d={d} stroke="var(--hot)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /><circle cx="236" cy="6" r="3.4" fill="var(--hot)" stroke="var(--panel)" strokeWidth="2" /></svg>
      </div>
    </Layer>
  );
}

export function AppWindow({ beat, apart, className }: { beat: number; apart?: boolean; className?: string }) {
  return (
    <div className={cn(s.solid, className)} data-apart={apart || undefined}>
      <div className={cn(s.tray, "flex h-[560px] gap-[6px]", s.layer)} style={{ transformStyle: "preserve-3d" }}>
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col gap-[6px]" style={{ transformStyle: "preserve-3d" }}><Notes beat={beat} /><Prompt /></div>
        <div className="flex w-[268px] shrink-0 flex-col gap-[6px]" style={{ transformStyle: "preserve-3d" }}><Steps beat={beat} /><Ask beat={beat} /><Opened /></div>
      </div>
    </div>
  );
}
