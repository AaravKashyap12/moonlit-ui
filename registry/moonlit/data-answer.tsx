"use client";

import { ChevronDown } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { sumRows, type LeftOut, type RowSum } from "./sum-rows";
import { Switch } from "./switch";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./data-answer.css";

/*
 * Data answer: a question put to your figures in words, and an answer you can
 * take apart.
 *
 * An answer like "£9,600" has things taken for granted in it: that drafts don't
 * count, that last year does. Here each of those is a switch, and what it left
 * out stays on the bars as an outline, so you see how much hangs on it before
 * you touch it. Press a bar, and the rows it's made of are there, adding up.
 */

export { sumRows, type LeftOut, type RowSum, type SumGroup, type SumRow } from "./sum-rows";
type Words = {
  chart: string;
  /** What was done to get there: "11 of 14 rows added". */
  did: (counted: number, of: number) => string;
  took: string;
  rows: (n: number, amount: string) => string;
  outBeside: (amount: string) => string;
  made: (key: string) => string;
  total: string;
  unusable: (n: number) => string;
  empty: string;
};
const WORDS: Words = {
  chart: "Press one to see what it’s made of",
  did: (n, of) => (n === of ? `All ${n} rows added` : `${n} of ${of} rows added`),
  took: "What it took for granted",
  rows: (n, amount) => `${n === 1 ? "1 row" : `${n} rows`}, ${amount}`,
  outBeside: (amount) => `${amount} left out`,
  made: (key) => `What ${key} is made of`,
  total: "Total",
  unusable: (n) => (n === 1 ? "1 row has no number in it, so it isn’t here." : `${n} rows have no number in them, so they aren’t here.`),
  empty: "There’s nothing to add up",
};

export type DataAnswerProps<T> = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  /** What they asked, in their words. */
  question: string;
  rows: T[];
  /** What it adds up by: a client, a month. */
  by: (row: T) => string;
  /** The number in a row. Nothing, if it has none. */
  value: (row: T) => number | null | undefined;
  /** What it took for granted. All of it is on to begin with. */
  leftOut?: LeftOut<T>[];
  defaultOn?: string[];
  onChange?: (on: string[]) => void;
  /** The answer in words, from the figures as they are now. */
  answer: (sum: RowSum<T>) => React.ReactNode;
  /** What a row says about itself, in the list a bar is made of. */
  row: (row: T) => React.ReactNode;
  format?: (n: number) => string;
  words?: Partial<Words>;
};
const plain = (n: number) => n.toLocaleString("en-GB");

/** An answer from rows of figures, with what it took for granted on switches. */
export function DataAnswer<T>({ question, rows, by, value, leftOut = [], defaultOn, onChange, answer, row, format = plain, words: wordsProp, className, ...props }: DataAnswerProps<T>) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [on, setOn] = useState(() => defaultOn ?? leftOut.map((l) => l.id));
  const [open, setOpen] = useState<string | null>(null);
  const sum = useMemo(() => sumRows(rows, by, value, leftOut.filter((l) => on.includes(l.id))), [rows, by, value, leftOut, on]);
  // to one scale whatever is switched on, so a bar only moves if its own sum does
  const most = Math.max(...sum.groups.map((g) => g.total + g.out), 1);
  const shown = sum.groups.find((g) => g.key === open);

  // bars that change places slide there
  const list = useRef<HTMLUListElement>(null);
  const tops = useRef(new Map<string, number>());
  const order = sum.groups.map((g) => g.key).join("\n");
  useLayoutEffect(() => {
    const now = new Map<string, number>();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const li of list.current?.children ?? []) {
      const [key, top] = [(li as HTMLElement).dataset.key!, (li as HTMLElement).offsetTop];
      const was = tops.current.get(key);
      if (was !== undefined && was !== top && !calm) li.animate([{ translate: `0 ${was - top}px` }, { translate: "0 0" }], { duration: 640, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
      now.set(key, top);
    }
    tops.current = now;
  }, [order]);

  return (
    <section aria-labelledby={`${uid}-q`} data-slot="moon-data-answer" className={cn("moon-data", className)} {...props}>
      <h3 id={`${uid}-q`} className="moon-data-question">
        {question}
      </h3>
      <p role="status" className="moon-data-says">
        {sum.groups.length ? answer(sum) : words.empty}
      </p>
      {sum.groups.length > 0 && (
        <ul ref={list} role="list" className="moon-data-bars">
          {sum.groups.map((g) => (
            <li key={g.key} data-key={g.key}>
              <button type="button" aria-expanded={open === g.key} aria-controls={open === g.key ? `${uid}-rows` : undefined} onClick={() => setOpen(open === g.key ? null : g.key)}>
                <span>{g.key}</span>
                <strong>{format(g.total)}</strong>
                <i aria-hidden style={{ "--data-counted": `${(Math.max(0, g.total) / most) * 100}%`, "--data-out": `${(Math.max(0, g.out) / most) * 100}%` } as React.CSSProperties}>
                  <i />
                  <i />
                </i>
                {g.out > 0 && <span className="sr-only">{`, ${words.outBeside(format(g.out))}`}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown ? (
        <div id={`${uid}-rows`} className="moon-data-rows" key={shown.key}>
          {/* a long list scrolls, so the keyboard has to be able to get to it */}
          <ul role="list" tabIndex={0} aria-label={words.made(shown.key)}>
            {shown.rows.map((r, i) => (
              <li key={i} data-out={r.out || undefined}>
                <span>{row(r.row)}</span>
                {r.out && <small>{leftOut.find((l) => l.id === r.out)?.label}</small>}
                <span>{r.out ? <s>{format(r.value)}</s> : format(r.value)}</span>
              </li>
            ))}
          </ul>
          <p>
            <span>{words.total}</span>
            <strong>{format(shown.total)}</strong>
          </p>
        </div>
      ) : null}
      {(leftOut.length > 0 || sum.unusable.length > 0) && (
        <details className="moon-data-took" open>
          <summary>
            {words.took}
            <span>{words.did(sum.count, rows.length)}</span>
            <ChevronDown aria-hidden />
          </summary>
          {leftOut.map((l) => {
            const hit = rows.filter((r) => l.rows(r) && typeof value(r) === "number");
            return (
              <label key={l.id}>
                <span>{l.label}</span>
                <small>{words.rows(hit.length, format(hit.reduce((n, r) => n + (value(r) ?? 0), 0)))}</small>
                <Switch
                  size="sm"
                  checked={on.includes(l.id)}
                  onCheckedChange={(v) => {
                    const next = v ? [...on, l.id] : on.filter((id) => id !== l.id);
                    setOn(next);
                    onChange?.(next);
                  }}
                />
              </label>
            );
          })}
          {sum.unusable.length > 0 && <p>{words.unusable(sum.unusable.length)}</p>}
        </details>
      )}
    </section>
  );
}
