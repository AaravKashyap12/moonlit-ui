"use client";

import { Gift, Mail, Package, Phone, Plane, Truck, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Workflow, type WorkflowField, type WorkflowLink, type WorkflowStep } from "@/registry/moonlit/workflow";
import { part } from "@/site/parts/workflow";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const fields: WorkflowField[] = [
  { id: "total", label: "Order total", kind: "number", min: 0, max: 400, step: 5, format: pounds },
  { id: "where", label: "Going to", kind: "choice", options: ["UK", "Europe", "Further"] },
];
const steps: WorkflowStep[] = [
  { id: "in", label: "Order comes in", kind: "start", note: "From the shop" },
  { id: "big", label: "Over £250?", kind: "choice", test: { field: "total", is: "over", value: 250 } },
  { id: "check", label: "Somebody checks", kind: "do", note: "The same day", icon: <UserCheck /> },
  { id: "home", label: "Going to the UK?", kind: "choice", test: { field: "where", is: "equal", value: "UK" } },
  { id: "gift", label: "Over £60?", kind: "choice", test: { field: "total", is: "over", value: 60 } },
  { id: "air", label: "By air", kind: "end", note: "Five to nine days", icon: <Plane /> },
  { id: "free", label: "Free, with a card", kind: "end", note: "Two days", icon: <Gift /> },
  { id: "post", label: "By post", kind: "end", note: "£3.50, two days", icon: <Truck /> },
];
const links: WorkflowLink[] = [
  { from: "in", to: "big" },
  { from: "big", to: "check", when: "yes" },
  { from: "big", to: "home", when: "no" },
  { from: "check", to: "home" },
  { from: "home", to: "gift", when: "yes" },
  { from: "home", to: "air", when: "no" },
  { from: "gift", to: "free", when: "yes" },
  { from: "gift", to: "post", when: "no" },
];
const messages: { fields: WorkflowField[]; steps: WorkflowStep[]; links: WorkflowLink[] } = {
  fields: [{ id: "hours", label: "Hours without an answer", kind: "number", min: 0, max: 48, step: 1, format: { style: "unit", unit: "hour" } }],
  steps: [
    { id: "in", label: "A message arrives", kind: "start", icon: <Mail /> },
    { id: "day", label: "More than a day?", kind: "choice", test: { field: "hours", is: "over", value: 24 } },
    { id: "wait", label: "Leave it in the pile", kind: "end", icon: <Package /> },
    { id: "ring", label: "Ring them", kind: "do", note: "Whoever is on that week", icon: <Phone /> },
  ],
  links: [
    { from: "in", to: "day" },
    { from: "day", to: "ring", when: "yes" },
    { from: "day", to: "wait", when: "no" },
  ],
};

function Proof({ state }: { state: string }) {
  if (state === "loose")
    return (
      <Tray title="Unanswered messages" note="One step still leads nowhere" wide>
        <Workflow label="What happens to a message" thing="message" fields={messages.fields} defaultSteps={messages.steps} defaultLinks={messages.links} defaultSample={{ hours: 30 }} height={340} />
      </Tray>
    );
  return (
    <Tray title="How an order goes out" note="Change the order and see which way it goes" wide>
      <Workflow label="How an order goes out" thing="order" fields={fields} defaultSteps={steps} defaultLinks={links} defaultSample={state === "abroad" ? { total: 320, where: "Further" } : { total: 80, where: "UK" }} />
    </Tray>
  );
}

const small: WorkflowStep[] = [
  { id: "gift", label: "Over £60?", kind: "choice", test: { field: "total", is: "over", value: 60 } },
  { id: "free", label: "Free, with a card", kind: "end", icon: <Gift /> },
  { id: "post", label: "By post, £3.50", kind: "end", icon: <Truck /> },
];
const smallLinks: WorkflowLink[] = [
  { from: "gift", to: "free", when: "yes" },
  { from: "gift", to: "post", when: "no" },
];
/** Tile: one question and two ways on. The order changes, and it goes the other way. */
function Tile({ run }: { run: number }) {
  const [total, setTotal] = useState(80);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setTotal(30), 250), window.setTimeout(() => setTotal(80), 2300)];
    return () => (t.forEach(clearTimeout), setTotal(80));
  }, [run]);
  return (
    <div className="grid w-[260px] justify-items-center">
      <p className="flex h-8 items-center gap-2 rounded-full bg-card px-3.5 text-[13px] text-muted-foreground shadow-(--moon-elevation-sheet)">
        An order of <span className="font-semibold text-foreground tabular-nums">£{total}</span>
      </p>
      <div className="w-full [&_.moon-workflow-body]:block! [&_.moon-workflow-canvas]:rounded-none! [&_.moon-workflow-canvas]:bg-transparent! [&_.moon-workflow-canvas]:shadow-none! [&_.moon-workflow-tools]:hidden! [&_.moon-workflow-try]:hidden!">
        <Workflow label="An order" fields={[fields[0]!]} steps={small} links={smallLinks} sample={{ total }} height={158} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
