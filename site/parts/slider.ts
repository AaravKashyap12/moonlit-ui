import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "slider",
  name: "Slider",
  kind: "Component",
  purpose: "Picks a value along a range.",
  behaviour: "The track is a composing rule spaced by unit; a paper thumb with an index line sets the value, the ticks behind it carry a little more ink, and the few it has just passed rise and settle in its wake.",
  file: "registry/moonlit/slider.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "leading", label: "Leading" },
    { id: "fee", label: "Percent" },
  ],
  checklist: [
    "A real range input under the thumb",
    "Keyboard steps are immediate",
    "Value printed above in tabular mono and announced by the input",
    "Minor ticks thin out on narrow rules",
    "Wake follows the hand only: no wake from keys or assistive input",
    "Reduced motion: no wake, no thumb press",
    "Numerals under major ticks when they fit",
    "Visible focus ring on the thumb",
    "44 px hit area on touch",
  ],
  keys: [
    ["← →", "Step"],
    ["Shift + ← →", "Step by largeStep"],
    ["Page Up / Down", "Step by largeStep"],
    ["Home / End", "Minimum or maximum"],
  ],
  props: [
    ["label", "ReactNode", "Or pass aria-label"],
    ["value / defaultValue, min, max, step", "number", "Single value"],
    ["ticks", "{ minor?, major? }", "In value units; minor defaults to step, major to 10 × minor"],
    ["numerals", "boolean = true", "Numbers under the major ticks"],
    ["format, locale", "Intl.NumberFormatOptions", "For the printed value"],
    ["unit", "string", "Printed after the value, e.g. pt"],
    ["print", "(value) => string", "Writes the value in words of its own, such as a time of day: over the ruler, under its marks and to a screen reader"],
  ],
  motion: [
    ["Value", "none: pointer and keys move the thumb at once"],
    ["Thumb press", "scale .95 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Ticks", "ink changes with the value, no easing"],
    ["Wake", "the 1–4 ticks just passed rise 2–4 px (faster sweep, more lift; nearest the thumb most) · 60 ms up with the hand, 420 ms sinking back on a soft tail; a tick still moving is caught where it is"],
  ],
  rules: ["Use a slider when the exact number matters less than the feel; pair it with a stepper when it does.", "Pick tick units people think in: points, percent, minutes."],
  usage: {
    imports: `import { Slider } from "@/components/moonlit/slider";`,
    code: `<Slider
  label="Leading"
  defaultValue={20}
  min={14}
  max={34}
  ticks={{ minor: 1, major: 5 }}
  unit="pt"
/>`,
  },
};
