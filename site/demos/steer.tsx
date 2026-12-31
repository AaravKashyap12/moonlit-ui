"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { Steer, type SteerNote, type SteerStep } from "@/registry/moonlit/steer";
import type { Demo } from "./types";
import { part } from "@/site/parts/steer";

const STEPS: SteerStep[] = [
  { id: "read", label: "Read 12 invoices", state: "done" },
  { id: "check", label: "Check them against the bank", state: "working" },
  { id: "write", label: "Write to whoever is late", state: "next" },
  { id: "send", label: "Send the three emails", state: "next" },
  { id: "file", label: "File the copies", state: "next" },
];

/** What a note does here. Anything about sending or drafting takes the sending out; anything else is one more thing to do. */
function take(steps: SteerStep[], note: SteerNote): { steps: SteerStep[]; reply: string } {
  const send = steps.findIndex((s) => s.id === "send" && s.state === "next");
  if (send >= 0 && /send|draft|wait|check with me|don.t|stop/i.test(note.text)) {
    const next = [...steps];
    next[send] = { ...next[send]!, state: "dropped" };
    next.splice(send + 1, 0, { id: `for-${note.id}`, label: "Leave the drafts for you to send", state: "next", added: true });
    return { steps: next, reply: "It won’t send anything" };
  }
  const at = steps.findIndex((s) => s.state === "next");
  const extra: SteerStep = { id: `for-${note.id}`, label: `See to “${note.text.length > 46 ? `${note.text.slice(0, 44).trimEnd()}…` : note.text}”`, state: "next", added: true };
  return { steps: at < 0 ? [...steps, extra] : [...steps.slice(0, at), extra, ...steps.slice(at)], reply: "One step added" };
}

function Work({ start = STEPS, said = [], still, text }: { start?: SteerStep[]; said?: SteerNote[]; still?: boolean; text?: string }) {
  const [work, setWork] = useState({ steps: start, notes: said });
  const n = useRef(0);
  const { steps, notes } = work;
  const busy = steps.some((s) => s.state === "working") || steps.some((s) => s.state === "next");
  useEffect(() => {
    if (still || !busy) return;
    const t = window.setInterval(() => {
      setWork(({ steps, notes }) => {
        const working = steps.findIndex((s) => s.state === "working");
        const done = steps.map((s, i): SteerStep => (i === working ? { ...s, state: "done" } : s));
        // it's between two steps: whatever was put here is read before the next begins
        const heard = notes.find((x) => !x.read && done.find((s) => s.id === x.after)?.state === "done");
        const { steps: planned, reply } = heard ? take(done, heard) : { steps: done, reply: "" };
        const next = planned.findIndex((s) => s.state === "next");
        return { steps: planned.map((s, i): SteerStep => (i === next ? { ...s, state: "working" } : s)), notes: notes.map((x) => (x === heard ? { ...x, read: true, reply } : x)) };
      });
    }, 5200);
    return () => clearInterval(t);
  }, [still, busy]);
  return (
    <Steer
      steps={steps}
      notes={notes}
      defaultText={text}
      onSay={(text, after) => {
        const note: SteerNote = { id: `${++n.current}`, text, after };
        setWork(({ steps, notes }) => {
          // put before the step in hand: it stops and reads it now
          const stop = after === null || steps.find((s) => s.id === after)?.state === "done";
          if (!stop) return { steps, notes: [...notes, note] };
          const { steps: planned, reply } = take(steps, note);
          return { steps: planned, notes: [...notes, { ...note, read: true, reply }] };
        });
      }}
      onTakeBack={(id) => setWork((w) => ({ ...w, notes: w.notes.filter((x) => x.id !== id) }))}
    />
  );
}

const SAID: SteerNote = { id: "said", text: "Don’t send anything. I’d like to read them first.", after: "write" };
/** The words are said and taken back here; the work itself stands still. */
function Arabic() {
  const [notes, setNotes] = useState<SteerNote[]>([{ id: "n", text: "لا ترسل شيئًا قبل أن أقرأه.", after: "c" }]);
  const n = useRef(0);
  return (
    <Steer
      onSay={(text, after) => setNotes((all) => [...all, { id: `${++n.current}`, text, after }])}
      onTakeBack={(id) => setNotes((all) => all.filter((x) => x.id !== id))}
      steps={[
        { id: "a", label: "قرأ 12 فاتورة", state: "done" },
        { id: "b", label: "يقارنها بحساب البنك", state: "working" },
        { id: "c", label: "يكتب إلى المتأخرين", state: "next" },
      ]}
      notes={notes}
      words={{ title: "يعمل الآن", placeholder: "قل شيئًا وهو يعمل", after: (l) => `يقرأ هذا بعد «${l}»`, waiting: "لم يُقرأ بعد", back: "اسحبه" }}
    />
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "waiting":
      return <Work still said={[SAID]} />;
    case "read":
      return (
        <Work
          still
          start={[
            { id: "read", label: "Read 12 invoices", state: "done" },
            { id: "check", label: "Check them against the bank", state: "done" },
            { id: "write", label: "Write to whoever is late", state: "done" },
            { id: "send", label: "Send the three emails", state: "dropped" },
            { id: "keep", label: "Leave the drafts for you to send", state: "working", added: true },
            { id: "file", label: "File the copies", state: "next" },
          ]}
          said={[{ ...SAID, read: true, reply: "It won’t send anything" }]}
        />
      );
    case "long":
      return (
        <Work
          still
          text="And when you get to the clause about late payment, use the wording from the 2024 agreement rather than this year’s, because Halden’s solicitors have already agreed to it."
          start={[
            { id: "a", label: "Read every framework agreement signed between 2019 and 2024, with the letters that went with them", state: "working" },
            { id: "b", label: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch", state: "next" },
            ...Array.from({ length: 5 }, (_, i): SteerStep => ({ id: `${i}`, label: `Rewrite clause ${i + 1}, and every place in the other documents that refers to it`, state: "next" })),
          ]}
          said={[{ id: "x", text: "Leave clause three as it is.", after: "1" }]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Arabic />
          </div>
        </DirectionProvider>
      );
    default:
      return <Work />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: the slip goes from one place in the list to another. */
function Tile({ run }: { run: number }) {
  const [low, setLow] = useState(false);
  useEffect(() => {
    if (run) setLow((l) => !l);
  }, [run]);
  const row = (y: number, label: string, working = false) => (
    <div className="moon-steer-step absolute inset-x-0 transition-transform duration-500 ease-(--moon-ease-quiet)" data-state={working ? "working" : "next"} style={{ transform: `translateY(${y}px)` }}>
      <span className="moon-steer-mark">
        <i />
      </span>
      <span className="moon-steer-label">{label}</span>
    </div>
  );
  return (
    <div className="moon-steer !h-[156px] w-[256px]">
      <div className="relative">
        {row(0, "Check the bank", true)}
        {row(low ? 32 : 80, "Write to whoever is late")}
        <div className="moon-steer-slip absolute inset-x-0 !m-0 px-3 py-2 !shadow-[0_0_0_1.5px_var(--moon-brand)] transition-transform duration-500 ease-(--moon-ease-quiet)" style={{ transform: `translateY(${low ? 70 : 36}px)` }}>
          Don’t send it yet
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
