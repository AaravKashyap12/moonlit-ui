"use client";

import { useEffect, useRef, useState } from "react";
import NumberFlow from "@number-flow/react";
import { Badge } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import { DataTable, type DataTableColumn } from "@/registry/moonlit/data-table";
import { EmptyState } from "@/registry/moonlit/empty-state";
import { FilterBar, type FilterValue } from "@/registry/moonlit/filter-bar";
import { Pagination } from "@/registry/moonlit/pagination";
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

function Receivables() {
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

/* ---------- ticking rows, and acting on them ---------- */

const STATUS: Record<Invoice["status"], React.ReactNode> = {
  Draft: <Badge appearance="plain" phase={0}><span data-word>Draft</span></Badge>,
  Due: <Badge appearance="plain" phase={0.5}><span data-word>Due</span></Badge>,
  Paid: (
    <Badge appearance="plain" phase={1} tone="success">
      <span data-word>Paid</span>
    </Badge>
  ),
  Overdue: (
    <Badge appearance="plain" mark="late" tone="destructive">
      <span data-word>Overdue</span>
    </Badge>
  ),
};

/** Pounds in ink, and the sign and the pence a shade quieter, so a column is read by its pounds. */
function Money({ value }: { value: number }) {
  const whole = money.formatToParts(value);
  return (
    <span className="text-foreground">
      {whole.map((p, i) =>
        p.type === "currency" || p.type === "decimal" || p.type === "fraction" ? (
          <span key={i} className="text-muted-foreground">
            {p.value}
          </span>
        ) : (
          p.value
        ),
      )}
    </span>
  );
}
const ROLL = { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
const sum = (rows: Invoice[]) => {
  const value = rows.reduce((s, i) => s + i.amount, 0);
  return (
    <>
      <span className="sr-only">{money.format(value)}</span>
      <NumberFlow aria-hidden value={value} locales="en-GB" format={{ style: "currency", currency: "GBP" }} transformTiming={ROLL} spinTiming={ROLL} className="text-right text-[15px]/[24px] sm:min-w-[104px] sm:text-[17px]/[24px]" />
    </>
  );
};
const working: DataTableColumn<Invoice>[] = [
  { key: "client", header: "Client", cell: (r) => (
      <span className="block py-1.5 sm:py-0">
        <span className="block font-medium text-foreground max-sm:truncate max-[380px]:text-[13.5px] max-[380px]:tracking-[-0.01em]">{r.client}</span>
        <span className="block whitespace-nowrap text-[12px]/[16px] text-muted-foreground tabular-nums sm:hidden">{r.id}</span>
      </span>
    ), className: "max-sm:w-full max-sm:max-w-0 sm:w-[34%]" },
  { key: "id", header: "Invoice", cell: (r) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{r.id}</span>, className: "max-sm:hidden sm:w-[20%]" },
  { key: "status", header: <span className="max-[380px]:sr-only">Status</span>, label: "Status", value: (r) => statusRank[r.status], cell: (r) => <span className="max-sm:[&_[data-word]]:sr-only">{STATUS[r.status]}</span>, className: "sm:w-[19%]" },
  { key: "amount", header: "Amount", numeric: true, cell: (r) => <Money value={r.amount} />, total: sum, className: "sm:w-[27%]" },
];

function Selecting() {
  const [rows, setRows] = useState(invoices);
  const [said, setSaid] = useState("");
  return (
    <div className="mx-auto w-full max-w-[640px] rounded-[14px] bg-card px-4 pt-5 pb-1 shadow-(--moon-elevation-sheet) sm:px-6">
      <DataTable
        columns={working}
        rows={rows}
        rowKey={(r) => r.id}
        rowLabel={(r) => `${r.client}, ${r.id}`}
        captionClassName="pb-5"
        caption={
          <span className="flex flex-col gap-1">
            <span className="text-[19px]/[24px] font-medium tracking-[-0.01em] text-foreground">Receivables</span>
            <span>Invoices, autumn 2026</span>
          </span>
        }
        selectable
        defaultSelected={["INV-2039", "INV-2038", "INV-2036"]}
        actions={(ids, clear) => (
          <>
            <Button size="sm" variant="secondary" onClick={() => setSaid(`Reminded ${ids.length === 1 ? "one client" : `${ids.length} clients`}.`)}>
              Send reminder
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setRows((all) => all.map((r) => (ids.includes(r.id) ? { ...r, status: "Paid" } : r)));
                setSaid(`${ids.length} marked as paid.`);
                clear();
              }}
            >
              Mark as paid
            </Button>
          </>
        )}
      />
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

/* ---------- a whole page of it: filters, pages, loading and nothing found ---------- */

const CLIENTS = ["Northfield Studio", "Ferrow & Co.", "Halden Press", "Marlow Type Foundry", "Okra Kitchen", "Atlas Survey", "Juniper Health", "Harbour & Lane"];
const archive: Invoice[] = Array.from({ length: 32 }, (_, i) => ({
  id: `INV-${2044 - i}`,
  client: CLIENTS[(i * 5 + 3) % CLIENTS.length],
  issued: "2026-11-30",
  status: i < 2 ? "Draft" : i < 7 ? "Due" : i % 9 === 4 ? "Overdue" : "Paid",
  amount: 420 + ((i * 7919) % 97) * 85,
}));
const FILTERS = [{ id: "status", label: "Status", options: (["Draft", "Due", "Overdue", "Paid"] as const).map((v) => ({ value: v, label: v })) }];
const SIZE = 6;

function Everything() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterValue>({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  const found = archive.filter((r) => (!filter.status?.length || filter.status.includes(r.status)) && `${r.client} ${r.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(found.length / SIZE));
  const refresh = () => {
    setLoading(true);
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => setLoading(false), 1800);
  };
  const reset = () => {
    setQuery("");
    setFilter({});
    setPage(1);
  };
  return (
    <div className="mx-auto w-full max-w-[640px] rounded-[14px] bg-card px-4 pt-5 pb-5 shadow-(--moon-elevation-sheet) sm:px-6">
      <FilterBar
        aria-label="Find an invoice"
        filters={FILTERS}
        value={filter}
        onValueChange={(v) => {
          setFilter(v);
          setPage(1);
        }}
        query={query}
        onQueryChange={(q) => {
          setQuery(q);
          setPage(1);
        }}
        count={found.length}
        total={archive.length}
        noun={["invoice", "invoices"]}
        searchLabel="Search invoices"
        placeholder="Client or number"
      />
      {/* the last page has fewer rows; what is under them stays where it is */}
      <div className="min-h-[364px] max-sm:min-h-[392px]">
      <DataTable
        className="mt-3"
        columns={working}
        rows={loading ? [] : found}
        rowKey={(r) => r.id}
        caption="All invoices"
        captionHidden
        onSortChange={() => setPage(1)}
        loading={loading}
        pageSize={SIZE}
        page={Math.min(page, pages)}
        empty={
          <EmptyState
            size="sm"
            reason="no-results"
            title="No invoice matches"
            description="Try another name, or look at them all."
            action={
              <Button size="sm" variant="secondary" onClick={reset}>
                Show all invoices
              </Button>
            }
          />
        }
      />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Button size="sm" variant="secondary" onClick={refresh} aria-disabled={loading || undefined}>
          {loading ? "Fetching…" : "Fetch again"}
        </Button>
        <Pagination aria-label="Invoices, pages" total={pages} page={Math.min(page, pages)} onPageChange={setPage} />
      </div>
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "invoices" ? <Receivables /> : state === "page" ? <Everything /> : <Selecting />);

const tileRows = [
  { id: "a", client: "Ferrow", amount: 12650 },
  { id: "b", client: "Halden", amount: 2340 },
  { id: "c", client: "Okra", amount: 7425 },
];
const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;
const tileColumns: DataTableColumn<(typeof tileRows)[number]>[] = [
  { key: "client", header: "Client", sortable: false },
  { key: "amount", header: "Amount", numeric: true, sortable: false, cell: (r) => pounds(r.amount), total: (rows) => pounds(rows.reduce((s, r) => s + r.amount, 0)) },
];
const tileTicks = [["b", "c"], ["a", "b", "c"], ["a", "c"], ["c"]];

/** Tile: another row is ticked, or let go, and the pen goes with it to the sum. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI((n) => (n + 1) % tileTicks.length);
  }, [run]);
  return (
    <DataTable
      columns={tileColumns}
      rows={tileRows}
      rowKey={(r) => r.id}
      selectable
      selected={tileTicks[i]}
      caption="Invoices"
      captionHidden
      className="w-[224px] [&_td]:h-[28px] [&_td]:text-[13px]/[18px] [&_th]:h-7"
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
