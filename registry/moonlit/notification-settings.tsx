"use client";

import { Slider } from "@base-ui/react/slider";
import NumberFlow from "@number-flow/react";
import { useReducedMotion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Radio, RadioGroup } from "./radio-group";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./notification-settings.css";

/*
 * Notification settings, set against last week.
 *
 * Every other page of switches asks you to guess. This one shows the week you have just had, a mark for each time it
 * called you, and moves the marks to where your settings would have put them. What you turn off sinks to a stub.
 * What you put off gathers into one message a day. Take hold of the quiet hours and the night's marks are swept
 * along to the morning. The number at the top is what would have been left.
 */

export type NotificationWhen = "now" | "daily" | "never";
export type NotificationKind = { id: string; label: string; note?: string };
/** One time it called you: the day (0 is the first shown), the minute of that day, and what about. */
export type NotificationPing = { day: number; minute: number; kind: string };
export type NotificationChoice = {
  on: boolean;
  when: Record<string, NotificationWhen>;
  /** Quiet from the second hour until the first, such as [8, 22]. null for none. Half hours are fine. */
  quiet: [until: number, from: number] | null;
};

export type NotificationSettingsProps = Omit<React.ComponentProps<"section">, "children" | "defaultValue"> & {
  kinds?: NotificationKind[];
  /** The last seven days, as they were. */
  week?: NotificationPing[];
  /** The days’ short names, in the order of `week`. */
  days?: string[];
  value?: NotificationChoice;
  defaultValue?: NotificationChoice;
  onValueChange?: (value: NotificationChoice) => void;
  /** What “Make it quieter” chooses. null leaves the button out. */
  quieter?: NotificationChoice | null;
  /** The hour the daily message comes. */
  dailyAt?: number;
};

const WHENS: { id: NotificationWhen; label: string }[] = [
  { id: "now", label: "Now" },
  { id: "daily", label: "Daily" },
  { id: "never", label: "Never" },
];
const clock = (h: number) => (h === 0 || h === 24 ? "midnight" : `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`);
const ROLL = { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

/** A page of notification choices, each shown against the week you have just had. */
export function NotificationSettings({ kinds = KINDS, week = WEEK, days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], value, defaultValue, onValueChange, quieter = QUIETER, dailyAt = 17, className, ...props }: NotificationSettingsProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const [first] = useState<NotificationChoice>(() => value ?? defaultValue ?? { on: true, when: Object.fromEntries(kinds.map((k) => [k.id, "now"])), quiet: null });
  const [own, setOwn] = useState(first);
  const [held, setHeld] = useState(false);
  const choice = value ?? own;
  const set = (next: NotificationChoice) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const count = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of week) c[p.kind] = (c[p.kind] ?? 0) + 1;
    return c;
  }, [week]);

  /** Where each ping would have gone: it stays, waits for the morning, waits for the day's message, or is never sent. */
  const { marks, sums, left, total } = useMemo(() => {
    const morning = Array<number>(8).fill(0);
    const evening = Array<number>(8).fill(0);
    const left = Array<number>(7).fill(0);
    const [until, from] = choice.quiet ?? [0, 24];
    // the daily message keeps to the hours that aren't quiet
    const posted = Math.max(until, Math.min(from, dailyAt));
    const marks = week.map((p) => {
      const when = choice.on ? (choice.when[p.kind] ?? "now") : "never";
      const h = p.minute / 60;
      if (when === "never") return { x: h / 24, day: p.day, as: "never" };
      if (when === "daily") {
        evening[p.day]++;
        return { x: posted / 24, day: p.day, as: "kept" };
      }
      if (choice.quiet && (h < until || h >= from)) {
        // after the last hour it waits for the next day's morning; Sunday night's goes off the end of the week
        const day = h < until ? p.day : p.day + 1;
        morning[day]++;
        return { x: day > 6 ? 1 : until / 24, day: Math.min(6, day), as: "kept" };
      }
      left[p.day]++;
      return { x: h / 24, day: p.day, as: "now" };
    });
    for (let d = 0; d < 7; d++) left[d] += Number(morning[d] > 0) + Number(evening[d] > 0);
    const sums = left.flatMap((_, day) => [
      { key: `m${day}`, day, x: until / 24, n: morning[day] },
      { key: `e${day}`, day, x: posted / 24, n: evening[day] },
    ]);
    return { marks, sums, left, total: left.reduce((a, b) => a + b, 0) };
  }, [week, choice, dailyAt]);

  const same = (a: NotificationChoice) => choice.on === a.on && String(choice.quiet) === String(a.quiet) && kinds.every((k) => (choice.when[k.id] ?? "now") === (a.when[k.id] ?? "now"));
  const changed = !same(first);
  const [until, from] = choice.quiet ?? [8, 22];

  return (
    <section data-slot="moon-notification-settings" aria-label="Notification settings" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <header className="flex items-center gap-3 px-3 py-2">
        <h2 className="text-[14px]/[20px] font-[580]">Notifications</h2>
        <Switch size="sm" aria-label="Notifications" checked={choice.on} onCheckedChange={(on) => set({ ...choice, on })} className="ms-auto" />
      </header>

      {/* last week. On a narrow screen it stays in sight while the choices go by under it */}
      <div className="moon-panel sticky top-1.5 z-10 px-4 pt-3.5 pb-2.5 @[720px]:static">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="flex flex-1 basis-[180px] items-center gap-2.5" role="status" aria-label={`${total} would have reached you last week, instead of ${week.length}`}>
            <span aria-hidden className="text-[32px]/[36px] font-[580] tracking-[-0.035em] tabular-nums">
              <NumberFlow value={total} animated={!reduced} transformTiming={ROLL} spinTiming={ROLL} />
            </span>
            <span aria-hidden className="text-[12.5px]/[16px] text-pretty text-muted-foreground">
              {total === week.length ? "reached you last week" : `would have reached you last week, instead of ${week.length}`}
            </span>
          </p>
          {quieter && (changed || !same(quieter)) && (
            <Button size="sm" className="h-auto min-h-8 max-w-full shrink [&>span]:py-1.5" variant={changed ? "secondary" : "primary"} register={false} disabled={!choice.on} onClick={() => set(changed ? first : quieter)}>
              {changed ? "Put it back" : "Make it quieter"}
            </Button>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-[30px_minmax(0,1fr)_26px]" aria-hidden={!choice.quiet || undefined}>
          <ul className="text-[11.5px] text-(--moon-subtle-foreground)" aria-hidden>
            {days.map((d) => (
              <li key={d} className="flex h-[21px] items-center">
                {d}
              </li>
            ))}
          </ul>
          <div className="moon-pings" data-held={held ? "" : undefined}>
            <span aria-hidden className="moon-pings-quiet" style={{ left: 0, width: `${(until / 24) * 100}%`, opacity: choice.quiet ? 1 : 0 }} />
            <span aria-hidden className="moon-pings-quiet" style={{ right: 0, width: `${(1 - from / 24) * 100}%`, opacity: choice.quiet ? 1 : 0 }} />
            {days.map((d, i) => (
              <span key={d} aria-hidden className="moon-pings-day" style={{ "--day": i } as React.CSSProperties} />
            ))}
            {marks.map((m, i) => (
              <i key={i} aria-hidden className="moon-pings-mark" data-as={m.as} style={{ "--x": m.x.toFixed(4), "--day": m.day } as React.CSSProperties} />
            ))}
            {sums.map((s) => (
              <b key={s.key} aria-hidden className="moon-pings-sum" data-empty={s.n ? undefined : ""} style={{ "--x": s.x.toFixed(4), "--day": s.day } as React.CSSProperties}>
                {s.n || ""}
              </b>
            ))}
            {choice.quiet && (
              <Slider.Root
                value={choice.quiet}
                min={0}
                max={24}
                step={0.5}
                minStepsBetweenValues={4}
                onValueChange={(v) => (setHeld(true), set({ ...choice, quiet: [...v] as [number, number] }))}
                onValueCommitted={() => setHeld(false)}
                className="pointer-events-none absolute inset-0 [direction:ltr]"
              >
                <Slider.Control className="size-full">
                  <Slider.Track className="relative size-full">
                    <Slider.Thumb index={0} className="moon-pings-edge pointer-events-auto" aria-label="Quiet until" getAriaValueText={(_, v) => clock(v)}>
                      <span aria-hidden>{clock(until)}</span>
                    </Slider.Thumb>
                    <Slider.Thumb index={1} className="moon-pings-edge pointer-events-auto" aria-label="Quiet from" getAriaValueText={(_, v) => clock(v)}>
                      <span aria-hidden>{clock(from)}</span>
                    </Slider.Thumb>
                  </Slider.Track>
                </Slider.Control>
              </Slider.Root>
            )}
          </div>
          <ul className="text-end text-[11.5px] text-muted-foreground tabular-nums" aria-hidden>
            {left.map((n, i) => (
              <li key={days[i]} className={cn("flex h-[21px] items-center justify-end", !n && "opacity-45")}>
                {n}
              </li>
            ))}
          </ul>
          <div aria-hidden className="pointer-events-none relative col-start-2 mt-1.5 h-[18px] text-[11px]/[16px] text-(--moon-subtle-foreground) tabular-nums">
            {["midnight", "06:00", "midday", "18:00", "midnight"].map((t, i) => (
              <span key={i} className={cn("absolute", i && "-translate-x-1/2", i === 4 && "-translate-x-full", "whitespace-nowrap", i % 2 && (choice.quiet ? "hidden" : "@max-[420px]:hidden"), choice.quiet && "@max-[560px]:hidden")} style={{ left: `${i * 25}%` }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* the choices */}
      <div className="moon-panel mt-[5px] px-4">
        <div className="flex items-center gap-4 border-b py-3">
          <label htmlFor={id} className="min-w-0 flex-1">
            <span className="font-[560]">Quiet hours</span>
            <span className="block text-[12.5px]/[18px] text-muted-foreground tabular-nums">{choice.quiet ? `From ${clock(from)} until ${clock(until)}. What came in the night waits for the morning, as one.` : "Keep the night’s for the morning, as one message."}</span>
          </label>
          <Switch id={id} size="sm" disabled={!choice.on} checked={!!choice.quiet} onCheckedChange={(on) => set({ ...choice, quiet: on ? [8, 22] : null })} />
        </div>
        <div aria-hidden className="grid grid-cols-[minmax(0,1fr)_repeat(3,48px)] pt-3 pb-1 text-center text-[11.5px]/[16px] text-(--moon-subtle-foreground) @[560px]:grid-cols-[minmax(0,1fr)_repeat(3,68px)]">
          <span />
          {WHENS.map((w) => (
            <span key={w.id}>{w.label}</span>
          ))}
        </div>
        {kinds.map((k) => {
          const when = choice.when[k.id] ?? "now";
          return (
            <RadioGroup
              key={k.id}
              value={when}
              disabled={!choice.on}
              aria-label={k.label}
              onValueChange={(v) => set({ ...choice, when: { ...choice.when, [k.id]: v as NotificationWhen } })}
              className="grid-cols-[minmax(0,1fr)_repeat(3,48px)] items-center gap-0 border-b py-2.5 last:border-b-0 @[560px]:grid-cols-[minmax(0,1fr)_repeat(3,68px)]"
            >
              <p className="min-w-0 pe-3">
                <span className={cn("font-[530] transition-colors duration-(--moon-tempo-swap)", (when === "never" || !choice.on) && "text-(--moon-subtle-foreground)")}>{k.label}</span>
                <span className="block text-[12.5px]/[18px] text-muted-foreground">
                  <span className="tabular-nums">{count[k.id] ?? 0} last week</span>
                  {k.note && <span className="hidden @[560px]:inline">. {k.note}</span>}
                </span>
              </p>
              {WHENS.map((w) => (
                <Radio key={w.id} value={w.id} aria-label={w.label} className="justify-self-center" />
              ))}
            </RadioGroup>
          );
        })}
      </div>
    </section>
  );
}

/* ---- a sample week in a busy team ---- */
const KINDS: NotificationKind[] = [
  { id: "mentions", label: "Someone names you", note: "In a comment, a note or a release" },
  { id: "assigned", label: "Something is yours to do", note: "Given to you, or due today" },
  { id: "replies", label: "Replies", note: "To anything you wrote" },
  { id: "follows", label: "Things you follow", note: "Any change to them at all" },
  { id: "status", label: "Builds and checks", note: "When one starts, passes or fails" },
  { id: "marks", label: "Marks and thanks", note: "Someone liked what you said" },
];
const QUIETER: NotificationChoice = { on: true, when: { mentions: "now", assigned: "now", replies: "daily", follows: "daily", status: "never", marks: "never" }, quiet: [8, 20] };
const WEEK: NotificationPing[] = (() => {
  let seed = 7;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const often: [string, number, number][] = [["mentions", 4, 0.1], ["assigned", 2.6, 0.05], ["replies", 7, 0.16], ["follows", 11, 0.2], ["status", 15, 0.38], ["marks", 6, 0.3]];
  return Array.from({ length: 7 }, (_, day) =>
    often.flatMap(([kind, a, late]) =>
      Array.from({ length: Math.round(a * (day > 4 ? 0.3 : 0.75 + chance() * 0.5)) }, () => {
        const night = chance() < late;
        const bell = (chance() + chance()) / 2;
        return { day, kind, minute: Math.round(night ? ((20 + chance() * 11.5) % 24) * 60 : (8 + bell * 12) * 60) };
      }),
    ),
  ).flat();
})();
