import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "gradient",
  name: "Gradient editor",
  kind: "Component",
  purpose: "Draws a gradient on the picture, and shows where your words can be read on it.",
  behaviour:
    "The colours sit on a line in the picture itself. Your own words go on top, and wherever they would be too faint the picture is hatched and the very letters are marked. One press moves them to the nearest place that is clear.",
  file: "registry/moonlit/gradient-editor.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "poster", label: "A headline" },
    { id: "small", label: "Small words" },
    { id: "round", label: "Round" },
  ],
  checklist: [
    "A true miniature: a headline of 64 pixels on a page 1,280 wide is judged as that, even on a phone",
    "Every letter is measured by itself, at its corners and its middle, against the colour under it",
    "4.5 to 1 for small words, and 3 to 1 from 24 pixels up",
    "If nowhere is clear for white words it offers black, and says so if neither will do",
    "Press the line for a new colour, in the colour already there. Pull one off the line to be rid of it",
    "Hold Shift to turn the line by 15 degrees at a time",
    "Mixed in OKLab, so the middle doesn’t go grey",
    "Every colour opens the Colour picker, with its contrast counted against your words",
    "All of it by keyboard, the words too",
    "Reduced motion: the words are simply in the new place",
  ],
  keys: [
    ["Arrow keys", "Move a colour, or the words. Ten times as far with Shift"],
    ["Enter", "Change a colour"],
    ["Delete", "Take it off the line"],
  ],
  props: [
    ["value, defaultValue", "{ shape, from, to, stops }", "from and to are places in the picture, 0 to 1"],
    ["onValueChange", "(value, css) => void", "The gradient, and the CSS for it"],
    ["words", "string", "What will be written on it. Empty for none"],
    ["size", "number = 34", "Their real size in pixels"],
    ["place, defaultPlace, onPlaceChange", "{ x, y }", "The middle of the words"],
    ["defaultInk", "“white” | “black”", "Their colour"],
    ["width, height", "number = 430, 270", "The size of what it is for. The picture is a true miniature of it"],
    ["gradientCss", "(value, ratio) => string", "The same gradient, for a box of another shape"],
  ],
  motion: [
    ["Hatching", "in 140 ms as you take hold, gone in 420 when you let go"],
    ["Words moved clear", "glide there in 720 ms"],
    ["A colour pulled off", "shrinks to half as you leave the line, and comes back if you return"],
  ],
  rules: [
    "Give it the real words, their real size and the size of the box. That is the point of it.",
    "The CSS is for a box of one shape. For a wide header and a square card, make one of each with gradientCss.",
    "OKLab mixing needs Chrome 111, Safari 16.2 or Firefox 127. Put a plain colour before it for anything older.",
  ],
  usage: {
    imports: `import { GradientEditor } from "@/components/moonlit/gradient-editor";`,
    code: `<GradientEditor
  words="Slow mornings"
  size={34}
  onValueChange={(value, css) => setBackground(css)}
/>`,
  },
};
