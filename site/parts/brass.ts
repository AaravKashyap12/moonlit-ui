import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "brass",
  name: "Brass",
  kind: "Component",
  purpose: "A panel of buttons worn bright where people press them, so anyone can see what most people choose.",
  behaviour:
    "Brass goes dull by itself, and hands polish it. The wear on each button is worked out from how often it has been pressed: the favourite shines from edge to edge, and one that nobody wants stays grey. The light moves over it with the pointer.",
  file: "registry/moonlit/brass.tsx",
  deps: [],
  states: [
    { id: "lift", label: "A lift" },
    { id: "help", label: "What people ask" },
    { id: "new", label: "The first day" },
  ],
  checklist: [
    "Ordinary buttons or links, in the order you give them. The popular ones shine and don't move",
    "A screen reader is told how often each has been pressed. figures writes it on the button",
    "Figures can be read on dull brass and on bright, and the words are cut into the plate beside them",
    "Yours counts: press one a few times and it is a little brighter",
    "Drawn when the light moves or something is pressed, in the one WebGL context small pictures share",
    "Without WebGL: flat colours between dull and bright. Reduced motion: the light doesn't lag",
  ],
  keys: [["Enter, Space", "Presses it, and it goes in"]],
  props: [
    ["buttons", "{ id, label, mark?, count, href? }[]", "Up to 14. count is how often it has been pressed, by everybody"],
    ["title", "string", "What the panel is for, cut into the top of the plate"],
    ["onPress", "(id) => void", "One was pressed. Add it to your count"],
    ["columns", "1 | 2 = 1", "Two when there is room for two"],
    ["figures", "boolean = false", "How often, in figures, on each"],
  ],
  motion: [
    ["Pressing", "goes in at once and comes back in about 200 ms"],
    ["The light", "follows the pointer, about 400 ms behind"],
    ["New wear", "polishes in over about a second"],
  ],
  rules: [
    "For choices where what others do is a help: help topics, floors, a menu. Not for a vote, where it would sway people.",
    "Use true numbers. A shine that isn't earned is a lie.",
    "One panel to a page.",
  ],
  usage: {
    imports: `import { Brass } from "@/components/moonlit/brass";`,
    code: `<Brass
  title="Which floor?"
  buttons={[
    { id: "cafe", mark: "2", label: "Café", count: 18420 },
    { id: "books", mark: "1", label: "Books", count: 5210 },
  ]}
  onPress={(id) => go(id)}
/>`,
  },
};
