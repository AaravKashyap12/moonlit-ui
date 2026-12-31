"use client";

import { Popover } from "@base-ui/react/popover";
import { Check, Copy, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./highlighter.css";

/*
 * Highlighter: felt-tip ink on real text.
 *
 * Highlight marks a phrase you have chosen. Highlighter hands the pens to the reader: pick one up, go
 * over the words, and the ink follows the hand along the line, then settles to the ends of the words it
 * touched. What is kept is not a drawing but the words, so a mark stays on them when the page is set in
 * another width, and can be saved, copied and put back.
 *
 * The ink is drawn a line at a time from the text's own measurements: slanted where the tip is cut,
 * a little darker at the edges and where the pen stopped, faintly streaked along the stroke. It lies
 * under the letters. Two inks over one another mix, as they do on paper: yellow and blue make green.
 */

export type HighlightColor = "yellow" | "green" | "blue" | "pink";
const COLORS: HighlightColor[] = ["yellow", "green", "blue", "pink"];

type Line = { x: number; y: number; w: number; h: number };
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ the ink */

/** A steady wander along the page, so a stroke does not change its edge as it grows. */
function wander(x: number, seed: number) {
  const n = (i: number) => {
    const s = Math.sin((i + seed * 17.3) * 91.17) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(x);
  const f = x - i;
  const k = f * f * (3 - 2 * f);
  return n(i) * (1 - k) + n(i + 1) * k;
}

function stroke({ x, w, h }: Line, seed: number) {
  const cut = Math.min(h * 0.17, w * 0.4);
  const n = Math.max(1, Math.round(w / 46));
  const lean = wander(seed, 3) * Math.min(1.3, w * 0.006);
  const top: [number, number][] = [];
  const low: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const at = (x + w * f) / 46;
    top.push([cut + (w - cut) * f, 1.4 + wander(at, seed) * 0.75 + lean * (0.5 - f)]);
    low.push([(w - cut) * f, h - 1.4 + wander(at, seed + 5) * 0.75 + lean * (0.5 - f)]);
  }
  const run = (p: [number, number][]) => p.slice(1).map(([px, py], i) => {
    const [ax, ay] = p[i];
    const m = (ax + px) / 2;
    return `C${m.toFixed(1)} ${ay.toFixed(2)} ${m.toFixed(1)} ${py.toFixed(2)} ${px.toFixed(1)} ${py.toFixed(2)}`;
  }).join("");
  const back = [...low].reverse();
  const r = Math.min(2.2, w / 4);
  return `M${(top[0][0] + r).toFixed(1)} ${top[0][1].toFixed(2)}${run([[top[0][0] + r, top[0][1]], ...top.slice(1)])}q1.4 .2 1 1.8L${(back[0][0] + 0.6).toFixed(1)} ${(back[0][1] - 1.6).toFixed(2)}q-.4 1.5 -1.8 1.6${run([[back[0][0] - 1.2, back[0][1]], ...back.slice(1)])}q-1.5 -.2 -1 -1.8L${(top[0][0] - 0.4).toFixed(1)} ${(top[0][1] + 1.6).toFixed(2)}q.5 -1.5 ${(r + 0.4).toFixed(1)} -1.6Z`;
}

/** How long a stroke this wide takes: a hand is quick over a long line, but never instant. */
const pace = (w: number) => 260 + w * 0.92;

function Ink({ lines, color, seed, run, wait = 0, faint }: { lines: Line[]; color: HighlightColor; seed: number; run?: boolean; wait?: number; faint?: boolean }) {
  const id = useId();
  let at = wait;
  return lines.map((l, i) => {
    const long = pace(l.w);
    const style = { left: l.x, top: l.y, width: l.w, height: l.h, "--ink-long": `${Math.round(long)}ms`, "--ink-wait": `${Math.round(at)}ms` } as React.CSSProperties;
    at += long * 0.82 + 70;
    const d = stroke(l, seed + i * 3);
    const key = `${id}${i}`;
    return (
      <svg key={i} className="moon-ink" data-color={color} data-run={run || undefined} data-faint={faint || undefined} style={style} width={l.w} height={l.h} aria-hidden focusable="false">
        <defs>
          <clipPath id={`${key}c`}><path d={d} /></clipPath>
          <linearGradient id={`${key}g`} x1="0" x2={l.w} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.75" />
            <stop offset={Math.min(0.4, 9 / l.w)} stopColor="currentColor" stopOpacity="0" />
            <stop offset={Math.max(0.6, 1 - 13 / l.w)} stopColor="currentColor" stopOpacity="0" />
            <stop offset="1" stopColor="currentColor" />
          </linearGradient>
        </defs>
        <path d={d} className="moon-ink-coat" />
        <g clipPath={`url(#${key}c)`} fill="none" stroke="currentColor">
          <path d={d} strokeWidth={Math.min(1.7, 0.7 + l.h / 60)} opacity={Math.min(0.5, 0.16 + l.h / 130)} />
          {[0.2, 0.36, 0.55, 0.71, 0.86].map((f, j) => {
            const y = l.h * (f + wander(seed + j, 9) * 0.05);
            const drift = wander(seed + j, 4) * 1.6;
            return <path key={j} d={`M0 ${y.toFixed(1)}Q${(l.w / 2).toFixed(0)} ${(y + drift).toFixed(1)} ${l.w} ${y.toFixed(1)}`} strokeWidth={(0.7 + Math.abs(wander(seed + j, 2)) * 1.8) * Math.min(1, l.h / 34)} opacity={(0.05 + Math.abs(wander(seed + j, 6)) * 0.24) * Math.min(1, l.h / 34)} />;
          })}
          <rect width={l.w} height={l.h} fill={`url(#${key}g)`} stroke="none" opacity={Math.min(0.8, 0.3 + l.h / 90)} />
        </g>
      </svg>
    );
  });
}

/** The lines a stretch of text is set on, measured from `origin`, as the pen would cover them. */
function linesOf(range: Range, origin: DOMRect, spill = 3): Line[] {
  const rows: { l: number; r: number; t: number; b: number }[] = [];
  for (const c of range.getClientRects()) {
    if (c.width < 1 || c.height < 4) continue;
    const mid = (c.top + c.bottom) / 2;
    const row = rows.find((q) => mid > q.t && mid < q.b);
    if (row) {
      row.l = Math.min(row.l, c.left);
      row.r = Math.max(row.r, c.right);
      if (c.height < row.b - row.t) [row.t, row.b] = [Math.min(row.t, c.top), Math.max(row.b, c.bottom)];
    } else rows.push({ l: c.left, r: c.right, t: c.top, b: c.bottom });
  }
  const el = range.startContainer.parentElement;
  const lead = el ? parseFloat(getComputedStyle(el).lineHeight) || Infinity : Infinity;
  const same = rows.length > 1 ? Math.min(lead, ...rows.slice(1).map((r, i) => Math.abs(r.t - rows[i].t)).filter((d) => d > 6)) : lead;
  return rows.map(({ l, r, t, b }) => {
    const h = Math.min((b - t) * 1.0, same - 1.5);
    return { x: l - origin.left - spill, y: (t + b) / 2 - origin.top - h / 2 + 0.5, w: r - l + spill * 2, h };
  });
}

/* ------------------------------------------------------------------ one phrase */

export type HighlightProps = React.ComponentProps<"mark"> & {
  color?: HighlightColor;
  /** When the ink goes on: as the words come into view, at once with no movement, or when you say. */
  on?: "view" | "still" | boolean;
  /** Milliseconds to wait first, so several can follow one another. */
  delay?: number;
};

/** Marks a phrase in a sentence of yours. It may wrap over as many lines as it likes. */
export function Highlight({ color = "yellow", on = "view", delay = 0, className, children, ...props }: HighlightProps) {
  const el = useRef<HTMLElement>(null);
  const zero = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [seen, setSeen] = useState(on === "still");
  const shown = typeof on === "boolean" ? on : seen;

  useIsoLayout(() => {
    const mark = el.current!;
    const measure = () => {
      const range = document.createRange();
      range.selectNodeContents(mark);
      range.setStartAfter(zero.current!);
      setLines(linesOf(range, zero.current!.getBoundingClientRect(), 4));
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(mark.closest("p, h1, h2, h3, h4, li, blockquote, div") ?? mark);
    void document.fonts?.ready.then(measure);
    return () => size.disconnect();
  }, [children]);

  useEffect(() => {
    if (on !== "view" || seen) return;
    const look = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -12% 0px", threshold: 0.6 });
    look.observe(el.current!);
    return () => look.disconnect();
  }, [on, seen]);

  return (
    <mark ref={el} data-slot="moon-highlight" className={cn("moon-highlight", className)} {...props}>
      <span ref={zero} className="moon-highlight-zero" aria-hidden>
        {shown && <Ink lines={lines} color={color} seed={7} run={on !== "still"} wait={delay} />}
      </span>
      {children}
    </mark>
  );
}

/* ------------------------------------------------------------------ the reader's own */

export type HighlighterMark = {
  id: string;
  /** Where it is in the text: letters from the beginning. */
  start: number;
  end: number;
  color: HighlightColor;
  /** The words themselves. */
  text: string;
};

export type HighlighterProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** What is being read: names the text for people who can't see it. */
  label: string;
  marks?: HighlighterMark[];
  defaultMarks?: HighlighterMark[];
  /** Every mark, whenever one is made, changed or taken away. Keep it and hand it back as `defaultMarks`. */
  onMarksChange?: (marks: HighlighterMark[]) => void;
  colors?: HighlightColor[];
  /** The pen already in hand. */
  defaultPen?: HighlightColor | null;
  /** The tray of pens under the text. */
  tray?: boolean;
};

const NAMES: Record<HighlightColor, string> = { yellow: "Yellow", green: "Green", blue: "Blue", pink: "Pink" };
type Draft = { from: number; to: number; x: number; lines: Line[] };

/** Text nodes in order, with how many letters come before each. */
function nodesIn(root: HTMLElement) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list: { node: Text; at: number }[] = [];
  let at = 0;
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    list.push({ node: n, at });
    at += n.length;
  }
  return { list, length: at };
}
function rangeOf(root: HTMLElement, start: number, end: number) {
  const { list } = nodesIn(root);
  const find = (o: number, last: boolean) => list.find((n) => (last ? o <= n.at + n.node.length : o < n.at + n.node.length)) ?? list[list.length - 1];
  if (!list.length) return null;
  const a = find(start, false);
  const b = find(end, true);
  const r = document.createRange();
  r.setStart(a.node, Math.max(0, Math.min(a.node.length, start - a.at)));
  r.setEnd(b.node, Math.max(0, Math.min(b.node.length, end - b.at)));
  return r;
}
function offsetOf(root: HTMLElement, node: Node, offset: number) {
  const r = document.createRange();
  r.selectNodeContents(root);
  r.setEnd(node, offset);
  return r.toString().length;
}
type CaretDoc = Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
function letterAt(root: HTMLElement, x: number, y: number) {
  const d = document as CaretDoc;
  const p = d.caretPositionFromPoint?.(x, y);
  const r = p ? null : d.caretRangeFromPoint?.(x, y);
  const node = p?.offsetNode ?? r?.startContainer;
  const offset = p?.offset ?? r?.startOffset ?? 0;
  return node && root.contains(node) ? offsetOf(root, node, offset) : null;
}
/** The letters, and where one paragraph ends and the next begins: nothing in the text itself says so. */
function textIn(root: HTMLElement) {
  const breaks = new Set<number>();
  const blocks: [number, number][] = [];
  let last: Element | null = null;
  for (const { node, at } of nodesIn(root).list) {
    if (!node.data.trim()) continue;
    let b = node.parentElement!;
    while (b !== root && getComputedStyle(b).display.startsWith("inline")) b = b.parentElement!;
    if (b === last) blocks[blocks.length - 1][1] = at + node.length;
    else {
      breaks.add(at);
      blocks.push([at, at + node.length]);
    }
    last = b;
  }
  const text = root.textContent ?? "";
  const words = (a: number, b: number) => {
    let out = "";
    for (const [s, e] of blocks) if (e > a && s < b) out += `${out ? " " : ""}${text.slice(Math.max(a, s), Math.min(b, e)).replace(/\s+/g, " ").trim()}`;
    return out;
  };
  return { text, breaks, blocks, words };
}
/** Out to the ends of the words it touches. */
function toWords({ text, breaks }: { text: string; breaks: Set<number> }, a: number, b: number): [number, number] {
  let s = Math.min(a, b);
  let e = Math.max(a, b);
  while (s > 0 && !breaks.has(s) && !/\s/.test(text[s - 1])) s--;
  while (e < text.length && !(breaks.has(e) && e > s) && !/\s/.test(text[e])) e++;
  while (s < e && /\s/.test(text[s])) s++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  return [s, e];
}
/** Sentences, kept inside their paragraphs. */
function sentences(root: HTMLElement): [number, number][] {
  const out: [number, number][] = [];
  const all = textIn(root);
  for (const [a, b] of all.blocks) {
    const text = all.text.slice(a, b);
    const parts = typeof Intl !== "undefined" && "Segmenter" in Intl ? [...new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text)].map((s) => [s.index, s.index + s.segment.length]) : [[0, text.length]];
    for (const [s, e] of parts) {
      const [x, y] = toWords(all, a + s, a + e);
      if (y > x) out.push([x, y]);
    }
  }
  return out.sort((p, q) => p[0] - q[0]);
}

/** Text the reader can go over with a pen. */
export function Highlighter({ label, marks: given, defaultMarks, onMarksChange, colors = COLORS, defaultPen = null, tray = true, className, children, ...props }: HighlighterProps) {
  const [own, setOwn] = useState<HighlighterMark[]>(defaultMarks ?? []);
  const marks = given ?? own;
  const [pen, setPen] = useState<HighlightColor | null>(defaultPen);
  const [fresh, setFresh] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [laid, setLaid] = useState<{ id: string; lines: Line[] }[]>([]);
  const [open, setOpen] = useState<{ id: string; rect: DOMRect } | null>(null);
  const [cursor, setCursor] = useState<{ i: number; lines: Line[] } | null>(null);
  const [said, setSaid] = useState("");
  const [copied, setCopied] = useState<"one" | "all" | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const held = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; id: number; x: number; y: number } | null>(null);
  const settle = useRef(0);
  const count = useRef(0);
  const uid = useId();

  const change = useCallback(
    (next: HighlighterMark[]) => {
      if (!given) setOwn(next);
      onMarksChange?.(next);
    },
    [given, onMarksChange],
  );

  const measure = useCallback(() => {
    const root = body.current;
    if (!root) return;
    const origin = page.current!.getBoundingClientRect();
    setLaid(marks.flatMap((m) => {
      const r = rangeOf(root, m.start, m.end);
      return r ? [{ id: m.id, lines: linesOf(r, origin) }] : [];
    }));
  }, [marks]);
  useIsoLayout(() => {
    measure();
    const size = new ResizeObserver(measure);
    size.observe(body.current!);
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      size.disconnect();
    };
  }, [measure, children]);
  useEffect(() => () => cancelAnimationFrame(settle.current), []);

  /** Lays a stroke over these letters. The same ink over itself is one mark; two inks lie over one another. */
  const lay = useCallback(
    (a: number, b: number, color: HighlightColor, wet: boolean) => {
      const all = textIn(body.current!);
      let [start, end] = toWords(all, a, b);
      if (end <= start) return;
      const joined = marks.filter((m) => m.color === color && m.start <= end && m.end >= start);
      for (const m of joined) [start, end] = [Math.min(start, m.start), Math.max(end, m.end)];
      const mark = { id: `${uid}${++count.current}`, start, end, color, text: all.words(start, end) };
      setFresh(wet && !joined.length ? mark.id : null);
      change([...marks.filter((m) => !joined.includes(m)), mark].sort((p, q) => p.start - q.start));
      setSaid(`Marked in ${color}: ${mark.text}`);
    },
    [change, marks, uid],
  );
  const take = useCallback(
    (id: string) => {
      const m = marks.find((k) => k.id === id);
      change(marks.filter((k) => k.id !== id));
      setOpen(null);
      if (m) setSaid(`Mark removed: ${m.text}`);
    },
    [change, marks],
  );

  /* ---- going over the words */
  const draw = (from: number, to: number, x: number | null) => {
    const root = body.current!;
    const origin = page.current!.getBoundingClientRect();
    const r = rangeOf(root, Math.min(from, to), Math.max(from, to));
    if (!r) return [];
    const lines = linesOf(r, origin);
    if (x !== null && lines.length) {
      // on the line under the pen the ink ends at the pen, not at a letter
      const ltr = getComputedStyle(r.endContainer.parentElement!).direction !== "rtl";
      const on = to >= from;
      const l = lines[on ? lines.length - 1 : 0];
      const px = x - origin.left;
      if (on === ltr) l.w = Math.max(2, px - l.x + 2);
      else {
        const right = l.x + l.w;
        l.x = Math.min(px - 2, right - 2);
        l.w = right - l.x;
      }
    }
    return lines;
  };
  const down = (e: React.PointerEvent) => {
    if (!pen || e.button) return;
    const at = letterAt(body.current!, e.clientX, e.clientY);
    if (at === null) return;
    cancelAnimationFrame(settle.current);
    e.preventDefault();
    getSelection()?.removeAllRanges();
    page.current!.setPointerCapture(e.pointerId);
    drag.current = { from: at, id: e.pointerId, x: e.clientX, y: e.clientY };
    held.current?.setAttribute("data-down", "");
    setOpen(null);
    setCursor(null);
  };
  const move = (e: React.PointerEvent) => {
    if (held.current && e.pointerType === "mouse") {
      const o = page.current!.getBoundingClientRect();
      held.current.style.translate = `${e.clientX - o.left}px ${e.clientY - o.top}px`;
      const over = !(e.target as Element).closest?.(".moon-highlighter-tray, .moon-highlighter-menu") || !!drag.current;
      held.current.toggleAttribute("data-over", over);
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const to = letterAt(body.current!, e.clientX, e.clientY);
    if (to === null || (Math.abs(e.clientX - d.x) < 3 && to === d.from)) return;
    setDraft({ from: d.from, to, x: e.clientX, lines: draw(d.from, to, e.clientX) });
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    held.current?.removeAttribute("data-down");
    if (!d || !pen) return;
    const now = draft;
    if (!now || e.type === "pointercancel") {
      setDraft(null);
      if (!now && e.type === "pointerup") press(e);
      return;
    }
    const [a, b] = toWords(textIn(body.current!), now.from, now.to);
    const lines = draw(a, b, null);
    const finish = () => {
      lay(a, b, pen, false);
      setDraft(null);
    };
    if (calm() || b <= a || lines.length !== now.lines.length) return finish();
    // the ends ease out to the words
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 260);
      const q = 1 - (1 - k) ** 3;
      if (k >= 1) return finish();
      setDraft({ ...now, lines: lines.map((l, i) => ({ ...l, x: now.lines[i].x + (l.x - now.lines[i].x) * q, w: now.lines[i].w + (l.w - now.lines[i].w) * q })) });
      settle.current = requestAnimationFrame(step);
    };
    settle.current = requestAnimationFrame(step);
  };
  /** A press on a mark, with or without a pen in hand, opens what can be done with it. */
  const press = (e: React.PointerEvent | React.MouseEvent) => {
    if (!getSelection()?.isCollapsed) return;
    const o = page.current!.getBoundingClientRect();
    const x = e.clientX - o.left;
    const y = e.clientY - o.top;
    const hit = [...laid].reverse().find((m) => m.lines.some((l) => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h));
    if (!hit) return;
    const l = hit.lines.find((q) => y >= q.y && y <= q.y + q.h) ?? hit.lines[0];
    setCopied(null);
    setOpen({ id: hit.id, rect: new DOMRect(o.left + l.x, o.top + l.y, l.w, l.h) });
  };

  const pick = (color: HighlightColor) => {
    // words already selected are marked at once, so a long press or a caret works as well as a pen
    const s = getSelection();
    if (s && !s.isCollapsed && s.rangeCount && body.current!.contains(s.anchorNode) && body.current!.contains(s.focusNode)) {
      const r = s.getRangeAt(0);
      lay(offsetOf(body.current!, r.startContainer, r.startOffset), offsetOf(body.current!, r.endContainer, r.endOffset), color, true);
      s.removeAllRanges();
      return;
    }
    setPen(pen === color ? null : color);
    setSaid(pen === color ? "Pen put down" : `${NAMES[color]} pen in hand`);
  };

  /* ---- by keyboard: a sentence at a time */
  const step = (e: React.KeyboardEvent) => {
    if (e.target !== body.current) return;
    if (e.key === "Escape" && (cursor || pen)) {
      setCursor(null);
      setPen(null);
      return;
    }
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    const list = sentences(body.current!);
    if (!list.length) return;
    if (by && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const i = Math.min(list.length - 1, Math.max(0, cursor ? cursor.i + by : 0));
      const r = rangeOf(body.current!, ...list[i])!;
      setCursor({ i, lines: linesOf(r, page.current!.getBoundingClientRect(), 5) });
      setSaid((body.current!.textContent ?? "").slice(...list[i]));
    } else if ((e.key === "Enter" || e.key === " ") && cursor) {
      const [a, b] = list[cursor.i];
      const same = marks.find((m) => m.start <= a && m.end >= b);
      if (same) take(same.id);
      else lay(a, b, pen ?? colors[0], true);
    } else return;
    e.preventDefault();
  };

  const copy = async (text: string, what: "one" | "all") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setSaid("Copied");
      setTimeout(() => setCopied((c) => (c === what ? null : c)), 1800);
    } catch {
      setSaid("Couldn't copy");
    }
  };
  const one = open ? marks.find((m) => m.id === open.id) : undefined;
  const anchor = useMemo(() => (open ? { getBoundingClientRect: () => open.rect } : undefined), [open]);

  return (
    <div data-slot="moon-highlighter" className={cn("moon-highlighter", className)} {...props}>
      <div ref={page} className="moon-highlighter-page" data-pen={pen ?? undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => held.current?.removeAttribute("data-over")} onClick={(e) => !pen && press(e)}>
        <div className="moon-highlighter-inks" aria-hidden>
          {laid.map(({ id, lines }) => {
            const m = marks.find((k) => k.id === id);
            return m ? <div key={id} data-lit={open?.id === id || undefined}><Ink lines={lines} color={m.color} seed={m.start % 97} run={fresh === id} /></div> : null;
          })}
          {draft && pen && <Ink lines={draft.lines} color={pen} seed={Math.min(draft.from, draft.to) % 97} />}
          {cursor?.lines.map((l, i) => <i key={i} className="moon-highlighter-here" style={{ left: l.x, top: l.y, width: l.w, height: l.h }} />)}
        </div>
        <div ref={body} className="moon-highlighter-text" role="document" aria-label={label} tabIndex={0} data-step={cursor ? "" : undefined} aria-describedby={`${uid}how`} onKeyDown={step} onBlur={() => setCursor(null)}>
          {children}
        </div>
        {pen && (
          <div ref={held} className="moon-highlighter-held" aria-hidden>
            <Pen color={pen} />
          </div>
        )}
      </div>
      <span id={`${uid}how`} className="moon-highlighter-said">Arrow keys go sentence by sentence. Enter marks one, or takes the mark away.</span>

      {tray && (
        <div className="moon-highlighter-tray">
          <div role="group" aria-label="Pens" className="moon-highlighter-pens">
            {colors.map((c) => (
              <button key={c} type="button" aria-label={`${NAMES[c]} pen`} aria-pressed={pen === c} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(c)}>
                <Pen color={c} capped />
              </button>
            ))}
          </div>
          <p className="moon-highlighter-count">{marks.length ? `${marks.length} ${marks.length === 1 ? "mark" : "marks"}` : pen ? "Go over some words" : "Pick up a pen"}</p>
          <button type="button" className="moon-highlighter-copy" disabled={!marks.length} onClick={() => copy(marks.map((m) => m.text).join("\n\n"), "all")}>
            {copied === "all" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied === "all" ? "Copied" : <span>Copy <span className="moon-highlighter-wide">marks</span><span className="moon-highlighter-narrow">{marks.length || ""}</span></span>}
          </button>
        </div>
      )}

      <Popover.Root open={!!one} onOpenChange={(o) => !o && setOpen(null)}>
        <Popover.Portal>
          <Popover.Positioner anchor={anchor} side="top" sideOffset={8} collisionPadding={10} className="moon-highlighter-place">
            <Popover.Popup className="moon-highlighter-menu" aria-label="This mark">
              {colors.map((c) => (
                <button key={c} type="button" className="moon-highlighter-dot" data-color={c} aria-label={NAMES[c]} aria-pressed={one?.color === c} onClick={() => one && change(marks.map((m) => (m.id === one.id ? { ...m, color: c } : m)))} />
              ))}
              <i aria-hidden />
              <button type="button" className="moon-highlighter-act" aria-label="Copy these words" onClick={() => one && copy(one.text, "one")}>{copied === "one" ? <Check aria-hidden /> : <Copy aria-hidden />}</button>
              <button type="button" className="moon-highlighter-act" aria-label="Take this mark away" onClick={() => one && take(one.id)}><Trash2 aria-hidden /></button>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <span role="status" className="moon-highlighter-said">{said}</span>
    </div>
  );
}

/** A pen, drawn standing on its tip. In the tray it wears its cap and stands the other way up. */
function Pen({ color, capped }: { color: HighlightColor; capped?: boolean }) {
  return (
    <svg className="moon-pen" data-color={color} data-capped={capped || undefined} viewBox="0 0 28 104" aria-hidden>
      {capped ? (
        <>
          <path className="moon-pen-barrel" d="M6 46 H22 V104 H6 Z" />
          <path className="moon-pen-light" d="M8.6 46 H11 V104 H8.6 Z" />
          <path className="moon-pen-dim" d="M19 46 H22 V104 H19 Z" />
          <path className="moon-pen-cap" d="M6.9 9 Q7.1 3.4 11 3.2 H17 Q20.9 3.4 21.1 9 L22.6 46 Q22.6 48 20.8 48 H7.2 Q5.4 48 5.4 46 Z" />
          <path className="moon-pen-light" d="M9.3 8 L8.2 45 H10.4 L11 8 Z" />
          <path className="moon-pen-dim" d="M18.4 6 L19.4 47 H22 L20.6 8 Z" />
          <path className="moon-pen-clip" d="M12.6 7.4 H16.4 L16.9 34 Q14.5 36.4 12.1 34 Z" />
          <path className="moon-pen-line" d="M5.7 42 H22.4" />
        </>
      ) : (
        <>
          <path className="moon-pen-tip" d="M9.6 86 H18.4 V95 L9.6 102.6 Z" />
          <path className="moon-pen-collar" d="M8 78 H20 L18.9 88 H9.1 Z" />
          <path className="moon-pen-barrel" d="M5 22 H23 V72 Q23 76 20.6 79 H7.4 Q5 76 5 72 Z" />
          <path className="moon-pen-band" d="M5 30 H23 V62 H5 Z" />
          <path className="moon-pen-end" d="M6.6 14 Q6.8 11 9.4 11 H18.6 Q21.2 11 21.4 14 L23 23 H5 Z" />
          <path className="moon-pen-light" d="M8.2 14 H11 V77 H8.2 Z" />
          <path className="moon-pen-dim" d="M19.4 14 H21.6 L23 23 V72 Q22.8 75 20.9 78 H19.4 Z" />
        </>
      )}
    </svg>
  );
}
