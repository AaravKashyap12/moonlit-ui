"use client";

import { ArrowDown, FoldVertical, Search, UnfoldVertical } from "lucide-react";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./log-viewer.css";

/*
 * Log viewer that folds what repeats.
 *
 * Most of a log is a few sentences said hundreds of times with different numbers in them.
 * Fold it and each sentence is written once: the lines slide together, what differed
 * between them becomes a gap that says how it varied, and a strip shows when each one was
 * said. All the strips share one stretch of time, so things that happened together line
 * up. What is left is short enough to read, and something new stands out by being new.
 *
 * Two lines are the same if they match once numbers, ids and quoted words are taken out.
 */

export type LogLevel = "error" | "warn" | "info" | "debug";
export type LogLine = {
  id: string;
  /** When: an ISO time, or milliseconds. */
  at: string | number;
  level: LogLevel;
  text: string;
};

export type LogViewerProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Oldest first. Add new ones to the end. */
  lines: LogLine[];
  /** Names the log for assistive technology. */
  label: string;
  /** Lines that say the same thing are written once. Controlled. */
  folded?: boolean;
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  /** Height of the list in pixels. */
  height?: number;
  locale?: string;
  /** Shown when there is nothing to show. */
  empty?: React.ReactNode;
};

const LEVELS: { id: LogLevel; one: string; many: string }[] = [
  { id: "error", one: "error", many: "errors" },
  { id: "warn", one: "warning", many: "warnings" },
  { id: "info", one: "info", many: "info" },
  { id: "debug", one: "debug", many: "debug" },
];
const RAW = 24;
const PAD = 6;
/** Older lines than this are counted but not drawn one by one. */
const MOST = 1500;
/** Quoted words, long ids, then numbers. What is left is the sentence. */
const VARIES = /"[^"]*"|\b[0-9a-f]{8}-[0-9a-f-]{27}\b|\b(?=[a-z]*\d)[0-9a-f]{7,}\b|\d+(?:[.:]\d+)*/gi;
const MEASURE = /^\s?(ms|s|sec|seconds?|min|minutes?|h|hours?|days?|b|kb|mb|gb|x|rows?|items?|pages?|bytes?|times?|tr(?:y|ies)|attempts?|retries)\b|^%/i;

type Shape = { key: string; fixed: string[]; varied: string[] };
const seenShapes = new Map<string, Shape>();
function shapeOf(line: LogLine): Shape {
  const known = seenShapes.get(line.text);
  if (known) return known;
  const fixed: string[] = [];
  const varied: string[] = [];
  let end = 0;
  for (const m of line.text.matchAll(VARIES)) {
    fixed.push(line.text.slice(end, m.index));
    varied.push(m[0]);
    end = m.index + m[0].length;
  }
  fixed.push(line.text.slice(end));
  const shape = { key: fixed.join("\u0000"), fixed, varied };
  if (seenShapes.size > 5000) seenShapes.clear();
  seenShapes.set(line.text, shape);
  return shape;
}

type Kind = { key: string; level: LogLevel; lines: LogLine[]; fixed: string[]; slots: { plain?: string; varied?: string }[] };
/** One entry for each sentence, in the order they were first said. */
function kindsOf(lines: LogLine[]): Kind[] {
  const found = new Map<string, { level: LogLevel; lines: LogLine[]; fixed: string[]; values: Set<string>[] }>();
  for (const line of lines) {
    const shape = shapeOf(line);
    const key = `${line.level} ${shape.key}`;
    let kind = found.get(key);
    if (!kind) found.set(key, (kind = { level: line.level, lines: [], fixed: shape.fixed, values: shape.varied.map(() => new Set()) }));
    kind.lines.push(line);
    shape.varied.forEach((v, i) => kind.values[i]!.add(v));
  }
  return [...found].map(([key, k]) => ({
    key,
    level: k.level,
    lines: k.lines,
    fixed: k.fixed,
    slots: k.values.map((set, i) => {
      if (set.size === 1) return { plain: [...set][0]! };
      const numbers = [...set].map(Number);
      // an amount has a unit after it, so its range means something; an id only has a count
      if (MEASURE.test(k.fixed[i + 1] ?? "") && numbers.every(Number.isFinite)) return { varied: `${Math.min(...numbers)} to ${Math.max(...numbers)}` };
      return { varied: `${set.size} different` };
    }),
  }));
}

const watchMotion = (told: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", told);
  return () => query.removeEventListener("change", told);
};
const ms = (at: string | number) => (typeof at === "number" ? at : Date.parse(at));

/** When each line of a kind was said, along the whole of the log. */
const Strip = memo(function Strip({ times, from, to, level }: { times: number[]; from: number; to: number; level: LogLevel }) {
  const span = Math.max(1, to - from);
  // one mark for each place along it that can be told apart
  const marks = [...new Set(times.map((t) => Math.round(((t - from) / span) * 200)))];
  return (
    <svg className="moon-log-strip" data-level={level} viewBox="0 0 202 12" preserveAspectRatio="none" aria-hidden focusable="false">
      <path d={marks.map((x) => `M${x + 1} 1V11`).join("")} />
    </svg>
  );
});

function Marked({ text, find }: { text: string; find: string }) {
  if (!find) return text;
  const at = text.toLowerCase().indexOf(find.toLowerCase());
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + find.length)}</mark>
      <Marked text={text.slice(at + find.length)} find={find} />
    </>
  );
}

/**
 * A log you can follow, search and fold. Pass it the lines; add to the end as more arrive.
 */
export function LogViewer({
  lines,
  label,
  folded: foldedProp,
  defaultFolded = false,
  onFoldedChange,
  height = 344,
  locale = "en-GB",
  empty = "Nothing logged yet",
  className,
  ...props
}: LogViewerProps) {
  const still = useSyncExternalStore(watchMotion, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const clock = useMemo(() => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: "UTC" }), [locale]);
  const [own, setOwn] = useState(defaultFolded);
  const folded = foldedProp ?? own;
  const [hidden, setHidden] = useState<LogLevel[]>([]);
  const [find, setFind] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const counts = useMemo(() => {
    const out: Record<LogLevel, number> = { error: 0, warn: 0, info: 0, debug: 0 };
    for (const l of lines) out[l.level]++;
    return out;
  }, [lines]);
  const shown = useMemo(() => {
    const wanted = find.trim().toLowerCase();
    return lines.filter((l) => !hidden.includes(l.level) && (!wanted || l.text.toLowerCase().includes(wanted)));
  }, [lines, hidden, find]);
  const kinds = useMemo(() => kindsOf(shown), [shown]);
  const drawn = shown.length > MOST ? shown.slice(-MOST) : shown;
  const from = lines.length ? ms(lines[0]!.at) : 0;
  const to = lines.length ? ms(lines[lines.length - 1]!.at) : 1;

  /* ---- staying with the newest line, but only while you are there ---- */
  const box = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [missed, setMissed] = useState(0);
  const count = useRef(shown.length);
  useLayoutEffect(() => {
    const el = box.current;
    const more = shown.length - count.current;
    count.current = shown.length;
    if (!el || folded) return;
    if (following.current) el.scrollTop = el.scrollHeight;
    else if (more > 0) setMissed((m) => m + more);
  }, [shown.length, folded]);
  // the list can also change size by itself, as when a font arrives: that is not somebody scrolling away
  useEffect(() => {
    const el = box.current;
    if (!el || folded) return;
    const watch = new ResizeObserver(() => {
      if (following.current) el.scrollTop = el.scrollHeight;
    });
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => watch.disconnect();
  }, [folded]);
  const toEnd = () => {
    following.current = true;
    setMissed(0);
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: still ? "auto" : "smooth" });
  };

  /* ---- folding: every line you can see slides to the sentence it is one of ---- */
  type Moving = { id: string; line: LogLine; from: number; to: number };
  const [moving, setMoving] = useState<{ way: "in" | "out"; list: Moving[] } | null>(null);
  const top = (el: Element) => el.getBoundingClientRect().top - box.current!.getBoundingClientRect().top;
  const turn = (next: boolean) => {
    setOpen(null);
    if (foldedProp === undefined) setOwn(next);
    onFoldedChange?.(next);
  };
  /** Where things stood when last drawn, so it folds the same way whether it was pressed or told to. */
  const stood = useRef({ lines: drawn, kinds: new Map<string, number>(), scroll: 0 });
  const lastFolded = useRef(folded);
  useLayoutEffect(() => {
    const el = box.current;
    if (lastFolded.current === folded || !el) return;
    lastFolded.current = folded;
    const was = stood.current;
    const wasAt = folded ? new Map(was.lines.map((l, i) => [l.id, PAD + i * RAW - was.scroll])) : new Map([...was.kinds].map(([k, y]) => [k, y - was.scroll]));
    if (folded) el.scrollTop = 0;
    else {
      following.current = true;
      el.scrollTop = el.scrollHeight;
    }
    if (still) return;
    const now = new Map<string, number>();
    for (const row of el.querySelectorAll<HTMLElement>("[data-row]")) now.set(row.dataset.row!, top(row));
    const list: Moving[] = [];
    for (const line of drawn) {
      const kind = `${line.level} ${shapeOf(line).key}`;
      const a = wasAt.get(folded ? line.id : kind);
      const b = now.get(folded ? kind : line.id);
      const seen = folded ? a : b; // only lines that can be seen, before or after
      if (a === undefined || b === undefined || seen === undefined || seen < -RAW || seen > el.clientHeight) continue;
      list.push({ id: line.id, line, from: a, to: b });
    }
    setMoving({ way: folded ? "in" : "out", list: list.slice(-40) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folded]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const kinds = new Map<string, number>();
    if (folded) for (const row of el.querySelectorAll<HTMLElement>("[data-row]")) kinds.set(row.dataset.row!, row.offsetTop);
    stood.current = { lines: drawn, kinds, scroll: el.scrollTop };
  });
  useEffect(() => {
    if (!moving) return;
    const id = window.setTimeout(() => setMoving(null), 640);
    return () => window.clearTimeout(id);
  }, [moving]);

  // what has just been opened is brought into view, if it opened below the edge
  useEffect(() => {
    if (open === null) return;
    const el = box.current;
    const row = [...(el?.querySelectorAll<HTMLElement>("[data-row]") ?? [])].find((r) => r.dataset.row === open);
    if (!el || !row) return;
    const over = top(row) + row.offsetHeight - el.clientHeight + 6;
    if (over > 0) el.scrollBy({ top: Math.min(over, top(row)), behavior: still ? "auto" : "smooth" });
  }, [open, still]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const rows = [...box.current!.querySelectorAll<HTMLElement>("[data-row] > button")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? rows.length - 1 : at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (to === undefined || !rows.length) return;
    e.preventDefault();
    rows[Math.min(rows.length - 1, Math.max(0, to))]?.focus();
  };
  const face = (line: LogLine) => (
    <>
      <time className="moon-log-time">{clock.format(ms(line.at))}</time>
      <span className="moon-log-level" data-level={line.level}>
        {line.level}
      </span>
      <span className="moon-log-text">
        <Marked text={line.text} find={find.trim()} />
      </span>
    </>
  );

  return (
    <section data-slot="moon-log" aria-label={label} className={cn("moon-log min-w-0", className)} {...props}>
      <div className="moon-log-bar">
        <label className="moon-log-find">
          <Search aria-hidden />
          <input type="search" placeholder="Find" aria-label="Find in the log" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
        <div role="group" aria-label="Show" className="flex gap-1 empty:hidden">
          {LEVELS.filter((l) => counts[l.id]).map((l) => (
            <button key={l.id} type="button" className="moon-log-show moon-target" data-level={l.id} aria-pressed={!hidden.includes(l.id)} aria-label={`${counts[l.id]} ${counts[l.id] === 1 ? l.one : l.many}`} onClick={() => setHidden((h) => (h.includes(l.id) ? h.filter((x) => x !== l.id) : [...h, l.id]))}>
              <i aria-hidden />
              {counts[l.id].toLocaleString(locale)}
              <span className="moon-log-word">{counts[l.id] === 1 ? l.one : l.many}</span>
            </button>
          ))}
        </div>
        <button type="button" className="moon-log-fold moon-target" disabled={!lines.length} aria-pressed={folded} onClick={() => turn(!folded)}>
          {folded ? <UnfoldVertical aria-hidden /> : <FoldVertical aria-hidden />}
          {folded ? "Unfold" : "Fold repeats"}
        </button>
      </div>
      <div className="moon-log-frame">
        <div
          ref={box}
          dir="ltr"
          tabIndex={0}
          role="log"
          aria-live="off"
          aria-label={folded ? `${label}, folded: ${kinds.length} kinds of line` : label}
          className="moon-log-list"
          style={{ height }}
          data-moving={moving?.way}
          onKeyDown={onKeyDown}
          onScroll={(e) => {
            const el = e.currentTarget;
            const up = el.scrollTop < stood.current.scroll - 1;
            stood.current.scroll = el.scrollTop;
            // only going up lets go of the end; reaching it again takes hold
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 12) following.current = true;
            else if (up) following.current = false;
            if (following.current) setMissed(0);
          }}
        >
          {!shown.length && <p className="moon-log-empty">{lines.length ? "Nothing matches" : empty}</p>}
          {folded
            ? kinds.map((k) => {
                const isOpen = open === k.key;
                const n = k.lines.length;
                return (
                  <div key={k.key} data-row={k.key} className="moon-log-kind" data-level={k.level}>
                    <button type="button" tabIndex={-1} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : k.key)}>
                      <span className="moon-log-level" data-level={k.level}>
                        {k.level}
                      </span>
                      <span className="moon-log-sentence">
                        {k.fixed.map((f, i) => (
                          <span key={i}>
                            <Marked text={f} find={find.trim()} />
                            {k.slots[i] && (k.slots[i]!.plain !== undefined ? k.slots[i]!.plain : <em>{k.slots[i]!.varied}</em>)}
                          </span>
                        ))}
                      </span>
                      <Strip times={k.lines.map((l) => ms(l.at))} from={from} to={to} level={k.level} />
                      <span className="moon-log-times">
                        {n === 1 ? "once" : `×${n.toLocaleString(locale)}`}
                        <span className="sr-only">, last at {clock.format(ms(k.lines[n - 1]!.at))}</span>
                      </span>
                    </button>
                    {isOpen && (
                      <ol className="moon-log-each">
                        {k.lines.slice(-6).map((l) => (
                          <li key={l.id}>
                            <time className="moon-log-time">{clock.format(ms(l.at))}</time>
                            <span className="moon-log-text">{l.text}</span>
                          </li>
                        ))}
                        {n > 6 && <li className="moon-log-earlier">and {(n - 6).toLocaleString(locale)} before</li>}
                      </ol>
                    )}
                  </div>
                );
              })
            : drawn.map((line) => (
                <div key={line.id} data-row={line.id} className="moon-log-line" data-level={line.level} data-open={open === line.id || undefined}>
                  <button type="button" tabIndex={-1} aria-expanded={open === line.id} onClick={() => setOpen((o) => (o === line.id ? null : line.id))}>
                    {face(line)}
                  </button>
                </div>
              ))}
        </div>
        {moving && (
          <div aria-hidden className="moon-log-moving">
            {moving.list.map((m) => (
              <div key={m.id} className="moon-log-line" data-level={m.line.level} data-way={moving.way} style={{ "--from": `${m.from}px`, "--to": `${m.to}px` } as React.CSSProperties}>
                <span>{face(m.line)}</span>
              </div>
            ))}
          </div>
        )}
        {!folded && missed > 0 && (
          <button type="button" className="moon-log-new" onClick={toEnd}>
            {missed.toLocaleString(locale)} new <ArrowDown aria-hidden />
          </button>
        )}
      </div>
      <p className="moon-log-foot">
        <span hidden={!lines.length}>
          <b>{shown.length.toLocaleString(locale)}</b> {shown.length === 1 ? "line" : "lines"}, <b>{kinds.length.toLocaleString(locale)}</b> {kinds.length === 1 ? "kind" : "kinds"}
        </span>
        {folded && lines.length > 1 && (
          <span className="moon-log-span">
            <time>{clock.format(from)}</time>
            <time>{clock.format(to)}</time>
          </span>
        )}
      </p>
    </section>
  );
}
