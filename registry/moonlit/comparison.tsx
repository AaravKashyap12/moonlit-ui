"use client";

import { ArrowUpRight, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import "./moonlit.css";
import "./block.css";
import "./comparison.css";

/*
 * A comparison that can end with “buy theirs”.
 *
 * In every table of ticks the last column has no ticks, and it is always somebody else’s. This one begins with what we
 * are worse at. Press the things that matter to you, and each goes on the pile of whoever does it best; the tallest
 * pile is who you should buy from. If that isn’t us, it says so, and the button goes to them.
 */

export type ComparisonColumn = { id: string; name: string; /** What it costs, or one line about it. */ note?: string; href?: string };
export type ComparisonRow = {
  id: string;
  what: string;
  note?: string;
  /** What each of them does, in the order of the columns. */
  cells: string[];
  /** Who does it best, by place: 0 is you. More than one, if they are as good as each other. */
  best: number[];
};
export type ComparisonProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** You are the first of them. */
  columns?: ComparisonColumn[];
  rows?: ComparisonRow[];
  /** What matters to them, to begin with. */
  defaultMatters?: string[];
  onMattersChange?: (ids: string[]) => void;
  /** The day somebody last looked. */
  checked?: Date;
  /** Where to say that it’s wrong. */
  wrong?: { label: string; href: string };
  locale?: string;
};

const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const many = (n: number) => NUMBERS[n] ?? String(n);

/** You and the others, and which of you they should choose. */
export function Comparison({ columns = COLUMNS, rows = ROWS, defaultMatters = [], onMattersChange, checked = new Date(2026, 11, 14), wrong = { label: "Tell us if it’s wrong", href: "#" }, locale = "en-GB", className, ...props }: ComparisonProps) {
  const [matters, setMatters] = useState(defaultMatters);
  const [us] = columns;
  const wins = (r: ComparisonRow) => r.best.includes(0);
  /* what you are worse at comes first, so that nobody has to go looking for it */
  const list = [...rows].sort((a, b) => Number(wins(a)) - Number(wins(b)));
  const chosen = list.filter((r) => matters.includes(r.id));
  const won = columns.map((_, i) => chosen.filter((r) => r.best.includes(i)));
  const most = Math.max(...won.map((w) => w.length));
  const ahead = columns.filter((_, i) => chosen.length > 0 && won[i].length === most);
  const lose = rows.filter((r) => !wins(r)).length;

  const toggle = (id: string) => {
    const next = matters.includes(id) ? matters.filter((m) => m !== id) : [...matters, id];
    setMatters(next);
    onMattersChange?.(next);
  };
  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const one = ahead.length === 1 ? ahead[0] : null;
  const title = !chosen.length ? `We’re worse at ${many(lose)} of these ${many(rows.length)}` : one ? (one === us ? "For you, it’s us" : `For you, it’s ${one.name}`) : `For you, ${names.format(ahead.map((c) => (c === us ? "we" : c.name)))} are as good as each other`;
  const text = !chosen.length ? "They come first. Press the ones that matter to you, and see who you should buy from." : one === us ? `We’re the best at ${won[0].length === chosen.length ? (chosen.length === 1 ? "what you chose" : "all of what you chose") : `${many(won[0].length)} of the ${many(chosen.length)} you chose`}.` : one ? `They’re the best at ${most === chosen.length ? (chosen.length === 1 ? "what you chose" : `all ${many(chosen.length)} you chose`) : `${many(most)} of the ${many(chosen.length)} you chose`}, and we are at ${many(won[0].length)}. Go with a light heart.` : "Choose one more thing, or choose by who you like.";

  return (
    <section data-slot="moon-comparison" aria-label={`${us.name} and the others`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel overflow-clip">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-3 pt-4 @[640px]:px-5 @[640px]:pt-5">
          <div role="status" className="min-w-0 flex-1 basis-[260px]">
            <h2 className="text-[clamp(23px,3.4cqw,31px)] leading-[1.14] font-[590] tracking-[-0.036em] text-balance">{title}</h2>
            <p className="mt-1.5 min-h-[42px] text-[14px]/[21px] text-pretty text-muted-foreground @[640px]:min-h-[21px]">{text}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {chosen.length > 0 && (
              <Button variant="ghost" register={false} className="h-10" onClick={() => (setMatters([]), onMattersChange?.([]))}>
                Begin again
              </Button>
            )}
            {one && one.href && (
              <a key={one.id} href={one.href} className={buttonVariants({ className: "moon-arrive h-auto min-h-10 max-w-full shrink py-2" })}>
                {one === us ? `Try ${us.name}` : `Go to ${one.name}`}
                {one !== us && <ArrowUpRight />}
              </a>
            )}
          </div>
        </div>

        <div role="table" aria-label={`${us.name} beside ${names.format(columns.slice(1).map((c) => c.name))}`} className="moon-better mt-3" style={{ "--cols": columns.length } as React.CSSProperties}>
          <div role="rowgroup">
            <div role="row" className="moon-better-row !items-end">
              <span role="columnheader" className="hidden px-5 pb-3 text-[12.5px]/[17px] text-muted-foreground @[640px]:block">
                What matters to you?
              </span>
              {columns.map((c, i) => (
                <span key={c.id} role="columnheader" className="min-w-0 ps-3 pe-1 pb-3 @[640px]:pe-3">
                  <span aria-hidden className="moon-better-stack" data-ahead={chosen.length && won[i].length === most ? "" : undefined} style={{ "--of": Math.max(7, chosen.length) } as React.CSSProperties}>
                    {won[i].map((r) => (
                      <i key={r.id} />
                    ))}
                  </span>
                  <span className="mt-2 block text-[14.5px]/[20px] font-[580] tracking-[-0.014em]">{c.name}</span>
                  {c.note && <span className="block text-[12.5px]/[17px] text-muted-foreground tabular-nums">{c.note}</span>}
                  {chosen.length > 0 && <span className="sr-only">, best at {won[i].length} of what you chose</span>}
                </span>
              ))}
            </div>
          </div>
          <div role="rowgroup">
            {list.map((r) => {
              const on = matters.includes(r.id);
              return (
                <div key={r.id} role="row" className="moon-better-row" data-on={on ? "" : undefined}>
                  <span role="rowheader" className="min-w-0">
                    <button type="button" aria-pressed={on} className="flex min-h-11 w-full items-start gap-3 px-3 pt-3 pb-1.5 text-start outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @[640px]:px-5 @[640px]:py-3" onClick={() => toggle(r.id)}>
                      <span aria-hidden className="moon-better-want mt-px">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14px]/[20px] font-[550]">{r.what}</span>
                        {r.note && <span className="block text-[12.5px]/[17px] text-pretty text-muted-foreground">{r.note}</span>}
                      </span>
                    </button>
                  </span>
                  {r.cells.map((c, i) => (
                    <span key={i} role="cell" className="moon-better-cell" data-best={r.best.includes(i) ? "" : undefined}>
                      {c}
                      {r.best.includes(i) && <span className="sr-only">, the best at this</span>}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <p className="px-3 py-3.5 text-[12.5px]/[18px] text-muted-foreground @[640px]:px-5">
          We looked at all of this on {checked.toLocaleDateString(locale, { day: "numeric", month: "long" })}.{" "}
          <a href={wrong.href} className="rounded-sm font-[540] text-foreground underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {wrong.label}
          </a>
        </p>
      </div>
    </section>
  );
}

/* ---- a sample: three programs for keeping notes, and none of them exists ---- */
const COLUMNS: ComparisonColumn[] = [
  { id: "us", name: "Fieldnotes", note: "£8 a month", href: "#" },
  { id: "tally", name: "Tallywick", note: "£5 a month", href: "#" },
  { id: "barge", name: "Barge", note: "£14 a month", href: "#" },
];
const ROWS: ComparisonRow[] = [
  { id: "price", what: "What it costs", note: "For one person, paid by the month", cells: ["£8", "£5", "£14"], best: [1] },
  { id: "phone", what: "On a telephone", cells: ["You can read, and not much more", "All of it", "Most of it"], best: [1] },
  { id: "join", what: "Works with other things", cells: ["Eleven of them", "Forty", "Over two hundred"], best: [2] },
  { id: "tables", what: "Tables and sums", cells: ["Tables, but no sums", "Neither", "Both, and very well"], best: [2] },
  { id: "large", what: "More than a hundred people", cells: ["It gets slow", "It isn’t for that", "It’s made for that"], best: [2] },
  { id: "fast", what: "How long it takes to open", note: "On an old laptop, with a thousand notes", cells: ["Under a second", "Two seconds", "Nine seconds"], best: [0] },
  { id: "off", what: "Without a connection", cells: ["Everything", "Reading only", "Nothing"], best: [0] },
  { id: "leave", what: "Taking it all with you", cells: ["One press, plain files", "One press, plain files", "Ask, and wait two days"], best: [0, 1] },
  { id: "find", what: "Finding something again", cells: ["As you type, in all of it", "In the titles", "In all of it, slowly"], best: [0] },
  { id: "help", what: "Somebody to ask", cells: ["A person, within the hour", "A forum", "A person, if you pay £40"], best: [0] },
];
