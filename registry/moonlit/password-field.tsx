"use client";

import { ArrowBigUp, Check, Copy, Lock, LockOpen, Shuffle, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { guessedIn, makePassword, unknownWord, worthOf, type Piece, type Worth } from "./password-worth";
import "./moonlit.css";
import "./password-field.css";

/*
 * Password field, seen by someone guessing it.
 *
 * Every character lands on the strip as wide as it is worth. The moment eight of them turn out to be a word,
 * they squeeze together into the sliver a word is worth, because a guesser takes it whole. So the strip is not a
 * mark out of five: it is the password with everything predictable pressed out of it, and the padlock is where
 * there is enough left.
 *
 * What is recognised is never printed while the password is hidden; it is spoken of by its place instead. It is
 * all worked out on the page, and nothing is sent.
 */

const ENOUGH = 13.5;

export type PasswordFieldProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, worth: Worth) => void;
  /** Leave the strip out, for signing in. */
  meter?: boolean;
  /** Offer to make one up. */
  suggest?: boolean;
  /** What a guesser would know: the person's name, email, the site's name. */
  own?: string[];
  /** How many digits of guesses are enough. 13.5 stands about ten years of a hundred thousand guesses a second. */
  enough?: number;
  id?: string;
  name?: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** Showing it from the start. */
  defaultShown?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

export function PasswordField({ value: valueProp, defaultValue = "", onValueChange, meter = true, suggest = true, own, enough = ENOUGH, id, name, autoComplete, placeholder, required, disabled, defaultShown = false, className, ...aria }: PasswordFieldProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp ?? ownValue;
  const [shown, setShown] = useState(defaultShown);
  const [caps, setCaps] = useState(false);
  const [made, setMade] = useState(0);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<[number, number] | null>(null);
  const note = useId();
  const details = own?.join("\n") ?? "";
  const worth = useMemo(() => worthOf(value, { own: details.split("\n") }), [value, details]);

  const change = (v: string) => {
    if (valueProp === undefined) setOwnValue(v);
    onValueChange?.(v, worthOf(v, { own: details.split("\n") }));
  };
  // changing what kind of field it is loses the caret's place
  useLayoutEffect(() => {
    if (caret.current && document.activeElement === input.current) input.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [shown]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const state = !value ? "empty" : worth.digits >= enough ? "enough" : worth.digits >= 7 ? "some" : "little";
  const [lead, reason] = why(worth, value, shown, state === "enough");
  const things = worth.pieces.reduce((n, p) => n + (p.kind === "join" ? 0 : p.kind === "random" ? p.to - p.from : 1), 0);
  const listenCaps = (e: React.KeyboardEvent) => setCaps(e.getModifierState?.("CapsLock") ?? false);

  return (
    <div data-slot="moon-password" data-state={state} data-plain={meter ? undefined : ""} className={cn("moon-password", className)}>
      <div className="moon-password-panel">
        <div className="moon-password-row">
          <input
            {...aria}
            ref={input}
            id={id}
            name={name}
            type={shown ? "text" : "password"}
            dir="ltr"
            value={value}
            required={required}
            disabled={disabled}
            placeholder={placeholder}
            autoComplete={autoComplete ?? (meter ? "new-password" : "current-password")}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={meter ? note : undefined}
            onChange={(e) => (setMade(0), change(e.target.value))}
            onKeyDown={listenCaps}
            onKeyUp={listenCaps}
            onBlur={() => setCaps(false)}
          />
          {caps && (
            <span className="moon-password-caps" role="status">
              <ArrowBigUp aria-hidden /> Caps lock
            </span>
          )}
          {shown && value && (
            <button type="button" className="moon-password-tool moon-target" aria-label={copied === "yes" ? "Copied" : copied === "no" ? "Couldn’t copy. Select it and copy it by hand" : "Copy"} data-done={copied ?? undefined} onClick={() => Promise.resolve().then(() => navigator.clipboard.writeText(value)).then(() => setCopied("yes"), () => setCopied("no"))}>
              {copied === "yes" ? <Check strokeWidth={2.6} /> : copied === "no" ? <X strokeWidth={2.6} /> : <Copy />}
            </button>
          )}
          <button
            type="button"
            className="moon-password-tool moon-password-eye moon-target"
            aria-label="Show the password"
            aria-pressed={shown}
            disabled={disabled}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              const el = input.current;
              if (el) caret.current = [el.selectionStart ?? value.length, el.selectionEnd ?? value.length];
              setShown(!shown);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="2.8" />
              <path className="moon-password-lid" pathLength={1} d="M4 20 20 4" />
            </svg>
          </button>
        </div>
        {meter && (
          <div className="moon-password-seen">
            <Strip key={made} worth={worth} text={shown ? value : null} length={value.length} enough={enough} made={made > 0} />
            <p id={note} className="moon-password-why" aria-live="polite">
              <strong>{lead}</strong> <span>{reason}</span>
            </p>
          </div>
        )}
      </div>
      {meter && (
        <div className="moon-password-foot">
          <span>
            {value ? (
              <>
                {value.length} {value.length === 1 ? "character" : "characters"}, {things} {things === 1 ? "thing" : "things"}
                <span className="moon-password-rest"> to guess</span>
              </>
            ) : (
              "Nothing is sent"
            )}
          </span>
          {suggest && (
            <button
              type="button"
              disabled={disabled}
              className="moon-password-make"
              onClick={() => {
                setMade((n) => n + 1);
                setShown(true);
                change(makePassword(enough, "-", own));
              }}
            >
              <Shuffle aria-hidden /> Make one for me
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---- the strip */

const SAID: Record<Piece["kind"], string> = { common: "well known", own: "about you", word: "word", year: "year", date: "date", run: "in a row", keys: "keys in a row", again: "repeated", random: "", join: "" };

function Strip({ worth, text, length, enough, made }: { worth: Worth; text: string | null; length: number; enough: number; made: boolean }) {
  // four thirds of what is enough fits; past that it all draws in together
  const room = Math.max((enough * 4) / 3, worth.digits * 1.02);
  const per = 100 / room;
  const cells: React.ReactNode[] = [];
  const names: React.ReactNode[] = [];
  let at = 0;
  worth.pieces.forEach((p, i) => {
    const n = p.to - p.from;
    const whole = p.kind !== "random";
    const each = (p.digits / n) * per;
    const said = whole ? (text ? text.slice(p.from, p.to) : SAID[p.kind]) : "";
    // printed only where it fits: a hundredth of the strip is about 3.4 px, and a letter about 6.3
    const fits = said !== "" && p.digits * per * 3.4 - 6 > said.length * 6.3;
    for (let c = 0; c < n; c++)
      cells.push(
        <i
          key={p.from + c}
          data-first={!whole || c === 0 ? "" : undefined}
          data-last={!whole || c === n - 1 ? "" : undefined}
          data-join={p.kind === "join" ? "" : undefined}
          data-named={fits ? "" : undefined}
          style={{ width: `max(${each.toFixed(3)}%, ${p.kind === "join" ? 0 : whole ? 5 / n : 5}px)`, "--i": made ? i : 0 } as React.CSSProperties}
        />,
      );
    if (fits)
      names.push(
        <span key={p.from} data-long={said.length > 5 ? "" : undefined} style={{ insetInlineStart: `${(at * per).toFixed(3)}%`, width: `${(p.digits * per).toFixed(3)}%`, "--i": made ? i : 0 } as React.CSSProperties}>
          {said}
        </span>,
      );
    at += p.digits;
  });
  const open = worth.digits < enough;
  return (
    <div aria-hidden className="moon-password-strip" data-made={made ? "" : undefined} style={{ "--at": `${(enough * per).toFixed(3)}%` } as React.CSSProperties}>
      <span className="moon-password-track">
        {length > 0 && cells}
        {names}
      </span>
      <span className="moon-password-line">
        <b>{open ? <LockOpen /> : <Lock />}</b>
      </span>
    </div>
  );
}

/* ---- in words */

/** Where a piece is, for when it can't be printed. */
function where(p: Piece, length: number) {
  const n = p.to - p.from;
  if (n === length) return "All of it";
  if (p.from === 0) return `The first ${n}`;
  if (p.to === length) return `The last ${n}`;
  return `Characters ${p.from + 1} to ${p.to}`;
}

function why(w: Worth, password: string, shown: boolean, enough: boolean): [string, string] {
  if (!password) return ["A few ordinary words", "beat one clever one."];
  const time = guessedIn(w.seconds);
  const known = w.pieces.filter((p) => p.kind !== "random" && p.kind !== "join");
  const words = known.filter((p) => p.kind === "word");
  if (enough) {
    const lead = time.startsWith("in longer") ? "Longer than anyone will try." : `It would take ${time.replace(/^in /, "")}.`;
    // it can't know every name, so it doesn't promise what it can't see
    const strange = unknownWord(password, w);
    if (strange) return [lead, `Unless ${shown ? `“${strange}”` : "part of it"} is a name or a word. Then it is worth far less.`];
    return [lead, words.length > 2 ? "Words that don’t belong together are hard to guess and easy to keep." : "No word, name or pattern in it."];
  }
  const lead = `Guessed ${time}.`;
  const rank = ["own", "common", "date", "year", "run", "keys", "again", "word"];
  const p = [...known].sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind))[0];
  if (!p) return [lead, password.length < 8 ? "Too short: every one this long can be tried." : "Nearly there. A few more characters."];
  const it = shown ? `“${password.slice(p.from, p.to)}”` : where(p, password.length);
  const are = shown || p.from === 0 && p.to === password.length ? "is" : "are";
  if (p.swapped) return [lead, "Swapping letters for @, 0 and 3 is tried as well."];
  return [
    lead,
    {
      own: `${it} ${are} in your own details.`,
      common: `${it} ${are} one of the first things tried.`,
      date: `${it} ${are} a date, and there aren’t many of those.`,
      year: `${it} ${are} a year, and there are only about a hundred.`,
      run: `${it} ${are} in a row, which adds almost nothing.`,
      keys: `${it} ${are} keys that sit together.`,
      again: "Saying it again adds almost nothing.",
      word: words.length > 1 ? `${["", "", "Two", "Three", "Four"][words.length] ?? "Several"} words. ${words.length > 3 ? "One more" : "One or two more"} would do it.` : `${it} ${are} one word, and a word is one thing to guess.`,
      random: "",
      join: "",
    }[p.kind],
  ];
}

export { makePassword, worthOf, type Worth };
