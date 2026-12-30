"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { BookOpen, FileText, Mail, Printer, Table2 } from "lucide-react";
import { useEffect, useState } from "react";
import { TaskQueue, type QueueTask } from "@/registry/moonlit/task-queue";
import type { Demo } from "./types";
import { part } from "@/site/parts/task-queue";

const NOW = Date.UTC(2026, 11, 30, 14, 0);
const min = (n: number) => NOW + n * 60_000;
const TASKS: QueueTask[] = [
  { id: "ledger", label: "Check December against the bank", minutes: 20, state: "working", progress: 0.4, icon: <Table2 /> },
  { id: "letters", label: "Write three reminders", minutes: 14, icon: <Mail /> },
  { id: "list", label: "Read the spring list for mistakes", minutes: 30, icon: <BookOpen /> },
  { id: "quote", label: "Work out a quote for Oakes", minutes: 9, icon: <FileText /> },
  { id: "paper", label: "Order paper for January", minutes: 6, icon: <Printer /> },
];

function Queue({ start = TASKS, back: at = min(45) }: { start?: QueueTask[]; back?: number }) {
  const [tasks, setTasks] = useState(start);
  const [back, setBack] = useState<number | undefined>(at || undefined);
  return <TaskQueue timeZone="UTC" now={NOW} tasks={tasks} back={back} onBackChange={setBack} onReorder={setTasks} onStop={(id) => setTasks((all) => all.filter((t) => t.id !== id))} />;
}

function State({ state }: { state: string }) {
  switch (state) {
    case "asking":
      return <Queue start={[{ ...TASKS[0]!, state: "asking", progress: 0.7 }, ...TASKS.slice(1)]} />;
    case "plain":
      return <Queue back={0} />;
    case "empty":
      return <Queue start={[]} />;
    case "long":
      return (
        <Queue
          back={min(120)}
          start={Array.from({ length: 11 }, (_, i): QueueTask => ({ id: `${i}`, label: i % 4 ? `Rewrite clause ${i + 1} of the framework agreement, and every place in the other documents that refers to it` : "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch", minutes: 12 + ((i * 7) % 20), state: i ? "waiting" : "working", progress: i ? 0 : 0.3 }))}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl">
            <TaskQueue
              timeZone="UTC"
              now={NOW}
              back={min(30)}
              onBackChange={() => {}}
              onReorder={() => {}}
              onStop={() => {}}
              tasks={[
                { id: "a", label: "مراجعة حساب ديسمبر", minutes: 20, state: "working", progress: 0.5 },
                { id: "b", label: "كتابة ثلاثة تذكيرات", minutes: 14 },
                { id: "c", label: "قراءة قائمة الربيع", minutes: 30 },
              ]}
              words={{ title: "أعمال لك", ready: (n, of) => `${n} من ${of} جاهزة عند عودتك`, back: "تعود", working: "يعمل عليها" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Queue />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

const SMALL: QueueTask[] = [
  { id: "a", label: "Check the bank", minutes: 14, state: "working", progress: 0.4 },
  { id: "b", label: "Read the list", minutes: 40 },
  { id: "c", label: "Order paper", minutes: 6 },
];
/** Tile: the short job goes over the line, and will be ready in time. */
function Tile({ run }: { run: number }) {
  const [swap, setSwap] = useState(false);
  useEffect(() => {
    if (run) setSwap((s) => !s);
  }, [run]);
  return (
    <div className="h-[172px] w-[262px]">
      <div className="w-[312px] origin-top-left scale-[0.84]">
        <TaskQueue timeZone="UTC" now={NOW} back={min(30)} tasks={swap ? [SMALL[0]!, SMALL[2]!, SMALL[1]!] : SMALL} words={{ title: "To do", ready: (n, of) => `${n} of ${of} in time` }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
