"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./suggestions.css";

/*
 * Suggestions: what to ask for next, and how much of it.
 *
 * Press one and it's asked. One with notches can be pulled: it stretches under
 * the finger, and what it asks for grows with it, from "A little shorter" to
 * "One sentence". Let go to ask for what it says. Move away from the row to
 * change your mind.
 *
 * `onPreview` is told at every notch, so the thing being changed can answer
 * while the suggestion is still in the hand.
 */

export type Suggestion = {
  id: string;
  /** "Shorter". At rest, and what's asked for if it has no notches. */
  label: string;
  /** From least to most: "A little shorter", "Half as long", "One sentence". */
  steps?: string[];
  icon?: React.ReactNode;
};
export type SuggestionChoice = { id: string; text: string; /** Which notch, from 0. Null for one with none. */ step: number | null };

export type SuggestionsProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  items: Suggestion[];
  onPick: (choice: SuggestionChoice) => void;
  /** What letting go now would ask for, or null when it's back at rest. */
  onPreview?: (choice: SuggestionChoice | null) => void;
  /** Names the group. */
  label?: string;
  /** Said of one that can be pulled. */
  hint?: string;
  disabled?: boolean;
};

/** From one notch to the next, in px. */
const NOTCH = 46;
/** It gives freely between notches and is drawn to each one. */
const drawn = (d: number) => {
  const near = Math.round(d / NOTCH);
  const off = d / NOTCH - near;
  return (near + Math.sign(off) * 0.5 * Math.abs(off * 2) ** 1.5) * NOTCH;
};

function Chip({ item, onPick, onPreview, hintId, disabled }: { item: Suggestion; onPick: SuggestionsProps["onPick"]; onPreview?: SuggestionsProps["onPreview"]; hintId: string; disabled?: boolean }) {
  const steps = item.steps ?? [];
  const last = steps.length - 1;
  // how far it's pulled, in px; null at rest
  const [pull, setPull] = useState<number | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [away, setAway] = useState(false);
  const [rest, setRest] = useState<{ width: number } | null>(null);
  const [shift, setShift] = useState(0);
  const from = useRef<{ x: number; y: number; back: number } | null>(null);
  const moved = useRef(false);
  const place = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const text = step === null || away ? item.label : steps[step]!;

  const at = (next: number | null) => {
    if (next === step) return;
    setStep(next);
    onPreview?.(next === null ? null : { id: item.id, text: steps[next]!, step: next });
  };
  const letGo = () => {
    from.current = null;
    setPull(null);
    setAway(false);
    at(null);
  };
  const ask = (n: number | null) => onPick(n === null ? { id: item.id, text: item.label, step: null } : { id: item.id, text: steps[n]!, step: n });

  // while it's longer than its place it lies over its neighbours, and never past the edge of the window
  useLayoutEffect(() => {
    const el = chip.current;
    const home = place.current;
    if (!el || !home || step === null) return setShift(0);
    const box = home.getBoundingClientRect();
    const wide = el.offsetWidth;
    const rtl = getComputedStyle(el).direction === "rtl";
    setShift(rtl ? Math.max(0, 12 - (box.right - wide)) : -Math.max(0, box.left + wide - (document.documentElement.clientWidth - 12)));
  }, [step, pull]);

  return (
    <span ref={place} className="moon-suggest-place" style={rest ? { width: rest.width } : undefined}>
      <button
        ref={chip}
        type="button"
        disabled={disabled}
        className="moon-suggest-chip"
        data-pulled={step !== null || undefined}
        data-held={pull !== null || undefined}
        data-away={away || undefined}
        aria-describedby={steps.length ? hintId : undefined}
        style={{ minWidth: rest ? rest.width + (away ? 0 : drawn(pull ?? (step ?? 0) * NOTCH)) : undefined, translate: shift ? `${shift}px 0` : undefined }}
        onPointerDown={(e) => {
          if (!steps.length || e.button) return;
          moved.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          setRest({ width: place.current!.getBoundingClientRect().width });
          from.current = { x: e.clientX, y: e.clientY, back: getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1 };
        }}
        onPointerMove={(e) => {
          const start = from.current;
          if (!start) return;
          const d = (e.clientX - start.x) * start.back;
          if (!moved.current && Math.abs(e.clientX - start.x) < 5 && Math.abs(e.clientY - start.y) < 5) return;
          moved.current = true;
          const gone = Math.abs(e.clientY - start.y) > 64;
          setAway(gone);
          // past the last notch it gives less and less
          const most = last * NOTCH;
          setPull(Math.max(0, d > most ? most + 22 * (1 - Math.exp((most - d) / 60)) : d));
          at(gone ? null : Math.min(last, Math.max(0, Math.round(d / NOTCH))));
        }}
        onPointerUp={() => {
          if (!from.current) return;
          if (moved.current && !away && step !== null) ask(step);
          letGo();
        }}
        onPointerCancel={letGo}
        onClick={(e) => {
          // the end of a pull has already been answered
          if (moved.current && e.detail) {
            moved.current = false;
            return;
          }
          ask(steps.length ? (step ?? 0) : null);
          letGo();
        }}
        onKeyDown={(e) => {
          if (!steps.length) return;
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const more = rtl ? "ArrowLeft" : "ArrowRight";
          const less = rtl ? "ArrowRight" : "ArrowLeft";
          if (e.key === more || e.key === less) {
            e.preventDefault();
            setRest((r) => r ?? { width: place.current!.getBoundingClientRect().width });
            const next = (step ?? -1) + (e.key === more ? 1 : -1);
            at(next < 0 ? null : Math.min(last, next));
          }
          if (e.key === "Escape" && step !== null) {
            e.stopPropagation();
            letGo();
          }
        }}
        onBlur={() => step !== null && !from.current && letGo()}
      >
        {item.icon}
        <span key={text} className="moon-suggest-text">
          {text}
        </span>
        {steps.length > 0 && (
          <span aria-hidden className="moon-suggest-notches">
            {steps.map((s, i) => (
              <i key={s} data-on={(step !== null && !away && i <= step) || undefined} style={{ height: `${5 + (i / Math.max(1, last)) * 7}px` }} />
            ))}
          </span>
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {step === null ? "" : text}
      </span>
    </span>
  );
}

/** Things to ask for next. One with notches can be pulled, to ask for more or less of it. */
export function Suggestions({ items, onPick, onPreview, label = "Suggestions", hint = "Left and right arrows say how much", disabled, className, ...props }: SuggestionsProps) {
  const uid = useId();
  return (
    <div role="group" aria-label={label} data-slot="moon-suggestions" className={cn("moon-suggest", className)} {...props}>
      {items.map((item) => (
        <Chip key={item.id} item={item} onPick={onPick} onPreview={onPreview} hintId={`${uid}-hint`} disabled={disabled} />
      ))}
      <span id={`${uid}-hint`} hidden>
        {hint}
      </span>
    </div>
  );
}
