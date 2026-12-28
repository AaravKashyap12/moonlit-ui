"use client";

import { addDays, addMonths, differenceInCalendarDays, format, startOfMonth } from "date-fns";
import { enGB } from "date-fns/locale";
import { useEffect, useId, useState } from "react";
import { Calendar, DatePicker, DateRangePicker, type DateRange } from "@/registry/moonlit/date-picker";
import type { Demo } from "./types";
import { part } from "@/site/parts/date";

const today = new Date(2026, 11, 15);

function Schedule() {
  const id = useId();
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 18));
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Winter catalogue, issue 12</p>
      <div className="mt-5 flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          Publish on
        </label>
        <DatePicker
          id={id}
          locale={enGB}
          value={date}
          onValueChange={setDate}
          disabledDays={{ before: today }}
          hint={date ? `Goes out ${format(date, "EEEE")} at 9:00 in your time zone.` : "Pick a day, or type one."}
        />
      </div>
    </div>
  );
}

function Booking() {
  const [range, setRange] = useState<DateRange | undefined>({ from: new Date(2027, 0, 11), to: new Date(2027, 0, 15) });
  const days = range?.from && range.to ? differenceInCalendarDays(range.to, range.from) + 1 : 0;
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Daylight studio, north room</p>
      <div className="mt-5 flex flex-col gap-1.5">
        <span id="booking-label" className="text-sm font-medium text-foreground">
          Dates
        </span>
        <DateRangePicker
          aria-labelledby="booking-label"
          locale={enGB}
          value={range}
          onValueChange={setRange}
          disabledDays={{ before: today }}
          hint={days ? `${days} ${days === 1 ? "day" : "days"}, £${(days * 290).toLocaleString("en-GB")}` : "Choose a start and an end."}
        />
      </div>
    </div>
  );
}

function Sheet() {
  const [range, setRange] = useState<DateRange | undefined>({ from: new Date(2027, 0, 6), to: new Date(2027, 0, 14) });
  return (
    <div className="mx-auto w-fit rounded-[14px] bg-card shadow-(--moon-elevation-sheet)">
      <Calendar
        mode="range"
        resetOnSelect
        locale={enGB}
        selected={range}
        onSelect={setRange}
        defaultMonth={new Date(2027, 0, 1)}
        footer={
          range?.from && range.to
            ? `${format(range.from, "d MMM")} to ${format(range.to, "d MMM")}, ${differenceInCalendarDays(range.to, range.from) + 1} days`
            : range?.from
              ? "Now choose the end date"
              : "Choose the start date"
        }
      />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "range") return <Booking />;
  if (state === "calendar") return <Sheet />;
  return <Schedule />;
}

/** Tile: the leaf turns to the next month and the rule is drawn through that month's range. */
function Tile({ run }: { run: number }) {
  const base = startOfMonth(new Date(2027, 0, 1));
  const [n, setN] = useState(0);
  useEffect(() => {
    if (run) setN((v) => v + 1);
  }, [run]);
  const month = addMonths(base, n % 12);
  const from = addDays(month, 7 + (n % 3) * 2);
  return (
    <div inert className="pointer-events-none select-none">
      <Calendar size="sm" mode="range" month={month} selected={{ from, to: addDays(from, 4) }} />
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col gap-2">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{state === "range" ? "Dates" : "Publish on"}</label>
      <div className="flex gap-2">
        <input type="date" defaultValue="2027-01-11" className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
        {state === "range" && (
          <input type="date" defaultValue="2027-01-15" className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
        )}
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
