"use client";

import { Check, CornerDownRight, GripVertical, Send } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./steer.css";

/*
 * Steer: saying something to an agent while it works.
 *
 * What you write is a slip in the list of what it's doing, and it's heard where
 * you put it: above the step it's on, and it stops at once; under a later one,
 * and it gets that far first. So "not like that" and "when you get there" are
 * the same thing in two places, and nobody has to press Stop to be heard.
 *
 * Until it's read, a slip can be taken back. Once it is, what it changed is
 * under it: the steps that were dropped, struck out, and the new ones.
 */

export type SteerStep = {
  id: string;
  label: string;
  state: "done" | "working" | "next" | "dropped";
  /** It was put in because of something the person said. */
  added?: boolean;
};
export type SteerNote = {
  id: string;
  text: string;
  /** The step it stands after, or null for before the first. */
  after: string | null;
  read?: boolean;
  /** What it did about it, in a few words: "Two steps changed". */
  reply?: string;
};
type Words = {
  title: string;
  placeholder: string;
  field: string;
  move: string;
  say: string;
  now: string;
  after: (label: string) => string;
  end: string;
  waiting: string;
  back: string;
  read: string;
  dropped: string;
  added: string;
};
const WORDS: Words = {
  title: "Doing now",
  placeholder: "Tell it something",
  field: "What to tell it",
  move: "When it hears this",
  say: "Say it",
  now: "Stops what it’s doing to read this",
  after: (label) => `Reads this after “${label}”`,
  end: "Reads this when it’s finished",
  waiting: "Not read yet",
  back: "Take it back",
  read: "Read",
  dropped: "Dropped",
  added: "New",
};

export type SteerProps = Omit<React.ComponentProps<"section">, "children"> & {
  steps: SteerStep[];
  notes?: SteerNote[];
  /** `after` is the step it should be read after. Null: now, before anything more is done. */
  onSay: (text: string, after: string | null) => void;
  onTakeBack?: (id: string) => void;
  defaultText?: string;
  words?: Partial<Words>;
};

type Place = { now: true } | { after: string };
type Row = { key: string; step?: SteerStep; note?: SteerNote; slip?: true };

/** An agent's steps, with a slip among them to write on. It's heard where it's put. */
export function Steer({ steps, notes = [], onSay, onTakeBack, defaultText = "", words: wordsProp, className, ...props }: SteerProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const list = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(defaultText);
  const [chosen, setChosen] = useState<Place | null>(null);
  const [over, setOver] = useState<number | null>(null);

  /* ---- the places it can go: before the step that's being done, and after each one still to be finished */

  const working = steps.findIndex((s) => s.state === "working");
  const open = useMemo(() => steps.map((s, i) => [s, i] as const).filter(([s]) => s.state === "working" || s.state === "next"), [steps]);
  const places = useMemo<{ place: Place; at: number }[]>(
    () => (open.length ? [...(working >= 0 ? [{ place: { now: true } as Place, at: working }] : []), ...open.map(([s, i]) => ({ place: { after: s.id }, at: i + 1 }))] : [{ place: { after: steps.at(-1)?.id ?? "" }, at: steps.length }]),
    [open, working, steps],
  );
  const wanted = chosen ? places.findIndex((p) => ("now" in p.place ? "now" in chosen : "after" in chosen && p.place.after === chosen.after)) : -1;
  // left alone, or its place gone by: it's heard after the step in hand, and never cuts one off unasked
  const settled = wanted >= 0 ? wanted : Math.min(places.length - 1, working >= 0 ? 1 : 0);
  const here = over ?? settled;
  const { place } = places[here]!;
  const last = open.at(-1)?.[0].id;
  const when = "now" in place ? words.now : !open.length || place.after === last ? words.end : words.after(steps.find((s) => s.id === place.after)!.label);

  const rowsAt = useCallback(
    (at: number): Row[] => {
      const out: Row[] = notes.filter((n) => n.after === null).map((note) => ({ key: `n${note.id}`, note }));
      steps.forEach((step, i) => {
        if (i === at) out.push({ key: "slip", slip: true });
        out.push({ key: `s${step.id}`, step }, ...notes.filter((n) => n.after === step.id).map((note) => ({ key: `n${note.id}`, note })));
      });
      if (at >= steps.length) out.push({ key: "slip", slip: true });
      return out;
    },
    [steps, notes],
  );
  const rows = rowsAt(places[settled]!.at);
  // while it's in the hand only what's seen changes order, so the hand never loses it
  const seen = over === null ? null : new Map(rowsAt(places[over]!.at).map((r, i) => [r.key, i]));

  /* ---- everything that changes place goes there, from wherever it was */

  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = new Map<string, number>();
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    for (const el of items) now.set(el.dataset.key!, el.offsetTop);
    for (const el of items) {
      const was = tops.current.get(el.dataset.key!);
      const to = now.get(el.dataset.key!)!;
      if (was === undefined || Math.abs(was - to) < 1 || still) continue;
      const [on] = el.getAnimations().filter((a) => a.id === "place");
      const between = on ? parseFloat(getComputedStyle(el).translate.split(" ")[1] ?? "0") || 0 : 0;
      on?.cancel();
      el.animate([{ translate: `0 ${was + between - to}px` }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)", id: "place" });
    }
    tops.current = now;
  });

  const put = (n: number) => setChosen(places[Math.min(places.length - 1, Math.max(0, n))]!.place);
  const drag = useRef(false);
  const pull = (y: number) => {
    // the gap it's nearest to, by where the steps would stand without it
    const slip = list.current!.querySelector<HTMLElement>('[data-key="slip"]')!;
    const top = list.current!.getBoundingClientRect().top;
    const from = slip.offsetTop;
    const gaps = places.map(({ at }) => {
      const el = list.current!.querySelector<HTMLElement>(`[data-key="s${CSS.escape(steps[Math.min(at, steps.length - 1)]!.id)}"]`)!;
      const edge = at >= steps.length ? el.offsetTop + el.offsetHeight : el.offsetTop;
      return edge > from ? edge - slip.offsetHeight : edge;
    });
    const at = y - top - 24;
    setOver(gaps.reduce((best, g, i) => (Math.abs(g - at) < Math.abs(gaps[best]! - at) ? i : best), 0));
  };
  const drop = () => {
    if (!drag.current) return;
    drag.current = false;
    if (over !== null) put(over);
    setOver(null);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };
  // a real change of place takes the slip out of the page and puts it back, and the keyboard with it
  const keyed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (keyed.current && document.activeElement !== keyed.current) keyed.current.focus({ preventScroll: true });
    keyed.current = null;
  }, [settled]);
  const say = () => {
    if (!text.trim()) return;
    onSay(text.trim(), "now" in place ? (steps[working - 1]?.id ?? null) : place.after);
    setText("");
    setChosen(null);
    field.current?.focus();
  };

  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-steer" data-held={over !== null || undefined} className={cn("moon-steer", className)} {...props}>
      <h3 id={`${uid}-title`}>{words.title}</h3>
      <ol ref={list}>
        {rows.map((r) => {
          const style = seen ? { order: seen.get(r.key) } : undefined;
          if (r.step)
            return (
              <li key={r.key} data-key={r.key} data-state={r.step.state} data-added={r.step.added || undefined} className="moon-steer-step" style={style}>
                <span aria-hidden className="moon-steer-mark">
                  {r.step.state === "done" ? <Check /> : <i />}
                </span>
                <span dir="auto" className="moon-steer-label">
                  {r.step.label}
                </span>
                {(r.step.state === "dropped" || r.step.added) && <small>{r.step.state === "dropped" ? words.dropped : words.added}</small>}
              </li>
            );
          if (r.note)
            return (
              <li key={r.key} data-key={r.key} data-read={r.note.read || undefined} className="moon-steer-note" style={style}>
                <p dir="auto">{r.note.text}</p>
                <div>
                  {r.note.read ? (
                    <span>
                      <Check aria-hidden />
                      {r.note.reply ?? words.read}
                    </span>
                  ) : (
                    <>
                      <span>{words.waiting}</span>
                      {onTakeBack && (
                        <button type="button" onClick={() => onTakeBack(r.note!.id)}>
                          {words.back}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          return (
            <li key={r.key} data-key={r.key} data-now={"now" in place || undefined} className="moon-steer-slip" style={style}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  say();
                }}
              >
                <div
                  ref={grip}
                  role="slider"
                  tabIndex={places.length > 1 ? 0 : -1}
                  aria-orientation="vertical"
                  aria-label={words.move}
                  aria-valuemin={0}
                  aria-valuemax={places.length - 1}
                  aria-valuenow={here}
                  aria-valuetext={when}
                  className="moon-steer-grip moon-target"
                  onPointerDown={(e) => {
                    if (e.button || places.length < 2) return;
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = true;
                    setOver(settled);
                  }}
                  onPointerMove={(e) => drag.current && pull(e.clientY)}
                  onPointerUp={drop}
                  onPointerCancel={drop}
                  onKeyDown={(e) => {
                    const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
                    if (!by) return;
                    e.preventDefault();
                    keyed.current = e.currentTarget;
                    put(settled + by);
                  }}
                >
                  <GripVertical aria-hidden />
                </div>
                <div className="moon-steer-field" dir="auto">
                  <span aria-hidden>{`${text || words.placeholder}\u200b`}</span>
                  <textarea
                    ref={field}
                    rows={1}
                    value={text}
                    aria-label={words.field}
                    aria-describedby={`${uid}-when`}
                    placeholder={words.placeholder}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        say();
                      }
                      // without leaving the words: ⌥ and an arrow move the whole slip
                      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                        e.preventDefault();
                        keyed.current = e.currentTarget;
                        put(settled + (e.key === "ArrowUp" ? -1 : 1));
                      }
                    }}
                  />
                </div>
                <Button size="icon-sm" variant="brand" register={false} type="submit" aria-label={words.say} disabled={!text.trim()}>
                  <Send aria-hidden />
                </Button>
              </form>
              <p id={`${uid}-when`}>
                <CornerDownRight aria-hidden />
                <span key={when}>{when}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
