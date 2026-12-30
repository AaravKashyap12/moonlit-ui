"use client";

import { Slider } from "@base-ui/react/slider";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import "./moonlit.css";
import "./block.css";
import "./nights.css";

/*
 * A season of nights.
 *
 * A sleep app gives last night a score, which is too late to do anything about. This draws every night you had, from
 * when you slept to when you woke, and across them the hour you mean to be in bed by. Pull it up, and each night that
 * began later than that gets its missing hour back, there where it was. So “earlier” is not a resolution any more. It
 * is a number of nights.
 */

export type Night = {
  /** The evening it began, such as 2026-10-14. */
  evening: string;
  /** Such as “23:40”, or “00:50” if it was after midnight. */
  asleep: string;
  awake: string;
};
export type NightsProps = Omit<React.ComponentProps<"section">, "children"> & {
  nights?: Night[];
  /** How many hours are enough. */
  need?: number;
  /** The hour the button chooses, such as 23. */
  early?: number;
  /** What to call this stretch of time. */
  season?: string;
  onBedtimeChange?: (hour: number | null) => void;
  locale?: string;
};

const hours = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60;
/** Hours run on past midnight, so that 25 is one in the morning. */
const late = (h: number) => (h < 14 ? h + 24 : h);
const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;
const long = (h: number) => {
  const m = Math.round(h * 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
};
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const named = (h: number) => (h % 1 ? clock(h) : h === 24 ? "midnight" : (NUMBERS[h > 12 ? (h % 24) - 12 : h] ?? clock(h)));

/** Every night of a season, and what one earlier hour would have done to them. */
export function Nights({ nights = AUTUMN, need = 7, early = 23, season = "this autumn", onBedtimeChange, locale = "en-GB", className, ...props }: NightsProps) {
  const all = useMemo(
    () =>
      nights.map((n) => {
        const from = late(hours(n.asleep));
        const day = new Date(`${n.evening}T12:00:00`);
        return { ...n, day, from, to: 24 + hours(n.awake), end: day.getDay() === 5 || day.getDay() === 6 };
      }),
    [nights],
  );
  const lo = Math.floor(Math.min(early, ...all.map((n) => n.from))) - 0.5;
  const hi = Math.max(...all.map((n) => n.to)) + 0.25;
  const last = Math.ceil(Math.max(...all.map((n) => n.from)) * 4) / 4;
  const y = (h: number) => (h - lo) / (hi - lo);

  const [bed, setBed] = useState(last);
  const [held, setHeld] = useState(false);
  const [play, setPlay] = useState(false);
  const [near, setNear] = useState<number | null>(null);
  const [reach, setReach] = useState<[number, number] | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const drawn = useRef<{ at: number; x: number; on: boolean } | null>(null);
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setPlay(false), 1700);
    return () => clearTimeout(t);
  }, [play]);

  const would = all.map((n) => ({ ...n, bed: Math.min(n.from, bed), slept: n.to - Math.min(n.from, bed), was: n.to - n.from }));
  const enough = (h: number) => h >= need - 1 / 120;
  const short = would.filter((n) => !enough(n.slept)).length;
  const gained = would.reduce((s, n) => s + n.slept - n.was, 0);
  const each = would.reduce((s, n) => s + n.slept, 0) / would.length;
  const changed = bed < last;
  const mean = (list: typeof all) => list.reduce((s, n) => s + n.to, 0) / Math.max(1, list.length);
  const lie = mean(all.filter((n) => n.end)) - mean(all.filter((n) => !n.end));

  const move = (h: number) => {
    setBed(h);
    onBedtimeChange?.(h < last ? h : null);
  };
  const where = (e: React.PointerEvent) => {
    const r = field.current!.getBoundingClientRect();
    return Math.min(all.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * all.length)));
  };
  const dated = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "long" });
  const [a, b] = reach ?? [near, near];
  const picked = a === null || b === null ? [] : would.slice(a, b + 1);
  const say = !picked.length
    ? null
    : picked.length === 1
      ? { title: dated.format(picked[0].day).replace(",", ""), text: `${clock(picked[0].from)} to ${clock(picked[0].to)}, ${long(picked[0].was)}${picked[0].slept - picked[0].was > 0.01 ? `. It would have been ${long(picked[0].slept)}` : ""}` }
      : { title: `${picked.length} nights, ${long(picked.reduce((s, n) => s + n.slept, 0) / picked.length)} each`, text: `${picked.filter((n) => !enough(n.slept)).length} of them under ${NUMBERS[need] ?? need} hours` };

  const under = `under ${NUMBERS[need] ?? need} hours, of the ${all.length} ${season}.`;
  const second = changed ? `In bed by ${clock(bed)} you’d have slept ${Math.round(gained)} hours more.` : `You slept ${long(each)} a night, taking them together.`;
  return (
    <section data-slot="moon-nights" aria-label="Your nights" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={short}
          ms={held ? 0 : play ? 1300 : 620}
          said={`${short} nights ${under} ${second}`}
          action={
            <Button
              size="sm"
              variant={changed ? "secondary" : "primary"}
              register={false}
              className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5"
              onClick={() => {
                setPlay(true);
                setReach(null);
                move(changed ? last : early);
              }}
            >
              {changed ? "Put it back" : `In bed by ${named(early)}`}
            </Button>
          }
        >
          {short === 1 ? "night" : "nights"} {under}
          <span className="block">
            {changed ? (
              <>
                In bed by {clock(bed)} you’d have slept <span className="font-[560] text-foreground tabular-nums">{Math.round(gained)} hours more</span>.
              </>
            ) : (
              second
            )}
          </span>
        </Told>

        <div className="mt-4 grid grid-cols-[42px_minmax(0,1fr)]">
          <div aria-hidden className="relative text-[11.5px] text-(--moon-subtle-foreground) tabular-nums">
            {Array.from({ length: Math.floor((hi - Math.ceil(lo)) / 2) + 1 }, (_, i) => Math.ceil(lo) + (Math.ceil(lo) % 2) + i * 2)
              .filter((h) => h < hi)
              .map((h) => (
                <span key={h} className="absolute start-0 -translate-y-1/2" style={{ top: `${y(h) * 100}%` }}>
                  {clock(h)}
                </span>
              ))}
          </div>
          <div
            ref={field}
            role="group"
            tabIndex={0}
            aria-label={`Every night ${season}. The left and right arrows go from one to the next.`}
            className="moon-nights"
            data-held={held ? "" : undefined}
            data-looking={picked.length ? "" : undefined}
            style={{ "--n": all.length } as React.CSSProperties}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "Escape") return setNear(null), setReach(null);
              const by = { ArrowLeft: -1, ArrowRight: 1, Home: -all.length, End: all.length }[e.key];
              if (!by) return;
              e.preventDefault();
              setReach(null);
              setNear((n) => Math.min(all.length - 1, Math.max(0, n === null ? (by > 0 && by < all.length ? 0 : by < 0 ? 0 : all.length - 1) : n + by)));
            }}
            onBlur={() => (setNear(null), setReach(null))}
            onPointerDown={(e) => {
              if (e.button || (e.target as Element).closest(".moon-nights-bed")) return;
              drawn.current = { at: where(e), x: e.clientX, on: false };
              setReach(null);
              setNear(where(e));
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (held) return;
              const at = where(e);
              const d = drawn.current;
              if (d && (d.on || Math.abs(e.clientX - d.x) > 6)) {
                d.on = true;
                setReach([Math.min(d.at, at), Math.max(d.at, at)]);
              } else if (e.pointerType === "mouse" || d) setNear((e.target as Element).closest(".moon-nights-bed") ? null : at);
            }}
            onPointerUp={() => (drawn.current = null)}
            onPointerCancel={() => ((drawn.current = null), setNear(null), setReach(null))}
            onPointerLeave={(e) => e.pointerType === "mouse" && !drawn.current && setNear(null)}
          >
            {Array.from({ length: Math.ceil(hi - lo) }, (_, i) => Math.ceil(lo) + i)
              .filter((h) => h < hi && !(h % 2))
              .map((h) => (
                <span key={h} aria-hidden className="moon-nights-hour" style={{ "--y": y(h) } as React.CSSProperties} />
              ))}
            {reach && <span aria-hidden className="moon-nights-reach" style={{ left: `${(reach[0] / all.length) * 100}%`, width: `${((reach[1] - reach[0] + 1) / all.length) * 100}%` }} />}
            {would.map((n, i) => {
              const style = { "--x": ((i + 0.5) / all.length).toFixed(5), "--a": y(n.from).toFixed(4), "--b": y(n.to).toFixed(4), "--c": y(n.bed).toFixed(4), "--late": play ? `${Math.round(i * (620 / all.length))}ms` : "0ms" } as React.CSSProperties;
              const lit = a !== null && b !== null && i >= a && i <= b ? "" : undefined;
              return (
                <span key={n.evening} aria-hidden className="contents">
                  <i className="moon-nights-more" data-none={n.bed === n.from ? "" : undefined} data-lit={lit} style={style} />
                  <i className="moon-nights-night" data-enough={enough(n.slept) ? "" : undefined} data-lit={lit} style={style} />
                </span>
              );
            })}
            <Slider.Root
              orientation="vertical"
              value={-bed}
              min={-last}
              max={-(lo + 0.5)}
              step={0.25}
              onValueChange={(v) => {
                setHeld(true);
                setNear(null);
                setReach(null);
                move(-(v as number));
              }}
              onValueCommitted={() => setHeld(false)}
              className="pointer-events-none absolute inset-x-0"
              style={{ top: `${y(lo + 0.5) * 100}%`, height: `${(y(last) - y(lo + 0.5)) * 100}%` }}
            >
              <Slider.Control className="size-full">
                <Slider.Track className="relative size-full">
                  <Slider.Thumb className="moon-nights-bed pointer-events-auto" data-rest={changed ? undefined : ""} aria-label="In bed by" getAriaValueText={(_, v) => clock(-v)}>
                    <span aria-hidden>In bed by {clock(bed)}</span>
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
            {say && a !== null && b !== null && (
              <span aria-hidden className="moon-say moon-nights-say" style={{ "--x": ((a + b) / 2 + 0.5) / all.length, "--y": Math.min(0.78, reach ? 0.62 : y(picked[0].to)) } as React.CSSProperties}>
                <span className="block font-[560] text-foreground">{say.title}</span>
                <span className="block text-muted-foreground tabular-nums">{say.text}</span>
              </span>
            )}
          </div>
          <div aria-hidden className="relative col-start-2 mt-2 h-4 text-[11.5px]/[16px] text-(--moon-subtle-foreground)">
            {all.map((n, i) => (i === 0 || n.day.getMonth() !== all[i - 1].day.getMonth()) && i < all.length - 6 && (
              <span key={n.evening} className="absolute" style={{ left: `${(i / all.length) * 100}%` }}>
                {n.day.toLocaleDateString(locale, { month: "long" })}
              </span>
            ))}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-[4px] rounded-full bg-(--moon-brand)" /> {NUMBERS[need] ? NUMBERS[need].charAt(0).toUpperCase() + NUMBERS[need].slice(1) : need} hours or more
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-[4px] rounded-full bg-[color-mix(in_oklab,var(--muted-foreground)_46%,var(--card))]" /> Less
          </span>
          {Math.abs(lie) > 0.4 && (
            <span className="@[560px]:ms-auto">
              At weekends you get up {long(Math.abs(lie))} {lie > 0 ? "later" : "earlier"}.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample autumn: later on Fridays, and later altogether as it gets dark ---- */
const AUTUMN: Night[] = (() => {
  let seed = 11;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const bell = () => (chance() + chance() + chance()) / 1.5 - 1;
  return Array.from({ length: 91 }, (_, i) => {
    const day = new Date(Date.UTC(2026, 8, 1 + i));
    const end = day.getUTCDay() === 5 || day.getUTCDay() === 6;
    const from = 23.55 + (end ? 1.35 : 0) + i * 0.007 + bell() * (end ? 1.1 : 0.85) + (chance() > 0.94 ? 1.4 : 0);
    // now and then there is an early train, which no bedtime mends
    const train = !end && i % 13 === 5 ? 1.35 : 0;
    const to = Math.max(from + 3.6, (end ? 32.6 : 30.75) - train + bell() * (end ? 0.9 : 0.35));
    return { evening: day.toISOString().slice(0, 10), asleep: clock(from), awake: clock(to) };
  });
})();
