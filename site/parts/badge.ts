import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "badge",
  name: "Badge",
  kind: "Component",
  purpose: "Says where something stands, in a word.",
  behaviour: "The moon says how things stand by its shape. It waxes as the work goes on, is full when it’s done and wanes when time is running out. While something is being done, it turns.",
  file: "registry/moonlit/badge.tsx",
  deps: ["class-variance-authority"],
  states: [
    { id: "status", label: "Status" },
    { id: "moons", label: "Every moon" },
    { id: "tones", label: "Tones" },
  ],
  checklist: [
    "Every state has its own shape, so it reads without colour",
    "Late, on hold and void are marks people already know, cut from the same disc",
    "The word carries the meaning; the moon is hidden from screen readers",
    "Every tone meets 4.5:1 on its own ground, in light and dark",
    "Runs on the server: no client code of its own",
    "Reduced motion: the moon is simply in its new phase, and a busy one stands at half",
  ],
  keys: [],
  props: [
    ["children", "ReactNode", "One or two words"],
    ["phase", "number, 0–2", "The moon: 0 new, 0.5 half, 1 full. Past 1 it wanes: 1.5 half gone, 1.75 nearly out. Leave it out for a plain label"],
    ["mark", "late · hold · void", "A mark in place of a phase"],
    ["busy", "boolean", "Work is going on, for who knows how long: the moon turns"],
    ["tone", "neutral · success · warning · destructive", "neutral by default"],
    ["appearance", "soft · plain · solid · outline", "soft by default. plain has no box, and keeps the colour to the moon"],
    ["size", "sm · md", "20 or 24 px tall"],
    ["Moon", "phase, mark, busy", "The moon by itself, in the colour of the text around it. Size it with a class"],
    ["badgeVariants", "function", "The same classes, for a link that looks like a badge"],
  ],
  motion: [
    ["Moon", "the edge of the light moves to the new phase · 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Busy", "the moon turns once every 3 s, each quarter on a sine, so it looks round"],
    ["Tone", "ground and ink change over 400 ms"],
    ["Reduced motion", "both change at once"],
  ],
  rules: [
    "Keep it to one or two words, written normally, never in capitals.",
    "In a table or a list use plain. A column of coloured boxes is louder than the names beside it. Keep soft for one badge by a title.",
    "Use phase for steps that follow one another, and for time running out. Use mark for work that has left that path.",
    "Say what changed in a live region if the reader has to know at once; a badge is silent.",
    "For a final mark on a document, use Stamp. For something to click or remove, use a button or Tag input.",
  ],
  usage: {
    imports: `import { Badge } from "@/components/moonlit/badge";`,
    code: `<Badge phase={0}>Draft</Badge>
<Badge phase={0.5}>Viewed</Badge>
<Badge phase={1} tone="success">Paid</Badge>
<Badge busy>Printing</Badge>

{/* in a table or a list: no box, and the colour kept to the moon */}
<Badge appearance="plain" phase={1.75}>Nine days left</Badge>
<Badge appearance="plain" mark="late" tone="destructive">Overdue</Badge>
<Badge appearance="plain" mark="hold" tone="warning">On hold</Badge>`,
  },
};
