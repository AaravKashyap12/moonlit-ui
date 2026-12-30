import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "size",
  name: "Size field",
  kind: "Component",
  purpose: "Takes a length in any unit, and shows how big it really is beside things you know.",
  behaviour:
    "Type 84 cm, 5 ft 11 or 1m 80. The thing itself stands in the picture in blue, at the same scale as a mug, a chair, a door or a house, so a wrong unit is plain at a glance. Or take hold of its top and pull.",
  file: "registry/moonlit/size-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "shelf", label: "A shelf" },
    { id: "odd", label: "The wrong unit" },
    { id: "feet", label: "Feet and inches" },
  ],
  checklist: [
    "It waits for the unit, or for a pause, before it judges: 6 on its way to 6 ft is not six centimetres",
    "Reads 84, 84cm, 1,8 m, 1m 80, 5ft 11, 5'11\", 1 1/2 in and 12 metres",
    "Everything in the picture is at one true scale, from a sesame seed to a mountain",
    "Says it in words as well: “As tall as a chair”, “Two people, one on another”",
    "Tell it what to expect, and it offers the unit that was probably meant: “Did you mean 84 mm?”",
    "Shows the same length in the other system beside it",
    "Changing the unit changes how it is written, never how long it is",
    "The top can be pulled with a hand, or moved with the arrow keys",
    "Nothing is drawn while it is still",
    "Reduced motion: the picture changes at once",
  ],
  keys: [
    ["Enter", "Keep what is typed"],
    ["Escape", "Put it back"],
    ["↑ ↓, on the top", "A little taller or shorter"],
    ["Shift + ↑ ↓ · Page Up / Down", "Ten times as much"],
  ],
  props: [
    ["label", "string", "Required. What is being measured"],
    ["value, defaultValue, onValueChange", "number", "In base units"],
    ["base", "“cm”", "The unit values go in and out in: mm, cm, m, km, in, ft, yd or mi"],
    ["unit, defaultUnit, onUnitChange, units", "“cm” · […]", "How it is shown, and the units offered"],
    ["expect", "[number, number]", "The smallest and largest it ought to be, in base units"],
    ["name, disabled", "", "name adds the value to a form, in base units"],
    ["readSize", "(text, unit) => { metres, unit } | null", "The reading alone"],
    ["besideWhat", "(metres) => string", "The words alone: “As tall as a door”"],
  ],
  motion: [
    ["A new size", "the thing shoots to it in about 200 ms; then the world is drawn in or out in about 900"],
    ["Pulling", "60 px doubles it or halves it, whatever size it is"],
    ["Things passing", "each slides from the larger side to the smaller as it is outgrown"],
  ],
  rules: [
    "Always say what to expect if you know. A wrong unit is the commonest mistake there is, and the dearest.",
    "Store one unit. Let people type in theirs.",
    "Its words are English. In another language, give your own label and hide the sentence.",
  ],
  usage: {
    imports: `import { SizeField } from "@/components/moonlit/size-field";`,
    code: `<SizeField
  label="Shelf"
  base="cm"
  defaultValue={84}
  expect={[20, 240]}
  onValueChange={setHeight}
/>`,
  },
};
