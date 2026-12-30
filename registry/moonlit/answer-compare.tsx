"use client";

import { Check } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { alignAnswers } from "./align-answers";
import { Button } from "./button";
import { changedWords } from "./word-changes";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./answer-compare.css";

/*
 * Answer compare: two answers, and only where they differ.
 *
 * What both of them say is said once and steps back. Where they part, the two
 * stand opposite each other with the words that differ marked, and you take one
 * or the other, so the best of both becomes one answer as you go.
 *
 * Which model wrote which isn't told until you've chosen. People prefer the
 * name they know, and this is a way to find out whether they prefer its work.
 */

export { alignAnswers, type AnswerPoint } from "./align-answers";

export type ComparedAnswer = { id: string; name: string; text: string };
type Side = "a" | "b";
/** A capital or a full stop isn't a difference worth pointing at. */
const bare = (w: string) => w.toLowerCase().replace(/[.,;:!?]+$/, "");
type Words = {
  title: string;
  hidden: [string, string];
  left: (n: number) => string;
  none: string;
  take: (name: string, text: string) => string;
  point: (n: number) => string;
  nothing: string;
  /** Once every choice is made: "3 from Careful, 1 from Quick". */
  result: (a: string, n: number, b: string, m: number) => string;
  use: string;
};
const WORDS: Words = {
  title: "Where they differ",
  hidden: ["First", "Second"],
  left: (n) => (n === 1 ? "One left to choose" : `${n} left to choose`),
  none: "They say the same",
  take: (name, text) => `${name}: ${text}`,
  point: (n) => `Difference ${n}`,
  nothing: "Doesn’t mention it",
  result: (a, n, b, m) => (m === 0 ? `All from ${a}` : n === 0 ? `All from ${b}` : `${n} from ${a}, ${m} from ${b}`),
  use: "Use this answer",
};

export type AnswerCompareProps = Omit<React.ComponentProps<"section">, "children"> & {
  answers: [ComparedAnswer, ComparedAnswer];
  /** Keep the names back until every choice is made. On by default. */
  blind?: boolean;
  /** The answer that was put together, and whose each choice was. */
  onUse?: (text: string, picks: string[]) => void;
  words?: Partial<Words>;
};

/** Two answers to one question, folded together where they agree. */
export function AnswerCompare({ answers, blind = true, onUse, words: wordsProp, className, ...props }: AnswerCompareProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [a, b] = answers;
  const points = useMemo(() => alignAnswers(a.text, b.text), [a.text, b.text]);
  const [picks, setPicks] = useState<Record<number, Side>>({});
  const open = points.map((p, i) => (p.kind === "differ" ? i : -1)).filter((i) => i >= 0);
  const left = open.filter((i) => !picks[i]).length;
  const told = !blind || (open.length > 0 && left === 0);
  const names: Record<Side, string> = told ? { a: a.name, b: b.name } : { a: words.hidden[0], b: words.hidden[1] };
  const made = points.map((p, i) => (p.kind === "same" ? p.a : picks[i] ? p[picks[i]!] : undefined)).filter(Boolean).join(" ");
  const from = (s: Side) => open.filter((i) => picks[i] === s).length;

  let n = 0;
  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-compare-answers" data-told={told || undefined} className={cn("moon-versus", className)} {...props}>
      <header className="moon-versus-head">
        <h3 id={`${uid}-title`}>{words.title}</h3>
        <span role="status">{open.length === 0 ? words.none : left ? words.left(left) : words.result(a.name, from("a"), b.name, from("b"))}</span>
      </header>
      {open.length > 0 && (
        <div aria-hidden className="moon-versus-names">
          {(["a", "b"] as const).map((s) => (
            <span key={`${s}${told}`}>{names[s]}</span>
          ))}
        </div>
      )}
      <div className="moon-versus-points" data-alone={open.length === 0 || undefined}>
        {points.map((p, i) => {
          if (p.kind === "same")
            return (
              <p key={i} dir="auto" className="moon-versus-same">
                {p.a}
              </p>
            );
          n++;
          return (
            <div key={i} role="radiogroup" aria-label={words.point(n)} className="moon-versus-pair" data-made={picks[i] || undefined}>
              {(["a", "b"] as const).map((s) => {
                const [mine, other] = s === "a" ? [p.a, p.b] : [p.b, p.a];
                const on = picks[i] === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on || (!picks[i] && s === "a") ? 0 : -1}
                    aria-label={words.take(names[s], mine ?? words.nothing)}
                    onClick={() => setPicks((all) => ({ ...all, [i]: s }))}
                    onKeyDown={(e) => {
                      if (!/^Arrow/.test(e.key)) return;
                      e.preventDefault();
                      const next = (s === "a" ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling) as HTMLElement | null;
                      setPicks((all) => ({ ...all, [i]: s === "a" ? "b" : "a" }));
                      next?.focus();
                    }}
                  >
                    <span aria-hidden className="moon-versus-tick">
                      <Check />
                    </span>
                    <span aria-hidden key={`name${told}`} className="moon-versus-name">
                      {names[s]}
                    </span>
                    <span dir="auto" data-nothing={mine === undefined || undefined}>
                      {mine === undefined
                        ? words.nothing
                        : other === undefined
                          ? mine
                          : changedWords(other, mine, bare).map((w, k) => (
                              <span key={k} data-changed={w.changed || undefined}>
                                {w.text}
                              </span>
                            ))}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {onUse && (
        <footer className="moon-versus-foot">
          <Button size="sm" register={false} disabled={left > 0} onClick={() => onUse(made, open.map((i) => (picks[i] === "a" ? a.id : b.id)))}>
            {words.use}
          </Button>
        </footer>
      )}
    </section>
  );
}
