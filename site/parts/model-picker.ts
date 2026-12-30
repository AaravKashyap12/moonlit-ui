import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "model-picker",
  name: "Model picker",
  kind: "Component",
  purpose: "Chooses a model by what it’ll cost and how long you’ll wait, for the question you’re asking.",
  behaviour:
    "Each price is for the question as it’s written now, and each wait is run for you at its real speed: they all set off as it opens, and the quick one is home while the slow one is still thinking. Point at one to run it again. Under them is how it has done at questions like this, and what a month of it would come to.",
  file: "registry/moonlit/model-picker.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "choices", label: "The choice" },
    { id: "button", label: "From a button" },
    { id: "bare", label: "No record" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Prices change as the question does, since they’re for it and not for a million of anything",
    "The pale part of a wait is before the first word, and the rest is writing",
    "A model that can’t hold the question can’t be chosen, and says how much it could",
    "A screen reader hears each price and wait with the name, and none of the running",
    "With reduced motion the waits stand still, with their seconds",
  ],
  keys: [
    ["Tab", "To the one that’s chosen"],
    ["↑ ↓", "Choose, and run its wait"],
    ["Escape", "Close, from a button"],
  ],
  props: [
    ["models", "ModelChoice[]", "id, name, note, price { in, out }, first, speed, room, record"],
    ["ask", "{ in, out }", "Tokens in this question, and about how many will come out"],
    ["month", "{ in, out }", "What you ask in a usual month"],
    ["value, onChange", "string", ""],
    ["ModelChoices", "", "The same, without the button"],
    ["costOf, waitOf, holdsOf", "(model, ask) => number", "From model-cost, without React"],
    ["words", "Partial<Words>", "Every word in it, and how money is written"],
  ],
  motion: [
    ["The waits", "at their real speed, in a straight line, once as it opens and again when pointed at"],
    ["Reduced motion", "none"],
  ],
  rules: ["Use speeds you’ve measured lately, and not the ones in the brochure.", "Leave record out until you have one. “Enough for 8 of your last 10” has to be true."],
  usage: {
    imports: `import { ModelPicker } from "@/components/moonlit/model-picker";`,
    code: `<ModelPicker
  models={[
    { id: "quick", name: "Quick", note: "Short answers and tidying", price: { in: 0.2, out: 0.8 }, first: 0.4, speed: 240, room: 128000 },
    { id: "thorough", name: "Thorough", note: "Thinks first", price: { in: 12, out: 48 }, first: 14, speed: 45, room: 400000 },
  ]}
  ask={{ in: countTokens(draft), out: 900 }}
  value={model}
  onChange={setModel}
/>`,
  },
};
