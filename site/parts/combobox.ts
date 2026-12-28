import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "combobox",
  name: "Combobox",
  kind: "Component",
  purpose: "Picks one option from a long list by typing to filter it.",
  behaviour: "A paper line with an anchored card; one hairline rule stands beside the active match, and the typed part of each label prints in full ink.",
  file: "registry/moonlit/combobox.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "default", label: "Chosen client" },
    { id: "empty", label: "No matches" },
  ],
  checklist: [
    "Type to filter; the first match is highlighted so Enter takes it",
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
    ["Enter", "Choose the active match"],
    ["Esc", "Close; again to clear"],
  ],
  props: [
    ["items", "array on Combobox", "Strings, or { value, label } objects"],
    ["autoHighlight", "boolean on Combobox", "Default true: the first match is active"],
    ["placeholder · clearable", "on ComboboxInput", ""],
    ["empty", "ReactNode | (query) => ReactNode on ComboboxContent", "Shown when nothing matches"],
    ["description", "string on ComboboxItem", "A quieter second line"],
  ],
  motion: [
    ["Card", "grows from the field (--transform-origin), scale .97 → 1, 4 px and opacity · 340 ms · cubic-bezier(.2,.8,.12,1); leaves in 220 ms"],
    ["Marker", "1 px rule beside the active row · glides 360 ms cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys and typing"],
    ["Field rule", "2 px from the start edge on focus or open · 640 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off in 440 ms"],
    ["Clear / chevron", "tint in 280 ms, out 440 ms; press scale .97 in 160 ms, out 260 ms"],
  ],
  rules: [
    "Use Select when there are fewer than about eight options and no need to type.",
    "Give each item a stable key and pass the same object to `value`.",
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
