import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "combobox",
  name: "Combobox",
  kind: "Component",
  purpose: "Picks one option from a long list by typing to filter it.",
  behaviour:
    "It finishes your word. The rest of the best match is pencilled in ahead of the caret, and Enter inks it. Names that begin with what you typed come first, and one that isn’t there yet can be added on the spot.",
  file: "registry/moonlit/combobox.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "default", label: "Find a client" },
    { id: "empty", label: "Someone new" },
  ],
  checklist: [
    "Type to filter; the first match is highlighted so Enter takes it",
    "Best match first: names that begin with the letters, then words that do, then the rest. Accents don’t matter",
    "The pencilled ending is hidden from screen readers, which hear the active option instead",
    "Arrow keys to move, Enter to choose, Escape to close and again to clear",
    "Works with IME composition (Base UI)",
    "Clear button, and a chevron that opens the full list",
    "A labelled, polite empty state that names what was typed",
    "The marker moves at once for keys and typing; it only glides for the pointer",
    "Reduced motion: the card fades, nothing travels",
  ],
  keys: [
    ["Type", "Filter the list"],
    ["↓ / ↑", "Open, then move the marker"],
    ["Enter", "Choose the active match, or add what was typed if nothing matches"],
    ["→ / End", "Take the pencilled letters without choosing"],
    ["Esc", "Close; again to clear"],
  ],
  props: [
    ["items", "array on Combobox", "Strings, or { value, label } objects"],
    ["onCreate", "(text) => item on Combobox", "Offers to add what was typed when nothing matches. Add it to your items and return it, and it is chosen"],
    ["autoHighlight", "boolean on Combobox", "Default true: the first match is active"],
    ["placeholder · clearable", "on ComboboxInput", ""],
    ["empty", "ReactNode | (query) => ReactNode on ComboboxContent", "Shown when nothing matches"],
    ["description", "string on ComboboxItem", "A quieter second line"],
    ["filter", "function on Combobox", "Your own matching; the list then keeps your order"],
    ["container", "HTMLElement on ComboboxContent", "Where the card is put, if not at the end of the page"],
  ],
  motion: [
    ["Card", "grows from the field (--transform-origin), scale .97 → 1, 4 px and opacity · 340 ms · cubic-bezier(.2,.8,.12,1); leaves in 220 ms"],
    ["Pencil to ink", "the finished letters, first to last · 520 ms · cubic-bezier(.4,.1,.12,1)"],
    ["Marker", "1 px rule beside the active row · glides 360 ms cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys and typing"],
    ["Field rule", "2 px from the start edge on focus or open · 640 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off in 440 ms"],
    ["Clear / chevron", "tint in 280 ms, out 440 ms; press scale .97 in 160 ms, out 260 ms"],
  ],
  rules: [
    "Use Select when there are fewer than about eight options and no need to type.",
    "Give each item a stable key and pass the same object to `value`.",
    "Use onCreate where people often need someone or something new. Leave it out where the list is fixed.",
    "Write the empty message so it says what to do next.",
  ],
  usage: {
    imports: `import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "@/components/moonlit/combobox";`,
    code: `const clients = [
  { value: "northfield", label: "Northfield Studio" },
  { value: "orrery", label: "Orrery Press" },
];

<Combobox items={clients}>
  <ComboboxInput placeholder="Search clients" />
  <ComboboxContent empty={(q) => \`No client matches “\${q}”.\`}>
    {(c: (typeof clients)[number]) => (
      <ComboboxItem key={c.value} value={c}>
        {c.label}
      </ComboboxItem>
    )}
  </ComboboxContent>
</Combobox>`,
  },
};
