"use client";

import { Check, CircleAlert, Hand, RotateCcw, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LivePill, LivePillAction, type LiveStatus } from "@/registry/moonlit/live-pill";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/live-pill";

const ALL = 2310;
const BAD = 12;
/** Where it finds the twelve addresses. */
const STOP = 0.58;
const n = (v: number) => Math.round(v).toLocaleString("en-GB");

function useSending(first: LiveStatus, start: number) {
  const [status, setStatus] = useState<LiveStatus>(first);
  const [sent, setSent] = useState(start);
  const asked = useRef(first !== "working");
  useEffect(() => {
    if (status !== "working") return;
    const t = window.setInterval(() => setSent((s) => Math.min(1, s + 0.011 + 0.012 * Math.random())), 110);
    return () => clearInterval(t);
  }, [status]);
  useEffect(() => {
    if (status !== "working") return;
    if (!asked.current && sent > STOP) {
      asked.current = true;
      setStatus("waiting");
    } else if (sent >= 1) setStatus("done");
  }, [sent, status]);
  const again = useCallback(() => {
    asked.current = false;
    setSent(0);
    setStatus("working");
  }, []);
  return { status, sent, setStatus, again };
}

const lists = [
  ["Everyone", 1840],
  ["Beta group", 412],
  ["Press", 58],
] as const;

function Notes({ first, start }: { first: LiveStatus; start: number }) {
  const { status, sent, setStatus, again } = useSending(first, start);
  const [open, setOpen] = useState(false);
  const count = sent * ALL;
  const words: Record<LiveStatus, { label: string; detail?: string; icon?: React.ReactNode; note?: string }> = {
    idle: { label: "" },
    working: { label: "Sending the notes", detail: `${n(count)} of ${n(ALL)}`, icon: <Send /> },
    waiting: { label: "Twelve addresses look wrong", icon: <Hand />, note: `${n(count)} have gone out. Skip the twelve and carry on?` },
    done: { label: `Sent to ${n(ALL - BAD)} people` },
    failed: { label: "Stopped", detail: `${n(count)} sent`, icon: <CircleAlert /> },
  };
  const actions = {
    idle: undefined,
    working: undefined,
    waiting: (
      <>
        <LivePillAction main onClick={() => setStatus("working")}>Skip them</LivePillAction>
        <LivePillAction onClick={() => setStatus("failed")}>Stop</LivePillAction>
      </>
    ),
    done: undefined,
    failed: <LivePillAction onClick={() => setStatus("working")}>Carry on</LivePillAction>,
  }[status];
  const [page, setPage] = useState("Email");
  let before = 0;
  return (
    <div className="relative mx-auto flex h-[430px] w-full max-w-[720px] flex-col overflow-clip rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="absolute inset-x-4 top-[14px] z-10">
        <LivePill status={status} value={sent} {...words[status]} actions={actions} open={open} onOpenChange={setOpen} onGone={() => (setStatus("idle"), setOpen(false))}>
          {status === "working" ? (
            <ul className="grid w-[272px] gap-2 pb-0.5 max-sm:w-[220px]">
              {lists.map(([name, size]) => {
                const mine = Math.min(size, Math.max(0, count - before));
                before += size;
                return (
                  <li key={name} className="flex items-center gap-2 text-[13px]/[18px]">
                    <span className={cn("grid size-4 place-items-center rounded-full", mine >= size ? "bg-(--moon-success) text-(--moon-success-foreground)" : "shadow-[inset_0_0_0_1.5px_var(--moon-border-strong)]")}>{mine >= size && <Check className="size-2.5" strokeWidth={3.5} />}</span>
                    <span className="flex-1">{name}</span>
                    <span className="text-muted-foreground tabular-nums">{n(mine)} of {n(size)}</span>
                  </li>
                );
              })}
            </ul>
          ) : undefined}
        </LivePill>
      </div>
      <div className="flex min-h-0 flex-1 flex-col rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex h-14 shrink-0 items-center gap-1 border-b px-3 text-[13px]">
          {["Email", "Page"].map((p) => (
            <button key={p} type="button" aria-pressed={page === p} onClick={() => setPage(p)} className="h-8 rounded-[9px] px-2.5 font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted aria-pressed:text-foreground max-sm:hidden">
              {p}
            </button>
          ))}
        </div>
        <div className="flex-1 px-6 pt-20 max-sm:px-4">
          <div className="mx-auto max-w-[440px]">
            <p className="text-[22px]/[28px] font-[560] tracking-[-0.022em]">{{ Email: "Search got a lot quicker", Page: "Release 4.2" }[page]}</p>
            <p className="mt-2 text-[14px]/[22px] text-muted-foreground text-pretty">
              {{ Email: "Start typing and the answer is already there. It works in every workspace, from today. Long exports no longer lose their last row, and nothing is sent in your quiet hours.", Page: "The same notes, on the web, with pictures. People who miss the email will find it here." }[page]}
            </p>
            <button
              type="button"
              disabled={status === "working" || status === "waiting"}
              onClick={again}
              className="mt-6 inline-flex h-9 items-center gap-2 rounded-[10px] bg-foreground px-3.5 text-[13.5px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:bg-muted disabled:text-muted-foreground"
            >
              {status === "done" || status === "idle" ? <RotateCcw aria-hidden className="size-4" /> : <Send aria-hidden className="size-4" />}
              {status === "done" || status === "idle" ? "Send it again" : status === "failed" ? "Start again" : "Sending"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Unknown() {
  const [status, setStatus] = useState<LiveStatus>("working");
  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-6 rounded-[18px] bg-muted px-4 py-12 shadow-[inset_0_0_0_1px_var(--border)]">
      <LivePill status={status} label={status === "done" ? "All caught up" : "Looking for changes"} icon={<RotateCcw />} linger={null} />
      <button type="button" className="text-[13px] font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => setStatus(status === "done" ? "working" : "done")}>
        {status === "done" ? "Look again" : "Found them"}
      </button>
    </div>
  );
}

const from: Record<string, [LiveStatus, number]> = { working: ["working", 0.16], waiting: ["waiting", 0.587], failed: ["failed", 0.587] };
function Proof({ state }: { state: string }) {
  if (state === "unknown") return <Unknown />;
  const [first, start] = from[state] ?? from.working;
  return <Notes key={state} first={first} start={start} />;
}

/** Tile: the line finishes its way round, runs in and becomes the tick. */
function Tile({ run }: { run: number }) {
  const [step, setStep] = useState<{ status: LiveStatus; value: number }>({ status: "working", value: 0.62 });
  useEffect(() => {
    if (!run) return;
    const say = (ms: number, s: typeof step) => window.setTimeout(() => setStep(s), ms);
    const t = [say(0, { status: "working", value: 0.62 }), say(250, { status: "working", value: 1 }), say(900, { status: "done", value: 1 }), say(3800, { status: "working", value: 0.62 })];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[270px]">
    <LivePill
      status={step.status}
      value={step.value}
      icon={<Send />}
      label={step.status === "done" ? "Sent to 2,298 people" : "Sending the notes"}
      detail={step.status === "done" ? undefined : `${Math.round(step.value * 100)}%`}
      linger={null}
    />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
