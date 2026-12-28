import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "button",
  name: "Button",
  kind: "Component",
  purpose: "Starts an action.",
  behaviour: "Printed out of register: a hairline second impression drifts into place on hover or focus, and a press sets the face 1 px deeper.",
  file: "registry/moonlit/button.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "variants", label: "Variants" },
    { id: "sizes", label: "Sizes" },
    { id: "loading", label: "Loading" },
    { id: "disabled", label: "Disabled" },
  ],
  checklist: ["Hover, focus-visible and press", "Loading keeps its width and sets aria-busy", "Disabled drops the second impression", "Icon-only sizes with a label", "44 px hit area on touch", "Instant under reduced motion"],
  keys: [
    ["Tab", "Focus, which also brings it into register"],
    ["Enter / Space", "Activate"],
  ],
  props: [
    ["variant", "primary · brand · secondary · outline · ghost · link · destructive", "primary, brand, secondary and destructive carry the second impression"],
    ["size", "sm · md · lg · icon-sm · icon · icon-lg", "md is 36 px"],
    ["register", "boolean = true", "Set false to drop the second impression"],
    ["loading", "boolean", "Drifts the second impression instead of showing a spinner"],
  ],
  motion: [
    ["Into register", "2 px → 0 · 640 ms · cubic-bezier(.2,.8,.12,1): most of the way in the first 160 ms, then it seats"],
    ["Press", "on pointerdown the face sets 1 px deeper and its outer shadow collapses · 70 ms; back up 260 ms · cubic-bezier(.2,.8,.12,1). The hit area never moves"],
    ["Hover", "colour in 280 ms, out 440 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Loading drift", "1.8 s loop, 1.5 px orbit"],
    ["Reduced motion", "every change is instant and the loading plate holds still"],
  ],
  rules: ["Use one primary button per view.", "Keep labels to a verb and an object: “Send invoice”.", "Use `buttonVariants` for links that look like buttons; links carry no second impression."],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";`,
    code: `<Button>Send invoice</Button>
<Button variant="secondary">Save draft</Button>
<Button loading>Sending invoice</Button>`,
  },
};
