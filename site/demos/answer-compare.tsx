"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { AnswerCompare, type AnswerCompareProps, type ComparedAnswer } from "@/registry/moonlit/answer-compare";
import type { Demo } from "./types";
import { part } from "@/site/parts/answer-compare";

const QUICK: ComparedAnswer = {
  id: "quick",
  name: "Quick",
  text: "You can charge interest on a late invoice in the UK. The rate is 8% a year above the Bank of England base rate. It runs from the day after the invoice was due. You can also add a fixed sum of £40 for the trouble. Tell the client in writing before you add it.",
};
const CAREFUL: ComparedAnswer = {
  id: "careful",
  name: "Careful",
  text: "You can charge interest on a late invoice in the UK, unless your contract sets its own rate. The rate is 8% a year above the Bank of England base rate. It runs from the day after the invoice was due. You can also add a fixed sum of £40, £70 or £100, depending on the size of the debt. For £4,800 it’s £70.",
};

function Both({ answers = [QUICK, CAREFUL], blind, words }: { answers?: [ComparedAnswer, ComparedAnswer] } & Pick<AnswerCompareProps, "blind" | "words">) {
  const [used, setUsed] = useState("");
  return (
    <>
      <AnswerCompare answers={answers} blind={blind} words={words} onUse={setUsed} />
      <p role="status" className="mt-4 min-h-[20px] px-4 text-[13.5px]/[20px] text-muted-foreground">
        {used}
      </p>
    </>
  );
}
function State({ state }: { state: string }) {
  switch (state) {
    case "named":
      return <Both blind={false} />;
    case "agree":
      return <AnswerCompare answers={[{ ...QUICK, text: "Invoice 2039 is late. It was due on 9 December." }, { ...CAREFUL, text: "Invoice 2039 is late. It was due on 9 December." }]} />;
    case "long":
      return (
        <Both
          answers={[
            { ...QUICK, text: "Every contract signed between 2019 and 2024 says that interest is charged on a late payment at eight per cent a year above the base rate, from the day after it was due until the day it is paid in full. Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch-is-the-one-that-does-not. Two of them were never signed." },
            { ...CAREFUL, text: "Every contract signed between 2019 and 2024 says that interest is charged on a late payment at four per cent a year above the base rate, from the day after it was due until the day it is paid in full, together with a fixed sum for the cost of recovering the debt. One was never signed." },
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Both
              answers={[
                { id: "a", name: "سريع", text: "يمكنك إضافة فائدة على الفاتورة المتأخرة. السعر 8% سنويًا فوق سعر البنك." },
                { id: "b", name: "متأنٍّ", text: "يمكنك إضافة فائدة على الفاتورة المتأخرة. السعر 4% سنويًا فوق سعر البنك." },
              ]}
              words={{ title: "أين يختلفان", hidden: ["الأول", "الثاني"], left: () => "بقي اختيار واحد", use: "استخدم هذا الجواب" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Both />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: one side is taken, then the other. */
function Tile({ run }: { run: number }) {
  const [pick, setPick] = useState<"a" | "b" | null>(null);
  useEffect(() => {
    if (run) setPick(run % 2 ? "b" : "a");
  }, [run]);
  const side = (s: "a" | "b", before: string, words: string) => (
    <span role="presentation" className="block" {...{ "aria-checked": pick === s }}>
      <span className="relative block rounded-[10px] px-3 py-2 shadow-[inset_0_0_0_1px_var(--moon-border-strong)] transition-[box-shadow,color] duration-300" style={pick === s ? { boxShadow: "inset 0 0 0 1.5px var(--moon-brand)" } : pick ? { color: "var(--muted-foreground)" } : undefined}>
        {before} <span className="rounded-[4px] bg-(--moon-brand-soft) text-(--moon-brand-text)">{words}</span>
      </span>
    </span>
  );
  return (
    <div className="moon-versus w-[256px] !p-3 !text-[13px]/[19px]">
      <p className="px-1 pb-2 text-muted-foreground">Interest is 8% a year.</p>
      <div className="grid grid-cols-2 gap-1.5">
        {side("a", "Add", "£40.")}
        {side("b", "Add", "£70.")}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
