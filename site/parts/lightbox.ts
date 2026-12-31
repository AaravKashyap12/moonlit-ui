import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "lightbox",
  name: "Lightbox",
  kind: "Component",
  purpose: "Shows a set of images as a contact sheet and opens one to inspect it closely.",
  behaviour:
    "Opening a frame lifts that print off the page and carries it, on one spring, onto a plain inspection sheet; closing carries the print you’re on back to its own frame. Zoom 2× at the point you click, then drag to pan.",
  file: "registry/moonlit/lightbox.tsx",
  deps: ["@base-ui/react", "lucide-react", "motion"],
  wide: true,
  states: [
    { id: "sheet", label: "Contact sheet" },
    { id: "inline", label: "In an article" },
  ],
  checklist: [
    "Thumbnails are whole frames, never cropped, so a frame and its print share one shape",
    "Shared-geometry lift only where it’s solid (frame fully on screen, same shape); otherwise a scale and fade from the frame’s side",
    "A Base UI Dialog: focus moves to Close, is trapped inside, and returns to the frame of the image you were on",
    "Visible Zoom 1× / 2×, Previous / Next and Close; Previous and Next stay focusable at the ends (aria-disabled)",
    "← → move between images, Home / End jump to the ends, Esc closes",
    "Zoomed, the print pans by drag (it coasts and settles inside its bounds) or by arrow keys once it has focus",
    "Every image has alt text; the caption is the dialog’s description; moving between images is announced",
    "Opening, closing, zoom and pan are all interruptible: each picks up from where it is",
    "Reduced motion: no travel or scale; fades of 120 ms",
  ],
  keys: [
    ["Enter / Space", "Open the focused frame"],
    ["← / →", "Previous / next image"],
    ["Home / End", "First / last image"],
    ["Tab to the print, then arrows", "Pan when zoomed (Shift for larger steps)"],
    ["Esc", "Close and return focus to the frame"],
  ],
  props: [
    ["images", "{ src, alt, width, height, title?, caption?, thumbSrc? }[]", "width and height give the frame its shape"],
    ["label", "string", "Accessible name of the sheet, default \"Contact sheet\""],
    ["numbered", "boolean = true", "Frame numbers and titles under the thumbnails"],
    ["onIndexChange", "(index: number | null) => void", "The open image, or null when closed"],
  ],
  motion: [
    ["Lift", "the print moves from its frame to the sheet: translate and scale only, spring bounce 0, visual 520 ms"],
    ["Set back", "to the frame of the current image, spring bounce 0, visual 340 ms"],
    ["Not solid", "grows from the frame’s side: scale .94 → 1 · 520 ms, opacity 400 ms; leaves at scale .96, 300 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Sheet and controls", "ground opacity 400 ms in, 320 ms out; controls 520 ms in, 220 ms out · cubic-bezier(.2,.8,.12,1)"],
    ["Zoom", "scale 1 ↔ 2 about the clicked point, spring bounce 0, visual 420 ms; the switch’s marker slides 360 ms"],
    ["Pan", "1:1 under the pointer, rubber-banded at 30% past the edge; on release it coasts on its velocity (200 ms projected) and settles inside its bounds on a spring (bounce 0, visual 400 ms); keys step 64 px in 120 ms"],
    ["Next / previous", "pointer: in from 16 px on a spring (visual 400 ms), old out 12 px · 220 ms; keyboard: opacity only, 120 / 100 ms"],
    ["Press", "frames and buttons scale .97 on pointerdown · 160 ms; release 260 ms; tint and lift in 280 ms, out 440 ms"],
    ["Reduced motion", "opacity only · 120 ms; zoom and pan jump"],
  ],
  rules: [
    "Give width and height for every image: the frame’s shape and the lift depend on them.",
    "Pass thumbSrc for large images, with the same shape as src.",
    "Write alt for what the image shows; put credits and notes in caption.",
  ],
  usage: {
    imports: `import { Lightbox } from "@/components/moonlit/lightbox";`,
    code: `<Lightbox
  label="Spring folio plates"
  images={[
    { src: "/plates/tide.jpg", thumbSrc: "/plates/tide-sm.jpg", width: 1200, height: 800, title: "Tide table", alt: "Rows of blue wavy lines under a small red sun.", caption: "Relief print, one block inked twice." },
    { src: "/plates/fern.jpg", width: 960, height: 1200, title: "Fern", alt: "A single green fern frond curving up the page." },
  ]}
/>`,
  },
};
