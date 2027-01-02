import type { Part } from "./types";

export const part: Part = {
  id: "model-picker",
  name: "Model picker",
  purpose: "Chooses a model by how long you’d wait and what it would cost, for the question you’re asking.",
  behaviour:
    "Each model is a sand timer with a grain in it for every tenth of a second it would take over this question, and beside it are the coins it would cost. They’re all turned over as it opens and run at their real speed, so the quick one is done while the slow one is still on the pale grains, which are the time before its first word. Point at one to turn it over again. Under them is how each has done at questions like this, and what a month of it would come to.",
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
    "The timers and the coins change as the question does, since they’re for it and not for a million of anything",
    "Every grain is a tenth of a second, and the pale ones are the time before the first word. When waits are much longer or shorter than that is good for, a grain is more of a second, or less",
    "A line in the stack is a penny, while a stack of them fits. After that it’s a coin worth ten of them, and then a hundred",
    "A model that can’t hold the question can’t be chosen. It’s full to the top, and what it can’t hold lies beside it",
    "A screen reader hears each price and wait with the name, and none of the running",
    "With reduced motion the timers stand still, with their seconds",
  ],
  keys: [
    ["Tab", "To the one that’s chosen"],
    ["↑ ↓", "Choose, and turn its timer over"],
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
    ["--moon-sand-ink", "CSS colour", "The grains and the coins of one of them, on .moon-model-row. Your ink, and your live colour for the one that’s chosen"],
  ],
  motion: [
    ["Turned over", "340 ms, picked up and put down, as it opens and again when one is pointed at"],
    ["The sand", "at its real speed, in a straight line"],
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
