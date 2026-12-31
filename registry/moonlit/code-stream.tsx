"use client";

import { ArrowDown, ArrowUp, Square } from "lucide-react";
import { Fragment, memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { compareLines, type CodeLine } from "./code-lines";
import { CodePieces } from "./code-text";
import { readCodeLines, type CodeToken } from "./code-words";
import { CopyButton } from "./copy-button";
import { changedWords } from "./word-changes";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./code-stream.css";

/*
 * Code stream: code as it's written, by something that writes whole files.
 *
 * Give it the file as it was, and it doesn't make you watch the parts that
 * haven't changed. The pen skims over those, counting the lines, and slows to a
 * writing pace where something is different: the old line is struck through and
 * the new one is written under it. A strip down the side is the whole file,
 * with a mark for every change and the pen at its place.
 *
 * When it's done, the changes are all there is to read. The rest is folded
 * behind its count, and the arrows go from one change to the next.
 */

type Words = {
  writing: string;
  skimming: string;
  done: (added: number, removed: number, places: number) => string;
  lines: (n: number) => string;
  same: (n: number) => string;
  stopped: string;
  stop: string;
  carryOn: string;
  next: string;
  previous: string;
  copy: string;
  none: string;
};
const WORDS: Words = {
  writing: "Writing",
  skimming: "Skimming",
  done: (a, r, n) => `${a} added, ${r} removed, in ${n} ${n === 1 ? "place" : "places"}`,
  lines: (n) => `${n} ${n === 1 ? "line" : "lines"}`,
  same: (n) => `${n} lines the same`,
  stopped: "Stopped",
  stop: "Stop",
  carryOn: "Carry on",
  next: "Next change",
  previous: "Previous change",
  copy: "Copy the code",
  none: "Nothing changed",
};

export type CodeStreamProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The new file so far, as it comes. */
  code: string;
  /** The file as it was. Leave it out for one that's new. */
  before?: string;
  lang?: string;
  name?: string;
  state?: "writing" | "done" | "stopped";
  onStop?: () => void;
  /** Once it has been stopped: write the rest. */
  onCarryOn?: () => void;
  /** Lines kept in sight either side of a change. */
  around?: number;
  /** The tallest it gets before it scrolls. */
  maxHeight?: number;
  words?: Partial<Words>;
};

/** What a line costs the pen, in ms: very little for one that's the same. */
const cost = (l: CodeLine) => (l.kind === "same" ? 13 : l.kind === "removed" ? 170 : Math.max(120, l.text.trim().length * 9));

/** Moves the pen down the lines at its own pace, however unevenly they came. */
function usePen(lines: CodeLine[], going: boolean) {
  const [pen, setPen] = useState({ line: going ? 0 : lines.length, part: 0 });
  const at = useRef(going ? 0 : -1);
  const now = useRef(lines);
  now.current = lines;
  const loop = useRef(0);
  useEffect(() => {
    if (at.current < 0) {
      setPen({ line: lines.length, part: 0 });
      return;
    }
    if (loop.current || at.current >= lines.length) return;
    let was = performance.now();
    let spent = 0;
    let shown = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (time: number) => {
      const all = now.current;
      let left = 0;
      for (let i = at.current; i < all.length; i++) left += cost(all[i]!);
      // falling behind, it writes faster rather than later
      spent += Math.min(80, time - was) * Math.max(1, left / 3200) * (still ? 1e6 : 1);
      was = time;
      while (at.current < all.length && spent >= cost(all[at.current]!)) spent -= cost(all[at.current++]!);
      const over = at.current >= all.length;
      if (over || time - shown > 24) {
        shown = time;
        setPen({ line: at.current, part: over ? 0 : spent / cost(all[at.current]!) });
      }
      loop.current = over ? 0 : requestAnimationFrame(step);
    };
    loop.current = requestAnimationFrame(step);
  }, [lines]);
  useEffect(
    () => () => {
      cancelAnimationFrame(loop.current);
      loop.current = 0;
    },
    [],
  );
  return pen;
}

type Row = { index: number; line: CodeLine; tokens: CodeToken[]; /** the words that differ from the line it replaces, by letter */ marks?: [number, number][] };

const Line = memo(function Line({ row, part, change }: { row: Row; part?: number; change?: number }) {
  const { line, tokens, marks } = row;
  const Tag = line.kind === "added" ? "ins" : line.kind === "removed" ? "del" : "span";
  return (
    <span className="moon-stream-line" data-kind={line.kind} data-change={change} data-writing={part !== undefined || undefined}>
      <span aria-hidden className="moon-stream-number">
        {line.at ?? ""}
      </span>
      <Tag>
        {marks?.map(([from, to], i) => (
          <i key={i} aria-hidden style={{ insetInlineStart: `${from}ch`, width: `${to - from}ch` }} />
        ))}
        <span className="moon-stream-code" style={part === undefined || line.kind !== "added" ? undefined : { width: `${Math.floor(part * line.text.length)}ch` }}>
          <CodePieces of={tokens} />
        </span>
        {"\n"}
      </Tag>
    </span>
  );
});

/** Where the words of one line that aren't in the other stand. */
const marksOf = (was: string, now: string): [number, number][] => {
  const pieces = changedWords(was, now);
  const changed = pieces.filter((p) => p.changed).reduce((n, p) => n + p.text.length, 0);
  // a line that's mostly new is simply new
  if (!changed || changed > now.trim().length * 0.7) return [];
  let at = 0;
  const out: [number, number][] = [];
  for (const p of pieces) {
    const from = at;
    at += p.text.length;
    if (!p.changed) continue;
    const last = out[out.length - 1];
    // words with only a space between them are one change
    if (last && !now.slice(last[1], from).trim()) last[1] = at;
    else out.push([from, at]);
  }
  return out;
};

/** Code as it's written. With the file it replaces, it shows only what's different. */
export function CodeStream({ code, before, lang = "", name, state = "done", onStop, onCarryOn, around = 2, maxHeight = 380, words: wordsProp, className, ...props }: CodeStreamProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const writing = state === "writing";
  const old = useMemo(() => (before === undefined ? null : before.replace(/\n$/, "").split("\n")), [before]);

  // only whole lines: half a line can't be compared with anything
  const come = useMemo(() => {
    const text = writing ? code.slice(0, code.lastIndexOf("\n") + 1) : code;
    return text === "" ? [] : text.replace(/\n$/, "").split("\n");
  }, [code, writing]);
  const lines = useMemo(() => (old ? compareLines(old, come, state === "done") : come.map((text, i): CodeLine => ({ kind: "added", text, at: i + 1 }))), [old, come, state]);
  const pen = usePen(lines, writing);
  const going = writing || pen.line < lines.length;

  const newTokens = useMemo(() => readCodeLines(come.join("\n"), lang), [come, lang]);
  const oldTokens = useMemo(() => (old ? readCodeLines(old.join("\n"), lang) : []), [old, lang]);
  const rows = useMemo(() => {
    const all = lines.map((line, index): Row => ({ index, line, tokens: (line.kind === "removed" ? oldTokens[line.was! - 1] : newTokens[line.at! - 1]) ?? [] }));
    if (!old) return all;
    // each new line is set against the one it took the place of
    for (let i = 0; i < all.length; ) {
      let gone = i;
      while (all[gone]?.line.kind === "removed") gone++;
      let put = gone;
      while (all[put]?.line.kind === "added") put++;
      for (let k = 0; k < Math.min(gone - i, put - gone); k++) {
        all[gone + k]!.marks = marksOf(all[i + k]!.line.text, all[gone + k]!.line.text);
        all[i + k]!.marks = marksOf(all[gone + k]!.line.text, all[i + k]!.line.text);
      }
      i = Math.max(put, i + 1);
    }
    return all;
  }, [lines, old, oldTokens, newTokens]);

  /* ---- what's folded away: every run of the same that's longer than the lines kept round a change */

  const [opened, setOpened] = useState<Set<number>>(new Set());
  const seen = rows.slice(0, pen.line + (going && pen.line < rows.length ? 1 : 0));
  type Group = { fold: true; from: number; count: number } | { fold: false; row: Row; change?: number };
  const groups: Group[] = [];
  let changes = 0;
  if (!old) seen.forEach((row) => groups.push({ fold: false, row }));
  else
    for (let i = 0; i < seen.length; ) {
      if (seen[i]!.line.kind !== "same") {
        const start = i === 0 || seen[i - 1]!.line.kind === "same";
        groups.push({ fold: false, row: seen[i]!, change: start ? changes++ : undefined });
        i++;
        continue;
      }
      let end = i;
      while (seen[end]?.line.kind === "same") end++;
      const atPen = going && end === seen.length;
      const head = i === 0 ? 0 : around;
      const tail = end === seen.length ? 0 : around;
      const hidden = end - i - head - tail;
      if (hidden < 3 && !(atPen && hidden > 0)) for (let k = i; k < end; k++) groups.push({ fold: false, row: seen[k]! });
      else {
        for (let k = i; k < i + head; k++) groups.push({ fold: false, row: seen[k]! });
        if (opened.has(i)) for (let k = i + head; k < end - tail; k++) groups.push({ fold: false, row: seen[k]! });
        else groups.push({ fold: true, from: i, count: hidden });
        for (let k = end - tail; k < end; k++) groups.push({ fold: false, row: seen[k]! });
      }
      i = end;
    }

  const added = seen.filter((r) => r.line.kind === "added").length;
  const removed = seen.filter((r) => r.line.kind === "removed").length;
  const total = Math.max(old?.length ?? 0, come.length, 1);
  const place = seen.findLast((r) => r.line.at)?.line.at ?? 0;
  const skimming = going && seen.at(-1)?.line.kind === "same" && pen.line < rows.length;

  /* ---- it follows the pen until someone scrolls away to read */

  const box = useRef<HTMLPreElement>(null);
  const following = useRef(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && going && following.current) el.scrollTop = el.scrollHeight;
  }, [going, pen.line, groups.length]);
  const here = useRef(-1);
  const step = useCallback((by: number) => {
    const el = box.current;
    const all = [...(el?.querySelectorAll<HTMLElement>("[data-change]") ?? [])];
    if (!el || !all.length) return;
    // the first press on "previous" is for the last of them
    here.current = (Math.max(here.current, by < 0 ? 0 : -1) + by + all.length) % all.length;
    const line = all[here.current]!;
    el.scrollTo({ top: line.offsetTop - 44, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // the whole of a change answers, not only its first line
    for (let l: Element | null = line; l instanceof HTMLElement && l.dataset.kind !== "same" && l.classList.contains("moon-stream-line"); l = l.nextElementSibling) l.animate([{ filter: "brightness(1)" }, { filter: "brightness(0.93)", offset: 0.2 }, { filter: "brightness(1)" }], 700);
  }, []);

  const count = old ? (added + removed ? words.done(added, removed, changes) : words.none) : words.lines(come.length);
  const status = state === "stopped" && !going ? words.stopped : going ? (skimming ? words.skimming : words.writing) : count;
  const digits = String(total).length;

  return (
    <section aria-label={name} data-slot="moon-code-stream" data-state={going ? "writing" : state} aria-busy={going || undefined} className={cn("moon-stream", className)} style={{ "--stream-digits": digits } as React.CSSProperties} {...props}>
      <header className="moon-stream-head">
        <span className="moon-stream-name">{name}</span>
        <span className="moon-stream-status">
          {old && (added > 0 || removed > 0) && (
            <span aria-hidden className="moon-stream-tally">
              <b>+{added}</b> <b>−{removed}</b>
            </span>
          )}
          <span className={old && !going && state === "done" && added + removed ? "sr-only" : undefined}>{status}</span>
        </span>
        {writing && onStop && (
          <Button size="sm" variant="ghost" className="moon-stream-stop" onClick={onStop}>
            <Square aria-hidden fill="currentColor" strokeWidth={0} />
            {words.stop}
          </Button>
        )}
        {state === "stopped" && !going && onCarryOn && (
          <Button size="sm" variant="secondary" register={false} className="moon-stream-on" onClick={onCarryOn}>
            {words.carryOn}
          </Button>
        )}
        {old && !going && changes > 1 && (
          <span className="moon-stream-steps">
            <button type="button" className="moon-target" aria-label={words.previous} onClick={() => step(-1)}>
              <ArrowUp aria-hidden />
            </button>
            <button type="button" className="moon-target" aria-label={words.next} onClick={() => step(1)}>
              <ArrowDown aria-hidden />
            </button>
          </span>
        )}
        {!going && <CopyButton value={code} label={words.copy} />}
      </header>
      <div className="moon-stream-body" data-mapped={old ? "" : undefined}>
        <pre
          ref={box}
          tabIndex={0}
          dir="ltr"
          aria-label={name}
          style={{ maxHeight }}
          onScroll={(e) => {
            const el = e.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 28;
          }}
        >
          <code>
            {groups.map((g, i) =>
              g.fold ? (
                <button key={`f${g.from}`} type="button" className="moon-stream-fold" data-now={(going && i === groups.length - 1) || undefined} onClick={() => setOpened((o) => new Set(o).add(g.from))}>
                  <span aria-hidden className="moon-stream-number">
                    ⋯
                  </span>
                  {words.same(g.count)}
                </button>
              ) : (
                <Fragment key={g.row.index}>
                  <Line row={g.row} change={g.change} part={going && g.row.index === pen.line ? pen.part : undefined} />
                </Fragment>
              ),
            )}
          </code>
        </pre>
        {old && (
          <div aria-hidden className="moon-stream-map">
            {seen.map((r) => r.line.kind !== "same" && <i key={r.index} data-kind={r.line.kind} style={{ top: `${(((r.line.at ?? r.line.was)! - 1) / total) * 100}%` }} />)}
            {going && <b style={{ top: `${(place / total) * 100}%` }} />}
          </div>
        )}
      </div>
      <span id={`${uid}-said`} role="status" className="sr-only">
        {going ? "" : `${name ?? ""} ${status}`}
      </span>
    </section>
  );
}
