import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "table",
  name: "Data table",
  kind: "Component",
  purpose: "Sorts and scans a collection of records, with figures that line up and a total.",
  behaviour:
    "One chevron glides to the sorted header and turns over for the direction; the rows slide into their new order together, so you can follow a value.",
  file: "registry/moonlit/data-table.tsx",
  deps: [],
  states: [{ id: "invoices", label: "Invoices" }],
  checklist: [
    "A real <table> with a caption, scoped headers and aria-sort on the sorted column",
    "Headers are buttons: Enter or Space sorts, a second press reverses",
    "The sort is announced politely",
    "Tabular figures, right-aligned numbers, totals under a double rule",
    "Hover lights the row and the column under the pointer, only on devices that hover",
    "A sort that interrupts a moving row continues from where it is; rows never jump",
    "Scrolls sideways inside its frame on narrow screens",
    "Reduced motion: rows land at once, the chevron moves without travel",
  ],
  keys: [
    ["Tab", "Move between sortable headers"],
    ["Enter / Space", "Sort by that column; again to reverse"],
  ],
  props: [
    ["columns", "DataTableColumn<T>[]", "key, header, numeric, value, cell, total, firstDirection"],
    ["rows", "T[]", "The records"],
    ["rowKey", "(row: T) => string", "Stable id, so a row can be followed"],
    ["caption", "ReactNode", "The table's name; captionHidden keeps it for screen readers"],
    ["sort / defaultSort", "{ column, direction } | null", "Controlled or initial sort"],
    ["onSortChange", "(sort) => void", "Called on every header press"],
  ],
  motion: [
    ["Rows", "FLIP translateY on each cell · 520 ms cubic-bezier(.2,.8,.12,1), most of it in the first 150; the row travelling furthest passes over the rest, and a new row fades in over 220 ms; when rows come or go, the ones that stay settle 8 px into place in 340 ms"],
    ["Sort chevron", "translate and 180° turn, on the rows' spring"],
    ["Header press", "scale 0.975 on pointerdown · 120 ms; release 260 ms"],
    ["Crosshair", "row tint and one column band fade in 280 ms and out 440 ms; the band glides column to column in 280 ms · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: [
    "Give every row a stable rowKey; the slide is what lets people follow a record.",
    "Mark number columns numeric so they right-align and use tabular figures.",
    "Use a table for comparing records; use the timeline when order in time is the point.",
  ],
  usage: {
    imports: `import { DataTable, type DataTableColumn } from "@/components/moonlit/data-table";`,
    code: `type Invoice = { id: string; client: string; amount: number };

const columns: DataTableColumn<Invoice>[] = [
  { key: "id", header: "Invoice" },
  { key: "client", header: "Client" },
  { key: "amount", header: "Amount", numeric: true, cell: (r) => \`$\${r.amount.toFixed(2)}\` },
];

function Invoices({ invoices }: { invoices: Invoice[] }) {
  return <DataTable caption="Invoices" columns={columns} rows={invoices} rowKey={(r) => r.id} />;
}`,
  },
};
