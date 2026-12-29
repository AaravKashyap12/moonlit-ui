import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "table",
  name: "Data table",
  kind: "Component",
  purpose: "Sorts, selects and adds up a collection of records.",
  behaviour:
    "Tick a few rows and a pen joins them, down the margin, to their sum, the way you’d tot up lines in a ledger. Drag down the boxes to tick a run. Sort, and the rows slide to their new places with their lines still attached.",
  file: "registry/moonlit/data-table.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "select", label: "Select and act" },
    { id: "invoices", label: "To read and sort" },
    { id: "page", label: "With filters, pages and loading" },
  ],
  checklist: [
    "A real <table> with a caption, scoped headers and aria-sort on the sorted column",
    "Headers are buttons: Enter or Space sorts, a second press reverses",
    "The sort is announced politely",
    "Tabular figures, right-aligned numbers, totals under a double rule",
    "Hover lights the row and the column under the pointer, only on devices that hover",
    "A sort that interrupts a moving row continues from where it is; rows never jump",
    "Rows can be ticked one at a time, all in view, or a run of them with Shift or by dragging; the ticks outlast a sort, a filter and a new page",
    "Ticked rows that aren’t on this page are counted, and said to be elsewhere, so nobody acts on rows they’ve forgotten",
    "The bar that acts on ticked rows keeps its place, so nothing moves when the first is ticked",
    "Loading holds the rows’ places, and says so to a screen reader",
    "Scrolls sideways inside its frame on narrow screens",
    "Reduced motion: rows land at once, the chevron moves without travel",
  ],
  keys: [
    ["Tab", "Move between sortable headers"],
    ["Enter / Space", "Sort by that column; again to reverse"],
    ["Space", "On a checkbox: tick the row"],
    ["Shift Space", "Tick every row from the last one ticked"],
  ],
  props: [
    ["columns", "DataTableColumn<T>[]", "key, header, numeric, value, cell, total, firstDirection. total can be a function of the rows it adds up"],
    ["rows", "T[]", "The records"],
    ["rowKey", "(row: T) => string", "Stable id, so a row can be followed"],
    ["caption", "ReactNode", "The table's name; captionHidden keeps it for screen readers"],
    ["sort / defaultSort", "{ column, direction } | null", "Controlled or initial sort"],
    ["onSortChange", "(sort) => void", "Called on every header press"],
    ["selectable", "boolean", "A checkbox on every row, and one in the header"],
    ["selected / defaultSelected", "string[]", "The ticked rows, by rowKey"],
    ["onSelectedChange", "(selected: string[]) => void", "Called when a tick changes"],
    ["rowLabel", "(row: T) => string", "Names a row’s checkbox: “Select INV-2041”"],
    ["actions", "(selected, clear) => ReactNode", "Buttons for the ticked rows, in a bar under the table; disabled while none are"],
    ["loading", "boolean", "Bare rows if there are none yet, or the ones already here, dimmed"],
    ["empty", "ReactNode", "Shown when there are no rows, such as an EmptyState"],
    ["pageSize, page", "number", "Shows a page of the sorted rows; pair it with Pagination"],
  ],
  motion: [
    ["Rows", "FLIP translateY on each cell · 520 ms cubic-bezier(.2,.8,.12,1), most of it in the first 150; the row travelling furthest passes over the rest, and a new row fades in over 220 ms; when rows come or go, the ones that stay settle 8 px into place in 340 ms"],
    ["Sort chevron", "translate and 180° turn, on the rows' spring"],
    ["Ticked row", "a tint in 440 ms; rows next to each other share one shape"],
    ["Pen", "from the box, down the margin, to the total · 620 ms · cubic-bezier(.4,.1,.12,1); lifted off in 220 ms. The total itself changes at once"],
    ["Header press", "scale 0.975 on pointerdown · 120 ms; release 260 ms"],
    ["Crosshair", "row tint and one column band fade in 280 ms and out 440 ms; the band glides column to column in 280 ms · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: [
    "Give every row a stable rowKey; the slide is what lets people follow a record.",
    "Mark number columns numeric so they right-align and use tabular figures.",
    "Sort, filter and page on the server once there are more than a few hundred rows: pass sort and one page of rows.",
    "Give actions a verb each, two or three at most. Ask first, with Confirm dialog, before one that can’t be undone.",
    "In the status column use Badge with appearance=\"plain\", so the names and the numbers are read first.",
    "Say what an action did in a toast or a live region; the ticks clearing isn’t enough.",
    "Use a table for comparing records; use the timeline when order in time is the point.",
  ],
  usage: {
    imports: `import { DataTable, type DataTableColumn } from "@/components/moonlit/data-table";`,
    code: `type Invoice = { id: string; client: string; amount: number };

const columns: DataTableColumn<Invoice>[] = [
  { key: "id", header: "Invoice" },
  { key: "client", header: "Client" },
  {
    key: "amount",
    header: "Amount",
    numeric: true,
    cell: (r) => \`$\${r.amount.toFixed(2)}\`,
    // adds up the ticked rows while any are, and all of them otherwise
    total: (rows) => \`$\${rows.reduce((sum, r) => sum + r.amount, 0).toFixed(2)}\`,
  },
];

function Invoices({ invoices }: { invoices: Invoice[] }) {
  return (
    <DataTable
      caption="Invoices"
      columns={columns}
      rows={invoices}
      rowKey={(r) => r.id}
      selectable
      actions={(ids, clear) => <button onClick={() => remind(ids).then(clear)}>Send reminder</button>}
    />
  );
}

/** Your own call. */
const remind = (ids: string[]) => fetch("/reminders", { method: "POST", body: JSON.stringify(ids) });`,
  },
};
