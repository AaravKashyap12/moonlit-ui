import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "accordion",
  name: "Accordion",
  kind: "Component",
  purpose: "Reveals answers on demand.",
  behaviour: "Closed items sit as one stack of sheets; the open one lifts off as its own sheet, and its + folds flat into a minus.",
  file: "registry/moonlit/accordion.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "stack", label: "Stack" },
    { id: "flush", label: "Flush" },
  ],
  checklist: [
    "Heading and button semantics",
    "One or several open (multiple)",
    "Height animates to Base UI's measured value",
    "Text never blurs or scales",
    "The minus reads without motion",
    "Instant under reduced motion",
  ],
  keys: [
    ["Enter / Space", "Open or close"],
    ["↑ ↓", "Move between headings"],
    ["Home / End", "First or last heading"],
  ],
  props: [
    ["variant", "stack · flush", "stack lifts the open sheet; flush is hairline rows"],
    ["multiple", "boolean on Accordion", ""],
    ["defaultValue / value", "string[] on Accordion", "Item values that are open"],
  ],
  motion: [
    ["Open", "height and 4 px lift together on the glide spring · 700 ms, nearly there by 300"],
    ["Close", "the same spring back, so one sheet opening as another closes leaves the stack still; reverses mid-way"],
    ["Corners", "round on the same spring; square off in 220 ms, flat before the gap closes"],
    ["Shadow", "a pseudo-element crossfading over 400 ms"],
    ["Answer", "comes up over 400 ms, 80 ms behind the sheet; out in 220 ms"],
    ["Fold mark", "vertical stroke scaleY 1 → 0 · 360 ms · cubic-bezier(.2,.8,.12,1); mark presses to .96 on pointerdown"],
  ],
  rules: ["Write the trigger as the question the reader has.", "Keep answers short; link out for anything longer than a paragraph."],
  usage: {
    imports: `import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/moonlit/accordion";`,
    code: `<Accordion defaultValue={["reminders"]}>
  <AccordionItem value="reminders">
    <AccordionTrigger>When does a reminder go out?</AccordionTrigger>
    <AccordionPanel>On day 3 and day 10 after the due date, at 09:00 in your client’s time zone.</AccordionPanel>
  </AccordionItem>
  <AccordionItem value="partial">
    <AccordionTrigger>Can a client pay in part?</AccordionTrigger>
    <AccordionPanel>Yes. Each payment is recorded against the invoice, and the open balance updates on its own.</AccordionPanel>
  </AccordionItem>
</Accordion>`,
  },
};
