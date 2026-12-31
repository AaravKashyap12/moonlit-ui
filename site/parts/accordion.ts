import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "accordion",
  name: "Accordion",
  kind: "Component",
  purpose: "Reveals answers on demand.",
  behaviour:
    "It answers before you open it. Each answer in one short sentence already stands beside its question. Open the sheet and that sentence moves down to lead the full answer; close it and it goes back.",
  file: "registry/moonlit/accordion.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "stack", label: "Stack" },
    { id: "flush", label: "Flush" },
  ],
  checklist: [
    "Heading and button semantics",
    "One or several open (multiple)",
    "Height animates to Base UI’s measured value",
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
    ["glance", "string on AccordionItem", "The answer in one short sentence: beside the question while closed, at the head of the answer when open"],
    ["hiddenUntilFound", "boolean = true", "The browser’s own search looks inside closed items, and opens the one it finds"],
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
    ["Glance", "turns a corner, so it never crosses the question: down, then across · 480 ms; where it needs two lines it changes places in a fade"],
    ["Fold mark", "vertical stroke scaleY 1 → 0 · 360 ms · cubic-bezier(.2,.8,.12,1); mark presses to .96 on pointerdown"],
  ],
  rules: ["Make the glance a true answer, not a teaser. If most people can stop there, it has done its job.", "Keep it under about forty characters; on a phone it is cut short rather than wrapped.", "Write the trigger as the question the reader has.", "Keep answers short; link out for anything longer than a paragraph."],
  usage: {
    imports: `import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/moonlit/accordion";`,
    code: `<Accordion defaultValue={["reminders"]}>
  {/* glance: the answer in one short sentence, there before it is opened */}
  <AccordionItem value="reminders" glance="Day 3 and day 10 after the due date.">
    <AccordionTrigger>When does a reminder go out?</AccordionTrigger>
    <AccordionPanel>It’s sent at 09:00 in your client’s time zone, and stops as soon as they pay.</AccordionPanel>
  </AccordionItem>
  <AccordionItem value="partial" glance="Yes, in as many parts as they like.">
    <AccordionTrigger>Can a client pay in part?</AccordionTrigger>
    <AccordionPanel>Each payment is recorded against the invoice, and the open balance updates on its own.</AccordionPanel>
  </AccordionItem>
</Accordion>`,
  },
};
