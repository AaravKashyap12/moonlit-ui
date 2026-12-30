"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LATIN, readIndex, wordsOf } from "./search-index";
import "./moonlit.css";
import "./search-field.css";

/*
 * Search field that shows where you can go next.
 *
 * A search box is a dark room: you guess a word, and learn afterwards whether there was anything there. The index
 * under this one lights the letters that still lead somewhere, each with a bar for how much lies behind it, and
 * dims the rest. It narrows as you type. You can see what is there before you ask, and you can't type your way to
 * nothing without being told at which letter you left the road.
 *
 * Words are matched from their beginnings, in any order: "ow ba" finds Barn owl.
 */

export type SearchFieldProps<T> = {
  /** What is searched. */
  items: readonly T[];
  /** The words of an item. Not needed for plain strings. */
  text?: (item: T) => string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The ones that match, whenever that changes. All of them while the field is empty. */
  onFind?: (found: T[], query: string) => void;
  /** Enter. */
  onSubmit?: (query: string, found: T[]) => void;
  label?: string;
  placeholder?: string;
  /** What they are called, for the count: ["bird", "birds"]. */
  noun?: [string, string];
  /** A key that brings you here from anywhere on the page: "/". */
  shortcut?: string;
  className?: string;
};

export function SearchField<T>({ items, text = String, value: valueProp, defaultValue = "", onValueChange, onFind, onSubmit, label = "Search", placeholder = label, noun = ["result", "results"], shortcut, className }: SearchFieldProps<T>) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const input = useRef<HTMLInputElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<string | null>(null);
  const id = useId();

  const all = useMemo(() => items.map((item) => ({ item, words: wordsOf(text(item)) })), [items, text]);
  /** Every letter a word here begins with or goes on with. The Latin ones are always all there, so the index stands still. */
  const letters = useMemo(() => {
    const seen = new Set(all.flatMap((a) => a.words.flatMap((w) => [...w])));
    const latin = LATIN.some((l) => seen.has(l));
    const rest = [...seen].filter((l) => !LATIN.includes(l)).sort((a, b) => a.localeCompare(b));
    return latin ? [...LATIN, ...rest.filter((l) => /\p{L}/u.test(l)), ...rest.filter((l) => /\p{N}/u.test(l))] : rest;
  }, [all]);

  const read = useMemo(() => (typed: string) => readIndex(all, typed), [all]);
  const { found, next } = useMemo(() => read(value), [read, value]);
  const most = Math.max(1, ...next.values());

  /** The most of what was typed that still leads somewhere. */
  const road = useMemo(() => {
    if (found.length || !value.trim()) return null;
    let t = value;
    while (t && !read(t).found.length) t = t.slice(0, -1);
    return { typed: t.trimEnd(), left: read(t).found.length, lost: value.slice(t.length).trim() };
  }, [found.length, value, read]);

  const told = useRef(onFind);
  useLayoutEffect(() => void (told.current = onFind));
  useEffect(() => told.current?.(found, value), [found, value]);

  const set = (v: string) => {
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  useEffect(() => {
    if (!shortcut) return;
    const on = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (e.key !== shortcut || e.metaKey || e.ctrlKey || e.altKey || at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [shortcut]);

  const letterAt = (x: number) => {
    const kids = [...strip.current!.children] as HTMLElement[];
    // a finger is wider than a letter, so it takes the nearest that leads somewhere
    let best: string | null = null;
    let least = 26;
    for (const k of kids) {
      if (!next.has(k.dataset.l!)) continue;
      const r = k.getBoundingClientRect();
      const d = Math.abs(x - (r.left + r.right) / 2);
      if (d < least) [best, least] = [k.dataset.l!, d];
    }
    return best;
  };
  const say = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? noun[0] : noun[1]}`;
  const ahead = over && next.get(over);

  return (
    <div className={cn("moon-search", className)} data-slot="moon-search">
      <form
        role="search"
        aria-label={label}
        className="moon-search-panel"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.(value, found);
        }}
      >
        <Search aria-hidden />
        <span className="moon-search-line">
          <input
            ref={input}
            type="search"
            aria-label={label}
            aria-describedby={`${id}-left`}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            value={value}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Escape" || !value) return;
              e.stopPropagation();
              set("");
            }}
          />
          {/* what the letter under the hand would add, and the letters that lost the road */}
          <span aria-hidden className="moon-search-after">
            <span>{road ? value.slice(0, value.length - road.lost.length) : value}</span>
            {road && <s>{road.lost}</s>}
            {ahead ? <i>{over}</i> : null}
          </span>
        </span>
        {value ? (
          <button type="button" className="moon-target" aria-label="Clear" onClick={() => (set(""), input.current?.focus())}>
            <X aria-hidden />
          </button>
        ) : (
          shortcut && <kbd aria-hidden>{shortcut}</kbd>
        )}
      </form>
      <div
        ref={strip}
        className="moon-search-index"
        aria-hidden
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault(); // the field keeps the keyboard
          e.currentTarget.setPointerCapture(e.pointerId);
          setOver(letterAt(e.clientX));
        }}
        onPointerMove={(e) => setOver(e.pointerType === "mouse" || e.buttons ? letterAt(e.clientX) : null)}
        onPointerUp={(e) => {
          const l = letterAt(e.clientX);
          if (l) set(value + l);
          setOver(null);
          if (e.pointerType === "mouse") input.current?.focus();
        }}
        onPointerCancel={() => setOver(null)}
        onPointerLeave={() => setOver(null)}
      >
        {letters.map((l) => {
          const n = next.get(l) ?? 0;
          return (
            <span key={l} data-l={l} data-on={n ? "" : undefined} data-over={over === l ? "" : undefined} style={{ "--h": n ? 0.12 + 0.88 * Math.sqrt(n / most) : 0 } as React.CSSProperties}>
              <i />
              {l}
            </span>
          );
        })}
      </div>
      <div className="moon-search-foot">
        <p id={`${id}-left`} role="status">
          {road ? (
            <>
              Nothing here matches “{road.typed}
              <s>{road.lost}</s>”
            </>
          ) : ahead ? (
            <>
              <b>{say(ahead)}</b> from here with “{over}”
            </>
          ) : (
            <b>{say(found.length)}</b>
          )}
          {!road && next.size > 0 && value && <span className="sr-only">. Goes on with {[...next.keys()].sort().join(", ")}</span>}
        </p>
        {road && (
          <button type="button" className="moon-target" onClick={() => (set(road.typed), input.current?.focus())}>
            {road.typed ? `Back to “${road.typed}”, ${road.left}` : "Start again"}
          </button>
        )}
      </div>
    </div>
  );
}
