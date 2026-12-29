"use client";

import { useEffect, useState } from "react";
import { Badge, Moon, type BadgeProps } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/badge";

/** An invoice's life, a phase at a time. */
const STEPS: { word: string; phase: number; tone?: BadgeProps["tone"]; next: string }[] = [
  { word: "Draft", phase: 0, next: "Send it" },
  { word: "Sent", phase: 0.25, next: "They open it" },
  { word: "Viewed", phase: 0.5, next: "They pay half" },
  { word: "Part paid", phase: 0.75, next: "They pay the rest" },
  { word: "Paid", phase: 1, tone: "success", next: "Start again" },
];

/** What is on the press this week: every kind of moon, doing its job. */
const JOBS: { what: string; who: string; badge: React.ReactNode }[] = [
  { what: "Letterhead, 2,000 sheets", who: "Orrery Press", badge: <Badge appearance="plain" busy>Printing</Badge> },
  { what: "Specimen booklet", who: "Marlow Type Foundry", badge: <Badge appearance="plain" mark="hold" tone="warning">On hold</Badge> },
  { what: "Menu cards", who: "Okra Kitchen", badge: <Badge appearance="plain" mark="late" tone="destructive">Overdue</Badge> },
  { what: "Site boards", who: "Quay Architects", badge: <Badge appearance="plain" mark="void" className="text-muted-foreground">Cancelled</Badge> },
  { what: "Colour licence", who: "Ends in 9 days", badge: <Badge appearance="plain" phase={1.75}>Running out</Badge> },
];

function Status() {
  const [at, setAt] = useState(1);
  const step = STEPS[at];
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-[14px] bg-card text-card-foreground shadow-(--moon-elevation-sheet)">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <span className="min-w-0">
            <span className="block truncate text-[19px]/[24px] font-medium tracking-[-0.01em]">Winter catalogue</span>
            <span className="mt-1 block text-[13px]/[18px] text-muted-foreground tabular-nums">Northfield Studio, INV-2041</span>
          </span>
          <Badge phase={step.phase} tone={step.tone}>
            {step.word}
          </Badge>
        </div>
        <Button size="sm" variant="secondary" className="mt-4" onClick={() => setAt((at + 1) % STEPS.length)}>
          {step.next}
        </Button>
        <p role="status" className="sr-only">{`INV-2041: ${step.word}`}</p>
      </div>
      <ul className="border-t px-5 py-1">
        {JOBS.map((job) => (
          <li key={job.what} className="flex h-12 items-center gap-4 border-b text-sm last:border-b-0">
            <span className="min-w-0 flex-1 truncate font-medium">{job.what}</span>
            <span className="min-w-0 flex-1 truncate text-[13px]/[18px] text-muted-foreground max-sm:hidden">{job.who}</span>
            <span className="w-[102px]">{job.badge}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The whole set, as a printer's specimen would show it. */
const MONTH: [string, Omit<BadgeProps, "children">][] = [
  ["New", { phase: 0 }],
  ["Crescent", { phase: 0.25 }],
  ["Half", { phase: 0.5 }],
  ["Gibbous", { phase: 0.75 }],
  ["Full", { phase: 1 }],
  ["Waning", { phase: 1.25 }],
  ["Half gone", { phase: 1.5 }],
  ["Nearly out", { phase: 1.75 }],
  ["Busy", { busy: true }],
  ["Late", { mark: "late" }],
  ["On hold", { mark: "hold" }],
  ["Void", { mark: "void" }],
];

function Moons() {
  return (
    <ul className="mx-auto grid w-full max-w-[520px] grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4">
      {MONTH.map(([name, moon]) => (
        <li key={name} className="flex flex-col items-center gap-3">
          <Moon {...moon} className="size-9" />
          <span className="text-[13px]/[18px] text-muted-foreground">{name}</span>
        </li>
      ))}
    </ul>
  );
}

const TONES = [
  ["neutral", "Draft", { phase: 0 }],
  ["success", "Approved", { phase: 1 }],
  ["warning", "Due soon", { phase: 1.75 }],
  ["destructive", "Overdue", { mark: "late" }],
] as const;

function Tones() {
  return (
    <div className="mx-auto grid w-fit grid-cols-3 gap-x-5 gap-y-4 sm:grid-cols-4 sm:gap-x-9">
      {TONES.map(([tone, word, moon]) =>
        (["plain", "soft", "outline", "solid"] as const).map((appearance) => (
          <Badge key={tone + appearance} tone={tone} appearance={appearance} {...moon} className={cn("max-sm:nth-[4n]:hidden")}>
            {word}
          </Badge>
        )),
      )}
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "tones" ? <Tones /> : state === "moons" ? <Moons /> : <Status />);

/** Tile: one invoice goes from draft to paid, and its moon with it. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(4);
  useEffect(() => {
    if (!run) return;
    setAt(0);
    const t = [1, 2, 3, 4].map((i) => window.setTimeout(() => setAt(i), i * 560));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const step = STEPS[at];
  return (
    <div className="flex w-[216px] items-center justify-between rounded-[12px] bg-card px-4 py-3.5 shadow-(--moon-elevation-sheet)">
      <span className="text-[13px]/[18px] font-medium tabular-nums">INV-2041</span>
      <Badge phase={step.phase} tone={step.tone}>
        {step.word}
      </Badge>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
