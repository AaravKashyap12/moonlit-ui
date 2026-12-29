import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "stepper",
  name: "Number stepper",
  kind: "Component",
  purpose: "Sets a number by steps or by typing.",
  behaviour:
    "Do the sum where the number goes. Type 12*40, or +10% to go on from what’s there: the answer stands beside it in pencil, and Enter inks it. The − and + still roll only the digits that change.",
  file: "registry/moonlit/number-stepper.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "default", label: "An estimate" },
    { id: "currency", label: "Currency" },
  ],
  checklist: [
    "Spinbutton with value, min and max announced",
    "Direct typing, committed on blur or Enter",
    "Sums with + − × ÷, brackets, percentages and k for thousands; the answer is announced, kept between min and max, and shown before it is taken",
    "A percentage after a plus or minus is of what comes before it: 200+10% is 220",
    "An unfinished sum is dropped, and the number that was there comes back",
    "Arrow keys press the matching keycap",
    "Held keys and press-and-hold repeat without rolling",
    "Formats with Intl, so the counter matches any locale",
    "Keys disable at the bounds",
    "No roll under reduced motion",
  ],
  keys: [
    ["+ − * / ( %", "Begin a sum, going on from the number there"],
    ["Enter / Tab", "Take the answer"],
    ["Esc", "Leave the sum"],
    ["↑ ↓", "Step by one"],
    ["Shift + ↑ ↓", "Step by largeStep"],
    ["Page Up / Down", "Step by largeStep"],
    ["Home / End", "Minimum or maximum"],
  ],
  props: [
    ["label", "ReactNode", "Or pass aria-label"],
    ["value / defaultValue, min, max, step", "number", "Base UI NumberField.Root props"],
    ["sums", "boolean = true", "Whether a sum can be typed"],
    ["format, locale", "Intl.NumberFormatOptions", "The counter shows the formatted value"],
    ["inputClassName", "string", "Width of the counter window"],
  ],
  motion: [
    ["Sum", "the window opens over the keys · 340 ms · cubic-bezier(.2,.8,.12,1); the answer is inked first digit to last · 520 ms"],
    ["Digit roll", "360 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 100 · changed digits only, for − and + presses"],
    ["Carry", "the column that wraps leads; each column to its left starts 40 ms later (at most 80 ms), so 99 → 100 rolls in 440 ms"],
    ["Keys and repeats", "arrow keys, held keys and presses within 240 ms change at once, straight to the latest value"],
    ["Key press", "scale .96 on pointerdown and arrow keys · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["End stop", "past min or max from the keys: counter nudges 2 px and settles · 360 ms · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: ["Phones show a number pad with no signs on it, so a sum is for a keyboard. Never make it the only way.", "Use a stepper for small counts people nudge; use a plain input for amounts they type.", "Set min and max so the keys can disable at the ends."],
  usage: {
    imports: `import { NumberStepper } from "@/components/moonlit/number-stepper";`,
    code: `<NumberStepper label="Seats" defaultValue={5} min={1} max={250} />
<NumberStepper label="Hourly rate" defaultValue={120} min={0} max={500} step={5} />`,
  },
};
