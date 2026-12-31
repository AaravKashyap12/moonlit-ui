import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tags",
  name: "Tag input",
  kind: "Component",
  purpose: "Collects several short labels in one field.",
  behaviour:
    "On Enter or comma the typed words stay where they are and a slip condenses around them on a spring; a removed tag shrinks away and its neighbours close the gap.",
  file: "registry/moonlit/tag-input.tsx",
  deps: ["lucide-react", "motion"],
  states: [
    { id: "suggest", label: "With suggestions" },
    { id: "plain", label: "Free entry" },
  ],
  checklist: [
    "Enter or comma commits; paste splits on commas and new lines",
    "Never commits during IME composition",
    "Backspace in an empty field selects the last tag; a second Backspace removes it",
    "Arrow keys move between tags; typing on a tag returns to the field",
    "Every remove button is named for its tag",
    "Duplicates are refused with a small nudge on the existing tag",
    "Optional suggestions as a combobox listbox, one highlight that glides",
    "Adds and removals are announced with the new count",
  ],
  keys: [
    ["Enter / ,", "Add the typed tag (or the highlighted suggestion)"],
    ["Backspace", "In an empty field: select the last tag; on a tag: remove it"],
    ["Delete", "Remove the selected tag"],
    ["← →", "Move between tags and back to the field"],
    ["↓ ↑", "Move through suggestions"],
    ["Esc", "Close suggestions, or return to the field"],
  ],
  props: [
    ["value · defaultValue · onValueChange", "string[]", ""],
    ["suggestions", "string[]", "Filtered as you type, already-added ones left out"],
    ["max", "number", "Most tags"],
    ["validate", "(tag, tags) => string | null", "Return a sentence to refuse"],
    ["inputValue · onInputValueChange", "string", "Control the typed text"],
    ["name", "string", "Submits the tags comma-separated"],
  ],
  motion: [
    ["Condense", "label stays put (x from the field’s text offset, scale 14/13 → 1) while the slip forms: scaleX 1.08 / scaleY 1.25 → 1, opacity 0 → 1 · spring (bounce .08, visual 420 ms)"],
    ["Caret moves on", "the field slides to its new place sooner than the slip settles · spring, visual 240 ms (layout, transform only)"],
    ["Remove", "opacity, scale .9, blur 2 px · 240 ms · cubic-bezier(.2,.8,.12,1); neighbours close the gap on a spring (bounce 0, visual 400 ms)"],
    ["Several at once", "stagger 30 ms, at most 6"],
    ["Duplicate", "the existing tag nudges −3 / 2 px · 360 ms, each swing eased (one-shot)"],
    ["Suggestions", "opacity, scale .97, y −2 px · 340 ms · cubic-bezier(.2,.8,.12,1); out in 220 ms; highlight glides over 360 ms under the pointer, instant from the keyboard"],
    ["Reduced motion", "opacity only, 120 ms or less"],
  ],
  rules: [
    "Use tags for free-form labels; use a checkbox group when the set is small and fixed.",
    "Keep tags short; a tag is a word or two, not a sentence.",
    "Give the field a visible label and point aria-labelledby at it.",
  ],
  usage: {
    imports: `import { TagInput } from "@/components/moonlit/tag-input";`,
    code: `<TagInput
  aria-label="Subjects"
  defaultValue={["Letterpress", "Paper"]}
  suggestions={["Binding", "Letterpress", "Paper", "Risograph", "Typography"]}
  max={6}
  placeholder="Add a subject"
/>`,
  },
};
