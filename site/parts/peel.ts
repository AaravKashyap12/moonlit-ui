import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "peel",
  name: "Peel",
  kind: "Component",
  purpose: "A printed paper seal over something private: a key, a gift code, a spoiler.",
  behaviour:
    "Take a corner and pull: the paper bends up along your hand, shows its gummed back and shades the page. Let go early and it lies back down; go far enough and it comes away and rolls up on itself.",
  file: "registry/moonlit/peel.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "gift", label: "Gift code" },
    { id: "key", label: "API key" },
    { id: "spoiler", label: "Spoiler" },
  ],
  checklist: [
    "What is underneath is not in the document, or announced, until the seal gives way; a peek shows a security tint",
    "`load` fetches it on opening, with loading, failed and try-again states",
    "Any corner lifts, by mouse, pen or finger; the paper can be caught or turned back at any moment",
    "Enter, Space or a tap does the whole thing, both ways",
    "A vertical swipe over the middle of the seal still scrolls the page",
    "Seals itself again after a while, but never while the content is hovered, focused or selected",
    "Opening is announced; the secret itself is never read aloud unasked",
    "Text underneath is real text: select it, copy it",
    "Draws only while the paper moves; reduced motion fades between sealed and open",
  ],
  keys: [
    ["Enter / Space", "Open the seal, or roll it back down"],
    ["Escape", "While dragging, put the paper back"],
    ["Tab", "From the seal to what is under it"],
  ],
  props: [
    ["label", "string", "Required. What is under the seal, in plain words: \"gift code\""],
    ["children", "ReactNode", "The private content; in the document only while open"],
    ["load", "(signal: AbortSignal) => Promise<ReactNode>", "Fetches the content on opening. Use it for real secrets: `children` still travel in your page’s code"],
    ["open · defaultOpen · onOpenChange", "boolean · boolean · (open, reason) => void", "reason is \"press\", \"drag\" or \"timer\""],
    ["resealAfter", "number", "ms until it seals itself again"],
    ["maker", "string", "Printed on the seal: who sealed it"],
    ["hint", "string = \"Lift here\"", "Printed beside the lifting corner"],
    ["contentClassName", "string", "Classes for the box the content sits in"],
    ["disabled", "boolean", ""],
  ],
  motion: [
    ["In the hand", "the corner sits exactly under the pointer; no easing, no lag"],
    ["Hover", "the nearest corner stirs toward the pointer · spring 40/11.6"],
    ["Press", "it rises under the finger at once · spring 320/30"],
    ["Coming away", "spring 25/9, about 900 ms, keeping the speed it was thrown with; the flap winds up on 70/16"],
    ["Lying back down", "let go early: spring 40/11.6"],
    ["Resealing", "the roll unrolls down the page · spring 19/8, about 1.1 s"],
    ["Last to settle", "the roll loosens by a pixel or two and closes again · spring 74/7.6"],
    ["Ink", "the content comes up over 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "sealed and open cross in a 140 ms fade; dragging still follows the hand"],
  ],
  rules: [
    "Say what is under the seal in the label, never the secret itself.",
    "Use `load` for keys and codes. A seal hides things on the page; only the server can keep them.",
    "Give it a height that fits the content, so nothing moves when it opens.",
    "Leave room around it: the paper swings over its neighbours, so don’t clip the card it sits on.",
    "One or two seals to a page. It is a moment, not a password field.",
  ],
  usage: {
    imports: `import { Peel } from "@/components/moonlit/peel";`,
    code: `<Peel
  label="live key"
  maker="Northfield Studio"
  className="h-16"
  load={(signal) => fetchKey(signal)}
  resealAfter={30_000}
/>`,
  },
};
