import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "plate",
  name: "Plate",
  kind: "Component",
  purpose: "A picture with its parts named in the margins, each with a fine line to it, as in an old encyclopaedia.",
  behaviour:
    "Say where each part is, and the names are set out down both sides, near what they name. No two lines cross, whatever the picture. Choose a name and its note opens under it; the others make room, and their lines go with them.",
  file: "registry/moonlit/plate.tsx",
  deps: [],
  states: [
    { id: "candle", label: "An engraving" },
    { id: "lemon", label: "A photograph" },
  ],
  checklist: [
    "Nothing to lay out: a name and a place for each part, and it finds the rest",
    "On a phone the parts are numbered on the picture and named in a list beneath",
    "One list, read out in the order you gave, with a button for each note",
    "Point at the picture and the name answers. Point at a name and the picture does",
    "Drawn in the page’s own ink. A second picture for the dark, if yours is a drawing",
    "Reduced motion: the lines are there, and the names move at once",
  ],
  keys: [["Tab", "To the next name"], ["Enter, Space", "Opens and closes its note"]],
  props: [
    ["src, alt, width, height", "string, string, number, number", "The picture"],
    ["night", "string", "The same drawing for a dark page"],
    ["parts", "{ name, at, note?, side? }[]", "at is [x, y] in shares of the picture, from the top left. side is \"left\" or \"right\", if you mind"],
    ["title", "ReactNode", "Under the picture"],
    ["defaultOpen", "number", "Which part is open to begin with"],
  ],
  motion: [
    ["The lines", "drawn from the picture to the name in 760 ms, 70 ms apart, when first seen"],
    ["Making room", "about 400 ms, from wherever they are"],
    ["Reduced motion", "none of these"],
  ],
  rules: [
    "Up to about twelve parts. More than that and it is two plates.",
    "Give the parts in an order worth hearing: top to bottom, or the order they are used.",
    "Names of one to three words. The sentence goes in the note.",
  ],
  usage: {
    imports: `import { Plate } from "@/components/moonlit/plate";`,
    code: `<Plate
  src="/candle.avif" alt="A lit candle in a candlestick" width={800} height={1111}
  title="Fig. 1. A candlestick"
  parts={[
    { name: "Flame", at: [0.5, 0.26], note: "Hottest at its edge." },
    { name: "Foot", at: [0.4, 0.88] },
  ]}
/>`,
  },
};
