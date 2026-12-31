"use client";

import NumberFlow from "@number-flow/react";
import { useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, LANE, PlotReading, PlotTable, thin, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./uptime.css";

/*
 * Uptime bars that open a day.
 *
 * One bar a day says that something went wrong. It doesn't say when, or what else went
 * wrong with it. Press a day and it widens, in every service at once, into its 24 hours,
 * while the days on each side draw in to make room: the red bar closes down to the minutes
 * it was really about, and services that failed together line up under one another.
 *
 * Everything is worked out from a list of incidents with a start and an end. Times are UTC.
 */

export type UptimeIncident = {
  /** ISO time it began, such as "2026-12-08T14:05Z". */
  start: string;
  /** ISO time it ended. Leave it out while it is still going on. */
  end?: string;
  /** "down" is red; "slow" is amber. */
  kind: "down" | "slow";
  /** What happened, in a few words. */
  note?: string;
};
export type UptimeService = { id: string; name: string; incidents?: UptimeIncident[] };

export type UptimeProps = Omit<React.ComponentProps<"figure">, "children"> & {
  services: UptimeService[];
  /** The last day shown, as "2026-12-30". Today if left out. */
  end?: string;
  /** How many days. A narrow box shows as many of the latest as fit. */
  days?: number;
  /** Names the figure for assistive technology. */
  label?: string;
  locale?: string;
  /** The day that is open, as "2026-12-08". Controlled. */
  openDay?: string | null;
  defaultOpenDay?: string | null;
  onOpenDayChange?: (day: string | null) => void;
};

const DAY = 1440;
const MS = 60_000;
const BAR = 26;
const ROW = 60;
/** The most of the width an open day takes. */
const SHARE = 0.64;
const OPEN = { type: "spring", stiffness: 150, damping: 24 } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
const lasted = (m: number) => {
  const whole = Math.max(1, Math.round(m));
  const h = Math.floor(whole / 60);
  return h ? `${h} h${whole % 60 ? ` ${whole % 60} min` : ""}` : `${whole} min`;
};
const word = { down: "down", slow: "slow" } as const;

type Trouble = { from: number; to: number; kind: "down" | "slow"; note?: string };

/** A bar with its corners eased, as part of a longer path. */
function box(x: number, w: number, top: number) {
  if (w <= 0) return "";
  const r = Math.min(3, w / 2);
  const f = (v: number) => v.toFixed(2);
  return `M${f(x + r)} ${top}H${f(x + w - r)}q${f(r)} 0 ${f(r)} ${f(r)}V${f(top + BAR - r)}q0 ${f(r)} ${f(-r)} ${f(r)}H${f(x + r)}q${f(-r)} 0 ${f(-r)} ${f(-r)}V${f(top + r)}q0 ${f(-r)} ${f(r)} ${f(-r)}Z`;
}

/**
 * A row of days for each service. Press a day, or Enter on it, to open it in all of them.
 */
export function Uptime({
  services,
  end,
  days: asked = 90,
  label = "Uptime",
  locale = "en-GB",
  openDay,
  defaultOpenDay = null,
  onOpenDayChange,
  className,
  ...props
}: UptimeProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const holds = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.3 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const last = end ?? new Date().toISOString().slice(0, 10);
  const days = w ? Math.max(7, Math.min(asked, Math.floor(w / 5.5))) : asked;
  const first = Date.parse(`${last}T00:00Z`) - (days - 1) * DAY * MS;
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }), [locale]);
  const axisFormat = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }), [locale]);
  const dateOf = (d: number) => new Date(first + d * DAY * MS);
  const isoOf = (d: number) => dateOf(d).toISOString().slice(0, 10);

  /** Something still going on has lasted until now. Known only in the browser, so the server and the first render agree. */
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  /** What went wrong on each day, in minutes from midnight. */
  const rows = useMemo(
    () =>
      services.map((s) => {
        const each: Trouble[][] = Array.from({ length: days }, () => []);
        for (const i of s.incidents ?? []) {
          const a = (Date.parse(i.start) - first) / MS;
          const b = i.end ? (Date.parse(i.end) - first) / MS : Math.max(a + 1, Math.min(days * DAY, ((now ?? Infinity) - first) / MS));
          for (let d = Math.max(0, Math.floor(a / DAY)); d < days && d * DAY < b; d++) each[d]!.push({ from: clamp(a - d * DAY, 0, DAY), to: clamp(b - d * DAY, 0, DAY), kind: i.kind, note: i.note });
        }
        for (const list of each) list.sort((x, y) => (x.kind === y.kind ? x.from - y.from : x.kind === "slow" ? -1 : 1));
        const down = each.map((list) => list.reduce((sum, t) => sum + (t.kind === "down" ? t.to - t.from : 0), 0));
        return { ...s, each, down, up: 1 - down.reduce((x, y) => x + y, 0) / (days * DAY) };
      }),
    [services, days, first, now],
  );

  /* ---- the open day ---- */
  const [own, setOwn] = useState<string | null>(defaultOpenDay);
  const openIso = openDay !== undefined ? openDay : own;
  const openAt = openIso ? Math.round((Date.parse(`${openIso}T00:00Z`) - first) / (DAY * MS)) : -1;
  const open = openAt >= 0 && openAt < days ? openAt : null;
  const show = (d: number | null) => {
    const iso = d === null ? null : isoOf(d);
    if (openDay === undefined) setOwn(iso);
    if (iso !== openIso) onOpenDayChange?.(iso);
  };
  const wide = useGlide(
    useMemo(() => Array.from({ length: days }, (_, d) => (d === open ? 1 : 0)), [days, open]),
    { still, spring: OPEN },
  );
  const opened = clamp(Math.max(...wide), 0, 1);
  const extra = (SHARE * days - 1) / (1 - SHARE);
  const { left, size } = useMemo(() => {
    const weights = wide.map((o) => 1 + extra * Math.max(0, o));
    const unit = w / weights.reduce((x, y) => x + y, 0);
    const left: number[] = [];
    let x = 0;
    for (const k of weights) {
      left.push(x);
      x += k * unit;
    }
    return { left, size: weights.map((k) => k * unit) };
  }, [wide, extra, w]);
  const gap = clamp((w / days) * 0.32, 1, 2.5);

  /* ---- reading ---- */
  const [spot, setSpot] = useState<{ day: number; minute: number | null } | null>(null);
  const byKeys = useRef(false);
  const read = (next: { day: number; minute: number | null } | null, keys = false) => {
    byKeys.current = keys;
    setSpot(next);
  };
  const at = spot && spot.day < days ? spot : { day: open ?? days - 1, minute: null };
  const find = (clientX: number) => {
    const px = clientX - (stage.current?.getBoundingClientRect().left ?? 0);
    let d = 0;
    while (d < days - 1 && px >= left[d + 1]!) d++;
    return { day: d, minute: d === open && opened > 0.9 ? Math.round(clamp((px - left[d]!) / size[d]!, 0, 0.9999) * DAY) : null };
  };
  const wrong = ({ day, minute }: { day: number; minute: number | null }) =>
    rows.flatMap((r) => {
      const list = r.each[day] ?? [];
      const hits = minute === null ? list : list.filter((t) => minute >= t.from - 4 && minute < t.to + 4);
      const worst = hits.find((t) => t.kind === "down") ?? hits[0];
      return worst ? [{ name: r.name, kind: worst.kind, minutes: hits.filter((t) => t.kind === worst.kind).reduce((sum, t) => sum + t.to - t.from, 0), from: worst.from, to: worst.to, note: worst.note }] : [];
    });
  const trouble = wrong(at);
  const readingX = left.length ? left[Math.min(at.day, days - 1)]! + (at.minute === null ? size[Math.min(at.day, days - 1)]! / 2 : (at.minute / DAY) * size[at.day]!) : 0;
  const said = `${dayFormat.format(dateOf(at.day))}${at.minute === null ? "" : `, ${clock(at.minute)}`}: ${trouble.length ? trouble.map((t) => `${t.name} ${word[t.kind]} ${at.minute === null ? lasted(t.minutes) : `${clock(t.from)} to ${clock(t.to)}`}${t.note ? `, ${t.note}` : ""}`).join("; ") : "all fine"}`;

  const press = useRef<{ x: number; moved: boolean } | null>(null);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const page = { PageUp: 1, PageDown: -1 }[e.key];
    const move = (d: number) => {
      const day = clamp(d, 0, days - 1);
      if (open !== null) show(day);
      read({ day, minute: open === null ? null : (at.minute ?? 720) }, true);
    };
    if (step && open !== null) {
      // along the hours, and on into the next day at midnight
      const to = (spot?.minute ?? (step > 0 ? -15 : DAY)) + step * 15;
      if (to < 0 || to >= DAY) {
        const day = open + step;
        if (day >= 0 && day < days) {
          show(day);
          read({ day, minute: to < 0 ? DAY - 15 : 0 }, true);
        }
      } else read({ day: open, minute: to }, true);
    } else if (step) move(spot ? at.day + step : at.day);
    else if (page) move(at.day + page * (open === null ? 7 : 1));
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(days - 1);
    else if (e.key === "Enter" || e.key === " ") {
      show(open === at.day ? null : at.day);
      read({ day: at.day, minute: null }, true);
    } else if (e.key === "Escape" && (open !== null || spot)) {
      if (open !== null) show(null);
      read(open !== null ? { day: at.day, minute: null } : null, true);
    } else return;
    e.preventDefault();
  };

  const height = services.length * ROW - 14;
  const top = (r: number) => r * ROW + 20;
  const openX = open === null ? 0 : left[open]!;
  const openW = open === null ? 0 : size[open]!;
  /** What went wrong lately: each line opens its day. There are as many as the worst day needs, so nothing moves when one opens. */
  const lately = useMemo(() => {
    const all = rows.flatMap((r) =>
      r.each.flatMap((list, day) => {
        const worst = list.at(-1);
        return worst ? [{ day, name: r.name, kind: worst.kind, minutes: list.filter((t) => t.kind === worst.kind).reduce((sum, t) => sum + t.to - t.from, 0) }] : [];
      }),
    );
    const most = Math.max(0, ...Array.from({ length: days }, (_, d) => all.filter((t) => t.day === d).length));
    return { lines: clamp(most, 1, 4), list: all.sort((a, b) => b.day - a.day).slice(0, clamp(most, 1, 4)) };
  }, [rows, days]);
  const openTrouble = open === null ? [] : wrong({ day: open, minute: null });
  const labels = thin(Array.from({ length: days }, (_, d) => d).filter((d) => (days - 1 - d) % 15 === 0), w, 64);
  const table = useMemo(
    () => services.flatMap((s) => (s.incidents ?? []).map((i) => [s.name, word[i.kind], `${dayFormat.format(new Date(i.start))} ${i.start.slice(11, 16)}`, i.end ? `${dayFormat.format(new Date(i.end))} ${i.end.slice(11, 16)}` : "still going on", i.note ?? ""])),
    [services, dayFormat],
  );

  return (
    <figure ref={holds} data-slot="moon-uptime" data-seen={seen || undefined} className={cn("moon-plot moon-uptime m-0 grid min-w-0", className)} aria-label={label} {...props}>
      <div
        ref={stage}
        className="moon-plot-stage moon-uptime-stage"
        style={{ paddingTop: LANE }}
        dir="ltr"
        role="slider"
        tabIndex={0}
        aria-label={`${label}, ${days} days. Arrow keys read, Enter ${open === null ? "opens the day" : "closes it"}.`}
        aria-valuemin={1}
        aria-valuemax={days}
        aria-valuenow={at.day + 1}
        aria-valuetext={said}
        onKeyDown={onKeyDown}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && !spot && read({ day: open ?? days - 1, minute: null }, true)}
        onBlur={() => read(null)}
        onPointerDown={(e) => {
          press.current = { x: e.clientX, moved: false };
          read(find(e.clientX));
        }}
        onPointerMove={(e) => {
          if (press.current && Math.abs(e.clientX - press.current.x) > 8) press.current.moved = true;
          if (e.pointerType === "mouse" || e.buttons) read(find(e.clientX));
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && read(null)}
        onPointerCancel={() => read(null)}
        onPointerLeave={(e) => e.pointerType === "mouse" && read(null)}
        onClick={(e) => {
          const moved = press.current?.moved;
          press.current = null;
          if (moved) return;
          const { day } = find(e.clientX);
          show(day === open ? null : day);
          read(e.detail ? { day, minute: null } : null);
        }}
      >
        <div className="relative" style={{ height: height + 6 }}>
          {rows.map((r, i) => {
            const share = open === null ? r.up : 1 - (r.down[open] ?? 0) / DAY;
            return (
              <div key={r.id} aria-hidden className="moon-uptime-name" style={{ transform: `translateY(${i * ROW}px)` }}>
                <span className="truncate">{r.name}</span>
                <NumberFlow value={share} format={{ style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }} locales={locale} animated={!still} className="moon-uptime-share" data-full={share > 0.99995 || undefined} />
              </div>
            );
          })}
          {w > 0 && (
            <svg className="moon-uptime-bars" width={w} height={height + 6} aria-hidden focusable="false">
              {rows.map((r, i) => {
                let fine = "";
                const bad: { d: string; kind: "down" | "slow"; k: string }[] = [];
                for (let d = 0; d < days; d++) {
                  const air = Math.min(gap, size[d]! * 0.34);
                  const x = left[d]! + air / 2;
                  const span = size[d]! - air;
                  const list = r.each[d]!;
                  const o = clamp(wide[d]!, 0, 1);
                  if (!list.length || o > 0) fine += box(x, span, top(i));
                  // closed, trouble fills its day; open, it closes down to the minutes it lasted
                  list.forEach((t, k) => {
                    if (!o && k < list.length - 1) return;
                    const a = mix(0, t.from / DAY, o);
                    const b = mix(1, t.to / DAY, o);
                    bad.push({ d: box(x + a * span, Math.max(o * 3, (b - a) * span), top(i)), kind: t.kind, k: `${d}-${k}` });
                  });
                }
                return (
                  <g key={r.id} className="moon-uptime-row" style={{ "--i": i } as React.CSSProperties}>
                    <path className="moon-uptime-fine" d={fine} />
                    {bad.map((b) => (
                      <path key={b.k} className="moon-uptime-bad" data-kind={b.kind} d={b.d} />
                    ))}
                  </g>
                );
              })}
              {open !== null && [6, 12, 18].map((hr) => <line key={hr} className="moon-uptime-hour" x1={openX + (openW * hr) / 24} x2={openX + (openW * hr) / 24} y1={20} y2={height} style={{ opacity: opened }} />)}
            </svg>
          )}
          <i aria-hidden className="moon-uptime-rule" data-shown={spot ? "" : undefined} style={{ transform: `translateX(${Math.round(readingX)}px)`, top: -6, height: height + 6 }} />
        </div>
        {w > 0 && (
          <PlotReading x={readingX} width={w} reading={!!spot} instant={still || byKeys.current}>
            <span>
              {dayFormat.format(dateOf(at.day))}
              {at.minute !== null && <strong className="ms-1.5">{clock(at.minute)}</strong>}
            </span>
            {trouble.length ? (
              trouble.slice(0, w < 420 ? 1 : 2).map((t) => (
                <span key={t.name} className="inline-flex items-center gap-1.5">
                  <i className="moon-uptime-dot" data-kind={t.kind} />
                  <strong>{t.name}</strong> {word[t.kind]} {at.minute === null ? lasted(t.minutes) : ""}
                </span>
              ))
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <i className="moon-uptime-dot" />
                All fine
              </span>
            )}
          </PlotReading>
        )}
        <div aria-hidden className="relative h-6">
          {labels.map((d) => {
            const x = left[d]! + size[d]! / 2;
            return (
              <span key={d} className="moon-plot-axis" style={{ transform: `translateX(${Math.round(x)}px) translateX(${x < 22 ? "0%" : x > w - 22 ? "-100%" : "-50%"})`, opacity: clamp(1 - opened * 2, 0, 1) }}>
                {axisFormat.format(dateOf(d))}
              </span>
            );
          })}
          {open !== null &&
            [0, 6, 12, 18, 24].map((hr) => {
              const x = openX + (openW * hr) / 24;
              return (
                <span key={hr} className="moon-plot-axis" style={{ transform: `translateX(${Math.round(x)}px) translateX(${hr === 0 && x < 16 ? "0%" : hr === 24 && x > w - 16 ? "-100%" : "-50%"})`, opacity: clamp(opened * 2 - 1, 0, 1) }}>
                  {String(hr % 24).padStart(2, "0")}:00
                </span>
              );
            })}
        </div>
      </div>
      <div className="moon-uptime-foot" style={{ minHeight: lately.lines * 24 }}>
        {open === null ? (
          lately.list.length ? (
            <ul key="lately">
              {lately.list.map((t) => (
                <li key={`${t.day}${t.name}`}>
                  <button type="button" className="moon-uptime-late" onClick={() => show(t.day)}>
                    <i aria-hidden className="moon-uptime-dot" data-kind={t.kind} />
                    <span className="moon-uptime-when">{axisFormat.format(dateOf(t.day))}</span>
                    <b>{t.name}</b> {word[t.kind]} for {lasted(t.minutes)}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p key="fine">Nothing has gone wrong in {days} days.</p>
          )
        ) : (
          <div key={openIso}>
            {openTrouble.length ? (
              <ul>
                {openTrouble.map((t) => (
                  <li key={t.name}>
                    <i aria-hidden className="moon-uptime-dot" data-kind={t.kind} />
                    <b>{t.name}</b> {word[t.kind]} {clock(t.from)} to {clock(t.to)}
                    {t.note && <span className="moon-uptime-note">{t.note}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Nothing went wrong on {dayFormat.format(dateOf(open))}.</p>
            )}
            <button type="button" className="moon-uptime-close moon-target" onClick={() => show(null)}>
              Close the day
            </button>
          </div>
        )}
      </div>
      <PlotTable caption={`${label}: what went wrong`} head={["Service", "What", "From", "To", "Note"]} rows={table} />
    </figure>
  );
}
