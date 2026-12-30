"use client";

import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./scroll-area.css";

/*
 * Scroll area: it says what is past the edge.
 *
 * A list that is cut off looks like a list that ends. Here the edge says how
 * many more there are, and whether any of them wants you: “23 more, 2 late”.
 * Press it and you are taken to the next of those. The bar at the side has a
 * mark where each one lies.
 */

export type ScrollAreaProps = Omit<React.ComponentProps<"div">, "children"> & {
  children: React.ReactNode;
  /** Names it for a screen reader. */
  label: string;
  /** What counts as one thing. */
  row?: string;
  /**
   * Which of them want you, and the word for that: rows with `data-wants` are found by themselves, and the word is
   * its value, as in `data-wants="late"`.
   */
  tone?: Record<string, "danger" | "brand" | "warning">;
  /** Turn off what is said at the edges, and keep the bar. */
  edges?: boolean;
};
type Mark = { top: number; height: number; word: string; at: number };
type Side = { many: number; words: [string, number][]; next: number | null };
const none: Side = { many: 0, words: [], next: null };

export function ScrollArea({ children, label, row = "li, tbody > tr, [data-row]", tone = {}, edges = true, className, ...props }: ScrollAreaProps) {
  const view = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState<Side>(none);
  const [down, setDown] = useState<Side>(none);
  const [marks, setMarks] = useState<Mark[]>([]);
  const rows = useRef<{ top: number; bottom: number; word: string }[]>([]);
  const frame = useRef(0);

  /** Counts what lies past each edge. A row half in sight is in sight. */
  const count = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const [top, bottom] = [el.scrollTop, el.scrollTop + el.clientHeight];
    const order = [...new Set(rows.current.map((r) => r.word).filter(Boolean))];
    const side = (list: { word: string; i: number }[], near: number | undefined): Side => {
      // always in the order they come in the whole list, so they don't change places as it scrolls
      const words = order.map((w): [string, number] => [w, list.filter((r) => r.word === w).length]).filter(([, n]) => n);
      return { many: list.length, words, next: near ?? null };
    };
    const all = rows.current.map((r, i) => ({ ...r, i }));
    const above = all.filter((r) => (r.top + r.bottom) / 2 < top);
    const below = all.filter((r) => (r.top + r.bottom) / 2 > bottom);
    const same = (a: Side, b: Side) => a.many === b.many && a.next === b.next && a.words.join() === b.words.join();
    const [u, d] = [side(above, above.findLast((r) => r.word)?.i), side(below, below.find((r) => r.word)?.i)];
    setUp((was) => (same(was, u) ? was : u));
    setDown((was) => (same(was, d) ? was : d));
  }, []);

  /** Where every row lies. Read again when the list changes or is made wider. */
  const measure = useCallback(() => {
    const el = view.current;
    if (!el || !inner.current) return;
    const from = el.getBoundingClientRect();
    // in the list's own pixels, in case the whole of it is drawn smaller
    const k = el.offsetHeight / (from.height || 1);
    rows.current = [...inner.current.querySelectorAll<HTMLElement>(row)].map((r) => {
      const b = r.getBoundingClientRect();
      const top = (b.top - from.top) * k + el.scrollTop;
      return { top, bottom: top + b.height * k, word: r.dataset.wants ?? "" };
    });
    const tall = el.scrollHeight;
    const next = rows.current.flatMap((r, at) => (r.word ? [{ top: r.top / tall, height: (r.bottom - r.top) / tall, word: r.word, at }] : []));
    setMarks((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    count();
  }, [count, row]);

  useEffect(() => {
    const [el, list] = [view.current, inner.current];
    if (!el || !list) return;
    measure();
    const size = new ResizeObserver(measure);
    size.observe(el);
    size.observe(list);
    const change = new MutationObserver(measure);
    change.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-wants"] });
    const scrolled = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(count);
    };
    el.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      size.disconnect();
      change.disconnect();
      el.removeEventListener("scroll", scrolled);
      cancelAnimationFrame(frame.current);
    };
  }, [measure, count]);

  const to = (top: number) => view.current?.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const go = (side: Side, by: 1 | -1) => {
    const el = view.current!;
    const r = side.next === null ? null : rows.current[side.next];
    // to the next that wants you, in the middle; if there is none, on by a screen
    to(r ? (r.top + r.bottom) / 2 - el.clientHeight / 2 : el.scrollTop + by * (el.clientHeight - 60));
  };
  const edge = (side: Side, by: 1 | -1) => (
    <button type="button" tabIndex={-1} data-side={by < 0 ? "up" : "down"} data-shown={side.many ? "" : undefined} aria-hidden={!side.many || undefined} disabled={!side.many} className="moon-scroll-edge" onClick={() => go(side, by)}>
      {by < 0 ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
      <span>{side.many} more</span>
      {side.words.map(([word, n]) => (
        <span key={word} data-tone={tone[word] ?? "danger"} className="moon-scroll-wants">
          {n} {word}
        </span>
      ))}
    </button>
  );
  return (
    <Base.Root data-slot="moon-scroll" className={cn("moon-scroll", className)} {...props}>
      <Base.Viewport ref={view} role="region" aria-label={label} className="moon-scroll-view">
        <Base.Content ref={inner}>{children}</Base.Content>
      </Base.Viewport>
      {edges && edge(up, -1)}
      {edges && edge(down, 1)}
      <Base.Scrollbar className="moon-scroll-bar">
        {marks.map((m) => (
          <i key={m.at} aria-hidden data-tone={tone[m.word] ?? "danger"} className="moon-scroll-mark" style={{ top: `${(m.top + m.height / 2) * 100}%` }} />
        ))}
        <Base.Thumb className="moon-scroll-thumb" />
      </Base.Scrollbar>
    </Base.Root>
  );
}
