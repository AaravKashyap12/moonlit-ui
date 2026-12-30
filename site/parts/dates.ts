import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "dates",
  name: "Date range",
  kind: "Component",
  purpose: "Chooses a stretch of days, and says how much leave it really costs.",
  behaviour:
    "Solid days cost leave, and pale ones you had off anyway. It counts as you draw: ten days away, for four. If the days next to it are free as well it shows them, and one press adds them.",
  file: "registry/moonlit/leave-range.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "easter", label: "Four days at Easter" },
    { id: "empty", label: "Nothing chosen" },
    { id: "over", label: "More than is left" },
  ],
  checklist: [
    "“10 days away for 4 of your leave”, counted as you go",
    "“5 days more cost you nothing”, when the days beside it are weekends and holidays",
    "Or “4 days more for one more of leave”, when that is a good bargain",
    "Draw it in one go, or press the first day and then the last",
    "Weeks run on, so a holiday over the end of a month is in one piece",
    "Your own working week: a nurse’s or a baker’s",
    "Says when it is more than is left, and lets you choose it all the same",
    "Every day says its date, its holiday and whether it costs",
    "Reduced motion: nothing moves",
  ],
  keys: [
    ["Arrow keys", "About the days"],
    ["Enter · Space", "The first day, then the last"],
  ],
  props: [
    ["value, defaultValue", "{ from, to } | null", "“2027-03-30” to “2027-04-02”"],
    ["onValueChange", "(value, { days, cost }) => void", "The range, how long it is and what it costs"],
    ["leave", "number", "Days of leave that are left"],
    ["holidays", "{ date, name }[]", "Public holidays, or your own"],
    ["workdays", "number[] = [0, 1, 2, 3, 4]", "Days that are worked. 0 is Monday"],
    ["start, weeks, locale", "string, number = 8, string", "The first day, how many weeks are shown, and the names"],
    ["weighRange", "(range, holidays, workdays) => { days, cost, better }", "The same sum, for your server"],
  ],
  motion: [["Everything", "is under the hand at once"]],
  rules: [
    "Give it the holidays of the place where they work, not where you are.",
    "Leave out leave, and it is a plain date range that still counts working days.",
    "Let them ask for more than is left. Somebody may say yes.",
  ],
  usage: {
    imports: `import { LeaveRange } from "@/components/moonlit/leave-range";`,
    code: `<LeaveRange
  leave={12}
  holidays={[
    { date: "2027-03-26", name: "Good Friday" },
    { date: "2027-03-29", name: "Easter Monday" },
  ]}
  onValueChange={({ from, to }, { days, cost }) => ask(from, to, cost)}
/>`,
  },
};
