import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "measure",
  name: "Measure",
  kind: "Component",
  purpose: "Sets the line length and leading of real text by its corner, for reading settings, newsletter editors and design tools.",
  behaviour:
    "A page ruled by hand. Take the corner: sideways sets the line, up and down the leading, and the words reflow on the pencil lines. A loop rings what’s easy to read; outside it the pencil goes faint.",
  file: "registry/moonlit/measure.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "page", label: "A page" },
    { id: "size", label: "Type size" },
    { id: "long", label: "A longer language" },
  ],
  checklist: [
    "The corner stays exactly under the pointer: the block always holds the same number of lines, whatever the words do",
    "The easy range is worked out from the typeface’s own x-height, character width and size, and slides down on a narrow screen",
    "Take the right-hand line for length alone, the foot for leading alone, or hold Shift to keep to one direction",
    "Two sliders to assistive tech, read as “62 characters to the line, leading 1.50, easy to read”; any arrow key reaches both",
    "Exact number fields; half-typed numbers wait for Enter or for the field to be left",
    "A word longer than the line pokes out past the ruling and is named; nothing is cut or hyphenated behind your back",
    "A setting wider than the screen is kept, said, and shown on the small page",
    "The text is real: it can be selected, and all of it is read out, including what has gone over the page",
    "Escape, or a cancelled gesture, puts the setting back; a double-click returns to where it started",
    "On touch only the corner and the right-hand line are handles, and the page still scrolls from the text",
    "Nothing runs while it’s idle or off screen",
    "Reduced motion: every change is simply there; the wren is already where it’s going",
  ],
  keys: [
    ["← →", "One character shorter or longer"],
    ["↑ ↓", "Leading tighter or looser by 0.05"],
    ["Shift + arrows", "Five times as far"],
    ["Home / End", "Shortest line, or the longest there’s room for"],
    ["Page Up / Page Down", "Tightest or loosest leading"],
    ["Escape", "While dragging: back to where it was"],
  ],
  props: [
    ["children", "paragraphs", "The running text. Give it enough to fill the block at its widest, about 800 characters"],
    ["label", "string", "Required. What is being set: “Foreword”"],
    ["value · defaultValue", "{ measure, leading }", "Characters to the line, and line-height. Left out, it starts at the easy setting"],
    ["onValueChange", "(value, details) => void", "On every change. details has size, width in px, and style: { maxWidth, lineHeight }"],
    ["onValueCommit", "(value, details) => void", "When the corner comes to rest or a number is entered: the one to save on"],
    ["measureRange", "[number, number] = [22, 84]", "Characters. The longest is also limited by the room there is"],
    ["leadingRange", "[number, number] = [1.1, 1.9]", "The block keeps room for the loosest, so nothing below it moves"],
    ["lines", "number = 10", "Lines in the block"],
    ["comfort", "{ measure: [n, n], leading: [n, n] } | false", "Your own easy range: leading for the shortest and the longest line. false leaves the loop out"],
    ["page", "{ title, folio, wren } | false", "The small page: its heading, its number, and whether the wren may sit on it"],
    ["note", "(place, value) => ReactNode", "What a setting reads like. place is short, easy or long, and tight, easy or loose"],
    ["fields", "boolean = true", "The numbers and the button under the block"],
    ["textClassName", "string", "Typeface and size of the text"],
  ],
  motion: [
    ["Drag", "the corner, the words, the ruling and the small page move in the same frame, 1:1"],
    ["Taken", "the ruling comes forward in about 100 ms and the bracket closes in 2.4 px; it lets go over 600 ms"],
    ["Let go", "keeps its speed over 340 px/s, and lands on a whole character · critically damped, about 450 ms"],
    ["Crop marks", "inked at the other three corners, one after another · 780 ms each, 110 ms apart · ease-quiet"],
    ["Past a limit", "the block stays put; the ruling gives up to 15 px toward the hand · spring 260/17"],
    ["Out of the easy range", "the pencil’s pressure falls away with distance, to a third of its weight · about 250 ms behind the hand"],
    ["Set it for me", "the corner travels there and the words reflow on the way · critically damped, about 900 ms · can be caught"],
    ["The wren", "hops along the top edge of the page to stay over the end of the lines · 190 ms a hop · turns back to the page last"],
    ["Keys", "at once"],
    ["Reduced motion", "every change is at once; names and tones fade in 100 ms"],
  ],
  rules: [
    "Save { measure, leading } and put details.style on the text. The width is in em, so it holds at any type size.",
    "Set the preview in the typeface and size people will read, through textClassName. The easy range depends on both.",
    "Use real paragraphs of the real text, in the language it will be read in.",
    "Give your house style through comfort if you have one. It is a guide: every setting in the range can still be chosen.",
    "It wants 720 px or more to put the small page beside the text. Narrower, the page moves underneath.",
    "Load Newsreader, with its italic, as --font-newsreader for the small page’s heading and the notes. Without it, a serif such as Georgia stands in.",
  ],
  usage: {
    imports: `import { useState } from "react";
import { Measure } from "@/components/moonlit/measure";`,
    code: `const [reading, setReading] = useState({ measure: 62, leading: 1.5 });

<Measure
  label="Foreword"
  value={reading}
  onValueChange={setReading}
  onValueCommit={(value, { style }) => save({ ...value, style })}
  page={{ title: "Before the snow", folio: 7 }}
>
  <p>The first snow came down on Ferrow at about four o’clock…</p>
  <p>By five it was dark and we had the lamps lit…</p>
</Measure>

{/* style is { maxWidth: "28.91em", lineHeight: 1.5 } */}
<article style={style}>…</article>`,
  },
};
