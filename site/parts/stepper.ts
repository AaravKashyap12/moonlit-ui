import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "stepper",
  name: "Number stepper",
  kind: "Component",
  purpose: "Sets a number by steps or by typing.",
  behaviour: "Only the digits that change roll, in the direction of travel, and a carry ripples leftward column by column, between two keys that give under the finger.",
  file: "registry/moonlit/number-stepper.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "default", label: "Seats" },
    { id: "currency", label: "Currency" },
  ],
  checklist: [
    "Spinbutton with value, min and max announced",
    "Direct typing, committed on blur or Enter",
    "Arrow keys press the matching keycap",
    "Held keys and press-and-hold repeat without rolling",
    "Formats with Intl, so the counter matches any locale",
    "Keys disable at the bounds",
    "No roll under reduced motion",
  ],
  keys: [
    ["↑ ↓", "Step by one"],
    ["Shift + ↑ ↓", "Step by largeStep"],
    ["Page Up / Down", "Step by largeStep"],
    ["Home / End", "Minimum or maximum"],
  ],
  props: [
    ["label", "ReactNode", "Or pass aria-label"],
    ["value / defaultValue, min, max, step", "number", "Base UI NumberField.Root props"],
    ["format, locale", "Intl.NumberFormatOptions", "The counter shows the formatted value"],
    ["inputClassName", "string", "Width of the counter window"],
  ],
  motion: [
    ["Digit roll", "360 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 100 · changed digits only, for − and + presses"],
    ["Carry", "the column that wraps leads; each column to its left starts 40 ms later (at most 80 ms), so 99 → 100 rolls in 440 ms"],
    ["Keys and repeats", "arrow keys, held keys and presses within 240 ms change at once, straight to the latest value"],
    ["Key press", "scale .96 on pointerdown and arrow keys · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["End stop", "past min or max from the keys: counter nudges 2 px and settles · 360 ms · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: ["Use a stepper for small counts people nudge; use a plain input for amounts they type.", "Set min and max so the keys can disable at the ends."],
  usage: {
    imports: `import { NumberStepper } from "@/components/moonlit/number-stepper";`,
    code: `<NumberStepper label="Seats" defaultValue={5} min={1} max={250} />
<NumberStepper label="Hourly rate" defaultValue={120} min={0} max={500} step={5} />`,
  },
};
