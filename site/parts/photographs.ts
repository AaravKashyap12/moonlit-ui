import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "photographs",
  name: "A year of photographs",
  kind: "Section",
  wide: true,
  purpose: "Every photograph of a year in its own colour, and how many of them are the same one.",
  behaviour:
    "Each is a small square in the colour it mostly is, stood in the week it was taken, so that a year goes from grey to green to a fortnight of blue. Point at one and it says what it was, and how many more there are of it. Keep one of each, and the tall weeks come down to what there was to see.",
  file: "registry/moonlit/photographs.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "all", label: "All of them" },
    { id: "one", label: "One of each" },
  ],
  checklist: [
    "Keeps the one that was looked at again, or else the first",
    "Nothing is deleted here: it tells you which it would keep and which it would put away",
    "Thousands of them move at once and stay smooth, as they are drawn on one canvas",
    "The arrow keys go from one thing to the next, and not through eleven of the same boat",
    "Works from colours alone, so no picture has to leave the phone",
  ],
  keys: [
    ["← →", "From one thing to the next"],
    ["Page up · Page down", "Twenty five at a time"],
  ],
  props: [
    ["photographs", "Photograph[]", "id, at, colours, same for the ones that are alike, of, size, seen"],
    ["from", "Date", "The first day of the year"],
    ["onKeep", "(kept, put) => void", "Which ids it would keep, and which it would put away"],
    ["locale", "string", ""],
  ],
  motion: [
    ["The same ones", "go, and the rest come down, week after week · 1.3 s · quartic out, and it can be turned back half way"],
    ["Reduced motion", "they are simply down"],
  ],
  rules: [
    "Work out the colour from a small copy, eight squares across. Nobody can tell.",
    "Let them look through what it would put away before anything goes.",
  ],
  usage: {
    imports: `import { Photographs } from "@/components/moonlit/photographs";`,
    code: `<Photographs
  from={new Date("2026-01-01")}
  photographs={[
    { id: "1", at: new Date("2026-07-14T10:02"), colours: ["#4f9fc4", "#2f7a9e"], same: "boat", of: "The boat", size: 4.1e6 },
    { id: "2", at: new Date("2026-07-14T10:03"), colours: ["#519fc2", "#2f799c"], same: "boat", of: "The boat", size: 4.3e6, seen: true },
  ]}
  onKeep={(kept, put) => review(put)}
/>`,
  },
};
