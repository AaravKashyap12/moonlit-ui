"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { readThoughts, TURN, type Thought } from "./thinking-words";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./thinking.css";

/*
 * Thinking: a model's reasoning, drawn as a line.
 *
 * The line runs straight on for as long as the thought holds. Where it changes
 * its mind ("Wait," "Actually," "No,") what it had just said steps aside, turns
 * grey and becomes a dead end off the line, and the line goes on without it. So
 * the part worth reading, where it was wrong and why, can be found at a glance.
 *
 * Closed, the same line lies on its side beside the words: a small twig with a
 * side shoot for every idea it dropped. No two thoughts have the same one.
 */

export { readThoughts, type Thought } from "./thinking-words";

type Words = { thinking: string; done: (seconds: number, dropped: number) => string; show: string; hide: string; dropped: string };
const WORDS: Words = {
  thinking: "Thinking",
  done: (s, n) => `Thought for ${s < 60 ? `${s} s` : `${Math.floor(s / 60)} m ${s % 60} s`}${n ? `, changed its mind ${n === 1 ? "once" : n === 2 ? "twice" : `${n} times`}` : ""}`,
  show: "Show what it thought",
  hide: "Hide what it thought",
  dropped: "Dropped:",
};

export type ThinkingProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The reasoning so far, as it comes. Changes of mind are found in it. */
  text?: string;
  /** Or the thoughts themselves, where you know which were given up. */
  thoughts?: Thought[];
  state?: "thinking" | "done";
  /** How long it thought, in ms. Left out, it's timed from when the part appeared. */
  ms?: number;
  /** What a change of mind looks like, for other languages. Matched at the start of a sentence. */
  turn?: RegExp;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  words?: Partial<Words>;
};

/** Only whole words, while more may come. */
const whole = (text: string) => text.slice(0, Math.max(text.lastIndexOf(" "), text.lastIndexOf("\n")) + 1);

/** The line on its side, with a shoot for every thought that was dropped. */
function Twig({ thoughts, going }: { thoughts: Thought[]; going: boolean }) {
  const step = Math.min(12, 54 / Math.max(1, thoughts.length));
  const reach = Math.min(9, step * 0.9);
  const x = (i: number) => 3 + i * step;
  const end = x(Math.max(1, thoughts.length));
  return (
    <svg aria-hidden className="moon-thinking-twig" viewBox="0 0 64 22" data-going={going || undefined}>
      {thoughts.map(
        (t, i) =>
          t.dropped && (
            <g key={i}>
              <path pathLength="1" d={`M${x(i)} 16C${x(i) + reach * 0.55} 16 ${x(i) + reach * 0.35} 6 ${x(i) + reach} 6`} />
              <circle cx={x(i) + reach} cy="6" r="1.6" />
            </g>
          ),
      )}
      <path data-held d={`M3 16H${end}`} />
      <circle data-held cx={end} cy="16" r="2.75" />
    </svg>
  );
}

/** The words that turn it round are set a little heavier, so a change of mind can be found by eye. */
function Said({ text, turn }: { text: string; turn: RegExp }) {
  const at = turn.exec(text)?.[0].length;
  return at ? (
    <>
      <b>{text.slice(0, at)}</b>
      {text.slice(at)}
    </>
  ) : (
    text
  );
}

/** A model's reasoning, closed to one line. Open, it shows where it changed its mind. */
export function Thinking({ text = "", thoughts: given, state = "done", ms, turn, open: openProp, defaultOpen = false, onOpenChange, words: wordsProp, className, ...props }: ThinkingProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const going = state === "thinking";
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const thoughts = useMemo(() => given ?? readThoughts(going ? whole(text) : text, turn), [given, text, going, turn]);
  const dropped = thoughts.filter((t) => t.dropped).length;

  const began = useRef(0);
  const [took, setTook] = useState(ms ?? 0);
  useEffect(() => {
    if (going) began.current ||= Date.now();
    else if (began.current) setTook(Date.now() - began.current);
  }, [going]);

  /* closed, it says the thought it's on, a sentence at a time and never faster than one can be read */
  const last = thoughts[thoughts.length - 1]?.text ?? "";
  const sentence = (last.match(/[^.!?…]+[.!?…]+/g) ?? [last]).at(-1)!.trim();
  const [said, setSaid] = useState("");
  const since = useRef(0);
  useEffect(() => {
    if (!going || !sentence) return;
    const t = window.setTimeout(() => {
      since.current = performance.now();
      setSaid(sentence);
    }, Math.max(0, since.current + 1400 - performance.now()));
    return () => clearTimeout(t);
  }, [going, sentence]);

  /* open, it follows the writing until someone scrolls up to read */
  const box = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  useLayoutEffect(() => {
    if (open && going && following.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [open, going, thoughts]);

  const heading = going ? words.thinking : words.done(Math.max(1, Math.round((ms ?? took) / 1000)), dropped);
  return (
    <div data-slot="moon-thinking" data-state={state} data-open={open || undefined} className={cn("moon-thinking", className)} {...props}>
      <button
        type="button"
        className="moon-thinking-line"
        aria-expanded={open}
        aria-controls={`${uid}-thoughts`}
        aria-label={`${heading}. ${open ? words.hide : words.show}`}
        onClick={() => {
          setOwn(!open);
          onOpenChange?.(!open);
        }}
      >
        <Twig thoughts={thoughts} going={going} />
        <span key={state} className="moon-thinking-said">
          {heading}
        </span>
        {going && !open && said && (
          <span aria-hidden key={said} className="moon-thinking-now" dir="auto">
            {said}
          </span>
        )}
        <ChevronDown aria-hidden />
      </button>
      <div className="moon-thinking-fold" data-open={open || undefined} inert={!open}>
        <div>
          <div
            ref={box}
            id={`${uid}-thoughts`}
            className="moon-thinking-box"
            tabIndex={open ? 0 : undefined}
            role="group"
            aria-label={words.thinking}
            onScroll={(e) => {
              const el = e.currentTarget;
              following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
            }}
          >
            <ol>
              {thoughts.map((t, i) => (
                <li key={i} data-dropped={t.dropped || undefined} data-now={(going && i === thoughts.length - 1) || undefined}>
                  <i aria-hidden />
                  {t.dropped && <span className="sr-only">{words.dropped}</span>}
                  <p dir="auto">
                    <Said text={t.text} turn={turn ?? TURN} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <span role="status" className="sr-only">
        {going ? "" : heading}
      </span>
    </div>
  );
}
