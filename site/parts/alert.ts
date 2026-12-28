import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "alert",
  name: "Alert",
  kind: "Component",
  purpose: "Keeps an important message in the page until it is dealt with.",
  behaviour:
    "The message is set against a short printed rule, its mark hanging in the margin with the kind named beside it; dismissed, it folds its height away so the text below closes up.",
  file: "registry/moonlit/alert.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "kinds", label: "Four kinds" },
    { id: "dismiss", label: "Dismissible" },
  ],
  checklist: [
    "Info, success, warning and error, each with its own icon; screen readers hear the word, and `label` prints it",
    "Colour is only a second cue: every kind has a different icon",
    "Polite role=\"status\" by default; role=\"alert\" only with urgent",
    "The next action sits beside the message, and drops under it in narrow spaces",
    "Optional dismiss: the height folds away and focus moves to the next control",
    "Reduced motion: a 120 ms fade, then it is gone",
  ],
  keys: [
    ["Tab", "To the action, then the dismiss button"],
    ["Enter / Space", "Dismiss, on the dismiss button"],
  ],
  props: [
    ["variant", "\"info\" | \"success\" | \"warning\" | \"error\"", "Sets the icon, the label and the ink"],
    ["title · children", "ReactNode", "The message, and an optional line of detail"],
    ["action", "ReactNode", "The next thing to do, e.g. <Button size=\"sm\" variant=\"secondary\">"],
    ["urgent", "boolean", "role=\"alert\": announced at once. Use sparingly"],
    ["onDismiss", "() => void", "Shows a dismiss button; called after the alert has folded away"],
    ["label · dismissLabel", "string", "The kind's word and the button's name, for other languages"],
  ],
  motion: [
    ["Dismiss", "the message fades in 220 ms while height (and margins) → 0 on the glide spring · 560 ms, nearly closed by 200; focus moves on at once"],
    ["Dismiss button", "Button's depth: the face sets 1 px deeper on pointerdown · 70 ms; back up 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Arrival", "none: alerts are persistent and are simply there"],
    ["Reduced motion", "dismiss is a 120 ms fade, then the space closes"],
  ],
  rules: [
    "Use it for a lasting condition on the page; use a toast for the outcome of an action.",
    "Write the title as the condition (“Plate 3 is below 300 ppi”), not the kind (“Warning!”).",
    "Give it one action at most. Use urgent only for problems that block the person now.",
    "In a stack, space alerts with margins rather than gap, so the space closes with the dismiss.",
  ],
  usage: {
    imports: `import { Alert } from "@/components/moonlit/alert";
import { Button } from "@/components/moonlit/button";`,
    code: `<Alert
  variant="warning"
  title="Plate 3 is below 300 ppi"
  action={<Button size="sm" variant="secondary">Replace image</Button>}
>
  At 220 ppi the photograph will print soft.
</Alert>`,
  },
};
