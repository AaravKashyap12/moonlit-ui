"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { FillIn, type FillField, type FillInProps } from "@/registry/moonlit/fill-in";
import type { Demo } from "./types";
import { part } from "@/site/parts/fill-in";

/* The trap: two dates and two sums. It has taken the date of issue for the date it's due. */
const TEXT = `Northfield Studio
Invoice INV-2039

To: Halden Press, 4 Mill Lane, Leeds
Issued 25 November 2026
Payment is due by 9 December 2026

Spring list, 600 copies	£4,000.00
VAT at 20%	£800.00
Total to pay	£4,800.00

Our VAT number is GB 204 5519 38.
Please quote the number when paying.`;
const FIELDS: FillField[] = [
  { id: "number", label: "Number", value: "INV-2039", quote: "INV-2039" },
  { id: "client", label: "Client", value: "Halden Press", quote: "Halden Press," },
  { id: "due", label: "Due", value: "25 November 2026", quote: "25 November 2026", sure: 0.42 },
  { id: "total", label: "Total", value: "£4,800.00", quote: "£4,800.00" },
  { id: "order", label: "Order number" },
];
const LOOKED = FIELDS.map((f) => (f.id === "due" ? { ...f, value: "9 December 2026", quote: "9 December 2026", yours: true } : f.id === "order" ? { ...f, value: "None", yours: true } : f));

type InvoiceProps = { start?: FillField[]; field?: string; text?: string; title?: string; said?: string } & Pick<FillInProps, "words">;
function Invoice({ start = FIELDS, field, text = TEXT, title = "invoice-2039.pdf", said = "Used", words }: InvoiceProps) {
  const [fields, setFields] = useState(start);
  const [used, setUsed] = useState("");
  return (
    <>
      <FillIn title={title} text={text} fields={fields} onChange={(f) => (setFields(f), setUsed(""))} defaultField={field} onDone={(v) => setUsed(Object.values(v).join(", "))} words={words} />
      <p role="status" className="mt-3 min-h-[18px] px-3 text-[12.5px]/[18px] text-muted-foreground">
        {used && `${said}: ${used}`}
      </p>
    </>
  );
}
function State({ state }: { state: string }) {
  switch (state) {
    case "field":
      return <Invoice field="due" />;
    case "looked":
      return <Invoice start={LOOKED} />;
    case "long":
      return (
        <Invoice
          title="framework-agreement-2027-signed-and-countersigned-by-everybody-final-version-2.pdf"
          field="place"
          text={`${Array.from({ length: 9 }, (_, i) => `${i + 1}. It was agreed that every job from 1 January is covered by this agreement, and that no new orders can be opened for a team that hasn’t returned a signed copy.`).join("\n\n")}\n\nSigned at Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch on 30 December 2026.`}
          start={[
            { id: "place", label: "Where it was signed", value: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch", quote: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch", sure: 0.3 },
            { id: "date", label: "Date", value: "30 December 2026", quote: "30 December 2026" },
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Invoice
              title="فاتورة 2039"
              said="استُخدمت"
              text={"إلى: دار هالدن\nتستحق في 9 ديسمبر 2026\nالمجموع 4,800"}
              start={[
                { id: "a", label: "العميل", value: "دار هالدن", quote: "دار هالدن" },
                { id: "b", label: "تستحق", value: "9 ديسمبر", quote: "9 ديسمبر", sure: 0.4 },
              ]}
              field="a"
              words={{ done: "استخدمها", point: (l) => `أشر إلى: ${l}`, unsure: "هل هذا صحيح؟", right: "صحيح", check: () => "واحد للمراجعة" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Invoice />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: the right words are pointed at, and they're the answer. */
function Tile({ run }: { run: number }) {
  const [to, setTo] = useState(3);
  useEffect(() => {
    if (!run) return;
    setTo(0);
    const t = [350, 560, 770].map((ms, i) => window.setTimeout(() => setTo(i + 1), ms));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const date = ["9", "December", "2026"];
  return (
    <div className="moon-fill !block w-[256px]">
      <div className="moon-fill-paper !py-3 text-[13.5px]">
        <p>Issued 25 November</p>
        <p className="!justify-start !gap-x-1">
          <span>Due by</span>
          <span>
            {date.map((w, i) => (
              <span key={w}>
                <span data-word={i} data-lit={i < to || undefined}>
                  {w}
                </span>
                {i < 2 && <span data-lit={i + 1 < to || undefined}> </span>}
              </span>
            ))}
          </span>
        </p>
      </div>
      <div className="moon-fill-field !grid-cols-[34px_1fr] !py-1.5" data-yours={to === 3 || undefined}>
        <span className="text-[13px] text-muted-foreground">Due</span>
        <span className="flex h-[30px] items-center rounded-[8px] bg-card px-2.5 text-[13px] font-medium shadow-[0_0_0_1.5px_var(--moon-brand)]">{date.slice(0, to).join(" ")}</span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
