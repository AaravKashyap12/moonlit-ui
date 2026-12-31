"use client";

import { useEffect, useState } from "react";
import { Checkbox, CheckboxItem } from "@/registry/moonlit/checkbox";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/checkbox";

const clients = ["Northfield Studio", "Halden Press", "Orrery Press"];

function Settings() {
  const [remind, setRemind] = useState<string[]>(["Northfield Studio", "Orrery Press"]);
  const all = remind.length === clients.length;
  const some = remind.length > 0 && !all;
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Invoice emails</p>
      <div className="mt-4 flex flex-col gap-3">
        <CheckboxItem defaultChecked>Attach the invoice as a PDF</CheckboxItem>
        <CheckboxItem>Copy me on every send</CheckboxItem>
      </div>
      <div className="mt-5 border-t border-border pt-5">
        <CheckboxItem checked={all} indeterminate={some} onCheckedChange={(v) => setRemind(v ? clients : [])}>
          Send payment reminders
        </CheckboxItem>
        <div className="mt-3 flex flex-col gap-3 pl-[28px]">
          {clients.map((c) => (
            <CheckboxItem
              key={c}
              checked={remind.includes(c)}
              onCheckedChange={(v) => setRemind((r) => (v ? [...r, c] : r.filter((x) => x !== c)))}
              labelClassName="text-muted-foreground"
            >
              {c}
            </CheckboxItem>
          ))}
        </div>
      </div>
    </div>
  );
}

const close = [
  "Reconcile the November bank feed",
  "Chase INV-2039 from Halden Press, now six days overdue",
  "Send Orrery Press their retainer invoice",
  "File the VAT return",
];

function Tasks() {
  const [done, setDone] = useState<string[]>([close[0]]);
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between">
        <p className="text-base font-medium tracking-[-0.01em] text-foreground">Month-end close</p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          {done.length} of {close.length} done
        </p>
      </div>
      <div className="mt-4 flex flex-col gap-3.5">
        {close.map((t) => (
          <CheckboxItem
            key={t}
            variant="task"
            checked={done.includes(t)}
            onCheckedChange={(v) => setDone((d) => (v ? [...d, t] : d.filter((x) => x !== t)))}
          >
            {t}
          </CheckboxItem>
        ))}
      </div>
    </div>
  );
}

function States() {
  const row = "flex items-center gap-2.5 text-sm text-foreground";
  return (
    <div className="mx-auto grid w-fit grid-cols-2 gap-x-10 gap-y-4">
      <label className={row}>
        <Checkbox /> Unchecked
      </label>
      <label className={row}>
        <Checkbox defaultChecked /> Checked
      </label>
      <label className={row}>
        <Checkbox indeterminate /> Some
      </label>
      <label className={row}>
        <Checkbox disabled defaultChecked /> <span className="opacity-45">Disabled</span>
      </label>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "tasks") return <Tasks />;
  if (state === "states") return <States />;
  return <Settings />;
}

/** Tile: the tick is written, then the task is crossed out. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = setTimeout(() => setOn(true), 280);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="flex w-[218px] flex-col gap-3 rounded-[14px] bg-card px-5 py-[18px] shadow-(--moon-elevation-sheet)">
      <CheckboxItem checked={on} tabIndex={-1}>
        Attach the PDF
      </CheckboxItem>
      <CheckboxItem variant="task" checked={on} tabIndex={-1}>
        Chase INV-2039
      </CheckboxItem>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "tasks" ? close : ["Attach the invoice as a PDF", "Copy me on every send", "Send payment reminders"];
  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col gap-3">
      {items.map((t, i) => (
        <label key={t} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="checkbox" defaultChecked={i === 0} className="size-4 rounded border-gray-300 accent-blue-600" />
          <span className={cn(state === "tasks" && i === 0 && "text-gray-400 line-through")}>{t}</span>
        </label>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
