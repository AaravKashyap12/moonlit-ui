"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { Thread, type ThreadItem } from "@/registry/moonlit/thread";
import type { Demo } from "./types";
import { part } from "@/site/parts/thread";

const TURNS: ThreadItem[] = [
  { id: "late", day: "Monday", time: "09:12", asked: "Which invoices are late?", short: "Two: 2039 and 2031", answer: "Two are past their date. Invoice 2039 to Halden Press, for £4,800, was due on 9 December. Invoice 2031 to Orchard Row, for £2,750, was due on 18 December.\n\nThree more fall due before the end of the week, and none of them has been questioned." },
  { id: "paid", day: "Monday", time: "09:14", asked: "Have Halden Press paid late before?", short: "Once, by six days, in March", answer: "Once in four years. Their March invoice was paid six days after it was due, and they wrote to say so beforehand.\n\nEvery other one was paid within the month, most of them early." },
  { id: "reminder", day: "Monday", time: "09:20", asked: "Write them a reminder, friendly, not a form letter", short: "Wrote the reminder. You sent it at 09:31", answer: "Here it is:\n\nHello Ines, I hope the spring list is selling. Invoice 2039 was due on the 9th and hasn’t reached us yet. Could you see where it’s got to? If something about it isn’t right, tell me and I’ll sort it out today.\n\nIt’s short on purpose. I left out the interest you could charge, since they’ve only been late once." },
  { id: "interest", day: "Monday", time: "09:26", asked: "What interest could we charge, if it came to that?", short: "8% over the base rate: about £1.58 a day", answer: "For a business that pays late you can charge 8% a year over the Bank of England’s base rate. On £4,800 that’s about £1.58 a day.\n\nThere’s also a fixed sum of £70 for a debt of this size. You don’t have to have put either in your terms." },
  { id: "terms", day: "Tuesday", time: "11:03", asked: "Do our terms say when the work is theirs?", short: "Yes: once it’s paid for, in clause 6", answer: "They do. Clause 6 says that everything you’ve made stays yours until the last invoice is paid, and that they can use it from the day it’s delivered.\n\nIt doesn’t say what happens if they pay for part of it. That would be worth adding." },
  { id: "clause", day: "Tuesday", time: "11:10", asked: "Add that then, in plain words", short: "Added a sentence to clause 6", answer: "I’ve added one sentence at the end of clause 6:\n\n“If only some of it has been paid for, only that part is yours.”\n\nThe rest of the clause is as it was. Contracts already signed aren’t changed by it." },
  { id: "paper", day: "Tuesday", time: "15:48", asked: "How much paper do we need for the kite catalogue?", short: "2,300 sheets, with 5% over", answer: "For 600 copies of 56 pages, eight pages to a sheet with both sides printed, it’s 2,190 sheets with what’s lost in setting up.\n\nI’d order 2,300. That’s 5% over, and what you had left from the last one." },
  { id: "quote", day: "Wednesday", time: "10:02", asked: "Get that priced on the uncoated stock", short: "£412 from the usual place, by Friday", answer: "The usual place has it at £412, here by Friday if it’s ordered before four today. The one you tried in the summer is £380, but can’t say when.\n\nI haven’t ordered either." },
  { id: "order", day: "Wednesday", time: "10:05", asked: "Order the first one", short: "Ordered, for Friday morning", answer: "It’s ordered: 2,300 sheets for £412, coming on Friday morning. The confirmation is in the kite catalogue folder.\n\nYou can still cancel it for nothing until two o’clock today." },
];
const LONG: ThreadItem[] = Array.from({ length: 60 }, (_, i) => ({
  id: `t${i}`,
  day: `Week ${Math.floor(i / 12) + 1}`,
  time: `${9 + (i % 9)}:${String((i * 7) % 60).padStart(2, "0")}`,
  asked: i % 7 === 3 ? "Can you go through everything we agreed at Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, and tell me which of it has been done, which hasn’t, and who said they would?" : `What about number ${i + 1}?`,
  short: `Number ${i + 1} is in hand`,
  answer: `Number ${i + 1} is in hand. It was looked at on ${1 + (i % 28)} December, and nothing in it has changed since.\n\nIf you’d like the whole of it, I can set it out.`,
}));

function State({ state }: { state: string }) {
  switch (state) {
    case "back":
      return <Thread turns={TURNS} defaultBack />;
    case "short":
      return <Thread turns={TURNS.slice(0, 1)} />;
    case "empty":
      return <Thread turns={[]} />;
    case "long":
      return <Thread turns={LONG} defaultBack />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Thread
              defaultBack
              words={{ back: "ابتعد", into: "عُد", search: "ابحث في المحادثة" }}
              turns={[
                { id: "a", day: "الاثنين", time: "09:12", asked: "أي الفواتير متأخرة؟", short: "اثنتان", answer: "اثنتان تجاوزتا موعدهما." },
                { id: "b", day: "الاثنين", time: "09:20", asked: "اكتب لهم تذكيرًا لطيفًا", short: "كُتب التذكير", answer: "ها هو التذكير." },
              ]}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Thread turns={TURNS} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: it stands back from three answers, and goes in at another. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!run) return;
    setAt(2);
    const t = [500, 1700].map((ms, i) => window.setTimeout(() => setAt(i ? 0 : null), ms));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const rows = [TURNS[0]!, TURNS[2]!, TURNS[8]!];
  return (
    <div className="h-[190px] w-[244px] overflow-hidden text-[13px]/[19px]">
      {rows.map((t, i) => (
        <div key={t.id} className="py-1.5">
          <div className="border-s-2 border-foreground ps-2.5 font-[560]">{t.asked}</div>
          {[t.short, String(t.answer).split("\n\n")[0]].map((text, k) => (
            <div key={k} className="grid ps-3 text-muted-foreground transition-[grid-template-rows,opacity] duration-[520ms] ease-(--moon-ease-quiet)" style={{ gridTemplateRows: (at === i) === !!k ? "1fr" : "0fr", opacity: (at === i) === !!k ? 1 : 0 }}>
              <div className="min-h-0 overflow-hidden">{text}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
