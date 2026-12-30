import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "contents",
  name: "Contents",
  kind: "Component",
  purpose: "Lists the headings of a long page, says where you are, and remembers what you have really read.",
  behaviour:
    "Ink soaks into the line beside each heading where you stop to read. What you scroll or jump past stays pale, so the part you skipped is still showing at the end, and one press takes you to it.",
  file: "registry/moonlit/contents.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "top", label: "From the start" },
    { id: "middle", label: "Half way" },
  ],
  checklist: [
    "Finds the headings itself; give it the article, and give the headings ids",
    "Each length of line is one section, inked slice by slice, so half a section read is half a line inked",
    "The blue frame is the part on the screen, to scale",
    "Jump, and it leaves a way back to where you were",
    "At the end it names what you passed by, if anything",
    "The time left counts only what you haven’t read",
    "On a phone it is a bar: where you are, the line on its side, and the list a tap away",
    "Works in the window or in anything that scrolls, and rests when there is nothing on the screen left to read",
    "Real links: open one in a new tab, or copy it. The focus goes to the heading",
  ],
  keys: [
    ["Tab", "Along the headings, then the way back"],
    ["Enter", "Go there"],
    ["Esc", "Shut the list, in the bar"],
  ],
  props: [
    ["article", "RefObject", "The article. Its headings need ids"],
    ["headings", "string = \"h2, h3\"", "Which to list. Use data-short on a heading for a shorter name here"],
    ["layout", "list · bar", "Beside the article, or above it"],
    ["offset", "number = 24", "Room to leave above a heading, such as the height of a top bar"],
    ["pace", "number = 230", "Words a minute, for the time left"],
    ["hash", "boolean = true", "Puts the heading in the address"],
    ["onRead", "(id) => void", "A section has been read to its end"],
    ["title", "string = \"On this page\"", "Over the list, and its name for a screen reader"],
  ],
  motion: [
    ["Ink", "soaks in from the top of the screen down: 0.7 s for the first line, about 4 s for the last"],
    ["Frame", "follows the scroll exactly"],
    ["Jump", "the browser’s own smooth scroll; nothing is inked on the way"],
    ["Way back", "400 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "jumps go straight there; the ink still soaks in"],
  ],
  rules: [
    "Use it on pages that take more than two or three minutes.",
    "Keep it beside the text with position: sticky; below 700 px use the bar.",
    "Set --moon-contents-ground to the colour behind it if that isn’t the card colour.",
    "Don’t list more than two levels.",
  ],
  usage: {
    imports: `import { useRef } from "react";
import { Contents } from "@/components/moonlit/contents";`,
    code: `const article = useRef<HTMLElement>(null);

<div className="flex gap-14">
  <article ref={article}>
    <h2 id="paper">Choose the paper first</h2>
    <p>…</p>
  </article>
  <Contents article={article} className="sticky top-10 w-52 self-start" />
</div>`,
  },
};
