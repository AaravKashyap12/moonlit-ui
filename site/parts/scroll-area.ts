import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "scroll-area",
  name: "Scroll area",
  kind: "Component",
  purpose: "A list in a box of its own, that scrolls.",
  behaviour:
    "The edge says how many more there are, and whether any of them wants you: “23 more, 2 late”. Press it and you are taken to the next of those. The bar at the side has a mark where each one lies.",
  file: "registry/moonlit/scroll-area.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "list", label: "A long list" },
    { id: "short", label: "It all fits" },
  ],
  checklist: [
    "Nobody takes the last row they can see for the last row there is",
    "What wants you is counted apart, above and below, and a press goes to it",
    "The browser’s own scrolling: wheel, finger, keys and Page Down are as they always were",
    "The edges lie over the list, so nothing moves when they come and go",
    "Counts again when rows are added, taken away or done",
    "If it all fits there is no edge and no bar",
    "A region with a name, which the keys can reach",
  ],
  keys: [
    ["Tab", "Into the list"],
    ["↑ ↓ · Page · Home · End", "Scroll, as anywhere"],
  ],
  props: [
    ["label", "string", "Names it for a screen reader"],
    ["children", "ReactNode", "The list"],
    ["data-wants", "on a row", "This one wants you, and the word for it: data-wants=\"late\""],
    ["tone", "Record<word, \"danger\" | \"brand\" | \"warning\">", "The colour for each word; red if not given"],
    ["row", "string = \"li, tbody > tr, [data-row]\"", "What counts as one thing"],
    ["edges", "boolean = true", "Say what is past the edges"],
    ["className", "string", "Give it a height"],
  ],
  motion: [
    ["Edges", "340 ms as they come and go"],
    ["Counting", "at once, as you scroll"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Use it when the page can’t scroll instead: a panel, a card, a menu.",
    "Mark what needs doing, not what is new. If everything wants you, nothing does.",
    "Don’t put one inside another.",
    "For the headings of a long page, use Contents.",
  ],
  usage: {
    imports: `import { ScrollArea } from "@/components/moonlit/scroll-area";`,
    code: `<ScrollArea label="Orders" className="h-80">
  <ul>
    {orders.map((o) => (
      <li key={o.id} data-wants={o.late ? "late" : undefined}>
        {o.name}
      </li>
    ))}
  </ul>
</ScrollArea>`,
  },
};
