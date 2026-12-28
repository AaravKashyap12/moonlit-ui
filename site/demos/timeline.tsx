"use client";

import { useEffect, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { Timeline, type TimelineEvent } from "@/registry/moonlit/timeline";
import type { Demo } from "./types";
import { part } from "@/site/parts/timeline";

/** The invoice's own week: day 14 is 30 November. */
const at = (day: number, h: number, m: number) => Date.UTC(2026, 10, day + 16, h, m);
const START = at(14, 15, 20);

const reminder: TimelineEvent = {
  id: "reminder",
  at: at(15, 9, 0),
  title: "Payment reminder to Northfield Studio",
  meta: "Sends if INV-2041 is still unpaid",
  status: "Scheduled",
};

const history: TimelineEvent[] = [
  { id: "viewed", at: at(14, 14, 52), actor: "Northfield Studio", title: "viewed INV-2041", meta: "2 pages, 4 minutes", status: "Viewed" },
  { id: "sent", at: at(14, 11, 5), actor: "You", title: "sent INV-2041", meta: "To accounts@northfield.studio", status: "Sent" },
  { id: "approved", at: at(14, 10, 40), actor: "Mira Okafor", title: "approved the draft", status: "Approved" },
  { id: "drafted", at: at(13, 16, 18), actor: "You", title: "created INV-2041 from quote Q-118", meta: "£4,800.00, due 14 Dec", status: "Drafted" },
  { id: "accepted", at: at(13, 9, 12), actor: "Northfield Studio", title: "accepted quote Q-118", status: "Accepted" },
  { id: "quoted", at: at(12, 15, 30), actor: "You", title: "sent quote Q-118", meta: "Brand refresh, phase two", status: "Sent" },
];

/** What "Add event" appends next. Paying also swaps the reminder for the payout. */
const script: { gap: number; event: Omit<TimelineEvent, "id" | "at">; upcoming?: TimelineEvent }[] = [
  {
    gap: 6,
    event: { actor: "Northfield Studio", title: "paid INV-2041", meta: "£4,800.00 by card ending 4242", status: "Paid" },
    upcoming: { id: "payout", at: at(16, 9, 0), title: "Payout to Ferrow business account", meta: "£4,732.80 after fees", status: "Scheduled" },
  },
  { gap: 1, event: { title: "Receipt emailed to Northfield Studio", status: "Sent" } },
  { gap: 9, event: { actor: "Mira Okafor", title: "closed INV-2041", meta: "Marked reconciled in Ledger", status: "Closed" } },
];

function Proof() {
  const [step, setStep] = useState(0);
  const [now, setNow] = useState(START);
  const [events, setEvents] = useState<TimelineEvent[]>([reminder, ...history]);
  const done = step >= script.length;

  const add = () => {
    if (done) {
      setStep(0);
      setNow(START);
      setEvents([reminder, ...history]);
      return;
    }
    const next = script[step];
    const t = now + next.gap * 60_000;
    setNow(t);
    setEvents((list) => {
      const kept = next.upcoming ? list.filter((e) => new Date(e.at).getTime() <= t) : list;
      return [...(next.upcoming ? [next.upcoming] : []), { ...next.event, id: `added-${step}`, at: t }, ...kept];
    });
    setStep(step + 1);
  };

  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-medium text-foreground">Activity</span>
          <span className="truncate text-[13px]/[18px] text-muted-foreground">INV-2041, Northfield Studio</span>
        </div>
        <Button size="sm" variant="secondary" onClick={add}>
          {done ? <RotateCcw /> : <Plus />}
          {done ? "Start over" : "Add event"}
        </Button>
      </div>
      <Timeline label="INV-2041 activity" events={events} now={now} maxHeight={340} />
    </div>
  );
}

const tilePool: Omit<TimelineEvent, "id" | "at">[] = [
  { actor: "Northfield", title: "paid", status: "Paid" },
  { title: "Receipt sent", status: "Sent" },
  { actor: "Mira", title: "closed it", status: "Closed" },
  { actor: "Halden", title: "viewed", status: "Viewed" },
];

/** Tile: a new event opens at the top and the spine grows up to meet its dot. */
function Tile({ run }: { run: number }) {
  const base = at(14, 15, 0);
  const [events, setEvents] = useState<TimelineEvent[]>([
    { id: "t-up", at: at(14, 18, 0), title: "Reminder", status: "Scheduled" },
    { id: "t-1", at: at(14, 14, 52), actor: "Northfield", title: "viewed", status: "Viewed" },
    { id: "t-0", at: at(14, 11, 5), actor: "You", title: "sent it", status: "Sent" },
  ]);
  useEffect(() => {
    if (!run) return;
    const e = tilePool[(run - 1) % tilePool.length];
    setEvents((list) => [list[0], { ...e, id: `t-run-${run}`, at: base + run * 60_000 }, ...list.slice(1, 2)]);
    // base is a constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  return (
    <div className="h-[150px] w-[236px] overflow-hidden pt-1 [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">
      <Timeline label="Activity" events={events} now={base + 30 * 60_000} />
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <ul className="space-y-4 border-l-2 border-gray-200 pl-4 dark:border-gray-700">
        {[reminder, ...history].map((e) => (
          <li key={e.id} className="relative">
            <span className="absolute top-1.5 -left-[23px] size-3 rounded-full bg-blue-500" />
            <p className="text-sm text-gray-900 dark:text-gray-100">
              {e.actor} {e.title}
            </p>
            <p className="text-xs text-gray-500">{new Date(e.at).toUTCString()}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
