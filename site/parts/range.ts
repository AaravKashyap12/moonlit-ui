import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "range",
  name: "Range slider",
  kind: "Component",
  purpose: "Narrows things down between two values, and says what a little more would bring.",
  behaviour:
    "Each dot is one real thing, standing at its value. Point at one and it says what it is. The few that are just out of reach are ringed, with a sentence you can press: £10 more brings 9 stays.",
  file: "registry/moonlit/range-dots.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "stays", label: "Places to stay" },
    { id: "none", label: "Nothing in range" },
    { id: "many", label: "Thousands of them" },
  ],
  checklist: [
    "Every dot is one of your items, and says its name and value when you point at it",
    "Finds the small, round stretch at either end that brings the most, and offers it",
    "With nothing in range it offers the nearest there is, so nobody is left at zero",
    "Give it fewer items, as other filters do, and the dots above drop into place",
    "Too many for the room? A dot stands for several, and it says how many",
    "Both ends can be typed as well as dragged",
    "Two real sliders: each says its value and how many there are",
    "The handles can’t cross; 44 px under a finger",
    "Reduced motion: nothing glides or drops",
  ],
  keys: [
    ["← →", "One step"],
    ["Shift + arrow · Page Up / Down", "Ten steps"],
    ["Home · End", "As far as it goes"],
    ["Enter, in a figure", "Keep it"],
  ],
  props: [
    ["items", "(number | { value, label, id })[]", "Required. Everything there is to choose from"],
    ["value, defaultValue, onValueChange", "[number, number]", "While it moves"],
    ["onValueCommit", "([from, to]) => void", "Once it is let go: search here"],
    ["min, max, step", "number", "The ends of the scale, taken from the items if left out; step is 1"],
    ["format", "(value) => string", "£80, 45 min, 3.5 kg"],
    ["noun", "[string, string]", "[“stay”, “stays”]"],
    ["suggest", "boolean = true", "Offer the stretch that brings the most"],
    ["label", "string", "Required. Above it, and read out"],
  ],
  motion: [
    ["Dragging", "none: a dot lights in 140 ms as the handle passes, and goes out in 440 ms"],
    ["Taking the offer", "the handle goes there in 620 ms, quick at first"],
    ["Fewer items", "the rest drop into place in 560 ms"],
    ["First time", "the dots land from left to right in about half a second"],
  ],
  rules: [
    "Give it what is left after the other filters, so that a dot is never a promise you can’t keep.",
    "Search on onValueCommit, not on every step.",
    "For one value, use a Slider.",
  ],
  usage: {
    imports: `import { RangeDots } from "@/components/moonlit/range-dots";`,
    code: `<RangeDots
  label="Price a night"
  items={stays.map((s) => ({ value: s.price, label: s.name }))}
  noun={["stay", "stays"]}
  format={(v) => \`£\${v}\`}
  step={5}
  onValueCommit={search}
/>`,
  },
};
