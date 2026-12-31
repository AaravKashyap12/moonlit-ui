import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "filters",
  name: "Filter bar",
  kind: "Component",
  purpose: "Narrows a list or table with search and a few filters, and shows what is applied.",
  behaviour: "Search and filter chips sit on one line; under them, applied filters are tokens that lift off when removed, beside a count that rolls and Clear.",
  file: "registry/moonlit/filter-bar.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "invoices", label: "Invoices" },
    { id: "empty", label: "No matches" },
  ],
  checklist: [
    "A search landmark: search field, chips, count and Clear in reading order",
    "Each chip opens our dropdown menu of checkbox options, with counts and a per-filter Clear",
    "Removing a token moves focus to the token that takes its place, or to search after the last one",
    "Clear empties search and filters and returns focus to search; it stays focusable when there is nothing to clear",
    "The count rolls to its new figure and is announced politely once the filters settle",
    "The token row keeps its height when empty, so the results never jump",
    "Escape clears the search text; Backspace or Delete removes a focused token",
    "Reduced motion: tokens fade only, the count changes in place",
  ],
  keys: [
    ["Enter / Space / ↓", "Open a filter chip’s menu"],
    ["↑ ↓ · Space", "Move through options · toggle one"],
    ["Esc", "Close the menu, or clear the search text"],
    ["Backspace / Delete", "Remove the focused token"],
  ],
  props: [
    ["filters", "{ id, label, options: { value, label, count? }[] }[]", "One chip per group"],
    ["value · defaultValue · onValueChange", "Record<groupId, string[]>", "Chosen options, in option order"],
    ["query · defaultQuery · onQueryChange", "string", "The search text"],
    ["count · total", "number", "Matching and all results: \"12 of 48 invoices\""],
    ["noun", "[one, many]", "Default [\"result\", \"results\"]"],
    ["searchLabel · placeholder · aria-label", "string", "Names for the field and the bar"],
  ],
  motion: [
    ["Token in", "scale .96 → 1 and opacity · 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Token out", "scale .96 and opacity · 220 ms · cubic-bezier(.2,.8,.12,1); neighbours close the gap on a spring (bounce 0, 420 ms)"],
    ["Count", "NumberFlow roll · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Menu", "our dropdown: grows from the chip, 340 ms; leaves in 220 ms"],
    ["Chip and token press", "scale .97 on pointerdown · 160 ms; release 260 ms"],
  ],
  rules: [
    "Filter the rows yourself and pass the matching count back; the bar only holds state.",
    "Keep to four chips or fewer; more filters belong in a panel.",
    "Put the bar directly above the results it filters.",
  ],
  wide: true,
  usage: {
    imports: `import { useState } from "react";
import { FilterBar, type FilterValue } from "@/components/moonlit/filter-bar";`,
    code: `const [filters, setFilters] = useState<FilterValue>({});
const [query, setQuery] = useState("");
const rows = invoices.filter(
  (i) =>
    (!filters.status?.length || filters.status.includes(i.status)) &&
    i.client.toLowerCase().includes(query.toLowerCase()),
);

<FilterBar
  filters={[{ id: "status", label: "Status", options: [{ value: "due", label: "Due" }, { value: "paid", label: "Paid" }] }]}
  value={filters}
  onValueChange={setFilters}
  query={query}
  onQueryChange={setQuery}
  count={rows.length}
  total={invoices.length}
  noun={["invoice", "invoices"]}
  searchLabel="Search invoices"
/>`,
  },
};
