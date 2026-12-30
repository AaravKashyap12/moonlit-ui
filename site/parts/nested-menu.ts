import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "nested-menu",
  name: "Nested menu",
  kind: "Component",
  purpose: "A menu with menus inside it, as deep as it has to be.",
  behaviour:
    "It goes in, never out to the side. The level you came from closes to a spine with its name on it, like a book on a shelf, so you see how you got there and can go straight back. A branch says what is chosen inside before you open it.",
  file: "registry/moonlit/nested-menu.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "deep", label: "Two levels in" },
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
  ],
  checklist: [
    "There is nothing to chase: the next level comes to where the pointer is",
    "It is as wide on a phone as on a desk, however deep it goes",
    "A branch shows what is ticked inside it",
    "One press goes back one level, or straight back to any",
    "Choosing one of several leaves it open, so the next can be chosen",
    "Arrow keys go down, in and out; a letter goes to the next name that begins with it",
    "Going back, the keys are on the branch you came out of",
    "Reduced motion: the level is simply the other one",
  ],
  keys: [
    ["↑ ↓", "From row to row"],
    ["→ · Enter", "Go in, or choose"],
    ["← · Backspace", "Go back one level"],
    ["A letter", "The next row that begins with it"],
    ["Esc", "Close it"],
  ],
  props: [
    ["label", "string", "Names the menu, and stands on its first spine"],
    ["items", "NestedItem[]", "{ id, label, icon, aside, checked, disabled, tone, items, onSelect }"],
    ["items (inside an item)", "NestedItem[]", "What is behind it, to any depth"],
    ["checked", "boolean", "One of several. Choosing it leaves the menu open"],
    ["onSelect", "(path) => void", "The ids on the way to the one that was chosen"],
    ["trigger", "ReactElement", "The button that opens it"],
    ["defaultPath", "string[]", "The branch it opens at"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is there"],
  ],
  motion: [
    ["Going in and out", "400 ms · cubic-bezier(.2,.8,.12,1), width and height together"],
    ["Menu", "340 ms in, 220 ms out"],
    ["Rows", "marked at once"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Two levels are common, three are the most people will thank you for.",
    "Short names for branches: they have to fit on a spine.",
    "If a branch has only one thing in it, take the branch away.",
    "For one level, use a Dropdown menu.",
  ],
  usage: {
    imports: `import { NestedMenu } from "@/components/moonlit/nested-menu";`,
    code: `<NestedMenu
  label="Print"
  trigger={<button>Print</button>}
  items={[
    {
      id: "paper",
      label: "Paper",
      items: [
        { id: "a5", label: "A5", checked: size === "a5" },
        { id: "a6", label: "A6", checked: size === "a6" },
      ],
    },
    { id: "send", label: "Send to the press" },
  ]}
  onSelect={([branch, choice]) => set(branch, choice)}
/>`,
  },
};
