"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/registry/moonlit/badge";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { Input } from "@/registry/moonlit/input";
import { Tabs, TabsList, TabsPages, TabsPanel, TabsTab } from "@/registry/moonlit/tabs";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/tabs";

const panels: [value: string, label: string, body: React.ReactNode][] = [
  [
    "overview",
    "Overview",
    <>
      <Stat label="Paid on time" value="11 of 12" />
      <Stat label="Open balance" value="£6,060.00" />
      <Stat label="Average days to pay" value="13" />
    </>,
  ],
  [
    "invoices",
    "Invoices",
    <>
      <Stat label="INV-2041, due 14 Dec" value="£4,800.00" />
      <Stat label="INV-2043, due 22 Dec" value="£1,260.00" />
      <Stat label="INV-2028, paid 28 Nov" value="£2,120.00" />
    </>,
  ],
  [
    "activity",
    "Activity",
    <>
      <Stat label="Reminder sent" value="Yesterday, 09:00" />
      <Stat label="INV-2041 viewed" value="2 Dec, 16:42" />
      <Stat label="Payment received" value="28 Nov" />
    </>,
  ],
  [
    "settings",
    "Settings",
    <>
      <Stat label="Terms" value="Net 14" />
      <Stat label="Currency" value="GBP" />
      <Stat label="Reminders" value="Day 3 and 10" />
    </>,
  ],
];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2.5 last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground tabular-nums">{value}</span>
    </div>
  );
}

const OPEN = [
  ["INV-2041", "Due 14 December", 4800, 0.5],
  ["INV-2043", "Due 22 December", 1260, 0.25],
] as const;
const PAID = [
  ["INV-2028", "Paid 28 November", 2120],
  ["INV-2019", "Paid 31 October", 3645],
  ["INV-2007", "Paid 2 October", 980],
  ["INV-1996", "Paid 4 September", 5410],
] as const;
const pounds = (n: number) => n.toLocaleString("en-GB", { style: "currency", currency: "GBP" });

/** One client, four pages of them. The pages are different heights, and what is typed in one is there on the way back. */
function Client() {
  return (
    <div className="mx-auto w-full max-w-[480px] overflow-hidden rounded-[14px] bg-card pt-5 shadow-(--moon-elevation-sheet)">
      <div className="mb-4 flex items-baseline justify-between gap-3 px-6">
        <h3 className="text-[19px]/[24px] font-medium tracking-[-0.01em]">Northfield Studio</h3>
        <span className="text-[13px]/[18px] text-muted-foreground">Leeds</span>
      </div>
      <Tabs defaultValue="open" className="gap-2">
        <div className="px-6">
          <TabsList aria-label="Northfield Studio" className="max-sm:w-full">
            {["Open", "Paid", "People", "Notes"].map((t) => (
              <TabsTab key={t} value={t.toLowerCase()} className="max-sm:flex-1 max-sm:px-1">
                {t}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        <TabsPages>
          <TabsPanel value="open" className="px-6 pb-4">
            {OPEN.map(([no, when, amount, phase]) => (
              <div key={no} className="flex h-14 items-center gap-4 border-b text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{no}</span>
                  <Badge appearance="plain" phase={phase} size="sm" className="text-muted-foreground">
                    {when}
                  </Badge>
                </span>
                <span className="tabular-nums">{pounds(amount)}</span>
              </div>
            ))}
            <div className="flex items-baseline justify-between pt-3.5 text-sm font-medium">
              They owe you <span className="text-[19px]/[24px] tabular-nums">{pounds(6060)}</span>
            </div>
          </TabsPanel>
          <TabsPanel value="paid" className="px-6 pb-3">
            {PAID.map(([no, when, amount]) => (
              <div key={no} className="flex h-14 items-center gap-4 border-b text-sm last:border-b-0">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{no}</span>
                  <Badge appearance="plain" phase={1} tone="success" size="sm" className="text-muted-foreground">
                    {when}
                  </Badge>
                </span>
                <span className="tabular-nums">{pounds(amount)}</span>
              </div>
            ))}
          </TabsPanel>
          <TabsPanel value="people" className="px-6 pb-4">
            {[
              ["Ines Marlow", "Approves the proofs"],
              ["Tom Okafor", "Pays the invoices"],
            ].map(([name, what]) => (
              <div key={name} className="flex h-14 items-center justify-between gap-4 border-b text-sm last:border-b-0">
                <span className="font-medium">{name}</span>
                <span className="text-muted-foreground">{what}</span>
              </div>
            ))}
          </TabsPanel>
          <TabsPanel value="notes" className="px-6 pt-2 pb-6">
            <Field>
              <FieldLabel>What to remember</FieldLabel>
              <Input defaultValue="Uncoated stock only. Call before noon." />
              <FieldDescription>Change it, go to another page, and come back.</FieldDescription>
            </Field>
          </TabsPanel>
        </TabsPages>
      </Tabs>
    </div>
  );
}

function Underlined() {
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet)">
      <Tabs variant="underline" defaultValue="overview" className="gap-3">
        <TabsList aria-label="Client record">
          {panels.map(([v, label]) => (
            <TabsTab key={v} value={v} disabled={v === "settings"}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {panels.map(([v, , body]) => (
          <TabsPanel key={v} value={v}>
            {body}
          </TabsPanel>
        ))}
      </Tabs>
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "underline" ? <Underlined /> : <Client />);

const tileTabs = ["Week", "Month", "Year"];

/** Tile: the ink block slides to the next tab, inverting the letters it passes. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState("Week");
  useEffect(() => {
    if (!run) return;
    setValue((v) => tileTabs[(tileTabs.indexOf(v) + 1) % tileTabs.length]);
  }, [run]);
  return (
    <Tabs value={value} onValueChange={(v) => setValue(String(v))}>
      <TabsList aria-label="Range">
        {tileTabs.map((t) => (
          <TabsTab key={t} value={t}>
            {t}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}

function Default({ state }: { state: string }) {
  const pill = state !== "underline";
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="mb-4 text-lg font-semibold">Northfield Studio</h3>
      <div className={cn("flex", pill ? "w-fit gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800" : "gap-6 border-b border-gray-200 dark:border-gray-800")}>
        {["Overview", "Invoices", "Activity", "Settings"].map((t, i) => (
          <button
            key={t}
            className={cn(
              "text-sm",
              pill
                ? cn("rounded-md px-3 py-1.5", i === 0 ? "bg-white font-medium shadow-sm dark:bg-gray-700" : "text-gray-500")
                : cn("pb-2", i === 0 ? "border-b-2 border-blue-600 font-medium text-blue-600" : "text-gray-500"),
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">Northfield has paid 11 of 12 invoices on time this year.</p>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
