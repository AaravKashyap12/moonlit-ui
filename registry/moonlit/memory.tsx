"use client";

import { Check, Pencil, X } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { fallsWith, type MemoryFact } from "./memory-rests";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./memory.css";

/*
 * Memory: what an AI knows about someone, written as they'd read it.
 *
 * It isn't a table of settings but a few plain sentences about you. Press any
 * of it to see what you said that it came from. What it only worked out for
 * itself is on a dotted line, so a guess never passes for a fact.
 *
 * Take something back and it's blacked out, and so is every guess that rested
 * on nothing else. For a few seconds the bars can be lifted. Then it's gone.
 */

export { fallsWith, type MemoryFact } from "./memory-rests";

type Words = {
  title: string;
  guesses: (n: number) => string;
  said: (when?: string) => string;
  guessed: string;
  forget: string;
  /** What goes with it: "and 2 guesses that rest on it". */
  also: (n: number) => string;
  right: string;
  change: string;
  close: string;
  all: string;
  gone: (n: number) => string;
  undo: string;
  empty: string;
  hint: string;
  guess: string;
};
const WORDS: Words = {
  title: "What it knows about you",
  guesses: (n) => (n ? `${n} ${n === 1 ? "is a guess" : "are guesses"}` : "All of it from what you said"),
  said: (when) => (when ? `You said, ${when}` : "You said"),
  guessed: "Nobody told it this. It’s a guess, from:",
  forget: "Forget it",
  also: (n) => `${n} ${n === 1 ? "guess" : "guesses"} will go with it`,
  right: "That’s right",
  change: "Change",
  close: "Close",
  all: "Forget everything",
  gone: (n) => (n === 1 ? "Forgotten" : `${n} things forgotten`),
  undo: "Undo",
  empty: "It knows nothing about you.",
  hint: "Press any of it to see where it came from.",
  guess: "a guess",
};

export type MemoryProps = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  facts: MemoryFact[];
  /** Called once the time for taking it back has passed, with everything that goes. */
  onForget: (ids: string[]) => void;
  /** A guess they say is right. It should be a fact from now on. */
  onConfirm?: (id: string) => void;
  /** New words for what was in the braces. */
  onChange?: (id: string, words: string) => void;
  defaultHeld?: string;
  /** Milliseconds in which forgetting can be undone. Default 6000. */
  grace?: number;
  words?: Partial<Words>;
};

const partsOf = (text: string) => {
  const m = /^([\s\S]*?)\{([\s\S]+?)\}([\s\S]*)$/.exec(text);
  return m ? ([m[1]!, m[2]!, m[3]!] as const) : (["", text, ""] as const);
};

/** What an AI knows about someone, in plain sentences that can be traced, put right and taken back. */
export function Memory({ facts, onForget, onConfirm, onChange, defaultHeld, grace = 6000, words: wordsProp, className, ...props }: MemoryProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [held, setHeld] = useState<string | null>(defaultHeld ?? null);
  const [going, setGoing] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const tell = useRef(onForget);
  tell.current = onForget;

  const fact = facts.find((f) => f.id === held && !going.includes(f.id));
  const falls = fact ? fallsWith(facts, [fact.id]).filter((id) => id !== fact.id) : [];
  const guesses = facts.filter((f) => f.guess && !going.includes(f.id)).length;

  useEffect(() => {
    if (!going.length) return;
    const t = window.setTimeout(() => {
      tell.current(going);
      setGoing([]);
    }, grace);
    return () => clearTimeout(t);
  }, [going, grace]);
  const focus = (selector: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus());
  const forget = (ids: string[]) => {
    // what was still being held back goes at once, or it would be forgotten twice
    setGoing((was) => fallsWith(facts, [...was, ...ids]));
    setHeld(null);
    setDraft(null);
    focus("[data-undo]");
  };
  const phrase = (id: string) => partsOf(facts.find((f) => f.id === id)?.text ?? "")[1];
  const save = () => {
    if (fact && draft?.trim()) onChange?.(fact.id, draft.trim());
    setDraft(null);
    if (fact) focus(`[data-fact="${CSS.escape(fact.id)}"]`);
  };

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} data-slot="moon-memory" className={cn("moon-memory", className)} {...props}>
      <header className="moon-memory-head">
        <h3 id={`${uid}-title`}>{words.title}</h3>
        {facts.length > 0 && <span>{words.guesses(guesses)}</span>}
      </header>
      {facts.length === 0 ? (
        <p className="moon-memory-prose moon-memory-empty">{words.empty}</p>
      ) : (
        <p className="moon-memory-prose" dir="auto">
          {facts.map((f) => {
            const [before, what, after] = partsOf(f.text);
            const gone = going.includes(f.id);
            return (
              <Fragment key={f.id}>
                <span className="moon-memory-fact" data-gone={gone || undefined}>
                  {before}
                  <span
                    role="button"
                    tabIndex={gone ? -1 : 0}
                    data-fact={f.id}
                    data-guess={f.guess || undefined}
                    data-falls={falls.includes(f.id) || undefined}
                    aria-expanded={held === f.id}
                    aria-controls={`${uid}-about`}
                    aria-disabled={gone || undefined}
                    className="moon-memory-phrase"
                    onClick={() => {
                      if (gone) return;
                      setDraft(null);
                      setHeld(held === f.id ? null : f.id);
                    }}
                    onKeyDown={(e) => {
                      if (gone) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setDraft(null);
                        setHeld(held === f.id ? null : f.id);
                      }
                      if (e.key === "Escape") setHeld(null);
                      if (e.key === "Delete" || e.key === "Backspace") {
                        e.preventDefault();
                        forget([f.id]);
                      }
                    }}
                  >
                    {what}
                    {f.guess && <span className="sr-only">, {words.guess}</span>}
                  </span>
                  {after}
                </span>{" "}
              </Fragment>
            );
          })}
        </p>
      )}
      {facts.length > 0 && (
        <div id={`${uid}-about`} className="moon-memory-about" data-on={fact ? "" : undefined}>
          {going.length > 0 ? (
            <div className="moon-memory-row">
              <span role="status">{words.gone(going.length)}</span>
              <i aria-hidden className="moon-memory-time" key={going.join()} style={{ animationDuration: `${grace}ms` }} />
              <Button size="sm" variant="secondary" register={false} data-undo onClick={() => setGoing([])}>
                {words.undo}
              </Button>
            </div>
          ) : fact ? (
            <div key={fact.id} className="moon-memory-from">
              {draft === null ? (
                fact.guess && !fact.from ? (
                  <div>
                    <p className="moon-memory-label">{words.guessed}</p>
                    <ul>
                      {(fact.because ?? []).map((b) => (
                        <li key={b}>
                          <button type="button" onClick={() => (setHeld(b), focus(`[data-fact="${CSS.escape(b)}"]`))}>
                            {phrase(b)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div>
                    <p className="moon-memory-label">{words.said(fact.from?.when)}</p>
                    {fact.from && <blockquote dir="auto">{fact.from.quote}</blockquote>}
                  </div>
                )
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <input autoFocus value={draft} aria-label={words.change} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
                  <Button size="sm" register={false} type="submit" disabled={!draft.trim()}>
                    <Check aria-hidden />
                    <span className="sr-only">{words.change}</span>
                  </Button>
                </form>
              )}
              {(fact.used || falls.length > 0) && (
                <p className="moon-memory-label">{[fact.used, falls.length ? words.also(falls.length) : ""].filter(Boolean).join(". ")}</p>
              )}
              <div className="moon-memory-acts">
                <Button size="sm" variant="destructive" register={false} onClick={() => forget([fact.id])}>
                  {words.forget}
                </Button>
                {fact.guess && onConfirm && (
                  <Button size="sm" variant="secondary" register={false} onClick={() => (onConfirm(fact.id), focus(`[data-fact="${CSS.escape(fact.id)}"]`))}>
                    {words.right}
                  </Button>
                )}
                {onChange && draft === null && (
                  <Button size="sm" variant="ghost" onClick={() => setDraft(partsOf(fact.text)[1])}>
                    <Pencil aria-hidden />
                    {words.change}
                  </Button>
                )}
                <Button size="icon-sm" variant="ghost" aria-label={words.close} className="ms-auto" onClick={() => (setHeld(null), setDraft(null), focus(`[data-fact="${CSS.escape(fact.id)}"]`))}>
                  <X aria-hidden />
                </Button>
              </div>
            </div>
          ) : (
            <div className="moon-memory-row">
              <span>{words.hint}</span>
              <Button size="sm" variant="ghost" onClick={() => forget(facts.map((f) => f.id))}>
                {words.all}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
