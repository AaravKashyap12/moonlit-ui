"use client";

import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { SegmentedControl } from "./segmented-control";
import "./moonlit.css";
import "./split-field.css";

/*
 * Split field that shows who is paying for whom.
 *
 * "Shall we just split it?" is easy to say for whoever had the lobster. What each one had is along the top, what each
 * one pays is along the bottom, and where they aren't the same a ribbon goes across from the one who is paying to the
 * one who is being paid for. It may well be what everybody wants. But they can see it.
 */

export type SplitPerson = { id: string; name: string; /** What they had, before service. */ had: number };
export type SplitFieldProps = {
  people: SplitPerson[];
  /** What there is to pay, with everything on it. The sum of what they had, if left out. */
  total?: number;
  /** What each one pays, by id. */
  value?: Record<string, number>;
  defaultValue?: Record<string, number>;
  onValueChange?: (value: Record<string, number>) => void;
  /** How it begins. */
  defaultWay?: "even" | "had";
  currency?: string;
  locale?: string;
  label?: string;
  className?: string;
};

const INKS = ["#2f5bff", "#d9822b", "#12925a", "#b4447f", "#6a56c9", "#0f8a9d", "#9a6b2f", "#c2413a"];
const NIGHT = ["#7f9bff", "#f0a45c", "#4fc08d", "#e07fb0", "#a394f0", "#4fbccc", "#cfa066", "#ef7d74"];
const [W, TOP, FOOT, BAR] = [400, 0, 118, 26];

/** Shares out whole pennies so that they add up, and says who has the odd ones. */
export function shareOut(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const exact = weights.map((w) => (total * w) / sum);
  const out = exact.map(Math.floor);
  const odd = exact
    .map((v, i) => ({ i, left: v - out[i] }))
    .sort((a, b) => b.left - a.left || a.i - b.i)
    .slice(0, Math.round(total - out.reduce((a, b) => a + b, 0)))
    .map((x) => x.i);
  for (const i of odd) out[i] += 1;
  return { shares: out, odd };
}
/** Who pays how much of whose, in as few ribbons as will do. */
export function whoPaysWhom(had: number[], pays: number[]) {
  const over = pays.map((p, i) => ({ i, n: p - had[i] })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const under = pays.map((p, i) => ({ i, n: had[i] - p })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const out: { from: number; to: number; much: number }[] = [];
  while (over.length && under.length) {
    const much = Math.min(over[0].n, under[0].n);
    out.push({ from: over[0].i, to: under[0].i, much });
    if (!(over[0].n -= much)) over.shift();
    if (!(under[0].n -= much)) under.shift();
  }
  return out;
}

export function SplitField({ people, total: totalProp, value: valueProp, defaultValue, onValueChange, defaultWay = "even", currency = "GBP", locale = "en-GB", label = "Split the bill", className }: SplitFieldProps) {
  const places = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2, [locale, currency]);
  const unit = 10 ** places;
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(n / unit);
  const total = Math.round((totalProp ?? people.reduce((a, p) => a + p.had, 0)) * unit);
  // service goes on in proportion
  const had = useMemo(() => shareOut(total, people.map((p) => p.had)).shares, [total, people]);
  const even = useMemo(() => shareOut(total, people.map(() => 1)), [total, people]);
  const ways = { even: even.shares, had };

  const [way, setWay] = useState<"even" | "had" | "own">(defaultValue ? "own" : defaultWay);
  const [look, setLook] = useState<string | null>(null);
  const [own, setOwn] = useState<number[]>(() => (defaultValue ? people.map((p) => Math.round((defaultValue[p.id] ?? 0) * unit)) : ways[defaultWay]));
  const [typed, setTyped] = useState<{ i: number; text: string } | null>(null);
  const mine = valueProp ? people.map((p) => Math.round((valueProp[p.id] ?? 0) * unit)) : own;
  const pays = look === "even" || look === "had" ? ways[look] : mine;
  const flows = whoPaysWhom(had, pays);
  const held = useRef<{ i: number; x: number; a: number; b: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const id = useId();

  const give = (next: number[]) => {
    setOwn(next);
    onValueChange?.(Object.fromEntries(people.map((p, i) => [p.id, next[i] / unit])));
  };
  /** One is set by hand, and the others share what is left as they did before. */
  const setOne = (i: number, n: number) => {
    const v = Math.min(total, Math.max(0, n));
    const rest = mine.map((m, j) => (j === i ? 0 : m));
    const others = shareOut(total - v, rest.some(Boolean) ? rest : rest.map((_, j) => (j === i ? 0 : 1))).shares;
    setWay("own");
    give(others.map((m, j) => (j === i ? v : m)));
  };

  /* where everything lies, in hundredths of the width */
  const wide = (n: number) => (n / (total || 1)) * W;
  const starts = (list: number[]) => list.reduce<number[]>((a, n) => [...a, a.at(-1)! + n], [0]);
  const [hs, ps] = [starts(had), starts(pays)];
  const usedTop = had.map((h, i) => Math.min(h, pays[i]));
  const usedFoot = [...usedTop];
  const ribbon = (x1: number, w1: number, x2: number, w2: number) => {
    const [a, b] = [TOP + BAR, FOOT];
    const m = (a + b) / 2;
    return `M${x1} ${a}C${x1} ${m} ${x2} ${m} ${x2} ${b}H${x2 + w2}C${x2 + w2} ${m} ${x1 + w1} ${m} ${x1 + w1} ${a}Z`;
  };
  const ribbons = [
    ...people.map((p, i) => ({ key: `own${p.id}`, who: i, own: true, d: ribbon(wide(hs[i]), wide(usedTop[i]), wide(ps[i]), wide(usedTop[i])) })),
    ...flows.map((f) => {
      const d = ribbon(wide(hs[f.to] + usedTop[f.to]), wide(f.much), wide(ps[f.from] + usedFoot[f.from]), wide(f.much));
      usedTop[f.to] += f.much;
      usedFoot[f.from] += f.much;
      return { key: `${f.from}${f.to}`, who: f.from, own: false, d };
    }),
  ];
  const most = flows[0];
  const ink = (i: number) => ({ "--c": INKS[i % INKS.length], "--n": NIGHT[i % NIGHT.length] }) as React.CSSProperties;
  const odd = (look ?? way) === "even" && even.odd.length && even.odd.length < people.length ? even.odd.map((i) => people[i].name) : [];

  return (
    <div role="group" aria-label={label} className={cn("moon-split", className)} data-slot="moon-split">
      <div className="moon-split-panel">
        <div className="moon-split-top">
          <p>
            <b>{money(total)}</b>
            <span>{people.length} people</span>
          </p>
          <SegmentedControl
            label="How"
            options={[
              { value: "even", label: "Evenly" },
              { value: "had", label: "By what they had" },
            ]}
            value={way === "own" ? "" : way}
            onLook={setLook}
            onValueChange={(w) => {
              setWay(w as "even");
              setTyped(null);
              give(ways[w as "even"]);
            }}
          />
        </div>
        <div className="moon-split-picture" dir="ltr" data-dragging={dragging ? "" : undefined}>
          <span className="moon-split-said" aria-hidden>
            Had
          </span>
          <svg viewBox={`0 0 ${W} ${FOOT + BAR}`} preserveAspectRatio="none" aria-hidden>
            {ribbons.map((r) => (
              <path key={r.key} d={r.d} style={ink(r.who)} data-own={r.own ? "" : undefined} className="moon-split-ribbon" />
            ))}
            {people.map((p, i) => (
              <g key={p.id} style={ink(i)} className="moon-split-bar">
                <rect x={wide(hs[i])} y={TOP} width={Math.max(0, wide(had[i]))} height={BAR} />
                <rect x={wide(ps[i])} y={FOOT} width={Math.max(0, wide(pays[i]))} height={BAR} />
              </g>
            ))}
          </svg>
          {[had, pays].map((list, row) =>
            people.map((p, i) => {
              const w = list[i] / (total || 1);
              return w * 290 > p.name.length * 7.4 + 6 ? (
                <span key={`${row}${p.id}`} aria-hidden className="moon-split-name" style={{ left: `${(((row ? ps : hs)[i] + list[i] / 2) / (total || 1)) * 100}%`, [row ? "bottom" : "top"]: 0 }}>
                  {p.name}
                </span>
              ) : null;
            }),
          )}
          {/* the joins between what they pay can be pulled */}
          {people.slice(1).map((p, i) => (
            <span
              key={p.id}
              aria-hidden
              className="moon-split-join"
              style={{ left: `${(ps[i + 1] / (total || 1)) * 100}%` }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                held.current = { i, x: e.clientX, a: mine[i], b: mine[i + 1] };
                setDragging(true);
                setLook(null);
              }}
              onPointerMove={(e) => {
                const h = held.current;
                if (!h) return;
                const r = e.currentTarget.parentElement!.getBoundingClientRect();
                const by = Math.round((((e.clientX - h.x) / r.width) * total) / (unit / 10)) * (unit / 10);
                const d = Math.min(h.b, Math.max(-h.a, by));
                setWay("own");
                give(mine.map((m, j) => (j === h.i ? h.a + d : j === h.i + 1 ? h.b - d : m)));
              }}
              onPointerUp={() => ((held.current = null), setDragging(false))}
              onPointerCancel={() => ((held.current = null), setDragging(false))}
            />
          ))}
          <span className="moon-split-said" aria-hidden data-foot>
            Pays
          </span>
        </div>
        <ul>
          {people.map((p, i) => {
            const from = flows.filter((f) => f.from === i);
            const to = flows.filter((f) => f.to === i);
            return (
              <li key={p.id} style={ink(i)}>
                <i aria-hidden />
                <b>{p.name}</b>
                <span>
                  {from.length
                    ? // three amounts would not fit beside a name, and they are drawn above: then it is their sum, and for whom
                      from.length > 2
                      ? `${money(from.reduce((s, f) => s + f.much, 0))} for ${from.slice(0, -1).map((f) => people[f.to].name).join(", ")} and ${people[from[from.length - 1].to].name}`
                      : from.map((f) => `${money(f.much)} for ${people[f.to].name}`).join(", ")
                    : to.length
                      ? `${money(had[i] - pays[i])} less than they had`
                      : "Just what they had"}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${p.name} pays`}
                  value={typed?.i === i ? typed.text : money(pays[i])}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => {
                    setTyped({ i, text: e.target.value });
                    const n = Number(e.target.value.replace(/[^\d.,]/g, "").replace(/,(?=\d{1,2}$)/, ".").replace(/,/g, ""));
                    if (e.target.value.trim() && !Number.isNaN(n)) setOne(i, Math.round(n * unit));
                  }}
                  onBlur={() => setTyped(null)}
                  onKeyDown={(e) => {
                    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
                    if (by) (e.preventDefault(), setTyped(null), setOne(i, mine[i] + by * unit * (e.shiftKey ? 10 : 1)));
                    if (e.key === "Enter") setTyped(null);
                  }}
                />
              </li>
            );
          })}
        </ul>
      </div>
      <p className="moon-split-foot" id={`${id}-says`} role="status">
        {most ? (
          <>
            <b>
              {people[most.from].name} pays {money(most.much)}
            </b>{" "}
            of what {people[most.to].name} had
          </>
        ) : (
          "Everybody pays for what they had"
        )}
        {odd.length > 0 && <span>. The odd {odd.length > 1 ? "pennies are" : "penny is"} {odd.join(" and ")}’s</span>}
      </p>
    </div>
  );
}
