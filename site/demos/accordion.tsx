"use client";

import { useEffect, useState } from "react";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/registry/moonlit/accordion";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/accordion";

const faqs: [q: string, a: string][] = [
  ["When does a reminder go out?", "On day 3 and day 10 after the due date, at 09:00 in your client’s time zone. You can change both days in Settings."],
  ["Can a client pay in part?", "Yes. Each payment is recorded against the invoice, and the open balance and the next reminder update on their own."],
  ["What happens when I void an invoice?", "It keeps its number and is stamped Void. Reminders stop, and the PDF your client already has shows the same stamp."],
  ["Which currencies can I invoice in?", "Any of the 36 currencies Stripe settles. Totals in reports are converted at the rate on the day of payment."],
];

function Proof({ state }: { state: string }) {
  const flush = state === "flush";
  return (
    <div className={cn("mx-auto w-full max-w-[460px]", flush && "rounded-xl bg-card px-5 pt-4 shadow-[inset_0_0_0_1px_var(--border)]")}>
      <p className={cn("text-foreground", flush ? "mb-3 text-[20px] leading-7 font-medium tracking-[-0.015em]" : "mb-3 text-sm font-medium")}>Billing questions</p>
      <Accordion
        variant={flush ? "flush" : "stack"}
        defaultValue={[faqs[1][0]]}
        // inside the card, the card's own edge closes the list
        className={cn(flush && "border-t-0 [&>[data-slot=moon-accordion-item]:last-child]:border-b-0")}
      >
        {faqs.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger>{q}</AccordionTrigger>
            <AccordionPanel>{a}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

const tileFaqs: [q: string, a: string][] = [
  ["Reminders", "Day 3 and day 10."],
  ["Part payments", "Logged against the invoice."],
  ["Voiding", "Stamped Void, number kept."],
];

/** Tile: the middle sheet lifts off the stack and its fold mark folds flat, then it settles back. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState<string[]>([]);
  useEffect(() => {
    if (!run) return;
    setOpen([tileFaqs[1][0]]);
    const t = setTimeout(() => setOpen([]), 1700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <Accordion value={open} onValueChange={(v) => setOpen(v as string[])} className="w-56">
      {tileFaqs.map(([q, a]) => (
        <AccordionItem key={q} value={q}>
          <AccordionTrigger className="py-1.5 text-[13px]">{q}</AccordionTrigger>
          <AccordionPanel className="-mt-0.5 pr-4 pb-2 text-[12.5px] leading-5">{a}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className={cn("mx-auto max-w-md divide-y divide-gray-200 dark:divide-gray-800", state !== "flush" && "rounded-lg border border-gray-200 dark:border-gray-800")}>
      {faqs.map(([q, a], i) => (
        <div key={q} className="p-4">
          <div className="flex justify-between text-sm font-medium">
            {q} <span>{i === 1 ? "−" : "+"}</span>
          </div>
          {i === 1 && <p className="mt-2 text-sm text-gray-500">{a}</p>}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
