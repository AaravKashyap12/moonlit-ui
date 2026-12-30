"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { useWordRange, type WordRange } from "./use-word-range";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./fill-in.css";

/*
 * Fill in: a form filled in from a document, and put right by pointing.
 *
 * Every answer knows the words it came from. Go to a field and they light up in
 * the document. If they're the wrong ones, point at the right ones: draw across
 * them, and they're the answer. Nobody has to copy a number out by eye.
 *
 * What it wasn't sure of says so, and what it couldn't find is left empty. It
 * never fills a gap with something that sounds right.
 */

export type FillField = {
  id: string;
  label: string;
  value?: string;
  /** The words in the document it came from, exactly as they stand there. */
  quote?: string;
  /** How sure it is, 0 to 1. Under 0.6 it asks to be checked. */
  sure?: number;
  /** The person has pointed, typed or said it's right. */
  yours?: boolean;
  /** Turns words pointed at into a value: "9 Dec" into "2026-12-09". */
  read?: (words: string) => string;
};
type Words = { point: (label: string) => string; rest: string; unsure: string; missing: string; right: string; check: (n: number) => string; ready: string; done: string; document: string };
const WORDS: Words = {
  point: (label) => `Point at: ${label}`,
  rest: "Go to a field to see where it came from",
  unsure: "Not sure. Is it right?",
  missing: "Not found. Point at it, or type it",
  right: "It’s right",
  check: (n) => (n === 1 ? "One to look at" : `${n} to look at`),
  ready: "All looked at",
  done: "Use these",
  document: "The document. Arrow keys go from word to word, Enter uses them",
};

export type FillInProps = Omit<React.ComponentProps<"section">, "title" | "onChange" | "children"> & {
  /** The document's name. */
  title: string;
  /** Its words. Lines are kept, and what follows a tab stands at the far side, as a sum does. */
  text: string;
  fields: FillField[];
  onChange: (fields: FillField[]) => void;
  onDone?: (values: Record<string, string>) => void;
  defaultField?: string;
  words?: Partial<Words>;
};

const attention = (f: FillField) => !f.yours && (!f.value || (f.sure ?? 1) < 0.6);

/** A document beside the form it filled in. Point at words to make them the answer. */
export function FillIn({ title, text, fields, onChange, onDone, defaultField, words: wordsProp, className, ...props }: FillInProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [active, setActive] = useState<string | null>(defaultField ?? null);
  const paper = useRef<HTMLDivElement>(null);
  const field = fields.find((f) => f.id === active);
  const left = fields.filter(attention).length;

  /* every word, and where it stands in the text */
  const { lines, all } = useMemo(() => {
    const all: { from: number; to: number }[] = [];
    let at = 0;
    const lines = text.split("\n").map((line) => {
      const row = [...line.matchAll(/\S+/g)].map((m) => {
        all.push({ from: at + m.index, to: at + m.index + m[0].length });
        return { i: all.length - 1, text: m[0], cell: line.slice(0, m.index).split("\t").length - 1 };
      });
      at += line.length + 1;
      return row;
    });
    return { lines, all };
  }, [text]);
  const rangeOf = (quote?: string): WordRange | null => {
    const from = quote ? text.indexOf(quote) : -1;
    if (from < 0) return null;
    const to = from + quote!.length;
    const hit = all.map((w, i) => (w.to > from && w.from < to ? i : -1)).filter((i) => i >= 0);
    return hit.length ? [hit[0]!, hit.at(-1)!] : null;
  };
  const put = (id: string, change: Partial<FillField>) => onChange(fields.map((f) => (f.id === id ? { ...f, ...change } : f)));
  const taken = (f: FillField, [from, to]: WordRange) => {
    const quote = text.slice(all[from]!.from, all[to]!.to);
    // the stop after a sum isn't part of it
    const clean = quote.replace(/\s+/g, " ").replace(/[.,;:]$/, "");
    return { quote, value: f.read?.(clean) ?? clean };
  };
  const { range, caret, area } = useWordRange({
    count: all.length,
    enabled: !!field,
    onPick: (r) => field && put(field.id, { ...taken(field, r), yours: true }),
  });
  // a finger covers the words it's choosing, so the field shows them as they're drawn across
  const drawn = range && field ? taken(field, range).value : null;
  const lit = range ?? rangeOf(field?.quote);
  const others = fields.filter((f) => f.id !== active).map((f) => rangeOf(f.quote)).filter((r) => r !== null);
  const inside = (r: WordRange | null, i: number) => !!r && i >= r[0] && i <= r[1];

  // the words it's about are brought into sight, inside the paper only
  const first = caret ?? rangeOf(field?.quote)?.[0];
  useEffect(() => {
    const box = paper.current;
    const word = first === undefined ? null : box?.querySelector<HTMLElement>(`[data-word="${first}"]`);
    if (!box || !word) return;
    const top = word.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 12 || top > box.clientHeight - 40) box.scrollTo({ top: box.scrollTop + top - box.clientHeight / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [first, active]);

  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-fill" className={cn("moon-fill", className)} {...props}>
      <div className="moon-fill-document">
        <h3 id={`${uid}-title`}>{title}</h3>
        <div ref={paper} role="group" aria-label={words.document} dir="auto" data-pointing={field ? "" : undefined} className="moon-fill-paper" {...area}>
          {lines.map((row, l) => {
            const cells = [...new Set(row.map((w) => w.cell))].map((c) => row.filter((w) => w.cell === c));
            return (
              <p key={l}>
                {cells.map((cell, c) => (
                  <span key={c}>
                    {cell.map((w, k) => (
                      <span key={w.i}>
                        <span data-word={w.i} data-caret={caret === w.i || undefined} data-lit={inside(lit, w.i) || undefined} data-other={others.some((r) => inside(r, w.i)) || undefined}>
                          {w.text}
                        </span>
                        {k < cell.length - 1 && <span data-lit={(inside(lit, w.i) && inside(lit, w.i + 1)) || undefined}> </span>}
                      </span>
                    ))}
                  </span>
                ))}
                {row.length === 0 && "\u200b"}
              </p>
            );
          })}
        </div>
        <p role="status" className="moon-fill-hint" data-on={field ? "" : undefined}>
          {field ? words.point(field.label) : words.rest}
        </p>
      </div>
      <div className="moon-fill-form">
        {fields.map((f) => {
          const look = attention(f);
          return (
            <div key={f.id} data-active={active === f.id || undefined} data-look={look || undefined} data-yours={f.yours || undefined} className="moon-fill-field">
              <label htmlFor={`${uid}-${f.id}`}>{f.label}</label>
              <input id={`${uid}-${f.id}`} value={(f.id === active ? drawn : null) ?? f.value ?? ""} autoComplete="off" aria-describedby={look ? `${uid}-${f.id}-look` : undefined} onFocus={() => setActive(f.id)} onChange={(e) => put(f.id, { value: e.target.value, quote: undefined, yours: true })} />
              {look && (
                <div id={`${uid}-${f.id}-look`} className="moon-fill-look">
                  <span>{f.value ? words.unsure : words.missing}</span>
                  {f.value && (
                    <button type="button" aria-label={`${words.right}: ${f.label}`} onClick={() => put(f.id, { yours: true })}>
                      <Check aria-hidden />
                      {words.right}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <footer className="moon-fill-foot">
          <span role="status">{left ? words.check(left) : words.ready}</span>
          {onDone && (
            <Button size="sm" register={false} disabled={left > 0} onClick={() => onDone(Object.fromEntries(fields.map((f) => [f.id, f.value ?? ""])))}>
              {words.done}
            </Button>
          )}
        </footer>
      </div>
    </section>
  );
}
