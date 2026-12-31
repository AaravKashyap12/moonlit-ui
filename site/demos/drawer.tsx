"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Drawer, DrawerContent, DrawerStage, DrawerTrigger } from "@/registry/moonlit/drawer";
import { Button } from "@/registry/moonlit/button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/drawer";
import "./demos.css";

type Invoice = {
  id: string;
  client: string;
  job: string;
  amount: string;
  issued: string;
  due: string;
  status: "Paid" | "Due" | "Overdue";
  lines: [string, string][];
};

const invoices: Invoice[] = [
  {
    id: "INV-2043",
    client: "Northfield Studio",
    job: "Exhibition posters, B1",
    amount: "£1,260.00",
    issued: "8 Dec",
    due: "22 Dec",
    status: "Due",
    lines: [
      ["Screen print, two colours", "£940.00"],
      ["Paper, Munken Pure 170", "£210.00"],
      ["Tubes and courier", "£110.00"],
    ],
  },
  {
    id: "INV-2039",
    client: "Halden Press",
    job: "Poetry chapbook, risograph",
    amount: "£2,340.50",
    issued: "21 Nov",
    due: "5 Dec",
    status: "Overdue",
    lines: [
      ["Two-colour riso, 900 copies", "£1,720.00"],
      ["Saddle stitch", "£420.50"],
      ["Proof set", "£200.00"],
    ],
  },
  {
    id: "INV-2041",
    client: "Northfield Studio",
    job: "Winter catalogue, 48 pp",
    amount: "£4,800.00",
    issued: "30 Nov",
    due: "14 Dec",
    status: "Due",
    lines: [
      ["Litho print, 400 copies", "£3,200.00"],
      ["Plate 14, retouch and colour", "£640.00"],
      ["Press proofs, run 12", "£960.00"],
    ],
  },
  {
    id: "INV-2038",
    client: "Marlow Type Foundry",
    job: "Letterpress cards",
    amount: "£860.00",
    issued: "14 Nov",
    due: "28 Nov",
    status: "Paid",
    lines: [
      ["Letterpress, one colour", "£610.00"],
      ["Duplexed stock", "£250.00"],
    ],
  },
];

function Status({ status }: { status: Invoice["status"] }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px]/[18px]", status === "Overdue" ? "text-destructive" : status === "Paid" ? "text-muted-foreground" : "text-foreground")}>
      <span aria-hidden className={cn("size-1.5 rounded-full", status === "Overdue" ? "bg-destructive" : status === "Paid" ? "bg-(--moon-subtle-foreground)" : "bg-foreground")} />
      {status}
    </span>
  );
}

function Detail({ inv }: { inv: Invoice }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-[13px]/[18px] text-muted-foreground">Amount</p>
        <p className="mt-1 text-[28px] leading-8 font-semibold tracking-[-0.02em] tabular-nums">{inv.amount}</p>
        <div className="mt-2">
          <Status status={inv.status} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-sm">
        <div>
          <dt className="text-[13px]/[18px] text-muted-foreground">Issued</dt>
          <dd className="mt-0.5 tabular-nums">{inv.issued}</dd>
        </div>
        <div>
          <dt className="text-[13px]/[18px] text-muted-foreground">Due</dt>
          <dd className="mt-0.5 tabular-nums">{inv.due}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[13px]/[18px] text-muted-foreground">Job</dt>
          <dd className="mt-0.5">{inv.job}</dd>
        </div>
      </dl>
      <div className="border-t pt-4">
        <p className="text-sm font-medium text-foreground">Lines</p>
        <ul className="mt-2">
          {inv.lines.map(([what, cost]) => (
            <li key={what} className="flex items-baseline justify-between gap-4 border-b border-dashed py-2 text-sm last:border-0">
              <span className="min-w-0">{what}</span>
              <span className="tabular-nums text-muted-foreground">{cost}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t pt-4">
        <p className="text-sm font-medium text-foreground">Activity</p>
        <ol className="mt-2 flex flex-col gap-2.5 text-sm">
          <li className="flex justify-between gap-4">
            <span>Sent to accounts@{inv.client.toLowerCase().replace(/[^a-z]+/g, "")}.com</span>
            <span className="text-muted-foreground tabular-nums">{inv.issued}</span>
          </li>
          <li className="flex justify-between gap-4">
            <span>Opened by the client</span>
            <span className="text-muted-foreground tabular-nums">{inv.issued}</span>
          </li>
          {inv.status === "Paid" && (
            <li className="flex justify-between gap-4">
              <span>Paid by bank transfer</span>
              <span className="text-muted-foreground tabular-nums">{inv.due}</span>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}

/** Keeps the last chosen record on screen while the sheet slides out. */
function useLast<T>(value: T | null) {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}

function Ledger({ phone }: { phone: boolean }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Invoice | null>(null);
  /** What was done here: paid, or reminded. */
  const [done, setDone] = useState<Record<string, "paid" | "reminded">>({});
  const now = (i: Invoice): Invoice => (done[i.id] === "paid" ? { ...i, status: "Paid" } : i);
  const inv = now(useLast(open ? chosen : null) ?? invoices[0]);
  const owed = invoices.filter((i) => now(i).status !== "Paid").reduce((n, i) => n + Number(i.amount.replace(/[£,]/g, "")), 0);
  const app = (
    <div
      ref={setFrame}
      className={cn(
        "relative mx-auto overflow-clip bg-secondary shadow-(--moon-elevation-sheet)",
        phone ? "h-full rounded-[31px]" : "h-[460px] w-full max-w-[720px] rounded-[16px]",
      )}
    >
      <Drawer open={open} onOpenChange={setOpen} modal="trap-focus">
        <DrawerStage className={cn("absolute inset-0 overflow-clip bg-card", phone ? "rounded-[31px]" : "rounded-[16px]")}>
          <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4 border-b px-6 pb-4", phone ? "pt-12" : "pt-6")}>
            <div>
              <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.015em]">Recent invoices</h3>
            </div>
            {!phone && <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">£{owed.toLocaleString("en-GB", { minimumFractionDigits: 2 })} outstanding</p>}
          </div>
          <ul className="px-2 py-1.5">
            {invoices.map(now).map((i) => (
              <li key={i.id}>
                <DrawerTrigger
                  onClick={() => setChosen(i)}
                  className="demo-ledger-row group flex w-full items-center gap-4 rounded-[10px] px-4 py-3 text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{i.client}</span>
                    <span className="block truncate text-[13px]/[18px] text-muted-foreground">
                      {i.id}, {i.job}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="text-sm tabular-nums text-foreground">{i.amount}</span>
                    <Status status={i.status} />
                  </span>
                </DrawerTrigger>
              </li>
            ))}
          </ul>
        </DrawerStage>
        {frame && (
          <DrawerContent
            container={frame}
            title={inv.client}
            description={`${inv.id}, due ${inv.due}`}
            footer={
              <>
                <Button variant="secondary" size="sm" disabled={inv.status === "Paid" || done[inv.id] === "reminded"} onClick={() => setDone((d) => ({ ...d, [inv.id]: "reminded" }))}>
                  {done[inv.id] === "reminded" ? "Reminder sent" : "Send reminder"}
                </Button>
                <Button size="sm" disabled={inv.status === "Paid"} onClick={() => setDone((d) => ({ ...d, [inv.id]: "paid" }))}>
                  {inv.status === "Paid" ? "Paid" : "Mark as paid"}
                </Button>
              </>
            }
          >
            <Detail inv={inv} />
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
  if (!phone) return app;
  return <div className="mx-auto h-[600px] w-[334px] max-w-full rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">{app}</div>;
}

function Proof({ state }: { state: string }) {
  return <Ledger key={state} phone={state === "phone"} />;
}

const TILE_SHEET = 128;

/** Tile: the open sheet is pulled toward its edge and let go; it springs back with the pull's speed, and the page breathes with it. */
function Tile({ run }: { run: number }) {
  const reduced = useReducedMotion() ?? false;
  const x = useMotionValue(0);
  const p = useTransform(x, (v) => 1 - Math.max(0, v) / (TILE_SHEET + 12));
  // The resting step-back is the same with or without reduced motion; only the pull is skipped.
  const scale = useTransform(p, (v) => 1 - 0.035 * v);
  const dim = useTransform(p, (v) => v);
  const flight = useRef<{ stop: () => void } | null>(null);
  useEffect(() => {
    if (!run || reduced) return;
    flight.current?.stop();
    // The pull: a finger drags the sheet 54 px toward its edge, then lets go at speed.
    flight.current = animate(x, 54, {
      duration: 0.42,
      ease: [0.33, 0, 0.2, 1],
      onComplete: () => {
        flight.current = animate(x, 0, { type: "spring", duration: 0.5, bounce: 0.2, velocity: -380 });
      },
    });
    return () => flight.current?.stop();
  }, [run, reduced, x]);
  return (
    <div className="relative h-[138px] w-[248px] overflow-hidden rounded-[12px] bg-secondary shadow-[inset_0_0_0_1px_var(--border)]">
      <motion.div style={{ scale }} className="absolute inset-0 rounded-[12px] bg-card px-3 pt-3">
        <p className="text-[11px] leading-4 font-medium text-foreground">Invoices</p>
        {invoices.slice(0, 3).map((i, n) => (
          <div key={i.id} className={cn("mt-2 flex items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-[11px]", n === 0 && "bg-accent")}>
            <span className="truncate">{i.client}</span>
            <span className="tabular-nums text-muted-foreground">{i.amount.slice(0, -3)}</span>
          </div>
        ))}
      </motion.div>
      <motion.div style={{ opacity: dim }} className="absolute inset-0 bg-(--moon-scrim)" />
      <motion.div
        style={{ x, width: TILE_SHEET }}
        className="absolute top-1.5 right-1.5 bottom-1.5 rounded-[10px] bg-popover px-3 pt-3 shadow-(--moon-elevation-overlay)"
      >
        <span aria-hidden className="absolute top-1/2 left-1 h-5 w-[2px] -translate-y-1/2 rounded-full bg-(--moon-border-strong)" />
        <p className="text-[11.5px] leading-4 font-semibold">{invoices[0].client}</p>
        <p className="text-[9.5px] text-muted-foreground">{invoices[0].id}</p>
        <p className="mt-2.5 text-[16px] leading-5 font-semibold tabular-nums">{invoices[0].amount.slice(0, -3)}</p>
        <div className="mt-2 flex flex-col gap-1.5">
          <span className="h-[3px] w-[80%] rounded-full bg-(--moon-border-strong)" />
          <span className="h-[3px] w-[64%] rounded-full bg-(--moon-border-strong)" />
          <span className="h-[3px] w-[72%] rounded-full bg-(--moon-border-strong)" />
        </div>
      </motion.div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("relative mx-auto overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950", state === "phone" ? "h-[560px] w-[320px]" : "h-[420px] w-full max-w-[680px]")}>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Invoices</h3>
        <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
          {invoices.map((i) => (
            <li key={i.id}>
              <button onClick={() => setOpen(true)} className="flex w-full justify-between py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-900">
                <span>{i.client}</span>
                <span>{i.amount}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && (
        <>
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-80 max-w-full border-l border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100">Invoice</h4>
              <button onClick={() => setOpen(false)} className="text-gray-500">
                ✕
              </button>
            </div>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Invoice details go here.</p>
          </div>
        </>
      )}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };
