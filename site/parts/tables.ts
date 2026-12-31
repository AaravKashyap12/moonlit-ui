import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "tables",
  name: "Table picker",
  kind: "Component",
  purpose: "Chooses a table in a restaurant by how loud it is, how light, and how long you may stay.",
  behaviour:
    "The noise is drawn as rings on the floor, and the evening light comes in at the windows by the hour. Every table says what it is like to sit there. One press finds the quietest, the lightest, or the one you can keep the longest.",
  file: "registry/moonlit/table-picker.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "evening", label: "Two, at seven" },
    { id: "late", label: "Four, at nine" },
    { id: "full", label: "Eight, and nothing for them" },
  ],
  checklist: [
    "How loud is worked out from the kitchen, the bar and the people at the other tables at that hour",
    "“Yours until 21:00”, said before you book and not when they bring the coats",
    "Pull the time: people come and go, and the light goes with them",
    "Tables too small, wanted too soon or kept for more people are dashed, and say why",
    "With nothing left at that hour it names the nearest one that has a table, one press away",
    "The door’s draught is said as well",
    "You draw the room: tables, windows, door, and where the noise comes from",
    "Walk round the room by arrow keys. Every table says all it knows",
    "Loudness is a judgement from the plan, not a measurement. Sit there once and set it right",
    "Reduced motion: nothing moves but what you move",
  ],
  keys: [
    ["Arrow keys", "The nearest table that way"],
    ["Enter · Space", "Take it"],
  ],
  props: [
    ["tables", "{ id, x, y, seats, long, taken }[]", "Required. On a plan 440 by 300"],
    ["value, defaultValue, onValueChange", "string | null", "The table, with the hour, until when, and how loud"],
    ["party, time", "number, string", "How many, and when: “19:30”. Each has default and onChange"],
    ["noises", "{ x, y, loud, name, from }[]", "Kitchen, bar, speakers. loud is 0 to 1"],
    ["windows, door", "[from, to][], { x, y }", "Panes in the left wall, and the way in"],
    ["dark, opens, shuts", "string", "When it gets dark, and the hours it is open"],
  ],
  motion: [["The light", "follows the hour in 300 ms"]],
  rules: [
    "Set loud by sitting there on a full evening, with somebody quiet.",
    "Give the real time the table is wanted again.",
    "Let them ask for a table that is dashed. You may know better than the plan.",
  ],
  usage: {
    imports: `import { TablePicker } from "@/components/moonlit/table-picker";`,
    code: `<TablePicker
  tables={[
    { id: "1", x: 56, y: 60, seats: 2 },
    { id: "2", x: 140, y: 150, seats: 4, taken: [["19:30", "21:30"]] },
  ]}
  noises={[{ x: 430, y: 170, loud: 0.8, name: "Kitchen" }]}
  windows={[[30, 90], [110, 170]]}
  door={{ x: 70, y: 300 }}
  dark="20:15"
/>`,
  },
};
