import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "hovercard",
  name: "Link preview",
  kind: "Component",
  purpose: "Lets a reader glance at a linked page without leaving this one.",
  behaviour:
    "It shows the one line that matters. The card opens on that page at the words the link is about, and a pen underlines them. Follow the link and it lands on the same line. Links that sit together share one card, which glides between them.",
  file: "registry/moonlit/hover-card.tsx",
  deps: ["@base-ui/react", "motion"],
  states: [
    { id: "prose", label: "In prose" },
    { id: "list", label: "Reading list" },
  ],
  checklist: [
    "Opens after 500 ms of hover; closes 200 ms after the pointer leaves, so you can move onto the card",
    "One card per HoverCardGroup: after the first, other links open at once and it glides there",
    "The sheet stretches to the new height with its edge by the link held still; text never spills outside it",
    "Keyboard focus opens it after the same wait, without the rise; Escape dismisses it",
    "With a `line`, the link carries the browser’s own text address (#:~:text=), so it scrolls to the words; an older browser simply opens the page",
    "The link is an ordinary link; on touch it just navigates",
    "Wrapped links preview from the line you hovered",
    "Reduced motion: opacity only, no glide",
  ],
  keys: [
    ["Tab", "Focus a link; its card opens after the wait"],
    ["Esc", "Dismiss the card"],
    ["Enter", "Follow the link"],
  ],
  props: [
    ["HoverCardLink", "href, preview, delay = 500, closeDelay = 200, side?", "An <a> with its preview"],
    ["HoverCardGroup", "side = \"top\"", "Its links share one card that glides between them"],
    ["LinkPreviewData", "{ title, domain, excerpt?, meta? }", "What the card shows"],
    ["line, before?, after?", "string, in LinkPreviewData", "The words the link is about, exactly as they are on that page, and those on either side"],
    ["linkToLine", "(href, line) => string", "The address of a line on a page, for a link of your own"],
    ["HoverCardFace", "preview", "The card's face, if you compose your own"],
  ],
  motion: [
    ["Open", "rises 6 px out of the link, scale .97 → 1 and 2 px blur clears · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Pen", "one stroke under the line, carried from row to row · 900 ms · cubic-bezier(.4,.1,.12,1), 260 ms after the card"],
    ["Close", "settles 3 px back toward the link, scale .985 and opacity · 220 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Glide between links", "spring, no bounce, 420 ms visual duration, from where it is; the sheet stretches on the same spring"],
    ["Text swap", "old: opacity, scale .985, 2 px blur · 220 ms; new, overlapping: 6 px from the direction of travel, 400 ms spring"],
    ["Keyboard", "no rise or glide; opacity 80 ms"],
    ["Reduced motion", "opacity only · 100 ms"],
  ],
  rules: [
    "Copy the line exactly, with its punctuation, or the browser won’t find it. Keep it to a sentence or less.",
    "Say whose words they are: put the source in `meta`, with its licence if it has one.",
    "Only preview optional information; the link text must say where it goes.",
    "Group links that sit close together in a HoverCardGroup so they share one card.",
    "Keep excerpts to two or three sentences; the card clamps to three lines.",
  ],
  usage: {
    imports: `import { HoverCardGroup, HoverCardLink } from "@/components/moonlit/hover-card";`,
    code: `<HoverCardGroup>
  <p>
    The pressman checked{" "}
    <HoverCardLink
      href="https://en.wikipedia.org/wiki/Printing_registration"
      preview={{
        title: "Printing registration",
        domain: "en.wikipedia.org",
        before: "With proper registration,",
        // exactly as it is on that page: the link scrolls to it
        line: "there will be no white space, out of margin colors, or confusing overlap of images in the print.",
        meta: "Wikipedia, CC BY-SA 4.0",
      }}
    >
      registration
    </HoverCardLink>{" "}
    on every fiftieth sheet.
  </p>
</HoverCardGroup>`,
  },
};
