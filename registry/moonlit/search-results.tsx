"use client";

import { Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Input, InputAddon, InputGroup } from "./input";
import { Lamp, type LampInk, type LampKind } from "./lamps";
import "./moonlit.css";
import "./block.css";
import "./search-results.css";

/*
 * Search results that say which of your words is to blame.
 *
 * “2 results” leaves somebody guessing which word to take out. Here the whole shop stands on its shelves and stays
 * there, drawn in pale ink, and what you asked for is lit. Every word you typed is above it with the number there would
 * be without it, and the one that is keeping most from you is marked: what it hides has its name on, in its own place,
 * and is still out. Look at another word to see what that one hides. Press it and it is lifted out, and the lights
 * come on.
 */

export type SearchItem = {
  id: string;
  title: string;
  /** One line about it. */
  text?: string;
  href?: string;
  /** Other words it should be found by. */
  words?: string;
  /** For “under 40” and “over 100”. */
  price?: number;
  /** A picture, a little wider than it is tall, that stands on the foot of it. What changes in it when it’s found can go by --moon-lamp, which is 1 then, and 0 when it isn’t. */
  picture?: React.ReactNode;
};
export type SearchResultsProps = Omit<React.ComponentProps<"section">, "children"> & {
  items?: SearchItem[];
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** What is being looked for, one and many. */
  noun?: [one: string, many: string];
  currency?: string;
  locale?: string;
  /** Up to how many things are all kept on show, each in its own place. With more, or without pictures, only what matters is. */
  shelves?: number;
};

type Word = { key: string; text: string; test: (item: SearchItem) => boolean; mark?: string };
const LITTLE = new Set(["a", "an", "the", "for", "of", "in", "with", "and", "or", "to"]);

/** The words that do something: “under £40” is one of them, and “the” is not. */
function read(query: string): Word[] {
  const out: Word[] = [];
  const rest = query.replace(/\b(under|below|over|above)\s+([£$€]?)\s*(\d+(?:\.\d+)?)/gi, (all, how: string, _, n: string) => {
    const less = /under|below/i.test(how);
    out.push({ key: `${less ? "<" : ">"}${n}`, text: all.trim(), test: (i) => i.price !== undefined && (less ? i.price <= Number(n) : i.price >= Number(n)) });
    return " ";
  });
  const words: Word[] = [];
  for (const raw of rest.toLowerCase().split(/[^\p{L}\p{N}'’-]+/u)) {
    if (!raw || LITTLE.has(raw) || words.some((w) => w.key === raw)) continue;
    // “lamps” finds a lamp, and “read” finds reading
    const stem = raw.length > 3 ? raw.replace(/(?<=[^s])s$/, "") : raw;
    words.push({ key: raw, text: raw, mark: stem, test: (i) => `${i.title} ${i.text ?? ""} ${i.words ?? ""}`.toLowerCase().includes(stem) });
  }
  return [...words, ...out];
}

/** The fewest words to take out that brings anything more, and of those the ones that bring the most. */
function blame(words: Word[], now: number, count: (list: Word[]) => number): Word[] {
  if (words.length > 10) return [];
  for (let size = 1; size < words.length; size++) {
    let best: Word[] = [];
    let most = now;
    for (let bits = 1; bits < 1 << words.length; bits++) {
      const out = words.filter((_, i) => bits & (1 << i));
      if (out.length !== size) continue;
      const n = count(words.filter((w) => !out.includes(w)));
      if (n > most) [best, most] = [out, n];
    }
    if (best.length) return best;
  }
  return [];
}

/** A search box, the words in it, and what they find between them. */
export function SearchResults({ items = LAMPS, defaultQuery = "brass reading lamp under £60", onQueryChange, noun = ["lamp", "lamps"], currency = "GBP", locale = "en-GB", shelves = 24, className, ...props }: SearchResultsProps) {
  const box = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(defaultQuery);
  const [off, setOff] = useState<string[]>([]);
  /** The word being looked at, before it is pressed. */
  const [look, setLook] = useState<string | null>(null);

  const words = useMemo(() => read(query), [query]);
  const on = words.filter((w) => !off.includes(w.key));
  const finds = (list: Word[]) => items.filter((i) => list.every((w) => w.test(i)));
  const found = on.length ? finds(on) : words.length ? items : [];
  const without = Object.fromEntries(on.map((w) => [w.key, on.length > 1 ? finds(on.filter((x) => x !== w)).length : items.length]));
  // only worth pointing at when there is little to show
  const worst = found.length < 4 ? blame(on, found.length, (list) => finds(list).length) : [];

  const bring = worst.length ? finds(on.filter((w) => !worst.includes(w))).length : 0;

  // with little to show, what the worst word is hiding is there from the start
  const one = on.find((w) => w.key === look);
  const looking = one ? [one] : worst;
  const ghosts = looking.length ? finds(on.filter((w) => !looking.includes(w))).filter((i) => !found.includes(i)) : [];
  // everything keeps its own place in the shop, whether it is wanted or not
  const list = items.length <= shelves && items.every((i) => i.picture) ? items : items.filter((i) => found.includes(i) || ghosts.includes(i));
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0 });

  const type = (q: string) => {
    setQuery(q);
    setLook(null);
    onQueryChange?.(q);
  };
  const press = (w: Word) => {
    setLook(null);
    setOff((o) => (o.includes(w.key) ? o.filter((k) => k !== w.key) : [...o, w.key]));
  };
  const either = new Intl.ListFormat(locale, { type: "disjunction" });
  const both = new Intl.ListFormat(locale, { type: "conjunction" });
  const named = (list: Word[], by = either) => by.format(list.map((w) => `“${w.text}”`));
  const marked = (text: string) => {
    const marks = on.map((w) => w.mark).filter(Boolean) as string[];
    if (!marks.length) return text;
    const by = new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return text.split(by).map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t));
  };
  const count = `${found.length} ${found.length === 1 ? noun[0] : noun[1]}`;

  return (
    <section data-slot="moon-search-results" aria-label="Search" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-3 pt-3 pb-3.5 @[560px]:px-4 @[560px]:pt-4">
        <InputGroup className="h-11 text-[16px]">
          <InputAddon>
            <Search className="size-[18px]" aria-hidden />
          </InputAddon>
          <Input ref={box} type="search" aria-label={`Search for ${noun[1]}`} placeholder={`Search for ${noun[1]}`} value={query} onChange={(e) => type(e.target.value)} inputClassName="ps-0 [&::-webkit-search-cancel-button]:hidden" />
        </InputGroup>
        {words.length > 0 && (
          <div role="group" aria-label="The words you searched for" className="mt-3 flex flex-wrap gap-2" onPointerLeave={() => setLook(null)}>
            {words.map((w) => {
              const gone = off.includes(w.key);
              const more = without[w.key];
              return (
                <button
                  key={w.key}
                  type="button"
                  aria-pressed={!gone}
                  className="moon-search-word moon-target"
                  data-off={gone ? "" : undefined}
                  data-look={looking.includes(w) ? "" : undefined}
                  data-blame={worst.includes(w) ? "" : undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setLook(w.key)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLook(w.key)}
                  onBlur={() => setLook(null)}
                  onClick={() => press(w)}
                >
                  <span className={cn("text-[15px]/[20px] font-[560] tracking-[-0.012em]", gone && "text-(--moon-subtle-foreground)")}>{w.text}</span>
                  <span className={cn("text-[12px]/[16px] tabular-nums", worst.includes(w) ? "font-[520]" : "text-muted-foreground")}>{gone ? "Put it back" : more === found.length ? (found.length ? "Changes nothing" : worst.includes(w) ? `${bring} without ${worst.length === 2 ? "both" : "these"}` : "None without it") : `${more} without it`}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 pt-3 pb-2.5 @[560px]:px-4">
        <p role="status" className="min-w-0 flex-1 basis-[230px] text-[14px]/[20px]">
          {!words.length ? (
            <span className="text-muted-foreground">Write what you’re looking for</span>
          ) : found.length ? (
            <>
              <span className="font-[570]">{count}</span>
              {ghosts.length > 0 ? <span className="text-muted-foreground">, and {ghosts.length} more if not for {named(looking)}</span> : <span className="text-muted-foreground"> {on.length ? `with ${on.length === 1 ? "that word" : on.length === 2 ? "both words" : `all ${["", "", "", "three", "four", "five", "six"][on.length] ?? on.length} words`}` : "in all"}</span>}
            </>
          ) : (
            <>
              <span className="font-[570]">{bring ? "Nothing has all of those." : `Nothing here says ${named(on)}.`}</span> {ghosts.length > 0 && <span className="text-muted-foreground">Without {named(looking)} there {ghosts.length === 1 ? "is 1" : `are ${ghosts.length}`}.</span>}
            </>
          )}
        </p>
        {!found.length && worst.length > 0 && (
          <Button size="sm" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => setOff((o) => [...o, ...worst.map((w) => w.key)])}>
            Take out {named(worst, both)}
          </Button>
        )}
        {/* no word to blame, because none of them is known here: the way on is to see what there is */}
        {!found.length && !worst.length && words.length > 0 && (
          <Button size="sm" variant="secondary" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => setOff(words.map((w) => w.key))}>
            See all {items.length} {noun[1]}
          </Button>
        )}
      </div>

      <ul className="moon-search-shelves moon-panel" data-plain={items.some((i) => i.picture) ? undefined : ""}>
        {list.map((i, k) => {
          const is = found.includes(i) ? "found" : ghosts.includes(i) ? "kept" : "rest";
          return (
            <li key={i.id} className="moon-search-item" data-is={is} aria-hidden={is === "rest" || undefined} style={{ "--k": k % 7 } as React.CSSProperties}>
              {i.picture && (
                <span aria-hidden className="moon-search-picture">
                  {i.picture}
                </span>
              )}
              <span className="moon-search-card">
                {is !== "rest" && (
                  <>
                    <a href={i.href ?? "#"} className="moon-search-link">
                      {marked(i.title)}
                    </a>
                    {i.text && !i.picture && <span className="line-clamp-2">{marked(i.text)}</span>}
                    <span className="block truncate tabular-nums">
                      {i.price !== undefined && money.format(i.price)}
                      {is === "kept" && `${i.price !== undefined ? ", if" : "If"} not ${named(looking)}`}
                    </span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---- a sample shop: what hangs at the top, what stands on a desk in the middle, and the rest at the foot ---- */
const lamp = (id: string, title: string, text: string, price: number, kind: LampKind, shade: LampInk, stem: LampInk = "black", words = ""): SearchItem => ({ id, title, text, price, words: `lamp light ${words}`, picture: <Lamp kind={kind} shade={shade} stem={stem} /> });
const LAMPS: SearchItem[] = [
  lamp("12", "Kitchen pendant", "Hangs over a table, in white enamel", 72, "hanging", "white", "black", "hanging ceiling"),
  lamp("13", "Workshop pendant", "Green enamel, as in every good shed", 68, "hanging", "green", "black", "hanging ceiling"),
  lamp("14", "Brass pendant", "It goes dark with the years, and is better for it", 96, "hanging", "brass", "brass", "hanging ceiling"),
  lamp("8", "Bedside lamp", "Paper shade on turned oak", 48, "bedside", "paper", "oak", "bed"),
  lamp("9", "Bedside lamp, brass", "Paper shade on a brass foot", 64, "bedside", "paper", "brass", "bed"),
  lamp("6", "Clip light", "Holds on to a shelf, a bed or a book", 22, "clip", "blue", "black", "reading bed"),
  lamp("1", "Quay reading lamp", "Brass, with an arm that stays where you put it", 58, "desk", "brass", "brass", "desk"),
  lamp("2", "Quay, for a long desk", "A brass reading lamp with a longer arm", 84, "desk", "brass", "brass", "desk"),
  lamp("3", "Harbour reading lamp", "Green steel, and a heavy foot", 48, "desk", "green", "black", "desk"),
  lamp("4", "Night shift", "A small black reading lamp for a shared room", 36, "desk", "black", "black", "desk bed"),
  lamp("5", "Schoolroom", "Red, for a desk where homework happens", 42, "desk", "red", "black", "reading desk"),
  lamp("7", "Brass clip light", "The same, and it will outlast the shelf", 34, "clip", "brass", "brass", "shelf"),
  lamp("10", "Tall reading lamp", "Stands behind a chair and looks over your shoulder", 128, "floor", "paper", "black", "floor"),
  lamp("11", "Tall brass lamp", "For a corner that needs one", 146, "floor", "green", "brass", "floor"),
  lamp("15", "Garden lantern", "Takes a candle, and doesn’t mind rain", 38, "lantern", "black", "black", "outdoor"),
  lamp("16", "Brass lantern", "For the step, or the end of the path", 54, "lantern", "brass", "brass", "outdoor"),
  lamp("17", "Beeswax candle", "Burns for a long evening", 12, "candle", "paper", "brass", "wax"),
  lamp("18", "Red candle", "For a table with somebody else at it", 12, "candle", "red", "brass", "wax"),
];
