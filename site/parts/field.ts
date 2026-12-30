import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "field",
  name: "Text field",
  kind: "Component",
  purpose: "Collects text, with a label, a hint and an error.",
  behaviour: "A line on a printed form: focus inks the baseline from the point you clicked, and a mistake gets a red-pencil wave under the typed text with the note below.",
  file: "registry/moonlit/input.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "signup", label: "Sign-up form" },
    { id: "states", label: "States" },
    { id: "message", label: "Longer writing" },
  ],
  checklist: [
    "Label, hint and error wired by Field (aria-describedby, aria-invalid)",
    "The wave sits under the typed text only and follows it as you edit",
    "The error stands in for the hint, so nothing below jumps",
    "Error reads as a sentence, not colour alone",
    "Disabled quiets the sheet and the rule",
    "Addons share one rule with the input",
    "On touch the field is 44 px tall with 16 px text, so iOS doesn’t zoom the page",
    "Reduced motion: the rule, wave and note only fade",
  ],
  keys: [
    ["Tab", "Focus; the rule inks from the start edge"],
    ["Enter", "Submit the form; the first mistake takes focus"],
  ],
  props: [
    ["Field", "Base UI Field.Root", "name, validate, invalid, disabled"],
    ["Input", "Base UI Input props", "className styles the frame; inputClassName the <input>"],
    ["InputGroup · InputAddon", "div · span", "Prefix, suffix or a button on one rule"],
    ["FieldError", "Base UI Field.Error", "Without children it shows the validate message"],
    ["Textarea", "textarea props", "For longer writing: it grows with the words. Same rule, no wave; in a Field its label, hint and error are said with it"],
  ],
  motion: [
    ["Focus rule", "2 px, scaleX 0 → 1 from the click point · 640 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off in 440 ms"],
    ["Hover rule", "hairline ink by opacity · in 280 ms, out 440 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Red-pencil wave", "stroke-dashoffset 1 → 0 · 640 ms · cubic-bezier(.5,0,.12,1), once each time the field turns invalid; fades in 220 ms when fixed"],
    ["Hint ↔ error", "one cell, crossfaded: hint out 220 ms, overlapping the note in 400 ms with a 3 px settle · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: [
    "Always pair an input with FieldLabel.",
    "Write errors as what happened and what to do: “Finish the domain, like studio.com.”",
    "Validate on submit, then let the field re-check as the person types; the wave follows their fix.",
  ],
  usage: {
    imports: `import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/moonlit/field";
import { Input } from "@/components/moonlit/input";`,
    code: `<Field name="email">
  <FieldLabel>Work email</FieldLabel>
  <Input type="email" autoComplete="email" placeholder="ana@studio.com" />
  <FieldDescription>Receipts and sign-in links go here.</FieldDescription>
  <FieldError />
</Field>`,
  },
};
