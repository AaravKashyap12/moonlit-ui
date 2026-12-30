import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "fitted",
  name: "Fitted headline",
  kind: "Component",
  purpose: "Sets a headline so every line fills the width and every stroke is the same thickness.",
  behaviour:
    "It chooses where to break for the width there is, sets the big lines lighter so their strokes match the small ones, and packs the lines by their ink. Change the width and the words travel to their new lines.",
  file: "registry/moonlit/fitted.tsx",
  deps: [],
  states: [
    { id: "poster", label: "Poster" },
    { id: "page", label: "A long one" },
  ],
  checklist: [
    "A real heading with real text: it can be selected, copied, searched and read aloud",
    "Left and right edges line up by the ink of the letters, not the space round them",
    "Works at any width, down to a phone, and with one word or thirty",
    "Any typeface. A variable one matches the strokes exactly; otherwise it takes the nearest weight there is",
    "An ordinary balanced headline until the script has run, and set again when the typeface arrives",
    "Reduced motion: words are in their new places at once",
  ],
  keys: [],
  props: [
    ["children", "string", "The words. \"\\n\" forces a break"],
    ["as", "\"h1\" · \"h2\" · \"h3\" · \"p\" · \"div\"", "The element. h2 if left out"],
    ["weight", "number = 720", "Weight of the smallest line. The rest are set lighter to match it"],
    ["scale", "number = 1", "Larger letters and more lines, or smaller and fewer"],
    ["gap", "number = 1.5", "Space between lines, in strokes"],
    ["tracking", "number = -0.035", "Letter spacing, in ems"],
  ],
  motion: [
    ["A word changing lines", "620 ms · cubic-bezier(.2,.8,.12,1), from wherever it is"],
    ["While the width changes", "nothing is animated: the size follows at once"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "One a page, and short: three to nine words make the best shapes.",
    "Give it a box with a width of its own. It takes as much height as it needs.",
    "Sentence case reads better than capitals: the tails are what let the lines lock together.",
  ],
  usage: {
    imports: `import { Fitted } from "@/components/moonlit/fitted";`,
    code: `<Fitted as="h1">Good bread is mostly a matter of waiting</Fitted>`,
  },
};
