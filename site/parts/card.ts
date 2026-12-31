import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "card",
  name: "Card",
  kind: "Component",
  purpose: "Groups related content on one sheet.",
  behaviour: "Interactive cards sit on a paper stack: on hover or focus the sheet lifts 2 px and the next sheet shows about 3 px beneath it.",
  file: "registry/moonlit/card.tsx",
  deps: ["class-variance-authority"],
  states: [
    { id: "stack", label: "Paper stack" },
    { id: "stat", label: "Stat" },
  ],
  checklist: [
    "Whole card clickable through one named link",
    "Focus anywhere inside lifts it; keyboard focus on the link rings the sheet",
    "The lift never moves layout: transform and opacity only, and it reverses mid-way",
    "Nested radius for inset media",
    "Reduced motion: the sheet beneath shows without the lift",
  ],
  keys: [
    ["Tab", "Focus the card’s link; the sheet lifts"],
    ["Enter", "Open it"],
  ],
  props: [
    ["variant", "default · muted · interactive", "interactive sits on the stack"],
    ["CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardMedia", "", ""],
    ["CardLink", "a", "Stretches over the card"],
  ],
  motion: [
    ["Lift", "−2 px · 400 ms up, 440 ms back down · cubic-bezier(.2,.8,.12,1)"],
    ["Sheet beneath", "slides 3 px down and fades in with the lift; transform and opacity only"],
    ["Arrow", "nudges 1 px up and right · 640 ms, the last thing to settle"],
  ],
  rules: [
    "Put one link per interactive card, through CardLink.",
    "Keep buttons out of an interactive card; the whole sheet is the link.",
  ],
  usage: {
    imports: `import { Card, CardContent, CardDescription, CardHeader, CardLink, CardTitle } from "@/components/moonlit/card";`,
    code: `<Card>
  <CardHeader>
    <CardDescription>Outstanding</CardDescription>
    <CardTitle>$18,240</CardTitle>
  </CardHeader>
  <CardContent>12 invoices, 3 overdue</CardContent>
</Card>

<Card variant="interactive">
  <CardHeader>
    <CardTitle>
      <CardLink href="/projects/northfield">Northfield rebrand</CardLink>
    </CardTitle>
    <CardDescription>48 files · edited today</CardDescription>
  </CardHeader>
</Card>`,
  },
};
