"use client";

import { useEffect, useState } from "react";
import { EventCalendar, type CalendarAway, type CalendarEvent, type CalendarPerson } from "@/registry/moonlit/event-calendar";
import { cn } from "@/lib/utils";
import { part } from "@/site/parts/event-calendar";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const people: CalendarPerson[] = [
  { id: "amira", name: "Amira Osei" },
  { id: "tom", name: "Tom Lindqvist" },
  { id: "priya", name: "Priya Nair" },
  { id: "kit", name: "Kit Marlow" },
];
const away: CalendarAway[] = [
  { who: "priya", from: "2027-01-11", to: "2027-01-13" },
  { who: "tom", from: "2027-01-21", to: "2027-01-22", why: "is at his sister's wedding" },
  { who: "kit", from: "2027-01-25" },
];
const events: CalendarEvent[] = [
  { id: "fair", title: "Paper fair", start: "2027-01-14", end: "2027-01-15", who: ["kit"], fixed: true },
  { id: "review", title: "Print review", start: "2027-01-12", time: "14:00", who: ["amira", "tom", "priya"] },
  { id: "stock", title: "Stock count", start: "2027-01-06", end: "2027-01-07", who: ["tom"] },
  { id: "photos", title: "Photographs", start: "2027-01-19", end: "2027-01-20", who: ["priya", "kit"] },
  { id: "lunch", title: "Lunch, all of us", start: "2027-01-29", time: "13:00", who: ["amira", "tom", "priya", "kit"] },
  { id: "launch", title: "New shop opens", start: "2027-01-17", fixed: true },
  { id: "talk", title: "Talk at the library", start: "2027-01-27", time: "18:30", who: ["amira"] },
  { id: "van", title: "Van booked", start: "2027-01-19", time: "09:00", who: ["tom"] },
];

function Proof({ state }: { state: string }) {
  if (state === "empty")
    return (
      <Tray title="Holidays" note="Nobody has asked yet" wide>
        <EventCalendar label="Holidays" defaultEvents={[]} defaultMonth="2027-02" today="2027-02-03" />
      </Tray>
    );
  return (
    <Tray title="The studio" note="Four people, and what they are doing" wide>
      <EventCalendar label="The studio's month" people={people} away={away} defaultEvents={state === "settled" ? events.map((e) => (e.id === "review" ? { ...e, start: "2027-01-18" } : e)) : events} today="2027-01-05" closed={[0]} />
    </Tray>
  );
}

/** Tile: a week and the next. On Tuesday somebody is missing; the review goes to a day that suits everybody, and back. */
function Tile({ run }: { run: number }) {
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setMoved(true), 400), window.setTimeout(() => setMoved(false), 2600)];
    return () => (t.forEach(clearTimeout), setMoved(false));
  }, [run]);
  const bar = "absolute flex h-[22px] items-center gap-1.5 truncate rounded-[6px] px-1.5 text-[11.5px] font-medium whitespace-nowrap";
  return (
    <div className="w-[256px] overflow-clip rounded-[14px] bg-card text-foreground shadow-(--moon-elevation-sheet)">
      <p className="px-3.5 pt-2.5 pb-2 text-[13.5px]/[18px] font-semibold">January 2027</p>
      <div className="relative grid h-[148px] grid-cols-4 grid-rows-2">
        {[["Mon", 11], ["Tue", 12], ["Wed", 13], ["Thu", 14], ["", 18], ["", 19], ["", 20], ["", 21]].map(([day, n], i) => (
          <span key={n} className={cn("border-t px-2 pt-1.5 text-[12px]/[16px] font-medium tabular-nums", i % 4 && "border-s")}>
            {day && <span className="me-1 font-normal text-muted-foreground">{day}</span>}{n}
          </span>
        ))}
        <span className={cn(bar, "top-[34px] left-[131px] w-[122px] bg-foreground/[0.07]")}>Paper fair</span>
        <span
          className={cn(bar, "top-[34px] left-[67px] w-[60px] transition-[translate,width,background-color] duration-[720ms] ease-(--moon-ease-quiet) motion-reduce:transition-none", moved ? "bg-(--moon-brand) text-(--moon-brand-foreground)" : "bg-(--moon-warning-soft) text-(--moon-warning)")}
          style={{ translate: moved ? "-64px 74px" : "0 0" }}
        >
          Review
        </span>
        <span className={cn("absolute top-[58px] left-[68px] text-[11px]/[14px] text-(--moon-warning) transition-opacity duration-500", moved && "opacity-0")}>Priya away</span>
        <span className={cn("absolute top-[132px] left-1 text-[11px]/[14px] text-muted-foreground transition-opacity duration-500", !moved && "opacity-0")}>All there</span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
