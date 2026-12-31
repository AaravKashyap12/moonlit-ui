"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { Answer } from "@/registry/moonlit/answer";
import { Branches, type BranchVersion } from "@/registry/moonlit/branches";
import type { Demo } from "./types";
import { useStream } from "./use-stream";
import { part } from "@/site/parts/branches";

type Turn = BranchVersion & { answer: string };
const MONTH: Turn = { id: "month", text: "Which invoices are late this month?", answer: "**Three**, for £8,185 in all. Halden Press owes most of it: £4,800, now 21 days over." };
const YEAR: Turn = { id: "year", text: "Which invoices are late this year?", answer: "**Eleven were late at some point**, and eight of those have been paid. On average they came in 9 days over. Halden Press was late three times." };
const CLIENT: Turn = { id: "client", text: "Which invoices are late since we moved office?", answer: "**Five**, since 1 September. Two are paid. The other three are Halden Press, Ferrow & Oakes and Marlow Print." };

const New = ({ text }: { text: string }) => {
  const { parts, state } = useStream(ONCE(text), { wait: 500 });
  return <Answer parts={parts} state={state} />;
};
const made = new Map<string, { text: string }[]>();
/** The same reply each time it's looked at. */
const ONCE = (text: string) => made.get(text) ?? (made.set(text, [{ text: `This is where the answer to “${text}” is written. The one before is a press away, on the words you changed.` }]), made.get(text)!);

function Chat({ turns }: { turns: Turn[] }) {
  const [all, setAll] = useState(turns);
  const [active, setActive] = useState(turns.at(-1)!.id);
  const n = useRef(0);
  const now = all.find((t) => t.id === active)!;
  return (
    <Branches
      versions={all}
      active={active}
      onActiveChange={setActive}
      onEdit={(text) => {
        const id = `new-${++n.current}`;
        setAll((a) => [...a, { id, text, answer: "" }]);
        setActive(id);
      }}
    >
      {now.answer ? <Answer parts={[{ text: now.answer }]} /> : <New text={now.text} />}
    </Branches>
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "three":
      return <Chat turns={[MONTH, YEAR, CLIENT]} />;
    case "places":
      return (
        <Chat
          turns={[
            { id: "a", text: "Write a short reminder to Halden Press about invoice 2039", answer: "Hello Ines, invoice 2039 for £4,800 was due on 9 December. Could you tell me when it will be paid?" },
            { id: "b", text: "Write a firm reminder to Marlow Print about invoice 2039", answer: "Invoice 2039 isn’t Marlow Print’s: it was sent to Halden Press. Theirs is 2047, for £1,250. Shall I write about that one?" },
          ]}
        />
      );
    case "one":
      return <Chat turns={[MONTH]} />;
    case "apart":
      return <Chat turns={[MONTH, { id: "x", text: "Never mind that. What’s on tomorrow?", answer: "One call at ten, with Ferrow & Oakes, and the spring list goes to the printer by four." }]} />;
    case "long":
      return (
        <Chat
          turns={[
            { id: "a", text: "Go through every contract we signed between 2019 and 2024 and list the ones that let us charge interest on a late payment, with the page it’s on", answer: "Twelve do. All of them say 8% a year above the base rate, on page 3 or 4." },
            { id: "b", text: "Go through every contract we signed between 2019 and 2024 and list the ones that say nothing at all about what happens when a payment is late or an invoice is disputed, with the page it’s on", answer: "Two say nothing: Oakes (2019) and Marlow Print (2021). The law’s own rate applies to both." },
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Chat
              turns={[
                { id: "a", text: "ما الفواتير المتأخرة هذا الشهر؟", answer: "ثلاث فواتير." },
                { id: "b", text: "ما الفواتير المتأخرة هذه السنة؟", answer: "إحدى عشرة فاتورة، دُفعت منها ثمان." },
              ]}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Chat turns={[MONTH, YEAR]} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: the changed words are pressed, and the other answer is there. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (run) setAt((n) => 1 - n);
  }, [run]);
  const turns = [
    { id: "a", text: "What’s late this month?", answer: "Three invoices, for £8,185." },
    { id: "b", text: "What’s late this year?", answer: "Eleven, and eight are paid." },
  ];
  return (
    <div className="w-[256px]">
      <Branches versions={turns} active={turns[at]!.id}>
        <p>{turns[at]!.answer}</p>
      </Branches>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
