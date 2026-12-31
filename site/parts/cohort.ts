import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "cohort",
  name: "Cohort table",
  kind: "Component",
  purpose: "Shows who comes back, and whether it was their age or something that happened.",
  behaviour:
    "Take hold of the rows and slide them. Lined up by how long people have been in, it shows how they fade. Lined up by the date, whatever happened to everybody at once stands up as a column, and the words say what it was worth.",
  file: "registry/moonlit/cohort.tsx",
  deps: ["motion"],
  states: [
    { id: "studio", label: "By how long" },
    { id: "date", label: "By the date" },
    { id: "plain", label: "Nothing happened" },
    { id: "empty", label: "Nobody yet" },
  ],
  checklist: [
    "Tinted by how far from usual for that age, so it isn’t always dark on the left",
    "A small arrow says better or worse as well as the tint",
    "The bars under it say what each column comes to; by age they lie flat",
    "It takes apart age, date and group, and says the largest in words",
    "The row under your hand goes with your hand, and carries on the way it was thrown",
    "Months that haven’t come yet are left out, never shown as nothing",
    "Too narrow for figures, the tints stay and a press reads the cell",
    "A real table to a screen reader, each cell saying its month and how it compares",
  ],
  keys: [
    ["← →", "Between the two ways of lining up; in the table, along a row"],
    ["↑ ↓", "To the next group, keeping to the column that is drawn"],
  ],
  props: [
    ["rows", "CohortRow[]", "id, label, size, and values: the share still there after each period, from 0 to 1"],
    ["periods", "string[]", "The dates, oldest first"],
    ["label", "string", "Names the table"],
    ["unit, ageLabel, dateLabel", "string", "month, and what the two ways are called"],
    ["align / defaultAlign / onAlignChange", "age · date", "How the rows are lined up"],
  ],
  motion: [
    ["The rows", "1:1 with the hand, then a spring (k120 c21, about 700 ms) with the speed it was let go at"],
    ["Once, by itself", "the rows give a little and go back, so it can be seen that they are loose"],
    ["The bars", "grow from flat as the dates line up"],
  ],
  rules: [
    "Six to fourteen groups.",
    "A steady drift can’t be told apart from age, by this or by anybody; it is counted as age.",
    "Give the size of each group, so a small one isn’t taken for a trend.",
  ],
  usage: {
    imports: `import { Cohort } from "@/components/moonlit/cohort";`,
    code: `<Cohort
  label="Members still coming, by the month they joined"
  periods={["Jan", "Feb", "Mar", "Apr"]}
  rows={[
    { id: "jan", label: "Jan", size: 212, values: [1, 0.66, 0.41, 0.44] },
    { id: "feb", label: "Feb", size: 187, values: [1, 0.52, 0.55] },
    { id: "mar", label: "Mar", size: 240, values: [1, 0.67] },
    { id: "apr", label: "Apr", size: 164, values: [1] },
  ]}
/>`,
  },
};
