"use client";

import { Gift, Mail, Package, Phone, Plane, Split, Truck, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Workflow, type WorkflowField, type WorkflowLink, type WorkflowStep } from "@/registry/moonlit/workflow";
import { cn } from "@/lib/utils";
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

/** Tile: one question and two ways on. The order changes, and it goes the other way. */
function Tile({ run }: { run: number }) {
  const [total, setTotal] = useState(80);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setTotal(30), 250), window.setTimeout(() => setTotal(80), 2300)];
    return () => (t.forEach(clearTimeout), setTotal(80));
  }, [run]);
  const yes = total > 60;
  const slow = "transition-[box-shadow,background-color,color,stroke] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) motion-reduce:transition-none";
  const card = "absolute flex h-10 items-center gap-2 rounded-[11px] bg-card px-3 text-[13px] font-medium [&_svg]:size-4 " + slow;
  const lit = "shadow-[0_0_0_1.5px_var(--moon-brand)]";
  const dull = "text-muted-foreground shadow-[0_0_0_1px_var(--border),var(--moon-elevation-control)]";
  /** From the question to each end. The one that is taken lies on top. */
  const ways = [["M96 104V118Q96 128 86 128H70Q60 128 60 138V150", yes], ["M156 104V118Q156 128 166 128H182Q192 128 192 138V150", !yes]] as const;
  return (
    <div className="relative h-[190px] w-[252px] text-foreground">
      <svg viewBox="0 0 252 190" fill="none" aria-hidden className="absolute inset-0">
        <path d="M126 36V64" className="stroke-(--moon-brand)" strokeWidth="1.500" />
        {[...ways].sort((a, b) => Number(a[1]) - Number(b[1])).map(([d, on]) => <path key={d} d={d} className={cn(slow, on ? "stroke-(--moon-brand)" : "stroke-(--moon-border-strong)")} strokeWidth="1.500" />)}
        {/* the order itself, on its way */}
        <circle key={total} r="3.500" className="fill-(--moon-brand) motion-reduce:hidden"><animateMotion dur="0.9s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.42 0 0.1 1" path={`M126 40V64${(yes ? ways[0] : ways[1])[0].replace("M", "L")}`} /></circle>
      </svg>
      <p className="absolute top-0 left-1/2 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-card px-4 text-[13px] whitespace-nowrap text-muted-foreground shadow-(--moon-elevation-sheet)">
        An order of <span className="font-semibold text-foreground tabular-nums">£{total}</span>
      </p>
      <p className={cn(card, lit, "top-16 left-1/2 -translate-x-1/2 whitespace-nowrap")}><Split aria-hidden className="rotate-180 text-(--moon-brand)" /> Over £60?</p>
      <span className={cn("absolute top-[108px] left-[70px] text-[12px]", yes ? "font-medium text-(--moon-brand-text)" : "text-muted-foreground")}>Yes</span>
      <span className={cn("absolute top-[108px] right-[70px] text-[12px]", yes ? "text-muted-foreground" : "font-medium text-(--moon-brand-text)")}>No</span>
      <p className={cn(card, "top-[150px] left-0 w-[120px]", yes ? lit : dull)}><Gift aria-hidden className={yes ? "text-(--moon-brand)" : undefined} /> Post free</p>
      <p className={cn(card, "top-[150px] right-0 w-[120px]", yes ? dull : lit)}><Truck aria-hidden className={yes ? undefined : "text-(--moon-brand)"} /> £3.50</p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
