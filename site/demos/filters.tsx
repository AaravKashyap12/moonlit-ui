"use client";

import { useEffect, useRef, useState } from "react";
import { DataTable, type DataTableColumn } from "@/registry/moonlit/data-table";
import { FilterBar, type FilterGroup, type FilterValue } from "@/registry/moonlit/filter-bar";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/filters";

type Status = "Paid" | "Due" | "Overdue" | "Draft";
type Invoice = { id: string; client: string; status: Status; month: "Dec" | "Nov" | "Oct"; amount: number };

const invoices: Invoice[] = [
  { id: "INV-2044", client: "Juniper Health", status: "Draft", month: "Dec", amount: 5300 },
  { id: "INV-2043", client: "Northfield Studio", status: "Due", month: "Dec", amount: 1260 },
  { id: "INV-2042", client: "Okra Kitchen", status: "Due", month: "Dec", amount: 980 },
  { id: "INV-2041", client: "Northfield Studio", status: "Due", month: "Nov", amount: 4800 },
  { id: "INV-2040", client: "Ferrow & Co.", status: "Paid", month: "Nov", amount: 12650 },
  { id: "INV-2039", client: "Halden Press", status: "Overdue", month: "Nov", amount: 2340.5 },
  { id: "INV-2038", client: "Marlow Type Foundry", status: "Paid", month: "Nov", amount: 860 },
  { id: "INV-2037", client: "Okra Kitchen", status: "Paid", month: "Nov", amount: 7425 },
  { id: "INV-2036", client: "Atlas Survey", status: "Overdue", month: "Oct", amount: 1975 },
  { id: "INV-2035", client: "Halden Press", status: "Paid", month: "Oct", amount: 3100 },
  { id: "INV-2034", client: "Ferrow & Co.", status: "Overdue", month: "Oct", amount: 640 },
  { id: "INV-2033", client: "Marlow Type Foundry", status: "Paid", month: "Oct", amount: 2210 },
];

const statuses: Status[] = ["Overdue", "Due", "Draft", "Paid"];
const months = [
  ["Dec", "December"],
  ["Nov", "November"],
  ["Oct", "October"],
] as const;
const clients = [...new Set(invoices.map((i) => i.client))].sort();

const filters: FilterGroup[] = [
  { id: "status", label: "Status", options: statuses.map((s) => ({ value: s, label: s, count: invoices.filter((i) => i.status === s).length })) },
  { id: "client", label: "Client", options: clients.map((c) => ({ value: c, label: c, count: invoices.filter((i) => i.client === c).length })) },
  { id: "month", label: "Issued", options: months.map(([v, l]) => ({ value: v, label: l, count: invoices.filter((i) => i.month === v).length })) },
];

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 });

const columns: DataTableColumn<Invoice>[] = [
  {
    key: "id",
    header: "Invoice",
    className: "sm:w-[23%]",
    cell: (r) => (
      <span className="flex flex-col">
        <span className="font-medium whitespace-nowrap text-foreground">{r.id}</span>
        <span className="text-[12px] leading-4 text-muted-foreground sm:hidden">{r.client}</span>
      </span>
    ),
  },
  { key: "client", header: "Client", cell: (r) => <span className="text-foreground">{r.client}</span>, className: "max-sm:hidden sm:w-[35%]" },
  {
    key: "status",
    header: "Status",
    className: "sm:w-[20%]",
    value: (r) => statuses.indexOf(r.status),
    cell: (r) => <span className={cn("whitespace-nowrap", r.status === "Overdue" ? "text-destructive" : "text-muted-foreground")}>{r.status}</span>,
  },
  { key: "amount", header: "Amount", numeric: true, cell: (r) => <span className="whitespace-nowrap">{money.format(r.amount)}</span> },
];

function match(i: Invoice, f: FilterValue, q: string) {
  const text = q.trim().toLowerCase();
  return (
    (!f.status?.length || f.status.includes(i.status)) &&
    (!f.client?.length || f.client.includes(i.client)) &&
    (!f.month?.length || f.month.includes(i.month)) &&
    (!text || i.id.toLowerCase().includes(text) || i.client.toLowerCase().includes(text))
  );
}

function Invoices({ initial, initialQuery = "" }: { initial: FilterValue; initialQuery?: string }) {
  const [f, setF] = useState<FilterValue>(initial);
  const [q, setQ] = useState(initialQuery);
  const rows = invoices.filter((i) => match(i, f, q));
  const list = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const look = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 6);
    const ro = new ResizeObserver(look);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", look, { passive: true });
    look();
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", look);
    };
  }, [rows.length === 0]);
  return (
    <div className="mx-auto w-full max-w-[720px] rounded-[14px] bg-card px-5 pt-5 pb-5 shadow-(--moon-elevation-sheet) sm:px-6">
      <FilterBar
        filters={filters}
        value={f}
        onValueChange={setF}
        query={q}
        onQueryChange={setQ}
        count={rows.length}
        total={invoices.length}
        noun={["invoice", "invoices"]}
        searchLabel="Search invoices"
        placeholder="Invoice or client"
        aria-label="Filter invoices"
      />
      <div ref={list} className={cn("mt-2 h-[330px] overflow-y-auto overscroll-contain", more && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-44px),transparent)]")}>
        {rows.length ? (
          <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} caption="Invoices" captionHidden className="[--table-surface:var(--card)]" />
        ) : (
          <div className="grid h-full place-items-center text-center">
            <p className="text-sm text-muted-foreground">
              No invoices match.
              <br />
              <span className="text-[13px]/[18px]">Remove a filter or change the search.</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "empty" ? (
    <Invoices key="empty" initial={{ status: ["Overdue"], month: ["Dec"] }} />
  ) : (
    <Invoices key="invoices" initial={{ status: ["Overdue", "Due"] }} />
  );
}

/** Tile: a filter is applied; its token sets in and the count rolls down. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = window.setTimeout(() => setOn(true), 640);
    return () => window.clearTimeout(t);
  }, [run]);
  const f: FilterValue = on ? { status: ["Overdue"] } : {};
  const count = invoices.filter((i) => match(i, f, "")).length;
  return (
    <div className="w-[236px] [&_[data-slot=moon-filter-rail]>*:first-child]:hidden [&_[data-slot=moon-filter-foot]>*:last-child_button]:hidden [&_[data-slot=moon-filter-rail]_[role=group]>*:not(:first-child)]:hidden">
      <FilterBar filters={filters} value={f} count={count} total={invoices.length} noun={["invoice", "invoices"]} aria-label="Filter invoices" />
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <div className="flex flex-wrap gap-2">
        <input placeholder="Search..." className="h-9 flex-1 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900" />
        <select className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm dark:border-gray-700 dark:bg-gray-900">
          <option>All statuses</option>
        </select>
        <button type="button" className="h-9 rounded-md bg-blue-600 px-3 text-sm text-white">
          Apply
        </button>
      </div>
      <p className="mt-3 text-sm text-gray-500">Showing 6 results</p>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
