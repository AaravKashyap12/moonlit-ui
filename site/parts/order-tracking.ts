import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "order-tracking",
  name: "Order tracking",
  kind: "Section",
  wide: true,
  purpose: "Where a parcel is, and everything you have said about when it would come.",
  behaviour:
    "Each time you gave stays where it was, one under another on the same days, and the space between them narrows to an hour. If one passes and nothing has come, it is marked, and the page says so. When the parcel arrives, a line goes up through all of them, and each one was kept or it wasn't.",
  file: "registry/moonlit/order-tracking.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "coming", label: "On its way" },
    { id: "late", label: "Late, with a new time" },
    { id: "overdue", label: "Late, with none" },
    { id: "arrived", label: "Here" },
  ],
  checklist: [
    "A promise that was broken stays on show, and is called broken",
    "The day it should come has five times the room, so an hour can be seen",
    "When it is late and nobody knows why, it says that too",
    "Asking for another day becomes one more line, and can be taken back",
    "Read aloud, it is a list: when it was said, what was said, and if it was kept",
  ],
  keys: [["Tab", "What to do if nobody answers, another day, the phone"]],
  props: [
    ["promises", "OrderPromise[]", "Each one: when it was said, from, to, what had just happened, and why"],
    ["arrived, arrivedNote", "Date, string", "When it came, and where it was left"],
    ["now", "Date", "Left out, it follows the clock"],
    ["places, onPlaceChange", "string[]", "What to do if nobody answers"],
    ["onDayChange", "(day | null) => void", "null takes the choice away"],
    ["parcel, number, phone, locale", "string", ""],
  ],
  motion: [
    ["A new promise", "draws in below, and the days make room · 760 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The line for now", "follows the clock"],
    ["Reduced motion", "everything is in its new place at once"],
  ],
  rules: [
    "Send every estimate you made, and not only the last. That is the whole of it.",
    "Say why in plain words: “eleven doors before yours”, not “out for delivery”.",
    "If you were wrong, let it say so. People forgive late sooner than they forgive quiet.",
  ],
  usage: {
    imports: `import { OrderTracking } from "@/components/moonlit/order-tracking";`,
    code: `<OrderTracking
  parcel="A notebook and two pencils"
  number="SH 4410 27"
  promises={[
    { said: new Date("2027-01-12T14:02"), from: new Date("2027-01-14T08:00"), to: new Date("2027-01-18T18:00"), when: "When you paid" },
    { said: new Date("2027-01-15T08:50"), from: new Date("2027-01-15T11:10"), to: new Date("2027-01-15T12:10"), when: "When the van set out", why: "There are eleven doors before yours." },
  ]}
/>`,
  },
};
