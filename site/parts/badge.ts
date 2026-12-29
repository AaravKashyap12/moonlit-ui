import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "badge",
  name: "Badge",
  kind: "Component",
  purpose: "Says where something stands, in a word.",
  behaviour: "A small moon before the word waxes as the work goes on: a ring for a draft, a crescent once it’s sent, half when it’s been read, full when it’s done. When the status changes, the light moves across to its new place.",
  file: "registry/moonlit/badge.tsx",
  deps: ["class-variance-authority"],
  states: [
    { id: "status", label: "Status" },
    { id: "tones", label: "Tones" },
  ],
  checklist: [
    "Progress is told by the shape of the moon, so it reads without colour",
    "The word carries the meaning; the moon is hidden from screen readers",
    "Every tone meets 4.5:1 on its own ground, in light and dark",
    "Runs on the server: no client code of its own",
    "Reduced motion: the moon is simply in its new phase",
  ],
  keys: [],
  props: [
    ["children", "ReactNode", "One or two words"],
    ["phase", "number, 0–1", "Draws the moon: 0 new, 0.25 crescent, 0.5 half, 1 full. Leave it out for a plain label"],
    ["tone", "neutral · success · warning · destructive", "neutral by default"],
    ["appearance", "soft · solid · outline", "soft by default"],
    ["size", "sm · md", "20 or 24 px tall"],
    ["badgeVariants", "function", "The same classes, for a link that looks like a badge"],
  ],
  motion: [
    ["Moon", "the edge of the light moves to the new phase · 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Tone", "ground and ink change over 400 ms"],
    ["Reduced motion", "both change at once"],
  ],
  rules: [
    "Keep it to one or two words, written normally, never in capitals.",
    "Use phase for steps that follow one another. For things that don’t, such as Paused or Failed, leave it out and use a tone.",
    "Say what changed in a live region if the reader has to know at once; a badge is silent.",
    "For a final mark on a document, use Stamp. For something to click or remove, use a button or Tag input.",
  ],
  usage: {
    imports: `import { Badge } from "@/components/moonlit/badge";`,
    code: `<Badge phase={0}>Draft</Badge>
<Badge phase={0.25}>Sent</Badge>
<Badge phase={0.5}>Viewed</Badge>
<Badge phase={1} tone="success">Paid</Badge>
<Badge tone="destructive">Overdue</Badge>`,
  },
};
