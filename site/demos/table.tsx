"use client";

import { useEffect, useState } from "react";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/registry/moonlit/data-table";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/table";

type Invoice = {
  id: string;
  client: string;
  issued: string;
  status: "Paid" | "Due" | "Overdue" | "Draft";
  amount: number;
};

const invoices: Invoice[] = [
  { id: "INV-2041", client: "Northfield Studio", issued: "2026-11-30", status: "Due", amount: 4800 },
  { id: "INV-2040", client: "Ferrow & Co.", issued: "2026-11-28", status: "Paid", amount: 12650 },
  { id: "INV-2039", client: "Halden Press", issued: "2026-11-21", status: "Overdue", amount: 2340.5 },
  { id: "INV-2038", client: "Marlow Type Foundry", issued: "2026-11-14", status: "Paid", amount: 860 },
  { id: "INV-2037", client: "Okra Kitchen", issued: "2026-11-09", status: "Paid", amount: 7425 },
  { id: "INV-2036", client: "Atlas Survey", issued: "2026-10-30", status: "Overdue", amount: 1975 },
  { id: "INV-2044", client: "Juniper Health", issued: "2026-12-11", status: "Draft", amount: 5300 },
];

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const statusRank = { Overdue: 0, Due: 1, Draft: 2, Paid: 3 };

const total = invoices.reduce((s, i) => s + i.amount, 0);
const outstanding = invoices.filter((i) => i.status === "Due" || i.status === "Overdue").reduce((s, i) => s + i.amount, 0);

const columns: DataTableColumn<Invoice>[] = [
  {
    key: "id",
    header: "Invoice",
    cell: (r) => (
      <span className="flex flex-col">
        <span className="font-medium whitespace-nowrap text-foreground">{r.id}</span>
        <span className={cn("text-[12px] leading-4 sm:hidden", r.status === "Overdue" ? "text-destructive" : "text-muted-foreground")}>{r.status}</span>
      </span>
    ),
    total: <span className="whitespace-nowrap">Total</span>,
  },
  {
    key: "client",
    header: "Client",
    cell: (r) => <span className="text-foreground">{r.client}</span>,
    className: "max-sm:hidden",
  },
  {
    key: "issued",
    header: "Issued",
    value: (r) => r.issued,
    firstDirection: "descending",
    cell: (r) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{day.format(new Date(r.issued))}</span>,
  },
  {
    key: "status",
    header: "Status",
    value: (r) => statusRank[r.status],
    cell: (r) => (
      <span className={cn("text-[13px]/[18px]", r.status === "Overdue" ? "text-destructive" : "text-muted-foreground")}>{r.status}</span>
    ),
    className: "max-sm:hidden",
  },
  {
    key: "amount",
    header: "Amount",
    numeric: true,
    cell: (r) => <span className="text-foreground">{money.format(r.amount)}</span>,
    total: <span className="text-foreground">{money.format(total)}</span>,
  },
];

function Proof() {
  return (
    <div className="mx-auto w-full max-w-[640px] rounded-[14px] bg-card px-4 pt-5 pb-2 shadow-(--moon-elevation-sheet) sm:px-6">
      <DataTable
        columns={columns}
        rows={invoices}
        rowKey={(r) => r.id}
        defaultSort={{ column: "issued", direction: "descending" }}
        captionClassName="pb-4"
        caption={
          <span className="flex items-end justify-between gap-4">
            <span className="flex flex-col gap-1">
              <span className="text-sm font-medium text-foreground">Receivables</span>
              <span className="text-[13px]/[18px] text-muted-foreground">Invoices, autumn 2026</span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="text-[13px]/[18px] text-muted-foreground">Outstanding</span>
              <span className="tabular-nums text-sm font-medium text-foreground">{money.format(outstanding)}</span>
            </span>
          </span>
        }
      />
    </div>
  );
}

const tileRows = [
  { id: "a", client: "Ferrow", amount: 12650 },
  { id: "b", client: "Northfield", amount: 4180 },
  { id: "c", client: "Halden", amount: 2340 },
  { id: "d", client: "Okra", amount: 7425 },
];
const tileColumns: DataTableColumn<(typeof tileRows)[number]>[] = [
  { key: "client", header: "Client" },
  { key: "amount", header: "Amount", numeric: true, cell: (r) => `$${r.amount.toLocaleString("en-US")}` },
];
const tileSorts: DataTableSort[] = [
  { column: "amount", direction: "descending" },
  { column: "client", direction: "ascending" },
  { column: "amount", direction: "ascending" },
  { column: "client", direction: "descending" },
];

/** Tile: the next sort is applied; the chevron glides or turns and the rows slide into order. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI((n) => (n + 1) % tileSorts.length);
  }, [run]);
  return (
    <DataTable
      columns={tileColumns}
      rows={tileRows}
      rowKey={(r) => r.id}
      sort={tileSorts[i]}
      caption="Invoices"
      captionHidden
      className="w-[220px] [&_td]:h-[27px] [&_th]:h-8 [&_td]:text-[13px]/[18px]"
    />
  );
}

function Default() {
  const [sort, setSort] = useState<{ key: keyof Invoice; asc: boolean }>({ key: "issued", asc: false });
  const rows = [...invoices].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    return (x < y ? -1 : x > y ? 1 : 0) * (sort.asc ? 1 : -1);
  });
  const head = (key: keyof Invoice, label: string) => (
    <th className="px-3 py-2 text-left font-medium">
      <button onClick={() => setSort({ key, asc: sort.key === key ? !sort.asc : true })}>
        {label} {sort.key === key ? (sort.asc ? "↑" : "↓") : ""}
      </button>
    </th>
  );
  return (
    <div className="mx-auto w-full max-w-[640px] overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm text-gray-700 dark:text-gray-300">
        <thead className="bg-gray-50 dark:bg-gray-900">
          <tr>
            {head("id", "Invoice")}
            {head("client", "Client")}
            {head("issued", "Issued")}
            {head("status", "Status")}
            {head("amount", "Amount")}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900">
              <td className="px-3 py-2">{r.id}</td>
              <td className="px-3 py-2">{r.client}</td>
              <td className="px-3 py-2">{r.issued}</td>
              <td className="px-3 py-2">
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">{r.status}</span>
              </td>
              <td className="px-3 py-2">${r.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
