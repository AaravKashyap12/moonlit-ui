import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "search-results",
  name: "Search results",
  kind: "Section",
  wide: true,
  purpose: "What a search found, and which of the words is keeping the rest from you.",
  behaviour:
    "Every word somebody typed stands above the results with the number there would be without it, and the one keeping most from them is marked. Look at a word and what it hides comes into the list in outline, where it would be. Press it and it is lifted out, to be put back whenever they like.",
  file: "registry/moonlit/search-results.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "few", label: "Two results" },
    { id: "none", label: "None" },
    { id: "many", label: "Many" },
  ],
  checklist: [
    "Never a dead end: with no results it says which word to take out, and how many that brings. If nothing here fits any of them, it says so and shows what there is",
    "Reads “under £60” as a price, and leaves out words like “for” and “the”",
    "Words are on and off buttons, and a word taken out stays where it was",
    "How many there are is announced as it changes",
    "Works on the page with whatever you give it; for thousands, count on your server",
  ],
  keys: [
    ["Tab", "To a word, and see what it hides"],
    ["Enter · Space", "Take it out, or put it back"],
  ],
  props: [
    ["items", "SearchItem[]", "id, title, text, href, price, picture, and words it should also be found by"],
    ["defaultQuery, onQueryChange", "string", ""],
    ["noun", "[one, many] = [\"lamp\", \"lamps\"]", "What is being looked for"],
    ["currency, locale", "string", "How prices are written"],
  ],
  motion: [
    ["Results", "make room and close up · 460 ms · cubic-bezier(.2,.8,.12,1)"],
    ["A word", "is struck out · 420 ms"],
    ["Reduced motion", "results come and go without moving"],
  ],
  rules: [
    "Put the plain words people would use in words, not only the name you gave it.",
    "Keep the order the same whatever is typed, so what comes back comes back where it was.",
  ],
  usage: {
    imports: `import { SearchResults } from "@/components/moonlit/search-results";`,
    code: `<SearchResults
  noun={["lamp", "lamps"]}
  items={[
    { id: "1", title: "Quay reading lamp", text: "Brass, for a desk", price: 58, href: "/quay" },
    { id: "2", title: "Clip light", text: "Holds on to a shelf", words: "lamp reading", price: 22, href: "/clip" },
  ]}
/>`,
  },
};
