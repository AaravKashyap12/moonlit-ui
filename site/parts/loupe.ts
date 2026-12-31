import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "loupe",
  name: "Loupe",
  kind: "Component",
  purpose: "A magnifying glass that lies on a picture, with a ruler in it that says how big things really are.",
  behaviour:
    "Slide it and it glides to a stop; leave it and it stays where it is. Say how wide the real thing is, and the marks in the glass are millimetres, or inches. Under a finger it stands clear above, so you can see what you are pointing at.",
  file: "registry/moonlit/loupe.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "print", label: "A print" },
    { id: "inches", label: "In inches" },
    { id: "plain", label: "No ruler" },
  ],
  checklist: [
    "Drag the glass, or press anywhere on the picture and it goes there",
    "Keyboard: arrows move it, Shift makes the steps bigger, + and − change the magnification, Home puts it back",
    "Pinch, or Ctrl and the wheel, also change the magnification. The wheel alone still scrolls the page",
    "The ruler always has round numbers, whatever the magnification",
    "A larger version of the picture is fetched once the glass is on screen and the page is quiet",
    "Drawn only when something moves. Without WebGL the glass is flat and works the same",
    "Reduced motion: it goes straight there and doesn’t slide on",
  ],
  keys: [
    ["→ ← ↑ ↓", "Move it a little. With Shift, further"],
    ["+ −", "Larger · smaller"],
    ["Home", "Back where it began"],
  ],
  props: [
    ["src, alt, width, height", "string, string, number, number", "The picture"],
    ["detail", "string", "A larger version, for the glass"],
    ["realWidth", "number", "How wide the thing in the picture is, in millimetres. Puts the ruler in"],
    ["unit", "\"mm\" | \"in\"", "What the ruler is marked in"],
    ["defaultZoom, minZoom, maxZoom", "number = 3, 1.5, 8", "How many times larger"],
    ["size", "number = 210", "How wide the glass is, in pixels. Never more than 44% of the picture"],
    ["defaultAt", "{ x, y } = 0.5, 0.5", "Where it lies to begin with, 0 to 1"],
    ["caption", "ReactNode", "Words under the picture"],
    ["onLook", "({ x, y, zoom }) => void", "Where it came to rest"],
  ],
  motion: [
    ["Under your hand", "one to one"],
    ["Let go", "slides on and stops within about 400 ms"],
    ["Sent somewhere", "about 500 ms, quick off the mark and slow to rest"],
    ["Picked up", "its shadow falls further off · 340 ms"],
  ],
  rules: [
    "Use realWidth only for things photographed or drawn flat: prints, cloth, maps, plans. In a picture with depth the ruler would lie.",
    "Give detail at least three times as wide as the picture is shown.",
    "To look at a whole picture larger, use Lightbox.",
  ],
  usage: {
    imports: `import { Loupe } from "@/components/moonlit/loupe";`,
    code: `<Loupe
  src="/quay.avif"
  detail="/quay-large.avif"
  alt="Coloured houses on a quay at dusk"
  width={1800}
  height={1200}
  realWidth={600}
  caption="Quay, evening. 600 × 400 mm"
/>`,
  },
};
