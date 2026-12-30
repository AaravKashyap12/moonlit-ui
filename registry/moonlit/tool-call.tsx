"use client";

import { Braces, Check } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { CodeText } from "./code-text";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tool-call.css";

/*
 * Tool call: what an agent asked a tool to do, and what came back.
 *
 * It's a sentence: "Searched payments for INV-2039 since 1 December", with the
 * values it used standing in it. Behind the braces is the call itself, and the
 * values travel from the sentence to their places in it, so it's plain that the
 * two are the same thing. Whatever isn't lit there is what the sentence didn't
 * say.
 *
 * Given `onRun`, a value in the sentence can be pressed, changed and run again.
 */

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type Words = { open: string; shut: string; more: (n: number) => string; change: (name: string, value: string) => string; retry: string; running: string; out: string };
const WORDS: Words = {
  open: "Show the call itself",
  shut: "Hide the call itself",
  more: (n) => `${n} more ${n === 1 ? "setting" : "settings"}`,
  change: (name, value) => `Change ${name}, now ${value}`,
  retry: "Try again",
  running: "Running",
  out: "What came back",
};

export type ToolCallProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The tool's own name: "search_payments". */
  name: string;
  /** The call as a sentence, with its values in braces: "Searched {table} for {reference}". */
  say: string;
  /** The same while it runs: "Searching {table} for {reference}". Default: `say`. */
  saying?: string;
  input: Record<string, Json>;
  /** What came back, exactly. Shown under the call. */
  output?: Json;
  /** And in a few words: "One payment, £4,800". */
  result?: React.ReactNode;
  state?: "running" | "done" | "failed";
  ms?: number;
  icon?: React.ReactNode;
  /** How a value reads in the sentence, where that isn't as it's written in the call. */
  show?: Record<string, (value: Json) => string>;
  /** Given, the values can be changed and the call run again. */
  onRun?: (input: Record<string, Json>) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  words?: Partial<Words>;
};

const plain = (v: Json): string => (typeof v === "string" ? v : Array.isArray(v) && v.every((x) => typeof x !== "object") ? v.map(plain).join(", ") : JSON.stringify(v));
/** A value as code: on one line when it's short enough to read there. */
const written = (v: Json) => {
  const line = JSON.stringify(v);
  if (typeof v !== "object") return line;
  return line.length < 64 ? line.replace(/,(?=["\d[{tfn-])/g, ", ").replace(/":(?=\S)/g, '": ') : JSON.stringify(v, null, 2).replace(/\n/g, "\n  ");
};
/** What was typed, as the kind of thing it was before. */
const like = (was: Json, typed: string): Json => (typeof was === "number" && typed.trim() !== "" && !Number.isNaN(Number(typed)) ? Number(typed) : typeof was === "boolean" ? /^(true|yes|1)$/i.test(typed.trim()) : typeof was === "object" ? was : typed);
const clock = (ms: number) => (ms < 9950 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`);

/** A number or a name with no spaces stays whole at the end of a line, unless it is too long to. */
const whole = (text: string) => (/^\S{1,16}$/.test(text) ? "" : undefined);

/** A value in the sentence. Pressed, it's a field exactly where it stood. */
function Value({ name, text, onChange, label }: { name: string; text: string; onChange?: (next: string) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const word = useRef<HTMLSpanElement>(null);
  if (!onChange)
    return (
      <span className="moon-tool-value" data-value={name} data-whole={whole(text)}>
        {text}
      </span>
    );
  if (draft === null)
    return (
      // a span, because a real button can't run on from one line to the next with the words round it
      <span
        ref={word}
        role="button"
        tabIndex={0}
        className="moon-tool-value"
        data-value={name}
        data-whole={whole(text)}
        aria-label={label}
        onClick={() => setDraft(text)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          setDraft(text);
        }}
      >
        {text}
      </span>
    );
  const leave = () => {
    setDraft(null);
    requestAnimationFrame(() => word.current?.focus());
  };
  return (
    <span className="moon-tool-value" data-value={name} data-editing>
      <span aria-hidden>{draft || " "}</span>
      <input
        autoFocus
        value={draft}
        aria-label={name}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            leave();
          }
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            leave();
            if (draft !== text) onChange(draft);
          }
        }}
      />
    </span>
  );
}

/** One call to a tool, as a sentence, with the call itself behind it. */
export function ToolCall({ name, say, saying, input, output, result, state = "done", ms, icon, show, onRun, open: openProp, defaultOpen = false, onOpenChange, words: wordsProp, className, ...props }: ToolCallProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const root = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  // it stays in the page until its values are back in the sentence
  const [there, setThere] = useState(open);
  const running = state === "running";

  const template = running && saying ? saying : say;
  const parts = useMemo(() => template.split(/(\{[\w.-]+\})/).filter(Boolean), [template]);
  const said = new Set(parts.filter((p) => p.startsWith("{")).map((p) => p.slice(1, -1)));
  const unsaid = Object.keys(input).filter((k) => !said.has(k)).length;
  const readable = (key: string) => show?.[key]?.(input[key]!) ?? plain(input[key] ?? null);

  /* ---- the values, going between the sentence and the call */

  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current === open || !root.current) return;
    if (open && !there) return setThere(true);
    was.current = open;
    const el = root.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const moves = [...el.querySelectorAll<HTMLElement>("[data-slot='moon-tool-place']")].map((place, i) => {
      const from = el.querySelector<HTMLElement>(`.moon-tool-value[data-value="${CSS.escape(place.dataset.value!)}"]`);
      if (!from || still) return null;
      // caught in the middle, it goes on from where it is
      const now = place.getAnimations().length ? getComputedStyle(place).translate : null;
      place.getAnimations().forEach((a) => a.cancel());
      const [a, b] = [from.getBoundingClientRect(), place.getBoundingClientRect()];
      const home = `${a.left + a.width / 2 - b.left - b.width / 2}px ${a.top + a.height / 2 - b.top - b.height / 2}px`;
      const [start, end] = open ? [now ?? home, "0px 0px"] : [now && now !== "none" ? now : "0px 0px", home];
      return place.animate([{ translate: start }, { translate: end }], { duration: open ? 560 : 420, delay: open ? i * 26 : 0, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)", fill: "both" });
    });
    if (open) return;
    const t = window.setTimeout(() => {
      moves.forEach((m) => m?.cancel());
      setThere(false);
    }, still ? 0 : 430);
    return () => clearTimeout(t);
  }, [open, there]);
  const toggle = () => {
    setOwn(!open);
    onOpenChange?.(!open);
  };

  return (
    <div ref={root} data-slot="moon-tool-call" data-state={state} data-open={open || undefined} className={cn("moon-tool-call", className)} {...props}>
      <div className="moon-tool-head">
        <span aria-hidden className="moon-tool-icon">
          {icon ?? <Braces />}
          {running && (
            <svg viewBox="0 0 32 32">
              <rect x="1" y="1" width="30" height="30" rx="9" pathLength="100" />
            </svg>
          )}
        </span>
        <div className="moon-tool-said">
          <p>
            {parts.map((p, i) => {
              const key = p.startsWith("{") ? p.slice(1, -1) : null;
              if (!key) return p;
              if (!(key in input)) return p;
              const editable = onRun && !running && typeof input[key] !== "object";
              return <Value key={i} name={key} text={readable(key)} label={words.change(key, readable(key))} onChange={editable ? (next) => onRun({ ...input, [key]: like(input[key]!, next) }) : undefined} />;
            })}
          </p>
          <p className="moon-tool-result">
            {running ? words.running : result}
            {unsaid > 0 && !running && <span> · {words.more(unsaid)}</span>}
          </p>
        </div>
        {state === "failed" && onRun && (
          <span className="moon-tool-again">
            <Button size="sm" variant="secondary" register={false} onClick={() => onRun(input)}>
              {words.retry}
            </Button>
          </span>
        )}
        {ms !== undefined && !running && <span className="moon-tool-time">{clock(ms)}</span>}
        <button type="button" className="moon-tool-toggle moon-target" aria-expanded={open} aria-controls={`${uid}-call`} aria-label={open ? words.shut : words.open} onClick={toggle}>
          <Braces aria-hidden />
        </button>
      </div>

      <div id={`${uid}-call`} className="moon-tool-fold" data-open={open || undefined} inert={!open}>
        <div>
          {there && (
            <div className="moon-tool-call-itself">
              <pre tabIndex={0} dir="ltr">
                <code>
                  <span className="moon-tool-rest">
                    <b>{name}</b>({"{\n"}
                  </span>
                  {Object.entries(input).map(([key, value], i, all) => (
                    <span key={key}>
                      <span className="moon-tool-rest">
                        {"  "}
                        {key}
                        {": "}
                      </span>
                      <span data-slot="moon-tool-place" data-value={key} className="moon-tool-place" data-said={said.has(key) || undefined}>
                        <span>{written(value)}</span>
                        {i < all.length - 1 && <span className="moon-tool-rest">,</span>}
                      </span>
                      {"\n"}
                    </span>
                  ))}
                  <span className="moon-tool-rest">{"})"}</span>
                </code>
              </pre>
              {output !== undefined && !running && (
                <div className="moon-tool-out">
                  <p>
                    {state === "done" && <Check aria-hidden />}
                    {words.out}
                  </p>
                  <pre tabIndex={0} dir="ltr">
                    <code>
                      <CodeText lang="json" code={typeof output === "string" ? output : JSON.stringify(output, null, 2)} />
                    </code>
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <span role="status" className="sr-only">
        {state === "failed" && typeof result === "string" ? result : ""}
      </span>
    </div>
  );
}
