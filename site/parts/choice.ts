import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "choice",
  name: "Choice cards",
  kind: "Component",
  purpose: "Picks one option, or several, when each needs a sentence and a price to choose well.",
  behaviour: "Cards rest blind-embossed in the paper; the chosen one is pressed in with an ink edge and a pen check written in its corner.",
  file: "registry/moonlit/choice-cards.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "stock", label: "One choice" },
    { id: "finishes", label: "Several choices" },
  ],
  checklist: [
    "The whole card is the radio or checkbox; title is its name, description and meta its description",
    "Single: arrow keys move and choose, Tab leaves the group",
    "Multiple: Tab moves between cards, Space toggles",
    "The group is named with aria-label or aria-labelledby",
    "Arrow-key changes show the check at once; only a click or Space draws it",
    "Disabled cards, light and dark",
    "Reduced motion: no press, the check only fades",
  ],
  keys: [
    ["↑ ↓ ← →", "Move and choose (one choice)"],
    ["Space", "Choose, or toggle (several choices)"],
    ["Tab", "Leave the group (one choice), next card (several)"],
  ],
  props: [
    ["ChoiceCards", "Base UI RadioGroup props, or CheckboxGroup props with multiple", "value, defaultValue, onValueChange, name, disabled"],
    ["multiple", "boolean on ChoiceCards", "Checkbox cards instead of radio cards"],
    ["ChoiceCard value · title", "string · ReactNode", "title is the accessible name"],
    ["description · meta", "ReactNode", "The real difference, and a price or fact under a hairline"],
    ["disabled", "boolean on ChoiceCard", ""],
  ],
  motion: [
    ["Chosen", "emboss fades as the ink edge comes up · 360 ms · cubic-bezier(.2,.8,.12,1); opacity of pseudo-elements only"],
    ["Pen check", "drawn in 360 ms · cubic-bezier(.4,.1,.12,1), the last thing to finish; unchosen it fades in 220 ms; at once for the arrow keys"],
    ["Press", "card scale .985 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Hover", "ink edge to 20% and corner mark to 60% · in 280 ms, out 440 ms"],
  ],
  rules: [
    "Use choice cards when each option needs a description or a price; plain radios or checkboxes otherwise.",
    "Write a description that says what actually differs, not a restated title.",
    "Never put links or buttons inside a card: the whole card is one control.",
    "Two to four cards a row at most; let them stack on small screens.",
  ],
  usage: {
    imports: `import { ChoiceCard, ChoiceCards } from "@/components/moonlit/choice-cards";`,
    code: `<ChoiceCards defaultValue="uncoated" aria-label="Paper stock" className="sm:grid-cols-2">
  <ChoiceCard
    value="uncoated"
    title="Uncoated"
    description="Soft and toothy. Takes a pen; colour prints a little flatter."
    meta="£0.12 a sheet"
  />
  <ChoiceCard
    value="coated"
    title="Silk coated"
    description="Smooth and sealed. Sharper images; ink sits on top and smudges."
    meta="£0.16 a sheet"
  />
</ChoiceCards>`,
  },
};
