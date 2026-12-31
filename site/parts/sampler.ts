import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "sampler",
  name: "Sampler",
  kind: "Component",
  purpose: "Thanks everyone who helped with one picture in cross-stitch. Each stitch is a person.",
  behaviour:
    "What is still to be sewn is printed faintly on the cloth, so the picture is also how far there is to go. When somebody joins, the needle makes their stitch. Point at a stitch to see whose it is, or look for a name and find where it was sewn.",
  file: "registry/moonlit/sampler.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "growing", label: "Still being sewn" },
    { id: "done", label: "Finished" },
    { id: "small", label: "A small one" },
  ],
  checklist: [
    "The picture is written in letters, a letter to a stitch, so anyone can draw one",
    "Find a name: the rest of the picture goes pale, and Enter goes to the next of that name",
    "By keyboard: along the stitches and up and down the rows, each read out with its name",
    "The last few stitches are sewn as it comes into view, and every new one after that",
    "Drawn only when something changes, in the one WebGL context small pictures share",
    "Without WebGL: plain crosses. Reduced motion: stitches are simply there",
  ],
  keys: [
    ["→ ←", "The next, the last stitch"],
    ["↑ ↓", "The row above, the row below"],
    ["Home, End", "The first and the newest"],
    ["Enter", "In the field: the next of that name. With Shift, the one before"],
  ],
  props: [
    ["pattern", "string[]", "The picture: a string to a row, a letter to a stitch. A space or a full stop is bare cloth"],
    ["inks", "Record<string, string>", "The thread for each letter"],
    ["people", "{ name, note? }[]", "Everyone so far, in the order they came"],
    ["count", "number", "How many so far, if you don’t have a name for each"],
    ["label", "string", "What the picture is, for people who can’t see it"],
    ["unit", "[string, string] = [\"person\", \"people\"]", "What is counted: one, and more than one"],
    ["find", "boolean = true", "The field for finding a name"],
    ["--moon-sampler-cotton", "CSS colour", "The cloth"],
  ],
  motion: [
    ["A stitch", "250 ms, one leg and then the other. Many at once take no more than about 2.5 s"],
    ["Finding a name", "the rest goes pale over about 400 ms"],
    ["Reduced motion", "no sewing"],
  ],
  rules: [
    "The number of stitches is the goal: draw a picture with as many as the people you hope for.",
    "Ask before you print a name. Leave the ones who said no out of people, and count them with count.",
    "Up to about 90 stitches across. More than that and nobody can point at theirs.",
  ],
  usage: {
    imports: `import { Sampler } from "@/components/moonlit/sampler";`,
    code: `<Sampler
  label="A heart"
  pattern={[".r.r.", "rrrrr", ".rrr.", "..r.."]}
  inks={{ r: "#d5343f" }}
  people={[{ name: "Amina", note: "Leeds" }, { name: "Tomas" }]}
/>`,
  },
};
