"use client";

import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./currency-field.css";

/*
 * Currency field that shows what the middle keeps.
 *
 * A converter tells you what money is worth, and nobody will ever charge you that. What you pay depends on how you
 * pay, and the difference is taken out quietly, in the rate. So here it is torn off: each way to pay is a note as
 * long as what it costs you, and the piece that isn't the price of the thing lies apart from it.
 */

export type PayWay = {
  id: string;
  /** "Your card". */
  name: string;
  /** What it adds to the real rate: 0.03 is three in a hundred. */
  margin?: number;
  /** What it charges on top, in your own money. */
  fee?: number;
  /** Said when it is chosen: "If the till asks, say no". */
  note?: string;
};
export type CurrencyFieldProps = {
  /** How much, in their money. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, about: { way: string; cost: number; kept: number }) => void;
  /** Theirs, and yours: "JPY" and "GBP". */
  currency: string;
  home?: string;
  /** What one of theirs is worth in yours, by the real rate. */
  rate: number;
  ways: PayWay[];
  way?: string;
  defaultWay?: string;
  onWayChange?: (way: string) => void;
  /** When the rate is from: "Rate of 14:20". */
  when?: string;
  locale?: string;
  label?: string;
  className?: string;
};

/** What a way costs in your money, and how much of that isn't the price. */
export function costOf(amount: number, rate: number, way: PayWay) {
  const worth = amount * rate;
  const cost = worth * (1 + (way.margin ?? 0)) + (amount > 0 ? (way.fee ?? 0) : 0);
  return { worth, cost, kept: cost - worth };
}
const read = (t: string) => {
  const s = t.replace(/[^\d.,]/g, "");
  // the last mark is a decimal one if one or two figures follow it
  const n = Number(s.replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(",", "."));
  return Number.isNaN(n) ? null : n;
};
/** A torn edge: the same for the same piece, whenever it is drawn. */
const tear = (seed: number) => Array.from({ length: 9 }, (_, i) => Math.sin(seed * 7.3 + i * 2.7) * 1.5 + Math.sin(seed * 3.1 + i * 5.9) * 1.1);
const TALL = 34;

export function CurrencyField({ value: valueProp, defaultValue = 100, onValueChange, currency, home = "GBP", rate, ways, way: wayProp, defaultWay, onWayChange, when, locale = "en-GB", label = "What it costs", className }: CurrencyFieldProps) {
  const [own, setOwn] = useState(defaultValue);
  const amount = valueProp ?? own;
  const [ownWay, setOwnWay] = useState(defaultWay ?? ways[0]?.id);
  const chosen = ways.find((w) => w.id === (wayProp ?? ownWay)) ?? ways[0];
  const [typed, setTyped] = useState<{ side: "theirs" | "yours"; text: string } | null>(null);
  const id = useId();

  const [theirs, yours] = useMemo(() => [currency, home].map((c) => new Intl.NumberFormat(locale, { style: "currency", currency: c, currencyDisplay: "narrowSymbol" })), [currency, home, locale]);
  const all = ways.map((w) => ({ w, ...costOf(amount, rate, w) }));
  const now = all.find((a) => a.w === chosen)!;
  const most = Math.max(...all.map((a) => a.cost), 0.01);
  const best = [...all].sort((a, b) => a.cost - b.cost)[0];

  const set = (n: number) => {
    const v = Math.max(0, n);
    if (valueProp === undefined) setOwn(v);
    const c = costOf(v, rate, chosen);
    onValueChange?.(v, { way: chosen.id, cost: c.cost, kept: c.kept });
  };
  const setCost = (n: number) => {
    const digits = theirs.resolvedOptions().maximumFractionDigits ?? 2;
    const v = Math.max(0, (n - (chosen.fee ?? 0)) / (rate * (1 + (chosen.margin ?? 0))));
    set(Number(v.toFixed(digits)));
  };
  const field = (side: "theirs" | "yours", name: string, shown: string, put: (n: number) => void) => (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={name}
      aria-describedby={`${id}-says`}
      value={typed?.side === side ? typed.text : shown}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        setTyped({ side, text: e.target.value });
        const n = read(e.target.value);
        if (n !== null) put(n);
      }}
      onBlur={() => setTyped(null)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && setTyped(null)}
    />
  );

  return (
    <div role="group" aria-label={label} className={cn("moon-currency", className)} data-slot="moon-currency">
      <div className="moon-currency-panel">
        <div className="moon-currency-top">
          <span>
            {field("theirs", `The price, in ${currency}`, theirs.format(amount), set)}
            <em>The price</em>
          </span>
          <span>
            {field("yours", `What you pay, in ${home}`, yours.format(now.cost), setCost)}
            <em>What you pay</em>
          </span>
        </div>
        <div className="moon-currency-ways" role="radiogroup" aria-label="How you pay">
          {all.map(({ w, worth, cost, kept }, i) => {
            const edge = tear(i + 1);
            const a = (worth / most) * 384;
            const b = Math.max(kept > 0.004 ? 1.5 : 0, (kept / most) * 384);
            const y = (k: number) => (k * TALL) / 8;
            const right = edge.map((e, k) => `L${(a + e).toFixed(1)} ${y(k).toFixed(1)}`).join("");
            const left = [...edge].reverse().map((e, k) => `L${(a + e).toFixed(1)} ${y(8 - k).toFixed(1)}`).join("");
            return (
              <label key={w.id}>
                <input
                  type="radio"
                  name={`${id}-way`}
                  checked={w === chosen}
                  onChange={() => {
                    if (wayProp === undefined) setOwnWay(w.id);
                    onWayChange?.(w.id);
                    setTyped(null);
                  }}
                />
                <span className="moon-currency-name">
                  <b>{w.name}</b>
                  <span>
                    {kept < 0.005 ? (
                      "Keeps nothing"
                    ) : (
                      <>
                        <i>Keeps </i>
                        <em>{yours.format(kept)}</em>
                      </>
                    )}
                  </span>
                  <b>{yours.format(cost)}</b>
                </span>
                <svg viewBox={`0 0 400 ${TALL + 5}`} aria-hidden>
                  <defs>
                    <clipPath id={`${id}-${i}`}>
                      <path d={`M2.500 0H${Math.max(3, a - 4)}${right}V${TALL}H2.500a2.500 2.500 0 0 1-2.500-2.500V2.500A2.500 2.500 0 0 1 2.500 0Z`} />
                    </clipPath>
                  </defs>
                  {/* the note: its ground, and the fine lines engraved on it */}
                  <g clipPath={`url(#${id}-${i})`} className="moon-currency-note">
                    <rect width="400" height={TALL} />
                    {Array.from({ length: 6 }, (_, k) => (
                      <path key={k} d={`M0 ${5 + k * 4.8}${Array.from({ length: 20 }, (_, n) => `q5 ${n % 2 ? 5 : -5} 10 0t10 0`).join("")}`} />
                    ))}
                    <circle cx="27" cy={TALL / 2} r="11.500" />
                    <circle cx="27" cy={TALL / 2} r="7.500" />
                  </g>
                  {/* and the piece that was torn off */}
                  {b > 0 && (
                    <g className="moon-currency-kept" style={{ transformOrigin: `${a + 6}px ${TALL / 2}px` }}>
                      <path d={`M${a + edge[0]} 0H${a + b}V${TALL}H${a + edge[8]}${left}Z`} />
                    </g>
                  )}
                </svg>
              </label>
            );
          })}
        </div>
      </div>
      <p className="moon-currency-foot" id={`${id}-says`} role="status">
        {chosen.note && now.kept > best.kept + 0.005 ? (
          <>
            <b>{chosen.note}</b>
            <span>
              {yours.format(now.cost - best.cost)} more than by {best.w.name[0].toLowerCase() + best.w.name.slice(1)}
            </span>
          </>
        ) : now.kept > best.kept + 0.005 ? (
          <>
            <b>{yours.format(now.cost - best.cost)} more</b>
            <span>than by {best.w.name[0].toLowerCase() + best.w.name.slice(1)}</span>
          </>
        ) : (
          <>
            <b>The cheapest of these</b>
            <span>
              It is worth {yours.format(now.worth)}
              {when && `. ${when}`}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
