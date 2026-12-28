"use client";

import { useEffect, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Hours, HoursPaper, type HoursMeeting, type HoursPerson } from "@/registry/moonlit/hours";
import type { Demo } from "./types";
import { part } from "@/site/parts/hours";

/** The winter catalogue goes to press, and the four people who sign it off are in four cities. */
const PRESS: HoursPerson[] = [
  { name: "Ines Marlow", zone: "Europe/London" },
  { name: "Ada Okafor", zone: "Africa/Lagos" },
  { name: "Theo Lark", zone: "America/New_York" },
  { name: "Priya Nair", zone: "Asia/Kolkata", place: "Mumbai", from: "12:30", to: "21:30" },
];

/** The same call in March, in the fortnight when New York has changed its clocks and London hasn't. */
const SPRING: HoursPerson[] = [
  { name: "Ines Marlow", zone: "Europe/London" },
  { name: "Theo Lark", zone: "America/New_York" },
  { name: "Ada Okafor", zone: "Africa/Lagos" },
];

/** Three cities with the whole of the world between them. */
const FAR: HoursPerson[] = [
  { name: "Ines Marlow", zone: "Europe/London" },
  { name: "Hana Ito", zone: "Asia/Tokyo" },
  { name: "Wren Castillo", zone: "America/Los_Angeles", place: "San Francisco" },
];

const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

function Call({ title, note, people, date, duration }: { title: string; note: string; people: HoursPerson[]; date: string; duration: number }) {
  const [sent, setSent] = useState<string | null>(null);
  const [meeting, setMeeting] = useState<HoursMeeting | null>(null);
  return (
    <article aria-label={title} className="mx-auto w-full max-w-[704px] rounded-[14px] bg-card px-4 pt-4 pb-5 text-card-foreground shadow-(--moon-elevation-sheet) sm:px-8 sm:pt-6 sm:pb-7">
      <header className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 text-[15px] leading-5 font-medium tracking-[-0.01em]">{title}</p>
        <p className="shrink-0 text-[13px]/[18px] text-muted-foreground">{note}</p>
      </header>
      <Hours
        className="mt-0.5"
        label={title}
        people={people}
        date={date}
        duration={duration}
        onValueChange={(m) => {
          setMeeting(m);
          setSent(null);
        }}
        action={
          <Button variant={sent ? "secondary" : "primary"} onClick={() => setSent(meeting ? time(meeting.start) : "")}>
            {sent === null ? "Send invitation" : sent ? `Sent for ${sent}` : "Sent"}
          </Button>
        }
      />
    </article>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "clocks") return <Call key="clocks" title="Reprint, weekly call" note="1 hour" people={SPRING} date="2027-03-15" duration={60} />;
  if (state === "none") return <Call key="none" title="Ferrow, first look at the film" note="1 hour" people={FAR} date="2027-01-21" duration={60} />;
  return <Call key="common" title="Press check, winter catalogue" note="45 minutes" people={PRESS} date="2026-12-17" duration={45} />;
}

const TILE_PEOPLE = PRESS.slice(0, 4);
const TILE_AT = new Date("2026-12-17T14:30:00Z");

/** Tile: the four strips on their own. Pressed, they are shuffled, and settle until the window comes clean. */
function Tile({ run }: { run: number }) {
  const [shuffle, setShuffle] = useState(0);
  useEffect(() => {
    if (run) setShuffle(run);
  }, [run]);
  return (
    <div className="w-[232px]">
      <HoursPaper people={TILE_PEOPLE} value={TILE_AT} duration={60} shuffle={shuffle} />
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-lg border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900">
      <p className="mb-3 font-semibold text-gray-900 dark:text-gray-100">Find a time</p>
      {[
        ["London", "14:30"],
        ["Lagos", "15:30"],
        ["New York", "09:30"],
        ["Mumbai", "20:00"],
      ].map(([city, t]) => (
        <div key={city} className="flex items-center justify-between border-t border-gray-100 py-2 dark:border-gray-800">
          <span className="text-gray-600 dark:text-gray-400">{city}</span>
          <span className="text-gray-900 tabular-nums dark:text-gray-100">{t}</span>
        </div>
      ))}
      <div className="mt-3 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700">
        <div className="h-full w-3/5 rounded-full bg-gray-900 dark:bg-white" />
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
