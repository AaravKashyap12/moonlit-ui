import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "suggestions",
  name: "Suggestions",
  kind: "Component",
  purpose: "Offers what to ask for next, and how much of it.",
  behaviour:
    "Press one and it's asked. One with notches can be pulled: it stretches under the finger and what it asks for grows with it, from “A little shorter” to “One sentence”. What it's about can answer while you pull. Let go to ask, or move away to change your mind.",
  file: "registry/moonlit/suggestions.tsx",
  deps: [],
  states: [
    { id: "reply", label: "Under a reply" },
    { id: "start", label: "At the start" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "The notches are always in sight, so it's plain which can be pulled",
    "A pulled chip lies over its neighbours; nothing in the row moves",
    "It never leaves the window: near the edge it grows the other way",
    "A plain press asks for the least",
    "Works by keyboard, with each notch read out",
    "On a phone the page still scrolls up and down under it",
  ],
  keys: [
    ["Enter / Space", "Ask for what it says"],
    ["→ ←", "More, less"],
    ["Escape", "Back to rest"],
  ],
  props: [
    ["items", "{ id, label, steps?, icon? }[]", "steps go from least to most"],
    ["onPick", "({ id, text, step }) => void", "step is null for one with none"],
    ["onPreview", "(choice | null) => void", "What letting go now would ask for"],
    ["label · hint", "string", "What the group is called, and what's said of one that can be pulled"],
    ["disabled", "boolean", ""],
  ],
  motion: [
    ["Pulling", "one to one with the hand, drawn to a notch every 46 px, and giving less past the last"],
    ["Letting go", "springs back · 420 ms · ease-snap"],
    ["The words", "change at the notch · 400 ms · ease-quiet"],
    ["Reduced motion", "the words simply change"],
  ],
  rules: ["Write each step as the whole request: it's what will be asked.", "Three steps are enough. Five can't be told apart."],
  usage: {
    imports: `import { Suggestions } from "@/components/moonlit/suggestions";`,
    code: `<Suggestions
  items={[
    { id: "length", label: "Shorter", steps: ["A little shorter", "Half as long", "One sentence"] },
    { id: "phone", label: "Add their phone number" },
  ]}
  onPick={({ text }) => ask(text)}
/>`,
  },
};
