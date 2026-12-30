"use client";

import { FoldVertical, Search, UnfoldVertical, X } from "lucide-react";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { findIn, type ThreadTurn } from "./thread-find";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./thread.css";

/*
 * Thread: a long conversation you can stand back from.
 *
 * What you remember of a conversation is what you asked, and that's the
 * smallest part of it. Stand back, and every answer folds away under its
 * question, with the one you were reading still where it was. Choose another
 * and it opens there. Pinch, and it folds with your fingers.
 */

export { findIn, type ThreadHit, type ThreadTurn } from "./thread-find";
export type ThreadItem = ThreadTurn & { answer: React.ReactNode };
type Words = {
  back: string;
  into: string;
  search: string;
  clear: string;
  found: (n: number) => string;
  none: (look: string) => string;
  label: string;
  empty: string;
};
const WORDS: Words = {
  back: "Stand back",
  into: "Go back in",
  search: "Find in this conversation",
  clear: "Clear",
  found: (n) => (n === 1 ? "Found in 1 place" : `Found in ${n} places`),
  none: (look) => `Nothing here says “${look}”`,
  label: "The conversation",
  empty: "Nothing has been said yet",
};

export type ThreadProps = Omit<React.ComponentProps<"section">, "children"> & {
  turns: ThreadItem[];
  /** Starts folded. */
  defaultBack?: boolean;
  onBackChange?: (back: boolean) => void;
  /** Under the conversation: where the next question is written. */
  children?: React.ReactNode;
  words?: Partial<Words>;
};
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TIME = 520;
/** Quick to answer, slow to settle. */
const ease = (t: number) => 1 - (1 - t) ** 4;

/** A conversation that folds to its questions, and opens again at the one you choose. */
export function Thread({ turns, defaultBack = false, onBackChange, children, words: wordsProp, className, ...props }: ThreadProps) {
  const words = { ...WORDS, ...wordsProp };
  const [back, setBack] = useState(defaultBack);
  const [look, setLook] = useState("");
  const [came, setCame] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  /** How far open the answers are: 1 is reading, 0 is standing back. */
  const open = useRef(defaultBack ? 0 : 1);
  /** What stays put while the rest folds, and how far down the box it is. */
  const hold = useRef<{ el: HTMLElement; at: number } | null>(null);
  const raf = useRef(0);

  const hits = useMemo(() => {
    if (!look.trim()) return null;
    return new Map(turns.map((t) => [t.id, findIn(t.asked, t.text ?? (typeof t.answer === "string" ? t.answer : ""), look)] as const).filter(([, h]) => h));
  }, [turns, look]);
  const shown = hits ? turns.filter((t) => hits.has(t.id)) : turns;

  const draw = useCallback((to: number) => {
    const el = box.current;
    if (!el) return;
    open.current = to;
    el.style.setProperty("--thread-open", `${to.toFixed(4)}fr`);
    el.style.setProperty("--thread-short", `${(1 - to).toFixed(4)}fr`);
    el.style.setProperty("--thread-part", to.toFixed(4));
    el.toggleAttribute("data-open", to === 1);
    if (hold.current?.el.isConnected) el.scrollTop += hold.current.el.getBoundingClientRect().top - el.getBoundingClientRect().top - hold.current.at;
  }, []);
  const keep = (el: HTMLElement | null | undefined) => {
    hold.current = el && box.current ? { el, at: el.getBoundingClientRect().top - box.current.getBoundingClientRect().top } : null;
  };
  /** The turn at this height. Without one, whichever is nearest the middle. */
  const turnAt = (y?: number) => {
    const area = box.current!.getBoundingClientRect();
    const want = y ?? area.top + area.height * 0.4;
    const all = [...box.current!.querySelectorAll<HTMLElement>("[data-turn]")];
    return all.find((t) => t.getBoundingClientRect().bottom >= want) ?? all.at(-1);
  };
  const settle = useCallback(
    (to: 0 | 1) => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      const from = open.current;
      if (calm() || from === to) return draw(to);
      const start = performance.now();
      const step = (t: number) => {
        const part = Math.min(1, Math.max(0, (t - start) / TIME));
        draw(from + (to - from) * ease(part));
        if (part < 1) raf.current = requestAnimationFrame(step);
        else raf.current = 0;
      };
      raf.current = requestAnimationFrame(step);
    },
    [draw],
  );
  const change = (next: boolean, at?: HTMLElement | null) => {
    keep(at ?? turnAt());
    if (!next) setLook("");
    setBack(next);
    if (next !== back) onBackChange?.(next);
    settle(next ? 0 : 1);
  };
  const goTo = (id: string) => {
    const el = box.current!.querySelector<HTMLElement>(`[data-turn="${CSS.escape(id)}"]`);
    setCame(id);
    change(false, el);
    // the button that was pressed is only words now, so the keyboard goes to what they're in
    box.current!.focus({ preventScroll: true });
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  // the ones a search hid are back in the page before it opens, so what's held is put back first
  useLayoutEffect(() => {
    if (hold.current) draw(open.current);
    if (!raf.current) hold.current = null;
  }, [look, back, draw]);
  // it opens at the latest, as a conversation does
  const atEnd = useRef(true);
  useLayoutEffect(() => {
    draw(open.current);
    const el = box.current!;
    el.scrollTop = el.scrollHeight;
    // and stays there as more is said, unless they've gone up to read
    const grows = new ResizeObserver(() => {
      if (atEnd.current && open.current === 1 && !hold.current) el.scrollTop = el.scrollHeight;
    });
    grows.observe(el.querySelector("ol")!);
    return () => grows.disconnect();
  }, [draw]);

  // two fingers, or the pinch of a trackpad, which comes as a wheel with Control held
  const latest = useRef({ change, turnAt, keep, back });
  useEffect(() => {
    latest.current = { change, turnAt, keep, back };
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let pinch: { apart: number; from: number } | null = null;
    let wheel = 0;
    let quiet: ReturnType<typeof setTimeout>;
    const apart = (e: TouchEvent) => Math.hypot(e.touches[0]!.clientX - e.touches[1]!.clientX, e.touches[0]!.clientY - e.touches[1]!.clientY);
    const middle = (e: TouchEvent) => (e.touches[0]!.clientY + e.touches[1]!.clientY) / 2;
    const down = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      cancelAnimationFrame(raf.current);
      pinch = { apart: Math.max(40, apart(e)), from: open.current };
      latest.current.keep(latest.current.turnAt(middle(e)));
    };
    const move = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      // folded at half as far apart, open at twice
      draw(Math.min(1, Math.max(0, pinch.from + Math.log2(apart(e) / pinch.apart))));
    };
    const up = () => {
      if (!pinch) return;
      const was = pinch.from;
      pinch = null;
      // a third of the way is meant
      const next = was > 0.5 ? open.current < 0.67 : open.current < 0.33;
      latest.current.change(next, hold.current?.el);
    };
    const roll = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      wheel += e.deltaY;
      clearTimeout(quiet);
      quiet = setTimeout(() => (wheel = 0), 240);
      if (Math.abs(wheel) < 24 || latest.current.back === wheel > 0) return;
      latest.current.change(wheel > 0, latest.current.turnAt(e.clientY));
      wheel = 0;
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    el.addEventListener("wheel", roll, { passive: false });
    return () => {
      clearTimeout(quiet);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      el.removeEventListener("wheel", roll);
    };
  }, [draw]);

  return (
    <section aria-label={words.label} data-slot="moon-thread" data-back={back || undefined} className={cn("moon-thread", className)} {...props}>
      <header>
        <label>
          <Search aria-hidden />
          <input
            type="text"
            value={look}
            placeholder={words.search}
            aria-label={words.search}
            onChange={(e) => {
              if (!back && e.target.value.trim()) change(true);
              setLook(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hits?.size) goTo(shown.at(-1)!.id);
              if (e.key === "Escape") setLook("");
            }}
          />
          {look && (
            <button type="button" aria-label={words.clear} onClick={() => setLook("")}>
              <X aria-hidden />
            </button>
          )}
        </label>
        <Button size="sm" variant="ghost" register={false} aria-expanded={!back} onClick={() => change(!back)} disabled={!turns.length}>
          {back ? <UnfoldVertical aria-hidden /> : <FoldVertical aria-hidden />}
          {back ? words.into : words.back}
        </Button>
      </header>
      <p role="status" className={hits ? "moon-thread-found" : "sr-only"}>
        {hits ? (hits.size ? words.found(hits.size) : words.none(look.trim())) : ""}
      </p>
      <div ref={box} className="moon-thread-box" tabIndex={0} role="group" aria-label={words.label} onScroll={(e) => (atEnd.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 24)}>
        {!turns.length && <p className="moon-thread-empty">{words.empty}</p>}
        <ol
          role="list"
          onKeyDown={(e) => {
            const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button.moon-thread-asked")];
            const at = all.indexOf(e.target as HTMLElement);
            if (!by || at < 0) return;
            e.preventDefault();
            all[at + by]?.focus();
          }}
        >
          {shown.map((t, i) => {
            const hit = hits?.get(t.id);
            const day = t.day && t.day !== shown[i - 1]?.day ? t.day : null;
            const Asked = back ? "button" : "div";
            const marked = hit && (
              <>
                {hit.before}
                <mark>{hit.hit}</mark>
                {hit.after}
              </>
            );
            return (
              <Fragment key={t.id}>
                {day && <li className="moon-thread-day">{day}</li>}
                <li data-turn={t.id} data-came={(!back && came === t.id) || undefined}>
                  <Asked className="moon-thread-asked" {...(back ? { type: "button" as const, onClick: () => goTo(t.id) } : {})}>
                    <span>{hit?.asked ? marked : t.asked}</span>
                    {t.time && <time>{t.time}</time>}
                    <span className="moon-thread-short">
                      <span>{hit && !hit.asked ? marked : t.short}</span>
                    </span>
                  </Asked>
                  <div className="moon-thread-answer" inert={back}>
                    <div>{typeof t.answer === "string" ? t.answer.split(/\n{2,}/).map((p, k) => <p key={k}>{p}</p>) : t.answer}</div>
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ol>
      </div>
      {children && <footer>{children}</footer>}
    </section>
  );
}
