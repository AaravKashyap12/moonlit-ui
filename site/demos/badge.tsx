"use client";

import { useEffect, useState } from "react";
import { Badge, type BadgeProps } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import type { Demo } from "./types";
import { part } from "@/site/parts/badge";

/** An invoice's life, a phase at a time. */
const STEPS: { word: string; phase: number; tone?: BadgeProps["tone"]; next: string }[] = [
  { word: "Draft", phase: 0, next: "Send invoice" },
  { word: "Sent", phase: 0.25, next: "Mark as viewed" },
  { word: "Viewed", phase: 0.5, next: "Mark as paid" },
  { word: "Paid", phase: 1, tone: "success", next: "Start again" },
];

const OTHERS: { no: string; to: string; badge: React.ReactNode }[] = [
  { no: "INV-2040", to: "Harbour & Lane", badge: <Badge phase={1} tone="success">Paid</Badge> },
  { no: "INV-2039", to: "Okafor Studio", badge: <Badge tone="destructive">Overdue</Badge> },
];

function Status() {
  const [at, setAt] = useState(1);
  const step = STEPS[at];
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card text-card-foreground shadow-(--moon-elevation-sheet)">
      <ul className="px-5 pt-2">
        {[{ no: "INV-2041", to: "Northfield Studio", badge: <Badge phase={step.phase} tone={step.tone}>{step.word}</Badge> }, ...OTHERS].map((row) => (
          <li key={row.no} className="flex h-14 items-center justify-between gap-4 border-b last:border-b-0">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{row.to}</span>
              <span className="block text-[13px]/[18px] text-muted-foreground tabular-nums">{row.no}</span>
            </span>
            {row.badge}
          </li>
        ))}
      </ul>
      <div className="flex justify-end border-t px-5 py-3.5">
        <Button size="sm" variant="secondary" onClick={() => setAt((at + 1) % STEPS.length)}>
          {step.next}
        </Button>
      </div>
      <p role="status" className="sr-only">{`INV-2041: ${step.word}`}</p>
    </div>
  );
}

const TONES = [
  ["neutral", "Archived"],
  ["success", "Approved"],
  ["warning", "Due soon"],
  ["destructive", "Overdue"],
] as const;

function Tones() {
  return (
    <div className="mx-auto grid w-fit grid-cols-3 gap-x-5 gap-y-4 sm:gap-x-9">
      {TONES.map(([tone, word]) =>
        (["soft", "outline", "solid"] as const).map((appearance) => (
          <Badge key={tone + appearance} tone={tone} appearance={appearance}>
            {word}
          </Badge>
        )),
      )}
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "tones" ? <Tones /> : <Status />);

/** Tile: one invoice goes from draft to paid, and its moon with it. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(3);
  useEffect(() => {
    if (!run) return;
    setAt(0);
    const t = [1, 2, 3].map((i) => window.setTimeout(() => setAt(i), i * 640));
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
