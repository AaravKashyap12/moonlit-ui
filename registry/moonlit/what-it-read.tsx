"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { pagesLeft, pagesRead, pageState, partAt, partsMissed, sheets, type PageRange, type PageState, type ReadFile } from "./pages-read";
import { useWordRange } from "./use-word-range";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./what-it-read.css";

/*
 * What it read: every page of what you gave it.
 *
 * A file with a tick beside it looks read, when it may have been opened at six
 * pages out of two hundred. Here every page is a sheet, and the ones never
 * opened are left blank, so what wasn't read is as plain as what was. Draw
 * across some and it reads those too.
 */

export { pagesLeft, pagesRead, pageState, type PageRange, type PageState, type ReadFile } from "./pages-read";
type Words = {
  title: string;
  of: (read: number, pages: number) => string;
  area: (name: string) => string;
  /** Where the pointer is: "Page 47, Payment". */
  at: (from: number, to: number, part?: string) => string;
  state: Record<PageState, string>;
  sum: (left: number, seconds: number) => string;
  nothing: string;
  read: string;
  leave: string;
  open: string;
  hint: string;
  missed: (parts: string[]) => string;
  /** When there are too many pages for a sheet each. */
  per: (pages: number) => string;
  empty: string;
};
const num = (n: number) => n.toLocaleString("en-GB");
const pages = (n: number) => (n === 1 ? "1 page" : `${num(n)} pages`);
const WORDS: Words = {
  title: "What it read",
  of: (read, all) => (read === all ? (all === 1 ? "The one page" : `All ${pages(all)}`) : `${num(read)} of ${pages(all)}`),
  area: (name) => `Pages of ${name}. Arrow keys go from page to page, Shift takes in more, Enter chooses them`,
  at: (from, to, part) => `${from === to ? `Page ${num(from)}` : `Pages ${num(from)} to ${num(to)}`}${part ? `, ${part}` : ""}`,
  state: { used: "in the answer", read: "read", skimmed: "skimmed", asked: "reading next", lost: "couldn’t be read", closed: "not opened" },
  sum: (left, s) => `${pages(left)} to read, about ${s < 90 ? `${Math.max(5, Math.round(s / 5) * 5)} seconds` : `${Math.round(s / 60)} minutes`}`,
  nothing: "read already",
  read: "Read these too",
  leave: "Leave them",
  open: "Open",
  hint: "Draw across blank pages to have them read",
  missed: (parts) => `Never opened: ${parts.join(", ")}`,
  per: (n) => `Each sheet is ${n} pages`,
  empty: "You haven’t given it anything to read",
};

export type WhatItReadProps = Omit<React.ComponentProps<"section">, "children"> & {
  files: ReadFile[];
  /** Given, pages can be chosen to be read as well. */
  onRead?: (file: string, range: PageRange) => void;
  /** Given, a page can be opened to look at. */
  onOpen?: (file: string, page: number) => void;
  /** How long a page takes it, in seconds. */
  each?: number;
  words?: Partial<Words>;
};
type At = { file: string; range: PageRange };

/** Every page of the files it was given, and which of them it opened. */
export function WhatItRead({ files, onRead, onOpen, each = 1.5, words: wordsProp, className, ...props }: WhatItReadProps) {
  const words = { ...WORDS, ...wordsProp };
  const [near, setNear] = useState<At | null>(null);
  const [chosen, setChosen] = useState<At | null>(null);
  const foot = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const total = files.reduce((n, f) => n + f.pages, 0);
  const read = files.reduce((n, f) => n + pagesRead(f), 0);
  const kinds = (["used", "read", "skimmed", "asked", "lost", "closed"] as const).filter((k) => files.some((f) => !f.error && sheets(f).some((s) => s.state === k)));

  const shown = near ?? chosen;
  const file = shown && files.find((f) => f.id === shown.file);
  const left = file ? pagesLeft(file, shown.range) : 0;
  const one = shown && shown.range[0] === shown.range[1];
  const leave = () => {
    setChosen(null);
    back.current?.focus({ preventScroll: true });
  };

  return (
    <section aria-label={words.title} data-slot="moon-what-read" className={cn("moon-read", className)} {...props}>
      <header>
        <h3>{words.title}</h3>
        {files.length > 0 && <span>{words.of(read, total)}</span>}
      </header>
      {files.length === 0 && <p className="moon-read-empty">{words.empty}</p>}
      <ul role="list">
        {files.map((f) => {
          const missed = f.error ? [] : partsMissed(f).map((p) => p.title);
          const first = f.error || !f.pages ? undefined : sheets(f)[0]!;
          return (
          <li key={f.id}>
            <div className="moon-read-name">
              <strong>{f.name}</strong>
              {files.length > 1 && !f.error && <span>{words.of(pagesRead(f), f.pages)}</span>}
            </div>
            {f.error ? (
              <p className="moon-read-error">{f.error}</p>
            ) : (
              <Pages
                file={f}
                label={words.area(f.name)}
                live={!!(onRead || onOpen)}
                chosen={chosen?.file === f.id ? chosen.range : null}
                onNear={(range) => setNear((now) => (range ? { file: f.id, range } : now?.file === f.id ? null : now))}
                onPick={(range, from) => {
                  back.current = from;
                  setNear(null);
                  setChosen({ file: f.id, range });
                  requestAnimationFrame(() => foot.current?.querySelector("button")?.focus({ preventScroll: true }));
                }}
              />
            )}
            {missed.length > 0 && <p className="moon-read-missed">{words.missed(missed)}</p>}
            {first && first.to > 1 && <p className="moon-read-missed">{words.per(first.to)}</p>}
          </li>
          );
        })}
      </ul>
      {files.length > 0 && (
        <div ref={foot} className="moon-read-foot" onKeyDown={(e) => e.key === "Escape" && leave()}>
          {file ? (
            <>
              <p role="status">
                <strong>{words.at(shown.range[0], shown.range[1], partAt(file, shown.range[0]))}</strong>
                <span>{one ? words.state[pageState(file, shown.range[0])] : left ? words.sum(left, left * each) : words.nothing}</span>
              </p>
              {chosen && !near && (
                <div>
                  {onRead && left > 0 && (
                    <Button
                      size="sm"
                      register={false}
                      onClick={() => {
                        onRead(chosen.file, chosen.range);
                        leave();
                      }}
                    >
                      {words.read}
                    </Button>
                  )}
                  {onOpen && one && (
                    <Button size="sm" variant="outline" onClick={() => onOpen(chosen.file, chosen.range[0])}>
                      {words.open}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={leave}>
                    {words.leave}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <>
              <ul role="list" className="moon-read-key">
                {kinds.map((k) => (
                  <li key={k}>
                    <i data-state={k} aria-hidden />
                    {words.state[k]}
                  </li>
                ))}
              </ul>
              {onRead && files.some((f) => !f.error && pagesLeft(f) > 0) && <p>{words.hint}</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}

const Sheet = memo(function Sheet({ i, state, part, caret, marked }: { i: number; state: PageState; part: boolean; caret: boolean; marked: boolean }) {
  return <i data-word={i} data-state={state} data-part={part || undefined} data-caret={caret || undefined} data-marked={marked || undefined} />;
});

function Pages({ file, label, live, chosen, onNear, onPick }: { file: ReadFile; label: string; live: boolean; chosen: PageRange | null; onNear: (range: PageRange | null) => void; onPick: (range: PageRange, from: HTMLElement | null) => void }) {
  const all = useMemo(() => sheets(file), [file]);
  const el = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<number | null>(null);
  const span = (a: number, b: number): PageRange => [all[a]!.from, all[Math.min(b, all.length - 1)]!.to];
  const { range, caret, area } = useWordRange({ count: all.length, enabled: live, onPick: ([a, b]) => onPick(span(a, b), el.current) });
  // the foot of the card says which page the pointer or the keyboard is at
  const at = range ?? (caret !== null ? ([caret, caret] as const) : over !== null && !chosen ? ([over, over] as const) : null);
  const tell = useRef(onNear);
  useEffect(() => {
    tell.current = onNear;
  });
  const [from, to] = at && all[at[0]] ? span(at[0], at[1]) : [0, 0];
  useEffect(() => tell.current(from ? [from, to] : null), [from, to]);
  const marked = range ? span(range[0], range[1]) : chosen;
  return (
    <div
      ref={el}
      role="group"
      aria-label={label}
      className="moon-read-pages"
      data-live={live || undefined}
      {...area}
      onPointerOver={(e) => {
        const i = (e.target as HTMLElement).dataset.word;
        if (e.pointerType === "mouse" && i !== undefined) setOver(Number(i));
      }}
      onPointerLeave={() => setOver(null)}
    >
      {all.map((s, i) => (
        <Sheet key={s.from} i={i} state={s.state} part={i > 0 && !!file.parts?.some((p) => p.from >= s.from && p.from <= s.to)} caret={caret === i} marked={!!marked && s.from >= marked[0] && s.to <= marked[1]} />
      ))}
    </div>
  );
}
