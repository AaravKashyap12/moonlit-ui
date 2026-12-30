"use client";

import { Minus, Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./research-plan.css";

/*
 * Research plan: what will be looked into, and for how long.
 *
 * The time is a strip, and each question has a length of it. Pull the join
 * between two questions and one gets the minutes the other gives up, with how
 * many sources that buys. So what matters most is said by hand, before
 * anything is spent, and not found out afterwards.
 *
 * While it works the same strip fills. At the end each question says how many
 * sources agree and how many don't, and says so when nothing certain was found.
 */

export type ResearchQuestion = {
  id: string;
  text: string;
  /** Whole minutes. */
  minutes: number;
  /** How far through it is, 0 to 1. */
  progress?: number;
  /** Once it's been looked into. */
  agree?: number;
  against?: number;
  finding?: React.ReactNode;
};
type Words = {
  title: string;
  time: (minutes: number) => string;
  sources: (n: number) => string;
  start: (minutes: number) => string;
  add: string;
  question: (n: number) => string;
  ask: string;
  remove: (text: string) => string;
  more: string;
  less: string;
  /** Names a join: "Time between 1 and 2". */
  join: (a: number, b: number) => string;
  joined: (a: string, b: string) => string;
  read: (n: number) => string;
  agree: (n: number) => string;
  against: (n: number) => string;
  nothing: string;
};
const WORDS: Words = {
  title: "What to look into",
  time: (n) => `${n} min`,
  sources: (n) => `about ${n} sources`,
  start: (n) => `Look into it, ${n} min`,
  add: "Add a question",
  question: (n) => `Question ${n}`,
  ask: "What else should it find out?",
  remove: (text) => `Remove ${text || "this question"}`,
  more: "A minute more",
  less: "A minute less",
  join: (a, b) => `Time between ${a} and ${b}`,
  joined: (a, b) => `${a} and ${b}`,
  read: (n) => `${n} read`,
  agree: (n) => `${n} agree`,
  against: (n) => (n === 1 ? "1 doesn’t" : `${n} don’t`),
  nothing: "Nothing certain",
};

export type ResearchPlanProps = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  questions: ResearchQuestion[];
  /** Given, the plan can be changed. */
  onChange?: (questions: ResearchQuestion[]) => void;
  onStart?: () => void;
  state?: "plan" | "running" | "done";
  /** About how many sources it reads in a minute. */
  perMinute?: number;
  /** More for the foot: where it may look. */
  actions?: React.ReactNode;
  words?: Partial<Words>;
};

/** What will be looked into and for how long, with the minutes shared out by hand. */
export function ResearchPlan({ questions, onChange, onStart, state = "plan", perMinute = 4, actions, words: wordsProp, className, ...props }: ResearchPlanProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const strip = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const added = useRef(0);
  const [near, setNear] = useState<string | null>(null);
  const [pulling, setPulling] = useState<{ join: number; x: number; from: [number, number] } | null>(null);
  const total = questions.reduce((n, q) => n + q.minutes, 0);
  const plan = state === "plan" && !!onChange;

  const set = (changes: Record<string, Partial<ResearchQuestion>>) => onChange?.(questions.map((q) => ({ ...q, ...changes[q.id] })));
  /** Minutes go from one side of a join to the other; neither is left with none. */
  const share = (join: number, left: number, both: number) => {
    const [a, b] = [questions[join]!, questions[join + 1]!];
    const now = Math.min(both - 1, Math.max(1, Math.round(left)));
    if (now !== a.minutes) set({ [a.id]: { minutes: now }, [b.id]: { minutes: both - now } });
  };
  const extend = (by: 1 | -1) => {
    // more goes to whoever has least, and comes off whoever has most
    const q = [...questions].sort((a, b) => (by > 0 ? a.minutes - b.minutes : b.minutes - a.minutes))[0];
    if (q && q.minutes + by >= 1) set({ [q.id]: { minutes: q.minutes + by } });
  };
  const remove = (id: string) => {
    const rest = questions.filter((q) => q.id !== id);
    onChange?.(rest);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("textarea, [data-add]")?.focus());
  };
  const add = () => {
    const id = `${uid}-${++added.current}`;
    onChange?.([...questions, { id, text: "", minutes: 2 }]);
    requestAnimationFrame(() => requestAnimationFrame(() => [...(root.current?.querySelectorAll<HTMLElement>("textarea") ?? [])].at(-1)?.focus()));
  };

  // the more minutes, the deeper the blue
  const least = Math.min(...questions.map((q) => q.minutes));
  const most = Math.max(...questions.map((q) => q.minutes));
  const depth = (q: ResearchQuestion) => (most === least ? 20 : Math.round(12 + (24 * (q.minutes - least)) / (most - least)));

  let before = 0;
  return (
    <section ref={root} aria-labelledby={`${uid}-title`} data-slot="moon-research" data-state={state} data-pulling={pulling ? "" : undefined} className={cn("moon-research", className)} {...props}>
      <header className="moon-research-head">
        <h3 id={`${uid}-title`}>{words.title}</h3>
        {plan && (
          <button type="button" className="moon-research-small moon-target" aria-label={words.less} disabled={questions.every((q) => q.minutes <= 1)} onClick={() => extend(-1)}>
            <Minus aria-hidden />
          </button>
        )}
        <span>{words.time(total)}</span>
        {plan && (
          <button type="button" className="moon-research-small moon-target" aria-label={words.more} disabled={!questions.length} onClick={() => extend(1)}>
            <Plus aria-hidden />
          </button>
        )}
      </header>

      <div ref={strip} className="moon-research-strip">
        {questions.map((q, i) => {
          const from = before;
          before += q.minutes;
          return (
            <div key={q.id} className="moon-research-piece" data-near={near === q.id || undefined} data-none={q.agree === 0 || undefined} style={{ insetInlineStart: `${(from / total) * 100}%`, width: `${(q.minutes / total) * 100}%`, "--research-depth": `${depth(q)}%` } as React.CSSProperties} onPointerEnter={() => setNear(q.id)} onPointerLeave={() => setNear(null)}>
              <span aria-hidden>
                <i style={{ width: `${state === "done" ? 100 : (q.progress ?? 0) * 100}%` }} />
                <b data-over={(state === "done" || (q.progress ?? 0) * q.minutes > 0.6) || undefined}>{i + 1}</b>
              </span>
            </div>
          );
        })}
        {plan &&
          questions.slice(0, -1).map((q, i) => {
            const next = questions[i + 1]!;
            const both = q.minutes + next.minutes;
            const at = questions.slice(0, i + 1).reduce((n, x) => n + x.minutes, 0);
            return (
              <div
                key={q.id}
                role="slider"
                tabIndex={0}
                aria-label={words.join(i + 1, i + 2)}
                aria-valuemin={1}
                aria-valuemax={both - 1}
                aria-valuenow={q.minutes}
                aria-valuetext={words.joined(words.time(q.minutes), words.time(next.minutes))}
                className="moon-research-join"
                data-held={pulling?.join === i || undefined}
                style={{ insetInlineStart: `${(at / total) * 100}%` }}
                onPointerDown={(e) => {
                  if (e.button) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setPulling({ join: i, x: e.clientX, from: [q.minutes, both] });
                }}
                onPointerMove={(e) => {
                  if (pulling?.join !== i) return;
                  const box = strip.current!;
                  const side = getComputedStyle(box).direction === "rtl" ? -1 : 1;
                  share(i, pulling.from[0] + (((e.clientX - pulling.x) * side) / box.offsetWidth) * total, pulling.from[1]);
                }}
                onPointerUp={() => setPulling(null)}
                onPointerCancel={() => setPulling(null)}
                onKeyDown={(e) => {
                  const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
                  const by = e.key === "ArrowRight" || e.key === "ArrowUp" ? side : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -side : 0;
                  if (!by) return;
                  e.preventDefault();
                  share(i, q.minutes + by, both);
                }}
              />
            );
          })}
      </div>

      <ol className="moon-research-list">
        {questions.map((q, i) => {
          const found = q.agree !== undefined;
          const read = Math.round(q.minutes * perMinute * (q.progress ?? 0));
          return (
            <li key={q.id} data-near={near === q.id || undefined} onPointerEnter={() => setNear(q.id)} onPointerLeave={() => setNear(null)}>
              <span aria-hidden className="moon-research-number">
                {i + 1}
              </span>
              <div className="moon-research-said">
                {plan ? (
                  <div className="moon-research-field" dir="auto">
                    <span aria-hidden>{`${q.text || words.ask}\u200b`}</span>
                    <textarea rows={1} value={q.text} aria-label={words.question(i + 1)} placeholder={words.ask} onChange={(e) => set({ [q.id]: { text: e.target.value.replace(/\n+/g, " ") } })} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
                  </div>
                ) : (
                  <p dir="auto">{q.text}</p>
                )}
                {found && (
                  <div className="moon-research-found">
                    {q.finding && <p dir="auto">{q.finding}</p>}
                    <p className="moon-research-count">
                      <span aria-hidden className="moon-research-pips">
                        {Array.from({ length: Math.min(24, q.agree! + (q.against ?? 0)) }, (_, k) => (
                          <i key={k} data-against={k >= q.agree! || undefined} />
                        ))}
                      </span>
                      {q.agree ? words.agree(q.agree) : <b>{words.nothing}</b>}
                      {!!q.against && `, ${words.against(q.against)}`}
                    </p>
                  </div>
                )}
              </div>
              {!found && (
                <span className="moon-research-cost">
                  {words.time(q.minutes)}
                  <small>{q.progress ? words.read(read) : words.sources(q.minutes * perMinute)}</small>
                </span>
              )}
              {plan && (
                <button type="button" className="moon-research-small moon-research-remove moon-target" aria-label={words.remove(q.text)} disabled={questions.length < 2} onClick={() => remove(q.id)}>
                  <X aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {(plan || actions) && (
        <footer className="moon-research-foot">
          {plan && (
            <Button size="sm" variant="ghost" data-add onClick={add}>
              <Plus aria-hidden />
              {words.add}
            </Button>
          )}
          <span>{actions}</span>
          {state === "plan" && onStart && (
            <Button size="sm" register={false} disabled={!questions.some((q) => q.text.trim())} onClick={onStart}>
              {words.start(total)}
            </Button>
          )}
        </footer>
      )}
    </section>
  );
}
