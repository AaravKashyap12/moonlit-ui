"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./features.css";

/*
 * Features you can take away.
 *
 * A page of features says what each one does. The way to find out is to go without it. So here every feature is a
 * switch, and they all work on the same thing: a table somebody typed in a hurry. It is put right one feature at a
 * time as you arrive, and then the switches are yours. Take away “Puts it in order” and the rows go back to where
 * they were typed. Whatever you turn off, you see what it was doing.
 */

export type Feature = { id: string; name: string; text: string };
export type FeaturesProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  title?: React.ReactNode;
  sub?: React.ReactNode;
  features?: Feature[];
  /** The thing they all work on, drawn for whichever of them are on. */
  children?: (on: Record<string, boolean>) => React.ReactNode;
  /** Turn them on one by one the first time it is seen. */
  play?: boolean;
  /** The ones that are on, if you keep count yourself. */
  on?: string[];
  defaultOn?: string[];
  onOnChange?: (on: string[]) => void;
};

const BEAT = 900;

/** A list of switches, and one working thing that shows what each of them does. */
export function Features({ title = "Take one away", sub = "The same six lines, typed in a hurry. Each of these does one thing to them. Turn any of them off to see what it was doing.", features = FEATURES, children = (on) => <Lamps on={on} />, play = true, on: given, defaultOn, onOnChange, className, ...props }: FeaturesProps) {
  const box = useRef<HTMLDivElement>(null);
  const uid = useId();
  const seen = useInView(box, { once: true, amount: 0.45 });
  const reduced = useReducedMotion();
  const all = features.map((f) => f.id);
  const [own, setOwn] = useState<string[]>(defaultOn ?? (play && !given ? [] : all));
  /** Turning them on one by one, until the last is on or somebody takes over. */
  const [playing, setPlaying] = useState(play && !given && !defaultOn);
  const on = given ?? own;

  useEffect(() => {
    if (!playing) return;
    if (reduced) {
      setOwn(all);
      return setPlaying(false);
    }
    if (!seen) return;
    const next = all.find((id) => !own.includes(id));
    if (!next) return setPlaying(false);
    const t = setTimeout(() => setOwn((o) => [...o, next]), BEAT);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, seen, own, reduced]);

  const set = (id: string, yes: boolean) => {
    setPlaying(false);
    const next = yes ? all.filter((x) => x === id || on.includes(x)) : on.filter((x) => x !== id);
    if (given === undefined) setOwn(next);
    onOnChange?.(next);
  };

  return (
    <section data-slot="moon-features" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <h2 className="text-[clamp(32px,6cqw,54px)] leading-[1.05] font-[580] tracking-[-0.045em]">{title}</h2>
      {sub && <p className="mt-3 max-w-[36em] text-[16px]/[25px] tracking-[-0.011em] text-pretty text-muted-foreground @[640px]:text-[17px]/[27px]">{sub}</p>}
      <div ref={box} className="moon-tray mt-8 grid grid-cols-[minmax(0,1fr)] gap-[5px] @[860px]:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <ul className="order-2 px-1 py-1 @[860px]:order-none @[860px]:self-center">
          {features.map((f) => {
            const yes = on.includes(f.id);
            return (
              <li key={f.id}>
                <label htmlFor={`${uid}-${f.id}`} className="flex cursor-pointer items-start gap-3.5 rounded-[11px] px-3 py-3 transition-colors duration-(--moon-tempo-hover) hover:bg-foreground/[0.03]">
                  <Switch id={`${uid}-${f.id}`} size="sm" checked={yes} onCheckedChange={(v) => set(f.id, v)} aria-describedby={`${uid}-${f.id}-text`} className="mt-[3px]" />
                  <span className="min-w-0">
                    <span className={cn("block text-[15px]/[22px] font-[560] tracking-[-0.013em] transition-colors duration-(--moon-tempo-swap)", !yes && "text-muted-foreground")}>{f.name}</span>
                    <span id={`${uid}-${f.id}-text`} className="block text-[13.5px]/[19px] text-pretty text-muted-foreground">
                      {f.text}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="moon-panel @container sticky top-1.5 z-10 min-w-0 @[860px]:static">{children(Object.fromEntries(all.map((id) => [id, on.includes(id)])))}</div>
      </div>
    </section>
  );
}

const FEATURES: Feature[] = [
  { id: "tidy", name: "Writes it properly", text: "Names, commas, pounds and pence, all the one way." },
  { id: "order", name: "Puts it in order", text: "Largest first, wherever it was typed." },
  { id: "draw", name: "Draws it", text: "So you can see which is bigger without reading." },
  { id: "point", name: "Points at what’s odd", text: "One line did four times what it usually does." },
  { id: "add", name: "Adds it up", text: "And keeps adding, as the lines change." },
];

/* ---- the sample: a week of lamps ---- */
const LINES = [
  { name: "Reading lamp", typed: "reading  lamp", value: 512, as: "512" },
  { name: "Clip light", typed: "clip-light", value: 374, as: "£374.00" },
  { name: "Warm bulb", typed: "WARM BULB", value: 224.5, as: "224.5" },
  { name: "Beeswax candle", typed: "beeswax candel", value: 2040, as: "2,04O", odd: "Four times its usual" },
  { name: "Dimmer", typed: "Dimmer sw.", value: 155, as: "one five five" },
  { name: "Bedside lamp", typed: "bed side lamp ", value: 1284, as: "£1.284" },
];
const POUNDS = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

function Swap({ on, was, now, end }: { on: boolean; was: string; now: React.ReactNode; end?: boolean }) {
  return (
    <span className="moon-features-swap">
      <span data-off={on ? "" : undefined} aria-hidden={on || undefined} className="truncate font-mono text-[13px]/[20px] whitespace-pre text-muted-foreground">
        {was}
      </span>
      <span data-off={on ? undefined : ""} aria-hidden={!on || undefined} className={cn("truncate text-[14px]/[20px] font-[520]", end && "text-end")}>
        {now}
      </span>
    </span>
  );
}

function Lamps({ on }: { on: Record<string, boolean> }) {
  const reduced = useReducedMotion();
  const most = Math.max(...LINES.map((l) => l.value));
  const lines = on.order ? [...LINES].sort((a, b) => b.value - a.value) : LINES;
  const total = LINES.reduce((n, l) => n + l.value, 0);
  return (
    <div className="min-h-[360px] px-4 pt-4 pb-4 @[520px]:min-h-[446px] @[520px]:px-6 @[520px]:pt-5">
      <div className="moon-features-swap text-[14px]/[20px]">
        <span data-off={on.tidy ? "" : undefined} aria-hidden={on.tidy || undefined} className="font-mono text-[13px] text-muted-foreground">
          sales wk 50 FINAL (2)
        </span>
        <span data-off={on.tidy ? undefined : ""} aria-hidden={!on.tidy || undefined} className="font-[580]">
          What sold in week 50
        </span>
      </div>
      <div role="table" aria-label="What sold" className="moon-features-table mt-2" data-draw={on.draw ? "" : undefined}>
        {lines.map((l) => (
          <motion.div key={l.name} role="row" layout={reduced ? false : "position"} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.12, 1] }} className="moon-features-row">
            <span role="cell" className="flex min-w-0 items-center">
              <span className="moon-features-out min-w-0" data-on={l.odd && on.point ? "" : undefined}>
                <Swap on={!!on.tidy} was={l.typed} now={l.name} />
                {l.odd && (
                  <span className="moon-fold" data-shut={on.point ? undefined : ""}>
                    <span className="block text-[12px]/[17px] text-(--moon-warning)">{l.odd}</span>
                  </span>
                )}
              </span>
            </span>
            <span role="cell" aria-hidden className="moon-features-bar">
              <span style={{ "--share": on.draw ? (l.value / most).toFixed(4) : 0, background: l.odd && on.point ? "color-mix(in oklab, var(--moon-warning) 30%, #ffb11f)" : undefined } as React.CSSProperties} />
            </span>
            <span role="cell">
              <Swap on={!!on.tidy} was={l.as} now={POUNDS.format(l.value)} end />
            </span>
          </motion.div>
        ))}
      </div>
      <div className="moon-fold" data-shut={on.add ? undefined : ""}>
        <div>
          <div className="mt-[3px] flex items-baseline justify-between border-t border-foreground/60 pt-3 pb-1 text-[14px]/[20px] font-[580] tabular-nums">
            <span>All of it</span>
            <span>{on.tidy ? POUNDS.format(total) : total}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
