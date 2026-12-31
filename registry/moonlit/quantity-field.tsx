"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./quantity-field.css";

/*
 * Quantity field that tells you when more costs less.
 *
 * With a price that drops at six, six can cost less than five. The shop knows and says nothing, and you find out from
 * the next person's receipt. Here every quantity stands side by side with what it comes to. The ones not worth
 * buying, because a larger one costs no more, are hollow, and if you are on one it says so.
 */

export type PriceBreak = { /** From this many. */ from: number; /** For each. */ price: number };
export type QuantityFieldProps = {
  /** For one. */
  price: number;
  breaks?: PriceBreak[];
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, total: number) => void;
  min?: number;
  /** How many there are. */
  max?: number;
  /** What it is, one and many: ["jar", "jars"]. */
  noun?: [string, string];
  currency?: string;
  locale?: string;
  label?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
};

/** What a number of them comes to. */
export function totalFor(n: number, price: number, breaks: PriceBreak[] = []) {
  const each = breaks.reduce((p, b) => (n >= b.from && b.price < p ? b.price : p), price);
  return { each, total: Math.round(n * each * 100) / 100 };
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export function QuantityField({ price, breaks = [], value: valueProp, defaultValue = 1, onValueChange, min = 1, max = 99, noun = ["item", "items"], currency = "GBP", locale = "en-GB", label = "How many", name, disabled, className }: QuantityFieldProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [text, setText] = useState<string | null>(null);
  const [look, setLook] = useState<number | null>(null);
  const held = useRef(false);
  const bars = useRef<HTMLDivElement>(null);
  const id = useId();

  const money = useMemo(() => {
    const whole = new Intl.NumberFormat(locale, { style: "currency", currency });
    return (v: number) => whole.format(v);
  }, [locale, currency]);
  const sorted = useMemo(() => [...breaks].sort((a, b) => a.from - b.from), [breaks]);
  // as far as the last drop in price and a little past it
  const upTo = Math.min(max, Math.max(min + 5, Math.min(24, (sorted.at(-1)?.from ?? 8) + 2)));
  /** The smallest larger quantity that costs no more, if there is one. */
  const better = (n: number) => {
    const here = totalFor(n, price, breaks).total;
    const b = sorted.find((x) => x.from > n && x.from <= max && totalFor(x.from, price, breaks).total <= here);
    return b ? { n: b.from, saves: Math.round((here - totalFor(b.from, price, breaks).total) * 100) / 100 } : null;
  };
  const all = Array.from({ length: upTo - min + 1 }, (_, i) => min + i);
  const most = Math.max(...all.map((n) => totalFor(n, price, breaks).total));

  const set = (n: number) => {
    const v = clamp(Math.round(n), min, max);
    setText(null);
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v, totalFor(v, price, breaks).total);
  };
  const shown = look ?? value;
  const { each, total } = totalFor(shown, price, breaks);
  const more = better(shown);
  const next = sorted.find((b) => b.from > shown && b.from <= max);
  const saved = Math.round((shown * price - total) * 100) / 100;

  const at = (e: React.PointerEvent) => {
    const r = bars.current!.getBoundingClientRect();
    const k = (e.clientX - r.left) / r.width;
    const i = Math.floor((getComputedStyle(bars.current!).direction === "rtl" ? 1 - k : k) * all.length);
    return all[clamp(i, 0, all.length - 1)];
  };

  // at the end of the range a button is switched off, and an offer that is taken goes
  const keep = useKeepFocus<HTMLDivElement>((el) => el.querySelector("input"));
  return (
    <div ref={keep} role="group" aria-label={label} data-slot="moon-quantity" data-disabled={disabled ? "" : undefined} className={cn("moon-quantity", className)}>
      <div className="moon-quantity-panel">
        <div className="moon-quantity-top">
          <span className="moon-quantity-step">
            <button type="button" className="moon-target" aria-label="One fewer" disabled={disabled || value <= min} onClick={() => set(value - 1)}>
              <Minus aria-hidden />
            </button>
            <input
              type="text"
              inputMode="numeric"
              role="spinbutton"
              aria-label={label}
              aria-valuenow={value}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuetext={`${value} ${value === 1 ? noun[0] : noun[1]}, ${money(totalFor(value, price, breaks).total)}`}
              aria-describedby={`${id}-says`}
              autoComplete="off"
              disabled={disabled}
              value={text ?? shown}
              data-look={look !== null && look !== value ? "" : undefined}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const t = e.target.value.replace(/\D/g, "").slice(0, 4);
                setText(t);
                const n = Number(t);
                if (!t || n < min || n > max || n === value) return;
                if (valueProp === undefined) setOwn(n);
                onValueChange?.(n, totalFor(n, price, breaks).total);
              }}
              onBlur={() => text !== null && set(Number(text) || value)}
              onKeyDown={(e) => {
                const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
                if (by) (e.preventDefault(), set(value + by));
                else if (e.key === "Home") (e.preventDefault(), set(min));
                else if (e.key === "End" && max < 1000) (e.preventDefault(), set(max));
                else if (e.key === "Enter" && text !== null) set(Number(text) || value);
              }}
            />
            <button type="button" className="moon-target" aria-label="One more" disabled={disabled || value >= max} onClick={() => set(value + 1)}>
              <Plus aria-hidden />
            </button>
          </span>
          <p className="moon-quantity-total">
            <b>{money(total)}</b>
            <span>{money(each)} each</span>
          </p>
        </div>
        {/* what every quantity comes to; the field above does the same for a keyboard */}
        <div
          ref={bars}
          className="moon-quantity-bars"
          aria-hidden
          onPointerDown={(e) => {
            if (disabled || e.button !== 0) return;
            held.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setLook(at(e));
          }}
          onPointerMove={(e) => {
            if (!disabled && (held.current || e.pointerType === "mouse")) setLook(at(e));
          }}
          onPointerUp={(e) => {
            if (!held.current) return;
            held.current = false;
            set(at(e));
            if (e.pointerType !== "mouse") setLook(null);
          }}
          onPointerCancel={() => {
            held.current = false;
            setLook(null);
          }}
          onPointerLeave={() => !held.current && setLook(null)}
        >
          {all.map((n) => (
            <span key={n} data-on={n === value ? "" : undefined} data-look={look === n && look !== value ? "" : undefined} data-hollow={better(n) ? "" : undefined}>
              <i style={{ height: `calc((100% - 26px) * ${(totalFor(n, price, breaks).total / most).toFixed(4)})` }} />
              <em>{n}</em>
            </span>
          ))}
        </div>
      </div>
      <div className="moon-quantity-foot">
        <p id={`${id}-says`} role="status">
          {more ? (
            <>
              <b>
                {more.n} {more.saves ? "cost less than" : "cost the same as"} {shown}
              </b>
              {more.saves ? `, by ${money(more.saves)}` : ""}
            </>
          ) : value >= max && look === null ? (
            max === 1 ? "There is only one" : `There are only ${max}`
          ) : next ? (
            `${COUNT[next.from - shown] ?? next.from - shown} more and each is ${money(next.price)}`
          ) : saved > 0 ? (
            `${money(saved)} less than one at a time`
          ) : (
            `${shown} ${shown === 1 ? noun[0] : noun[1]}`
          )}
        </p>
        {better(value) && look === null && (
          <button type="button" className="moon-target" disabled={disabled} onClick={() => set(better(value)!.n)}>
            Make it {better(value)!.n}
          </button>
        )}
      </div>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}
