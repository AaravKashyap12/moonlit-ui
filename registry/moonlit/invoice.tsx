"use client";

import { Check, MessageCircleQuestion, Printer } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CopyButton } from "./copy-button";
import { Textarea } from "./input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";
import "./moonlit.css";
import "./block.css";
import "./invoice.css";

/*
 * An invoice that explains itself.
 *
 * The first thing anybody does with a bill is look for the last one, to see why this is more. So the last one is
 * already here. The changes come first, each with its reason, and a line comes down through them from the old total
 * to the new. Something charged once is named as that, and the next bill is worked out without it.
 */

export type InvoiceLine = {
  id: string;
  name: string;
  /** What was counted: “15 people at £12”. */
  detail?: string;
  /** What it came to, before tax. Nothing, if it is gone. */
  now: number;
  /** What it came to last time. Leave it out if it wasn’t there. */
  was?: number;
  /** Why it changed. */
  why?: string;
  /** Charged this once, so it won’t be on the next. */
  once?: boolean;
};
export type InvoiceProps = Omit<React.ComponentProps<"section">, "children"> & {
  number?: string;
  from?: string[];
  to?: string[];
  date?: Date;
  due?: Date;
  lines?: InvoiceLine[];
  /** 0.2 is a fifth. */
  tax?: number;
  taxLabel?: string;
  /** What to call this bill and the last, such as “December” and “November”. Without the second, there was none. */
  period?: string;
  before?: string;
  next?: Date;
  /** Where to send the money, in as many parts as there are. */
  bank?: { label: string; value: string }[];
  /** When it was paid, if it has been. */
  paid?: Date;
  onPay?: () => unknown;
  /** Somebody has a question about one line. */
  onAsk?: (line: InvoiceLine, question: string) => unknown;
  /** The day it is. */
  now?: Date;
  currency?: string;
  locale?: string;
};

const round = (n: number) => Math.round(n * 100) / 100;
const morning = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** A bill, with what is different about it first. */
export function Invoice({
  number = "FN 2031",
  from = ["Fieldnotes Ltd", "1 Sample Street, Bristol"],
  to = ["Sample Company", "2 Sample Road, Leeds"],
  date = new Date(2026, 11, 31),
  due = new Date(2027, 0, 14),
  lines = LINES,
  tax = 0.2,
  taxLabel = "Tax, 20%",
  period = "December",
  before = "November",
  next = new Date(2027, 0, 31),
  bank = BANK,
  paid: paidProp,
  onPay,
  onAsk,
  now = new Date(2027, 0, 4),
  currency = "GBP",
  locale = "en-GB",
  className,
  ...props
}: InvoiceProps) {
  const id = useId();
  const [paidNow, setPaidNow] = useState<Date | null>(null);
  const [paying, setPaying] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [asked, setAsked] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const paid = paidProp ?? paidNow;

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const signed = (n: number) => `${n > 0 ? "+" : "−"}${money.format(Math.abs(n))}`;
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const full = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });

  const known = lines.some((l) => l.was !== undefined);
  const sum = (key: "now" | "was") => lines.reduce((n, l) => n + (l[key] ?? 0), 0);
  const [taxNow, taxWas] = [round(sum("now") * tax), round(sum("was") * tax)];
  const total = round(sum("now") + taxNow);
  const last = round(sum("was") + taxWas);
  const diff = round(total - last);
  const change = (l: InvoiceLine) => round(l.now - (l.was ?? 0));
  const rows = [...lines].sort((a, b) => Math.abs(change(b)) - Math.abs(change(a)));
  const all: InvoiceLine[] = tax ? [...rows, { id: "tax", name: taxLabel, now: taxNow, was: taxWas, why: known && taxNow !== taxWas ? "Because the rest did" : undefined }] : rows;

  /* where the line is as it comes down: it starts at the old total and ends at the new */
  let run = last;
  const steps = all.map((l) => {
    const step = { line: l, from: run, to: round(run + change(l)) };
    run = step.to;
    return step;
  });
  const ends = steps.flatMap((s) => [s.from, s.to]).concat(last, total);
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  const at = (n: number) => `${(high === low ? 0.3 : 0.02 + ((n - low) / (high - low)) * 0.66) * 100}%`;

  const once = lines.filter((l) => l.once && l.now);
  const after = round((sum("now") - once.reduce((n, l) => n + l.now, 0)) * (1 + tax));
  const left = Math.round((morning(due) - morning(now)) / 864e5);
  const soon = left > 1 ? `In ${left} days` : left === 1 ? "Tomorrow" : left === 0 ? "Today" : left === -1 ? "A day late" : `${-left} days late`;

  const pay = async () => {
    setPaying(true);
    setFailed(null);
    try {
      await (onPay ? onPay() : new Promise((r) => setTimeout(r, 900)));
      setPaidNow(now);
    } catch (e) {
      setFailed(e instanceof Error && e.message ? e.message : "That didn’t go through, and nothing was taken.");
    }
    setPaying(false);
  };

  const step = (i: number, s: (typeof steps)[number], loose = false) => (
    <span aria-hidden className="moon-invoice-step block" data-loose={loose ? "" : undefined} style={{ "--from": at(s.from), "--to": at(s.to), "--low": at(Math.min(s.from, s.to)), "--high": at(Math.max(s.from, s.to)), "--i": i } as React.CSSProperties}>
      {s.from !== s.to && (
        <>
          <span className="moon-invoice-bar" data-less={s.to < s.from ? "" : undefined} />
          <span className={cn("absolute top-1/2 -translate-y-1/2 ps-2 text-[12.5px] font-[560] whitespace-nowrap tabular-nums", s.to < s.from ? "text-(--moon-success)" : "text-(--moon-warning)")} style={{ insetInlineStart: at(Math.max(s.from, s.to)) }}>
            {signed(round(s.to - s.from))}
          </span>
        </>
      )}
    </span>
  );
  const end = (n: number, where: "first" | "last") => (
    <span aria-hidden className="moon-invoice-step block" data-first={where === "first" ? "" : undefined} data-last={where === "last" ? "" : undefined} style={{ "--from": at(n), "--to": at(n), "--low": at(n), "--high": at(n) } as React.CSSProperties}>
      <span className="moon-invoice-bar" data-total="" />
    </span>
  );

  return (
    <section data-slot="moon-invoice" aria-labelledby={`${id}-t`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[5px] @[860px]:grid-cols-[minmax(0,1fr)_292px]">
        <div className="moon-panel h-full px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-5">
          <div className="flex flex-wrap justify-between gap-x-8 gap-y-3 text-muted-foreground">
            <p>
              <span className="font-[560] text-foreground">Invoice {number}</span>
              <br />
              {full.format(date)}
            </p>
            {[from, to].map((who, i) => (
              <p key={i}>
                {who.map((x, k) => (
                  <span key={k} className={cn("block", !k && "font-[560] text-foreground")}>
                    {!k && <span className="font-[450] text-muted-foreground">{i ? "To " : "From "}</span>}
                    {x}
                  </span>
                ))}
              </p>
            ))}
          </div>
          <h2 id={`${id}-t`} className="mt-6 text-[clamp(23px,3.6cqw,34px)] leading-[1.14] font-[580] tracking-[-0.034em] text-balance">
            {!known ? `${money.format(total)} for ${period}` : diff === 0 ? `Exactly the same as ${before}` : `${money.format(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than ${before}`}
          </h2>

          <table className="mt-4 w-full table-fixed border-collapse text-start">
            <caption className="sr-only">
              What is on the invoice{known ? `, and what changed since ${before}` : ""}
            </caption>
            <colgroup>
              <col />
              {known && <col className="hidden w-[84px] @[560px]:table-column" />}
              <col className="w-[84px]" />
              {known && <col className="hidden w-[34%] @[720px]:table-column" />}
            </colgroup>
            <thead className="text-[12px]/[16px] text-(--moon-subtle-foreground)">
              <tr className="border-b border-border">
                <th scope="col" className="py-1.5 text-start font-[480]">
                  <span className="sr-only">What</span>
                </th>
                {known && (
                  <th scope="col" className="hidden py-1.5 text-end font-[480] @[560px]:table-cell">
                    {before}
                  </th>
                )}
                <th scope="col" className="py-1.5 text-end font-[480]">
                  {period}
                </th>
                {known && (
                  <th scope="col" className="hidden py-1.5 ps-7 text-start font-[480] @[720px]:table-cell">
                    What changed
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {known && (
                <tr className="hidden text-muted-foreground @[720px]:table-row">
                  <th scope="row" className="py-1.5 text-start font-[480]">
                    {before}’s bill
                  </th>
                  <td className="text-end tabular-nums">{money.format(last)}</td>
                  <td />
                  <td className="h-px p-0 ps-7">{end(last, "first")}</td>
                </tr>
              )}
              {steps.map((s, i) => {
                const l = s.line;
                const gone = known && l.now === 0 && !!l.was;
                const fresh = known && l.was === undefined;
                return (
                  <tr key={l.id} className="moon-invoice-row border-b border-border/70 align-top">
                    <th scope="row" className="py-2.5 pe-3 text-start font-[480]">
                      <span className="flex items-center gap-1">
                        <span className="text-[13.5px]/[20px]">
                          <span className={cn("font-[560]", gone && "text-muted-foreground line-through")}>{l.name}</span>
                          {l.detail && !gone && <span className="ms-1 text-[12.5px] text-muted-foreground"> {l.detail}</span>}
                        </span>
                        {l.id !== "tax" && (
                          <Popover
                            open={open === l.id}
                            onOpenChange={(o) => {
                              setOpen(o ? l.id : null);
                              setDraft(asked[l.id] ?? "");
                            }}
                          >
                            <PopoverTrigger render={<Button variant="ghost" size="icon-sm" register={false} aria-label={`Ask about ${l.name}`} className="moon-invoice-ask -my-1.5 size-7 text-muted-foreground" />}>
                              <MessageCircleQuestion />
                            </PopoverTrigger>
                            <PopoverContent align="start" className="w-[280px]">
                              <PopoverTitle className="text-[13.5px] font-[570]">Ask about {l.name}</PopoverTitle>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!draft.trim()) return;
                                  void onAsk?.(l, draft.trim());
                                  setAsked((a) => ({ ...a, [l.id]: draft.trim() }));
                                  setOpen(null);
                                }}
                              >
                                <Textarea aria-label="Your question" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Who are the three people?" className="mt-2.5 min-h-[76px] text-[13.5px]" />
                                <Button type="submit" size="sm" className="mt-2.5 w-full" disabled={!draft.trim()}>
                                  Send
                                </Button>
                              </form>
                            </PopoverContent>
                          </Popover>
                        )}
                      </span>
                      <span className="block text-[12.5px]/[18px] text-pretty text-muted-foreground">
                        {l.why}
                        {l.once && <>{l.why && ". "}Only this once</>}
                      </span>
                      {asked[l.id] && <span className="moon-arrive mt-1 block text-[12.5px]/[18px] text-(--moon-brand-text)">You asked: “{asked[l.id]}”</span>}
                      {known && s.from !== s.to && <span className="mt-1 block h-7 @[720px]:hidden">{step(i, s, true)}</span>}
                    </th>
                    {known && <td className="hidden py-2.5 text-end text-muted-foreground tabular-nums @[560px]:table-cell">{fresh ? "" : money.format(l.was!)}</td>}
                    <td className={cn("py-2.5 text-end tabular-nums", gone ? "text-muted-foreground" : "font-[540]")}>{gone ? "Gone" : money.format(l.now)}</td>
                    {known && (
                      <td className="hidden h-px p-0 ps-7 @[720px]:table-cell">
                        {step(i, s)}
                        <span className="sr-only">{s.from === s.to ? "The same" : signed(round(s.to - s.from))}</span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="py-3 text-start text-[14px]/[22px] font-[570]">
                  In all
                </th>
                {known && <td className="hidden text-end text-muted-foreground tabular-nums @[560px]:table-cell">{money.format(last)}</td>}
                <td className="text-end text-[14px]/[22px] font-[580] tabular-nums">{money.format(total)}</td>
                {known && <td className="hidden h-px p-0 ps-7 @[720px]:table-cell">{end(total, "last")}</td>}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid h-full grid-cols-[minmax(0,1fr)] gap-[5px] @[560px]:grid-cols-2 @[860px]:grid-cols-[minmax(0,1fr)] @[860px]:grid-rows-[auto_1fr]">
          <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-5 @[560px]:pt-5 @[560px]:pb-5">
            <p className={cn("flex items-center gap-1.5 font-[540]", paid ? "text-(--moon-success)" : left < 0 ? "text-(--moon-destructive-text)" : "text-muted-foreground")} role="status">
              {paid && <Check className="size-4" strokeWidth={2.4} aria-hidden />}
              {paid ? `Paid on ${day.format(paid)}` : `Due ${day.format(due)}. ${soon}`}
            </p>
            <p className="mt-1 text-[32px]/[38px] font-[580] tracking-[-0.04em] tabular-nums">{money.format(total)}</p>
            {!paid && (
              <Button className="mt-4 h-10 w-full" loading={paying} onClick={() => void pay()}>
                Pay by card
              </Button>
            )}
            {failed && (
              <p role="alert" className="mt-2.5 text-(--moon-destructive-text)">
                {failed}
              </p>
            )}
            <Button variant="secondary" register={false} className={cn("h-10 w-full", paid ? "mt-4" : "mt-2")} onClick={() => window.print()}>
              <Printer /> {paid ? "Print the receipt" : "Print it"}
            </Button>
            {!paid && bank.length > 0 && (
              <>
                <h3 className="mt-5 font-[560]">Or from your bank</h3>
                <dl className="mt-1.5">
                  {[...bank, { label: "Reference", value: number }].map((b) => (
                    <div key={b.label} className="flex min-h-9 items-center gap-2 border-b border-border/70 py-1 last:border-0">
                      <dt className="shrink-0 text-muted-foreground">{b.label}</dt>
                      <dd className="ms-auto flex min-w-0 items-center gap-2 text-end font-[520] tabular-nums">
                        <span className="min-w-0">{b.value}</span>
                        <CopyButton value={b.value} label={`Copy the ${b.label.toLowerCase()}`} className="-me-1.5 size-7" />
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
          {next && (
            <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-5">
              <h3 className="text-muted-foreground">The next one, on {day.format(next)}</h3>
              <p className="mt-0.5 text-[20px]/[27px] font-[570] tracking-[-0.026em] tabular-nums">
                {after === total ? "The same, " : "About "}
                {money.format(after)}
              </p>
              <p className="mt-1 text-pretty text-muted-foreground">{once.length ? `Without ${once.map((l) => l.name.toLowerCase()).join(" and ")}, if nothing else changes.` : "If nothing changes."}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample bill ---- */
const BANK = [
  { label: "Name", value: "Fieldnotes Ltd" },
  { label: "Sort code", value: "00-00-00" },
  { label: "Account", value: "12345678" },
];
const LINES: InvoiceLine[] = [
  { id: "people", name: "People", detail: "15 at £12", now: 180, was: 144, why: "Three joined, on the 3rd and the 9th" },
  { id: "storage", name: "Storage", detail: "460 GB at 10p", now: 46, was: 21, why: "The October films were put back" },
  { id: "move", name: "Moving your archive", now: 60, once: true },
  { id: "guests", name: "Guest links", now: 0, was: 18, why: "You turned them off on 2 December" },
  { id: "help", name: "Help within the hour", now: 40, was: 40 },
];
