"use client";

import { Slider } from "@base-ui/react/slider";
import { useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Bell, bellOf } from "./bell";
import { Button } from "./button";
import { Count } from "./count";
import { Radio, RadioGroup } from "./radio-group";
import { Switch } from "./switch";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./notification-settings.css";

/*
 * Notification settings, as a row of bells.
 *
 * Every other page of switches asks you to guess. Here each kind of notification is a bell with a dot in it for every
 * time it called you last week, and the strong ones are those you opened. So it can be seen at once that the loudest
 * are the ones you never answer. Each can ring when something happens, ring once a day with the others, or not at all,
 * and then what wouldn’t have come goes grey in it. Or make it all quieter with one press: what that chooses is worked
 * out from what you really opened. The number is what would have been left of last week, and it says as well how many
 * of the ones you opened you would still have had, because that is the price.
 *
 * Under the bells is the week itself, a mark for each time it called you: tall and strong if you opened it, short and
 * pale if you didn’t. Pull midnight in from either end for quiet hours. Point at a mark and it says what it was; draw
 * across several and it says what they were together. It can be taken apart by day, or by kind.
 */

export type NotificationWhen = "now" | "daily" | "never";
export type NotificationKind = { id: string; label: string; note?: string; /** One word for it, beside the picture. */ short?: string };
/** One time it called you: the day (0 is the first shown), the minute of that day, and what about. */
export type NotificationPing = { day: number; minute: number; kind: string; /** You opened it. */ opened?: boolean; /** What it said. */ text?: string };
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
  /** What “Make it quieter” chooses. Left out, it is worked out from what they opened. null leaves the button out. */
  quieter?: NotificationChoice | null;
  /** The hour the daily message comes. */
  dailyAt?: number;
  /** Which way the week is drawn to begin with: all seven days in one line, or a line for each day or each kind. */
  defaultView?: "all" | "day" | "kind";
};

const WHENS: { id: NotificationWhen; label: string }[] = [
  { id: "now", label: "Now" },
  { id: "daily", label: "Daily" },
  { id: "never", label: "Never" },
];
const clock = (h: number) => (h === 0 || h === 24 ? "midnight" : h === 12 ? "midday" : `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`);
const minute = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * The quietest that would have cost them little: what they mostly open comes at once, what they sometimes open comes
 * once a day, and what they hardly ever open doesn’t come. Quiet from the hour after which they opened next to nothing.
 */
export function quieterFrom(kinds: NotificationKind[], week: NotificationPing[]): NotificationChoice {
  const when = Object.fromEntries(
    kinds.map((k) => {
      const all = week.filter((p) => p.kind === k.id);
      const share = all.length ? all.filter((p) => p.opened).length / all.length : 1;
      return [k.id, share > 0.5 ? "now" : share > 0.08 ? "daily" : "never"] as const;
    }),
  );
  return { on: true, when, quiet: [8, 20] };
}

type Reach = { from: number; to: number; top: number; end: number };

/** A page of notification choices, each shown against the week you have just had. */
export function NotificationSettings({ kinds = KINDS, week = WEEK, days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], value, defaultValue, onValueChange, quieter: quieterProp, dailyAt = 17, defaultView = "all", className, ...props }: NotificationSettingsProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const [first] = useState<NotificationChoice>(() => value ?? defaultValue ?? { on: true, when: Object.fromEntries(kinds.map((k) => [k.id, "now"])), quiet: null });
  const [own, setOwn] = useState(first);
  const [held, setHeld] = useState(false);
  const [view, setView] = useState(defaultView);
  /** “Make it quieter” is played slowly enough to be followed. Anything else simply settles. */
  const [play, setPlay] = useState(false);
  const [near, setNear] = useState<{ row: number; x: number } | null>(null);
  const [reach, setReach] = useState<Reach | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const drawn = useRef<{ x: number; row: number; on: boolean } | null>(null);
  const choice = value ?? own;
  const set = (next: NotificationChoice) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setPlay(false), 2300);
    return () => clearTimeout(t);
  }, [play]);

  const known = useMemo(() => week.some((p) => p.opened !== undefined), [week]);
  const quieter = useMemo(() => (quieterProp === undefined ? (known ? quieterFrom(kinds, week) : null) : quieterProp), [quieterProp, known, kinds, week]);
  const count = useMemo(() => {
    const c: Record<string, [all: number, opened: number]> = {};
    for (const p of week) {
      c[p.kind] ??= [0, 0];
      c[p.kind][0]++;
      if (p.opened) c[p.kind][1]++;
    }
    return c;
  }, [week]);
  const opened = useMemo(() => week.filter((p) => p.opened).length, [week]);
  /** How many dots wide the loudest of them is, so that it fits in its place. */
  const widest = useMemo(() => Math.max(8, ...kinds.map((k) => bellOf(count[k.id]?.[0] ?? 0).wide)), [kinds, count]);
  const rows = view === "day" ? days : view === "kind" ? kinds.map((k) => k.short ?? k.label) : ["Week"];
  const tall = view === "all" ? 48 : 154;

  /** Where each ping would have gone: it stays, waits for the morning, waits for the day's message, or is never sent. */
  const { marks, sums, left, total, still } = useMemo(() => {
    const [until, from] = choice.quiet ?? [0, 24];
    // the daily message keeps to the hours that aren't quiet
    const posted = Math.max(until, Math.min(from, dailyAt));
    const order = new Map(kinds.map((k, i) => [k.id, i]));
    const rowOf = (day: number, p: NotificationPing) => (view === "day" ? day : view === "kind" ? (order.get(p.kind) ?? 0) : 0);
    const piles = new Map<string, { row: number; x: number; n: number }>();
    // however it is drawn, a day’s worth is one message
    const sent = Array.from({ length: 9 }, () => ({ now: 0, morning: 0, daily: 0 }));
    const byRow = Array<number>(view === "day" ? days.length : view === "kind" ? kinds.length : 1).fill(0);
    let still = 0;
    const marks = week.map((p) => {
      const when = choice.on ? (choice.when[p.kind] ?? "now") : "never";
      const h = p.minute / 60;
      const at = { x: h / 24, row: rowOf(p.day, p), home: h / 24 };
      if (when === "never") return { ...at, as: "never" };
      if (p.opened) still++;
      const wait = (day: number, hour: number, what: "morning" | "daily") => {
        const last = Math.min(days.length - 1, day);
        const row = rowOf(last, p);
        const x = day > last ? 1 : hour / 24;
        const key = `${row}-${what}`;
        piles.set(key, { row, x: what === "morning" ? hour / 24 : x, n: (piles.get(key)?.n ?? 0) + 1 });
        sent[Math.min(8, day)][what]++;
        return { x, row, home: at.home, as: "kept" };
      };
      if (when === "daily") return wait(p.day, posted, "daily");
      // after the last hour it waits for the next day's morning; the last night's goes off the end of the week
      if (choice.quiet && (h < until || h >= from)) return wait(h < until ? p.day : p.day + 1, until, "morning");
      sent[p.day].now++;
      byRow[at.row]++;
      return { ...at, as: "now" };
    });
    const total = sent.reduce((n, d) => n + d.now + Number(d.morning > 0) + Number(d.daily > 0), 0);
    if (view === "day") sent.slice(0, days.length).forEach((d, i) => (byRow[i] += Number(d.morning > 0) + Number(d.daily > 0)));
    const sums = byRow.flatMap((_, row) =>
      (["morning", "daily"] as const).map((what) => {
        const p = piles.get(`${row}-${what}`);
        return { key: `${what}${row}`, row, x: p?.x ?? (what === "morning" ? until : posted) / 24, n: p?.n ?? 0 };
      }),
    );
    return { marks, sums, left: byRow, total, still };
  }, [week, choice, dailyAt, view, days, kinds]);

  const same = (a: NotificationChoice) => choice.on === a.on && String(choice.quiet) === String(a.quiet) && kinds.every((k) => (choice.when[k.id] ?? "now") === (a.when[k.id] ?? "now"));
  const changed = !same(first);
  /** Every one of them would have called you, as it did. */
  const every = total === week.length;
  const [until, from] = choice.quiet ?? [0, 24];

  /* what is under the pointer, or in the stretch that was drawn */
  const pick = useMemo(() => {
    const shown = marks.map((m, i) => ({ ...m, ping: week[i], i }));
    if (reach) return shown.filter((m) => m.row >= reach.top && m.row <= reach.end && m.home >= reach.from && m.home <= reach.to);
    if (!near) return [];
    const width = field.current?.clientWidth || 600;
    const row = shown.filter((m) => m.row === near.row && m.as !== "never").map((m) => ({ ...m, off: Math.abs(m.x - near.x) * width }));
    const closest = row.reduce((a, m) => Math.min(a, m.off), 15);
    // two that stand on the same spot are spoken of together
    return closest < 15 ? row.filter((m) => m.off <= closest + 1.5) : [];
  }, [marks, week, near, reach]);
  const picked = new Set(pick.map((m) => m.i));
  const label = (k: string) => kinds.find((x) => x.id === k)?.label ?? k;
  const say = (() => {
    if (!pick.length) return reach ? { title: "Nothing came then", text: "" } : null;
    if (pick.length === 1) {
      const p = pick[0].ping;
      return { title: p.text ?? label(p.kind), text: `${p.text ? `${label(p.kind)}. ` : ""}${days[p.day]} ${minute(p.minute)}${known ? (p.opened ? ", opened" : ", not opened") : ""}` };
    }
    const by = Object.entries(pick.reduce<Record<string, number>>((c, m) => ({ ...c, [m.ping.kind]: (c[m.ping.kind] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    const what = by.slice(0, 3).map(([k, n]) => `${n} ${(kinds.find((x) => x.id === k)?.short ?? label(k)).toLowerCase()}`);
    const more = by.slice(3).reduce((n, [, c]) => n + c, 0);
    const seen = pick.filter((m) => m.ping.opened).length;
    const span = reach ? `${pick.length} came ${reach.from < 0.004 && reach.to > 0.996 ? "in all" : `from ${minute(Math.round((reach.from * 1440) / 15) * 15)} to ${minute(Math.round((reach.to * 1440) / 15) * 15)}`}` : `${pick.length} ${pick.every((m) => m.as === "kept") ? "together" : "at once"}`;
    return { title: `${span}${known ? `, ${seen ? `${seen} opened` : "none opened"}` : ""}`, text: [...what, ...(more ? [`${more} more`] : [])].join(", ") };
  })();
  const spot = reach ? { x: (reach.from + reach.to) / 2, row: reach.top, end: reach.end } : pick.length ? { x: pick[0].x, row: pick[0].row, end: pick[0].row } : near && { x: near.x, row: near.row, end: near.row };

  const where = (e: React.PointerEvent) => {
    const r = field.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), row: Math.min(rows.length - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * rows.length))) };
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Escape") return setReach(null), setNear(null);
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    setReach(null);
    const row = Math.min(rows.length - 1, Math.max(0, (near?.row ?? 0) + step[1]));
    const line = [...new Set(marks.filter((m) => m.row === row && m.as !== "never").map((m) => m.x))].sort((a, b) => a - b);
    const x = near?.x ?? -1;
    const next = step[1] ? line.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), line[0]) : step[0] > 0 ? line.find((v) => v > x + 1e-6) : line.findLast((v) => v < x - 1e-6);
    setNear({ row, x: next ?? near?.x ?? 0.5 });
  };
  const ms = held || reduced ? 0 : play ? 1500 : 620;

  return (
    <section data-slot="moon-notification-settings" aria-label="Notification settings" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <header className="flex items-center gap-3 px-3 py-2">
        <h2 className="text-[14px]/[20px] font-[580]">Notifications</h2>
        <Switch size="sm" aria-label="Notifications" checked={choice.on} onCheckedChange={(on) => set({ ...choice, on })} className="ms-auto" />
      </header>

      {/* what can call you: as big as it was loud, and as strong as it was worth it */}
      <div className="moon-panel" style={{ "--moon-bells-n": kinds.length <= 6 ? kinds.length : Math.ceil(kinds.length / 2), "--moon-bells-wide": widest } as React.CSSProperties}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3.5 pb-1">
          <div className="flex min-w-0 flex-1 basis-full items-center gap-3 @[520px]:basis-[190px]" role="status" aria-label={`${total} interruptions last week${every ? "" : `, instead of ${week.length}`}.${!known ? "" : every ? ` You opened ${opened}.` : ` Of the ${opened} you opened, ${still || "none"} still come.`}`}>
            <span aria-hidden className="min-w-[1.72em] shrink-0 text-[38px]/[42px] font-[580] tracking-[-0.045em] tabular-nums">
              <Count to={total} ms={ms} />
            </span>
            {/* both sentences have the room of the longer one, so nothing under them moves when they change */}
            <span aria-hidden className="grid items-center text-[13px]/[18px] text-pretty text-muted-foreground *:[grid-area:1/1]">
              <span className="invisible">
                interruptions, instead of {week.length}.{known && <span className="block">Of the {opened} you opened, {opened} still come.</span>}
              </span>
              <span>
                {every ? "interruptions last week." : `interruptions, instead of ${week.length}.`}
                {known && (
                  <span className="block">
                    {!every ? (
                      <>
                        Of the {opened} you opened, <span className="font-[560] text-foreground">{still === opened ? "all" : still ? <Count to={still} ms={ms} /> : "none"} still come.</span>
                      </>
                    ) : (
                      <>
                        You opened <span className="font-[560] text-foreground">{opened}</span>.
                      </>
                    )}
                  </span>
                )}
              </span>
            </span>
          </div>
          {quieter && (changed || !same(quieter)) && (
            <Button
              size="sm"
              className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5"
              variant={changed ? "secondary" : "primary"}
              register={false}
              disabled={!choice.on}
              onClick={() => {
                setReach(null);
                setPlay(true);
                set(changed ? first : quieter);
              }}
            >
              {changed ? "Put it back" : "Make it quieter"}
            </Button>
          )}
        </div>
        <div className="moon-bells-rail">
          {kinds.map((k, i) => {
            const when = choice.when[k.id] ?? "now";
            const [all, seen] = count[k.id] ?? [0, 0];
            const quiet = !choice.on || when === "never";
            return (
              <RadioGroup
                key={k.id}
                value={when}
                disabled={!choice.on}
                aria-label={k.label}
                onValueChange={(v) => set({ ...choice, when: { ...choice.when, [k.id]: v as NotificationWhen } })}
                onPointerEnter={(e) => e.pointerType === "mouse" && setKind(k.id)}
                onPointerLeave={() => setKind(null)}
                onFocus={(e) => e.target.matches(":focus-visible") && setKind(k.id)}
                onBlur={() => setKind(null)}
                className="moon-bells-one !grid gap-0"
                data-lit={kind === k.id || (pick.length > 0 && pick.every((m) => m.ping.kind === k.id)) ? "" : undefined}
                style={{ "--late": play ? `${i * 90}ms` : "0ms" } as React.CSSProperties}
              >
                <Bell all={all} left={quiet ? 0 : when === "daily" ? Math.min(all, new Set(week.filter((p) => p.kind === k.id).map((p) => p.day)).size) : all} opened={known ? seen : all} />
                <div className="moon-bells-ticket">
                  <p className="font-[570]">{k.label}</p>
                  <p className="text-[12px]/[16px] text-muted-foreground tabular-nums">
                    {all} last week{known && all > 0 && <>, <span className="inline-block">{seen === all ? "all opened" : seen ? `${seen} opened` : "none opened"}</span></>}
                  </p>
                  {k.note && <p className="sr-only">{k.note}</p>}
                  <div className="mt-auto pt-2">
                    {WHENS.map((w) => (
                      <label key={w.id} className="moon-bells-choice">
                        <Radio value={w.id} aria-label={w.label} />
                        <span aria-hidden>
                          {w.label}
                          {w.id === "daily" && when === "daily" && !quiet && <span className="moon-bells-at tabular-nums">, {clock(Math.max(until, Math.min(from, dailyAt)))}</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </RadioGroup>
            );
          })}
        </div>
      </div>

      {/* when they came, and the hours they may not */}
      <div className="moon-panel mt-[5px] px-4 pt-3 pb-3">
        <div className="flex items-center gap-4">
          <label id={`${id}-name`} htmlFor={id} className="min-w-0 flex-1">
            <span className="font-[560]">Quiet hours</span>
            <span className="block text-[13px]/[18px] text-muted-foreground tabular-nums">{choice.quiet ? `From ${clock(from)} until ${clock(until)}. What came in the night waits for the morning, as one.` : "Pull midnight in from either end. The night’s will wait for the morning, as one."}</span>
          </label>
          {/* said here as well: by itself it finds its label only once the script is there */}
          <Switch id={id} aria-labelledby={`${id}-name`} size="sm" disabled={!choice.on} checked={!!choice.quiet} onCheckedChange={(on) => set({ ...choice, quiet: on ? [8, 22] : null })} />
        </div>

        <div className="mt-3 grid grid-cols-[52px_minmax(0,1fr)_26px]">
          <ul className="text-[12px] text-(--moon-subtle-foreground)" aria-hidden>
            {rows.map((d, i) => (
              <li key={`${view}${d}`} className={cn("moon-pings-name flex items-center truncate pe-2", spot?.row === i && "text-foreground")} style={{ height: `${tall / rows.length}px` }}>
                {d}
              </li>
            ))}
          </ul>
          <div
            ref={field}
            role="group"
            tabIndex={0}
            aria-label="Last week, with a mark for each time. The arrow keys go from one to the next."
            className="moon-pings"
            data-held={held ? "" : undefined}
            data-play={play ? "" : undefined}
            data-looking={pick.length || kind ? "" : undefined}
            style={{ "--row": `${tall / rows.length}px`, height: tall } as React.CSSProperties}
            onKeyDown={key}
            onBlur={() => (setNear(null), setReach(null))}
            onPointerDown={(e) => {
              if (e.button || (e.target as Element).closest(".moon-pings-edge")) return;
              const at = where(e);
              drawn.current = { ...at, on: false };
              setReach(null);
              setNear(at);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (held) return;
              const at = where(e);
              const d = drawn.current;
              if (d && (d.on || Math.abs(at.x - d.x) * e.currentTarget.clientWidth > 5)) {
                d.on = true;
                setReach({ from: Math.min(d.x, at.x), to: Math.max(d.x, at.x), top: Math.min(d.row, at.row), end: Math.max(d.row, at.row) });
              } else if (e.pointerType === "mouse" || d) setNear((e.target as Element).closest(".moon-pings-edge") ? null : at);
            }}
            onPointerUp={() => (drawn.current = null)}
            onPointerCancel={() => ((drawn.current = null), setReach(null), setNear(null))}
            onPointerLeave={(e) => e.pointerType === "mouse" && !drawn.current && setNear(null)}
          >
            <span aria-hidden className="moon-pings-quiet" style={{ left: 0, width: `${(until / 24) * 100}%` }} />
            <span aria-hidden className="moon-pings-quiet" style={{ right: 0, width: `${(1 - from / 24) * 100}%` }} />
            {rows.map((_, i) => (
              <span key={i} aria-hidden className="moon-pings-day" style={{ "--day": i } as React.CSSProperties} />
            ))}
            {reach && <span aria-hidden className="moon-pings-reach" style={{ left: `${reach.from * 100}%`, width: `${(reach.to - reach.from) * 100}%`, "--day": reach.top, "--days": reach.end - reach.top + 1 } as React.CSSProperties} />}
            {marks.map((m, i) => (
              <i
                key={i}
                aria-hidden
                className="moon-pings-mark"
                data-as={m.as}
                data-open={week[i].opened || !known ? "" : undefined}
                data-lit={picked.has(i) || kind === week[i].kind ? "" : undefined}
                style={{ "--x": m.x.toFixed(4), "--day": m.row, "--late": `${Math.round(m.as === "never" ? m.home * 620 : 240 + Math.abs(m.x - m.home) * 720)}ms` } as React.CSSProperties}
              />
            ))}
            {sums.map((s) => (
              <b key={s.key} aria-hidden className="moon-pings-sum" data-empty={s.n ? undefined : ""} style={{ "--x": s.x.toFixed(4), "--day": s.row } as React.CSSProperties}>
                <Count to={s.n} ms={play && !reduced ? 1000 : 0} delay={500} />
              </b>
            ))}
            {/* the quiet hours are always there to be pulled in from midnight, at either end */}
            <Slider.Root
              value={[until, from]}
              min={0}
              max={24}
              step={0.5}
              minStepsBetweenValues={4}
              disabled={!choice.on}
              onValueChange={(v) => {
                const [a, b] = v as unknown as [number, number];
                setHeld(true);
                setNear(null);
                setReach(null);
                set({ ...choice, quiet: a === 0 && b === 24 ? null : [a, b] });
              }}
              onValueCommitted={() => setHeld(false)}
              className="pointer-events-none absolute inset-0 [direction:ltr]"
            >
              <Slider.Control className="size-full">
                <Slider.Track className="relative size-full">
                  <Slider.Thumb index={0} className="moon-pings-edge pointer-events-auto" data-side="start" data-rest={until === 0 ? "" : undefined} aria-label="Quiet until" getAriaValueText={(_, v) => clock(v)}>
                    <span aria-hidden>{clock(until)}</span>
                  </Slider.Thumb>
                  <Slider.Thumb index={1} className="moon-pings-edge pointer-events-auto" data-side="end" data-rest={from === 24 ? "" : undefined} aria-label="Quiet from" getAriaValueText={(_, v) => clock(v)}>
                    <span aria-hidden>{clock(from)}</span>
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
            {say && spot && (
              <span aria-hidden className="moon-say moon-pings-say" data-under={spot.end < rows.length / 2 ? "" : undefined} style={{ "--x": spot.x, "--top": spot.row, "--end": spot.end + 1 } as React.CSSProperties}>
                <span className="block font-[560] text-foreground">{say.title}</span>
                {say.text && <span className="block text-muted-foreground tabular-nums">{say.text}</span>}
              </span>
            )}
          </div>
          <ul className="text-end text-[12px] text-muted-foreground tabular-nums" aria-hidden>
            {left.map((n, i) => (
              <li key={i} className={cn("flex items-center justify-end", !n && "opacity-45")} style={{ height: `${tall / rows.length}px` }}>
                {view !== "all" && <Count to={n} ms={ms} />}
              </li>
            ))}
          </ul>
          <div aria-hidden className="pointer-events-none relative col-start-2 mt-1.5 h-[20px] text-[11px]/[20px] text-(--moon-subtle-foreground) tabular-nums">
            {[6, 12, 18].map((h) => (
              <span key={h} className={cn("absolute -translate-x-1/2 whitespace-nowrap transition-opacity duration-300", (Math.abs(until - h) < 3.4 || Math.abs(from - h) < 3.4) && "opacity-0", (h !== 12 || choice.quiet) && "@max-[480px]:opacity-0")} style={{ left: `${(h / 24) * 100}%` }}>
                {clock(h)}
              </span>
            ))}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}` : ""}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[12px]/[16px] text-muted-foreground">
          {known && (
            <p className="flex items-center gap-x-4">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="moon-pings-strong h-3 w-[2.5px] rounded-full" /> Opened
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="moon-pings-pale h-[7px] w-[2.5px] rounded-full" /> Not opened
              </span>
            </p>
          )}
          <Tabs value={view} onValueChange={(v) => (setView(v as "all" | "day" | "kind"), setNear(null), setReach(null))} className="ms-auto gap-0">
            <TabsList aria-label="How the week is drawn">
              <TabsTab value="all">Together</TabsTab>
              <TabsTab value="day">By day</TabsTab>
              <TabsTab value="kind">By kind</TabsTab>
            </TabsList>
          </Tabs>
        </div>
      </div>

    </section>
  );
}

/* ---- a sample week in a busy team ---- */
const KINDS: NotificationKind[] = [
  { id: "mentions", label: "Someone names you", short: "Names", note: "In a comment, a note or a release" },
  { id: "assigned", label: "Something is yours to do", short: "Yours", note: "Given to you, or due today" },
  { id: "replies", label: "Replies", short: "Replies", note: "To anything you wrote" },
  { id: "follows", label: "Things you follow", short: "Follows", note: "Any change to them at all" },
  { id: "status", label: "Builds and checks", short: "Builds", note: "When one starts, passes or fails" },
  { id: "marks", label: "Marks and thanks", short: "Marks", note: "Someone liked what you said" },
];
const TEXTS: Record<string, string[]> = {
  mentions: ["Ines asked you about the harbour film", "Tomas named you in Release notes", "Noor asked if you agree", "Ines wants a second pair of eyes"],
  assigned: ["The opening page is yours by Friday", "Check the captions, due today", "Tomas gave you the budget"],
  replies: ["Noor answered under your note", "Tomas said yes to Thursday", "Ines answered, with a picture", "Noor has a question back"],
  follows: ["The site plan changed", "Somebody moved Launch to June", "Two lines changed in Prices", "The site plan changed again"],
  status: ["Build 812 started", "Build 812 passed", "Checks passed on main", "Build 813 started", "Nightly checks passed"],
  marks: ["Noor liked your answer", "Tomas said thank you", "Two people liked your note"],
};
const WEEK: NotificationPing[] = (() => {
  let seed = 7;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // how many a day, how many of them at night, and how often they are worth opening
  const often: [string, number, number, number][] = [["mentions", 4, 0.1, 0.92], ["assigned", 2.6, 0.05, 0.86], ["replies", 7, 0.16, 0.3], ["follows", 11, 0.2, 0.1], ["status", 15, 0.38, 0.02], ["marks", 6, 0.3, 0.04]];
  const week = Array.from({ length: 7 }, (_, day) =>
    often.flatMap(([kind, a, late]) =>
      Array.from({ length: Math.round(a * (day > 4 ? 0.3 : 0.75 + chance() * 0.5)) }, () => {
        const night = chance() < late;
        const bell = (chance() + chance()) / 2;
        return { day, kind, minute: Math.round(night ? ((20 + chance() * 11.5) % 24) * 60 : (8 + bell * 12) * 60) };
      }),
    ),
  ).flat();
  return week.map((p, i) => {
    const worth = often.find(([k]) => k === p.kind)![3];
    return { ...p, opened: chance() < (p.minute < 450 ? worth * 0.4 : worth), text: TEXTS[p.kind][i % TEXTS[p.kind].length] };
  });
})();
