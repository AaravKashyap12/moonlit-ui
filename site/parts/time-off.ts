import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "time-off",
  name: "Days off",
  kind: "Section",
  wide: true,
  purpose: "A team’s holidays for a year, and what to do about the days nobody has booked.",
  behaviour:
    "Every day somebody is owed is a square: on the week they took it, or in a pile at the end of their row if they haven’t. The number is how many will be lost when the year ends. Spread them out, and each pile goes to the weeks that are left, whole weeks first, with never more than two people away. Then put it to them.",
  file: "registry/moonlit/time-off.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "was", label: "As it is" },
    { id: "spread", label: "Spread out" },
    { id: "one", label: "Only one away at once" },
  ],
  checklist: [
    "Shows who isn’t away, which a calendar of leave can’t",
    "Says who hasn’t had a whole week since the summer",
    "Books nothing: it puts it to them",
    "Any that can’t be fitted in stay in the pile, and are still counted",
    "Point at a week to hear who is away",
  ],
  keys: [["Tab", "To the button, and to put it to them"]],
  props: [
    ["people", "TeamPerson[]", "id, name, how many days they are owed, and every day taken or booked"],
    ["from, until", "Date", "The year they are counted in"],
    ["together", "number = 2", "How many can be away on one day"],
    ["onSuggest", "(days) => void", "The days it would put to each of them"],
    ["now, locale", "Date, string", ""],
  ],
  motion: [
    ["The squares", "go from the pile to their weeks, one after another · 0.9 s · cubic-bezier(.42,0,.1,1), and back"],
    ["Reduced motion", "they are there"],
  ],
  rules: [
    "Show it in January, while something can still be done.",
    "Leave out why anybody was away. It is nobody else’s business.",
  ],
  usage: {
    imports: `import { TimeOff } from "@/components/moonlit/time-off";`,
    code: `<TimeOff
  from={new Date("2026-04-01")}
  until={new Date("2027-03-31")}
  now={new Date()}
  together={2}
  people={[
    { id: "1", name: "Noor", owed: 25, off: ["2026-06-08", "2026-06-09", "2026-06-10", "2026-06-11", "2026-06-12"] },
    { id: "2", name: "Tomas", owed: 25, off: ["2026-12-24"] },
  ]}
  onSuggest={(days) => ask(days)}
/>`,
  },
};
