"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { BookOpen, FileText, MessageSquare, ScrollText, Table2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { ContextMeter, fitContext, type ContextMeterProps, type ContextPiece } from "@/registry/moonlit/context-meter";
import type { Demo } from "./types";
import { part } from "@/site/parts/context";

const LIMIT = 128_000;
const START: ContextPiece[] = [
  { id: "rules", label: "Instructions", tokens: 5_200, icon: <ScrollText />, fixed: true },
  { id: "brief", label: "The brief you wrote on Monday", tokens: 9_400, icon: <FileText /> },
  { id: "talk1", label: "First questions about the spring list", tokens: 14_000, icon: <MessageSquare /> },
  { id: "contract", label: "Halden Press contract", tokens: 31_000, icon: <BookOpen /> },
  { id: "ledger", label: "Ledger, October to December", tokens: 27_500, icon: <Table2 /> },
  { id: "talk2", label: "Which invoices are late", tokens: 21_000, icon: <MessageSquare /> },
];
const NEXT = [
  { id: "short", label: "A question", tokens: 900 },
  { id: "report", label: "A 20-page report", tokens: 26_000 },
  { id: "book", label: "Every email since June", tokens: 58_000 },
];

function Desk({ start = START, open = true }: { start?: ContextPiece[]; open?: boolean }) {
  const [pieces, setPieces] = useState(start);
  const [held, setHeld] = useState<string | null>("report");
  const next = NEXT.find((n) => n.id === held);
  const add = () => {
    if (!next) return;
    setPieces((all) => [...all, { id: `${next.id}-${all.length}`, label: next.label, tokens: next.tokens, icon: <FileText /> }]);
    setHeld(null);
  };
  return (
    <div className="grid gap-4">
      <ContextMeter pieces={pieces} limit={LIMIT} coming={next?.tokens ?? 0} onKeep={(id, kept) => setPieces((all) => all.map((p) => (p.id === id ? { ...p, kept } : p)))} defaultOpen={open} />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="What to add next" className="flex flex-wrap gap-1.5">
          {NEXT.map((n) => (
            <button key={n.id} type="button" aria-pressed={held === n.id} onClick={() => setHeld(held === n.id ? null : n.id)} className="h-8 rounded-[9px] px-3 text-[13px] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-[inset_0_0_0_1.5px_var(--moon-brand)]">
              {n.label}
            </button>
          ))}
        </div>
        <Button size="sm" register={false} disabled={!next || fitContext(pieces, LIMIT, next.tokens).over} className="ms-auto" onClick={add}>
          Send it
        </Button>
      </div>
    </div>
  );
}

/** The meter by itself: what is pinned stays pinned. */
function Meter({ pieces: start, ...props }: ContextMeterProps) {
  const [pieces, setPieces] = useState(start);
  return <ContextMeter {...props} pieces={pieces} onKeep={(id, kept) => setPieces((all) => all.map((p) => (p.id === id ? { ...p, kept } : p)))} />;
}

const FULL = [...START, { id: "emails", label: "Every email since June", tokens: 58_000, icon: <MessageSquare /> }];
function State({ state }: { state: string }) {
  switch (state) {
    case "closed":
      return <Meter pieces={START} limit={LIMIT} />;
    case "gone":
      return <Desk start={FULL.map((p) => (p.id === "contract" ? { ...p, kept: true } : p))} />;
    case "over":
      return <Desk start={START.map((p) => (p.fixed ? p : { ...p, kept: true }))} />;
    case "empty":
      return <ContextMeter pieces={START.slice(0, 1)} limit={LIMIT} defaultOpen />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Meter
              limit={LIMIT}
              coming={40_000}
              defaultOpen
              pieces={[
                { id: "a", label: "التعليمات", tokens: 5_000, fixed: true },
                { id: "b", label: "الأسئلة الأولى", tokens: 30_000 },
                { id: "c", label: "عقد دار هالدن", tokens: 42_000, kept: true },
                { id: "d", label: "دفتر الحسابات", tokens: 28_000 },
              ]}
              words={{ title: "في الذاكرة", leaving: (n) => `الإرسال يُخرج ${n}`, of: (a, b) => `${a} من ${b}`, fixed: "دائم", kept: "محفوظ", next: "يخرج أولًا" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Desk />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: a long message lands, and pushes the oldest things out. */
function Tile({ run }: { run: number }) {
  const [coming, setComing] = useState(26_000);
  useEffect(() => {
    if (!run) return;
    setComing(0);
    const t = window.setTimeout(() => setComing(run % 2 ? 48_000 : 26_000), 700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-[132px] w-[262px]">
      <div className="w-[375px] origin-top-left scale-[0.7]">
        <ContextMeter limit={LIMIT} coming={coming} open pieces={START.slice(0, 4).map((p) => ({ ...p, tokens: p.id === "contract" ? 58_000 : p.tokens * 1.4, kept: p.id === "contract" }))} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
