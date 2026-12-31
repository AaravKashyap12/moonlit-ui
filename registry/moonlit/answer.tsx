"use client";

import { ArrowDown, ChevronDown, Square } from "lucide-react";
import { Fragment, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { readBlocks, wholeWords, type Block, type Run } from "./answer-text";
import { Button } from "./button";
import { CodeText } from "./code-text";
import { CopyButton } from "./copy-button";
import { Claim, Witness, findQuote, type Citation, type WitnessProps, type WitnessSource } from "./witness";
import "./moonlit.css";
import "./answer.css";

/*
 * Answer: a reply that keeps still while it's written, and checks itself.
 *
 * Words are laid down whole, at an even pace, however unevenly they arrive.
 * They land in colour and dry to ink, so the wet end shows where the writing
 * has got to. Nothing that's on the page moves again: lines break as they'll
 * always break, a table waits for its head, and the page is never pulled away
 * from what's being read. The foot stays in sight instead, with the way down.
 *
 * As each sourced sentence is finished, the words it quotes are looked for in
 * the source. The foot keeps the count, one mark for each. A blue mark was
 * found. A red one wasn't, or had no source. Press a mark and Witness opens
 * the source at the sentence, or shows that it isn't there.
 */

export type AnswerPart = {
  /** Markdown, as it comes. A part may be any length, from a word to the whole reply. */
  text: string;
  /** The words this part rests on. An empty list means it should have had a source and hasn't. */
  cites?: Citation[];
};

type Words = {
  writing: string;
  checked: (found: number, of: number) => string;
  stop: string;
  stopped: string;
  failed: string;
  carryOn: string;
  retry: string;
  down: string;
  copy: string;
  mark: (n: number, found: boolean) => string;
  marks: string;
  sources: string;
  /** The list of sources, folded to one line. */
  count: (n: number) => string;
};
const WORDS: Words = {
  writing: "Writing",
  checked: (found, of) => `${found} of ${of} found in the sources`,
  stop: "Stop",
  stopped: "Stopped",
  failed: "It broke off here",
  carryOn: "Carry on",
  retry: "Try again",
  down: "Go to the end",
  copy: "Copy the answer",
  mark: (n, found) => `Claim ${n}: ${found ? "its quotation is in the source" : "not in the source"}`,
  marks: "What it rests on",
  sources: "Sources",
  count: (n) => `${n} ${n === 1 ? "source" : "sources"}`,
};

export type AnswerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The reply so far, in order. Give it more and it goes on writing. */
  parts: AnswerPart[];
  sources?: WitnessSource[];
  state?: "writing" | "done" | "stopped" | "failed";
  /** Why it broke off, and what happens to what's there. */
  reason?: React.ReactNode;
  onStop?: () => void;
  onCarryOn?: () => void;
  onRetry?: () => void;
  /** More buttons for the foot: Regenerate, Share. */
  actions?: React.ReactNode;
  layout?: WitnessProps["layout"];
  words?: Partial<Words>;
};

/* --------------------------------------------------------------- the pace */

/** Characters a second when it's keeping up, and how long it takes to make up what has piled in. */
const PACE = 70;
const CATCH_UP = 0.5;

/** How much of the text has been laid down: whole words, evenly, a little behind what has arrived. */
function usePace(text: string, writing: boolean) {
  const [laid, setLaid] = useState(() => (writing ? 0 : text.length));
  const at = useRef(laid);
  const goal = useRef({ text, writing });
  goal.current = { text, writing };
  const loop = useRef(0);
  useEffect(() => {
    // a new reply in the same place
    if (at.current > text.length) at.current = 0;
    if (loop.current || at.current >= text.length) return;
    let was = performance.now();
    let last = 0;
    const step = (now: number) => {
      const { text, writing } = goal.current;
      const end = writing ? wholeWords(text) : text.length;
      const behind = end - at.current;
      const gone = Math.min(64, now - was) / 1000;
      was = now;
      // after a long time away there's no sense in writing it all out
      if (behind > 2400) at.current = end - 200;
      else at.current = Math.min(end, at.current + Math.max(PACE, behind / CATCH_UP) * gone);
      if (now - last > 30 || at.current >= end) {
        last = now;
        setLaid(at.current >= end ? end : wholeWords(text, Math.floor(at.current)));
      }
      loop.current = at.current < end ? requestAnimationFrame(step) : 0;
    };
    loop.current = requestAnimationFrame(step);
  }, [text, writing]);
  useEffect(
    () => () => {
      cancelAnimationFrame(loop.current);
      loop.current = 0;
    },
    [],
  );
  return Math.min(laid, text.length);
}

/* -------------------------------------------------------------- the words */

type Sourced = { id: string; from: number; to: number; cites: Citation[]; found: boolean };

type Setting = { src: string; claims: Sourced[]; /** words laid from here on are still wet */ wet: number; laid: number };

/** A number or an address with no spaces, too long for its line, is broken after one of its marks and not inside a number. */
const seams = (text: string): React.ReactNode =>
  /\S{24}/.test(text)
    ? text.split(/(\S{24,})/).map((bit, i) =>
        i % 2 === 0
          ? bit
          : (bit.match(/[^-_/.]+[-_/.]*|[-_/.]+/g) ?? [bit]).map((b, k) => (
              <Fragment key={`${i}-${k}`}>
                {k > 0 && <wbr />}
                {b}
              </Fragment>
            )),
      )
    : text;

function Words({ run, wet, src }: { run: Run; wet: number; src: string }) {
  const text = src.slice(run.from, run.to);
  let out: React.ReactNode = seams(text);
  if (run.to > wet) {
    let at = run.from;
    out = (text.match(/\s*\S+\s*/g) ?? [text]).map((word) => {
      const key = at;
      at += word.length;
      return (
        <span key={key} className="moon-answer-word">
          {seams(word.replace(/\s+/g, " "))}
        </span>
      );
    });
  }
  if (run.code) out = <code>{out}</code>;
  if (run.em) out = <em>{out}</em>;
  if (run.strong) out = <strong>{out}</strong>;
  if (run.href) out = <a href={run.href}>{out}</a>;
  return out;
}

/** A line of runs, with the words a source stands behind wrapped as claims. */
function Line({ runs, set, of }: { runs: Run[]; set: Setting; of: string }) {
  const { src, claims, wet, laid } = set;
  const out: React.ReactNode[] = [];
  const held: { claim: Sourced | null; runs: Run[] } = { claim: null, runs: [] };
  const close = () => {
    const { claim, runs } = held;
    if (!claim) return;
    const first = runs[0]!;
    // a claim that runs on into another line is marked there too, under a name of its own
    const rest = first.from - claim.from > 8;
    out.push(
      <Claim
        key={`${claim.id}-${first.from}`}
        id={rest ? `${claim.id}-${first.from}` : claim.id}
        cites={claim.cites}
        className={cn(rest && "moon-answer-rest", laid < claim.to && "moon-answer-open", !claim.found && "moon-answer-missing")}
      >
        {runs.map((r) => (
          <Words key={r.from} run={r} src={src} wet={wet} />
        ))}
      </Claim>,
    );
    held.claim = null;
    held.runs = [];
  };
  for (const run of runs) {
    if (run.to === run.from) {
      // the end of a line in the text is a space on the page
      close();
      out.push(" ");
      continue;
    }
    let at = run.from;
    while (at < run.to) {
      const inside = claims.find((c) => c.from <= at && at < c.to);
      const next = inside ? inside.to : (claims.find((c) => c.from > at)?.from ?? Infinity);
      let end = Math.min(run.to, next);
      // the space after a sentence isn't part of what's claimed, nor is the one before it
      let lead = at;
      if (inside) {
        while (lead < end && /\s/.test(src[lead]!)) lead++;
        if (end === inside.to || end === run.to) while (end > lead && /\s/.test(src[end - 1]!)) end--;
      }
      const piece = (from: number, to: number) => ({ ...run, from, to });
      if (held.claim !== inside) close();
      if (inside && end > lead) {
        if (lead > at) out.push(<Fragment key={`s${at}`}>{src.slice(at, lead)}</Fragment>);
        held.claim = inside;
        held.runs.push(piece(lead, end));
        const stop = Math.min(run.to, next);
        if (stop > end) {
          if (stop === inside.to) {
            close();
            out.push(<Fragment key={`e${end}`}>{src.slice(end, stop)}</Fragment>);
          } else held.runs.push(piece(end, stop));
        }
        at = stop;
      } else {
        out.push(<Words key={at} run={piece(at, end)} src={src} wet={wet} />);
        at = Math.max(end, Math.min(run.to, next));
      }
    }
  }
  close();
  return <Fragment key={of}>{out}</Fragment>;
}

/** Blocks that are finished and dry are never drawn again. */
const Piece = memo(
  function Piece({ block, set, copy }: { block: Block; set: Setting; copy: string }) {
    switch (block.kind) {
      case "p":
        return (
          <p>
            <Line of="p" runs={block.runs} set={set} />
          </p>
        );
      case "quote":
        return (
          <blockquote>
            <Line of="q" runs={block.runs} set={set} />
          </blockquote>
        );
      case "heading":
        return (
          <p role="heading" aria-level={Math.min(6, block.level + 1)} className="moon-answer-heading" data-level={block.level}>
            <Line of="h" runs={block.runs} set={set} />
          </p>
        );
      case "list": {
        const List = block.ordered ? "ol" : "ul";
        return (
          <List start={block.ordered ? block.start : undefined}>
            {block.items.map((item) => (
              <li key={item.from} style={item.depth ? { marginInlineStart: `${item.depth * 1.4}em` } : undefined}>
                <Line of="i" runs={item.runs} set={set} />
              </li>
            ))}
          </List>
        );
      }
      case "code": {
        const text = set.src.slice(...block.body);
        return (
          <div className="moon-answer-code">
            <div>
              <span>{block.lang}</span>
              <CopyButton value={text} label={copy} />
            </div>
            <pre tabIndex={0}>
              <code>
                <CodeText code={text} lang={block.lang} />
              </code>
            </pre>
          </div>
        );
      }
      case "table":
        return (
          <div className="moon-answer-table" tabIndex={0} role="group">
            <table>
              <thead>
                <tr>
                  {block.head.map((cell, i) => (
                    <th key={i} style={{ textAlign: block.align[i] }}>
                      <Line of="c" runs={cell} set={set} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>
                    {block.head.map((_, i) => (
                      <td key={i} style={{ textAlign: block.align[i] }}>
                        <Line of="c" runs={row[i] ?? []} set={set} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "rule":
        return <hr />;
    }
  },
  (a, b) => a.block.from === b.block.from && a.block.to === b.block.to && a.block.kind === b.block.kind && a.set.src === b.set.src && b.block.to < a.set.wet && b.block.to < b.set.wet && a.set.claims === b.set.claims,
);

/** How far back from the writing words are still drying. */
const WET = 260;

/**
 * A streamed reply. Give it the parts as they come, each with the words it rests on, and the sources those
 * words are in.
 */
export function Answer({ parts, sources = [], state = "done", reason, onStop, onCarryOn, onRetry, actions, layout = "auto", words: wordsProp, className, ...props }: AnswerProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const writing = state === "writing";
  const src = useMemo(() => parts.map((p) => p.text).join(""), [parts]);
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const claims = useMemo(() => {
    let at = 0;
    const out: Sourced[] = [];
    parts.forEach((p, i) => {
      const from = at;
      at += p.text.length;
      if (!p.cites || !p.text.trim()) return;
      const found = p.cites.length > 0 && p.cites.every((c) => byId.has(c.source) && !!findQuote(byId.get(c.source)!.passage, c.quote));
      out.push({ id: `claim-${i}`, from, to: at, cites: p.cites, found });
    });
    return out;
  }, [parts, byId]);

  const laid = usePace(src, writing);
  const going = writing || laid < src.length;
  // once the last words have dried they're plain text again
  const [dry, setDry] = useState(!writing);
  useEffect(() => {
    if (going) return setDry(false);
    const t = window.setTimeout(() => setDry(true), 1300);
    return () => window.clearTimeout(t);
  }, [going]);
  const text = src.slice(0, laid);
  // one that was stopped or broke off is as unfinished as one that's being written
  const whole = state === "done" && !going;
  const blocks = useMemo(() => readBlocks(text, !whole), [text, whole]);
  const set: Setting = { src: text, claims, wet: dry ? Infinity : laid - WET, laid };

  const ready = claims.filter((c) => c.to <= laid);
  const found = ready.filter((c) => c.found).length;

  /* ---- marks */

  const [claim, setClaim] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const show = useCallback((id: string) => {
    setClaim((was) => (was === id ? null : id));
    const el = root.current?.querySelectorAll<HTMLElement>(".moon-witness-claim:not(.moon-answer-rest)")[Number(marks.current?.querySelector<HTMLElement>(`[data-claim="${id}"]`)?.dataset.at ?? 0)];
    const box = el?.getBoundingClientRect();
    // only if the words themselves can't be seen
    if (box && (box.top < 40 || box.bottom > window.innerHeight - 90)) el!.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);

  /* ---- the foot: it rests under the last line, and stays in sight until that line is */

  const end = useRef<HTMLSpanElement>(null);
  const [below, setBelow] = useState(false);
  // one that was finished before the page opened has no news to keep in sight
  const [live, setLive] = useState(writing);
  useEffect(() => {
    if (writing) setLive(true);
  }, [writing]);
  useEffect(() => {
    const el = end.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBelow(!e!.isIntersecting && e!.boundingClientRect.top > 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // while words go by behind the foot, it's painted with whatever the answer lies on
  const [ground, setGround] = useState<string>();
  useEffect(() => {
    if (!live || !below) return;
    const read = () => {
      for (let el: HTMLElement | null = root.current; el; el = el.parentElement) {
        const colour = getComputedStyle(el).backgroundColor;
        if (!/^(transparent|rgba\(.*, 0\))$/.test(colour)) return setGround(colour);
      }
      setGround(undefined);
    };
    read();
    const theme = new MutationObserver(read);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => theme.disconnect();
  }, [live, below]);
  const [listed, setListed] = useState(false);

  // nothing has come for a while: say so, quietly, where the next word will be
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    setIdle(false);
    if (!writing) return;
    const t = window.setTimeout(() => setIdle(true), laid ? 700 : 0);
    return () => window.clearTimeout(t);
  }, [laid, writing]);

  const tally = ready.length ? words.checked(found, ready.length) : "";
  const status = state === "stopped" ? words.stopped : state === "failed" ? words.failed : going && !ready.length ? words.writing : "";
  const plain = () => src.replace(/\*\*|__|`/g, "").trim();

  return (
    <div ref={root} data-slot="moon-answer" data-state={going ? "writing" : state} data-listed={listed || undefined} aria-busy={going || undefined} className={cn("moon-answer", className)} {...props}>
      <Witness sources={sources} claim={claim} onClaimChange={setClaim} layout={sources.length ? layout : "inset"} label={words.sources}>
        {blocks.map((b) => (
          <Piece key={b.from} block={b} set={set} copy={words.copy} />
        ))}
        {idle && !laid && <span aria-hidden className="moon-answer-idle" />}
        {/* in the column of words, so that it moves by whole lines and never with the sources beside it */}
        {state === "failed" && reason && !going && <p className="moon-answer-reason">{reason}</p>}
        <span ref={end} aria-hidden className="moon-answer-end" />
        <div className="moon-answer-foot" style={ground ? ({ "--answer-ground": ground } as React.CSSProperties) : undefined} data-live={live || undefined} data-below={(live && below) || undefined}>
          <div className="moon-answer-tally">
            {claims.length > 0 && (
              <div ref={marks} role="group" aria-label={words.marks} className="moon-answer-marks">
                {ready.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    data-claim={c.id}
                    data-at={i}
                    data-found={c.found || undefined}
                    aria-pressed={claim === c.id}
                    aria-label={words.mark(i + 1, c.found)}
                    onClick={() => show(c.id)}
                  />
                ))}
              </div>
            )}
            {going && <span aria-hidden className="moon-answer-nib" data-idle={idle || undefined} />}
            <span className="moon-answer-said" key={state}>
              {[status, tally].filter(Boolean).join(" · ")}
            </span>
          </div>
          <div className="moon-answer-acts">
            {live && below && (
              <Button size="sm" variant="ghost" aria-label={words.down} onClick={() => end.current?.scrollIntoView({ block: "center", behavior: "smooth" })}>
                <ArrowDown aria-hidden />
              </Button>
            )}
            {writing && onStop && (
              <Button size="sm" variant="ghost" className="moon-answer-stop" onClick={onStop}>
                <Square aria-hidden fill="currentColor" strokeWidth={0} />
                {words.stop}
              </Button>
            )}
            {state === "stopped" && onCarryOn && (
              <Button size="sm" variant="secondary" register={false} onClick={onCarryOn}>
                {words.carryOn}
              </Button>
            )}
            {state === "failed" && onRetry && (
              <Button size="sm" variant="secondary" register={false} onClick={onRetry}>
                {words.retry}
              </Button>
            )}
            {!writing && (
              <>
                {actions}
                <CopyButton value={plain} label={words.copy} />
              </>
            )}
          </div>
        </div>
        {sources.length > 0 && (
          <button type="button" className="moon-answer-sources" aria-expanded={listed} onClick={() => setListed(!listed)}>
            <span aria-hidden className="moon-answer-icons">
              {sources.slice(0, 4).map((s) => s.icon && <span key={s.id} className="grid *:size-full">{s.icon}</span>)}
            </span>
            {words.count(sources.length)}
            <ChevronDown aria-hidden />
          </button>
        )}
      </Witness>
      <span id={`${uid}-said`} role="status" className="sr-only">
        {going ? "" : [status, tally].filter(Boolean).join(". ")}
      </span>
    </div>
  );
}
