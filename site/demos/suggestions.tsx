"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Languages, Phone, Receipt } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Suggestions, type Suggestion, type SuggestionChoice } from "@/registry/moonlit/suggestions";
import type { Demo } from "./types";
import { part } from "@/site/parts/suggestions";

/* One letter, written every way it might be asked for, so that it can answer while a suggestion is being pulled. */
const FIRST = "Hello Ines,\n\nI hope the spring list is going well. I’m writing about invoice 2039, for £4,800, which was due on 9 December and hasn’t reached us yet. Could you let me know when we might expect it? If something about it is wrong, tell me and I’ll put it right the same day.\n\nThank you,\nNorthfield Studio";
const LETTERS: Record<string, string[]> = {
  shorter: [
    "Hello Ines,\n\nInvoice 2039, for £4,800, was due on 9 December and hasn’t reached us yet. Could you let me know when we might expect it? If something is wrong with it, I’ll put it right the same day.\n\nThank you,\nNorthfield Studio",
    "Hello Ines,\n\nInvoice 2039 for £4,800 was due on 9 December. When might we expect it?\n\nThank you,\nNorthfield Studio",
    "Ines, when will invoice 2039 (£4,800, due 9 December) be paid?",
  ],
  firmer: [
    "Hello Ines,\n\nInvoice 2039, for £4,800, was due on 9 December and is now 21 days late. Please tell me this week when it will be paid. If something about it is wrong, tell me and I’ll put it right the same day.\n\nThank you,\nNorthfield Studio",
    "Hello Ines,\n\nInvoice 2039, for £4,800, is 21 days late. I need a date for payment by Friday. After that we’ll add the interest our contract allows, which is 8% a year above the base rate.\n\nNorthfield Studio",
    "Ines,\n\nInvoice 2039, for £4,800, is 21 days late. Unless it is paid by Friday 2 January we will stop work on the spring list, add interest from 9 December, and pass the debt to our solicitor.\n\nNorthfield Studio",
  ],
};
const ITEMS: Suggestion[] = [
  { id: "shorter", label: "Shorter", steps: ["A little shorter", "Half as long", "One sentence"] },
  { id: "firmer", label: "Firmer", steps: ["A little firmer", "Give a deadline", "A last warning"] },
  { id: "phone", label: "Add my phone number", icon: <Phone /> },
];

function Letter() {
  const [text, setText] = useState(FIRST);
  const [trial, setTrial] = useState<string | null>(null);
  const [asked, setAsked] = useState("");
  const of = (c: SuggestionChoice) => (c.step === null ? text.replace(/(Northfield Studio)$/, "$1\n020 7946 0182") : LETTERS[c.id]![c.step]!);
  const shown = trial ?? text;
  return (
    <div>
      {/* it keeps the room its longest version needs, so the row under it stays in the hand */}
      <div className="grid rounded-[16px] bg-card px-5 py-4 text-[14.5px]/[23px] shadow-(--moon-elevation-sheet) *:[grid-area:1/1]">
        <p aria-hidden className="invisible whitespace-pre-wrap">{`${FIRST}\n`}</p>
        <p key={shown} className="animate-[moon-suggest-turn_400ms_var(--moon-ease-quiet)] whitespace-pre-wrap motion-reduce:animate-none">
          {shown}
        </p>
      </div>
      <div className="mt-3">
        <Suggestions
          items={ITEMS}
          onPreview={(c) => setTrial(c && of(c))}
          onPick={(c) => {
            setText(of(c));
            setTrial(null);
            setAsked(c.text);
          }}
        />
      </div>
      <p aria-live="polite" className="mt-3 min-h-[18px] text-[12.5px]/[18px] text-muted-foreground">
        {asked ? (
          <>
            Asked for: {asked}.{" "}
            <button type="button" className="underline underline-offset-[3px]" onClick={() => (setText(FIRST), setAsked(""))}>
              Put it back
            </button>
          </>
        ) : (
          "Pull “Shorter” to the right."
        )}
      </p>
    </div>
  );
}

function Picking({ items, ask }: { items: Suggestion[]; ask: string }) {
  const [asked, setAsked] = useState("");
  return (
    <div>
      <p className="mb-3 text-[20px]/[28px] font-medium tracking-[-0.015em]">{ask}</p>
      <Suggestions items={items} onPick={(c) => setAsked(c.text)} />
      <p aria-live="polite" className="mt-3 min-h-[18px] text-[12.5px]/[18px] text-muted-foreground">
        {asked && `Asked: ${asked}`}
      </p>
    </div>
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "start":
      return (
        <Picking
          ask="What shall we do first?"
          items={[
            { id: "late", label: "Who owes us money?", icon: <Receipt />, steps: ["Who owes us money?", "Who owes us money, and for how long?", "Who owes us money, and write to each of them"] },
            { id: "week", label: "Plan my week", steps: ["Plan my day", "Plan my week", "Plan my month"] },
            { id: "translate", label: "Translate a letter", icon: <Languages /> },
          ]}
        />
      );
    case "long":
      return (
        <Picking
          ask="Where next?"
          items={[
            { id: "a", label: "Explain what happens when an invoice is disputed after the date it was due", steps: ["Explain what happens when an invoice is disputed", "Explain it with an example for each of our three clients", "Explain it, and write to all three"] },
            { id: "b", label: "Shorter", steps: ["A little shorter", "Half as long"] },
            { id: "c", label: "No" },
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Picking ask="ماذا بعد؟" items={[{ id: "a", label: "أقصر", steps: ["أقصر قليلًا", "نصف الطول", "جملة واحدة"] }, { id: "b", label: "أضف رقم الهاتف", icon: <Phone /> }]} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Letter />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <State key={state} state={state} />
    </div>
  );
}

const PULLS = ["Shorter", "A little shorter", "Half as long", "One sentence"];
const SHORTER = ["Invoice 2039 for £4,800 was due on 9 December and hasn’t reached us. When might we expect it?", "Invoice 2039 was due on 9 December. When might we expect it?", "2039 was due on 9 December. When will you pay?", "When will you pay 2039?"];
/** Tile: one is pulled out a notch at a time, and the reply it is about grows shorter with it. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    if (!run) return;
    timers.current = [120, 620, 1120, 2500].map((ms, i) => window.setTimeout(() => setAt([1, 2, 3, 0][i]!), ms));
    return () => timers.current.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="grid h-[158px] w-[256px] content-center gap-3 text-[13px]/[19px]">
      <p className="flex h-[76px] items-end">
        <span key={at} className="moon-suggest-text rounded-[12px] bg-muted px-3 py-2 text-pretty">{SHORTER[at]}</span>
      </p>
      <span className="flex items-start gap-2">
        <span className="moon-suggest-place">
          <span className="moon-suggest-chip" data-pulled={at > 0 || undefined} style={{ minWidth: 96 + at * 22 }}>
            <span key={at} className="moon-suggest-text">
              {PULLS[at]}
            </span>
            <span className="moon-suggest-notches">
              {[5, 8.5, 12].map((h, i) => (
                <i key={h} data-on={i < at || undefined} style={{ height: h }} />
              ))}
            </span>
          </span>
        </span>
        <Suggestions items={[ITEMS[1]!]} onPick={() => {}} />
      </span>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
