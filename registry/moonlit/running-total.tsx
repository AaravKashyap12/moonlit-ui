"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./running-total.css";

/*
 * Running total: a number that shows its working.
 *
 * Most numbers on a page change by spinning, and leave you to work out what happened. This does the sum in
 * front of you, the way it is done on paper: what is being added is written underneath, figure under
 * figure, a line is ruled, and the columns are added from the right. When a column comes to more than nine,
 * a small one is carried over the next.
 *
 * It takes about a second. If changes come faster than that nobody could follow a sum, so the figures just
 * turn over. The room for the working is always there, so nothing on the page moves.
 */

export type RunningTotalProps = Omit<React.ComponentProps<"span">, "children"> & {
  value: number;
  /** As for Intl.NumberFormat: { style: "currency", currency: "GBP" }. */
  format?: Intl.NumberFormatOptions;
  /** The reader's own when left out. */
  locale?: string;
  /** Show the sum. Without it the figures turn over where they stand, and no room is kept for the working. */
  working?: boolean;
  /** Milliseconds from one column to the next. */
  pace?: number;
  /** Read each new total out. For a total someone is changing, such as a basket. */
  announce?: boolean;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One place in a number. Digits are named by how far they are from the point: 0 units, 1 tens, -1 tenths. */
type Place = { key: string; at: number | null; text: string };
function placesOf(f: Intl.NumberFormat, value: number): Place[] {
  const parts = f.formatToParts(value);
  const whole = parts.filter((p) => p.type === "integer").reduce((n, p) => n + p.value.length, 0);
  const out: Place[] = [];
  let left = whole;
  let after = 0;
  const seen: Record<string, number> = {};
  for (const p of parts) {
    if (p.type === "integer") for (const c of p.value) out.push({ key: `d${--left}`, at: left, text: c });
    else if (p.type === "fraction") for (const c of p.value) out.push({ key: `d${--after}`, at: after, text: c });
    else if (p.type === "group") out.push({ key: `g${left}`, at: null, text: p.value });
    else {
      const n = (seen[p.type] = (seen[p.type] ?? 0) + 1);
      out.push({ key: `${p.type}${n}`, at: null, text: p.value });
    }
  }
  return out;
}
/** Digits by place, for the sum itself. Works for any script's figures, since it goes by the number and not the text. */
function digitsOf(value: number, decimals: number) {
  const s = Math.abs(value).toFixed(decimals);
  const [w, f = ""] = s.split(".");
  const d = new Map<number, number>();
  [...w].forEach((c, i) => d.set(w.length - 1 - i, Number(c)));
  [...f].forEach((c, i) => d.set(-1 - i, Number(c)));
  return d;
}

type Sum = { from: number; to: number; quick: boolean; order: Map<string, number>; carry: Set<number>; long: number };

export function RunningTotal({ value, format, locale, working = true, pace = 120, announce = false, className, ...props }: RunningTotalProps) {
  const key = JSON.stringify(format ?? {});
  const f = useMemo(() => new Intl.NumberFormat(locale, JSON.parse(key) as Intl.NumberFormatOptions), [locale, key]);
  const said = f.resolvedOptions();
  const decimals = said.maximumFractionDigits ?? 0;
  // a percentage is written a hundred times larger than it is, and 48K is not 48,000
  const exact = said.style === "percent" || said.notation === "compact" ? value : Number(value.toFixed(decimals));
  const [sum, setSum] = useState<Sum | null>(null);
  const [shown, setShown] = useState(exact);
  const last = useRef(-1e9);

  // a new number: work out the sum before anything is painted
  if (shown !== exact) {
    const add = exact - shown;
    const simple = shown >= 0 && exact >= 0 && said.notation === "standard" && said.style !== "percent";
    const [a, b, t] = [digitsOf(shown, decimals), digitsOf(add, decimals), digitsOf(exact, decimals)];
    const top = Math.max(...a.keys(), ...t.keys());
    const carry = new Set<number>();
    const order = new Map<string, number>();
    let n = 0;
    let over = 0;
    for (let at = -decimals; at <= top; at++) {
      const total = (a.get(at) ?? 0) + (b.get(at) ?? 0) + over;
      const busy = (b.get(at) ?? 0) > 0 || over > 0 || a.get(at) !== t.get(at);
      if (add > 0) {
        over = total > 9 ? 1 : 0;
        if (over && at < top) carry.add(at + 1);
      }
      if (busy) order.set(`d${at}`, n++);
    }
    setShown(exact);
    setSum({ from: shown, to: exact, quick: !simple || !working, order, carry, long: n });
  }

  useIsoLayout(() => {
    if (!sum) return;
    const now = performance.now();
    // too soon after the last one to follow: let it simply turn over
    const quick = sum.quick || now - last.current < 700;
    last.current = now;
    if (quick !== sum.quick) return setSum({ ...sum, quick });
    const t = setTimeout(() => setSum(null), quick ? 460 : 1420 + sum.long * pace);
    return () => clearTimeout(t);
  }, [sum, pace]);

  const places = placesOf(f, exact);
  const before = useMemo(() => new Map(sum ? placesOf(f, sum.from).map((p) => [p.key, p.text]) : []), [sum, f]);
  const add = sum ? Number((sum.to - sum.from).toFixed(decimals)) : 0;
  const under = useMemo(() => {
    if (!sum || sum.quick || !add) return null;
    const plain = new Map(placesOf(f, Math.abs(add)).map((p) => [p.key, p.text]));
    return { plain, sign: add > 0 ? "+" : "\u2212", first: Math.max(...digitsOf(add, decimals).keys()) };
  }, [sum, add, f, decimals]);
  const text = f.format(exact);

  return (
    <span data-slot="moon-running-total" className={cn("moon-total", className)} data-working={working || undefined} data-sum={sum ? (sum.quick ? "quick" : "full") : undefined} style={{ "--moon-total-pace": `${pace}ms`, "--moon-total-long": sum?.long ?? 0 } as React.CSSProperties} {...props}>
      <span className="moon-total-said" aria-live={announce ? "polite" : undefined}>{text}</span>
      <span aria-hidden dir="ltr" className="moon-total-row" key={sum ? `${sum.from}>${sum.to}` : "still"}>
        {places.map((p) => {
          const old = before.get(p.key);
          const turn = sum && old !== p.text;
          const when = sum?.order.get(p.key) ?? sum?.order.get(`d${(p.key.startsWith("g") ? Number(p.key.slice(1)) : 0)}`) ?? 0;
          const below = under && (p.at !== null ? (p.at <= under.first ? under.plain.get(p.key) : undefined) : /^(g|decimal)/.test(p.key) ? under.plain.get(p.key) : undefined);
          // the sign stands just before the first figure of what is added
          const sign = under && p.at !== null && p.at === under.first;
          return (
            <span key={p.key} className="moon-total-place" data-digit={p.at !== null || undefined} data-new={(sum && old === undefined && p.at !== null) || undefined} style={{ "--i": when } as React.CSSProperties}>
              {turn ? (
                <>
                  <span className="moon-total-old">{old ?? ""}</span>
                  <span className="moon-total-new">{p.text}</span>
                </>
              ) : (
                <span>{p.text}</span>
              )}
              {sum && !sum.quick && p.at !== null && sum.carry.has(p.at) && (
                <svg className="moon-total-carry" viewBox="0 0 10 16"><path d="M3 5.2 C4.4 4.2 5.4 2.9 6 1.4 L5.4 14.6" pathLength="1" /></svg>
              )}
              {below && <span className="moon-total-under">{sign && <i>{under.sign}</i>}{below}</span>}
            </span>
          );
        })}
        {under && <svg className="moon-total-rule" viewBox="0 0 100 4" preserveAspectRatio="none"><path d="M99.4 1.8 C70 1.2 34 2.6 .6 2" /></svg>}
      </span>
    </span>
  );
}
