import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "owed",
  name: "What you are owed",
  kind: "Section",
  wide: true,
  purpose: "A year of bills by how long each was kept, for anybody who works for themselves.",
  behaviour:
    "Each bill is a slab as thick as the money and as long as the customer held on to it, lying on the one before. The pale part is the time you gave them, the amber is what they took. Give them fewer days, and the pile draws in, with everybody as late as they always are. Underneath are the ones still out, and when to expect them.",
  file: "registry/moonlit/owed.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "sooner", label: "Asked for in 14 days" },
    { id: "paid", label: "All of it paid" },
  ],
  checklist: [
    "Says what is out on an ordinary day, as well as today",
    "Knows how late each customer usually is, and says when to expect the money",
    "Doesn't pretend that asking sooner makes people punctual",
    "Point at any slab for whose it was and how long they kept it",
    "Asking again is one press, and says that you have",
  ],
  keys: [
    ["↑ ↓", "From one bill to the next"],
    ["← →", "Days, on the slider"],
  ],
  props: [
    ["bills", "OwedBill[]", "id, who, what, amount, sent, and paid if it has been"],
    ["days", "number = 30", "How long you give them"],
    ["sooner", "number = 14", "What the button chooses"],
    ["onAsk", "(bill) => void", "Ask for it again"],
    ["onDaysChange", "(days) => void", ""],
    ["now, currency, locale", "", ""],
  ],
  motion: [
    ["The slabs", "draw in from the first to the last · 0.9 s · cubic-bezier(.2,.8,.12,1)"],
    ["Under a hand", "they keep up with it"],
    ["Reduced motion", "they are as long as they would be"],
  ],
  rules: [
    "Count from the day it was sent, not from the day it was due.",
    "Don't send anything without being asked. The reminder is theirs to press.",
  ],
  usage: {
    imports: `import { Owed } from "@/components/moonlit/owed";`,
    code: `<Owed
  days={30}
  now={new Date()}
  bills={[
    { id: "1", who: "Halden Bakery", what: "Labels", amount: 480, sent: new Date("2026-10-02"), paid: new Date("2026-10-21") },
    { id: "2", who: "Port of Aske", what: "A map", amount: 2600, sent: new Date("2026-11-04") },
  ]}
  onAsk={(bill) => remind(bill.id)}
/>`,
  },
};
