import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "steer",
  name: "Steer",
  kind: "Component",
  purpose: "Lets someone tell an agent something while it works, without stopping it.",
  behaviour:
    "What you write is a slip in the list of what it’s doing, and it’s heard where you put it: above the step it’s on, and it stops at once; under a later one, and it gets that far first. Until it’s read you can take it back. Once it is, the steps it dropped are struck out and the new ones marked.",
  file: "registry/moonlit/steer.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "working", label: "At work" },
    { id: "waiting", label: "Not read yet" },
    { id: "read", label: "Read" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Left alone, a slip is heard after the step in hand; it never cuts one off unasked",
    "If its place goes by while you’re still writing, it moves on to the next, and your words and cursor stay",
    "Where it stands is said in words under it",
    "Until it’s read it can be taken back; after that it says what it changed",
    "Moves by keyboard from its grip, or with ⌥ and an arrow without leaving the words",
    "Reduced motion: things are simply in their places",
  ],
  keys: [
    ["Enter", "Say it. Shift + Enter for a new line"],
    ["↑ ↓", "On the grip: sooner or later"],
    ["⌥ / Alt + ↑ ↓", "The same, while writing"],
  ],
  props: [
    ["steps", "{ id, label, state, added? }[]", "state: done · working · next · dropped"],
    ["notes", "{ id, text, after, read?, reply? }[]", "What has been said, each after a step"],
    ["onSay", "(text, after) => void", "after is a step’s id, or null for before the first. A slip put above the step in hand comes after the one before it: stop, and read it"],
    ["onTakeBack", "(id) => void", "Offered until a note is read"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Changing place", "the slip and the steps change over · 420 ms · ease-quiet, from wherever they are"],
    ["Reduced motion", "none"],
  ],
  rules: ["Mark a note as read once the model has really been given it, and not before.", "Keep dropped steps in the list, struck out, so it’s plain what the note did."],
  usage: {
    imports: `import { Steer } from "@/components/moonlit/steer";`,
    code: `<Steer
  steps={[
    { id: "read", label: "Read 12 invoices", state: "done" },
    { id: "check", label: "Check them against the bank", state: "working" },
    { id: "send", label: "Email whoever is late", state: "next" },
  ]}
  notes={notes}
  onSay={(text, after) => tell(text, after)}
  onTakeBack={takeBack}
/>`,
  },
};
