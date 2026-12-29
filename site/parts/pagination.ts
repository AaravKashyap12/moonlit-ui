import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pagination",
  name: "Pagination",
  kind: "Component",
  purpose: "Moves through paged results without losing your place.",
  behaviour:
    "A book’s fore-edge under the numbers, one line to a page. Run along it and it says what each page holds, like the guide words in a dictionary. After a jump, a ribbon marks the page you came from.",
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
    "The fore-edge is a slider named “Turn to a page”; its value is read out with what is on the page",
    "Above 96 pages one line stands for several, so it is never a blur",
    "Step labels fold to icons below 640 px; 44 px targets on touch",
    "Reduced motion and keyboard: the marker moves at once and numbers only crossfade",
  ],
  keys: [
    ["Tab", "Move between pages and steps"],
    ["Enter · Space", "Go to that page"],
    ["← → · Page Up / Down · Home / End", "On the fore-edge: a page, a tenth of the book, or the first and last"],
  ],
  props: [
    ["total", "number", "Number of pages"],
    ["page · defaultPage · onPageChange", "number", "Controlled or not"],
    ["describe", "(page) => string", "What is on a page, in a few words. It turns the fore-edge on"],
    ["siblings", "number = 1", "Pages either side of the current one"],
    ["boundaries", "number = 1", "Pages always shown at each end"],
    ["getHref", "(page) => string", "Render links"],
    ["labels", "{ previous?, next? }", "Step button text"],
  ],
  motion: [
    ["Marker", "x on a spring, no bounce, 420 ms visual duration, from wherever it is"],
    ["Number roll", "new number rises 75% of the slot on the same spring, opacity 400 ms; old fades as it rolls off, 300 ms; 2 px blur clears"],
    ["Fore-edge", "the pages rise towards the one under the pointer · 280 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Ribbon", "unrolls where you came from after a jump of more than a page · 520 ms"],
    ["Step press", "scale .97 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Page press", "number scale .97 · 160 ms; release 260 ms"],
    ["Hover", "tint and colour · 280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1)"],
    ["Keyboard and reduced motion", "marker at once; numbers crossfade 100 ms"],
  ],
  rules: [
    "Describe a page by its first and last entries in the order the list is sorted: names, dates, amounts. If the list has no order, leave it out.",
    "Keep the item count and sort order stable while paging, and show the range in text (\"41–50 of 184\").",
    "Use getHref when the page belongs in the URL.",
    "For a handful of results, prefer showing them all.",
  ],
  usage: {
    imports: `import { Pagination } from "@/components/moonlit/pagination";`,
    code: `<Pagination
  total={37}
  page={page}
  onPageChange={setPage}
  // the first and last names on a page, as at the head of a dictionary
  describe={(p) => \`\${names[(p - 1) * 5]} to \${names[Math.min(names.length, p * 5) - 1]}\`}
/>`,
  },
};
