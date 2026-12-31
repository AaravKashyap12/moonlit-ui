"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { Correction, type Corrected, type CorrectionSentence } from "@/registry/moonlit/correction";
import { wait } from "./agent";
import type { Demo } from "./types";
import { part } from "@/site/parts/correction";

/* It misread the date by ten days, and two sums rest on that. */
const late = (day: number) => 30 - day;
const interest = (days: number) => ((4800 * 0.08 * days) / 365).toFixed(2);
const answer = (day: number): CorrectionSentence[] => [
  { text: "Halden Press still owe £4,800 on invoice 2039." },
  { text: "It was due on 19 December." },
  { text: `That makes it ${late(day)} days late today.`, rests: [1] },
  { text: `At 8% a year the interest comes to £${interest(late(day))} so far.`, rests: [2] },
  { text: "Their last payment was on 14 August." },
];

function Owed() {
  const [sentences, setSentences] = useState(answer(19));
  return (
    <Correction
      sentences={sentences}
      onCorrect={() => {}}
      onRewrite={async (which, corrections: Corrected[]) => {
        await wait(1100);
        const day = Number(/\d+/.exec(corrections.find((c) => c.sentence === 1)?.right ?? "19")?.[0] ?? 19);
        // only what rested on it, worked out from what they wrote
        setSentences((now) => now.map((s, i) => (which.includes(i) ? answer(Math.min(30, Math.max(1, day)))[i]! : s)));
      }}
    />
  );
}
function State({ state }: { state: string }) {
  switch (state) {
    case "alone":
      return <Correction onCorrect={() => {}} sentences={[{ text: "Ines Marlow runs the accounts at Halden Press." }, { text: "She’s in the office from Monday to Thursday." }]} />;
    case "long":
      return (
        <Correction
          onCorrect={() => {}}
          onRewrite={() => wait(900)}
          sentences={Array.from({ length: 6 }, (_, i) => ({ text: i === 1 ? "It was signed at Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch on 30 December, by everybody who was there and by two people who weren’t." : `Clause ${i + 1} says that every job from 1 January is covered, and that no new orders can be opened for a team that hasn’t returned a signed copy.`, rests: i > 2 ? [1] : undefined }))}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Correction onCorrect={() => {}} onRewrite={() => wait(900)} sentences={[{ text: "تستحق الفاتورة في 19 ديسمبر." }, { text: "أي أنها متأخرة 11 يومًا.", rests: [0] }]} words={{ hint: "اشطب ما هو خطأ", right: "ما الصحيح؟", save: "صحّح", cancel: "اتركه", keep: "تذكّر هذا", instead: (w) => `بدلًا من «${w}»` }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Owed />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: a wrong date is struck out, the right one written, and what rested on it is marked. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(3);
  useEffect(() => {
    if (!run) return;
    setAt(0);
    const t = [450, 1000, 1500].map((ms, i) => window.setTimeout(() => setAt(i + 1), ms));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-correct w-[240px] !text-[15px]/[26px]">
      It was due on{" "}
      {at < 2 ? (
        <span className="moon-correct-text">
          <span data-word="0" data-struck={at === 1 || undefined}>
            19 December
          </span>
        </span>
      ) : (
        <span className="moon-correct-made">
          <del>19 December</del> <ins className="whitespace-nowrap">9 December</ins>
        </span>
      )}
      .{" "}
      <span className="moon-correct-sentence" data-rests={at > 2 || undefined}>
        That makes it 11 days late.
      </span>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
