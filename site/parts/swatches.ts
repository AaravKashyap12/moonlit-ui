import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "swatches",
  name: "Swatch picker",
  kind: "Component",
  purpose: "Chooses a paint on the wall it is for, by day and after dark.",
  behaviour:
    "The wall takes the colour, and the sun crosses it by the hour until the lamp comes on. Each chip has a foot dipped in lamplight, so you see which blues go grey and which greens go brown before you buy the tin.",
  file: "registry/moonlit/swatch-picker.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "day", label: "In the afternoon" },
    { id: "night", label: "By lamplight" },
    { id: "chair", label: "Your own picture" },
  ],
  checklist: [
    "What you see is the paint times the light, colour by colour, as it is in a room",
    "Pull the hour: the sun’s patch goes across the wall, turns gold and goes, and the lamp comes on",
    "Rest on a chip and the wall tries it. Press to keep it",
    "It says it in words too: “Sage by day, olive by lamp”",
    "Draw your own thing in place of the room, in flat colours, and the same light falls on it",
    "One that can’t be had is struck through, and says why",
    "Screens differ, and so do lamps. It shows which way a colour goes, not the exact shade: order a sample",
    "Radio buttons and a slider underneath, with their names",
    "Reduced motion: the light changes at once",
  ],
  keys: [
    ["Arrow keys", "The next colour. On the hour, a quarter of an hour"],
    ["Tab", "Between the hour and the colours"],
  ],
  props: [
    ["swatches", "{ id, name, color, note, off }[]", "Required. Six to twelve"],
    ["value, defaultValue, onValueChange", "string", "The id of the one chosen"],
    ["hour, defaultHour, onHourChange", "number = 14", "The time in the room, 7 to 23"],
    ["scene", "(color) => ReactNode", "Your own picture, 430 by 242, in flat colours"],
    ["label", "string = “Colour”", "Read out for the whole"],
  ],
  motion: [
    ["A colour", "comes up on the wall in 420 ms"],
    ["The light", "keeps up with the hand. Told from outside, it takes 0.4 to 1.8 s by how far"],
  ],
  rules: [
    "Give the colours your paint maker measured, not ones taken from a photograph.",
    "Offer a sample beside it.",
    "Open it in the evening if that is when the room is used.",
  ],
  usage: {
    imports: `import { SwatchPicker } from "@/components/moonlit/swatch-picker";`,
    code: `<SwatchPicker
  swatches={[
    { id: "rain", name: "Slow Rain", color: "#8fa6ae", note: "£48 for 2.5 litres" },
    { id: "moss", name: "Old Moss", color: "#7d8a64" },
  ]}
  onValueChange={setPaint}
/>`,
  },
};
