import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "contact",
  name: "Contact page",
  kind: "Section",
  wide: true,
  purpose: "How to reach somebody, and the hour you would hear from them.",
  behaviour:
    "Everybody who answers has a line with the hours they are at their desk, in the reader's own time. Another goes from when you write to when you would hear, worked out from how long it took last month and leaving out the nights. Slide when you write, or choose another way, and it follows. The button says the hour.",
  file: "registry/moonlit/contact.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "day", label: "In the afternoon" },
    { id: "night", label: "On a Friday night" },
    { id: "failed", label: "It didn’t go" },
  ],
  checklist: [
    "Says how long nine in ten had to wait, as well as what's usual",
    "Knows that nobody answers at night, or on a Sunday",
    "If nobody is there to pick up, says until when",
    "What was written is kept if it doesn't go",
    "Rounds to five minutes, as nobody could promise better",
  ],
  keys: [
    ["← →", "A quarter of an hour, on the line"],
    ["Page up · Page down", "Three hours"],
  ],
  props: [
    ["people", "ContactPerson[]", "id, name, and when they are there on each day of the week"],
    ["ways", "ContactWay[]", "label, the usual wait and the longest in minutes, and tel for one that rings"],
    ["onSend", "({ email, text, way }) => Promise", "Throw an Error, and what it says is shown"],
    ["now, title, locale", "", ""],
  ],
  motion: [
    ["The line", "goes to its new hour · 460 ms, or 120 ms under a hand · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "it is there"],
  ],
  rules: [
    "Work the waits out every night from what really happened. If they get longer, let it say so.",
    "Give the hours in the reader's own time, wherever you are.",
  ],
  usage: {
    imports: `import { Contact } from "@/components/moonlit/contact";`,
    code: `<Contact
  now={new Date()}
  people={[
    { id: "1", name: "Ines", there: (day) => (day % 6 ? [[8, 12.5], [13.5, 16.5]] : []) },
    { id: "2", name: "Tomas", there: (day) => (day % 6 ? [[10, 18.5]] : []) },
  ]}
  ways={[
    { id: "write", label: "Write", usual: 95, most: 260 },
    { id: "ring", label: "Ring", usual: 4, most: 11, tel: "0117 496 0000" },
  ]}
  onSend={(message) => fetch("/api/contact", { method: "POST", body: JSON.stringify(message) })}
/>`,
  },
};
