import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "consent",
  name: "Consent",
  kind: "Component",
  purpose: "Asks who may be told about a visit, in a way people can see and answer in one press.",
  behaviour:
    "Your visit is a dot, with a string to every company that would hear about it, by name. Say no and the strings are cut, and fall. Both answers are the same size and colour.",
  file: "registry/moonlit/consent.tsx",
  deps: ["@base-ui/react"],
  wide: true,
  states: [
    { id: "first", label: "First visit" },
    { id: "again", label: "Opened again" },
  ],
  checklist: [
    "Names everybody, and says how many, before asking",
    "Nothing is switched on to begin with, and the notice says that nothing has been sent",
    "“Tell nobody” is the first button, and is as large and as dark as the other",
    "Each kind has its own switch, and its strings answer at once",
    "Opened again, it shows what was chosen before, and it can be changed",
    "It doesn’t take the focus or cover the page with a shade",
    "The names are a real list; the drawing is only for the eye",
    "Reduced motion: strings are there or not there, and don’t fall",
  ],
  keys: [
    ["Tab", "Along the switches, then the two answers"],
    ["Space", "Switch one kind on or off"],
    ["Enter", "Answer"],
  ],
  props: [
    ["kinds", "{ id, label, why, hears }[]", "hears: the name of everybody who would be told"],
    ["onSave", "(choice) => void", "The answer for every kind, once the strings have fallen. Take the notice away then"],
    ["defaultChoice", "Record<id, boolean>", "What was chosen before"],
    ["title, says, visitLabel", "string", "The question, the line under it, and the name on the dot"],
    ["noLabel, yesLabel, someLabel", "string", "What the answers say"],
  ],
  motion: [
    ["Cut", "the two halves spring apart and fall under their own weight; gone in 1.25 s"],
    ["Tied", "the string is thrown across in 440 ms"],
    ["Goes", "0.9 s after the answer, so that it can be seen"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Send and keep nothing until onSave has been called.",
    "List every company. If the list is too long to show, that is worth knowing.",
    "Never make “no” smaller, paler or further away.",
    "Keep a way to open it again in sight on every page.",
    "This is the notice, not the law: have somebody check what yours must say.",
  ],
  usage: {
    imports: `import { Consent } from "@/components/moonlit/consent";`,
    code: `{!answered && (
  <Consent
    className="fixed inset-x-3 bottom-3 mx-auto max-w-3xl"
    kinds={[
      { id: "count", label: "Counting visits", why: "So we know what people read", hears: ["Tallyfield"] },
      { id: "adverts", label: "Adverts", why: "They follow you to other sites", hears: ["Shoutabout", "Followabout"] },
    ]}
    onSave={(choice) => remember(choice)}
  />
)}`,
  },
};
