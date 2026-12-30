"use client";

import { useRef, useState } from "react";

export type WordRange = readonly [from: number, to: number];
const between = (a: number, b: number): WordRange => [Math.min(a, b), Math.max(a, b)];

/**
 * Choosing words by drawing across them. Give every word a `data-word` with its number, and spread `area` on what
 * holds them. A finger drawn along a line chooses; drawn up or down, the page scrolls and nothing is chosen. By
 * keyboard the arrows move `caret` from word to word, Page Up and Page Down by ten, Shift takes in more, and Enter chooses. Show the caret: it's
 * where the keyboard is.
 */
export function useWordRange({ count, onPick, enabled = true }: { count: number; onPick: (range: WordRange) => void; enabled?: boolean }) {
  const [range, setRange] = useState<WordRange | null>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const start = useRef<number | null>(null);
  const anchor = useRef(0);
  const wordAt = (within: Element, x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-word]");
    return el && within.contains(el) ? Number(el.dataset.word) : null;
  };
  const area = {
    tabIndex: enabled ? 0 : undefined,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button || !enabled) return;
      const i = wordAt(e.currentTarget, e.clientX, e.clientY);
      if (i === null) return;
      // whatever has the keyboard keeps it, and the browser doesn't start a selection of its own
      if (e.pointerType === "mouse") e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = i;
      setCaret(null);
      setRange([i, i]);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (start.current === null) return;
      const i = wordAt(e.currentTarget, e.clientX, e.clientY);
      if (i !== null) setRange(between(start.current, i));
    },
    onPointerUp: () => {
      if (start.current !== null && range) {
        // the keyboard takes up from where they drew
        anchor.current = range[0];
        onPick(range);
      }
      start.current = null;
      setRange(null);
    },
    onPointerCancel: () => {
      start.current = null;
      setRange(null);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget || !enabled || !e.currentTarget.matches(":focus-visible")) return;
      anchor.current = Math.min(anchor.current, count - 1);
      setCaret(anchor.current);
    },
    onBlur: () => {
      setCaret(null);
      setRange(null);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget || !enabled) return;
      const at = Math.min(count - 1, caret ?? anchor.current);
      const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
      const by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 10, PageUp: -10, Home: -count, End: count }[e.key] ?? 0;
      if (by) {
        e.preventDefault();
        const next = Math.min(count - 1, Math.max(0, at + by));
        if (!e.shiftKey) anchor.current = next;
        setCaret(next);
        setRange(e.shiftKey ? between(anchor.current, next) : null);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick(range ?? [at, at]);
      }
    },
  };
  return { range, caret, area };
}
