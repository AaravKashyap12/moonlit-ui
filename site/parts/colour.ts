import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "colour",
  name: "Colour picker",
  kind: "Component",
  purpose: "Picks any colour, and takes instructions in plain words: a bit warmer, too dark, readable.",
  behaviour:
    "Each hue is a page of paint chips, spaced evenly to the eye. Type what is wrong with the colour and a dashed marker shows where that would be; Enter walks there. If words would be hard to read on it, press the number and it moves to the nearest colour that works.",
  file: "registry/moonlit/color-picker.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "accent", label: "Choosing an accent" },
    { id: "field", label: "In a form" },
    { id: "clear", label: "See-through, with your own colours" },
  ],
  checklist: [
    "Reads “a bit warmer”, “too dark”, “less grey”, “dark moss”, “pastel”, “readable”, and several at once: “warmer, and a lot lighter”",
    "Reads and writes hex, rgb() and oklch(), and reads hsl(); what you paste comes back exactly",
    "A chip is only there if an ordinary screen can show that colour",
    "Turning the hue keeps the lightness, so words you could read on it can still be read",
    "Counts contrast against the paper you name, and says it in a number and a colour",
    "Grey keeps its hue, so going to grey and back loses nothing",
    "Words are read in English only. Words it doesn’t know change nothing, and it says so",
    "Two sliders to a screen reader, lightness and strength, each read out with the colour’s name",
    "The eyedropper is there only in browsers that have one",
    "Reduced motion: the marker is simply at the new colour",
  ],
  keys: [
    ["↑ ↓", "One chip lighter or darker"],
    ["← →", "One chip softer or bolder"],
    ["Shift + arrow", "A fifth of a chip"],
    ["Enter, in the field", "Do what it says"],
    ["Escape, in the field", "Put it back"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "string", "Any CSS colour in; the format you choose out"],
    ["format", "“hex” · “rgb” · “oklch”", "How it is given back. Hex by default"],
    ["against", "string = “#ffffff”", "What it will be read on. Contrast is counted against this"],
    ["opacity", "boolean", "Adds a strip for how see-through it is"],
    ["swatches", "string[]", "Your own colours, one press each"],
    ["words", "string[]", "The words on the tray. Anything the field understands"],
    ["ColorField", "component", "The same behind a button. Also takes name, id and disabled"],
    ["sayColor", "(text, from, paper) => Oklch | null", "The words alone, for a command menu or a chat"],
  ],
  motion: [
    ["Walking to a colour", "380 to 900 ms by distance, quick at first · can be caught at any moment"],
    ["Chips making room", "scale .5 to 1 over 340 ms; 180 ms while a hand is dragging"],
    ["A page’s outline", "chips at the edge come and go as the hue turns · 340 ms"],
    ["Marker", "scale 1.16 in 120 ms as it is picked up; 260 ms back"],
    ["Keys", "none: the marker is there at once"],
  ],
  rules: [
    "If there are only a few allowed colours, show them as swatches or a Radio group instead.",
    "Set against to the real paper: a colour that reads on white may not on your dark theme.",
    "Leave the words on. They are how people learn that the field takes them.",
  ],
  usage: {
    imports: `import { ColorField, ColorPicker } from "@/components/moonlit/color-picker";`,
    code: `<ColorPicker value={accent} onValueChange={setAccent} />

<ColorField name="accent" defaultValue="#3e63dd" />`,
  },
};
