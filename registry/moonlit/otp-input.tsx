"use client";

import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./otp-input.css";

/*
 * One-time code, set like type in a composing stick.
 *
 * One real input sits over the cells, so paste, autofill
 * (autocomplete="one-time-code"), undo and screen readers all work as they do
 * in any text field. The cells only draw its value.
 *
 * A typed character is in its cell within 80 ms, with no travel: typing is the
 * most frequent thing here. The caret is one element that glides between cells
 * (140 ms). A paste inks in softer, left to right, in a 45 ms ripple. A
 * rejected code gives one damped shake (520 ms; a keyframe, because it is a
 * one-shot event), and its characters fade out of cells that
 * are already empty: you can type the next try at once, nothing waits for the
 * motion. Under reduced motion characters only fade, the caret moves at once,
 * and the shake becomes the cells inking in the error colour.
 */

export type OtpInputProps = {
  /** Number of cells. */
  length?: number;
  /** Cells per group; a short rule separates groups. 0 for none. */
  groupSize?: number;
  /** `digits` (default) shows a number pad on phones; `alphanumeric` upper-cases letters. */
  mode?: "digits" | "alphanumeric";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Called when the last cell is filled by typing, paste or autofill. Return (or resolve to)
   * `false` to reject the code: the cells shake once and clear. While a returned promise is
   * pending the field is read-only and `aria-busy`.
   */
  onComplete?: (code: string) => boolean | void | Promise<boolean | void>;
  /** Marks the field invalid yourself, for example after an expired code. */
  invalid?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  autoFocus?: boolean;
  /** Inert preview: not focusable, ignores the pointer. */
  inert?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
};

/** ms between cells when several characters arrive at once (paste, autofill). */
const RIPPLE = 45;
/** How long a rejected code's characters stay before they have faded (matches otp.css). */
const GHOST_MS = 600;

/**
 * A one-time code field: one real input under a row of cells. Paste, autofill and keyboard editing
 * work like a normal input; each character inks into its cell, the caret glides, and a rejected
 * code shakes once and clears.
 */
export function OtpInput({
  length = 6,
  groupSize = 3,
  mode = "digits",
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onComplete,
  invalid,
  disabled,
  name,
  id,
  autoFocus,
  inert,
  className,
  ...aria
}: OtpInputProps) {
  const clean = useCallback(
    (raw: string) =>
      (mode === "digits" ? raw.replace(/\D/g, "") : raw.replace(/[^a-z0-9]/gi, "").toUpperCase()).slice(0, length),
    [mode, length],
  );

  const controlled = valueProp !== undefined;
  const [own, setOwn] = useState(() => clean(defaultValue));
  const value = controlled ? clean(valueProp) : own;

  const [focused, setFocused] = useState(false);
  const [pending, setPending] = useState(false);
  /** The last rejected code: its characters fade from the empty cells; `n` restarts the shake. */
  const [ghost, setGhost] = useState<{ code: string; n: number } | null>(null);
  /** Rejected and not yet edited: keeps aria-invalid until the next keystroke. */
  const [rejectedInvalid, setRejectedInvalid] = useState(false);

  const delays = useRef<number[]>([]);
  const gen = useRef(0);
  /** Set by paste: the whole code ripples in from the first cell. */
  const rippleFrom = useRef<number | null>(null);
  const shown = useRef(value);
  const run = useRef(0);
  const rejects = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const cellRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const caretRef = useRef<HTMLSpanElement>(null);
  const caretShown = useRef(false);
  const fallbackId = useId();

  const set = useCallback(
    (next: string) => {
      if (!controlled) setOwn(next);
      onValueChange?.(next);
    },
    [controlled, onValueChange],
  );

  const complete = useCallback(
    (code: string) => {
      if (!onComplete) return;
      const mine = ++run.current;
      const settle = (ok: boolean | void) => {
        if (mine !== run.current) return;
        setPending(false);
        if (ok !== false) return;
        setGhost({ code, n: ++rejects.current });
        setRejectedInvalid(true);
        set("");
      };
      const result = onComplete(code);
      if (result instanceof Promise) {
        setPending(true);
        result.then(settle, () => settle(false));
      } else settle(result);
    },
    [onComplete, set],
  );

  /** Apply a new value from the user. */
  const apply = useCallback(
    (next: string) => {
      setRejectedInvalid(false);
      // typing over a rejected code clears its fading characters at once
      setGhost(null);
      set(next);
      if (next.length === length) complete(next);
    },
    [length, set, complete],
  );

  // the caret stays at the end: cells fill in order, and Backspace takes the last one
  const pinCaret = () => {
    const el = inputRef.current;
    if (!el || document.activeElement !== el) return;
    const end = el.value.length;
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
  };

  // Ripple: characters that arrive together (paste, autofill, a value set from outside) enter
  // one after another, RIPPLE ms apart, at most six steps. Typed characters enter at once.
  if (shown.current !== value) {
    const prev = shown.current;
    let from = rippleFrom.current ?? 0;
    if (rippleFrom.current === null) while (from < prev.length && prev[from] === value[from]) from++;
    rippleFrom.current = null;
    const d: number[] = [];
    if (value.length - from > 1) for (let i = from; i < value.length; i++) d[i] = Math.min(i - from, 5) * RIPPLE;
    delays.current = d;
    shown.current = value;
  }

  const full = value.length >= length;
  const active = Math.min(value.length, length - 1);
  // the caret waits for a rejected code to fade, so it never sits over the old characters
  const showCaret = focused && !full && !pending && !disabled && !ghost;

  // Place the caret by transform at the active cell, in layout units so a scaled preview does not
  // throw it off. It glides only between cells; when it appears it is simply there.
  useLayoutEffect(() => {
    const caret = caretRef.current;
    const cell = cellRefs.current[active];
    if (!caret || !cell) return;
    const x = Math.round(cell.offsetLeft + cell.offsetWidth / 2);
    const jump = !caretShown.current || !showCaret;
    if (jump) caret.style.transition = "opacity 100ms var(--moon-ease-out)";
    caret.style.transform = `translate3d(${x}px,0,0)`;
    // hold the caret solid while typing: the blink restarts after every move
    caret.style.animation = "none";
    void caret.offsetWidth;
    caret.style.animation = "";
    if (jump) caret.style.transition = "";
    caretShown.current = showCaret;
  }, [active, showCaret, length]);

  // drop the ghost once it has faded; a newer rejection keeps its own
  useEffect(() => {
    if (!ghost) return;
    const t = window.setTimeout(() => setGhost((g) => (g && g.n === ghost.n ? null : g)), GHOST_MS);
    return () => window.clearTimeout(t);
  }, [ghost]);

  const isInvalid = invalid || rejectedInvalid;

  return (
    <div
      data-slot="moon-otp"
      data-focused={focused ? "" : undefined}
      data-invalid={isInvalid ? "" : undefined}
      data-pending={pending ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      inert={inert || undefined}
      className={cn("moon-otp", className)}
    >
      <div data-slot="moon-otp-row" className="moon-otp-row" data-shake={ghost ? (ghost.n % 2 ? "a" : "b") : undefined}>
        {Array.from({ length }, (_, i) => {
          const c = value[i] ?? "";
          const g = !c && ghost ? ghost.code[i] : undefined;
          return (
            <Fragment key={i}>
              {groupSize > 0 && i > 0 && i % groupSize === 0 && <span aria-hidden data-slot="moon-otp-separator" className="moon-otp-separator" />}
              <span
                ref={(el) => {
                  cellRefs.current[i] = el;
                }}
                data-slot="moon-otp-cell"
                data-filled={c ? "" : undefined}
                data-active={focused && !pending && i === active ? "" : undefined}
                className="moon-otp-cell"
              >
                {c && (
                  <span
                    key={`${gen.current}-${c}`}
                    data-slot="moon-otp-char"
                    data-ripple={delays.current[i] === undefined ? undefined : ""}
                    className="moon-otp-char"
                    style={delays.current[i] ? { transitionDelay: `${delays.current[i]}ms` } : undefined}
                  >
                    {c}
                  </span>
                )}
                {g && (
                  <span key={`ghost-${ghost?.n}`} aria-hidden data-slot="moon-otp-ghost" className="moon-otp-ghost">
                    {g}
                  </span>
                )}
              </span>
            </Fragment>
          );
        })}
        <span ref={caretRef} aria-hidden data-slot="moon-otp-caret" data-visible={showCaret ? "" : undefined} className="moon-otp-caret" />
      </div>
      <input
        ref={inputRef}
        id={id ?? fallbackId}
        data-slot="moon-otp-input"
        className="moon-otp-input"
        name={name}
        value={value}
        type="text"
        inputMode={mode === "digits" ? "numeric" : "text"}
        pattern={mode === "digits" ? "[0-9]*" : "[A-Za-z0-9]*"}
        autoComplete="one-time-code"
        autoCapitalize={mode === "digits" ? "off" : "characters"}
        autoCorrect="off"
        spellCheck={false}
        maxLength={length}
        autoFocus={autoFocus}
        disabled={disabled}
        readOnly={pending}
        tabIndex={inert ? -1 : undefined}
        aria-invalid={isInvalid || undefined}
        aria-busy={pending || undefined}
        aria-label={aria["aria-label"] ?? (aria["aria-labelledby"] ? undefined : `${length}-${mode === "digits" ? "digit" : "character"} code`)}
        aria-labelledby={aria["aria-labelledby"]}
        aria-describedby={aria["aria-describedby"]}
        onChange={(e) => {
          const next = clean(e.target.value);
          if (next !== value) apply(next);
        }}
        onPaste={(e) => {
          // a pasted code replaces what is there and ripples in from the first cell
          const text = clean(e.clipboardData.getData("text"));
          e.preventDefault();
          if (!text || pending) return;
          gen.current++;
          rippleFrom.current = 0;
          apply(text);
        }}
        onFocus={() => {
          setFocused(true);
          requestAnimationFrame(pinCaret);
        }}
        onBlur={() => setFocused(false)}
        onSelect={pinCaret}
        onPointerUp={pinCaret}
      />
    </div>
  );
}
