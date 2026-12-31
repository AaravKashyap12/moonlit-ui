import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "woodblock",
  name: "Woodblock",
  kind: "Component",
  purpose: "Prints a photograph one ink at a time, and lets you lift any ink or change it.",
  behaviour:
    "The picture is separated into a few inks of its own and printed palest first, each a hair out of register. Point at an ink to see its block alone, lift one off, or change it and the whole picture is in new colours.",
  file: "registry/moonlit/woodblock.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "lemons", label: "Lemons" },
    { id: "inks", label: "Other inks" },
    { id: "bare", label: "Four inks, no controls" },
  ],
  checklist: [
    "Any photograph. It is separated in the browser, in about a tenth of a second",
    "The inks are a radio group: arrow keys go along them, and show each block alone",
    "The inks it finds are handed to you: a palette from a picture",
    "The photograph is still there underneath, with your alt text, to save, drag and search for",
    "Finished when you first see it. Then it lifts one ink by itself, once, and puts it back",
    "From a site that can’t be read, or without WebGL, the photograph is shown as it is",
    "Drawn only while something changes. Reduced motion: nothing lifts by itself",
  ],
  keys: [
    ["→ ←", "The next · last ink, seen alone"],
    ["Tab", "To Change, Lift and Print"],
  ],
  props: [
    ["src, alt, width, height", "string, string, number, number", "The picture"],
    ["count", "number = 6", "How many inks, 3 to 8"],
    ["inks", "string[]", "Your own inks, palest first. Its own when left out"],
    ["onInks", "(inks) => void", "The inks found in it, as #rrggbb, palest first"],
    ["controls", "boolean = true", "The inks underneath"],
    ["reveal", "boolean = false", "Prints it ink by ink as it comes into view"],
    ["hint", "boolean = true", "Lifts one ink and puts it back, once, when it is first seen"],
  ],
  motion: [
    ["Each ink", "rubbed on from a corner in 700 ms, the next 400 ms behind it"],
    ["Lifting, changing, seeing one alone", "about 400 ms, from wherever it is"],
    ["Reduced motion", "no printing, and changes at once"],
  ],
  rules: [
    "Best with a picture of a few clear shapes. A crowd turns to crumbs.",
    "Give inks in the order it found them, palest first, and keep the darkest dark.",
    "To show a photograph as it is, use Picture.",
  ],
  usage: {
    imports: `import { Woodblock } from "@/components/moonlit/woodblock";`,
    code: `<Woodblock src="/lemons.avif" alt="Lemons in a bowl" width={1800} height={1200} />`,
  },
};
