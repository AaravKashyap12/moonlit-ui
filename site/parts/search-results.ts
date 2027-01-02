import type { Part } from "./types";

export const part: Part = {
  id: "search-results",
  name: "Search results",
  purpose: "What a search found, and which of the words is keeping the rest from you.",
  behaviour:
    "The whole shop stands on its shelves and stays there, drawn in pale ink, and what was asked for is lit. Every word somebody typed is above it with the number there would be without it, and the one keeping most from them is marked: what it hides has its name on, and is still out. Look at another word to see what that one hides. Press it and it is lifted out, and the lights come on.",
  file: "registry/moonlit/search-results.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "few", label: "One result" },
    { id: "none", label: "None" },
    { id: "many", label: "Many" },
    { id: "plain", label: "Without pictures" },
  ],
  checklist: [
    "Never a dead end: with no results it says which word to take out, and how many that brings. If nothing here fits any of them, it says so and shows what there is",
    "Reads “under £60” as a price, and leaves out words like “for” and “the”",
    "Words are on and off buttons, and a word taken out stays where it was",
    "Nothing moves. What comes back comes back where it was standing all along",
    "What nobody asked about can be seen, and isn’t read out or tabbed to. On a phone it isn’t there, and what was found comes first",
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
    ["shelves", "number = 24", "Up to how many things are all kept on show. With more, or without pictures, only what was found and what a word is hiding"],
    ["--moon-engraved-warm", "a colour", "The light, which is the one warm thing in it. The rest is your ink, and your own colour for the word that is to blame"],
    ["--moon-lamp", "1 or 0", "Set on each thing, for a picture of your own: 1 when it’s what was asked for"],
  ],
  motion: [
    ["A light", "is on in 170 ms, each a moment after the one before, and goes out in 620, as a wire cools"],
    ["A word", "is struck out · 420 ms"],
    ["Reduced motion", "they are on or they aren’t"],
  ],
  rules: [
    "Put the plain words people would use in words, not only the name you gave it.",
    "Keep the order the same whatever is typed, so what comes back comes back where it was.",
    "Cut your pictures out, with nothing behind them, so that they stand on the shelf. Drawn in one ink they stay quiet, however many there are.",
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
