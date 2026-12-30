"use client";

import { useEffect, useState } from "react";
import { EventCalendar, type CalendarAway, type CalendarEvent, type CalendarPerson } from "@/registry/moonlit/event-calendar";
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

const moved = events.map((e) => (e.id === "review" ? { ...e, start: "2027-01-18" } : e));
/** Tile: the one with somebody missing goes to a day that suits, and back. */
function Tile({ run }: { run: number }) {
  const [now, setNow] = useState(events);
  useEffect(() => {
    if (run) setNow(run % 2 ? moved : events);
  }, [run]);
  return (
    <div className="relative h-[196px] w-[272px]">
      <div className="absolute top-0 left-0 w-[630px] origin-top-left scale-[0.432] [&_.moon-events-foot]:hidden!">
        <EventCalendar label="January" people={people} away={away} events={now} month="2027-01" today="2027-01-05" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
