"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { CreditCard, FileText, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { Answer, type AnswerPart, type AnswerProps } from "@/registry/moonlit/answer";
import type { WitnessSource } from "@/registry/moonlit/witness";
import type { Demo } from "./types";
import { useStream } from "./use-stream";
import { part } from "@/site/parts/answer";

const SOURCES: WitnessSource[] = [
  { id: "invoice", icon: <FileText />, title: "INV-2039", detail: "Northfield Studio, 25 Nov 2026", passage: "Spring list, 32 pages, two inks. 600 copies. £4,800.00 in all. Due 9 December 2026. Please quote the number when paying." },
  { id: "ledger", icon: <CreditCard />, title: "Payments", detail: "To 30 Dec 2026", passage: "Nine payments received in December. INV-2039, INV-2044 and INV-2047 have no payment against them. The last payment from Halden Press was on 14 August, for INV-1988." },
  { id: "calls", icon: <Phone />, title: "Call notes", detail: "4 Nov 2026", passage: "Rang Halden Press about the August invoice before it was settled. Ines said the invoices go to a shared inbox that nobody owns, and to ring instead. It was paid two days later." },
];
const REPLY: AnswerPart[] = [
  { text: "**Halden Press is the one to chase.** " },
  { text: "Their invoice for £4,800 was due on 9 December", cites: [{ source: "invoice", quote: "£4,800.00 in all. Due 9 December 2026." }] },
  { text: ", so it’s 21 days late. " },
  { text: "Nothing has been paid against it", cites: [{ source: "ledger", quote: "INV-2039, INV-2044 and INV-2047 have no payment against them." }] },
  { text: ", or against two smaller ones.\n\n## What to do\n\n1. " },
  { text: "Ring them rather than write. Their invoices go to a shared inbox that nobody owns.", cites: [{ source: "calls", quote: "the invoices go to a shared inbox that nobody owns, and to ring instead." }] },
  { text: "\n2. Send the other two a short reminder. They’re only a few days over.\n\n| Invoice | Client | Total | Late |\n| :-- | :-- | --: | --: |\n| INV-2039 | Halden Press | £4,800 | 21 days |\n| INV-2044 | Ferrow & Oakes | £2,135 | 5 days |\n| INV-2047 | Marlow Print | £1,250 | 2 days |\n\n" },
  { text: "Last time, a call got the money in two days.", cites: [{ source: "calls", quote: "It was paid two days later." }] },
  { text: " " },
  // the one that can't be shown: nothing in the call notes says it
  { text: "They have also agreed to pay a late fee.", cites: [{ source: "calls", quote: "Halden Press will pay the late fee of 8%." }] },
];
const CODE: AnswerPart[] = [
  { text: "Add a unique index, then let the insert *skip* what’s there:\n\n```sql\ncreate unique index payments_reference on payments (reference);\n\n-- a second notice for the same payment does nothing\ninsert into payments (reference, amount, paid_at)\nvalues ($1, $2, now())\non conflict (reference) do nothing;\n```\n\nThen call it from the hook:\n\n```ts\nexport async function onPayment({ reference, amount }: Notice) {\n  await db.query(insertPayment, [reference, amount]);\n  return new Response(`Kept ${reference}`, { status: 200 });\n}\n```\n\n| Table | Rows | Takes |\n| :-- | --: | --: |\n| payments | 48,210 | 0.3 s |\n| invoices | 9,114 | 0.1 s |\n\n> It locks the table while it builds, so pick a quiet hour." },
];
const LONG: AnswerPart[] = [
  { text: "The_longest_possible_reference_number_without_any_spaces_INV-2039-2044-2047-2051-2058-2063-2071 " },
  { text: "is still one claim and still has to wrap inside the column it was given, however narrow that is", cites: [{ source: "invoice", quote: "Please quote the number when paying." }] },
  { text: ".\n\n- First\n  - Inside the first, with a good many words in it so that it runs on to a second line\n    - And inside that\n- Second" },
];
const ARABIC: AnswerPart[] = [{ text: "**ابدأ بدار هالدن.** " }, { text: "كان موعد سداد الفاتورة في 9 ديسمبر", cites: [{ source: "a", quote: "تستحق في 9 ديسمبر" }] }, { text: "، أي أنها متأخرة 21 يومًا.\n\n1. اتصل بهم.\n2. ثم أرسل تذكيرًا." }];

function Written({ breaksAt, ...props }: { breaksAt?: number } & Partial<AnswerProps>) {
  const stream = useStream(REPLY, { breaksAt });
  return <Answer {...stream} sources={SOURCES} reason="The connection dropped. What it had written is kept, and it can go on from here." {...props} />;
}

function State({ state }: { state: string }) {
  switch (state) {
    case "done":
      return <Answer parts={REPLY} sources={SOURCES} />;
    case "inset":
      return (
        <div className="mx-auto max-w-[440px]">
          <Written layout="inset" />
        </div>
      );
    case "failed":
      return (
        <div className="mx-auto max-w-[520px]">
          <Written layout="inset" breaksAt={52} />
        </div>
      );
    case "stopped":
      return (
        <div className="mx-auto max-w-[520px]">
          <Answer parts={REPLY.slice(0, 3)} sources={SOURCES} layout="inset" state="stopped" onCarryOn={() => {}} />
        </div>
      );
    case "code":
      return (
        <div className="mx-auto max-w-[600px]">
          <Answer parts={CODE} />
        </div>
      );
    case "unsourced":
      return (
        <div className="mx-auto max-w-[520px]">
          <Answer parts={[{ text: "The studio is twelve years old, and " }, { text: "it has never missed a delivery", cites: [] }, { text: "." }]} sources={SOURCES} layout="inset" />
        </div>
      );
    case "long":
      return <Answer parts={LONG} sources={SOURCES} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" className="mx-auto max-w-[520px]">
            <Answer parts={ARABIC} layout="inset" sources={[{ id: "a", title: "فاتورة 2039", passage: "المجموع 4,800. تستحق في 9 ديسمبر 2026." }]} words={{ checked: (n, of) => `وُجد ${n} من ${of}` }} />
          </div>
        </DirectionProvider>
      );
    default:
      return (
        <>
          <p className="ms-auto mb-6 w-fit max-w-[80%] rounded-[14px] rounded-ee-[4px] bg-muted px-3.5 py-2 text-[14.5px]/[21px]">Which invoices are late, and what should I do?</p>
          <Written />
        </>
      );
  }
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[760px]">
      <State key={state} state={state} />
    </div>
  );
}

const SMALL: AnswerPart[] = [{ text: "Halden Press is late. " }, { text: "It was due on 9 December.", cites: [{ source: "invoice", quote: "Due 9 December 2026." }] }, { text: " " }, { text: "They agreed to a fee.", cites: [{ source: "calls", quote: "a late fee" }] }];
function Writing() {
  const { parts, state } = useStream(SMALL, { delay: 46, wait: 120 });
  return <Answer parts={parts} state={state} sources={SOURCES} layout="inset" />;
}
/** Tile: the reply is written again, and its marks come up one by one. */
function Tile({ run }: { run: number }) {
  const [playing, setPlaying] = useState(0);
  useEffect(() => setPlaying(run), [run]);
  return <div className="h-[132px] w-[250px] overflow-clip [&_.moon-witness-margin]:hidden">{playing ? <Writing key={playing} /> : <Answer parts={SMALL} sources={SOURCES} layout="inset" />}</div>;
}

export const demo: Demo = { part, Proof, Tile };
