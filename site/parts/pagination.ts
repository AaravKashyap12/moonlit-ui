import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pagination",
  name: "Pagination",
  kind: "Component",
  purpose: "Moves through paged results without losing your place.",
  behaviour:
    "One marker glides to the current page. When the visible range shifts, the slots stay put and their numbers roll like a counter, up going forward and down going back.",
  file: "registry/moonlit/pagination.tsx",
  deps: ["lucide-react", "motion"],
  states: [
    { id: "results", label: "Long list" },
    { id: "few", label: "Few pages" },
  ],
  checklist: [
    "A nav landmark with aria-current=\"page\" on the current page",
    "A fixed number of slots, so the next target never moves under the pointer",
    "Ellipses are hidden from screen readers; every page button is named \"Page n\"",
    "Previous and Next stay focusable at the ends (aria-disabled), so keyboard paging never drops focus",
    "From the keyboard, focus follows the page you chose when its number rolls to another slot",
    "Links instead of buttons with getHref",
    "Step labels fold to icons below 640 px; 44 px targets on touch",
    "Reduced motion and keyboard: the marker moves at once and numbers only crossfade",
  ],
  keys: [
    ["Tab", "Move between pages and steps"],
    ["Enter · Space", "Go to that page"],
  ],
  props: [
    ["total", "number", "Number of pages"],
    ["page · defaultPage · onPageChange", "number", "Controlled or not"],
    ["siblings", "number = 1", "Pages either side of the current one"],
    ["boundaries", "number = 1", "Pages always shown at each end"],
    ["getHref", "(page) => string", "Render links"],
    ["labels", "{ previous?, next? }", "Step button text"],
  ],
  motion: [
    ["Marker", "x on a spring, no bounce, 420 ms visual duration, from wherever it is"],
    ["Number roll", "new number rises 75% of the slot on the same spring, opacity 400 ms; old fades as it rolls off, 300 ms; 2 px blur clears"],
    ["Step press", "scale .97 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Page press", "number scale .97 · 160 ms; release 260 ms"],
    ["Hover", "tint and colour · 280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1)"],
    ["Keyboard and reduced motion", "marker at once; numbers crossfade 100 ms"],
  ],
  rules: [
    "Keep the item count and sort order stable while paging, and show the range in text (\"41–50 of 184\").",
    "Use getHref when the page belongs in the URL.",
    "For a handful of results, prefer showing them all.",
  ],
  usage: {
    imports: `import { Pagination } from "@/components/moonlit/pagination";`,
    code: `<Pagination total={19} page={page} onPageChange={setPage} />`,
  },
};
