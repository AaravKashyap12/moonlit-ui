import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "empty",
  name: "Empty state",
  kind: "Component",
  purpose: "Says why a place is empty and offers one way forward.",
  behaviour: "A one-ink hairline drawing draws itself in above one clear next step; when the reason changes, its shapes morph into the new scene and the copy crossfades in place.",
  file: "registry/moonlit/empty-state.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "first", label: "Self-drawing" },
    { id: "reasons", label: "Morphing" },
  ],
  checklist: [
    "Callers pass a reason (empty, no-results, error) and a recovery action",
    "The drawing is decorative; the title and description carry the meaning",
    "A changed reason is announced politely, and focus on the old action moves to the new one",
    "Nothing shifts: the copy crossfades in one grid cell",
    "Shapes retarget mid-morph with their velocity; changing your mind never restarts",
    "Reduced motion: no drawing, no travel; scenes crossfade in 120 ms",
    "sm size for table bodies and side panels",
  ],
  keys: [],
  props: [
    ["reason", "“empty” | “no-results” | “error”", "Picks the drawing; change it to morph"],
    ["title", "ReactNode", "One plain line"],
    ["description", "ReactNode", "Why, and what the action does"],
    ["action", "ReactNode", "The one next step, usually a Button"],
    ["secondary", "ReactNode", "A quieter option"],
    ["draw", "boolean = true", "Self-draw on first appearance"],
    ["size", "“md” | “sm”", ""],
    ["level", "2 | 3 | 4 = 3", "Heading level"],
  ],
  motion: [
    ["Self-draw", "each line 860 ms ease-in-out, 90 ms apart, from 60 ms; the paper fill arrives over the last 30% of each line"],
    ["Copy enters", "opacity, 6 px rise, 2 px blur clearing · 640 ms · cubic-bezier(.2,.8,.12,1), 240 ms in, while the pen is still moving; action 100 ms later"],
    ["Morph", "point-list spring k140 c22 (~750 ms, ζ 0.94), keeps velocity; 35 ms stagger, six at most"],
    ["Details", "lines wipe in 200 ms, then re-ink in 520 ms ease-out as they arrive"],
    ["Ink fades", "in 420 ms, out 260 ms"],
    ["Copy swap", "out 220 ms (opacity, scale .985, 2 px blur) · in spring 420 ms, 6 px rise"],
  ],
  rules: [
    "Pick the reason honestly: a search with no matches is not an empty library, and a failure is not either.",
    "Give exactly one primary action; anything else is secondary.",
    "Keep the search query or the error cause in the description so people can act on it.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { EmptyState } from "@/components/moonlit/empty-state";`,
    code: `<EmptyState
  reason="no-results"
  title="No invoices match “Halden”"
  description="Check the spelling, or search by invoice number instead."
  action={<Button variant="secondary">Clear search</Button>}
/>`,
  },
};
