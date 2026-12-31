"use client";

import { ChevronDown, CornerUpLeft } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./contents.css";

/*
 * Contents: a list of headings that knows what you have read.
 *
 * Beside the list runs a spine, one length of it for each section. Where you
 * stop and read, ink soaks in; what you scroll or jump past stays pale. So the
 * gap you left in the middle is still there at the end, and one press takes
 * you to it. The blue frame is the part that is on the screen now.
 *
 * Ink needs time. A line counts once it has been in front of you for about as
 * long as it takes to look at it: the top of the screen first, then down.
 */

/** Each section is looked at in this many slices. */
const SLICES = 24;
/** How often it looks, in ms, and only while there is something on the screen still to be read. */
const TICK = 120;

type Section = {
  id: string;
  label: string;
  level: number;
  el: HTMLElement;
  top: number;
  height: number;
  words: number;
  /** For each slice, 0 when unread and 1 when read. */
  ink: Float32Array;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The nearest thing that scrolls; null means the window. */
function scrollerOf(el: HTMLElement | null) {
  for (let p = el?.parentElement ?? null; p && p !== document.body; p = p.parentElement) if (/(auto|scroll|overlay)/.test(getComputedStyle(p).overflowY)) return p;
  return null;
}
const shareOf = (s: Section) => s.ink.reduce((a, b) => a + b, 0) / SLICES;

export type ContentsProps = Omit<React.ComponentProps<"nav">, "title"> & {
  /** The article. Its headings need ids. */
  article: React.RefObject<HTMLElement | null>;
  /** Which headings to list. */
  headings?: string;
  title?: string;
  /** A list beside the article, or a bar above it that opens the list. */
  layout?: "list" | "bar";
  /** Room to leave above a heading when it is jumped to, such as the height of a top bar. */
  offset?: number;
  /** Words a minute, for the time left. */
  pace?: number;
  /** Puts the heading in the address, so that it can be linked to. */
  hash?: boolean;
  /** A section has been read to its end. */
  onRead?: (id: string) => void;
};

/** The contents of an article, with what has been read inked in. */
export function Contents({ article, headings = "h2, h3", title = "On this page", layout = "list", offset = 24, pace = 230, hash = true, onRead, className, ...props }: ContentsProps) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const sections = useRef<Section[]>([]);
  const view = useRef<{ scroller: HTMLElement | null; from: number; tall: number; end: number }>({ scroller: null, from: 0, tall: 0, end: 0 });
  const timer = useRef(0);
  const jumping = useRef(0);
  const [list, setList] = useState<{ id: string; label: string; level: number }[]>([]);
  const [now, setNow] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [back, setBack] = useState<{ y: number; to: number; id: string } | null>(null);
  /** The heading that was asked for: it stays the current one even where the page can’t scroll it to the top. */
  const chosen = useRef<string | null>(null);
  const way = useRef(back);
  way.current = back;
  const [open, setOpen] = useState(false);
  const told = useRef(onRead);
  told.current = onRead;
  const bar = layout === "bar";
  const panel = useId();

  /** Where each section is, measured from the start of the article’s own scroll. */
  const measure = useCallback(() => {
    const el = article.current;
    if (!el) return;
    const scroller = scrollerOf(el);
    const base = scroller ? scroller.getBoundingClientRect().top - scroller.scrollTop : -window.scrollY;
    const found = [...el.querySelectorAll<HTMLElement>(headings)].filter((h) => h.id);
    const end = el.getBoundingClientRect().bottom - base;
    const words = (from: HTMLElement, to?: HTMLElement) => {
      const r = document.createRange();
      r.setStartBefore(from);
      if (to) r.setEndBefore(to);
      else r.setEndAfter(el.lastChild ?? el);
      return r.toString().split(/\s+/).length;
    };
    const before = new Map(sections.current.map((s) => [s.id, s]));
    const levels = found.map((h) => Number(h.tagName[1]) || 2);
    const highest = Math.min(...levels);
    sections.current = found.map((h, i) => {
      const top = h.getBoundingClientRect().top - base;
      const next = found[i + 1] ? found[i + 1].getBoundingClientRect().top - base : end;
      return { id: h.id, label: h.dataset.short ?? h.textContent ?? "", level: levels[i] - highest, el: h, top, height: Math.max(1, next - top), words: words(h, found[i + 1]), ink: before.get(h.id)?.ink ?? new Float32Array(SLICES) };
    });
    view.current = { ...view.current, scroller, end };
    setList((was) => (was.length === sections.current.length && was.every((w, i) => w.id === sections.current[i].id && w.label === sections.current[i].label) ? was : sections.current.map(({ id, label, level }) => ({ id, label, level }))));
  }, [article, headings]);

  /** Puts the ink and the frame where they belong. */
  const paint = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const lines = [...el.querySelectorAll<HTMLElement>("[data-slot='moon-contents-ink']")];
    const { from, tall } = view.current;
    let a: number | null = null;
    let b: number | null = null;
    sections.current.forEach((s, i) => {
      const line = lines[i];
      if (!line) return;
      const stops = Array.from(s.ink, (v, k) => `rgb(from var(--foreground) r g b / ${(v * 0.94).toFixed(2)}) ${((k + 0.5) / SLICES) * 100}%`);
      line.style.backgroundImage = `linear-gradient(${bar ? (getComputedStyle(el).direction === "rtl" ? "to left" : "to right") : "to bottom"}, ${stops.join(", ")})`;
      const track = line.parentElement!;
      const start = bar ? track.offsetLeft : track.offsetTop;
      const size = bar ? track.offsetWidth : track.offsetHeight;
      const place = (y: number) => start + clamp((y - s.top) / s.height, 0, 1) * size;
      if (from < s.top + s.height && from + tall > s.top) {
        a ??= place(from);
        b = place(from + tall);
      }
    });
    if (frame.current) {
      const shown = a !== null && b !== null;
      frame.current.style.opacity = shown ? "1" : "0";
      if (shown) {
        frame.current.style.translate = bar ? `${a}px 0` : `0 ${a}px`;
        frame.current.style[bar ? "width" : "height"] = `${Math.max(6, b! - a!)}px`;
      }
    }
  }, [bar]);

  const count = useCallback(() => {
    const all = sections.current;
    const full = all.filter((s) => shareOf(s) > 0.8).map((s) => s.id);
    setDone((was) => {
      const fresh = full.filter((id) => !was.includes(id));
      if (!fresh.length && was.length === full.length) return was;
      fresh.forEach((id) => told.current?.(id));
      return full;
    });
    const words = all.reduce((sum, s) => sum + s.words * (1 - shareOf(s)), 0);
    setLeft(all.length ? (words < pace * 0.12 ? 0 : Math.max(1, Math.round(words / pace))) : null);
  }, [pace]);

  /** Lets the ink soak in where the page is resting. Stops itself when there is nothing left to do. */
  const soak = useCallback(() => {
    if (timer.current) return;
    timer.current = window.setInterval(() => {
      if (performance.now() < jumping.current) return;
      const { from, tall } = view.current;
      let more = false;
      for (const s of sections.current) {
        if (s.top > from + tall || s.top + s.height < from) continue;
        for (let k = 0; k < SLICES; k++) {
          if (s.ink[k] >= 1) continue;
          const y = (s.top + (s.height * (k + 0.5)) / SLICES - from) / tall;
          if (y < 0 || y > 0.97) continue;
          // the top of the screen is read first, and what is lower waits its turn
          s.ink[k] = Math.min(1, s.ink[k] + TICK / (650 + 3400 * y));
          more = true;
        }
      }
      paint();
      count();
      if (more && !document.hidden) return;
      clearInterval(timer.current);
      timer.current = 0;
    }, TICK);
  }, [paint, count]);

  const look = useCallback(() => {
    const { scroller, end } = view.current;
    const from = scroller ? scroller.scrollTop : window.scrollY;
    const tall = scroller ? scroller.clientHeight : window.innerHeight;
    view.current.from = from;
    view.current.tall = tall;
    const all = sections.current;
    const last = from + tall >= end - 4;
    let i = 0;
    all.forEach((s, k) => {
      if (s.top <= from + Math.max(offset + 8, tall * 0.28)) i = k;
    });
    if (performance.now() > jumping.current) chosen.current = null;
    const asked = all.findIndex((s) => s.id === chosen.current);
    setNow(asked >= 0 ? asked : last ? all.length - 1 : i);
    // reached once, it counts until they have clearly gone back up
    setAtEnd((was) => last || (was && from + tall > end - tall * 0.45));
    // read on from there, and the way back is no longer wanted
    if (way.current && performance.now() > jumping.current && Math.abs(from - way.current.to) > tall * 0.6) setBack(null);
    paint();
    soak();
  }, [offset, paint, soak]);

  // the article may come after this in the page, so it is looked for once everything is there
  useLayoutEffect(measure, [measure]);
  useEffect(measure, [measure]);
  useLayoutEffect(() => {
    if (!list.length) return;
    look();
    count();
    const target: HTMLElement | Window = view.current.scroller ?? window;
    target.addEventListener("scroll", look, { passive: true });
    document.addEventListener("visibilitychange", soak);
    const o = new ResizeObserver(() => {
      measure();
      look();
    });
    if (article.current) o.observe(article.current);
    if (root.current) o.observe(root.current);
    return () => {
      target.removeEventListener("scroll", look);
      document.removeEventListener("visibilitychange", soak);
      o.disconnect();
      clearInterval(timer.current);
      timer.current = 0;
    };
  }, [list, look, measure, count, soak, article]);

  const travel = (y: number) => {
    const { scroller } = view.current;
    // nothing is read on the way
    jumping.current = performance.now() + (calm() ? 60 : 900);
    (scroller ?? window).scrollTo({ top: Math.max(0, y), behavior: calm() ? "auto" : "smooth" });
  };
  const jump = (id: string) => {
    const s = sections.current.find((x) => x.id === id);
    if (!s) return;
    const { from, tall } = view.current;
    const here = sections.current[now];
    const y = s.top - offset;
    // from the middle of something: leave a way back to it
    setBack(here && here.id !== id && from > sections.current[0].top - tall * 0.5 && Math.abs(y - from) > tall * 0.5 ? { y: from, to: Math.max(0, Math.min(y, view.current.end - tall)), id: here.id } : null);
    travel(y);
    chosen.current = id;
    setNow(sections.current.indexOf(s));
    setOpen(false);
    if (hash) history.replaceState(history.state, "", `#${id}`);
    if (!s.el.hasAttribute("tabindex")) s.el.tabIndex = -1;
    s.el.focus({ preventScroll: true });
  };

  // it is offered for a while, and then makes way for anything that was skipped
  useEffect(() => {
    if (!back) return;
    const t = window.setTimeout(() => setBack(null), 14000);
    return () => clearTimeout(t);
  }, [back]);
  const missed = atEnd ? list.find((x, i) => i < now && !done.includes(x.id)) : undefined;
  const foot = back ? (
    <button
      type="button"
      className="moon-contents-back"
      onClick={() => {
        travel(back.y);
        // and the list goes back with it
        chosen.current = back.id;
        setNow(sections.current.findIndex((s) => s.id === back.id));
        setBack(null);
      }}
    >
      <CornerUpLeft aria-hidden />
      <span>Back where you were</span>
    </button>
  ) : missed ? (
    <button type="button" className="moon-contents-back" onClick={() => jump(missed.id)}>
      <CornerUpLeft aria-hidden />
      <span>Skipped: {missed.label}</span>
    </button>
  ) : left !== null ? (
    <span className="moon-contents-left">{left === 0 ? "All read" : `${left} min left`}</span>
  ) : null;

  const links = (
    <ol className="moon-contents-list">
      {list.map((s, i) => (
        <li key={s.id} style={{ "--moon-contents-level": s.level } as React.CSSProperties}>
          {!bar && (
            <span aria-hidden className="moon-contents-track">
              <span data-slot="moon-contents-ink" className="moon-contents-ink" />
            </span>
          )}
          <a
            href={`#${s.id}`}
            aria-current={i === now ? "location" : undefined}
            data-read={done.includes(s.id) ? "" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              jump(s.id);
            }}
          >
            {s.label}
            {done.includes(s.id) && <span className="sr-only">, read</span>}
          </a>
        </li>
      ))}
    </ol>
  );

  if (bar)
    return (
      <nav
        ref={root}
        aria-label={title}
        data-slot="moon-contents"
        data-layout="bar"
        className={cn("moon-contents", className)}
        onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), setOpen(false))}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        {...props}
      >
        <button type="button" aria-expanded={open} aria-controls={panel} className="moon-contents-button" onClick={() => setOpen(!open)}>
          <span className="moon-contents-now">{list[now]?.label ?? title}</span>
          <span className="moon-contents-left">{left === null ? "" : left === 0 ? "All read" : `${left} min left`}</span>
          <ChevronDown aria-hidden />
        </button>
        <span aria-hidden className="moon-contents-spine">
          {list.map((s, i) => (
            <span key={s.id} className="moon-contents-track" style={{ flexGrow: Math.max(sections.current[i]?.height ?? 1, 60) }}>
              <span data-slot="moon-contents-ink" className="moon-contents-ink" />
            </span>
          ))}
          <span ref={frame} className="moon-contents-frame" />
        </span>
        <div id={panel} hidden={!open} className="moon-contents-panel">
          {links}
          {(back || missed) && foot}
        </div>
      </nav>
    );
  return (
    <nav ref={root} aria-label={title} data-slot="moon-contents" data-layout="list" className={cn("moon-contents", className)} {...props}>
      <p className="moon-contents-title">{title}</p>
      <div className="moon-contents-body">
        <span ref={frame} aria-hidden className="moon-contents-frame" />
        {links}
      </div>
      <div className="moon-contents-foot">{foot}</div>
    </nav>
  );
}
