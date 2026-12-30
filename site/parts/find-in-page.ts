import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "find-in-page",
  name: "Find in page",
  kind: "Component",
  purpose: "Finds a word in a long page, and shows every place at once.",
  behaviour:
    "As you type, everything without the word folds away. What is left is each line that has it, under its own heading. Press the line you meant and the page opens again around it, without that line moving.",
  file: "registry/moonlit/find-in-page.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "found", label: "Folded round a word" },
    { id: "page", label: "The page" },
    { id: "none", label: "Nowhere here" },
  ],
  checklist: [
    "All the places can be read at once, each in its own line",
    "The line you press stays under the pointer while the page opens round it",
    "Finds “café” when you type “cafe”, whatever the case, and across bold and links",
    "⌘F opens it; ⌘F again opens the browser’s own",
    "Your page is not changed: no words are wrapped, nothing is moved, and closing puts back every style",
    "With nothing found, the page stays as it was and it says so",
    "How many were found is read aloud",
    "Reduced motion: folded, or not",
  ],
  keys: [
    ["⌘ F · Ctrl F", "Open it"],
    ["↑ ↓", "From place to place"],
    ["Enter", "Open the page here; after that, on to the next"],
    ["Esc", "Close it, and open the page"],
  ],
  props: [
    ["children", "ReactNode", "The page, or the part of it to look in"],
    ["value, defaultValue, onValueChange", "string", "What is looked for"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether the bar is there"],
    ["hotkey", "boolean = true", "⌘F or Ctrl F opens this one first"],
    ["placeholder", "string = \"Find in this page\"", "In the empty field, and its name for a screen reader"],
    ["data-find-piece", "on an element", "Keep this together: it stays whole or goes whole"],
  ],
  motion: [
    ["Folding and opening", "560 ms, fast at first and slow to settle; can be turned round halfway"],
    ["The bar", "340 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For long pages people come back to: a handbook, a contract, a recipe.",
    "Keep real headings in the page. They are what the lines are filed under.",
    "Under a screen or two of text, the browser’s own is enough.",
    "To look through many pages, use a Command menu.",
  ],
  usage: {
    imports: `import { FindInPage } from "@/components/moonlit/find-in-page";`,
    code: `<FindInPage>
  <article>
    <h2>Water</h2>
    <p>It is turned on under the sink, behind the blue bucket.</p>
    …
  </article>
</FindInPage>`,
  },
};
