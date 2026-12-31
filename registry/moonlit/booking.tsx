"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Slider } from "@base-ui/react/slider";
import { CalendarPlus, Check } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { Calendar } from "./date-picker";
import { Field, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { NumberStepper } from "./number-stepper";
import "./moonlit.css";
import "./block.css";
import "./booking.css";

/*
 * Booking, from door to door.
 *
 * “10:30, half an hour” is what it is to them. To you it is leaving at ten past ten and being home at twenty past
 * eleven, because they run late by the middle of the morning, and they know they do. So each time is drawn as the
 * whole of it: the way there, how late they usually are by then, the visit, and the way home. Say when you have to
 * be back, and the ones that won’t do step aside.
 */

/** 09:30 where the day has twenty-four hours, and 9:30 am where it has twice twelve. */
const hourIn = (locale?: string) => (new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle?.startsWith("h2") ? "2-digit" : "numeric");

export type BookingTime = {
  /** Such as “10:30”. */
  time: string;
  /** How late you usually are by then, in minutes. */
  late?: number;
};
export type BookingProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  title?: string;
  place?: string;
  /** How long it takes once it begins, in minutes. */
  minutes?: number;
  /** The times that are free on a day. */
  times?: (day: Date) => BookingTime[];
  defaultDate?: Date;
  /** The time that is chosen to begin with. Left out, it is the first. */
  defaultTime?: string;
  /** When they are free, such as ["09:00", "13:00"]. They can drag both ends. */
  defaultFree?: [from: string, to: string];
  /** The day it is. */
  now?: Date;
  /** How long it takes to get there. */
  defaultTravel?: number;
  /** The first and last hour that are drawn. */
  hours?: [from: number, to: number];
  /** Where the lateness comes from. */
  lateNote?: string;
  onBook?: (booking: { date: Date; time: string; name: string; email: string }) => unknown;
  locale?: string;
};

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const morning = (d: Date, days = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** Pick a day and a time, seen from your own front door. */
export function Booking({ title = "An eye test", place = "The Eye Room, 4 Sample Street", minutes = 30, times = freeOn, defaultDate = new Date(2027, 0, 14), defaultTime, defaultFree, now = new Date(2027, 0, 12, 9), defaultTravel = 25, hours = [8, 18], lateNote = "the last two hundred visits", onBook, locale = "en-GB", className, ...props }: BookingProps) {
  const box = useRef<HTMLElement>(null);
  const [date, setDate] = useState(morning(defaultDate));
  const [travel, setTravel] = useState(defaultTravel);
  const [free, setFree] = useState<[number, number]>(defaultFree ? [mins(defaultFree[0]), mins(defaultFree[1])] : [hours[0] * 60, hours[1] * 60]);
  const [chosen, setChosen] = useState<string | null>(() => defaultTime ?? times(morning(defaultDate))[0]?.time ?? null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [wrong, setWrong] = useState<{ name?: string; email?: string }>({});
  const [state, setState] = useState<"open" | "busy" | "done">("open");
  const [failed, setFailed] = useState<string | null>(null);

  const [start, end] = [hours[0] * 60, hours[1] * 60];
  const x = (m: number) => Math.max(0, Math.min(1, (m - start) / (end - start)));
  const clock = new Intl.DateTimeFormat(locale, { hour: hourIn(locale), minute: "2-digit" });
  const at = (m: number) => clock.format(new Date(2000, 0, 1, 0, Math.round(m)));
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" });

  const trip = (t: BookingTime) => {
    const [begin, late] = [mins(t.time), t.late ?? 0];
    return { ...t, begin, late, leave: begin - travel, called: begin + late, over: begin + late + minutes, home: begin + late + minutes + travel };
  };
  const fits = (t: ReturnType<typeof trip>) => t.leave >= free[0] && t.home <= free[1];
  const list = times(date).map(trip);
  const good = list.filter(fits);
  const mine = list.find((t) => t.time === chosen) ?? null;
  const tight = free[0] > start || free[1] < end;
  /** The next day that has something, when this one hasn’t. */
  const other = good.length ? null : Array.from({ length: 21 }, (_, i) => morning(date, i + 1)).find((d) => times(d).map(trip).some(fits));

  /** And when no day has, the time here that asks the least of them. */
  const least = (t: ReturnType<typeof trip>) => Math.max(0, free[0] - t.leave) + Math.max(0, t.home - free[1]);
  const nearest = good.length || other ? null : (list.filter((t) => t !== mine).concat(mine ?? []).sort((a, b) => least(a) - least(b))[0] ?? null);

  const go = (d: Date) => {
    setDate(d);
    const all = times(d).map(trip);
    setChosen((c) => (all.some((t) => t.time === c && fits(t)) ? c : (all.find(fits)?.time ?? null)));
  };
  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mine || state !== "open") return;
    const w = { name: name.trim() ? undefined : "Who is coming?", email: /^\S+@\S+\.\S{2,}$/.test(email.trim()) ? undefined : "Write it in full, like name@example.com." };
    setWrong(w);
    const first = w.name ? "name" : w.email ? "email" : null;
    if (first) return box.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    setState("busy");
    setFailed(null);
    try {
      await (onBook ? onBook({ date, time: mine.time, name: name.trim(), email: email.trim() }) : new Promise((r) => setTimeout(r, 800)));
      setState("done");
    } catch (err) {
      setFailed(err instanceof Error && err.message ? err.message : "Somebody has just taken that one. Choose another, and your details will still be here.");
      setState("open");
    }
  };
  /* what goes in your calendar is the whole outing, not only their half hour */
  const stamp = (m: number) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, m);
    const two = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
  };
  const file = mine && `data:text/calendar;charset=utf-8,${encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//moonlit//booking//EN", "BEGIN:VEVENT", `UID:${stamp(mine.begin)}@booking`, `DTSTAMP:${stamp(mine.begin)}`, `DTSTART:${stamp(mine.leave)}`, `DTEND:${stamp(mine.home)}`, `SUMMARY:${title} at ${at(mine.begin)}`, `LOCATION:${place.replace(/,/g, "\\,")}`, `DESCRIPTION:Leave at ${at(mine.leave)}. Home by ${at(mine.home)}.`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"))}`;

  const ticks = Array.from({ length: hours[1] - hours[0] + 1 }, (_, i) => hours[0] + i);
  return (
    <section ref={box} data-slot="moon-booking" aria-label={`Book: ${title}`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[5px] @[860px]:grid-cols-[308px_minmax(0,1fr)]">
        <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-5 @[560px]:pt-5">
          <h2 className="text-[21px]/[27px] font-[580] tracking-[-0.028em]">{title}</h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            {place}. It takes {minutes === 30 ? "half an hour" : `${minutes} minutes`}.
          </p>
          <div className="mt-4 flex min-w-0 justify-center overflow-x-clip">
            <Calendar mode="single" required selected={date} onSelect={(d: Date | undefined) => d && go(morning(d))} defaultMonth={date} today={now} weekStartsOn={1} disabled={[{ before: morning(now) }, (d: Date) => !times(d).length]} />
          </div>
        </div>

        <div className="moon-panel flex min-w-0 flex-col overflow-x-clip px-3 pt-4 pb-3 @[560px]:px-5 @[560px]:pt-5 @[560px]:pb-4">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 px-1">
            <h3 className="text-[16px]/[22px] font-[570] tracking-[-0.016em]">{long.format(date)}</h3>
            <div className="flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span aria-hidden className="min-w-0 text-muted-foreground">
                Minutes to get there
              </span>
              <NumberStepper aria-label="Minutes to get there" inputClassName="w-14" min={0} max={60} step={5} value={travel} onValueChange={(n) => setTravel(n ?? 0)} />
            </div>
          </div>

          <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] @[560px]:grid-cols-[52px_minmax(0,1fr)_64px] @[560px]:gap-x-3">
            <div className="relative mx-[22px] @[560px]:col-start-2 @[560px]:mx-0">
              <Slider.Root value={free} min={start} max={end} step={15} minStepsBetweenValues={4} onValueChange={(v) => setFree(v as [number, number])}>
                <Slider.Control className="touch-pan-y">
                  <Slider.Track className="relative h-[34px]">
                    <span aria-hidden className="absolute inset-x-0 top-[15px] h-px bg-border" />
                    <Slider.Thumb index={0} className="moon-booking-hand" getAriaLabel={() => "Can’t leave before"} getAriaValueText={(_, v) => at(v)}>
                      <span aria-hidden className="moon-booking-tab">
                        {at(free[0])}
                      </span>
                    </Slider.Thumb>
                    <Slider.Thumb index={1} className="moon-booking-hand" getAriaLabel={() => "Have to be back by"} getAriaValueText={(_, v) => at(v)}>
                      <span aria-hidden className="moon-booking-tab">
                        {at(free[1])}
                      </span>
                    </Slider.Thumb>
                  </Slider.Track>
                </Slider.Control>
              </Slider.Root>
            </div>
            <span aria-hidden className="hidden self-center pe-1.5 text-end text-[12px] text-(--moon-subtle-foreground) @[560px]:block">
              Home
            </span>
          </div>

          <div className="relative">
            {/* the hours, and what you can’t do, run behind all of the rows */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 start-[22px] end-[22px] @[560px]:start-[64px] @[560px]:end-[76px]">
              {ticks.map((h) => (
                <span key={h} className="absolute inset-y-0 w-px bg-border/70" style={{ insetInlineStart: `${x(h * 60) * 100}%` }} />
              ))}
              <span className="moon-booking-out" style={{ "--a": 0, "--b": x(free[0]) } as React.CSSProperties} />
              <span className="moon-booking-out" style={{ "--a": x(free[1]), "--b": 1 } as React.CSSProperties} />
            </div>
            <RadioGroup aria-label={`Times on ${long.format(date)}`} value={chosen ?? ""} onValueChange={(v) => setChosen(v as string)} disabled={state !== "open"} className="grid grid-cols-[minmax(0,1fr)]">
              {list.map((t) => {
                const ok = fits(t);
                return (
                  <Radio.Root
                    key={t.time}
                    value={t.time}
                    render={<div />}
                    nativeButton={false}
                    data-no={ok ? undefined : ""}
                    className="moon-booking-row min-h-[50px] grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-[6px] py-1.5 @[560px]:h-9 @[560px]:min-h-0 @[560px]:grid-cols-[46px_minmax(0,1fr)_58px] @[560px]:py-0"
                  >
                    <span className={cn("text-[13.5px] font-[570] tabular-nums", !ok && "text-(--moon-subtle-foreground)")}>
                      {at(t.begin)}
                      <span className="sr-only">{`. Leave at ${at(t.leave)}.${t.late ? ` Usually ${t.late} minutes late.` : ""}${ok ? "" : t.home > free[1] ? " You’d be back too late." : " You’d have to leave too early."} `}</span>
                    </span>
                    <span aria-hidden className="relative order-last col-span-2 mx-4 h-[22px] @[560px]:order-none @[560px]:col-span-1 @[560px]:mx-0">
                      <span className="moon-booking-way" style={{ "--a": x(t.leave), "--b": x(t.begin) } as React.CSSProperties} />
                      <span className="moon-booking-way" data-home="" style={{ "--a": x(t.over), "--b": x(t.home) } as React.CSSProperties} />
                      <span className="moon-booking-late" style={{ "--a": x(t.begin), "--b": x(t.called) } as React.CSSProperties} />
                      <span className="moon-booking-there" style={{ "--a": x(t.called), "--b": x(t.over) } as React.CSSProperties} />
                    </span>
                    <span className="text-end text-[12.5px] text-muted-foreground tabular-nums">
                      <span className="@[560px]:sr-only">Home </span>
                      {at(t.home)}
                    </span>
                  </Radio.Root>
                );
              })}
            </RadioGroup>
            {/* the ends of your day cut across whatever they cut across */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 start-[64px] end-[76px] hidden @[560px]:block">
              <span className="moon-booking-edge" style={{ "--a": x(free[0]) } as React.CSSProperties} />
              <span className="moon-booking-edge" style={{ "--a": x(free[1]) } as React.CSSProperties} />
            </div>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-1 pt-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]/[18px] text-muted-foreground">
              {[
                ["moon-booking-way !static !m-0 w-4 before:hidden", "On your way"],
                ["moon-booking-late !static !m-0 !h-2.5 w-2.5 rounded-[3px]", `How late they usually run, from ${lateNote}`],
                ["moon-booking-there !static !m-0 !h-2.5 w-2.5 !rounded-[3px]", "With them"],
              ].map(([c, t]) => (
                <li key={t} className="flex items-center gap-1.5">
                  <span aria-hidden className={cn("shrink-0", c)} style={{ width: c.includes("w-4") ? 16 : 10 }} />
                  {t}
                </li>
              ))}
            </ul>
            <p role="status" className={cn("basis-full", !good.length && "text-(--moon-warning)")}>
              {!good.length ? (
                <>
                  {other ? `Nothing on ${weekday.format(date)} fits.` : "Nothing fits, on any day soon."}{" "}
                  {(other || nearest) && (
                    <button type="button" className="moon-target relative font-[560] text-(--moon-brand-text) underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => (other ? go(other) : nearest && setChosen(nearest.time))}>
                      {other ? `Go to ${long.format(other)}` : nearest && `The nearest is ${at(nearest.begin)}, home by ${at(nearest.home)}`}
                    </button>
                  )}
                </>
              ) : tight ? (
                `${NUMBERS[good.length] ?? good.length} of these ${good.length === 1 ? "fits" : "fit"}`
              ) : (
                <span className="text-muted-foreground">Drag the ends to when you’re free</span>
              )}
            </p>
          </div>
        </div>

        <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-5 @[860px]:col-span-2">
          <form noValidate onSubmit={book} className="grid grid-cols-[minmax(0,1fr)] items-end gap-x-8 gap-y-4 @[860px]:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
            <div className="self-center" role="status">
              {state === "done" && mine && (
                <p className="moon-arrive mb-1.5 flex items-center gap-1.5 font-[560] text-(--moon-success)">
                  <Check className="size-4" strokeWidth={2.4} aria-hidden /> Booked for {long.format(date)} at {at(mine.begin)}
                </p>
              )}
              <p className="text-[clamp(21px,2.9cqw,28px)] leading-[1.16] font-[580] tracking-[-0.032em] text-balance tabular-nums">{mine ? `Leave at ${at(mine.leave)}, home by ${at(mine.home)}` : "Choose a time"}</p>
              {mine && (
                <p className="mt-1 text-pretty text-muted-foreground">
                  {mine.late ? `They say ${at(mine.begin)}, and will call you in at about ${at(mine.called)}. ` : `They’ll call you in at ${at(mine.begin)}, near enough. `}
                  In all, {spent(mine.home - mine.leave)} of your {mine.begin < 720 ? "morning" : "afternoon"}.
                </p>
              )}
            </div>
            {state === "done" ? (
              <div className="moon-arrive flex flex-wrap items-center gap-2 @[860px]:justify-end">
                {file && (
                  <a href={file} download="visit.ics" className={buttonVariants({ className: "h-auto min-h-10 max-w-full shrink py-2" })}>
                    <CalendarPlus /> Put the whole outing in my calendar
                  </a>
                )}
                <Button type="button" variant="secondary" className="h-10" register={false} onClick={() => setState("open")}>
                  Change it
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 @[560px]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
                <Field invalid={!!wrong.name}>
                  <FieldLabel>Name</FieldLabel>
                  <Input name="name" autoComplete="name" value={name} onChange={(e) => (setName(e.target.value), setWrong((w) => ({ ...w, name: undefined })))} className="h-10" />
                  <FieldError match={!!wrong.name}>{wrong.name}</FieldError>
                </Field>
                <Field invalid={!!wrong.email}>
                  <FieldLabel>Email</FieldLabel>
                  <Input name="email" type="email" autoComplete="email" value={email} onChange={(e) => (setEmail(e.target.value), setWrong((w) => ({ ...w, email: undefined })))} className="h-10" />
                  <FieldError match={!!wrong.email}>{wrong.email}</FieldError>
                </Field>
                <Button type="submit" className="h-10 min-w-[104px] @[560px]:mt-[25px]" loading={state === "busy"} disabled={!mine}>
                  Book {mine ? at(mine.begin) : "it"}
                </Button>
                {failed && (
                  <p role="alert" className="text-(--moon-destructive-text) @[560px]:col-span-3">
                    {failed}
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

/** “An hour and 25 minutes”. */
function spent(m: number) {
  const [h, r] = [Math.floor(m / 60), Math.round(m % 60)];
  const hours = h === 1 ? "an hour" : h === 2 ? "two hours" : h === 3 ? "three hours" : h ? `${h} hours` : "";
  return [hours, r ? `${r} minutes` : ""].filter(Boolean).join(" and ");
}

/* ---- a sample week: later and later until lunch, and then it begins again ---- */
const LATE: Record<string, number> = { "09:00": 0, "09:30": 3, "10:00": 6, "10:30": 10, "11:00": 15, "11:30": 20, "12:00": 26, "14:00": 2, "14:30": 7, "15:00": 12, "15:30": 17, "16:00": 23 };
export function freeOn(day: Date): BookingTime[] {
  if (day.getDay() === 0 || day.getDay() === 6) return [];
  return Object.entries(LATE)
    .filter((_, i) => (i * 5 + day.getDate() * 3) % 7 > 1)
    .map(([time, late]) => ({ time, late }));
}
