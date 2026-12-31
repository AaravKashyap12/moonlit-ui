import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "rating",
  name: "Rating",
  kind: "Component",
  purpose: "Collects a score out of five, or shows an average.",
  behaviour:
    "Ink spreads along the marks toward the pointer as you hover and draws back when you leave; a click presses the chosen mark and lets it settle. The keyboard moves in half steps.",
  file: "registry/moonlit/rating.tsx",
  deps: [],
  states: [
    { id: "input", label: "Input" },
    { id: "display", label: "Display" },
  ],
  checklist: [
    "Native radios in one group: Tab enters at the chosen value, Space picks, forms submit it",
    "Arrow keys move in half steps and stop at the ends instead of wrapping",
    "The pointer picks whole marks; half steps come from the keyboard",
    "Ink is one clip edge, so a reversed hover turns back from where it is",
    "RatingDisplay inks exact fractions (3.7) and reads as one image: \"Rated 3.7 out of 5\"",
    "Hit areas cover the gaps, with no dead zones; 44 px on touch without overlapping",
    "Reduced motion: the ink moves at once and nothing scales",
  ],
  keys: [
    ["→ ↑", "Half a step up"],
    ["← ↓", "Half a step down"],
    ["Home · End", "Lowest · highest"],
    ["Tab", "Enter and leave the group"],
  ],
  props: [
    ["Rating", "value, defaultValue, onValueChange", "Score from 0.5 to max"],
    ["onPreviewChange", "(value | null) => void", "The mark under the pointer, so you can say what it means before it is chosen"],
    ["max", "number = 5", "Number of marks"],
    ["step", "0.5 · 1", "Keyboard step; pointer entry is always whole marks"],
    ["size", "number = 22", "Mark size in px"],
    ["getValueLabel", "(value, max) => string", "Accessible name per value"],
    ["RatingDisplay", "value, max?, size?, label?", "Read-only, exact fractions"],
  ],
  motion: [
    ["Ink edge", "clip-path · 280 ms toward the pointer, 440 ms back · cubic-bezier(.2,.8,.12,1), from wherever it is; keyboard moves it at once"],
    ["Press", "chosen mark scale .9 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Outline", "hairline ink by stroke opacity · 280 ms on hover, 440 ms after"],
    ["Reduced motion", "no travel, no scale"],
  ],
  rules: [
    "Show the number or a word beside the marks; stars alone are hard to read exactly.",
    "Use RatingDisplay for averages; never use an input that the user can’t change.",
    "Name the group with aria-label or aria-labelledby.",
  ],
  usage: {
    imports: `import { Rating, RatingDisplay } from "@/components/moonlit/rating";`,
    code: `<Rating aria-label="Rate this proof" defaultValue={4} onValueChange={setScore} />
<RatingDisplay value={4.6} />`,
  },
};
