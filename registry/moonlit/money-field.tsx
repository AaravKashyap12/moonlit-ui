"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { moneyInWords, noteFor } from "./money-words";
import { workOut } from "./sum";
import "./moonlit.css";
import "./money-field.css";

/*
 * Money field: the sum, counted out in front of you.
 *
 * £1,250 and £12,500 are one keystroke apart and look much the same. So the money is on the table: your pile and
 * theirs. As the sum is typed the notes go across, and a nought too many leaves your side bare, with whatever you
 * haven't got drawn as empty outlines. Beneath, it is written in words, as on a cheque, for the same reason.
 *
 * Without a balance there is one pile. Tell it what the person usually sends and it speaks up when this is nothing
 * like it.
 *
 * Figures are grouped as they are typed, and the caret keeps its place. A sum can be typed too: 1250/3, or 2.5k.
 */

export type MoneyFieldProps = {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** "GBP", "EUR", "JPY". */
  currency?: string;
  /** How the figures are written: "en-GB", "de-DE", "en-IN". */
  locale?: string;
  /** What the person has: the pile the notes are taken from. */
  balance?: number;
  /** What they usually send. It says so when this is nothing like it. */
  usual?: number;
  /** Leave out the table. */
  table?: boolean;
  label: string;
  /** Up and Down arrow. Ten times as much with Shift. */
  step?: number;
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function MoneyField({ value: valueProp, defaultValue = null, onValueChange, currency = "GBP", locale = "en-GB", balance, usual, table = true, label, step = 1, name, disabled, className }: MoneyFieldProps) {
  const money = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "currency", currency });
    const digits = f.resolvedOptions().maximumFractionDigits ?? 2;
    const parts = f.formatToParts(-1234567.5);
    const at = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    // Japanese is written with a yen sign as wide as a kanji, which leaves a hole before the figures
    const narrow = (s: string) => s.replace("\uffe5", "\u00a5");
    const write = (v: number, places = digits) => narrow(new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: places, maximumFractionDigits: places }).format(v));
    return {
      digits,
      point: at("decimal") || ".",
      /** In full, or without the noughts if it is whole. */
      write: (v: number) => write(v, Number.isInteger(v) ? 0 : digits),
      /** Whole part grouped, with the symbol where it belongs, and whatever has been typed after the point. */
      typed: (whole: string, rest: string | null) => {
        const shell = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).formatToParts(BigInt(whole || "0"));
        const last = shell.map((p) => p.type).lastIndexOf("integer");
        return narrow(shell.map((p, i) => p.value + (i === last && rest !== null ? (at("decimal") || ".") + rest : "")).join(""));
      },
    };
  }, [locale, currency]);

  const [own, setOwn] = useState<number | null>(defaultValue);
  const value = valueProp === undefined ? own : valueProp;
  /** What is being typed. A sum is left as it is; plain figures are grouped as they come. */
  const [text, setText] = useState<string | null>(null);
  const caret = useRef<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const note = useId();

  const give = (v: number | null) => {
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const cents = (v: number) => Math.round(v * 10 ** money.digits) / 10 ** money.digits;
  const isSum = (t: string) => /[-+*/×÷()%kmKM]/.test(t.replace(/^[^\d(]*/, ""));
  const sum = text !== null && isSum(text) ? workOut(money.point === "," ? text.replace(/\./g, "").replace(",", ".") : text) : undefined;
  const shown = sum !== undefined && sum >= 0 ? cents(sum) : value;

  const type = (raw: string, at: number) => {
    if (isSum(raw)) return setText(raw);
    const count = (s: string) => [...s].filter((c) => /\d/.test(c) || c === money.point).length;
    let seen = false;
    const clean = [...raw].filter((c) => /\d/.test(c) || (c === money.point && money.digits > 0 && !seen && (seen = true))).join("");
    if (!clean) {
      setText("");
      return give(null);
    }
    const [whole, rest] = clean.split(money.point);
    const kept = rest === undefined ? null : rest.slice(0, money.digits);
    const next = money.typed(whole.replace(/^0+(?=\d)/, "").slice(0, 12), kept);
    // the caret goes back after as many figures as were before it
    let left = count(raw.slice(0, at)) - (whole.length - whole.replace(/^0+(?=\d)/, "").length);
    let place = 0;
    while (place < next.length && left > 0) if (count(next[place++])) left--;
    if (!place) place = next.search(/\d/);
    caret.current = place;
    setText(next);
    give(Number(`${whole || "0"}.${kept || "0"}`));
  };
  useLayoutEffect(() => {
    if (caret.current === null || document.activeElement !== input.current) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [text]);
  const keep = () => {
    if (sum !== undefined && sum >= 0) give(cents(sum));
    setText(null);
  };

  const left = balance === undefined || shown === null ? null : cents(balance - shown);
  const times = usual && shown ? shown / usual : 1;
  const strange = times >= 4 || times <= 0.2;
  const words = shown === null ? "" : moneyInWords(shown, currency, money.digits);

  return (
    <div role="group" aria-label={label} data-slot="moon-money" data-disabled={disabled ? "" : undefined} className={cn("moon-money", className)}>
      <div className="moon-money-panel">
        <div className="moon-money-top">
          <span className="moon-money-figure" data-long={(text ?? (value === null ? "" : money.write(value))).length > 11 ? "" : undefined}>
            <input
              ref={input}
              type="text"
              inputMode="decimal"
              dir="ltr"
              aria-label={label}
              aria-describedby={note}
              autoComplete="off"
              disabled={disabled}
              placeholder={money.write(0)}
              value={text ?? (value === null ? "" : money.write(value))}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => type(e.target.value, e.target.selectionStart ?? e.target.value.length)}
              onBlur={keep}
              onKeyDown={(e) => {
                if (e.key === "Enter" && text !== null) {
                  keep();
                  requestAnimationFrame(() => document.activeElement === input.current && input.current?.select());
                }
                const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
                if (!by) return;
                e.preventDefault();
                setText(null);
                give(Math.max(0, cents((shown ?? 0) + by * step * (e.shiftKey ? 10 : 1))));
              }}
            />
          </span>
          <p className="moon-money-left">
            <span>{label}</span>
            {sum !== undefined && sum >= 0 ? <bdi>= {money.write(cents(sum))}</bdi> : left !== null && <bdi data-short={left < 0 ? "" : undefined}>{left < 0 ? `${money.write(-left)} short` : `Leaves ${money.write(left)}`}</bdi>}
          </p>
        </div>
        {table && <Table amount={shown ?? 0} balance={balance} digits={money.digits} write={money.write} theirs={label} />}
      </div>
      <p id={note} aria-live="polite" className="moon-money-words" data-strange={strange ? "" : undefined}>
        {strange && usual ? (
          <>
            <b>{times >= 4 ? `About ${Math.round(times).toLocaleString(locale)} times your usual ${money.write(usual)}.` : `Far less than your usual ${money.write(usual)}.`}</b> {words}
          </>
        ) : (
          words || "Nothing yet"
        )}
      </p>
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </div>
  );
}

/* ---- the table */

/** How wide the picture is, in its own px. */
const W = 390;
/** In the picture: how far along each stack is from the next, how thick a note is, how many to a stack. */
const ALONG = 56;
const THICK = 3.5;
const TALL = 20;

function Table({ amount, balance, digits, write, theirs }: { amount: number; balance?: number; digits: number; write: (v: number) => string; theirs: string }) {
  const most = Math.max(balance ?? 0, amount);
  const note = noteFor(most || 1, digits);
  const have = balance === undefined ? 0 : Math.round(balance / note);
  // something, however small, is at least a note
  const sent = amount ? Math.max(1, Math.round(amount / note)) : 0;
  const real = balance === undefined ? sent : Math.min(sent, have);
  const kept = have - real;
  const all = balance === undefined ? sent : have;
  const at = (p: number, side: 0 | 1) => {
    const x = side ? W - 14 - ALONG - Math.floor(p / TALL) * ALONG : 14 + Math.floor(p / TALL) * ALONG;
    // nobody stacks money perfectly
    const lean = (((p * 37) % 7) - 3) * 0.35;
    return { transform: `translate(${(((x + lean) / W) * 100).toFixed(3)}cqw, ${(((-(p % TALL) * THICK) / W) * 100).toFixed(3)}cqw)`, zIndex: (p % TALL) + 1 };
  };
  const alone = balance === undefined;
  const wide = Math.ceil(sent / TALL) * ALONG;
  const word = note >= 1 ? note.toLocaleString("en-GB", { notation: note >= 10000 ? "compact" : "standard" }) : "";
  return (
    <div aria-hidden dir="ltr" className="moon-money-table" style={alone ? ({ "--shift": `${((-(W - 28 - wide) / 2 / W) * 100).toFixed(3)}cqw` } as React.CSSProperties) : undefined}>
      <div className="moon-money-notes" key={note}>
        {Array.from({ length: all }, (_, j) => {
          const gone = j >= kept;
          const p = gone ? all - 1 - j : j;
          return <Note key={j} print={word} mine={!gone} top={p === (gone ? real : kept) - 1 || p % TALL === TALL - 1} style={{ ...at(p, gone ? 1 : 0), "--i": gone ? p : j } as React.CSSProperties} />;
        })}
        {Array.from({ length: sent - real }, (_, k) => (
          <Note key={`owed${k}`} print="" owed top={k === sent - real - 1 || (k + real) % TALL === TALL - 1} style={{ ...at(k + real, 1), "--i": k } as React.CSSProperties} />
        ))}
      </div>
      {!alone && <span className="moon-money-whose">{kept ? "Yours" : "Nothing left"}</span>}
      <span className="moon-money-each">{amount || balance ? `Each note is ${write(note)}` : ""}</span>
      <span className="moon-money-whose" data-theirs="">
        {alone ? "" : theirs}
      </span>
    </div>
  );
}

function Note({ print, mine, owed, top, style }: { print: string; mine?: boolean; owed?: boolean; top: boolean; style: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 54 18" className="moon-money-note" data-mine={mine ? "" : undefined} data-owed={owed ? "" : undefined} style={style}>
      <path className="moon-money-end" d="M42 18L53 7V3.500L42 14.500Z" />
      <path className="moon-money-side" d="M0 14.500H42V18H0Z" />
      <path className="moon-money-face" d="M0 14.500L11 3.500H53L42 14.500Z" />
      {top && !owed && (
        <>
          <path className="moon-money-line" d="M4.600 13L12.600 5H48.400L40.400 13Z" />
          <text transform="matrix(1 0 -1 1 26.500 11.700)">{print}</text>
        </>
      )}
    </svg>
  );
}

export { moneyInWords };
