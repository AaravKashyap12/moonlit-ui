"use client";

import type { Format } from "@number-flow/react";
import { ChevronDown, ClipboardCopy, CornerUpRight, Download } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { DataTable, type DataTableColumn } from "./data-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { EmptyState } from "./empty-state";
import { LineChart } from "./line-chart";
import { Stat } from "./stat";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./dashboard.css";

/*
 * A dashboard with one cursor.
 *
 * Point at a day on the chart and the whole page goes back to it: the date at the top, every figure, what sold,
 * where people came from and what happened that day. Press to stay there; leave, and it is today again. So a dip
 * in the line is not a mystery to be chased through four other screens. The page tells you what was going on.
 */

export type DashboardMeasure = { key: string; label: string; format?: Format; /** Lower is better: a fall reads as good. */ invert?: boolean };
export type DashboardDay = {
  /** An ISO date, such as 2026-12-17. */
  date: string;
  /** One number for each measure. */
  figures: Record<string, number>;
  /** What sold that day, by name. */
  items: Record<string, { count: number; value: number }>;
  /** Where people came from that day, by name. */
  sources: Record<string, number>;
  /** What happened that day. Each day with a note gets a mark under the chart. */
  notes?: { at?: string; text: string }[];
};

export type DashboardProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Every day you have, oldest first. The last one is “today”. Seven more than the range lets each day be set against the week before. */
  days?: DashboardDay[];
  measures?: DashboardMeasure[];
  name?: string;
  itemsTitle?: string;
  sourcesTitle?: string;
  locale?: string;
  currency?: string;
  /** The ranges offered, in days. */
  ranges?: number[];
  /** Told which day the page is on, and null when it is today again. */
  onDayChange?: (day: DashboardDay | null) => void;
};

const WEEK = 7;
const MEASURES: DashboardMeasure[] = [
  { key: "takings", label: "Takings", format: { style: "currency", currency: "GBP", maximumFractionDigits: 0 } },
  { key: "orders", label: "Orders" },
  { key: "visits", label: "Visits" },
  { key: "returns", label: "Returns", invert: true },
];

/** Figures, a chart, what sold, where from and what happened, all for the one day you point at. */
export function Dashboard({ days = SAMPLE, measures = MEASURES, name = "Small Hours", itemsTitle = "What sold", sourcesTitle = "Where people came from", locale = "en-GB", currency = "GBP", ranges = [30, 90], onDayChange, className, ...props }: DashboardProps) {
  const [range, setRange] = useState(ranges[0]);
  const [measure, setMeasure] = useState(measures[0].key);
  /** The day under the pointer, and the day that was pressed, both as places in `days`. */
  const [near, setNear] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const touch = useRef(false);
  const reduced = useReducedMotion();

  const words = useMemo(() => {
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o });
    const [long, mid, short] = [f({ weekday: "long", day: "numeric", month: "long" }), f({ weekday: "short", day: "numeric", month: "short" }), f({ day: "numeric", month: "short" })];
    const on = (g: Intl.DateTimeFormat) => (iso: string) => g.format(new Date(`${iso}T00:00:00Z`));
    return { long: on(long), mid: on(mid), short: on(short), money: new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }), count: new Intl.NumberFormat(locale) };
  }, [locale, currency]);

  const last = days.length - 1;
  const from = Math.max(0, days.length - range);
  const at = near ?? held ?? last;
  const day = days[at];
  /*
   * Under a moving hand everything changes at once, so it can be read on the way. Only a single step rolls, and the
   * rows wait until the hand has come to rest before they take their new places.
   */
  const [rest, setRest] = useState(at);
  useEffect(() => {
    const t = setTimeout(() => setRest(at), 130);
    return () => clearTimeout(t);
  }, [at]);
  const step = useRef({ at, when: 0, quick: false });
  if (step.current.at !== at) {
    const when = typeof performance === "undefined" ? 0 : performance.now();
    step.current = { at, when, quick: when - step.current.when < 300 };
  }
  const roll = !reduced && !step.current.quick;
  const before = days[at - WEEK];
  const shown = measures.find((m) => m.key === measure) ?? measures[0];

  const data = useMemo(
    () =>
      days.slice(from).map((d, i) => ({
        key: d.date,
        label: words.mid(d.date),
        axisLabel: (last - from - i) % (range > 45 ? 14 : 7) === 0 ? words.short(d.date) : undefined,
        values: { now: d.figures[shown.key] },
      })),
    [days, from, last, range, shown.key, words],
  );

  if (!day)
    return (
      <section data-slot="moon-dashboard" className={cn("moon-tray", className)} {...props}>
        <div className="moon-panel grid min-h-[420px] place-items-center px-4">
          <EmptyState reason="empty" title="No days yet" description="The first one appears here at midnight." />
        </div>
      </section>
    );

  const go = (i: number | null) => {
    setHeld(i === last ? null : i);
    setNear(null);
    onDayChange?.(i === null || i === last ? null : days[i]);
  };
  const ago = last - at;
  const change = (m: DashboardMeasure) => {
    const was = before?.figures[m.key];
    return was ? day.figures[m.key] / was - 1 : undefined;
  };

  const items = Object.entries(day.items).map(([label, v]) => ({ label, ...v }));
  const most = Math.max(1, ...items.map((i) => i.value));
  const columns: DataTableColumn<(typeof items)[number]>[] = [
    { key: "label", header: "Product", total: "All" },
    { key: "share", header: <span className="sr-only">Share</span>, label: "Share", sortable: false, className: "w-[34%] hidden @[460px]:table-cell", cell: (r) => <Bar share={r.value / most} />, total: "" },
    { key: "count", header: "Sold", numeric: true, value: (r) => (days[rest] ?? day).items[r.label]?.count ?? 0, cell: (r) => words.count.format(r.count), total: (rows) => words.count.format(rows.reduce((n, r) => n + r.count, 0)) },
    { key: "value", header: "Takings", numeric: true, value: (r) => (days[rest] ?? day).items[r.label]?.value ?? 0, cell: (r) => words.money.format(r.value), total: (rows) => words.money.format(rows.reduce((n, r) => n + r.value, 0)) },
  ];
  const sources = Object.entries(day.sources);
  const visits = sources.reduce((n, [, v]) => n + v, 0) || 1;
  const noted = days.flatMap((d, i) => (i < from ? [] : (d.notes ?? []).map((n) => ({ i, text: n.text })))).reverse();

  const text = () => [words.long(day.date), ...measures.map((m) => `${m.label}: ${new Intl.NumberFormat(locale, m.format as Intl.NumberFormatOptions).format(day.figures[m.key])}`), ...items.map((i) => `${i.label}: ${i.count}`)].join("\n");
  const save = () => {
    const rows = [["date", ...measures.map((m) => m.key)], ...days.slice(from).map((d) => [d.date, ...measures.map((m) => d.figures[m.key])])];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `${name.toLowerCase().replace(/\W+/g, "-")}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section data-slot="moon-dashboard" aria-label={`${name} dashboard`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-2.5 px-3 pt-2 pb-2.5">
        <div className="flex min-w-0 flex-1 basis-[300px] items-end gap-3">
          <div className="min-w-0">
            <p className="text-[12px]/[16px] text-muted-foreground">{name}</p>
            <h2 className="mt-0.5 text-[18px]/[24px] font-[580] tracking-[-0.02em] tabular-nums">{words.long(day.date)}</h2>
          </div>
          <Button variant="brand" size="sm" register={false} aria-label="Back to today" disabled={!ago} onClick={() => go(null)} className={cn("ms-auto -mb-0.5 h-7 transition-opacity duration-(--moon-tempo-hover) @[620px]:ms-0 [&>span]:px-2.5 [&>span]:text-[12.5px]", !ago && "pointer-events-none opacity-0 [&>span]:opacity-0!")}>
            <CornerUpRight className="size-3.5!" />
            <span className="@max-[420px]:hidden">Back to today</span>
            <span aria-hidden className="@[420px]:hidden">Today</span>
          </Button>
        </div>
        <Tabs className="gap-0" value={String(range)} onValueChange={(v) => (setRange(Number(v)), go(null))}>
          <TabsList aria-label="How far back">
            {ranges.map((r) => (
              <TabsTab key={r} value={String(r)} className="h-[26px] px-2.5 text-[12.5px]">
                {r} days
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="secondary" size="sm" register={false} className="ms-auto" />}>
            Export
            <ChevronDown className="size-3.5!" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem done="Copied" onClick={() => navigator.clipboard.writeText(text())}>
              <ClipboardCopy />
              Copy this day
            </DropdownMenuItem>
            <DropdownMenuItem onClick={save}>
              <Download />
              Save {range} days as CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="moon-panel overflow-clip">
        <div className="grid grid-cols-2 border-b @[760px]:grid-cols-4">
          {measures.map((m, i) => (
            <div key={m.key} className={cn("relative px-4 pt-3 pb-3.5 @[760px]:border-s @[760px]:first:border-s-0", i % 2 && "border-s", i > 1 && "border-t @[760px]:border-t-0", m.key !== shown.key && "hover:bg-foreground/[0.02]")}>
              <Stat label={m.label} value={day.figures[m.key]} format={m.format} locale={locale} change={change(m)} period="on the week before" invert={m.invert} animated={roll} className="[&_.moon-stat-change]:mt-0.5 [&_.moon-stat-change]:text-[12px] [&_.moon-stat-label]:text-[12.5px] [&_.moon-stat-period]:hidden @[980px]:[&_.moon-stat-period]:inline [&_.moon-stat-value]:mt-1 [&_.moon-stat-value]:text-[24px] [&_.moon-stat-value]:leading-[30px] [&_.moon-stat-value]:font-[560]" />
              <button type="button" aria-label={`Show ${m.label.toLowerCase()} on the chart`} aria-pressed={m.key === shown.key} onClick={() => setMeasure(m.key)} className="absolute inset-0 outline-none focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ring" />
              <span aria-hidden className={cn("absolute inset-x-0 -bottom-px h-[2px] origin-left bg-(--moon-brand) transition-[scale] duration-(--moon-tempo-swap) ease-(--moon-ease-quiet)", m.key !== shown.key && "scale-x-0")} />
            </div>
          ))}
        </div>
        <div
          className="px-4 pt-2.5 pb-2"
          onPointerDownCapture={(e) => (touch.current = e.pointerType !== "mouse")}
          // a finger has nowhere to hover, so where it lets go is where the page stays
          onPointerUpCapture={() => touch.current && near !== null && go(near)}
          onClick={(e) => !touch.current && near !== null && (e.target as Element).closest("[role='slider']") && go(held === near ? null : near)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && near !== null) go(near);
            if (e.key === "Escape") go(null);
          }}
        >
          <LineChart
            label={`${shown.label} a day`}
            data={data}
            series={[{ key: "now", label: shown.label }]}
            format={shown.format}
            locale={locale}
            height={208}
            active={near !== null ? near - from : held !== null && held >= from ? held - from : null}
            onActiveChange={(i) => setNear(i === null ? null : from + i)}
            className="moon-dashboard-chart"
          />
          <div className="moon-dashboard-notes" role="group" aria-label="Days with something noted">
            {days.slice(from).map((d, i) => {
              const [note] = d.notes ?? [];
              const along = i / Math.max(1, data.length - 1);
              return note ? (
                <button key={d.date} type="button" className="moon-dashboard-note moon-target" data-on={from + i === at ? "" : undefined} style={{ "--at": along } as React.CSSProperties} aria-label={`${words.mid(d.date)}: ${note.text}`} onClick={() => go(from + i)}>
                  <span aria-hidden>{note.text}</span>
                </button>
              ) : null;
            })}
          </div>
        </div>
      </div>

      <div className="mt-[5px] grid gap-[5px] @[860px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="moon-panel @container px-4 pt-3 pb-1">
          <h3 className="mb-1 font-[560]">{itemsTitle}</h3>
          <DataTable caption={itemsTitle} captionHidden columns={columns} rows={items} rowKey={(r) => r.label} defaultSort={{ column: "value", direction: "descending" }} className="[&_td]:h-[38px] [&_td]:text-[13px]" />
        </div>
        <div className="grid content-start gap-[5px] @[600px]:grid-cols-2 @[860px]:grid-cols-1 @[860px]:grid-rows-[auto_1fr]">
          <div className="moon-panel px-4 pt-3 pb-4">
            <h3 className="font-[560]">{sourcesTitle}</h3>
            <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5">
              {sources.map(([label, n]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <Bar share={n / visits} />
                  <dd className="text-end tabular-nums">{Math.round((n / visits) * 100)}%</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="moon-panel px-4 pt-3 pb-2.5">
            <h3 className="font-[560]">What happened</h3>
            {noted.length ? (
              <ul className="-mx-2 mt-1.5">
                {noted.map(({ i, text }) => (
                  <li key={`${i}-${text}`}>
                    <button type="button" aria-current={i === at ? "date" : undefined} onClick={() => go(i)} className={cn("flex w-full items-baseline gap-3 rounded-[8px] px-2 py-1.5 text-start outline-none hover:bg-foreground/[0.028] focus-visible:outline-2 focus-visible:outline-ring", i === at && "bg-(--moon-brand-soft)!")}>
                      <span className={cn("w-11 shrink-0 text-[12px] tabular-nums", i === at ? "text-(--moon-brand-text)" : "text-(--moon-subtle-foreground)")}>{words.short(days[i].date)}</span>
                      <span className="text-pretty">{text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">Nothing noted in these {range} days.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const Bar = ({ share }: { share: number }) => (
  <span aria-hidden className="moon-dashboard-bar">
    <span style={{ "--share": Math.max(0, Math.min(1, share)).toFixed(4) } as React.CSSProperties} />
  </span>
);

/* ---- a sample shop: it sells lamps, and things happen to it ---- */
const LAMPS: [string, number, number][] = [
  ["Reading lamp", 64, 9],
  ["Bedside lamp", 48, 8],
  ["Clip light", 22, 13],
  ["Warm bulb", 7, 30],
  ["Beeswax candle", 12, 17],
  ["Dimmer", 31, 4],
];
/** Days before today: what happened, how it moved the day, and which lamp it was about. */
const EVENTS: { ago: number; at: string; text: string; lift: number; tail?: number; lamp?: number; times?: number; from?: string }[] = [
  { ago: 3, at: "17:00", text: "Last day to order for Christmas", lift: 1.75, tail: 0.6 },
  { ago: 9, at: "10:12", text: "Reading lamp back in stock", lift: 1.3, tail: 1.15, lamp: 0, times: 3.4 },
  { ago: 14, at: "11:40", text: "The shop was down for 50 minutes", lift: 0.45 },
  { ago: 20, at: "08:30", text: "Newsletter sent to 2,310 people", lift: 1.55, tail: 1.2, from: "Newsletter", lamp: 4, times: 2.4 },
  { ago: 26, at: "07:00", text: "A Sunday paper named the clip light in its gift guide", lift: 1.9, tail: 1.35, lamp: 2, times: 3.6, from: "Links" },
  { ago: 41, at: "09:00", text: "Free delivery over £40 began", lift: 1.25, tail: 1.1 },
  { ago: 55, at: "08:30", text: "Newsletter sent to 1,980 people", lift: 1.45, tail: 1.1, from: "Newsletter" },
  { ago: 72, at: "14:20", text: "New photographs on every page", lift: 1.12, tail: 1.05 },
];
const SAMPLE: DashboardDay[] = (() => {
  let seed = 11;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const week = [1.12, 0.86, 0.9, 0.94, 1, 1.06, 1.18];
  const today = Date.UTC(2026, 11, 17);
  return Array.from({ length: 97 }, (_, i) => {
    const ago = 96 - i;
    const date = new Date(today - ago * 86400000);
    const on = EVENTS.find((e) => e.ago === ago);
    const after = EVENTS.find((e) => e.ago === ago + 1);
    const pace = week[date.getUTCDay()] * (0.62 + (i / 96) * 0.5) * (0.92 + chance() * 0.16) * (on?.lift ?? 1) * (after?.tail ?? 1);
    const items = Object.fromEntries(
      LAMPS.map(([label, price, usual], k) => {
        const gone = k === 0 && ago > 9 && ago < 17;
        const count = gone ? 0 : Math.round(usual * pace * (0.72 + chance() * 0.56) * (on?.lamp === k ? (on.times ?? 1) : after?.lamp === k ? 1.7 : 1));
        return [label, { count, value: count * price }];
      }),
    );
    const sold = Object.values(items);
    const takings = sold.reduce((n, s) => n + s.value, 0);
    const orders = Math.round(sold.reduce((n, s) => n + s.count, 0) / 1.7);
    const visits = Math.round(orders * (24 + chance() * 7) * (on && on.lift < 1 ? 1.5 : 1));
    const pull = { Search: 0.44 + chance() * 0.06, Links: 0.2 + chance() * 0.05, Newsletter: 0.08 + chance() * 0.03, "Came straight here": 0.22 + chance() * 0.05 } as Record<string, number>;
    if (on?.from) pull[on.from] *= 4.5;
    const all = Object.values(pull).reduce((a, b) => a + b, 0);
    return {
      date: date.toISOString().slice(0, 10),
      figures: { takings, orders, visits, returns: Math.round(orders * (0.03 + chance() * 0.035)) },
      items,
      sources: Object.fromEntries(Object.entries(pull).map(([k, v]) => [k, Math.round((v / all) * visits)])),
      notes: on ? [{ at: on.at, text: on.text }] : undefined,
    };
  });
})();
