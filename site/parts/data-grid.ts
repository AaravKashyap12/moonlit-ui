import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "data-grid",
  name: "Data grid",
  kind: "Component",
  purpose: "Thousands of rows to sort, choose, resize and change in place.",
  behaviour:
    "The scroll bar is a drawing of the column you sorted by: all of it, with round figures marked where they fall. Pull to where it drops, or to £100. Rows you choose and cells you change leave a mark on it, so they can be found again.",
  file: "registry/moonlit/data-grid.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "orders", label: "Ten thousand orders" },
    { id: "chosen", label: "Some chosen" },
    { id: "days", label: "By date" },
    { id: "few", label: "A handful" },
    { id: "empty", label: "None yet" },
  ],
  checklist: [
    "Only the rows in sight are in the page; ten thousand scroll as smoothly as ten",
    "A row whose sorted figure you change stays where it is until you press Sort again",
    "Figures are never cut off: a column too narrow for them writes them all shorter, £1.2k",
    "Changed cells have a turned corner and say what they were; every change can be undone",
    "A value that will not do stays open, and says why",
    "Copies to a spreadsheet and pastes from one, a block at a time",
    "A block of cells is added up under the grid",
    "The first column stays in sight when it scrolls sideways, if there is room for it",
    "A real grid to a screen reader, with every row counted, not only those drawn",
    "Rows are 44 px under a finger; a second tap opens a cell",
  ],
  keys: [
    ["← ↑ → ↓", "From cell to cell, and up into the headings"],
    ["⌘ or Ctrl, and an arrow", "To the end that way"],
    ["Shift and an arrow", "A block of cells"],
    ["Enter or F2, or just type", "Change a cell. Enter keeps it and goes down, Tab goes across, Escape leaves it"],
    ["Space", "Choose the row; with Shift, every row from the last. On a heading, sort by it"],
    ["Alt and ← →", "Make the column narrower or wider"],
    ["⌘ or Ctrl, and C, V, Z, A", "Copy, paste, undo, everything"],
  ],
  props: [
    ["columns", "DataGridColumn<T>[]", "key, header, type (text, number, date, choice), value, format, options, width, editable, check, render"],
    ["rows, rowKey", "T[], (row) => string", "The records, and a name for each that doesn't change"],
    ["label, noun", "string", "Names the grid, and what its rows are: orders"],
    ["sort / defaultSort / onSortChange", "{ key, desc } | null", "What it is sorted by"],
    ["selected / defaultSelected / onSelectedChange", "string[]", "The rows chosen, by key"],
    ["onEdit", "(edits) => void", "row, key, was and value for each cell changed, undoing included"],
    ["sum", "string", "The column added up for the rows chosen"],
    ["height", "number", "440 if left out"],
    ["selectable, hideStatus", "boolean", "The boxes, and the line under it"],
  ],
  motion: [
    ["The drawing", "one column turns into the next on a spring (k150 c24, about 560 ms), and can be turned back on the way"],
    ["Rows", "do not move: they are being read, and there are thousands"],
    ["The marker", "1:1 with the scroll"],
  ],
  rules: [
    "Sort it by a figure to begin with, so the drawing has something to say.",
    "For a dozen records and a total, use the data table.",
    "Give check a sentence that says what would do, not only that it is wrong.",
    "Good for up to about four hundred thousand rows; past that a browser runs out of page.",
  ],
  usage: {
    imports: `import { DataGrid } from "@/components/moonlit/data-grid";`,
    code: `<DataGrid
  label="Orders"
  noun="orders"
  rows={orders}
  rowKey={(order) => order.id}
  columns={[
    { key: "customer", header: "Customer", editable: true },
    { key: "ordered", header: "Ordered", type: "date" },
    { key: "state", header: "State", type: "choice", options: ["Paid", "Sent"], editable: true },
    { key: "total", header: "Total", type: "number", format: { style: "currency", currency: "GBP" } },
  ]}
  defaultSort={{ key: "total", desc: true }}
  onEdit={(edits) => save(edits)}
/>`,
  },
};
