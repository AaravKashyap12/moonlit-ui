"use client";

import { NumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Pencil } from "./pencil";
import { isSumKey, workOut } from "./sum";
import "./moonlit.css";
import "./number-stepper.css";

/*
 * Number stepper: a counter between two typewriter keys.
 *
 * Counter: when a key is pressed, only the digits that changed roll, inside
 * a clip, in the direction of travel (360 ms, most of it in the first 100). A
 * carry reads like one: the column that wraps (9 → 0) leads and each column to
 * its left follows 40 ms later, so 99 → 100 takes 440 ms in all. The roll is a paper-thin layer
 * over the real input, whose own text is clear while it shows, so the caret,
 * selection and direct typing all stay with the input. While you type, the
 * input's own text shows instead. Arrow keys, held keys and press-and-hold
 * repeat change the digits at once, so fast changes stay readable.
 *
 * Sums: type 12*40, or +10%, and the window widens to hold the sum with its
 * answer beside it in pencil. Enter inks the answer. One that begins with a
 * sign goes on from the number already there. Escape puts it back.
 *
 * Keys: − and + give under the finger on pointerdown (and on the arrow keys)
 * and settle back on release.
 *
 * End stop: stepping past min or max from the keyboard nudges the counter
 * 2 px toward the limit and lets it settle back (360 ms), so the key press
 * is felt even when nothing changes.
 */

/** Each column to the left of a carry starts this much later (ms), up to CARRY_MAX. */
const CARRY_MS = 40;
const CARRY_MAX = 80;
/** Changes closer together than this are a repeat: no roll, the latest value shows at once. By then a roll is within a pixel
 *  of home (--moon-ease-quiet does most of the distance early), so a new one takes over without a visible cut and steady clicking still rolls. */
const REPEAT_MS = 240;

/** `lead`: per digit position counted from the right, how late that column starts (ms). */
type Roll = { dir: 1 | -1; animate: boolean; lead?: number[] };

const isDigit = (c: string) => c >= "0" && c <= "9";

function Cell({ char, roll, lead }: { char: string; roll: Roll; lead: number }) {
  const [state, setState] = useState({ cur: char, old: null as string | null, dir: roll.dir, n: 0, lead: 0 });
  if (state.cur !== char) {
    setState({ cur: char, old: roll.animate && isDigit(char) && isDigit(state.cur) ? state.cur : null, dir: roll.dir, n: state.n + 1, lead });
  }
  if (!isDigit(char)) return <span className="stepper-glyph">{char}</span>;
  return (
    <span
      className="moon-stepper-cell"
      data-dir={state.dir === 1 ? "up" : "down"}
      style={state.lead ? ({ "--carry": `${state.lead}ms` } as React.CSSProperties) : undefined}
    >
      {state.old != null && (
        <span key={`o${state.n}`} className="moon-stepper-digit moon-stepper-digit-out">
          {state.old}
        </span>
      )}
      <span key={`i${state.n}`} className={cn("moon-stepper-digit", state.old != null && "moon-stepper-digit-in")}>
        {state.cur}
      </span>
    </span>
  );
}

/** How late each changed column starts, counted from the right: the first column that changes leads. */
function carry(from: string, to: string) {
  const lead: number[] = [];
  let k = 0;
  for (let p = 0; p < to.length; p++) {
    const a = from[from.length - 1 - p];
    const b = to[to.length - 1 - p];
    if (a !== b && a !== undefined && isDigit(a) && isDigit(b)) lead[p] = Math.min(CARRY_MAX, CARRY_MS * k++);
  }
  return lead;
}

/** Right-aligned cells, so each place value keeps its cell. */
function Counter({ text, roll }: { text: string; roll: Roll }) {
  const chars = [...text];
  return (
    <>
      {chars.map((c, i) => (
        <Cell key={chars.length - i} char={c} roll={roll} lead={roll.lead?.[chars.length - 1 - i] ?? 0} />
      ))}
    </>
  );
}

export type NumberStepperProps = React.ComponentProps<typeof NumberField.Root> & {
  /** Visible label. Without one, pass aria-label. */
  label?: React.ReactNode;
  "aria-label"?: string;
  /** Classes for the counter window, e.g. a width. */
  inputClassName?: string;
  /** Lets a sum be typed. On by default. */
  sums?: boolean;
};

const digitsOnly = (n: number, locale: Intl.LocalesArgument) => n.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 12 });
/** Signs as they are printed, not as they are on the keys. Each is still one character, so the caret keeps its place. */
const setSigns = (s: string) => s.replace(/[*xX]/g, "×").replace(/\//g, "÷").replace(/-/g, "−");
/** Puts text into the real field as if it had been typed, so Base UI reads, limits and reports it as usual. */
function typeOver(input: HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The real field. Base UI writes to it a moment after the value changes, so it says when it has. */
function Entry({ onWritten, ...props }: React.ComponentProps<"input"> & { onWritten: () => void }) {
  const written = useRef(onWritten);
  useLayoutEffect(() => {
    written.current = onWritten;
  });
  useLayoutEffect(() => written.current(), [props.value]);
  return <input {...props} />;
}

/**
 * A number field with − and + keycaps and a rolling counter. Arrow keys,
 * Page Up/Down, Home/End and direct typing all work; Shift steps by largeStep.
 */
export function NumberStepper({
  label,
  className,
  inputClassName,
  onValueChange,
  id: idProp,
  sums = true,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  ...props
}: NumberStepperProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [sum, setSum] = useState<string | null>(null);
  /** The answer has just been chosen: its digits are gone over in ink. */
  const [inking, setInking] = useState<"wet" | "dry" | null>(null);
  const sumRef = useRef<HTMLInputElement>(null);
  /** Whether the reader was in the field when the sum was begun. */
  const theirs = useRef(true);
  const over = useRef(false);
  const answer = sum === null ? undefined : workOut(sum);
  // as fine as the field counts and no finer: nobody orders 39.6 copies
  const places = Math.max(props.format?.maximumFractionDigits ?? (props.format?.style === "currency" ? 2 : 0), typeof props.step === "number" ? (String(props.step).split(".")[1] ?? "").length : 0);
  const fits = (n: number) => Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, props.step === "any" ? n : Number(n.toFixed(places))));
  const shown = answer === undefined ? "" : fits(answer).toLocaleString(props.locale, props.format);
  // when it keeps its own value only Base UI re-renders, so say that something changed
  const [, changed] = useState(0);
  const roll = useRef<Roll>({ dir: 1, animate: false });
  const pending = useRef<Roll | null>(null);
  const last = useRef({ at: 0, value: (props.value ?? props.defaultValue ?? null) as number | null });
  const held = () => (props.value !== undefined ? props.value : last.current.value);
  /** The value was changed from outside after the last key: what was typed is out of date. */
  const overtaken = useRef(false);
  useLayoutEffect(() => {
    // a parent that rounds or limits what was typed answers at once, and that is not a change from outside
    if (props.value !== undefined && props.value !== last.current.value && performance.now() - last.current.at > 100) overtaken.current = true;
  }, [props.value]);

  // Show whatever Base UI formatted into the input, so the counter and the
  // input always agree, whatever the locale or format.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || typing || input.value === text) return;
    // a change recorded by onValueChange in the last moment (a clamped
    // step that printed nothing new can leave a stale one behind)
    if (pending.current && performance.now() - last.current.at < 500) {
      roll.current = { ...pending.current, lead: carry(text, input.value) };
      pending.current = null;
    } else {
      // a value set from outside: compare the numbers we can read
      const a = Number.parseFloat(text.replace(/[^\d.-]/g, ""));
      const b = Number.parseFloat(input.value.replace(/[^\d.-]/g, ""));
      roll.current = { dir: b < a ? -1 : 1, animate: text !== "" && !Number.isNaN(a) && !Number.isNaN(b), lead: carry(text, input.value) };
    }
    setText(input.value);
  });

  useLayoutEffect(() => {
    if (sum === null || !theirs.current || document.activeElement === sumRef.current) return;
    sumRef.current?.focus();
    sumRef.current?.setSelectionRange(sum.length, sum.length);
  }, [sum]);
  useLayoutEffect(() => {
    if (!inking) return;
    if (inking === "wet") {
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setInking("dry")));
      return () => cancelAnimationFrame(frame);
    }
    const t = window.setTimeout(() => setInking(null), 560);
    return () => clearTimeout(t);
  }, [inking]);

  /** Begins a sum from what is in the field, or from the number that was there. */
  const begin = (input: HTMLInputElement, key: string) => {
    const all = !input.value || (input.selectionStart === 0 && input.selectionEnd === input.value.length);
    const plain = input.value.replace(/[^\d.,-]/g, "");
    const now = (typing ? last.current.value : held()) ?? null;
    const from = all && now != null ? digitsOnly(now, "en-US") : (workOut(plain) ?? now ?? "").toString();
    theirs.current = document.activeElement === input;
    over.current = false;
    setSum(setSigns(key === "(" && all ? "(" : from + key));
  };
  const finish = (take: boolean) => {
    // leaving the sum to go back to the field is also a blur: once is enough
    if (over.current) return;
    over.current = true;
    const input = inputRef.current;
    const n = answer;
    const back = document.activeElement === sumRef.current;
    setSum(null);
    if (!input) return;
    if (take && n !== undefined) {
      typeOver(input, digitsOnly(fits(n), props.locale));
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setInking("wet");
      setTyping(false);
    }
    if (back) {
      // out and in again, so that the field sets the number the way it always does
      input.focus();
      input.blur();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  };

  /** A held-against-the-stop nudge, when a step would pass min or max. */
  const knock = (dir: 1 | -1) => {
    const el = counterRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // --moon-tempo-mark on --moon-ease-quiet
    el.animate([{ translate: `0 ${-dir * 2}px` }, { translate: "0 0" }], { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
  };

  const press = (which: "increment" | "decrement", down: boolean) => {
    const key = groupRef.current?.querySelector(`[data-slot="moon-number-stepper-${which}"]`);
    if (!key) return;
    if (down) key.setAttribute("data-pressed", "");
    else key.removeAttribute("data-pressed");
  };

  return (
    <NumberField.Root
      id={id}
      data-slot="moon-number-stepper"
      className={cn("flex flex-col items-start gap-2", className)}
      onValueChange={(value, details) => {
        const reason = details.reason;
        // leaving the field must not put an old number back over a newer one
        if (overtaken.current && (details.event.type === "focusout" || details.event.type === "blur")) {
          overtaken.current = false;
          return details.cancel();
        }
        overtaken.current = false;
        const prev = held();
        onValueChange?.(value, details);
        const now = performance.now();
        const typed = reason === "input-change" || reason === "input-clear" || reason === "input-paste";
        setTyping(typed);
        if (!typed) {
          // only a pointer press rolls; keys, wheel, scrub and repeats change at once
          const pressed = reason === "increment-press" || reason === "decrement-press";
          const repeat = !pressed || now - last.current.at < REPEAT_MS;
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          pending.current = { dir: prev != null && value != null && value < prev ? -1 : 1, animate: !repeat && !reduced };
        }
        last.current = { at: now, value };
        changed((n) => n + 1);
      }}
      {...props}
    >
      {label && (
        <label htmlFor={id} data-slot="moon-number-stepper-label" className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <NumberField.Group
        ref={groupRef}
        data-slot="moon-number-stepper-group"
        className="flex items-center gap-2"
        onPointerDown={(e) => inputRef.current?.toggleAttribute("data-quiet", e.target !== inputRef.current)}
        onKeyDown={() => inputRef.current?.removeAttribute("data-quiet")}
      >
        <NumberField.Decrement data-slot="moon-number-stepper-decrement" aria-label="Decrease" className="moon-stepper-key moon-target">
          <Minus aria-hidden />
        </NumberField.Decrement>
        <span className="relative">
          <NumberField.Input
            ref={inputRef}
            render={<Entry onWritten={() => changed((n) => n + 1)} />}
            aria-label={label || labelledBy ? undefined : ariaLabel}
            aria-labelledby={labelledBy}
            data-slot="moon-number-stepper-input"
            data-typing={typing ? "" : undefined}
            data-counter={text ? "" : undefined}
            onInput={() => setTyping(true)}
            onBlur={(e) => {
              setTyping(false);
              e.currentTarget.removeAttribute("data-quiet");
            }}
            onKeyDown={(e) => {
              if (sums && isSumKey(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
                const input = e.currentTarget as HTMLInputElement;
                const all = !input.value || (input.selectionStart === 0 && input.selectionEnd === input.value.length);
                // a minus that starts a number, where numbers may be below nothing, is only a minus
                const below = (e.key === "-" || e.key === "−") && (all || input.selectionStart === 0) && (props.min === undefined || props.min < 0);
                const own = e.key === "%" && props.format?.style === "percent";
                if (!below && !own) {
                  e.preventDefault();
                  return begin(input, e.key);
                }
              }
              const up = e.key === "ArrowUp" || e.key === "PageUp";
              const down = e.key === "ArrowDown" || e.key === "PageDown";
              if (up) press("increment", true);
              if (down) press("decrement", true);
              const v = held();
              if (!e.repeat && v != null && ((up && props.max != null && v >= props.max) || (down && props.min != null && v <= props.min))) knock(up ? 1 : -1);
            }}
            onKeyUp={() => {
              press("increment", false);
              press("decrement", false);
            }}
            className={cn("moon-stepper-window", inputClassName)}
          />
          <span ref={counterRef} aria-hidden data-slot="moon-number-stepper-counter" className="moon-stepper-counter" style={sum !== null ? { visibility: "hidden" } : undefined}>
            {inking ? <Pencil on={inking === "wet"}>{text}</Pencil> : <Counter text={text} roll={roll.current} />}
          </span>
          {sum !== null && (
            <span data-slot="moon-number-stepper-sum" className="moon-stepper-sum">
              {/* sets the width: what is typed, and the answer after it */}
              <span aria-hidden className="moon-stepper-sum-size">
                <span className="invisible">{sum}</span>
                <Pencil on data-slot="moon-number-stepper-answer" className={cn(!shown && "opacity-0")}>
                  {` = ${shown}`}
                </Pencil>
              </span>
              <input
                ref={sumRef}
                value={sum}
                onChange={(e) => setSum(setSigns(e.target.value))}
                onBlur={() => finish(answer !== undefined && theirs.current)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "=") {
                    e.preventDefault();
                    if (answer !== undefined) finish(true);
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    finish(false);
                  }
                }}
                autoComplete="off"
                spellCheck={false}
                aria-label={`Sum${typeof label === "string" ? ` for ${label}` : ariaLabel ? ` for ${ariaLabel}` : ""}`}
              />
            </span>
          )}
          <span role="status" className="sr-only">
            {shown && `Equals ${shown}`}
          </span>
        </span>
        <NumberField.Increment data-slot="moon-number-stepper-increment" aria-label="Increase" className="moon-stepper-key moon-target">
          <Plus aria-hidden />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
