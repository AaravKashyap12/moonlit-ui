"use client";

import { useEffect, useState } from "react";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/registry/moonlit/accordion";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/accordion";

/** The question, the answer at a glance, and the rest of it. */
const faqs: [q: string, glance: string, a: string][] = [
  ["When does a reminder go out?", "Day 3 and day 10 after the due date.", "It’s sent at 09:00 in your client’s time zone, and stops as soon as they pay. You can change both days in Settings."],
  ["Can a client pay in part?", "Yes, in as many parts as they like.", "Each payment is recorded against the invoice, and the open balance and the next reminder update on their own."],
  ["What does voiding do?", "It keeps its number and stops the reminders.", "The PDF your client already has is marked Void as well. A void invoice stays in your records; it only leaves your totals."],
  ["Who can see my prices?", "Only the people you send an invoice to.", "Your team sees them too, unless you turn that off for a role. Links to an invoice end 30 days after it’s paid."],
];

function Proof({ state }: { state: string }) {
  const flush = state === "flush";
  return (
    <div className={cn("mx-auto w-full max-w-[640px]", flush && "rounded-[14px] bg-card px-5 pt-4 shadow-(--moon-elevation-sheet)")}>
      <p className={cn("text-foreground", flush ? "mb-3 text-[19px] leading-6 font-medium tracking-[-0.01em]" : "mb-3 text-sm font-medium")}>Billing questions</p>
      <Accordion
        variant={flush ? "flush" : "stack"}
        defaultValue={[faqs[1][0]]}
        // inside the card, the card's own edge closes the list
        className={cn(flush && "border-t-0 [&>[data-slot=moon-accordion-item]:last-child]:border-b-0")}
      >
        {faqs.map(([q, glance, a]) => (
          <AccordionItem key={q} value={q} glance={glance}>
            <AccordionTrigger>{q}</AccordionTrigger>
            <AccordionPanel>{a}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

const tileFaqs: [q: string, a: string][] = [
  ["Reminders", "On day 3, and again on day 10."],
  ["Part payments", "Each is logged on the invoice."],
  ["Voiding", "Stamped Void. The number is kept."],
];

/** Tile: the first sheet is open. It folds shut, and the next one opens under it. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState<string[]>([tileFaqs[0][0]]);
  useEffect(() => {
    if (!run) return;
    const t = [1, 2, 0].map((n, i) => setTimeout(() => setOpen([tileFaqs[n][0]]), 250 + i * 1200));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="h-[172px] w-[244px]">
      <Accordion value={open} onValueChange={(v) => setOpen(v as string[])}>
        {tileFaqs.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="py-2 text-[14px]">{q}</AccordionTrigger>
            <AccordionPanel className="-mt-0.5 pr-4 pb-2.5 text-[13px] leading-5">{a}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className={cn("mx-auto max-w-md divide-y divide-gray-200 dark:divide-gray-800", state !== "flush" && "rounded-lg border border-gray-200 dark:border-gray-800")}>
      {faqs.map(([q, glance, a], i) => (
        <div key={q} className="p-4">
          <div className="flex justify-between text-sm font-medium">
            {q} <span>{i === 1 ? "−" : "+"}</span>
          </div>
          {i === 1 && <p className="mt-2 text-sm text-gray-500">{glance} {a}</p>}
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
