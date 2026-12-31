"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { ResearchPlan, type ResearchPlanProps, type ResearchQuestion } from "@/registry/moonlit/research-plan";
import type { Demo } from "./types";
import { part } from "@/site/parts/research";

const QUESTIONS: ResearchQuestion[] = [
  { id: "price", text: "What has uncoated paper cost since 2024?", minutes: 5 },
  { id: "who", text: "Who supplies printers in Yorkshire, and how fast?", minutes: 3 },
  { id: "next", text: "Will it cost more by summer?", minutes: 4 },
];
const FOUND: Record<string, Partial<ResearchQuestion>> = {
  price: { agree: 17, against: 2, finding: "Up by about a fifth. Most of it came in the first half of 2025, and it has been level since October." },
  who: { agree: 9, against: 0, finding: "Four mills deliver to Leeds within two days. Two of them will send a single pallet." },
  next: { agree: 0, against: 0, finding: "Two forecasts say yes and three say no, and none of them shows its working." },
  a: { agree: 14, against: 3 },
  b: { agree: 5, against: 0 },
  c: { agree: 0, against: 0 },
  d: { agree: 7, against: 1 },
};
const finished = QUESTIONS.map((q) => ({ ...q, ...FOUND[q.id] }));

function Plan({ start = "plan", list = QUESTIONS, ...props }: { start?: "plan" | "running"; list?: ResearchQuestion[] } & Pick<ResearchPlanProps, "words">) {
  const [questions, setQuestions] = useState(list);
  const [state, setState] = useState<"plan" | "running" | "done">(start);
  const timer = useRef(0);
  useEffect(() => {
    if (state !== "running") return;
    // a minute goes by in just under half a second
    let gone = 0;
    timer.current = window.setInterval(() => {
      gone += 0.14;
      setQuestions((all) => {
        let before = 0;
        return all.map((q) => {
          const progress = Math.min(1, Math.max(0, (gone - before) / q.minutes));
          before += q.minutes;
          const found = FOUND[q.id] ?? { agree: 0, against: 0 };
          return progress < 1 ? { ...q, progress } : { ...q, progress, ...found };
        });
      });
    }, 60);
    return () => clearInterval(timer.current);
  }, [state]);
  useEffect(() => {
    if (state === "running" && questions.every((q) => q.agree !== undefined)) setState("done");
  }, [state, questions]);
  return <ResearchPlan questions={questions} state={state} onChange={setQuestions} onStart={() => setState("running")} {...props} />;
}

const LONG: ResearchQuestion[] = [
    { id: "a", text: "What did each of the forty-one mills on the river Wharfe make between 1780 and 1914, who owned them, and which of their buildings can still be visited?", minutes: 14 },
    { id: "b", text: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch?", minutes: 1 },
    { id: "c", text: "Why?", minutes: 1 },
    { id: "d", text: "And after that?", minutes: 6 },
];
const ARABIC: ResearchQuestion[] = [
    { id: "a", text: "كم أصبح سعر الورق منذ 2024؟", minutes: 5 },
    { id: "b", text: "من يورّده في يوركشاير؟", minutes: 3 },
];
function State({ state }: { state: string }) {
  switch (state) {
    case "running":
      return <Plan start="running" />;
    case "done":
      return <ResearchPlan questions={finished} state="done" />;
    case "long":
      return <Plan list={LONG} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Plan list={ARABIC} words={{ title: "ما الذي سيبحث عنه", time: (n) => `${n} د`, sources: (n) => `نحو ${n} مصدرًا`, start: (n) => `ابحث، ${n} د`, add: "أضف سؤالًا" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Plan />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <State key={state} state={state} />
    </div>
  );
}

const SHARES = [
  [5, 3, 4],
  [2, 6, 4],
  [3, 2, 7],
];
/** Tile: the joins are pulled, and the minutes go from one question to another. */
function Tile({ run }: { run: number }) {
  const now = SHARES[run % SHARES.length]!;
  const total = 12;
  let from = 0;
  return (
    <div className="moon-research w-[256px] px-4 pt-3 pb-4">
      <p className="mb-2.5 text-[13px]/[18px] font-medium">12 min</p>
      <div className="moon-research-strip !mx-0">
        {now.map((m, i) => {
          const at = from;
          from += m;
          return (
            <div key={i} className="moon-research-piece" style={{ insetInlineStart: `${(at / total) * 100}%`, width: `${(m / total) * 100}%`, "--research-depth": `${8 + m * 4}%` } as React.CSSProperties}>
              <span>
                <b>{m}</b>
              </span>
            </div>
          );
        })}
        {[now[0]!, now[0]! + now[1]!].map((at, i) => (
          <div key={i} className="moon-research-join" style={{ insetInlineStart: `${(at / total) * 100}%` }} />
        ))}
      </div>
      <p className="mt-2.5 text-[13px]/[18px] text-muted-foreground">Price, suppliers, next year</p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
